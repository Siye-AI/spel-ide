// Server för att spela mot varandra över nätet. Skickar vidare rörelser, skott och träffar mellan spelarna
// i samma rum och håller ordning på lag och poäng. Behöver inget installerat, bara Node:
//   node server/server.mjs            (port 8738, eller PORT om den är satt, som på Render)
import http from 'node:http';
import crypto from 'node:crypto';

const PORT = +process.env.PORT || 8738;
const GOAL = { team: 50, ffa: 20 };                  // så många kills vinner matchen
const MAX = 12;                                      // spelare per rum
const rooms = new Map();                             // namn -> { mode, players: Map, teams, over }
let nextId = 1;

// ---- WebSocket, skrivet för hand så att inget behöver installeras ----
function frame(text) {
  const data = Buffer.from(text), n = data.length;
  const head = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x81, 127, 0, 0, 0, 0]), Buffer.from([n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255])]);
  return Buffer.concat([head, data]);
}

function connect(socket, onMessage, onClose) {
  let buf = Buffer.alloc(0), closed = false;
  const close = () => { if (closed) return; closed = true; socket.destroy(); onClose(); };
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const op = buf[0] & 15, masked = buf[1] & 128; let len = buf[1] & 127, at = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); at = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); at = 10; }
      if (len > 1 << 20) return close();             // ingen ska skicka så mycket
      if (buf.length < at + (masked ? 4 : 0) + len) return;
      const mask = masked ? buf.subarray(at, at + 4) : null; at += masked ? 4 : 0;
      const data = Buffer.from(buf.subarray(at, at + len)); buf = buf.subarray(at + len);
      if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      if (op === 8) return close();
      if (op === 9) { socket.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); continue; }   // ping -> pong
      if (op === 1) { try { onMessage(JSON.parse(data.toString())); } catch { /* trasigt meddelande */ } }
    }
  });
  socket.on('close', close); socket.on('error', close);
  return { send: (m) => { if (!closed) socket.write(frame(JSON.stringify(m))); }, close };
}

// ---- Rum, lag och poäng ----
const clean = (s, n) => String(s ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, n);
const list = (room) => [...room.players.values()].map(({ id, name, team, avatar, kills, deaths }) => ({ id, name, team, avatar, kills, deaths }));
const tell = (room, m, skip) => { for (const p of room.players.values()) if (p !== skip) p.link.send(m); };
const scores = (room) => ({ type: 'score', teams: room.teams, players: list(room), goal: GOAL[room.mode] });

function join(p, { room: name, mode, name: player, avatar }) {
  mode = mode === 'ffa' ? 'ffa' : 'team';
  const key = `${clean(name, 40) || 'stockholm'}:${mode}`;
  let room = rooms.get(key);
  if (!room) rooms.set(key, room = { key, mode, players: new Map(), teams: { red: 0, blue: 0 }, over: false });
  if (room.players.size >= MAX) return p.link.send({ type: 'full' });
  const count = (t) => [...room.players.values()].filter((q) => q.team === t).length;
  Object.assign(p, { room, name: clean(player, 16) || `Player ${p.id}`, avatar: clean(avatar, 16), kills: 0, deaths: 0 });
  p.team = mode === 'team' ? (count('red') <= count('blue') ? 'red' : 'blue') : `p${p.id}`;
  room.players.set(p.id, p);
  p.link.send({ type: 'welcome', id: p.id, team: p.team, mode, players: list(room), teams: room.teams, goal: GOAL[mode] });
  tell(room, { type: 'joined', player: list(room).find((q) => q.id === p.id) }, p);
}

function leave(p) {
  const room = p.room; if (!room) return;
  room.players.delete(p.id); p.room = null;
  if (!room.players.size) rooms.delete(room.key); else tell(room, { type: 'left', id: p.id });
}

function handle(p, m) {
  if (m.type === 'join') { leave(p); return join(p, m); }
  const room = p.room; if (!room) return;
  const to = room.players.get(m.to);
  switch (m.type) {
    case 'state': case 'shot': case 'nade': tell(room, { ...m, id: p.id }, p); break;      // bara vidare till de andra
    case 'hit':                                       // skytten säger att den träffade, offret räknar skadan
      if (to && to !== p && (room.mode === 'ffa' || to.team !== p.team) && !room.over) to.link.send({ type: 'hit', by: p.id, dmg: Math.min(+m.dmg || 0, 600), part: m.part, from: m.from, weapon: m.weapon });
      break;
    case 'died': {                                    // offret säger att det dog, och vem som dödade
      if (room.over) break;
      const by = room.players.get(m.by), fair = by && by !== p && (room.mode === 'ffa' || by.team !== p.team);
      p.deaths++; if (fair) { by.kills++; if (room.mode === 'team') room.teams[by.team]++; }
      tell(room, { type: 'kill', killer: fair ? by.id : null, victim: p.id, weapon: clean(m.weapon, 24) });
      tell(room, scores(room));
      const best = fair && (room.mode === 'team' ? room.teams[by.team] : by.kills);
      if (best >= GOAL[room.mode]) {
        room.over = true; tell(room, { type: 'end', winner: room.mode === 'team' ? by.team : by.id, name: by.name });
        setTimeout(() => {                           // ny match efter en stund
          if (!rooms.has(room.key)) return;
          room.over = false; room.teams = { red: 0, blue: 0 }; for (const q of room.players.values()) q.kills = q.deaths = 0;
          tell(room, { type: 'restart' }); tell(room, scores(room));
        }, 10000);
      }
      break;
    }
    case 'avatar': p.avatar = clean(m.avatar, 16); tell(room, { type: 'avatar', id: p.id, avatar: p.avatar }, p); break;
  }
}

const server = http.createServer((req, res) => {     // vanliga besök får bara ett svar om att servern lever
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(`Around the block server. ${[...rooms.values()].reduce((n, r) => n + r.players.size, 0)} playing.\n`);
});
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') return socket.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.setNoDelay(true);
  const p = { id: nextId++ };
  p.link = connect(socket, (m) => handle(p, m), () => leave(p));
});
server.listen(PORT, () => console.log(`Around the block server on port ${PORT}`));
