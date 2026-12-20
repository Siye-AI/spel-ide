// Fienderna: hur de ser ut, rör sig, tänker, skjuter och dör.
import * as THREE from 'three';
import { AVATAR_TINT, buildModels } from './parts.js';

// armor = hur mycket skada västen tål, den skyddar bara bålen
// range = avstånd de helst skjuter från, spread = hur mycket de missar, burst = skott per salva
export const TYPES = {
  swat: { name: 'SWAT', hp: 85, armor: 60, speed: 4.6, range: 13, near: 5, burst: 4, gap: 0.1, rest: 1.5, damage: 4, spread: 0.055, react: 0.45, points: 100 },
  soldier: { name: 'Soldier', hp: 100, armor: 30, speed: 3.5, range: 32, near: 13, burst: 3, gap: 0.14, rest: 2, damage: 6, spread: 0.038, react: 0.7, points: 120 },
  robot: { name: 'Robot', hp: 330, armor: 0, speed: 2.1, range: 26, near: 6, burst: 5, gap: 0.2, rest: 2.1, damage: 9, spread: 0.028, react: 0.8, points: 250 },
};
// Bossar: en kommer efter varje avklarad våg, i den här ordningen. model = vilken kropp de har.
export const BOSSES = [
  { name: 'Dani', model: 'swat', tint: 0xffc04a, hp: 650, armor: 160, speed: 5.4, range: 15, near: 4, burst: 6, gap: 0.08, rest: 1.1, damage: 5, spread: 0.05, react: 0.35, points: 1000, line: 'Fast and close. Keep your distance.' },
  { name: 'Lightskin', model: 'soldier', tint: 0xd8e4ff, hp: 560, armor: 100, speed: 3.9, range: 48, near: 16, burst: 1, gap: 0.1, rest: 1.7, damage: 24, spread: 0.012, react: 0.9, points: 1100, line: 'Sniper. Stay in cover and move between shots.' },
  { name: 'Omar', model: 'robot', tint: 0xff7a5c, hp: 1500, armor: 0, speed: 2.5, range: 30, near: 6, burst: 8, gap: 0.13, rest: 1.8, damage: 10, spread: 0.03, react: 0.6, points: 1300, line: 'Heavy robot. Aim for the head.' },
  { name: 'Abdi', model: 'soldier', tint: 0x9cff8a, hp: 850, armor: 260, speed: 4.1, range: 28, near: 9, burst: 10, gap: 0.09, rest: 2.2, damage: 5, spread: 0.045, react: 0.55, points: 1400, line: 'Machine gunner with heavy armor.' },
];
const BOLT_SPEED = 30;
const rnd = (a) => (Math.random() - 0.5) * 2 * a, gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
const angle = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }, clamp = THREE.MathUtils.clamp;
const FLEX = { swat: 1, soldier: 0.9, robot: 0.35 };       // hur mjukt kroppen följer med
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();

function label(text) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 40; const g = c.getContext('2d');
  g.fillStyle = '#15171b'; g.fillRect(0, 0, 128, 40); g.fillStyle = '#f2f2ee'; g.font = '700 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 22);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t });
}
export function nameTag(text, color = '#f5c518') {    // namnet ovanför bossens eller en annan spelares huvud
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.font = '700 40px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#15171b'; g.strokeText(text, 128, 34); g.fillStyle = color; g.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(1.6, 0.4, 1); return s;
}
function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export class Enemies {
  constructor(scene, world, nav, fx, sound) {
    Object.assign(this, { scene, world, nav, fx, sound });
    this.models = buildModels(); this.maxShooters = 2; this.list = []; this.debris = []; this.caster = new THREE.Raycaster();
    this.mat = { swat: new THREE.MeshLambertMaterial({ vertexColors: true }), robot: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.45 }) };
    this.mat.soldier = this.mat.swat;
    this.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.label = label('SWAT'); this.labelGeo = new THREE.PlaneGeometry(0.26, 0.08);
    this.shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); this.shadowGeo = new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2);
    const bg = new THREE.BoxGeometry(0.04, 0.04, 0.6), bm = new THREE.MeshBasicMaterial({ color: 0xff3a1e, toneMapped: false });
    this.bolts = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(bg, bm); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), life: 0 }; });
  }

  get alive() { return this.list.reduce((n, e) => n + (e.hp > 0), 0); }

  clear() {
    for (const e of this.list) this.scene.remove(e.root, e.shadow);
    for (const d of this.debris) this.scene.remove(d.m);
    for (const b of this.bolts) { b.life = 0; b.m.visible = false; }
    this.list = []; this.debris = [];
  }

  spawn(type, x, z, boss = null) {
    const e = this.make(boss?.model ?? type, x, z, boss);
    this.scene.add(e.root, e.shadow); this.list.push(e); this.pose(e, 0);
    return e;
  }

  // Bygger en kropp. Används för fienderna, bossarna och spelarens egen kropp i tredjeperson.
  make(type, x, z, boss = null, tint = null) {
    const M = this.models[type], T = boss ?? TYPES[type] ?? TYPES.soldier, root = new THREE.Group(), hips = new THREE.Group(), meshes = [];
    const color = boss?.tint ?? tint, base = this.mat[type] ?? this.mat.swat, mat = color ? base.clone() : base; if (color) mat.color.set(color);
    root.rotation.order = 'YXZ'; root.add(hips);
    const mesh = (k, parent, px = 0, py = 0) => {
      const m = new THREE.Mesh(M[k], mat); m.position.set(px, py, 0); m.userData.part = k; parent.add(m); meshes.push(m);
      if (M.glow?.[k]) m.add(new THREE.Mesh(M.glow[k], this.glow));
      return m;
    };
    const torso = mesh('torso', hips), head = mesh('head', torso, 0, M.neck), aim = mesh('aim', torso, 0, M.shoulder);
    const legs = [-1, 1].map((s) => { const t = mesh('thigh', hips, s * M.hip); return { t, s: mesh('shin', t, 0, -M.leg) }; });
    if (M.label && !boss && !tint) for (const s of [1, -1]) { const l = new THREE.Mesh(this.labelGeo, this.label); l.position.set(0, 0.42, s * 0.153); if (s < 0) l.rotation.y = Math.PI; torso.add(l); }
    const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    const e = {
      type, T, M, root, hips, torso, head, aim, legs, meshes, shadow, hp: T.hp, armor: T.armor, pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
      phase: Math.random() * 6, crouch: 0, wantCrouch: false, see: false, seen: 0, look: Math.random() * 0.2, rest: 0.5 + Math.random(), burst: 0, gap: 0, strafe: Math.random() < 0.5 ? -1 : 1, plan: 0, hurt: 0, dead: 0, speedFactor: 0.9 + Math.random() * 0.25,
      seed: Math.random() * 100, time: 0, spin: 0, fwd: 0, side: 0, lx: 0, lz: 0, vx: 0, vz: 0, low: 1, hipY: M.leg * 2, dodge: 0, goal: null, goalTime: 0, boss,
    };
    if (boss) { root.scale.setScalar(1.3); shadow.scale.setScalar(1.4); e.tag = nameTag(boss.name); e.tag.position.y = M.leg * 2 + M.neck + 0.5; root.add(e.tag); }
    e.pos.y = this.world.floor({ x, y: 20, z }); e.pos.y = Math.min(e.pos.y, 20);
    return e;
  }

  // Bilder av avatarerna till menyn, som { id: canvas }.
  pictures(renderer, ids, w = 180, h = 220) {
    const scene = new THREE.Scene(), out = {}, light = new THREE.DirectionalLight(0xffffff, 3), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
    light.position.set(2, 4, 5); scene.add(light, new THREE.HemisphereLight(0xffffff, 0x8d99a3, 2.2));
    renderer.setPixelRatio(1); renderer.setSize(w, h); renderer.setClearColor(0x2a3944);
    for (const id of ids) {
      const e = this.make(id, 0, 0, null, AVATAR_TINT[id]); e.pos.set(0, 0, 0); e.yaw = 0.5; e.see = true; e.low = 0.4; this.pose(e, 0);
      e.root.updateMatrixWorld(true); box.setFromObject(e.root).getSize(size); box.getCenter(mid);
      const k = size.y * 0.56, cam = new THREE.OrthographicCamera(-k * w / h, k * w / h, k, -k, 0.1, 30); cam.position.set(mid.x, mid.y + 0.4, mid.z + 6); cam.lookAt(mid);
      scene.add(e.root); renderer.clear(); renderer.render(scene, cam); scene.remove(e.root);
      const c = out[id] = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
    }
    return out;
  }

  // Träffar kulan en fiende före avståndet max?
  raycast(o, d, max, skip = null) {
    this.caster.set(o, d); this.caster.far = max;
    let best = null;
    for (const e of this.list) {
      if (e.hp <= 0 || skip?.has(e)) continue;
      A.copy(e.pos); A.y += 1; A.sub(o);
      const t = A.dot(d); if (t < -1.5 || t - 1.5 > max || A.lengthSq() - t * t > 2.2) continue;
      e.root.updateMatrixWorld(true);
      for (const h of this.caster.intersectObjects(e.meshes, false)) if (!best || h.distance < best.dist) best = { dist: h.distance, point: h.point, enemy: e, part: h.object.userData.part };
    }
    return best;
  }

  // Returnerar { dead, armor }, där armor betyder att västen tog emot.
  damage(e, amount, dir, { vest = false, pierce = false } = {}) {
    const stop = vest && !pierce ? Math.min(e.armor, amount * 0.7) : 0, armor = stop > 0;
    e.armor -= stop; e.hp -= amount - stop; e.hurt = 1; e.seen = Math.max(e.seen, e.T.react * 0.5); e.alert = true;
    const f = Math.sin(e.yaw) * dir.x + Math.cos(e.yaw) * dir.z, q = Math.cos(e.yaw) * dir.x - Math.sin(e.yaw) * dir.z, hit = Math.min(4.5, 1.5 + amount * 0.05) * FLEX[e.type];
    e.vx += f * hit; e.vz -= q * hit;                  // kroppen rycker till åt det håll kulan går
    if (e.type !== 'robot' && e.hp > 0) {              // kasta sig åt sidan, eller spring i skydd om det är illa
      if (e.hp < e.T.hp * 0.5 && !e.goal && !e.boss && Math.random() < 0.5) e.flee = true;
      else if (e.dodge < -0.9 && Math.random() < 0.6) { e.dodge = 0.42; e.strafe = Math.random() < 0.5 ? -1 : 1; e.wantCrouch = false; }
      else if (e.type === 'soldier' && Math.random() < 0.4) e.wantCrouch = true;
    }
    if (e.hp > 0) return { dead: false, armor };
    e.burst = 0; e.dead = 0.001; if (e.tag) e.tag.visible = false; e.fall = Math.sin(e.yaw) * dir.x + Math.cos(e.yaw) * dir.z > 0 ? 1 : -1; e.lean = rnd(0.5);
    if (e.type === 'robot') this.explode(e, dir);
    return { dead: true, armor };
  }

  // Närmaste plats där spelaren inte ser fienden, och som går att springa rakt till.
  findCover(e, eye) {
    let best = null, near = 9; const from = e.pos.clone(), to = new THREE.Vector3(); from.y += 0.7;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.283, l = 2 + Math.random() * 6; if (l >= near) continue;
      to.set(e.pos.x + Math.cos(a) * l, from.y, e.pos.z + Math.sin(a) * l);
      const c = this.nav.cell(to.x, to.z); if (this.nav.blocked[c] || this.nav.dist[c] > 1e6 || !this.world.clear(from, to)) continue;
      to.y += 0.35; if (this.world.clear(to, eye)) continue;
      near = l; best = { x: to.x, z: to.z };
    }
    return best;
  }

  explode(e, dir) {
    const p = e.pos.clone(); p.y += 1.2; this.fx.explosion(p); this.sound.play('boom', p);
    e.root.updateMatrixWorld(true);
    for (const m of e.meshes) {                        // delarna flyger åt alla håll
      this.scene.attach(m);
      this.debris.push({ m, v: new THREE.Vector3(dir.x * 2 + rnd(3), 2.5 + Math.random() * 3.5, dir.z * 2 + rnd(3)), w: new THREE.Vector3(rnd(6), rnd(6), rnd(6)), life: 7 });
    }
    e.gone = true;
  }

  shoot(e, player, target, hit) {
    e.root.updateMatrixWorld(true);
    const side = e.type === 'robot' && e.burst % 2 ? -1 : 1, m = e.M.muzzle;
    const from = e.aim.localToWorld(new THREE.Vector3(m[0] * side, m[1], m[2]));
    const run = Math.hypot(player.vel.x, player.vel.z), s = e.T.spread * (1 + run * 0.11);
    const dir = D.subVectors(target, from); const dist = dir.length();
    dir.normalize(); dir.x += gauss() * s; dir.y += gauss() * s * 0.7; dir.z += gauss() * s; dir.normalize();
    this.fx.addFlash(from, e.type === 'robot' ? 0.6 : 0.75, e.type === 'robot' ? 0xff6040 : 0xffffff);
    this.sound.play(e.type === 'robot' ? 'laser' : 'enemyShot', from);
    if (e.type === 'robot') {
      const b = this.bolts.find((q) => q.life <= 0); if (!b) return;
      b.m.position.copy(from); b.v.copy(dir).multiplyScalar(BOLT_SPEED); b.m.lookAt(A.copy(from).add(dir)); b.m.visible = true; b.life = 3; b.damage = e.T.damage; b.from = from;
      return;
    }
    const wall = this.world.solidDistance(from, dir, 90), miss = nearPlayer(from, dir, player);
    if (miss.t < wall && miss.gap < 0.32) { hit(e.T.damage, from); this.fx.tracer(from, A.copy(from).addScaledVector(dir, miss.t - 0.4)); return; }
    const end = from.clone().addScaledVector(dir, wall); this.fx.tracer(from, end);
    if (miss.t < wall && miss.gap < 1.6 && dist > 4) this.sound.play('whiz', target);
    if (wall < 90) { const h = this.world.raycast(from, dir, 92); if (h) { this.fx.impact(h); this.sound.play(h.surface === 'glass' ? 'glass' : 'stone', h.point); } }
  }

  update(dt, player, hit) {
    const eye = player.camera.position, chest = B.copy(eye); chest.y -= 0.3;
    const target = chest.clone();
    let shooters = this.list.reduce((n, e) => n + (e.burst > 0), 0);
    for (const e of this.list) {
      if (e.hp <= 0) { this.die(e, dt); continue; }
      const { T } = e, dx = eye.x - e.pos.x, dz = eye.z - e.pos.z, dist = Math.hypot(dx, dz);
      if ((e.look -= dt) <= 0) { e.look = 0.18 + Math.random() * 0.08; A.copy(e.pos); A.y += e.wantCrouch ? 1.1 : 1.55; e.see = dist < 65 && this.world.clear(A, eye) && (dist < 2.5 || !this.fx.hidden(A, eye)); }
      e.seen = e.see ? e.seen + dt : Math.max(0, e.seen - dt * 0.5);
      e.hurt = Math.max(0, e.hurt - dt * 4); e.dodge -= dt; e.time += dt;
      if (e.flee) { e.flee = false; e.goal = this.findCover(e, eye); if (e.goal) { e.goalTime = 2 + Math.random() * 1.4; e.burst = 0; } }
      if (e.goal && (e.goalTime -= dt) <= 0) { e.goal = null; e.wantCrouch = false; }

      // Var ska fienden gå?
      const move = D.set(0, 0, 0), ready = e.see && dist < T.range && !e.goal; let pace = ready ? 0.8 : dist > 24 ? 1.2 : 1;
      if ((e.plan -= dt) <= 0) { e.plan = 0.6 + Math.random() * 1.5; e.drift = rnd(0.35); e.strafe = Math.random() < 0.18 ? 0 : Math.random() < 0.5 ? -1 : 1; e.wantCrouch = e.type === 'soldier' && ready && Math.random() < 0.4; }
      if (e.goal) {                                    // i skydd: spring dit, huka och vänta
        const gx = e.goal.x - e.pos.x, gz = e.goal.z - e.pos.z, l = Math.hypot(gx, gz);
        if (l > 0.5) { move.set(gx / l, 0, gz / l); e.wantCrouch = false; pace = 1.2; } else e.wantCrouch = true;
      } else if (e.dodge > 0 && e.see) { move.set(-dz / (dist || 1) * e.strafe, 0, dx / (dist || 1) * e.strafe); pace = 1.45; }
      else if (!ready) { this.nav.direction(e.pos.x, e.pos.z, move); e.wantCrouch = false; }
      else {
        const nx = dx / (dist || 1), nz = dz / (dist || 1), f = e.type === 'robot' ? (dist > T.near ? 0.8 : 0) : dist < T.near ? -0.8 : dist > T.range * 0.75 ? 0.6 : e.drift ?? 0;
        const side = e.wantCrouch || e.type === 'robot' ? 0 : e.strafe * 0.85; move.set(nx * f - nz * side, 0, nz * f + nx * side);
        if (e.wantCrouch && dist > 8) move.set(0, 0, 0);
      }
      for (const o of this.list) if (o !== e && o.hp > 0) { const ax = e.pos.x - o.pos.x, az = e.pos.z - o.pos.z, q = ax * ax + az * az; if (q < 1.7 && q > 1e-4) { const k = (1.7 - q) * 0.7 / Math.sqrt(q); move.x += ax * k; move.z += az * k; } }
      const l = Math.hypot(move.x, move.z); if (l > 1) move.multiplyScalar(1 / l);
      const sp = T.speed * e.speedFactor * pace * (1 + Math.sin(e.time * 1.7 + e.seed) * 0.1) * (1 - e.hurt * 0.3) * (1 - e.crouch * 0.6), k = 1 - Math.exp(-dt * (e.type === 'robot' ? 5 : e.dodge > 0 ? 14 : 7));
      e.vel.x += (move.x * sp - e.vel.x) * k; e.vel.z += (move.z * sp - e.vel.z) * k;
      const ox = e.pos.x, oz = e.pos.z; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; this.world.collide(e.pos, 0.32, 1.8);
      const gd = this.world.floor(e.pos); e.pos.y += (gd - e.pos.y) * Math.min(1, dt * 14);
      const moved = Math.hypot(e.pos.x - ox, e.pos.z - oz);

      const face = e.see || dist < 5 ? Math.atan2(dx, dz) : moved > 0.2 * dt ? Math.atan2(e.vel.x, e.vel.z) : e.yaw;
      const off = angle(e.yaw, face), most = e.type === 'robot' ? 3 : 8;               // mjuk start och mjukt stopp i svängen
      e.spin = clamp(e.spin + (off * 80 - e.spin * 16) * dt, -most, most); e.yaw += e.spin * dt; e.off = off;
      const aimAt = e.see ? Math.atan2(chest.y - (e.pos.y + (e.M.shoulder + e.hipY) * e.root.scale.y), dist) : 0; e.pitch += (aimAt - e.pitch) * Math.min(1, dt * 9);
      const facing = Math.cos(e.yaw - Math.atan2(dx, dz)) > 0.96;

      // Skjut i salvor, men låt aldrig för många skjuta samtidigt.
      e.rest -= dt;
      if (e.burst <= 0 && ready && e.dodge <= 0 && facing && e.seen > T.react && e.rest <= 0 && (shooters < this.maxShooters || e.boss)) { e.burst = T.burst; e.gap = 0; shooters++; }
      if (e.burst > 0 && (e.gap -= dt) <= 0) {
        if (!ready) e.burst = 0; else { this.shoot(e, player, target, hit); e.burst--; e.gap = T.gap; e.recoil = 1; }
        if (e.burst <= 0) { e.rest = T.rest * (0.75 + Math.random() * 0.6); if (e.type !== 'robot') { if (Math.random() < (e.boss ? 0 : 0.35)) e.flee = true; else if (Math.random() < 0.3) { e.dodge = 0.35; e.strafe = Math.random() < 0.5 ? -1 : 1; } } }
      }
      const real = Math.min(1, moved / dt / (Math.hypot(e.vel.x, e.vel.z) || 1)) || 0;                       // gå inte på stället mot en vägg
      e.phase += moved * (e.type === 'robot' ? 3.2 : 4.4 - Math.min(1, moved / dt / 4.5 || 0) * 1.5); e.real = real;
      this.pose(e, dt);
    }
    this.list = this.list.filter((e) => { if (e.gone) this.scene.remove(e.root, e.shadow); return !e.gone; });
    this.updateBolts(dt, player, hit); this.updateDebris(dt);
  }

  // Hela kroppen följer med: benen går åt det håll man rör sig, överkroppen lutar in i farten och fjädrar,
  // huvudet hålls stilla och vapnet pekar mot målet.
  pose(e, dt) {
    const { M } = e, f = (k) => 1 - Math.exp(-dt * k), q = FLEX[e.type] ?? 1, s = Math.sin(e.yaw), co = Math.cos(e.yaw), t = e.time, calm = e.see ? 0 : 1;
    const vx = e.vel.x * (e.real ?? 0), vz = e.vel.z * (e.real ?? 0), oldF = e.fwd, oldS = e.side;
    e.fwd += (vx * s + vz * co - e.fwd) * f(11); e.side += (vx * co - vz * s - e.side) * f(11);
    e.crouch += ((e.wantCrouch ? 1 : 0) - e.crouch) * f(8); e.recoil = Math.max(0, (e.recoil ?? 0) - dt * 9); e.low += (calm - e.low) * f(6);
    const c = e.crouch, v = Math.hypot(e.fwd, e.side), run = Math.min(1, v / 4.6), go = Math.min(1, v / 0.9), df = v > 0.05 ? e.fwd / v : 0, ds = v > 0.05 ? e.side / v : 0, amp = (0.3 + 0.42 * run) * go * (1 - c * 0.55);

    // Fjädrar för lutningen: fart, acceleration och träffar
    const ax = dt ? (e.fwd - oldF) / dt : 0, az = dt ? (e.side - oldS) / dt : 0;
    const tx = 0.05 + c * 0.2 + (e.fwd * 0.042 + clamp(ax, -14, 14) * 0.012) * q, tz = -(e.side * 0.038 + clamp(az, -14, 14) * 0.011 - e.spin * run * 0.025) * q;
    e.vx += ((tx - e.lx) * 110 - e.vx * 13) * dt; e.vz += ((tz - e.lz) * 110 - e.vz * 13) * dt;
    e.lx = clamp(e.lx + e.vx * dt, -0.7, 0.8); e.lz = clamp(e.lz + e.vz * dt, -0.6, 0.6);

    let h = 0; const still = 1 - go;
    e.legs.forEach((g, i) => {
      const p = e.phase + i * Math.PI, sw = Math.sin(p) * amp, lift = Math.max(0, Math.cos(p - 0.25)) * (0.45 + 0.95 * run) * go * (1 - c * 0.6);
      const a = -sw * df - 0.1 - lift * 0.22 * Math.max(0, df) - c * (i ? 0.35 : 1.45), bend = (0.14 + 0.1 * run) * (1 - c) + lift + c * (i ? 2.25 : 1.75), z = sw * ds * 0.6 + (i ? 0.05 : -0.05) * (1 + still * 0.6);
      g.t.rotation.set(a, 0, z); g.s.rotation.x = bend; h = Math.max(h, M.leg * (Math.cos(a) + Math.cos(a + bend)) * Math.cos(z));
    });
    const step = Math.sin(e.phase), breath = Math.sin(t * 2.1 + e.seed), shift = Math.sin(t * 0.8 + e.seed) * still * q;
    e.hipY += (h + 0.03 + Math.abs(step) * 0.035 * run - e.hipY) * (dt ? f(22) : 1);
    e.hips.position.set(shift * 0.035 + step * 0.02 * go * q, e.hipY, 0); e.hips.rotation.set(e.lx * 0.25, step * 0.16 * run * df * q, e.lz * 0.3 + step * 0.035 * go * q);
    e.torso.rotation.set(e.lx * 0.75 + breath * 0.012 * q, -step * 0.2 * run * df * q + shift * 0.05, e.lz * 0.7 - step * 0.03 * go * q);

    const bodyX = e.lx + breath * 0.012 * q, twist = e.hips.rotation.y + e.torso.rotation.y, roll = e.hips.rotation.z + e.torso.rotation.z;
    const scan = Math.sin(t * 1.1 + e.seed) * 0.45 * e.low * q, glance = clamp((e.off ?? 0) * 0.6, -0.7, 0.7);
    e.gaze = (e.gaze ?? 0) + (scan + glance - (e.gaze ?? 0)) * f(9);
    e.head.rotation.set(-e.pitch * 0.7 - bodyX * 0.85, e.gaze - twist * 0.8, -roll * 0.75);
    e.aim.rotation.set(-e.pitch - bodyX * 0.95 + e.low * (0.38 + run * 0.2) - e.recoil * 0.09 + Math.cos(e.phase * 2) * 0.03 * run * q + breath * 0.01, -twist * (1 - e.low * 0.6) + e.low * 0.25 * q, -roll * 0.6 + step * 0.05 * run * q);
    e.aim.position.set(0, M.shoulder + Math.cos(e.phase * 2) * 0.012 * run, -e.recoil * 0.045);
    e.root.position.copy(e.pos); e.root.rotation.y = e.yaw; e.shadow.position.set(e.pos.x, e.pos.y + 0.03, e.pos.z);
  }

  // Knäna viker sig först, sedan faller kroppen åt det håll den var på väg.
  die(e, dt) {
    e.dead += dt; const t = Math.min(1, e.dead / 0.75), k = t * t * (3 - 2 * t) * t, drop = Math.sin(Math.min(1, t * 1.15) * Math.PI), f = 1 - Math.exp(-dt * 9);
    if (t < 1) { e.pos.x += e.vel.x * dt * (1 - t); e.pos.z += e.vel.z * dt * (1 - t); this.world.collide(e.pos, 0.32, 1.2); }
    const mix = (o, x, y, z) => { o.x += (x - o.x) * f; o.y += (y - o.y) * f; o.z += (z - o.z) * f; };
    e.root.rotation.x = e.fall * k * 1.5; e.root.rotation.z = e.lean * k; e.root.position.set(e.pos.x, e.pos.y + 0.14 * k - Math.max(0, e.dead - 6) * 0.25, e.pos.z);
    mix(e.hips.rotation, 0, e.lean * 0.4, 0); mix(e.torso.rotation, e.fall * -0.12 + drop * 0.35, e.lean * 0.5, e.lean * 0.3);
    let h = 0; e.legs.forEach((g, i) => { mix(g.t.rotation, -0.12 - drop * 0.75 - k * (i ? 0.45 : 0.05), 0, i ? 0.16 : -0.12); g.s.rotation.x += (0.15 + drop * 1.35 + k * (i ? 0.8 : 0.2) - g.s.rotation.x) * f; h = Math.max(h, e.M.leg * (Math.cos(g.t.rotation.x) + Math.cos(g.t.rotation.x + g.s.rotation.x))); });
    e.hips.position.y = h + 0.03;          // fötterna stannar på marken medan knäna viker sig
    mix(e.aim.rotation, 0.35 + k * 0.6, e.lean * 0.6, e.lean * 0.5); mix(e.head.rotation, e.fall * -0.3 * k + drop * 0.4, e.lean, e.lean * 0.4);
    e.shadow.position.set(e.pos.x, e.pos.y + 0.03, e.pos.z); e.shadow.visible = t < 1; if (e.dead > 8) e.gone = true;
  }

  updateBolts(dt, player, hit) {
    for (const b of this.bolts) {
      if (b.life <= 0) continue;
      b.life -= dt; const step = BOLT_SPEED * dt, d = A.copy(b.v).normalize(), p = b.m.position, near = nearPlayer(p, d, player);
      if (near.t < step + 0.1 && near.gap < 0.42) { hit(b.damage, b.from); b.life = 0; }
      else if (this.world.solidDistance(p, d, step) < step || p.y < this.world.floor(p)) { const h = this.world.raycast(p.clone().addScaledVector(d, -0.6), d.clone(), step + 2); if (h) this.fx.impact(h); this.fx.addSparks(p, d.negate(), 8, 0xff5030); b.life = 0; }
      else p.addScaledVector(b.v, dt);
      b.m.visible = b.life > 0;
    }
  }
  updateDebris(dt) {
    for (const d of this.debris) {
      d.life -= dt; d.v.y -= 14 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
      const p = d.m.position; this.world.collide(p, 0.15, 0.3);
      const y = this.world.floor(p) + 0.12 - Math.max(0, 1 - d.life) * 0.5; if (p.y < y) { p.y = y; d.v.multiplyScalar(0.45); d.v.y = Math.abs(d.v.y) * 0.6; d.w.multiplyScalar(0.4); }
      if (d.life <= 0) this.scene.remove(d.m);
    }
    this.debris = this.debris.filter((d) => d.life > 0);
  }
}

// Hur nära spelarens kropp passerar strålen? t = avstånd längs strålen, gap = hur långt ifrån.
function nearPlayer(o, d, player) {
  const c = player.camera.position, flat = d.x * d.x + d.z * d.z || 1e-6, t = ((c.x - o.x) * d.x + (c.z - o.z) * d.z) / flat;
  if (t < 0) return { t: Infinity, gap: Infinity };
  const x = o.x + d.x * t - c.x, z = o.z + d.z * t - c.z, y = o.y + d.y * t, over = Math.max(0, y - (c.y + 0.15), player.pos.y - y);
  return { t, gap: Math.hypot(x, z, over) };
}
