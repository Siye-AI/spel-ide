// Fienderna: hur de ser ut, rör sig, tänker, skjuter och dör.
import * as THREE from 'three';
import { buildModels } from './parts.js';

// armor = hur mycket skada västen tål, den skyddar bara bålen
// range = avstånd de helst skjuter från, spread = hur mycket de missar, burst = skott per salva
export const TYPES = {
  swat: { name: 'SWAT', hp: 85, armor: 60, speed: 4.6, range: 13, near: 5, burst: 4, gap: 0.1, rest: 1.5, damage: 4, spread: 0.055, react: 0.45, points: 100 },
  soldier: { name: 'Soldier', hp: 100, armor: 30, speed: 3.5, range: 32, near: 13, burst: 3, gap: 0.14, rest: 2, damage: 6, spread: 0.038, react: 0.7, points: 120 },
  robot: { name: 'Robot', hp: 330, armor: 0, speed: 2.1, range: 26, near: 6, burst: 5, gap: 0.2, rest: 2.1, damage: 9, spread: 0.028, react: 0.8, points: 250 },
};
const BOLT_SPEED = 30;
const rnd = (a) => (Math.random() - 0.5) * 2 * a, gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
const turn = (a, b, m) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-m, Math.min(m, d)); };
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();

function label(text) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 40; const g = c.getContext('2d');
  g.fillStyle = '#15171b'; g.fillRect(0, 0, 128, 40); g.fillStyle = '#f2f2ee'; g.font = '700 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 22);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t });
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

  spawn(type, x, z) {
    const M = this.models[type], T = TYPES[type], mat = this.mat[type], root = new THREE.Group(), hips = new THREE.Group(), meshes = [];
    root.rotation.order = 'YXZ'; root.add(hips);
    const mesh = (k, parent, px = 0, py = 0) => {
      const m = new THREE.Mesh(M[k], mat); m.position.set(px, py, 0); m.userData.part = k; parent.add(m); meshes.push(m);
      if (M.glow?.[k]) m.add(new THREE.Mesh(M.glow[k], this.glow));
      return m;
    };
    const torso = mesh('torso', hips), head = mesh('head', torso, 0, M.neck), aim = mesh('aim', torso, 0, M.shoulder);
    const legs = [-1, 1].map((s) => { const t = mesh('thigh', hips, s * M.hip); return { t, s: mesh('shin', t, 0, -M.leg) }; });
    if (M.label) for (const s of [1, -1]) { const l = new THREE.Mesh(this.labelGeo, this.label); l.position.set(0, 0.42, s * 0.153); if (s < 0) l.rotation.y = Math.PI; torso.add(l); }
    const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    const e = {
      type, T, M, root, hips, torso, head, aim, legs, meshes, shadow, hp: T.hp, armor: T.armor, pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), yaw: 0, pitch: 0,
      phase: Math.random() * 6, crouch: 0, wantCrouch: false, see: false, seen: 0, look: Math.random() * 0.2, rest: 0.5 + Math.random(), burst: 0, gap: 0, strafe: Math.random() < 0.5 ? -1 : 1, plan: 0, hurt: 0, dead: 0, speedFactor: 0.9 + Math.random() * 0.25,
    };
    e.pos.y = this.world.floor({ x, y: 20, z }); e.pos.y = Math.min(e.pos.y, 20);
    this.scene.add(root, shadow); this.list.push(e); this.pose(e, 0);
    return e;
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
    if (e.type === 'soldier' && Math.random() < 0.5) e.wantCrouch = true;
    if (e.hp > 0) return { dead: false, armor };
    e.burst = 0; e.dead = 0.001; e.fall = Math.sin(e.yaw) * dir.x + Math.cos(e.yaw) * dir.z > 0 ? 1 : -1; e.lean = rnd(0.5);
    if (e.type === 'robot') this.explode(e, dir);
    return { dead: true, armor };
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
      e.hurt = Math.max(0, e.hurt - dt * 4);

      // Var ska fienden gå?
      const move = D.set(0, 0, 0), ready = e.see && dist < T.range;
      if ((e.plan -= dt) <= 0) { e.plan = 1 + Math.random() * 1.8; e.strafe = Math.random() < 0.3 ? 0 : Math.random() < 0.5 ? -1 : 1; e.wantCrouch = e.type === 'soldier' && ready && Math.random() < 0.5; }
      if (!ready) { this.nav.direction(e.pos.x, e.pos.z, move); e.wantCrouch = false; }
      else {
        const nx = dx / (dist || 1), nz = dz / (dist || 1), f = e.type === 'robot' ? (dist > T.near ? 0.8 : 0) : dist < T.near ? -0.8 : dist > T.range * 0.75 ? 0.6 : 0;
        const side = e.wantCrouch || e.type === 'robot' ? 0 : e.strafe * 0.7; move.set(nx * f - nz * side, 0, nz * f + nx * side);
        if (e.wantCrouch && dist > 8) move.set(0, 0, 0);
      }
      for (const o of this.list) if (o !== e && o.hp > 0) { const ax = e.pos.x - o.pos.x, az = e.pos.z - o.pos.z, q = ax * ax + az * az; if (q < 1.7 && q > 1e-4) { const k = (1.7 - q) * 0.7 / Math.sqrt(q); move.x += ax * k; move.z += az * k; } }
      const l = Math.hypot(move.x, move.z); if (l > 1) move.multiplyScalar(1 / l);
      const sp = T.speed * e.speedFactor * (ready ? 0.62 : 1) * (1 - e.hurt * 0.4), k = 1 - Math.exp(-dt * 8);
      e.vel.x += (move.x * sp - e.vel.x) * k; e.vel.z += (move.z * sp - e.vel.z) * k;
      const ox = e.pos.x, oz = e.pos.z; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; this.world.collide(e.pos, 0.32, 1.8);
      const gd = this.world.floor(e.pos); e.pos.y += (gd - e.pos.y) * Math.min(1, dt * 14);
      const moved = Math.hypot(e.pos.x - ox, e.pos.z - oz);

      const face = e.see || dist < 5 ? Math.atan2(dx, dz) : moved > 0.2 * dt ? Math.atan2(e.vel.x, e.vel.z) : e.yaw;
      e.yaw = turn(e.yaw, face, dt * (e.type === 'robot' ? 3 : 7));
      const aimAt = e.see ? Math.atan2(chest.y - (e.pos.y + e.M.shoulder + e.hipY), dist) : 0; e.pitch += (aimAt - e.pitch) * Math.min(1, dt * 9);
      const facing = Math.cos(e.yaw - Math.atan2(dx, dz)) > 0.96;

      // Skjut i salvor, men låt aldrig för många skjuta samtidigt.
      e.rest -= dt;
      if (e.burst <= 0 && ready && facing && e.seen > T.react && e.rest <= 0 && shooters < this.maxShooters) { e.burst = T.burst; e.gap = 0; shooters++; }
      if (e.burst > 0 && (e.gap -= dt) <= 0) {
        if (!ready) e.burst = 0; else { this.shoot(e, player, target, hit); e.burst--; e.gap = T.gap; e.recoil = 1; }
        if (e.burst <= 0) e.rest = T.rest * (0.75 + Math.random() * 0.6);
      }
      e.phase += moved * (e.type === 'robot' ? 3.2 : 3.6); e.walk = Math.min(1, moved / dt / 2.5 || 0);
      this.pose(e, dt);
    }
    this.list = this.list.filter((e) => { if (e.gone) this.scene.remove(e.root, e.shadow); return !e.gone; });
    this.updateBolts(dt, player, hit); this.updateDebris(dt);
  }

  pose(e, dt) {
    const { M } = e, f = 1 - Math.exp(-dt * 9); e.crouch += ((e.wantCrouch ? 1 : 0) - e.crouch) * f; e.gait = (e.gait ?? 0) + ((e.walk ?? 0) - (e.gait ?? 0)) * f; e.recoil = Math.max(0, (e.recoil ?? 0) - dt * 9);
    const c = e.crouch, w = e.gait * (1 - c); let h = 0;
    e.legs.forEach((g, i) => {
      const p = e.phase + i * Math.PI, sw = Math.sin(p) * 0.62 * w, bend = (0.12 + Math.max(0, Math.cos(p)) * 0.95 * w) * (1 - c) + c * (i ? 2.25 : 1.75), a = -sw - 0.08 - c * (i ? 0.35 : 1.45);
      g.t.rotation.x = a; g.s.rotation.x = bend; h = Math.max(h, M.leg * (Math.cos(a) + Math.cos(a + bend)));
    });
    e.hipY = h + 0.03; e.hips.position.y = e.hipY; e.torso.rotation.x = 0.06 + c * 0.1 + e.hurt * -0.12; e.torso.rotation.y = Math.sin(e.phase) * 0.06 * w;
    e.aim.rotation.x = -e.pitch - e.torso.rotation.x + (e.see ? 0 : 0.35) - e.recoil * 0.05; e.aim.position.z = -e.recoil * 0.03; e.head.rotation.x = -e.pitch * 0.7 - e.torso.rotation.x;
    e.root.position.copy(e.pos); e.root.rotation.y = e.yaw; e.shadow.position.set(e.pos.x, e.pos.y + 0.03, e.pos.z);
  }

  die(e, dt) {
    e.dead += dt; const t = Math.min(1, e.dead / 0.6), k = t * t;
    e.root.rotation.x = e.fall * k * 1.5; e.root.rotation.z = e.lean * k; e.root.position.y = e.pos.y + 0.14 * k - Math.max(0, e.dead - 6) * 0.25;
    e.legs.forEach((g, i) => { g.t.rotation.x = -0.15 - k * (i ? 0.5 : 0.1); g.s.rotation.x = 0.2 + k * (i ? 0.9 : 0.25); }); e.aim.rotation.x = 0.3 + k * 0.5; e.head.rotation.x = e.fall * -0.25 * k;
    e.shadow.visible = t < 1; if (e.dead > 8) e.gone = true;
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
