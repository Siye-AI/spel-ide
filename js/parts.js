// Bygger figurer och vapen av enkla former som slås ihop till ett nät per kroppsdel.
import * as THREE from 'three';
import { noise } from './textures.js';

const c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);

// Kantigt kamouflagemönster: färgen väljs per triangel.
export const camo = (colors) => (x, y, z) => colors[Math.min(colors.length - 1, Math.floor(Math.max(0, noise(x * 11 + 40, y * 9 + z * 8 + 40) * 1.5 - 0.25) * colors.length))];

export class Part {
  constructor() { this.pos = []; this.nor = []; this.col = []; }

  add(g, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], q = null } = {}) {
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), q ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const a = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 9) {
      c.set(typeof color === 'function' ? color((a[i] + a[i + 3] + a[i + 6]) / 3, (a[i + 1] + a[i + 4] + a[i + 7]) / 3, (a[i + 2] + a[i + 5] + a[i + 8]) / 3) : color);
      for (let k = 0; k < 9; k++) { this.pos.push(a[i + k]); this.nor.push(n[i + k]); }
      for (let k = 0; k < 3; k++) this.col.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(w, h, d, x, y, z, color, r) { return this.add(new THREE.BoxGeometry(w, h, d), color, { p: [x, y, z], r }); }
  ball(rad, x, y, z, color, s = [1, 1, 1]) { return this.add(new THREE.SphereGeometry(rad, 14, 10), color, { p: [x, y, z], s }); }
  half(rad, x, y, z, color, s = [1, 1, 1], r) { return this.add(new THREE.SphereGeometry(rad, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), color, { p: [x, y, z], s, r }); }
  // Rund stav mellan två punkter.
  limb(a, b, r0, r1, color, ends = true, seg = 10) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    this.add(new THREE.CylinderGeometry(r1, r0, l, seg, 3), color, { p: A.clone().add(B).multiplyScalar(0.5).toArray(), q: new THREE.Quaternion().setFromUnitVectors(up, d.normalize()) });
    if (ends) { this.ball(r0, ...a, color); this.ball(r1, ...b, color); }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// Figurerna tittar längs +z, så deras högra sida är -x. Noll ligger i höftleden (eller axlarna för `aim`).
function human(o) {
  const { cloth, vest, boots, glove, leg = 0.45 } = o;
  const torso = new Part().ball(0.17, 0, 0, 0, cloth, [1, 0.72, 0.78])
    .limb([0, 0.05, 0], [0, 0.42, 0], 0.15, 0.175, cloth).limb([0, 0.5, 0], [0, 0.62, 0.01], 0.06, 0.055, o.neck);
  for (const s of [-1, 1]) torso.ball(0.085, s * 0.2, 0.47, 0, cloth);
  torso.box(0.37, 0.4, 0.3, 0, 0.31, 0, vest).box(0.3, 0.12, 0.26, 0, 0.53, 0, vest).box(0.36, 0.06, 0.31, 0, 0.02, 0, o.belt);
  for (const x of [-0.11, 0, 0.11]) torso.box(0.085, 0.14, 0.06, x, 0.19, 0.17, o.pouch);
  o.torso?.(torso);

  const head = new Part().ball(0.1, 0, 0.1, 0.01, o.skin, [0.92, 1.18, 1]);
  o.head(head);

  const aim = new Part(), x = -0.09;
  aim.limb([-0.2, 0, 0], [-0.31, -0.22, 0.1], 0.065, 0.052, cloth).limb([-0.31, -0.22, 0.1], [x, -0.1, 0.3], 0.05, 0.038, cloth).ball(0.045, x, -0.09, 0.32, glove);
  aim.limb([0.2, 0, 0], [0.2, -0.21, 0.22], 0.065, 0.052, cloth).limb([0.2, -0.21, 0.22], [x + 0.04, -0.05, 0.54], 0.05, 0.038, cloth).ball(0.045, x + 0.03, -0.045, 0.56, glove);
  o.gun(aim, x);

  const thigh = new Part().limb([0, 0, 0], [0, -leg, 0], 0.09, 0.062, o.pants ?? cloth);
  const shin = new Part().limb([0, 0, 0], [0, -leg + 0.07, 0], 0.062, 0.048, o.pants ?? cloth)
    .box(0.1, 0.17, 0.12, 0, -leg + 0.1, 0, boots).box(0.105, 0.085, 0.27, 0, -leg + 0.015, 0.055, boots).box(0.11, 0.13, 0.05, 0, 0, 0.055, o.knee ?? o.pants ?? cloth);
  if (o.holster) thigh.box(0.06, 0.18, 0.12, 0, -0.18, 0, vest);
  return { torso, head, aim, thigh, shin, leg, hip: 0.095, shoulder: 0.47, neck: 0.6, muzzle: [x, 0.03, o.muzzle] };
}

function swat() {
  const K = 0x2a2f39, V = 0x15171b, G = 0x101113;
  const m = human({
    cloth: K, vest: V, boots: G, glove: G, neck: V, belt: G, pouch: 0x1f2328, skin: V, knee: 0x0c0d0f, holster: true, muzzle: 0.72,
    head: (h) => h.half(0.135, 0, 0.12, -0.005, 0x1b1e23, [0.95, 1.02, 1.1]).box(0.2, 0.075, 0.06, 0, 0.125, 0.095, 0x0a0b0d).box(0.17, 0.05, 0.02, 0, 0.127, 0.128, 0x6c8ba4)
      .box(0.035, 0.1, 0.07, 0.125, 0.09, 0, G).box(0.035, 0.1, 0.07, -0.125, 0.09, 0, G).box(0.05, 0.05, 0.06, 0, 0.25, 0.07, G),
    gun: (a, x) => a.box(0.05, 0.085, 0.3, x, 0.015, 0.36, G).box(0.035, 0.17, 0.045, x, -0.09, 0.43, G, [0.15, 0, 0]).limb([x, 0.03, 0.5], [x, 0.03, 0.7], 0.018, 0.018, G, false).box(0.03, 0.05, 0.16, x, 0.005, 0.14, G).box(0.04, 0.05, 0.08, x, 0.085, 0.36, G),
  });
  return { ...m, label: 'SWAT' };
}

function soldier() {
  const C = camo([0x2b3326, 0x55653a, 0x7c8556, 0x8e8461]), V = 0x4b5236, G = 0x1a1b18;
  return human({
    cloth: C, vest: V, boots: 0x2c2118, glove: 0x3a3a2c, neck: 0xb98c6c, belt: 0x3a3c2a, pouch: 0x5c6344, skin: 0xc4977a, muzzle: 0.93,
    torso: (t) => t.box(0.34, 0.42, 0.18, 0, 0.36, -0.23, C).box(0.28, 0.14, 0.1, 0, 0.2, -0.33, V).limb([0.13, 0.5, -0.28], [0.15, 1.05, -0.32], 0.006, 0.003, G, false, 5),
    head: (h) => h.half(0.14, 0, 0.12, -0.005, C, [0.97, 0.98, 1.12]).box(0.2, 0.025, 0.06, 0, 0.145, 0.135, V).box(0.19, 0.045, 0.03, 0, 0.21, 0.135, G)
      .box(0.018, 0.12, 0.02, 0.092, 0.06, 0.03, G).box(0.018, 0.12, 0.02, -0.092, 0.06, 0.03, G).box(0.022, 0.012, 0.01, 0.035, 0.115, 0.108, 0x1d1814).box(0.022, 0.012, 0.01, -0.035, 0.115, 0.108, 0x1d1814),
    gun: (a, x) => a.box(0.045, 0.08, 0.28, x, 0.01, 0.34, G).box(0.05, 0.055, 0.24, x, 0.02, 0.58, 0x3d4230).limb([x, 0.03, 0.68], [x, 0.03, 0.9], 0.013, 0.012, G, false)
      .box(0.03, 0.18, 0.06, x, -0.1, 0.42, G, [0.25, 0, 0]).box(0.038, 0.09, 0.24, x, -0.01, 0.1, 0x3d4230).limb([x, 0.1, 0.28], [x, 0.1, 0.46], 0.022, 0.022, G, false),
  });
}

function robot() {
  const A = 0xd5d8da, D = 0x35393d, O = 0xe0761c, leg = 0.52;
  const torso = new Part().box(0.3, 0.16, 0.24, 0, 0, 0, D).limb([0, 0.05, 0], [0, 0.26, 0], 0.085, 0.085, D, false)
    .add(new THREE.CylinderGeometry(0.33, 0.2, 0.42, 6), A, { p: [0, 0.46, 0], s: [1, 1, 0.72], r: [0, Math.PI / 6, 0] }).box(0.34, 0.1, 0.32, 0, 0.7, -0.02, D)
    .box(0.4, 0.34, 0.16, 0, 0.5, -0.27, D).box(0.12, 0.05, 0.02, 0.14, 0.6, 0.205, O).box(0.12, 0.05, 0.02, -0.14, 0.6, 0.205, O);
  for (const s of [-1, 1]) torso.ball(0.13, s * 0.4, 0.62, 0, A).limb([s * 0.1, 0.45, -0.36], [s * 0.1, 0.78, -0.38], 0.035, 0.045, D, false);
  const head = new Part().limb([0, -0.05, 0], [0, 0.05, 0], 0.06, 0.06, D, false).box(0.25, 0.2, 0.27, 0, 0.14, 0.01, A).box(0.27, 0.07, 0.25, 0, 0.15, 0.03, D).box(0.18, 0.05, 0.2, 0, 0.26, -0.01, D)
    .box(0.03, 0.14, 0.1, 0.14, 0.17, -0.03, O).box(0.03, 0.14, 0.1, -0.14, 0.17, -0.03, O).limb([0.1, 0.25, -0.08], [0.12, 0.48, -0.12], 0.008, 0.005, D, false, 5);
  const aim = new Part();
  for (const s of [-1, 1]) {
    aim.limb([s * 0.4, 0, 0], [s * 0.43, -0.27, 0.06], 0.06, 0.06, D).box(0.13, 0.17, 0.14, s * 0.43, -0.12, 0.02, A).box(0.14, 0.15, 0.32, s * 0.4, -0.27, 0.24, A).box(0.145, 0.04, 0.1, s * 0.4, -0.27, 0.2, O);
    for (const [dx, dy] of [[-0.03, 0.03], [0.03, 0.03], [0, -0.035]]) aim.limb([s * 0.4 + dx, -0.27 + dy, 0.4], [s * 0.4 + dx, -0.27 + dy, 0.66], 0.018, 0.018, D, false, 7);
  }
  const thigh = new Part().limb([0, 0, 0], [0, -leg, 0], 0.07, 0.06, D).box(0.16, 0.32, 0.19, 0, -0.22, 0.01, A);
  const shin = new Part().limb([0, 0, 0], [0, -leg + 0.08, 0], 0.06, 0.05, D).box(0.15, 0.3, 0.17, 0, -0.2, 0.02, A).box(0.12, 0.12, 0.06, 0, 0.01, 0.07, O).box(0.18, 0.09, 0.36, 0, -leg + 0.02, 0.06, D);
  return {
    torso, head, aim, thigh, shin, leg, hip: 0.14, shoulder: 0.62, neck: 0.78, muzzle: [-0.4, -0.27, 0.7],
    glow: { head: new Part().box(0.21, 0.03, 0.02, 0, 0.15, 0.156, 0xff3020), torso: new Part().add(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), 0xff4a26, { p: [0, 0.47, 0.225], r: [Math.PI / 2, 0, 0] }) },
  };
}

export function buildModels() {
  const out = {};
  for (const [name, m] of Object.entries({ swat: swat(), soldier: soldier(), robot: robot() })) {
    for (const k of ['torso', 'head', 'aim', 'thigh', 'shin']) m[k] = m[k].build();
    if (m.glow) for (const k in m.glow) m.glow[k] = m.glow[k].build();
    out[name] = m;
  }
  return out;
}
