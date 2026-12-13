// Träffmärken, gnistor, damm, spårljus och explosioner. Allt återanvänds i fasta pooler.
import * as THREE from 'three';
import { WATER, heightAt } from './site.js';

const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), Z = new THREE.Vector3(0, 0, 1);

function canvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const holeTexture = () => canvas(128, (g, c) => {
  g.translate(c, c);
  g.fillStyle = 'rgba(205,196,180,.95)'; g.beginPath();             // avslagen puts
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 27 + Math.random() * 20; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.fill();
  g.strokeStyle = 'rgba(40,34,28,.75)'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a + 0.2) * 55, Math.sin(a + 0.2) * 55); g.stroke(); }
  const r = g.createRadialGradient(0, 0, 5, 0, 0, 24);
  r.addColorStop(0, '#050403'); r.addColorStop(0.6, '#1c1712'); r.addColorStop(1, 'rgba(60,50,40,0)');
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill();
});
const crackTexture = () => canvas(256, (g, c) => {
  g.translate(c, c); g.strokeStyle = 'rgba(240,248,255,.9)';
  for (let i = 0; i < 15; i++) {
    let a = i / 15 * 6.283 + rnd(0.15), r = 8; g.lineWidth = 2.6; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    const end = 60 + Math.random() * 64; while (r < end) { r += 18; a += rnd(0.09); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
  }
  g.lineWidth = 1.5; for (const r of [26, 48]) { g.beginPath(); for (let i = 0; i <= 15; i++) { const a = i / 15 * 6.283; g.lineTo(Math.cos(a) * (r + rnd(5)), Math.sin(a) * (r + rnd(5))); } g.stroke(); }
  g.fillStyle = '#06080a'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill();
});
const puffTexture = () => canvas(64, (g, c) => {
  const r = g.createRadialGradient(c, c, 0, c, c, c);
  r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
const cloudTexture = () => canvas(128, (g, c) => {         // tät rök med knölig kant
  const blob = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.55, `rgba(244,246,248,${a * 0.85})`); q.addColorStop(1, 'rgba(225,230,234,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); };
  blob(c, c, c * 0.95, 1); for (let i = 0; i < 9; i++) { const a = i * 0.7; blob(c + Math.cos(a) * 30, c + Math.sin(a) * 30, 18 + Math.random() * 14, 0.8); }
});
const scorchTexture = () => canvas(128, (g, c) => {
  const r = g.createRadialGradient(c, c, 4, c, c, c); r.addColorStop(0, 'rgba(12,10,8,.92)'); r.addColorStop(0.45, 'rgba(24,20,16,.7)'); r.addColorStop(1, 'rgba(30,26,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.translate(c, c); g.fillStyle = 'rgba(14,11,9,.5)';
  for (let i = 0; i < 22; i++) { g.rotate(0.29 + rnd(0.1)); const l = 36 + Math.random() * 26; g.beginPath(); g.moveTo(0, -5); g.lineTo(l, 0); g.lineTo(0, 5); g.fill(); }
});
export const flashTexture = () => canvas(128, (g, c) => {
  g.translate(c, c);
  for (let i = 0; i < 9; i++) {
    g.rotate(0.7 + rnd(0.1)); const l = 34 + Math.random() * 28, f = g.createLinearGradient(0, 0, l, 0);
    f.addColorStop(0, 'rgba(255,240,190,1)'); f.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = f;
    g.beginPath(); g.moveTo(0, -9); g.lineTo(l, 0); g.lineTo(0, 9); g.fill();
  }
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 30); r.addColorStop(0, '#fffdf2'); r.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = r; g.fillRect(-64, -64, 128, 128);
});

export class Effects {
  constructor(scene) {
    this.scene = scene; this.o = new THREE.Object3D(); this.c = new THREE.Color();
    const pool = (geometry, material, n) => {
      const m = new THREE.InstancedMesh(geometry, material, n);
      for (let i = 0; i < n; i++) { m.setMatrixAt(i, ZERO); m.setColorAt(i, this.c.set(0xffffff)); }
      m.frustumCulled = false; scene.add(m);
      return m;
    };
    const decal = (map) => pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 90);
    this.decals = { stone: decal(holeTexture()), glass: decal(crackTexture()), scorch: decal(scorchTexture()) }; this.next = { stone: 0, glass: 0, scorch: 0 };

    this.bitMesh = pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 260);
    this.bits = Array.from({ length: 260 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1, sy: 1 })); this.bit = 0;
    this.sparkMesh = pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 120);
    this.sparks = Array.from({ length: 120 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })); this.spark = 0;
    this.tracerMesh = pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.8 }), 40);
    this.tracers = Array.from({ length: 40 }, () => ({ left: 0, p: new THREE.Vector3(), d: new THREE.Vector3() })); this.trace = 0;

    const puff = puffTexture(), flash = flashTexture();
    const sprites = (n, map, blending) => Array.from({ length: n }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending }));
      s.visible = false; scene.add(s);
      return { s, life: 0, max: 1, grow: 1, rise: 0, alpha: 1 };
    });
    this.puffs = sprites(30, puff, THREE.NormalBlending); this.puff = 0;
    this.clouds = sprites(24, cloudTexture(), THREE.NormalBlending); this.smokes = [];
    this.flashes = sprites(14, flash, THREE.AdditiveBlending); this.flash = 0;
  }

  mark(kind, p, n, size) {
    const m = this.decals[kind], i = this.next[kind]++ % m.count, o = this.o;
    o.position.copy(p).addScaledVector(n, 0.012); o.quaternion.setFromUnitVectors(Z, n);
    o.rotateZ(Math.random() * 6.28); o.scale.setScalar(size); o.updateMatrix();
    m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true;
  }

  addBit(p, v, size, color, life = 1.4, long = 1) {
    const i = this.bit++ % this.bits.length, b = this.bits[i];
    b.p.copy(p); b.v.copy(v); b.s = size; b.sy = long; b.life = life;
    this.bitMesh.setColorAt(i, this.c.set(color)); this.bitMesh.instanceColor.needsUpdate = true;
  }
  addSparks(p, n, count, color = 0xffc46a, speed = 5) {
    for (let k = 0; k < count; k++) {
      const i = this.spark++ % this.sparks.length, s = this.sparks[i];
      s.p.copy(p); s.v.set(n.x * 2 + rnd(), n.y * 2 + rnd() + 0.6, n.z * 2 + rnd()).multiplyScalar(speed * (0.3 + Math.random() * 0.7)); s.life = 0.15 + Math.random() * 0.3;
      this.sparkMesh.setColorAt(i, this.c.set(color)); this.sparkMesh.instanceColor.needsUpdate = true;
    }
  }
  addPuff(p, color, size, life = 0.6, alpha = 0.6, rise = 0.5) {
    const f = this.puffs[this.puff++ % this.puffs.length];
    f.s.position.copy(p); f.s.material.color.set(color); f.s.material.rotation = Math.random() * 6; f.s.scale.setScalar(size); f.s.visible = true;
    Object.assign(f, { life, max: life, grow: size * 2.4, rise, alpha });
  }
  addFlash(p, size = 0.7, color = 0xffffff) {
    const f = this.flashes[this.flash++ % this.flashes.length];
    f.s.position.copy(p); f.s.material.color.set(color); f.s.material.rotation = Math.random() * 6; f.s.scale.setScalar(size); f.s.visible = true;
    Object.assign(f, { life: 0.06, max: 0.06, grow: 0, rise: 0, alpha: 1 });
  }

  // Rökgranat: ett moln som fienderna inte ser igenom. r = radie, life = sekunder.
  smoke(p, r, life) {
    if (this.smokes.length >= 3) this.smokes.shift().life = 0;
    const c = { p: p.clone().setY(p.y + 1.2), r, life, max: life }; this.smokes.push(c);
    const free = this.clouds.filter((f) => !f.of || f.of.life <= 0).slice(0, 8);
    free.forEach((f, i) => {
      const a = i / free.length * 6.283, d = i ? r * 0.5 : 0; f.of = c; f.spin = rnd(0.12);
      f.to = new THREE.Vector3(Math.cos(a) * d, (i % 3) * 0.6, Math.sin(a) * d); f.size = r * 1.5; f.s.material.color.set(i % 2 ? 0xd3d8da : 0xbfc6c9); f.s.visible = true;
    });
  }
  clearSmoke() { for (const c of this.smokes) c.life = 0; this.updateSmoke(0); }
  // Skymmer röken sikten mellan a och b?
  hidden(a, b) {
    return this.smokes.some(({ p, r, life, max }) => {
      if (max - life < 0.6 || life < 1.5) return false;
      const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z || 1)));
      return Math.hypot(a.x + x * t - p.x, a.y + y * t - p.y, a.z + z * t - p.z) < r * 0.85;
    });
  }
  updateSmoke(dt) {
    for (const c of this.smokes) c.life -= dt;
    for (const f of this.clouds) {
      if (!f.of) continue;
      const { p, life, max } = f.of; if (life <= 0) { f.of = null; f.s.visible = false; continue; }
      const k = 1 - Math.exp(-(max - life) * 2.2); f.s.position.copy(p).addScaledVector(f.to, k); f.s.scale.setScalar(f.size * (0.2 + 0.8 * k));
      f.s.material.rotation += f.spin * dt; f.s.material.opacity = Math.min(1, life / 2.5);
    }
    this.smokes = this.smokes.filter((c) => c.life > 0);
  }

  impact({ point: p, normal: n, surface }) {
    const v = new THREE.Vector3(), chip = (count, color, size, speed) => {
      for (let i = 0; i < count; i++) this.addBit(p, v.set(n.x * 1.5 + rnd(), n.y * 1.5 + Math.random(), n.z * 1.5 + rnd()).multiplyScalar(speed * (0.4 + Math.random() * 0.6)), size * (0.4 + Math.random() * 0.8), color);
    };
    if (surface === 'glass') { this.mark('glass', p, n, 0.62); chip(8, 0xcfe6f2, 0.035, 2.4); }
    else if (surface === 'water') this.addPuff(p, 0xeaf4f8, 0.5, 0.5, 0.8, 1.6);
    else if (surface === 'leaf') chip(6, 0x57793a, 0.06, 1.6);
    else {
      this.mark('stone', p, n, 0.19 + Math.random() * 0.07);
      if (surface === 'metal') this.addSparks(p, n, 8); else { chip(5, 0xb9ab95, 0.035, 2.6); this.addSparks(p, n, 2); }
      this.addPuff(p.clone().addScaledVector(n, 0.1), 0xcfc4b2, 0.24);
    }
  }
  bodyHit(p, n, robot) {
    if (robot) this.addSparks(p, n, 9, 0xffe09a, 5); else { this.addPuff(p, 0x6f675d, 0.2, 0.35, 0.7, 0.1); this.addSparks(p, n, 2); }
  }
  blast(p, ground) {                                  // granat eller raket
    this.explosion(p); this.addFlash(p, 8); this.addSparks(p, new THREE.Vector3(0, 1, 0), 40, 0xffc070, 14);
    const v = new THREE.Vector3();
    for (let i = 0; i < 26; i++) this.addBit(p, v.set(rnd(7), 3 + Math.random() * 7, rnd(7)), 0.04 + Math.random() * 0.08, i % 2 ? 0x8d857a : 0x4a443d, 2);
    for (let i = 0; i < 7; i++) this.addPuff(v.set(p.x + rnd(1.6), p.y + Math.random() * 1.4, p.z + rnd(1.6)), i < 3 ? 0xffa848 : 0x4a4642, 1.8, 0.8 + Math.random() * 0.9, 0.8, 1.6);
    if (ground) this.mark('scorch', ground, new THREE.Vector3(0, 1, 0), 4.2);
  }
  explosion(p) {
    this.addFlash(p, 4); this.addSparks(p, new THREE.Vector3(0, 1, 0), 40, 0xffa040, 9);
    for (let i = 0; i < 6; i++) this.addPuff(p.clone().add(new THREE.Vector3(rnd(0.5), rnd(0.5), rnd(0.5))), i < 2 ? 0xffa050 : 0x3a3836, 1.1, 0.7 + Math.random() * 0.7, 0.75, 1.4);
  }
  tracer(a, b, color = 0xffe2a0) {
    const i = this.trace++ % this.tracers.length, t = this.tracers[i];
    t.d.subVectors(b, a); t.left = t.d.length(); t.d.normalize(); t.p.copy(a);
    this.tracerMesh.setColorAt(i, this.c.set(color)); this.tracerMesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    const { o } = this; this.updateSmoke(dt);
    this.bits.forEach((b, i) => {
      if (b.life <= 0) return;
      b.life -= dt; b.v.y -= 12 * dt; b.p.addScaledVector(b.v, dt);
      const y = heightAt(b.p.x, b.p.z) + 0.01;
      if (b.p.y < y && b.p.y > WATER) { b.p.y = y; b.v.multiplyScalar(0.4); b.v.y = Math.abs(b.v.y); }
      o.position.copy(b.p); o.rotation.set(b.p.x * 9, b.p.y * 14, b.p.z * 9); o.scale.set(b.s, b.s, b.s * b.sy); o.updateMatrix();
      this.bitMesh.setMatrixAt(i, b.life > 0 ? o.matrix : ZERO); this.bitMesh.instanceMatrix.needsUpdate = true;
    });
    this.sparks.forEach((s, i) => {
      if (s.life <= 0) return;
      s.life -= dt; s.v.y -= 9 * dt; s.p.addScaledVector(s.v, dt);
      o.position.copy(s.p); o.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z); o.scale.set(0.012, 0.012, 0.12); o.updateMatrix();
      this.sparkMesh.setMatrixAt(i, s.life > 0 ? o.matrix : ZERO); this.sparkMesh.instanceMatrix.needsUpdate = true;
    });
    this.tracers.forEach((t, i) => {
      if (t.left <= 0) return;
      const len = Math.min(5, t.left);
      o.position.copy(t.p).addScaledVector(t.d, len / 2); o.lookAt(t.p.x + t.d.x * 99, t.p.y + t.d.y * 99, t.p.z + t.d.z * 99); o.scale.set(0.018, 0.018, len); o.updateMatrix();
      const go = 260 * dt; t.p.addScaledVector(t.d, go); t.left -= go;
      this.tracerMesh.setMatrixAt(i, t.left > 0 ? o.matrix : ZERO); this.tracerMesh.instanceMatrix.needsUpdate = true;
    });
    for (const f of [...this.puffs, ...this.flashes]) {
      if (f.life <= 0) continue;
      f.life -= dt; f.s.visible = f.life > 0;
      f.s.material.opacity = Math.max(0, f.life / f.max) * f.alpha;
      f.s.scale.addScalar(f.grow * dt); f.s.position.y += f.rise * dt;
    }
  }
}
