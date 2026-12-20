// Själva spelet: vågor av fiender, skott, hälsa, ammunition, poäng och allt som syns på skärmen.
import * as THREE from 'three';
import { BOUNDS, ID, SITE, heightAt, placeAt } from './site.js';
import { World, Nav } from './world.js';
import { Effects } from './effects.js';
import { BOSSES, Enemies } from './enemies.js';
import { Weapon } from './weapon.js';
import { ARSENAL, GRENADES, LOADOUT } from './arsenal.js';
import { Explosives } from './explosives.js';
import { AVATAR_TINT, Part } from './parts.js';
import { Net } from './net.js';
import { fullscreen } from './menu.js';
import { Pickups } from './pickups.js';

const $ = (id) => document.getElementById(id);
const DAMAGE = { head: 2.6, torso: 1, aim: 0.8, thigh: 0.7, shin: 0.6 };
// hurt = hur mycket skada du tar, shooters = fler eller färre som skjuter samtidigt, points = poängfaktor
const DIFFICULTY = { easy: { hurt: 0.55, shooters: -1, points: 0.5 }, normal: { hurt: 1, shooters: 0, points: 1 }, hard: { hurt: 1.45, shooters: 1, points: 1.5 } };
const { crates: CRATES, vests: VESTS, spawn: SPAWN } = SITE, BEST = ID === 'stockholm' ? 'gamlastan.best' : `gamlastan.best.${ID}`;   // ett rekord per stad
const FOV = 72, ARMOR = 100;
const angle = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// Kameralägen. back = hur långt bakom, side = åt höger, up = uppåt, räknat från ögonen.
export const VIEWS = { first: null, shoulder: { back: 2.2, side: 0.8, up: 0.22 }, far: { back: 4.2, side: 0.3, up: 0.8 } };
const VIEW_NAMES = { first: 'First person', shoulder: 'Over the shoulder', far: 'Third person' };

export class Game {
  constructor({ scene, camera, player, solids, meshes, sun, sound }) {
    Object.assign(this, { scene, camera, player, sun, sound });
    this.world = player.world = new World(solids, meshes);
    this.nav = new Nav(solids);
    this.fx = new Effects(scene);
    this.enemies = new Enemies(scene, this.world, this.nav, this.fx, sound);
    this.weapon = new Weapon(scene.environment, sun);
    this.explosives = new Explosives(scene, this.world, this.fx, sound, (p, def, owner) => this.boom(p, def, owner));
    this.net = new Net(this); this.online = false;
    this.mouse = { fire: false, click: false, aim: false, dx: 0, dy: 0 };
    this.loadout = { ...LOADOUT }; this.nade = GRENADES[0];
    player.onSlide = () => sound.play('slide');
    this.started = false; this.over = false; this.difficulty = 'normal'; this.d = new THREE.Vector3(); this.map = this.drawMap();
    this.crates = CRATES.map(([x, z]) => this.crate(x, z));
    this.pickups = new Pickups(scene, this.nav, this.world);
    this.vests = [...VESTS, ...this.pickups.vests].map(([x, z]) => this.vest(x, z));
    try { this.best = +localStorage.getItem(BEST) || 0; } catch { this.best = 0; }
    this.view = 'first'; this.eye = new THREE.Vector3(); this.pivot = new THREE.Vector3(); this.shot = new THREE.Vector3();
    this.setAvatar('soldier');
  }

  // Spelarens kropp i tredjeperson. Byts när man väljer en annan avatar i menyn.
  setAvatar(id) {
    if (this.me?.avatar === id) return;
    const old = this.me, type = this.enemies.models[id] ? id : 'soldier';
    if (old) this.scene.remove(old.root, old.shadow);
    this.me = this.enemies.make(type, 0, 0, null, AVATAR_TINT[type]); this.me.avatar = id; this.me.see = true; this.me.root.visible = this.me.shadow.visible = false;
    if (old) { this.me.pos.copy(old.pos); this.me.yaw = old.yaw; }
    this.scene.add(this.me.root, this.me.shadow);
    if (this.online) this.net.avatar(id);
  }

  // Byt kameraläge med V. Sparas av menyn.
  cycleView() {
    const k = Object.keys(VIEWS); this.view = k[(k.indexOf(this.view) + 1) % k.length];
    this.toast(VIEW_NAMES[this.view], 'Press V to change view', 1.2); this.onView?.(this.view);
  }

  // Var kameran ska stå. I tredjeperson flyttas den bakåt, men aldrig in i en vägg.
  // Kulorna går från pivot, så de träffar exakt där siktet är mitt på skärmen.
  placeView() {
    const { camera: c, player: p, weapon: w } = this, v = VIEWS[this.view], show = !!v && p.active && !w.scoped && !(this.online && this.over);
    this.me.root.visible = this.me.shadow.visible = show; this.eye.copy(c.position); this.pivot.copy(c.position); this.third = show;
    if (!show) return;
    c.updateMatrixWorld(); const k = 1 - w.ads * 0.5, right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), back = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 2);
    const side = Math.min(v.side * k, this.world.solidDistance(this.eye, right, v.side + 0.3) - 0.3), up = Math.min(v.up * k, this.world.solidDistance(this.eye, new THREE.Vector3(0, 1, 0), v.up + 0.3) - 0.3);
    this.pivot.copy(this.eye).addScaledVector(right, Math.max(0, side)).y += Math.max(0, up);
    const room = this.world.solidDistance(this.pivot, back, v.back * k + 0.35) - 0.35;
    c.position.copy(this.pivot).addScaledVector(back, Math.max(0.2, Math.min(v.back * k, room)));
  }
  restoreView() { this.camera.position.copy(this.eye); }

  // Spelarens kropp rör sig som fienderna.
  moveMe(dt) {
    const { me: e, player: p } = this, yaw = p.yaw + Math.PI, moved = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
    e.spin = dt ? angle(e.yaw, yaw) / dt : 0; e.yaw = yaw; e.pitch = p.pitch; e.off = 0; e.time += dt; e.wantCrouch = p.low > 0.45;
    e.vel.copy(p.vel); e.real = 1; if (moved < 2) e.phase += moved * 4; e.pos.copy(p.pos);
    this.enemies.pose(e, dt);
  }

  crate(x, z) {                                        // grön ammunitionslåda
    const g = new Part().box(0.8, 0.36, 0.45, 0, 0.18, 0, 0x4d6b36).box(0.84, 0.06, 0.49, 0, 0.36, 0, 0x3c552a).box(0.84, 0.05, 0.49, 0, 0.04, 0, 0x3c552a).box(0.12, 0.1, 0.03, 0, 0.29, 0.24, 0xd9c25a);
    for (const s of [-0.16, 0, 0.16]) g.limb([s, 0.18, 0.23], [s, 0.27, 0.23], 0.025, 0.012, 0xe0b040, false, 8);
    const m = new THREE.Mesh(g.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, heightAt(x, z), z); m.rotation.y = x; this.scene.add(m);
    return { x, z, m, wait: 0 };
  }

  vest(x, z) {                                         // skyddsväst att plocka upp, står lutad på en liten pall
    const V = 0x24466e, g = new Part().box(0.6, 0.3, 0.45, 0, 0.15, 0, 0x8d6a42).box(0.46, 0.46, 0.13, 0, 0.55, 0.06, V).box(0.46, 0.46, 0.1, 0, 0.55, -0.08, V);
    for (const s of [-1, 1]) g.box(0.1, 0.2, 0.24, s * 0.15, 0.86, 0, V).box(0.02, 0.3, 0.2, s * 0.235, 0.5, 0, 0x16202c);
    for (const y of [0.42, 0.52]) g.box(0.4, 0.04, 0.02, 0, y, 0.13, 0x16202c);
    g.box(0.34, 0.07, 0.02, 0, 0.68, 0.13, 0xdfe7ee);
    const m = new THREE.Mesh(g.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, heightAt(x, z), z); m.rotation.y = x + 1; this.scene.add(m);
    return { x, z, m, wait: 0 };
  }

  reset() {
    this.enemies.clear(); this.bossFor = 0; this.explosives.clear(); this.fx.clearSmoke(); this.pickups.reset(); this.weapon.reset(this.loadout); this.player.place(...SPAWN);
    this.nade = GRENADES.find((d) => d.id === this.loadout.grenade); this.slotShown = null;
    $('slots').innerHTML = this.weapon.slots.map((k, i) => `<li><b>${i + 1}</b> ${ARSENAL[k].name}</li>`).join('') + `<li><b>G</b> ${this.nade.name}</li>`;
    this.diff = DIFFICULTY[this.online ? 'normal' : this.difficulty];
    Object.assign(this, { started: true, record: false, over: false, health: 100, armor: ARMOR, grenades: this.nade.max, throwWait: 0, sinceHurt: 99, slotTime: 5, score: 0, kills: 0, wave: 0, queue: [], pause: 2.5, navTimer: 0, spawnTimer: 0, time: 0, shake: 0, place: '', stepAt: 0 });
    this.mouse.fire = this.mouse.aim = this.mouse.click = false;
    for (const c of [...this.crates, ...this.vests]) { c.wait = 0; c.m.visible = true; }
    for (const id of ['hurt', 'marker', 'toast', 'arrow', 'scope']) $(id).style.opacity = 0;
    document.body.classList.remove('dead');
    if (this.online) {
      this.pause = Infinity; this.respawn(true); this.out = false;
      if (this.net.phase === 'live' && !this.net.alive.has(this.net.id)) { this.over = this.out = true; this.deadFor = 99; this.toast('Round in progress', 'You play from the next round. Until then you watch.', 3.5); }
      else this.toast(this.net.teamPlay ? `You are on the ${this.net.team} team` : 'Everyone against everyone', 'If you die you are out until the next round', 3.5);
    }
    this.hud();
  }

  leave() {                                            // tillbaka till startmenyn
    this.goOffline(); this.enemies.clear(); this.explosives.clear(); this.started = false; this.over = false;
  }

  // ---- Spel över nätet ----
  async goOnline(opts) { await this.net.connect(opts); this.online = true; this.started = false; }
  goOffline() { if (this.online) { this.net.close(); this.online = false; this.started = false; } }

  // Ny start på en plats där ingen fiende står nära eller ser en.
  respawn(first = false) {
    const v = new THREE.Vector3(), eye = new THREE.Vector3(), net = this.net;
    const mid = (BOUNDS.x0 + BOUNDS.x1) / 2, side = (x) => !net.teamPlay || (net.team === 'red' ? x < mid - 12 : x > mid + 12);   // lagen börjar på var sin sida
    const safe = (x, z) => { if (!side(x) || net.enemiesNear(x, z, 28)) return false; v.set(x, heightAt(x, z) + 1.6, z);
      for (const r of net.players.values()) if (r.alive && r.target && !net.friend(r.team) && this.world.clear(v, eye.copy(r.target).setY(r.target.y + 1.6))) return false; return true; };
    this.nav.update(SPAWN[0], SPAWN[1]);
    const s = this.nav.spot(0, 400, safe) ?? this.nav.spot(0, 400, (x, z) => side(x) && !net.enemiesNear(x, z, 15)) ?? this.nav.spot(0, 400, () => true) ?? SPAWN;
    this.player.place(s[0], s[1], Math.random() * 6.283, 0);
    Object.assign(this, { over: false, out: false, health: 100, armor: ARMOR, grenades: this.nade.max, sinceHurt: 99, lastBy: null });
    if (!first) this.weapon.reset(this.loadout);
    document.body.classList.remove('dead');
  }

  // Rundor: alla föds på nytt när en runda börjar.
  roundStart() { for (const q of this.net.players.values()) q.e.tag.visible = q.alive; this.respawn(); this.toast(`Round ${this.net.round}`, this.net.teamPlay ? `You are on the ${this.net.team} team` : 'Last one standing wins', 2.5); }
  roundEnd(m) {
    const n = this.net, who = n.teamPlay ? (m.winner ? `${m.winner === 'red' ? 'Red' : 'Blue'} team wins the round` : 'Draw') : m.winner === n.id ? 'You win the round!' : m.winner ? `${n.name(m.winner)} wins the round` : 'Draw';
    this.toast(m.round ? who : 'Get ready', 'Next round starts in 6 seconds', 5.5);
  }
  roundWaiting() { this.toast('Waiting for players', 'Free play until more join', 3); if (this.over) this.respawn(); }

  // Ute ur rundan: kameran följer en som lever.
  spectate(dt) {
    const r = this.net.watch(), c = this.camera; this.watching = r?.name ?? '';
    for (const q of this.net.players.values()) q.e.tag.visible = q.alive && q !== r;        // namnet på den man följer skymmer annars allt
    if (!r) return;
    const e = r.e, back = new THREE.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw)), head = new THREE.Vector3(e.pos.x, e.pos.y + 2.1, e.pos.z);
    const room = this.world.solidDistance(head, back, 3.6) - 0.3, want = head.addScaledVector(back, Math.max(0.3, Math.min(3.2, room)));
    c.position.lerp(want, 1 - Math.exp(-dt * 8)); c.rotation.set(r.pitch * 0.6 - 0.18, r.yaw, 0);
  }

  // Granat eller raket från någon annan på nätet.
  remoteExplosive(m) {
    const def = m.k === 'r' ? ARSENAL.find((d) => d.rocket) : GRENADES.find((d) => d.id === m.d); if (!def) return;
    const p = new THREE.Vector3(...m.p), v = new THREE.Vector3(...m.v);
    if (m.k === 'r') { this.explosives.launchRocket(p, v, m.l, def, m.id); this.sound.play('rocket', p); } else this.explosives.grenade(p, v, def, m.id);
  }

  feed(text) { const li = document.createElement('li'); li.textContent = text; $('feed').prepend(li); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => li.remove(), 4000); }

  nextWave() {
    const w = ++this.wave, q = [], add = (t, n) => { for (let i = 0; i < n; i++) q.push(t); };
    if (w === 1) add('swat', 4); else if (w === 2) add('soldier', 5); else if (w === 3) { add('robot', 2); add('swat', 3); }
    else { const n = Math.min(26, 4 + w * 2), r = Math.min(7, w >> 1); add('robot', r); add('soldier', (n - r) >> 1); add('swat', (n - r + 1) >> 1); }
    for (let i = q.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [q[i], q[j]] = [q[j], q[i]]; }
    this.queue = q; this.sound.play('wave');
    this.enemies.maxShooters = Math.max(1, this.diff.shooters + Math.min(5, 2 + (w >> 1) * 0.5 | 0));             // fler vågar skjuta samtidigt ju längre man kommer
    this.toast(`Wave ${w}`, ['SWAT team moving in', 'Soldiers incoming', 'Robots incoming. Aim for the head.'][w - 1] ?? `${q.length} enemies incoming`, 3.2);
  }

  // Efter varje våg kommer en boss: Dani, Lightskin, Omar och Abdi, sedan samma igen men starkare.
  spawnBoss() {
    const n = this.wave - 1, base = BOSSES[n % BOSSES.length], up = 1 + 0.4 * Math.floor(n / BOSSES.length);
    const def = { ...base, hp: Math.round(base.hp * up), armor: Math.round(base.armor * up), points: Math.round(base.points * up) };
    const eye = this.camera.position, v = new THREE.Vector3(), hidden = (x, z) => !this.world.clear(v.set(x, heightAt(x, z) + 1.6, z), eye);
    const s = this.nav.spot(30, 70, hidden) ?? this.nav.spot(25, 120, () => true);
    if (!s) return false;
    this.enemies.spawn(def.model, ...s, def); this.sound.play('wave'); this.toast(`Boss: ${def.name}`, def.line, 3.5);
    return true;
  }

  spawnEnemy() {
    const eye = this.camera.position, v = new THREE.Vector3(), hidden = (x, z) => !this.world.clear(v.set(x, heightAt(x, z) + 1.6, z), eye);
    const s = this.nav.spot(32, 75, hidden) ?? this.nav.spot(25, 120, () => true);
    if (s) this.enemies.spawn(this.queue.pop(), ...s);
  }

  fire() {
    const { camera, weapon: w, player } = this, { def } = w, speed = player.pace, s = w.spread(speed);
    camera.updateMatrixWorld();
    const o = (this.third ? this.pivot : camera.position).clone(), hits = new Map(), k = 1 - w.ads * 0.45;
    const aim = () => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * s; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -1).normalize().transformDirection(camera.matrixWorld); };
    const me = this.me, muzzle = this.third ? (me.root.updateMatrixWorld(true), me.aim.localToWorld(new THREE.Vector3(...me.M.muzzle))) : new THREE.Vector3(w.ads > 0.5 ? 0 : 0.13, -0.12, -0.8).applyMatrix4(camera.matrixWorld);
    me.recoil = 1;
    this.sound.play(def.melee ? 'knife' : def.sound);

    if (def.melee) { this.stab(o, aim(), def); if (this.online) this.net.shot(muzzle, null, 'knife'); }
    else if (def.rocket) {
      const d = aim(), wall = this.world.raycast(o, d, 250), end = wall?.point ?? o.clone().addScaledVector(d, 250), path = end.sub(muzzle), dist = path.length();
      this.explosives.launchRocket(muzzle, path.normalize(), Math.max(0.1, dist - 0.15), def);
      if (this.online) this.net.explosive({ k: 'r', p: muzzle.toArray(), v: path.toArray(), l: Math.max(0.1, dist - 0.15) });
    } else {
      let end = null;
      for (let i = 0; i < (def.pellets ?? 1); i++) {
        const d = aim(), wall = this.world.raycast(o, d, def.pellets ? 70 : 320);
        const other = this.online && this.net.raycast(o, d, wall?.dist ?? 320);
        if (other) {                                   // träffade en annan spelare
          const far = def.far ? 1 - 0.5 * Math.min(1, Math.max(0, (other.dist - def.near) / (def.far - def.near))) : 1;
          this.net.hit(other.remote, def.damage * far * DAMAGE[other.part] * this.pickups.factor('damage'), other.part, o, def.name);
          this.fx.bodyHit(other.point, d.clone().negate(), false); this.fx.tracer(muzzle, other.point); end ??= other.point;
          if (i < 1 || !hits.size) { this.sound.play(other.part === 'head' ? 'head' : 'hit'); this.mark(other.part === 'head' ? 'head' : ''); } hits.set(other.remote, 1);
          continue;
        }
        end ??= wall?.point ?? o.clone().addScaledVector(d, 70);
        let body = this.enemies.raycast(o, d, wall?.dist ?? 320), through = def.pierce ? 3 : 1;
        this.fx.tracer(muzzle, (def.pierce ? null : body?.point) ?? wall?.point ?? o.clone().addScaledVector(d, 70));
        while (body && through-- > 0) {                // prickskyttekulan går igenom flera fiender
          const far = def.far ? 1 - 0.5 * Math.min(1, Math.max(0, (body.dist - def.near) / (def.far - def.near))) : 1;
          this.hitEnemy(body, d, def.damage * far, { pierce: def.pierce, quiet: hits.has(body.enemy) }); hits.set(body.enemy, 1);
          if (!through || !def.pierce) break;
          body = this.enemies.raycast(o, d, wall?.dist ?? 320, hits);
        }
        if (wall && (!body || def.pierce)) { this.fx.impact(wall); if (i < 2 && wall.surface !== 'water' && wall.surface !== 'leaf') this.sound.play(wall.surface, wall.point); }
      }
      if (this.online) this.net.shot(muzzle, end, def.sound);
      const side = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), d = aim();      // tomhylsan ut åt höger
      const big = def.pellets || def.pierce ? 1.8 : 1;
      if (!this.third) this.fx.addBit(o.clone().addScaledVector(side, 0.16).add(new THREE.Vector3(0, -0.14, 0)).addScaledVector(d, 0.65), side.multiplyScalar(1.8 + Math.random()).add(new THREE.Vector3(0, 1.8, 0)), 0.008 * big, def.pellets ? 0xb03024 : 0xd9a53a, 1.6, 2.6);
    }
    player.recoil(def.kick * k, (Math.random() - 0.45) * def.kick * 0.7 * k);
  }

  stab(o, d, def) {                                    // kniven når fiender rakt framför, även lite snett
    const other = this.online && this.net.reach(o, d, def.range);
    if (other) { this.net.hit(other.remote, def.damage, 'torso', o, def.name); this.sound.play('hit'); this.mark(''); return; }
    const reach = new THREE.Vector3(); let best = null, score = def.range;
    for (const e of this.enemies.list) {
      if (e.hp <= 0) continue;
      reach.copy(e.pos).setY(Math.min(o.y, e.pos.y + 1.6)).sub(o); const l = reach.length();
      if (l < score && reach.dot(d) / l > 0.65) { score = l; best = e; }
    }
    if (best) { this.hitEnemy({ enemy: best, part: 'torso', point: o.clone().addScaledVector(d, score * 0.75) }, d, def.damage, { pierce: true }); return; }
    const wall = this.world.raycast(o, d, def.range); if (wall) { this.fx.addSparks(wall.point, wall.normal, 5); this.sound.play(wall.surface === 'glass' ? 'glass' : 'stone', wall.point); }
  }

  hitEnemy({ enemy: e, part, point }, d, damage, { pierce = false, quiet = false } = {}) {
    const head = part === 'head', { dead, armor } = this.enemies.damage(e, damage * DAMAGE[part] * this.pickups.factor('damage'), d, { vest: part === 'torso', pierce });
    this.fx.bodyHit(point, d.clone().negate(), e.type === 'robot');
    if (!quiet || dead) this.sound.play(dead ? 'kill' : head ? 'head' : armor ? 'armor' : 'hit');
    this.mark(dead ? 'kill' : head ? 'head' : armor ? 'vest' : '');
    if (dead) this.award(e, head ? ', headshot' : '', head ? 50 : 0);
  }
  mark(kind) {
    const m = $('marker'); if (m.className === 'kill' && this.markerTime > 0.2 && kind !== 'kill') return;
    m.className = kind; m.style.opacity = 1; this.markerTime = kind === 'kill' ? 0.35 : 0.16;
  }
  award(e, note, bonus) {
    const p = Math.round((e.T.points + bonus) * this.diff.points); this.score += p; this.kills++; if (e.boss) this.bossDown = e.boss.name;
    const li = document.createElement('li'); li.textContent = `${e.boss ? `Boss ${e.boss.name}` : e.T.name}${note} +${p}`; $('feed').prepend(li); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => li.remove(), 3500);
  }

  // Explosion: skadar alla i närheten som inte står bakom något. Även dig själv.
  boom(p, def, owner = null) {
    if (def.smoke) { this.fx.smoke(p, def.radius, def.smoke); this.sound.play('smoke', p); return; }
    const y = heightAt(p.x, p.z), from = p.clone(), v = new THREE.Vector3(), inTown = p.x > BOUNDS.x0 && p.x < BOUNDS.x1 && p.z > BOUNDS.z0 && p.z < BOUNDS.z1;
    from.y = Math.max(p.y, inTown ? y : p.y) + 0.35;
    this.fx.blast(from, inTown && p.y - y < 1.2 ? new THREE.Vector3(p.x, y + 0.02, p.z) : null); this.sound.play('boom', p);
    const force = (target) => { const l = from.distanceTo(target); return l > def.radius || (l > 0.8 && !this.world.clear(from, target)) ? 0 : 1 - (l / def.radius) ** 1.6; };
    for (const e of [...this.enemies.list]) {
      if (e.hp <= 0) continue;
      const f = Math.max(force(v.copy(e.pos).setY(e.pos.y + 1)), force(v.setY(e.pos.y + 1.6))); if (f <= 0) continue;
      const d = e.pos.clone().sub(p).setY(0).normalize(), { dead } = this.enemies.damage(e, def.damage * f * this.pickups.factor('damage'), d, { vest: true });
      this.mark(dead ? 'kill' : ''); if (dead) { this.award(e, ', blown up', 25); this.sound.play('kill'); }
    }
    const f = force(this.camera.position), theirs = owner !== null && owner !== undefined, friend = theirs && this.net.friend(this.net.players.get(owner)?.team);
    if (f > 0 && !friend) this.hurt(def.damage * f * (theirs ? 0.6 : 0.3), p, theirs ? owner : null, def.name);
    this.shake = Math.min(1.6, this.shake + Math.max(0, 1.6 - p.distanceTo(this.camera.position) / 14));
  }

  throwGrenade() {
    if (this.throwWait > 0) return;
    if (!this.grenades) { this.sound.play('click'); this.toast('Out of grenades', 'Get more at a green crate', 1.5); return; }
    const { camera } = this; camera.updateMatrixWorld();
    this.grenades--; this.throwWait = 0.8; this.weapon.dip = 0.8; this.sound.play('knife');
    const d = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld);
    const at = camera.position.clone().addScaledVector(d, 0.3).add(new THREE.Vector3(0, -0.1, 0)), v = this.explosives.throwGrenade(at, d, this.player.vel, this.nade);
    if (this.online) this.net.explosive({ k: 'g', d: this.nade.id, p: at.toArray(), v: v.toArray() });
  }

  pickWeapon(i) { if (this.weapon.select(i)) this.slotTime = 1.8; }
  cycleWeapon(step) { const { slots, next } = this.weapon, n = slots.length; this.pickWeapon(slots[(slots.indexOf(next) + step + n) % n]); }

  hurt(amount, from, by = null, weapon = '') {
    if (this.over) return;
    if (by !== null) { this.lastBy = by; this.lastWeapon = weapon; }
    amount *= this.diff.hurt;
    const stop = Math.min(this.armor, amount * 0.65);                 // västen tar 65 % av skadan tills den är slut
    if (this.armor > 0 && stop === this.armor) this.toast('Armor destroyed', 'Find a new vest, marked blue on the map', 2);
    this.armor -= stop; this.health -= amount - stop; this.sinceHurt = 0; this.shake = Math.min(1, this.shake + 0.4); this.sound.play(stop > 0 ? 'armor' : 'hurt');
    this.hurtFrom = from.clone(); $('arrow').style.opacity = 1; this.arrowTime = 1;
    if (this.health <= 0) this.die();
  }

  die() {
    if (this.online) {                                 // på nätet: KILLED en stund, sedan en ny start
      this.health = 0; this.over = true; this.out = this.net.phase === 'live'; this.respawnIn = this.out ? Infinity : 4; this.deadFor = 0;
      this.net.died(this.lastBy ?? null, this.lastBy != null ? this.lastWeapon : '');
      $('deathkills').textContent = this.lastBy != null ? `by ${this.net.name(this.lastBy)}` : 'You blew yourself up'; document.body.classList.add('dead');
      return;
    }
    this.health = 0; this.over = true; this.record = this.score > this.best;
    if (this.record) { this.best = this.score; try { localStorage.setItem(BEST, this.score); } catch { /* sparas inte i privat läge */ } }
    this.onDeath?.();
  }

  toast(title, text, time) { $('toast').innerHTML = `<b></b><span></span>`; $('toast').firstChild.textContent = title; $('toast').lastChild.textContent = text; $('toast').style.opacity = 1; this.toastTime = time; }

  key(code) {
    if (code === 'KeyR' && this.weapon.startReload()) this.sound.play(this.weapon.def.shells ? 'click' : 'magOut');
    const n = /^Digit([1-9])$/.exec(code)?.[1]; if (n && n <= this.weapon.slots.length) this.pickWeapon(this.weapon.slots[n - 1]);
    if (code === 'KeyQ') this.pickWeapon(this.weapon.last);
    if (code === 'KeyG') this.throwGrenade();
    if (code === 'KeyV') this.cycleView();
    if (code === 'KeyF') fullscreen(!document.fullscreenElement);
    if (code === 'KeyM') this.toast(this.sound.toggle() ? 'Sound off' : 'Sound on', '', 1);
  }

  update(dt) {
    const { player, weapon: w, mouse: m } = this; this.time += dt;
    if (this.online) {
      this.net.update(dt);
      if (this.over) {                                 // död: vänta på ny start
        this.explosives.update(dt, this.enemies); this.fx.update(dt);
        this.deadFor += dt;
        if (this.out) { if (this.deadFor > 3) { document.body.classList.remove('dead'); this.spectate(dt); } }   // ute: titta på de andra
        else if ((this.respawnIn -= dt) <= 0) this.respawn();
        this.hud(dt); return;
      }
    }
    player.slow = w.ads > 0.4 ? 0.55 : 1; player.load = w.def.move * this.pickups.factor('speed'); this.throwWait -= dt; player.noSprint = m.aim || m.fire || w.reload > 0;
    player.update(dt); this.moveMe(dt);
    const speed = player.pace;
    if (player.grounded && player.bob - this.stepAt > Math.PI * 1.15) { this.stepAt = player.bob; this.sound.play('step'); }

    const lit = this.world.solidDistance(this.camera.position, this.sun, 60, player.pos.y + 14) >= 60;
    const r = w.update(dt, { fire: m.fire, click: m.click, aim: m.aim, sprint: player.sprinting, speed, look: { x: m.dx, y: m.dy }, bob: player.bob, lit, sound: this.sound }); m.dx = m.dy = 0; m.click = false;
    if (r === 'shot') this.fire();
    if (r === 'empty') { if (w.startReload()) this.sound.play(w.def.shells ? 'click' : 'magOut'); else { this.sound.play('click'); this.toast('Out of ammo', 'Switch weapon or find a green crate', 2); } }

    if ((this.navTimer -= dt) <= 0) { this.navTimer = 0.45; this.nav.update(player.pos.x, player.pos.z); }
    this.enemies.update(dt, player, (a, f) => this.hurt(a, f));
    this.explosives.update(dt, this.online ? { raycast: (o, d, max) => this.net.raycast(o, d, max) ?? this.enemies.raycast(o, d, max) } : this.enemies);
    if (this.over) return;
    this.fx.update(dt);

    if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.nextWave(); }
    else if (this.queue.length) { if ((this.spawnTimer -= dt) <= 0 && this.enemies.alive < Math.min(4 + this.wave, 9)) { this.spawnTimer = 0.7; this.spawnEnemy(); } }
    else if (!this.enemies.alive && this.bossFor !== this.wave) { this.bossFor = this.wave; this.spawnBoss(); }
    else if (!this.enemies.alive) { this.pause = 6; const bonus = this.wave * 50 * this.diff.points; this.score += bonus; this.toast(this.bossDown ? `${this.bossDown} is down` : 'Wave cleared', `+${bonus} points. Reload and restock.`, 3.5); this.bossDown = null; }

    this.pickups.update(dt, this);
    for (const c of this.crates) {
      if (c.wait > 0) { c.wait -= dt; c.m.visible = c.wait <= 0; continue; }
      if (Math.hypot(player.pos.x - c.x, player.pos.z - c.z) < 1.3 && (w.refill() || this.grenades < this.nade.max)) { this.grenades = this.nade.max; c.wait = 25; c.m.visible = false; this.sound.play('pickup'); this.toast('Ammo restocked', '', 1.2); }
    }
    for (const c of this.vests) {
      if (c.wait > 0) { c.wait -= dt; c.m.visible = c.wait <= 0; continue; }
      if (this.armor < ARMOR && Math.hypot(player.pos.x - c.x, player.pos.z - c.z) < 1.3) { this.armor = ARMOR; c.wait = 35; c.m.visible = false; this.sound.play('pickup'); this.toast('New armor vest', '', 1.2); }
    }
    this.sinceHurt += dt; if (this.sinceHurt > 4) this.health = Math.min(100, this.health + 14 * dt);
    this.shake = Math.max(0, this.shake - dt * 3);
    this.camera.rotation.z = player.tilt + Math.sin(this.time * 47) * 0.012 * this.shake;
    this.camera.fov = FOV + (w.def.aimFov - FOV) * w.ads + player.rush * (1 - w.ads); this.camera.updateProjectionMatrix();
    this.hud(dt, speed);
  }

  set(id, v) { if (this.shown?.[id] !== v) { (this.shown ??= {})[id] = v; $(id).textContent = v; } }

  hud(dt = 0, speed = 0) {
    const w = this.weapon, left = this.queue.length + this.enemies.alive;
    this.set('ammo', w.def.melee ? '' : w.ammo); this.set('reserve', w.def.melee ? '' : Number.isFinite(w.reserve) ? w.reserve : '∞'); this.set('weapon', w.def.name); this.set('nades', `${this.nade.name} ${this.grenades}`);
    $('vestbar').style.width = `${this.armor}%`; $('scope').style.opacity = w.scoped ? 1 : 0;
    if (this.slotShown !== w.next) { this.slotShown = w.next; [...$('slots').children].forEach((li, i) => li.classList.toggle('on', w.slots[i] === w.next)); } this.set('score', this.online ? this.net.me().kills : this.score); this.set('scorelabel', this.online ? 'kills' : 'points'); this.set('place', placeAt(this.player.pos.x, this.player.pos.z));
    this.set('boost', this.pickups.status);
    if (this.online) this.onlineHud(); else this.set('wave', this.wave ? `Wave ${this.wave}` : 'Get ready'); if (!this.online) this.set('left', this.pause > 0 ? '' : left === 1 ? '1 enemy left' : `${left} enemies left`);
    const boss = this.enemies.list.find((e) => e.boss && e.hp > 0); $('boss').style.display = boss ? 'block' : 'none';
    if (boss) { this.set('bossname', boss.boss.name); $('bosshp').style.width = `${Math.max(0, boss.hp / boss.T.hp) * 100}%`; $('bossvest').style.width = `${boss.T.armor ? boss.armor / boss.T.armor * 100 : 0}%`; }
    $('ammo').classList.toggle('low', w.ammo <= w.def.mag / 4); $('bar').style.width = `${this.health}%`; $('bar').classList.toggle('low', this.health < 35); $('reload').style.opacity = w.reload > 0 ? 1 : 0;
    $('hurt').style.opacity = Math.max(0, 1 - this.sinceHurt * 2.5) * 0.6 + Math.max(0, 0.5 - this.health / 100);
    const fade = (id, key, over) => { if (this[key] > 0) { this[key] -= dt; $(id).style.opacity = Math.min(1, Math.max(0, this[key] / over)); } };
    fade('marker', 'markerTime', 0.1); fade('slots', 'slotTime', 0.4); fade('toast', 'toastTime', 0.5); fade('arrow', 'arrowTime', 0.6);
    if (this.arrowTime > 0) { const dx = this.hurtFrom.x - this.camera.position.x, dz = this.hurtFrom.z - this.camera.position.z; $('arrow').style.transform = `rotate(${-Math.atan2(-dx, -dz) + this.player.yaw}rad)`; }
    const cross = $('cross'), gap = Math.tan(w.spread(speed)) / Math.tan(FOV * Math.PI / 360) * innerHeight / 2 + 3;
    cross.style.setProperty('--g', `${gap.toFixed(1)}px`); cross.style.opacity = (w.ads > 0.5 && !w.def.pellets) || w.run > 0.5 || w.reload > 0 ? 0 : 1;
    if ((this.mapTick = (this.mapTick ?? 0) + 1) % 3 === 0) this.radar();
  }

  onlineHud() {
    const n = this.net, t = Math.ceil(n.timeLeft), clock = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    const alive = (team) => n.stats.filter((p) => n.alive.has(p.id) && (!team || p.team === team)).length;
    let line = n.phase === 'waiting' ? (n.teamPlay ? 'Waiting for a player on the other team' : 'Waiting for one more player')
      : n.phase === 'end' ? `Next round in ${t}` : n.teamPlay ? `Round ${n.round} · ${clock} · ${alive('red')} vs ${alive('blue')} left` : `Round ${n.round} · ${clock} · ${alive()} left`;
    if (this.out && this.deadFor > 3) line += this.watching ? ` · You are out, watching ${this.watching}` : ' · You are out';
    this.set('wave', n.teamPlay ? `Red ${n.wins.red} – ${n.wins.blue} Blue` : `${n.me().wins} round ${n.me().wins === 1 ? 'win' : 'wins'}`); this.set('left', line);
  }

  drawMap() {                                          // hela kartan ritas en gång, sedan visas bara en bit av den
    const { nav } = this, c = document.createElement('canvas'); c.width = nav.width; c.height = nav.height; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height);
    nav.blocked.forEach((b, i) => im.data.set(b ? [70, 80, 90, 255] : [196, 190, 176, 255], i * 4)); g.putImageData(im, 0, 0); return c;
  }
  radar() {
    const c = $('map'), g = c.getContext('2d'), R = c.width / 2, S = 2.1, { x, z } = this.player.pos, yaw = this.player.yaw;
    g.save(); g.fillStyle = SITE.water ? '#1f3f4b' : '#46505a'; g.fillRect(0, 0, c.width, c.height); g.translate(R, R); g.rotate(yaw); g.scale(S, S); g.imageSmoothingEnabled = false;
    g.drawImage(this.map, BOUNDS.x0 - x, BOUNDS.z0 - z);
    const dot = (px, pz, color, r, edge) => { let a = px - x, b = pz - z; const l = Math.hypot(a, b), m = R / S - 4; if (l > m) { if (!edge) return; a *= m / l; b *= m / l; } g.fillStyle = color; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
    for (const k of this.crates) if (k.wait <= 0) dot(k.x, k.z, '#2f9e44', 2.2, this.weapon.low);
    for (const k of this.vests) if (k.wait <= 0) dot(k.x, k.z, '#1c7ed6', 2.2, this.armor < 25);
    for (const i of this.pickups.items) if (i.wait <= 0) dot(i.x, i.z, i.k.dot, i.id === 'heavy' ? 2.8 : 2, i.k.urgent?.(this));
    if (this.online) this.net.dots(dot);
    for (const e of this.enemies.list) if (e.hp > 0) dot(e.pos.x, e.pos.z, e.boss ? '#f5c518' : e.type === 'robot' ? '#e8590c' : '#d6182b', e.boss ? 3.6 : e.type === 'robot' ? 2.8 : 2.1, true);
    g.restore(); g.fillStyle = '#f5c518'; g.beginPath(); g.moveTo(R, R - 8); g.lineTo(R + 6, R + 6); g.lineTo(R, R + 3); g.lineTo(R - 6, R + 6); g.fill();
  }
}
