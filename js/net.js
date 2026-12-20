// Spela mot andra över nätet. Vi skickar var vi är och när vi skjuter, och visar de andra spelarna.
// Skytten avgör om ett skott träffar, offret räknar skadan själv (med väst och allt) och säger till när det dör.
import * as THREE from 'three';
import { AVATAR_TINT } from './parts.js';
import { nameTag } from './enemies.js';

// Adressen till servern på nätet (Render.com, se README).
const ONLINE = 'wss://city-shooter.onrender.com';
const query = new URLSearchParams(location.search).get('server');
export const SERVER = query ?? (location.hostname.endsWith('github.io') ? ONLINE : `ws://${location.hostname || '127.0.0.1'}:8738`);
export const TEAM_COLOR = { red: '#ff5a4e', blue: '#4dabf7' };

const RATE = 1 / 20, A = new THREE.Vector3();
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), arr = (v) => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];

export class Net {
  constructor(game) {
    this.game = game; this.players = new Map(); this.caster = new THREE.Raycaster(); this.wait = 0;
    this.id = null; this.team = null; this.mode = 'team'; this.stats = []; this.on = false;
    this.phase = 'waiting'; this.round = 0; this.endsAt = 0; this.wins = { red: 0, blue: 0 }; this.winner = null; this.alive = new Set();
  }

  get teamPlay() { return this.mode === 'team'; }
  friend(team) { return this.teamPlay && team === this.team; }
  name(id) { return id === this.id ? 'You' : this.players.get(id)?.name ?? 'Someone'; }
  me() { return this.stats.find((p) => p.id === this.id) ?? { kills: 0, deaths: 0, wins: 0 }; }
  get timeLeft() { return Math.max(0, (this.endsAt - performance.now()) / 1000); }

  // Läget i rundan från servern: fas, tid kvar, vinster, vem som lever och vilket lag alla är i.
  roundInfo(m) {
    Object.assign(this, { phase: m.phase, round: m.round, endsAt: performance.now() + m.left, wins: m.wins, winner: m.winner, stats: m.players });
    this.alive = new Set(m.players.filter((p) => p.alive).map((p) => p.id));
    for (const p of m.players) {
      if (p.id === this.id) this.team = p.team;
      const r = this.players.get(p.id); if (r && r.team !== p.team) { r.team = p.team; this.body(r); }
    }
  }

  // Vem man tittar på när man är ute: helst en lagkamrat.
  watch() {
    const live = [...this.players.values()].filter((r) => r.alive && r.target && this.alive.has(r.id));
    return live.find((r) => this.friend(r.team)) ?? live[0] ?? null;
  }

  // Ansluter och går med i rummet. Gratisservern kan sova och ta en stund att vakna.
  connect(opts) {
    this.close();
    return new Promise((ok, fail) => {
      if (!SERVER) return fail(new Error('The online server is not set up yet.'));
      let ws; try { ws = this.ws = new WebSocket(SERVER); } catch { return fail(new Error('Could not reach the server.')); }
      const timer = setTimeout(() => { ws.close(); fail(new Error('The server did not answer. Try again in a minute.')); }, 75000);
      ws.onopen = () => this.send({ type: 'join', ...opts });
      ws.onerror = () => { clearTimeout(timer); fail(new Error('Could not reach the server.')); };
      ws.onclose = () => { clearTimeout(timer); if (this.on) { this.on = false; this.clear(); this.onLost?.(); } };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.type === 'welcome') { clearTimeout(timer); this.on = true; ok(m); }
        if (m.type === 'full') { clearTimeout(timer); ws.close(); fail(new Error('That match is full.')); }
        this.receive(m);
      };
    });
  }

  close() { const ws = this.ws; this.ws = null; this.on = false; this.clear(); ws?.close(); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }

  clear() { for (const r of this.players.values()) this.game.scene.remove(r.e.root, r.e.shadow); this.players.clear(); }

  add(p) {
    if (p.id === this.id || this.players.has(p.id)) return;
    const r = { ...p, target: null, vel: new THREE.Vector3(), alive: true, seenAt: -99 };
    this.players.set(p.id, r); this.body(r);
  }
  body(r) {                                          // kroppen byggs om när någon byter avatar
    const { enemies, scene } = this.game, type = enemies.models[r.avatar] ? r.avatar : 'soldier';
    if (r.e) scene.remove(r.e.root, r.e.shadow);
    const e = r.e = enemies.make(type, 0, 0, null, AVATAR_TINT[type]); e.see = true; e.low = 0; e.hp = 100;
    e.tag = nameTag(r.name, this.teamPlay ? TEAM_COLOR[r.team] : '#ff5a4e'); e.tag.position.y = e.M.leg * 2 + e.M.neck + 0.5; e.root.add(e.tag);
    e.root.visible = e.shadow.visible = !!r.target; scene.add(e.root, e.shadow);
  }

  receive(m) {
    const g = this.game, r = this.players.get(m.id);
    switch (m.type) {
      case 'welcome':
        Object.assign(this, { id: m.id, team: m.team, mode: m.mode }); this.roundInfo(m);
        for (const p of m.players) this.add(p);
        break;
      case 'round': {
        const old = this.round, was = this.phase; this.roundInfo(m);
        if (!g.started) break;
        if (m.phase === 'live' && m.round !== old) g.roundStart();
        else if (m.phase === 'end') g.roundEnd(m);
        else if (m.phase === 'waiting' && was !== 'waiting') g.roundWaiting();
        break;
      }
      case 'joined': this.add(m.player); this.stats.push(m.player); g.feed(`${m.player.name} joined`); break;
      case 'left': if (r) { g.feed(`${r.name} left`); g.scene.remove(r.e.root, r.e.shadow); this.players.delete(m.id); } this.stats = this.stats.filter((p) => p.id !== m.id); break;
      case 'avatar': if (r) { r.avatar = m.avatar; this.body(r); } break;
      case 'state': if (r) this.state(r, m); break;
      case 'shot':
        if (!r) break;
        r.seenAt = g.time; r.e.recoil = 1;
        if (m.t) g.fx.tracer(v3(m.f), v3(m.t)); g.fx.addFlash(v3(m.f), 0.7); g.sound.play(m.s, v3(m.f));
        break;
      case 'nade': if (r) { r.seenAt = g.time; g.remoteExplosive(m); } break;
      case 'hit': g.hurt(m.dmg, v3(m.from), m.by, m.weapon); break;
      case 'kill': {
        const v = this.players.get(m.victim); if (m.out) this.alive.delete(m.victim);
        if (v && v.alive) { v.alive = false; this.fall(v); }
        g.feed(m.killer ? `${this.name(m.killer)} killed ${this.name(m.victim)}${m.weapon ? ` (${m.weapon})` : ''}` : `${this.name(m.victim)} died`);
        if (m.killer === this.id) { g.mark('kill'); g.sound.play('kill'); }
        break;
      }
      case 'score': Object.assign(this, { stats: m.players, wins: m.wins }); break;
    }
  }

  state(r, m) {
    const first = !r.target; r.target = v3(m.p); r.vel.set(...m.v); r.yaw = m.y; r.pitch = m.x; r.crouch = m.c;
    if (m.a && !r.alive) { r.alive = true; this.revive(r); }
    if (!m.a) {                                      // död eller tittar på: kroppen ligger kvar om den föll, annars syns den inte
      if (r.alive) { r.alive = false; if (!r.e.dead) r.e.root.visible = r.e.shadow.visible = false; }
      return;
    }
    if (first || r.e.pos.distanceTo(r.target) > 6) r.e.pos.copy(r.target);       // första gången eller efter en ny start: hoppa dit
    r.e.root.visible = r.e.shadow.visible = true;
  }

  fall(r) {                                          // samma fall som fienderna
    const e = r.e; e.hp = 0; e.burst = 0; e.dead = 0.001; e.fall = Math.random() < 0.5 ? 1 : -1; e.lean = (Math.random() - 0.5); e.vel.copy(r.vel); e.tag.visible = false;
  }
  revive(r) {
    const e = r.e; e.hp = 100; e.dead = 0; e.root.rotation.x = e.root.rotation.z = 0; e.tag.visible = true; e.shadow.visible = true;
  }

  // Varje bildruta: skicka vår position och flytta de andra mjukt mot där de senast var.
  update(dt) {
    const g = this.game, p = g.player;
    if ((this.wait -= dt) <= 0 && this.on) {
      this.wait = RATE;
      this.send({ type: 'state', p: arr(p.pos), v: arr(p.vel), y: +p.yaw.toFixed(3), x: +p.pitch.toFixed(3), c: p.low > 0.5 ? 1 : 0, a: g.over ? 0 : 1 });
    }
    const k = 1 - Math.exp(-dt * 14);
    for (const r of this.players.values()) {
      const e = r.e; if (!r.target) continue;
      e.time += dt;
      if (!r.alive) { if (e.dead) this.game.enemies.die(e, dt); continue; }
      const ox = e.pos.x, oz = e.pos.z; e.pos.lerp(r.target, k);
      const yaw = r.yaw + Math.PI; e.spin = 0; e.yaw = yaw; e.pitch = r.pitch; e.off = 0; e.wantCrouch = !!r.crouch;
      e.vel.copy(r.vel); e.real = 1; e.phase += Math.hypot(e.pos.x - ox, e.pos.z - oz) * 4;
      g.enemies.pose(e, dt);
    }
  }

  // Träffar kulan någon av de andra före avståndet max? Lagkamrater går kulan igenom.
  raycast(o, d, max) {
    this.caster.set(o, d); this.caster.far = max; let best = null;
    for (const r of this.players.values()) {
      const e = r.e; if (!r.alive || !r.target || this.friend(r.team)) continue;
      A.copy(e.pos); A.y += 1; A.sub(o); const t = A.dot(d); if (t < -1.5 || t - 1.5 > max || A.lengthSq() - t * t > 2.2) continue;
      e.root.updateMatrixWorld(true);
      for (const h of this.caster.intersectObjects(e.meshes, false)) if (!best || h.distance < best.dist) best = { dist: h.distance, point: h.point, remote: r, part: h.object.userData.part };
    }
    return best;
  }

  // Kniven: närmaste fiende rakt framför.
  reach(o, d, range) {
    let best = null, near = range;
    for (const r of this.players.values()) {
      if (!r.alive || !r.target || this.friend(r.team)) continue;
      A.copy(r.e.pos).setY(Math.min(o.y, r.e.pos.y + 1.6)).sub(o); const l = A.length();
      if (l < near && A.dot(d) / l > 0.65) { near = l; best = { remote: r, dist: l }; }
    }
    return best;
  }

  shot(from, to, sound) { this.send({ type: 'shot', f: arr(from), t: to ? arr(to) : null, s: sound }); }
  hit(r, dmg, part, from, weapon) { this.send({ type: 'hit', to: r.id, dmg: Math.round(dmg), part, from: arr(from), weapon }); }
  died(by, weapon) { this.send({ type: 'died', by, weapon }); }
  explosive(m) { this.send({ type: 'nade', ...m }); }
  avatar(id) { this.send({ type: 'avatar', avatar: id }); }

  // Pilar på kartan: lagkamrater syns alltid, fiender bara en stund efter att de skjutit.
  dots(dot) {
    for (const r of this.players.values()) {
      if (!r.alive || !r.target) continue;
      if (this.friend(r.team)) dot(r.e.pos.x, r.e.pos.z, '#4dabf7', 2.4, true);
      else if (this.game.time - r.seenAt < 2) dot(r.e.pos.x, r.e.pos.z, '#d6182b', 2.4, true);
    }
  }
  enemiesNear(x, z, d) {                             // för att inte födas mitt framför någon
    for (const r of this.players.values()) if (r.alive && r.target && !this.friend(r.team) && Math.hypot(r.target.x - x, r.target.z - z) < d) return true;
    return false;
  }
}
