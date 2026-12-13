// Saker att plocka upp runt om i staden: tung väst, sjukvårdslåda, granater, adrenalin och starka patroner.
// Platserna väljs automatiskt intill väggar och skydd, och alltid där man kan gå.
import * as THREE from 'three';
import { BOUNDS as E, SITE, heightAt } from './site.js';
import { Part } from './parts.js';
import { rng } from './textures.js';

const HEAVY = 150, NEAR = 1.4, SEEN = 80;
export const BOOST = { speed: 1.3, damage: 2 };

// take(game) returnerar false om man inte behöver saken just då. dot = färg på kartan, urgent = visa även på långt håll
const KINDS = {
  heavy: {
    count: 5, wait: 60, color: 0x1c7ed6, dot: '#1c7ed6', name: 'Heavy body armor', text: 'Stronger than a normal vest',
    take: (g) => g.armor < HEAVY && ((g.armor = HEAVY), true), urgent: (g) => g.armor < 25,
    build: () => {
      const V = 0x2b3138, P = 0x3f4850, b = new Part().box(0.5, 0.52, 0.16, 0, 0.5, 0.07, V).box(0.5, 0.52, 0.13, 0, 0.5, -0.09, V).box(0.38, 0.34, 0.05, 0, 0.54, 0.165, P).box(0.42, 0.09, 0.2, 0, 0.8, 0, V).box(0.3, 0.2, 0.06, 0, 0.16, 0.07, P).box(0.3, 0.05, 0.02, 0, 0.64, 0.2, 0x4dabf7);
      for (const s of [-1, 1]) b.ball(0.12, s * 0.31, 0.7, 0, P, [1, 0.8, 1.1]).box(0.05, 0.32, 0.2, s * 0.26, 0.46, 0, P).box(0.1, 0.13, 0.06, s * 0.14, 0.32, 0.18, 0x1b1f24);
      return b;
    },
  },
  medkit: {
    count: 8, wait: 35, color: 0xffffff, dot: '#ffffff', name: 'Medkit', text: 'Full health',
    take: (g) => g.health < 99 && ((g.health = 100), true), urgent: (g) => g.health < 40,
    build: () => new Part().box(0.56, 0.36, 0.24, 0, 0.42, 0, 0xf1f0ea).box(0.58, 0.03, 0.26, 0, 0.42, 0, 0xc9c8c2).box(0.2, 0.035, 0.05, 0, 0.64, 0, 0x55595c).box(0.22, 0.07, 0.26, 0, 0.42, 0, 0xd6182b).box(0.07, 0.22, 0.26, 0, 0.42, 0, 0xd6182b),
  },
  grenades: {
    count: 5, wait: 40, color: 0x2f9e44, dot: '#2f9e44', name: 'Grenades', text: 'Grenades refilled',
    take: (g) => g.grenades < g.nade.max && ((g.grenades = g.nade.max), true),
    build: () => {
      const b = new Part().box(0.6, 0.14, 0.36, 0, 0.27, 0, 0x4d6b36).box(0.64, 0.04, 0.4, 0, 0.35, 0, 0x3c552a);
      for (const x of [-0.18, 0, 0.18]) b.ball(0.08, x, 0.44, 0, 0x5f7040, [1, 1.2, 1]).limb([x, 0.52, 0], [x, 0.58, 0], 0.028, 0.024, 0x8d9196, false, 8);
      return b;
    },
  },
  speed: {
    count: 4, wait: 50, color: 0xbe4bdb, dot: '#be4bdb', name: 'Adrenaline', text: 'You run faster for 15 seconds', boost: 15,
    build: () => new Part().limb([-0.2, 0.3, 0], [0.12, 0.56, 0], 0.07, 0.07, 0xe9d8f2, false, 14).limb([-0.12, 0.365, 0], [0.04, 0.495, 0], 0.074, 0.074, 0xbe4bdb, false, 14).limb([0.12, 0.56, 0], [0.18, 0.61, 0], 0.045, 0.03, 0x55595c, false, 10).limb([0.18, 0.61, 0], [0.3, 0.7, 0], 0.008, 0.004, 0xc9ced2, false, 6).limb([-0.2, 0.3, 0], [-0.3, 0.22, 0], 0.02, 0.02, 0x55595c, false, 8).limb([-0.3, 0.22, 0], [-0.32, 0.205, 0], 0.07, 0.07, 0x55595c, false, 12),
  },
  damage: {
    count: 4, wait: 60, color: 0xbe4bdb, dot: '#be4bdb', name: 'Power rounds', text: 'Double damage for 15 seconds', boost: 15,
    build: () => { const b = new Part(); for (const x of [-0.16, 0, 0.16]) b.limb([x, 0.24, 0], [x, 0.5, 0], 0.06, 0.06, 0xd9a53a, false, 12).limb([x, 0.5, 0], [x, 0.56, 0], 0.06, 0.045, 0xd9a53a, false, 12).limb([x, 0.56, 0], [x, 0.7, 0], 0.045, 0.008, 0x8e2fb0, false, 12); return b; },
  },
};

// Rutor man kan gå till från startplatsen, intill något men med fritt runt sig.
function places(nav) {
  const { blocked, width: W } = nav, first = nav.cell(SITE.spawn[0], SITE.spawn[1]), seen = new Uint8Array(blocked.length), q = [first], out = []; seen[first] = 1;
  const free = (c, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (blocked[c + i + j * W] !== 0) return false; return true; };
  for (let k = 0; k < q.length; k++) {
    const c = q[k]; if (free(c, 1) && !free(c, 2)) out.push([E.x0 + (c % W) + 0.5, E.z0 + Math.floor(c / W) + 0.5]);
    for (const d of [1, -1, W, -W]) if (blocked[c + d] === 0 && !seen[c + d]) { seen[c + d] = 1; q.push(c + d); }
  }
  return out;
}

export class Pickups {
  constructor(scene, nav, world) {
    this.items = []; this.vests = []; this.time = 0;                                  // vests = platser för fler vanliga västar
    const R = rng(90210), spots = places(nav), taken = [SITE.spawn, ...SITE.crates, ...SITE.vests].map(([x, z]) => [x, z]), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), ring = new THREE.RingGeometry(0.42, 0.55, 28).rotateX(-Math.PI / 2);
    const next = () => {                               // den av 40 slumpade platser som ligger längst från allt annat
      let best = null, far = 0;
      for (let i = 0; i < 40; i++) { const p = spots[(R() * spots.length) | 0], d = Math.min(...taken.map(([x, z]) => Math.hypot(x - p[0], z - p[1]))); if (d > far) { far = d; best = p; } }
      taken.push(best); return best;
    };
    const left = Object.entries(KINDS).map(([id, k]) => ({ id, k, geo: k.build().build(), glow: new THREE.MeshBasicMaterial({ color: k.color, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), n: k.count }));
    while (left.some((t) => t.n > 0)) for (const t of left) {                          // en av varje i taget, så att sorterna blandas
      if (t.n-- <= 0) continue;
      const [x, z] = next(), g = new THREE.Group(), m = new THREE.Mesh(t.geo, mat); g.add(m, new THREE.Mesh(ring, t.glow));
      g.children[1].position.y = 0.04; g.position.set(x, world.floor({ x, y: heightAt(x, z) + 0.1, z }), z); scene.add(g);
      this.items.push({ id: t.id, k: t.k, x, z, g, m, wait: 0 });
    }
    for (let i = 0; i < 6; i++) this.vests.push(next());
    this.boost = { speed: 0, damage: 0 };
  }

  reset() { this.boost.speed = this.boost.damage = 0; for (const i of this.items) i.wait = 0; }
  factor(id) { return this.boost[id] > 0 ? BOOST[id] : 1; }
  // Text på skärmen om det som verkar just nu.
  get status() { return Object.keys(this.boost).filter((id) => this.boost[id] > 0).map((id) => `${KINDS[id].name} ${Math.ceil(this.boost[id])} s`).join(', '); }

  update(dt, game) {
    const { x, y, z } = game.player.pos; this.time += dt;
    for (const id in this.boost) this.boost[id] = Math.max(0, this.boost[id] - dt);
    for (const i of this.items) {
      if (i.wait > 0) i.wait -= dt;
      const d = Math.hypot(x - i.x, z - i.z); i.g.visible = i.wait <= 0 && d < SEEN; if (!i.g.visible) continue;
      i.m.rotation.y = this.time * 1.3 + i.x; i.m.position.y = 0.08 + Math.sin(this.time * 2.2 + i.z) * 0.05;
      if (d > NEAR || Math.abs(y - i.g.position.y) > 2) continue;
      if (i.k.boost) this.boost[i.id] = i.k.boost; else if (!i.k.take(game)) continue;
      i.wait = i.k.wait; i.g.visible = false; game.sound.play('pickup'); game.toast(i.k.name, i.k.text, 1.8);
    }
  }
}
