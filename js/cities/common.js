// Verktyg som de platta rutnätsstäderna delar: gator, mark, randbebyggelse, horisont och smådetaljer.
import * as THREE from 'three';
import { City } from '../city.js';
import { BOUNDS as E, WATER } from '../site.js';
import { noise, rng } from '../textures.js';
import * as K from '../landmarks.js';
import * as P from '../props.js';

export { THREE, K, P };
export const { rect, facade, fbox } = P;

export class Town extends City {
  constructor(B, signs, style, seed) { super(B, signs, style); this.r = rng(seed); }
  pick(a) { return a[(this.r() * a.length) | 0]; }

  // ---- Mark ----
  pave(x0, x1, z0, z1, mat, color, y = 0.005) { this.B.quad(mat, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color); }
  road(x0, x1, z0, z1, { color = 0x8d8f92, dash = true, mark = 0xe9e7df } = {}) {
    this.pave(x0, x1, z0, z1, 'asphalt', color);
    if (!dash) return;
    const ns = z1 - z0 > x1 - x0, m = ns ? (x0 + x1) / 2 : (z0 + z1) / 2;
    for (let a = (ns ? z0 : x0) + 2, e = ns ? z1 : x1; a < e - 2; a += 6) ns ? this.pave(m - 0.08, m + 0.08, a, a + 2.6, 'mark', mark, 0.009) : this.pave(a, a + 2.6, m - 0.08, m + 0.08, 'mark', mark, 0.009);
  }
  // Övergångsställe. across = axeln man går längs.
  zebra(x0, x1, z0, z1, across = 'x') {
    for (let a = across === 'x' ? x0 : z0, e = across === 'x' ? x1 : z1; a < e - 0.4; a += 1.1) across === 'x' ? this.pave(a, a + 0.55, z0, z1, 'mark', 0xeeece6, 0.01) : this.pave(x0, x1, a, a + 0.55, 'mark', 0xeeece6, 0.01);
  }
  flatGround(surface, tint = [1, 0.985, 0.96], amount = 0.3) {
    const { x0, x1, z0, z1 } = E, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 64, 64); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), s = 1 - amount / 2 + noise(x / 9 + 50, z / 9 + 50) * amount; uv.setXY(i, x, z); c.set(tint.map((t) => t * s), i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return { geometry: g, surface };
  }

  // Kvarter med rader mot norr och söder.
  strip(x0, x1, z0, z1) { const m = (z0 + z1) / 2; if (z1 - z0 < 14) return this.row('n', x0, x1, z0, z1, true); this.row('n', x0, x1, z0, m); this.row('s', x0, x1, m, z1); }

  // Husrader precis utanför kartan, så att gatorna slutar mot staden och inte mot tomhet.
  perimeter(sides, depth = 11, gaps = {}) {
    for (const s of sides) {
      const ns = s === 'n' || s === 's', front = { n: 's', s: 'n', e: 'w', w: 'e' }[s], a0 = ns ? E.x0 : E.z0, a1 = ns ? E.x1 : E.z1, [g0, g1] = gaps[s] ?? [a1, a1];
      const R = (a, b) => (s === 'n' ? rect(a, b, E.z0 - depth, E.z0) : s === 's' ? rect(a, b, E.z1, E.z1 + depth) : s === 'w' ? rect(E.x0 - depth, E.x0, a, b) : rect(E.x1, E.x1 + depth, a, b));
      for (const [a, b] of [[a0, g0], [g1, a1]]) {
        if (b - a < 4) continue;
        const n = Math.max(1, Math.round((b - a) / 10)), w = (b - a) / n, o = R(a, b);
        for (let i = 0; i < n; i++) this.edge(R(a + i * w, a + (i + 1) * w), front);
        this.B.solid(o.x0, o.x1, o.z0, o.z1);
      }
      if (gaps[s]) for (let d = g0 + 1.5; d < g1; d += 3) ns ? P.barrier(this.B, d, s === 'n' ? E.z0 + 0.6 : E.z1 - 0.6, 'x') : P.barrier(this.B, s === 'w' ? E.x0 + 0.6 : E.x1 - 0.6, d, 'z');
    }
  }
  edge(o, front) { this.house({ ...o, front, sides: front, shop: this.r() < 0.5 }); }

  // Enkla hus längre bort. dist = hur långt utanför kartan första raden står.
  horizon(s, { dist = 22, rows = 3, h = [13, 22], w = [13, 26], colors = this.style.walls, roofs = this.style.tiles, mat = 'far', step = 24, from = -260, to = 260, gap = null, land = 0x8c8a84, flat = false } = {}) {
    const { B } = this, ns = s === 'n' || s === 's', dir = s === 'n' || s === 'w' ? -1 : 1, edge = { n: E.z0, s: E.z1, w: E.x0, e: E.x1 }[s], rg = ([a, b]) => a + (b - a) * this.r();
    const R = (a0, a1, d0, d1) => { const p = edge + dir * d0, q = edge + dir * d1; return ns ? rect(a0, a1, Math.min(p, q), Math.max(p, q)) : rect(Math.min(p, q), Math.max(p, q), a0, a1); };
    const l = R(from - 60, to + 60, Math.max(0, dist - 22), dist + rows * step + 140); B.box('plain', l.x0, l.x1, WATER - 4, -0.06, l.z0, l.z1, land);
    for (let i = 0; i < rows; i++) for (let a = from; a < to;) {
      const ww = rg(w), d = dist + i * step + this.r() * 3, hh = rg(h) * (1 + i * 0.12), o = R(a, a + ww, d, d + step * 0.62), c = this.pick(colors); a += ww + (this.r() < 0.2 ? 6 : 0.2);
      if (gap && a > gap[0] && a - ww < gap[1]) continue;
      K.walls(B, mat, o, -0.2, hh, c); if (flat) B.box('plain', o.x0, o.x1, hh, hh + 0.5, o.z0, o.z1, 0x77777a); else K.hip(B, 'metal', o, hh, 3.5, 5, this.pick(roofs));
    }
  }
  quay(s, color = 0xa39d94) {
    const { x0, x1, z0, z1 } = E, { B } = this, ns = s === 's';
    const o = ns ? rect(x0, x1, z1 - 0.8, z1 + 0.4) : rect(x1 - 0.8, x1 + 0.4, z0, z1);
    B.box('stone', o.x0, o.x1, -9, 1, o.z0, o.z1, color); B.solid(o.x0, o.x1, o.z0, o.z1, -10, 1);
    for (let a = (ns ? x0 : z0) + 9; a < (ns ? x1 : z1); a += 22) {
      const x = ns ? a : (o.x0 + o.x1) / 2, z = ns ? (o.z0 + o.z1) / 2 : a;
      B.box('stone', x - 0.75, x + 0.75, 0, 1.35, z - 0.75, z + 0.75, color); B.cyl('plain', x, 1.35, z, 0.08, 1.9, 0x22282a, 8); B.geom('glow', new THREE.SphereGeometry(0.28, 10, 8), 0xffe6b8, { x, y: 3.4, z });
    }
  }
  // Gatunamnsskylt på ett kvarter.
  street(r, side, u, text, bg = '#16365c', fg = '#ffffff') { this.sign(facade(rect(...r), side), u, 3.0, 0.13, Math.max(1.3, text.length * 0.115), 0.34, text, bg, fg); }
  kiosk(x, z, color, text, bg) {
    const { B } = this, o = rect(x - 1.5, x + 1.5, z - 1, z + 1); B.box('plain', o.x0, o.x1, 0, 2.4, o.z0, o.z1, color); B.box('plain', o.x0 - 0.35, o.x1 + 0.35, 2.4, 2.6, o.z0 - 0.5, o.z1 + 0.5, 0x2a2c2d);
    for (const s of 'ns') { const f = facade(o, s), p = f.p(1.5, 1.55, 0.04); B.put('shop', p[0], p[1], p[2], f.rot, 2.5, 1.2); this.sign(f, 1.5, 2.62, 0.4, 2.6, 0.42, text, bg); }
    B.solid(o.x0, o.x1, o.z0, o.z1, -1, 2.6);
  }
  // Placerar många föremål: list av argumentlistor.
  all(list, fn) { for (const a of list) fn.call(this, ...a); }
}
