// Server för att spela mot varandra över nätet. Skickar vidare rörelser, skott och träffar mellan spelarna
// i samma rum och håller ordning på lag och poäng. Behöver inget installerat, bara Node:
//   node server/server.mjs            (port 8738, eller PORT om den är satt, som på Render)
import http from 'node:http';
import crypto from 'node:crypto';

const PORT = +process.env.PORT || 8738;
const ROUND = (+process.env.ROUND_SECONDS || 180) * 1000, BREAK = 6000;   // en runda är tre minuter, sedan en kort paus
const MAX = 12;                                      // spelare per rum
const rooms = new Map();                             // namn -> { mode, players, phase, round, wins }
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

// ---- Rum, lag och rundor ----
// En runda pågår i högst ROUND sekunder. Den som dör är ute tills nästa runda.
// Laget (eller spelaren) som har folk kvar när de andra är ute vinner rundan. Tar tiden slut vinner de med flest kvar.
// Är man för få att spela rundor ("waiting") föds man om direkt som förut.
const clean = (s, n) => String(s ?? '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, n);
const all = (room) => [...room.players.values()];
const list = (room) => all(room).map(({ id, name, team, avatar, kills, deaths, wins, alive }) => ({ id, name, team, avatar, kills, deaths, wins, alive }));
const tell = (room, m, skip) => { for (const p of room.players.values()) if (p !== skip) p.link.send(m); };
const count = (room, t) => all(room).filter((q) => q.team === t).length;
const ready = (room) => (room.mode === 'team' ? count(room, 'red') > 0 && count(room, 'blue') > 0 : room.players.size >= 2);
const info = (room) => ({ type: 'round', phase: room.phase, round: room.round, left: Math.max(0, room.endsAt - Date.now()), wins: room.wins, winner: room.winner, players: list(room) });

function balance(room) {                              // jämna lag inför en ny runda, flytta de som kom sist
  if (room.mode !== 'team') return;
  for (;;) {
    const r = count(room, 'red'), b = count(room, 'blue'); if (Math.abs(r - b) < 2) return;
    const from = r > b ? 'red' : 'blue', p = all(room).reverse().find((q) => q.team === from); p.team = from === 'red' ? 'blue' : 'red';
  }
}

function startRound(room) {
  clearTimeout(room.timer); if (!rooms.has(room.key)) return;
  for (const p of room.players.values()) { p.alive = true; p.roundKills = 0; }
  room.winner = null;
  if (!ready(room)) { room.phase = 'waiting'; room.endsAt = 0; tell(room, info(room)); return; }
  balance(room); room.phase = 'live'; room.round++; room.endsAt = Date.now() + ROUND;
  room.timer = setTimeout(() => endRound(room, true), ROUND);
  tell(room, info(room));
}

function endRound(room, timeUp = false) {
  clearTimeout(room.timer); if (!rooms.has(room.key) || room.phase !== 'live') return;
  const alive = all(room).filter((p) => p.alive); let winner = null;
  if (room.mode === 'team') {
    const r = alive.filter((p) => p.team === 'red').length, b = alive.length - r;
    winner = r > b ? 'red' : b > r ? 'blue' : null; if (winner) room.wins[winner]++;
  } else {
    const best = alive.sort((a, b) => b.roundKills - a.roundKills);
    const p = best.length === 1 || (best.length > 1 && best[0].roundKills > best[1].roundKills) ? best[0] : null;
    if (p) { p.wins++; winner = p.id; }
  }
  room.phase = 'end'; room.winner = winner; room.timeUp = timeUp; room.endsAt = Date.now() + BREAK;
  tell(room, info(room));
  room.timer = setTimeout(() => startRound(room), BREAK);
}

function check(room) {                                // ska rundan ta slut, eller kan rundor börja?
  if (room.phase === 'waiting' && ready(room)) {      // nu är vi tillräckligt många: kort paus, sedan första rundan
    room.phase = 'end'; room.winner = null; room.endsAt = Date.now() + BREAK; tell(room, info(room));
    room.timer = setTimeout(() => startRound(room), BREAK); return;
  }
  if (room.phase !== 'live') return;
  const alive = all(room).filter((p) => p.alive);
  if (room.mode === 'team' ? new Set(alive.map((p) => p.team)).size < 2 : alive.length < 2) endRound(room);
}

function join(p, { room: name, mode, name: player, avatar }) {
  mode = mode === 'ffa' ? 'ffa' : 'team';
  const key = `${clean(name, 40) || 'stockholm'}:${mode}`;
  let room = rooms.get(key);
  if (!room) rooms.set(key, room = { key, mode, players: new Map(), wins: { red: 0, blue: 0 }, phase: 'waiting', round: 0, endsAt: 0, winner: null });
  if (room.players.size >= MAX) return p.link.send({ type: 'full' });
  Object.assign(p, { room, name: clean(player, 16) || `Player ${p.id}`, avatar: clean(avatar, 16), kills: 0, deaths: 0, wins: 0, roundKills: 0 });
  p.team = mode === 'team' ? (count(room, 'red') <= count(room, 'blue') ? 'red' : 'blue') : `p${p.id}`;
  p.alive = room.phase !== 'live';                    // mitt i en runda: titta på tills nästa
  room.players.set(p.id, p);
  p.link.send({ ...info(room), type: 'welcome', id: p.id, team: p.team, mode });
  tell(room, { type: 'joined', player: list(room).find((q) => q.id === p.id) }, p);
  check(room);
}

function leave(p) {
  const room = p.room; if (!room) return;
  room.players.delete(p.id); p.room = null;
  if (!room.players.size) { clearTimeout(room.timer); rooms.delete(room.key); return; }
  tell(room, { type: 'left', id: p.id });
  if (!ready(room) && room.phase !== 'waiting') { clearTimeout(room.timer); startRound(room); }      // för få kvar: tillbaka till fritt spel
  else check(room);
}

function handle(p, m) {
  if (m.type === 'join') { leave(p); return join(p, m); }
  const room = p.room; if (!room) return;
  const to = room.players.get(m.to);
  switch (m.type) {
    case 'state': case 'shot': case 'nade': tell(room, { ...m, id: p.id }, p); break;      // bara vidare till de andra
    case 'hit':                                       // skytten säger att den träffade, offret räknar skadan
      if (to && to !== p && to.alive && p.alive && room.phase !== 'end' && (room.mode === 'ffa' || to.team !== p.team)) to.link.send({ type: 'hit', by: p.id, dmg: Math.min(+m.dmg || 0, 600), part: m.part, from: m.from, weapon: m.weapon });
      break;
    case 'died': {                                    // offret säger att det dog, och vem som dödade
      if (room.phase === 'end' || !p.alive) break;
      const by = room.players.get(m.by), fair = by && by !== p && (room.mode === 'ffa' || by.team !== p.team);
      p.deaths++; if (fair) { by.kills++; by.roundKills++; }
      if (room.phase === 'live') p.alive = false;
      tell(room, { type: 'kill', killer: fair ? by.id : null, victim: p.id, weapon: clean(m.weapon, 24), out: !p.alive });
      tell(room, { type: 'score', players: list(room), wins: room.wins });
      check(room);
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
