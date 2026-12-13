// Byggdelar som flera städer delar: fordon, kupoler, pelare, valv, fackverkstorn, skyltar och statyer.
import * as THREE from 'three';
import { facade, fbox } from './builder.js';
import { heightAt } from './site.js';
import { rng } from './textures.js';

const R = rng(77), PI = Math.PI;
export const rect = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const DARK = 0x1b1e21;

// ---- Fordon. along = 'x' eller 'z', längs vilken axel fordonet står ----
function wheels(B, x, z, along, dx, w, r) {
  for (const a of [-dx, dx]) for (const s of [-1, 1]) {
    const px = along === 'x' ? x + a : x + s * w, pz = along === 'x' ? z + s * w : z + a;
    const y = heightAt(x, z) + r, rot = along === 'x' ? { rx: PI / 2 } : { rz: PI / 2 };
    B.cyl('plain', px, 0, pz, r, 0.24, 0x17181a, 14, r, { ...rot, y }); B.cyl('plain', px, 0, pz, r * 0.55, 0.26, 0x9a9da0, 10, r * 0.55, { ...rot, y });
  }
}
const CAR = [[-2.2, 0.35], [2.2, 0.35], [2.25, 0.72], [2.05, 0.86], [1.15, 0.95], [-1.95, 0.98], [-2.2, 0.86]], CABIN = [[-1.75, 0.95], [1.1, 0.93], [0.42, 1.42], [-1.15, 1.44]];
const outline = (p) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
export function car(B, x, z, along = 'z', color = 0x8a1f1f, taxi = false) {
  const y = heightAt(x, z), flip = R() < 0.5 ? PI : 0, ry = (along === 'x' ? 0 : PI / 2) + flip;
  const part = (p, w, c) => { const g = new THREE.ExtrudeGeometry(outline(p), { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); B.geom('gloss', g, c, { x, y, z, ry }); };
  part(CAR, 1.78, color); part(CABIN, 1.56, 0x20262c); part([[-1.2, 1.4], [0.45, 1.38], [0.38, 1.46], [-1.1, 1.49]], 1.5, color);
  const c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  for (const b of [-0.62, 0.62]) { const [hx, hz] = at(2.22, b), [tx, tz] = at(-2.18, b); B.geom('glow', new THREE.BoxGeometry(0.08, 0.14, 0.32), 0xfff3d0, { x: hx, y: y + 0.66, z: hz, ry }); B.geom('glow', new THREE.BoxGeometry(0.08, 0.14, 0.32), 0xb3201a, { x: tx, y: y + 0.76, z: tz, ry }); }
  if (taxi) B.geom('glow', new THREE.BoxGeometry(0.22, 0.16, 0.6), 0xfff0b0, { x: at(-0.3, 0)[0], y: y + 1.56, z: at(-0.3, 0)[1], ry });
  wheels(B, x, z, along, 1.35, 0.82, 0.34);
  const [a, b] = along === 'x' ? [2.2, 0.9] : [0.9, 2.2]; B.solid(x - a, x + a, z - b, z + b, y - 1, y + 1.42);
}
export function bus(B, x, z, along = 'z', color = 0xb3161b, double = true) {
  const y = heightAt(x, z), L = 5.1, W = 1.25, H = double ? 4.3 : 3, r = along === 'x' ? rect(x - L, x + L, z - W, z + W) : rect(x - W, x + W, z - L, z + L);
  const at = (o, y0, y1, c, m = 'gloss') => B.box(m, r.x0 - o, r.x1 + o, y + y0, y + y1, r.z0 - o, r.z1 + o, c);
  at(0, 0.4, H, color); at(0.02, 1.25, 2.05, 0x20262c); if (double) { at(0.02, 2.75, 3.6, 0x20262c); at(0.025, 2.3, 2.5, 0xe9e2d2, 'plain'); } at(-0.1, H, H + 0.06, 0xe9e2d2, 'plain');
  for (const s of 'nsew') { const f = facade(r, s); for (let u = 1.7; u < f.len - 0.8; u += 1.7) fbox(B, 'gloss', f, u - 0.06, u + 0.06, y + 1.2, y + (double ? 3.65 : 2.1), 0, 0.04, color); }
  wheels(B, x, z, along, 3.2, 1.14, 0.48); B.solid(r.x0, r.x1, r.z0, r.z1, y - 1, y + H);
}
export function barrier(B, x, z, along = 'x', len = 3) {                // betongsugga
  const y = heightAt(x, z), s = outline([[-0.32, 0], [0.32, 0], [0.3, 0.15], [0.12, 0.4], [0.1, 0.95], [-0.1, 0.95], [-0.12, 0.4], [-0.3, 0.15]]), g = new THREE.ExtrudeGeometry(s, { depth: len - 0.08, bevelEnabled: false });
  g.translate(0, 0, -(len - 0.08) / 2); B.geom('plain', g, 0xaaa8a2, { x, y, z, ry: along === 'x' ? PI / 2 : 0 });
  const [a, b] = along === 'x' ? [len / 2, 0.25] : [0.25, len / 2]; B.solid(x - a, x + a, z - b, z + b, y - 1, y + 0.95);
}

// ---- Klassisk arkitektur ----
export const dome = (r, squash = 1) => { const g = new THREE.SphereGeometry(r, 28, 12, 0, PI * 2, 0, PI / 2); g.scale(1, squash, 1); return g; };
export function column(B, x, y, z, r, h, color, mat = 'plain') {
  B.cyl(mat, x, y + r * 0.6, z, r, h - r * 1.4, color, 14, r * 0.86);
  B.box(mat, x - r * 1.35, x + r * 1.35, y, y + r * 0.6, z - r * 1.35, z + r * 1.35, color); B.box(mat, x - r * 1.3, x + r * 1.3, y + h - r * 0.8, y + h, z - r * 1.3, z + r * 1.3, color);
}
// Tempelfront: pelarrad, bjälklag och triangelgavel. f = fasaden den sitter på, u0–u1 längs den.
export function portico(B, f, u0, u1, y, h, out, n, color, roof = color, solid = true) {
  const r = Math.min(0.75, h * 0.055);
  for (let i = 0; i < n; i++) { const p = f.p(u0 + r * 1.5 + (u1 - u0 - 3 * r) * i / (n - 1), y, out - r * 1.5); column(B, p[0], y, p[2], r, h, color); if (solid) B.solid(p[0] - r, p[0] + r, p[2] - r, p[2] + r, y - 1, y + h); }
  fbox(B, 'plain', f, u0, u1, y + h, y + h + h * 0.13, 0, out, color); fbox(B, 'plain', f, u0 - 0.4, u1 + 0.4, y + h * 1.13, y + h * 1.17, 0, out + 0.4, color);
  const m = (u0 + u1) / 2, t = y + h * 1.17, p = t + (u1 - u0) * 0.16, q = f.p;
  B.tri('plain', q(u0, t, out - 0.3), q(u1, t, out - 0.3), q(m, p, out - 0.3), color);
  B.quad('metal', q(u0 - 0.4, t, out + 0.4), q(m, p + 0.3, out + 0.4), q(m, p + 0.3, -1), q(u0 - 0.4, t, -1), roof); B.quad('metal', q(m, p + 0.3, out + 0.4), q(u1 + 0.4, t, out + 0.4), q(u1 + 0.4, t, -1), q(m, p + 0.3, -1), roof);
}
// Trumma med pelare, kupol och lanternin, som på Peterskyrkan och St Paul's.
export function cathedralDome(B, x, y, z, r, color, roof, { drum = r * 0.9, n = 16, squash = 1.15, ribs = 0xffffff } = {}) {
  B.cyl('wall', x, y, z, r, drum, color, 32);
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2; B.cyl('plain', x + Math.sin(a) * r * 1.08, y, z + Math.cos(a) * r * 1.08, r * 0.055, drum, color, 6); if (i % 2) B.put('archpane', x + Math.sin(a) * r * 1.02, y + drum * 0.5, z + Math.cos(a) * r * 1.02, a, r * 0.24, drum * 0.6); }
  B.cyl('plain', x, y + drum, z, r * 1.16, r * 0.1, color, 32); B.geom('metal', dome(r, squash), roof, { x, y: y + drum + r * 0.1, z });
  if (ribs) for (let i = 0; i < 12; i++) { const g = new THREE.TorusGeometry(r, r * 0.018, 4, 12, PI / 2); g.scale(1, squash, 1); B.geom('metal', g, ribs === 0xffffff ? roof : ribs, { x, y: y + drum + r * 0.1, z, ry: i / 12 * PI * 2 }); }
  const t = y + drum + r * (0.08 + squash); B.cyl('plain', x, t, z, r * 0.17, r * 0.4, color, 10); B.geom('metal', dome(r * 0.2, 1.3), roof, { x, y: t + r * 0.4, z });
  B.geom('gold', new THREE.SphereGeometry(r * 0.07, 8, 6), 0xe0b040, { x, y: t + r * 0.72, z }); B.box('gold', x - r * 0.015, x + r * 0.015, t + r * 0.72, t + r * 1.05, z - r * 0.015, z + r * 0.015, 0xe0b040); B.box('gold', x - r * 0.08, x + r * 0.08, t + r * 0.9, t + r * 0.93, z - r * 0.015, z + r * 0.015, 0xe0b040);
}
// Väggstycke med genomgående valv. Framsidan ligger i z och väggen går d meter bakåt.
export function archPanel(B, mat, { x, y, z, ry = 0, w, h, holes, d, color }) {
  const s = outline([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]);
  for (const [cx, aw, ah, y0 = 0.001] of holes) { const p = new THREE.Path(), a = aw / 2, e = ah - a; p.moveTo(cx - a, y0); p.lineTo(cx - a, y0 + e); p.absarc(cx, y0 + e, a, PI, 0, true); p.lineTo(cx + a, y0); p.lineTo(cx - a, y0); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d); B.geom(mat, g, color, { x, y, z, ry });
}
export function obelisk(B, x, z, h, color, solid = true) {
  const y = heightAt(x, z), b = h * 0.09;
  B.box('stone', x - b * 2, x + b * 2, y - 0.3, y + 0.4, z - b * 2, z + b * 2, 0xb5ab9c); B.box('stone', x - b * 1.2, x + b * 1.2, y + 0.4, y + h * 0.2, z - b * 1.2, z + b * 1.2, 0xc3b8a6);
  B.cyl('plain', x, y + h * 0.2, z, b * 1.1, h * 0.75, color, 4, b * 0.7, { ry: PI / 4 }); B.cyl('plain', x, y + h * 0.95, z, b * 0.7, h * 0.06, color, 4, 0.01, { ry: PI / 4 });
  if (solid) B.solid(x - b * 1.3, x + b * 1.3, z - b * 1.3, z + b * 1.3, y - 1, y + h);
}
export function fountain(B, x, z, r, color = 0xcfc6b4) {                // rund bassäng, kanten räcker som skydd
  const y = heightAt(x, z);
  B.geom('stone', new THREE.CylinderGeometry(r, r * 1.04, 0.85, 28, 1, true), color, { x, y: y + 0.42, z }); B.geom('stone', new THREE.RingGeometry(r - 0.4, r, 28), color, { x, y: y + 0.85, z, rx: -PI / 2 }); B.geom('stone', new THREE.CylinderGeometry(r - 0.4, r - 0.4, 0.4, 28, 1, true).scale(-1, 1, 1), color, { x, y: y + 0.65, z });
  B.geom('metal', new THREE.CircleGeometry(r - 0.38, 28), 0x3f7f92, { x, y: y + 0.6, z, rx: -PI / 2 });
  B.cyl('plain', x, y, z, r * 0.13, 1.9, color, 10, r * 0.08); B.cyl('plain', x, y + 1.8, z, r * 0.12, 0.3, color, 16, r * 0.42); B.cyl('plain', x, y + 2.1, z, r * 0.06, 0.9, color, 8); B.cyl('plain', x, y + 2.9, z, r * 0.05, 0.2, color, 12, r * 0.2);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; B.cyl('glass', x + Math.sin(a) * r * 0.42, y + 0.6, z + Math.cos(a) * r * 0.42, 0.04, 1.4, 0xe4f2f6, 5, 0.025); }
  const k = r * 0.75; B.solid(x - r, x + r, z - k, z + k, y - 1, y + 0.9); B.solid(x - k, x + k, z - r, z + r, y - 1, y + 0.9); B.solid(x - r * 0.2, x + r * 0.2, z - r * 0.2, z + r * 0.2, y - 1, y + 3);
}
export function statue(B, x, y, z, h, color, mat = 'plain', ry = 0) {   // stående figur
  const k = h / 1.8, o = (dx, dz) => ({ x: x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * k, z: z + (dz * Math.cos(ry) - dx * Math.sin(ry)) * k });
  B.cyl(mat, x, y, z, 0.3 * k, 0.95 * k, color, 9, 0.18 * k); B.cyl(mat, x, y + 0.9 * k, z, 0.19 * k, 0.55 * k, color, 9, 0.23 * k); B.geom(mat, new THREE.SphereGeometry(0.13 * k, 10, 8), color, { x, y: y + 1.66 * k, z });
  for (const s of [-1, 1]) { const p = o(s * 0.28, 0.04); B.cyl(mat, p.x, y + 0.8 * k, p.z, 0.06 * k, 0.6 * k, color, 6, 0.07 * k, { rz: -s * 0.18 }); }
}

// Gotisk katedral med två västtorn. face = väderstrecket där porten sitter.
export function cathedral(B, K, r, face, { towerH, naveH, color, roof, spire = 0 }) {
  const f = facade(r, face), L = f.depth, W = f.len, tw = W * 0.3, q = f.p, y = heightAt(q(W / 2, 0)[0], q(W / 2, 0)[2]), box = (u0, u1, o0, o1) => { const a = q(u0, 0, o0), b = q(u1, 0, o1); return rect(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])); };
  const nave = box(W * 0.2, W * 0.8, -L, -tw), aisle = box(0.6, W - 0.6, -L * 0.9, -tw);
  K.walls(B, 'stone', aisle, y, y + naveH * 0.55, color); K.hip(B, 'metal', aisle, y + naveH * 0.55, naveH * 0.12, W * 0.25, roof, 0.2); K.walls(B, 'stone', nave, y, y + naveH, color);
  const ng = facade(nave, face); const H = y + naveH, rh = ng.len * 0.62, n = ng.p;
  B.quad('metal', n(-0.4, H, -ng.depth), n(-0.4, H, 0), n(ng.len / 2, H + rh, 0), n(ng.len / 2, H + rh, -ng.depth), roof); B.quad('metal', n(ng.len + 0.4, H, 0), n(ng.len + 0.4, H, -ng.depth), n(ng.len / 2, H + rh, -ng.depth), n(ng.len / 2, H + rh, 0), roof); B.tri('stone', n(ng.len, H, -ng.depth), n(0, H, -ng.depth), n(ng.len / 2, H + rh, -ng.depth), color);
  for (const s of 'nsew') { if (s === face) continue; const a = facade(aisle, s), b = facade(nave, s), k = Math.max(2, Math.round(a.len / 6)); K.windows(B, a, k, [[y + 2, naveH * 0.36, 1.9, 'arch']], color); if (b.len > ng.len * 0.9) K.windows(B, b, k, [[y + naveH * 0.66, naveH * 0.26, 1.8, 'arch']], color);
    for (let i = 0; i <= k; i++) { const u = Math.min(a.len - 0.5, Math.max(0.5, i * a.len / k)); fbox(B, 'stone', a, u - 0.45, u + 0.45, y, y + naveH * 0.62, 0, 1.2, color); const p = a.p(u, y + naveH * 0.62, 0.6); B.cyl('stone', p[0], p[1], p[2], 0.5, 2.6, color, 4, 0.02, { ry: PI / 4 }); } }
  for (const u0 of [0, W - tw]) { const t = box(u0, u0 + tw, -tw, 0); K.walls(B, 'stone', t, y, y + towerH, color);
    for (const s of 'nsew') { const a = facade(t, s); K.windows(B, a, 2, [[y + towerH * 0.62, towerH * 0.28, tw * 0.2, 'arch']], color); for (const u of [0.4, a.len - 0.4]) fbox(B, 'stone', a, u - 0.4, u + 0.4, y, y + towerH, 0, 0.5, color); }
    for (const h of [0.33, 0.56, 0.97]) K.band(B, t, y + towerH * h, y + towerH * h + 0.7, 0.55, color); for (const [a, b] of [[t.x0, t.z0], [t.x1, t.z0], [t.x1, t.z1], [t.x0, t.z1]]) B.cyl('stone', a, y + towerH, b, 0.6, 3.4, color, 4, 0.02, { ry: PI / 4 }); }
  const mid = box(tw, W - tw, -tw, -0.4); K.walls(B, 'stone', mid, y, y + towerH * 0.6, color);
  const c = q(W / 2, y + towerH * 0.45, -0.3); B.geom('rose', new THREE.CircleGeometry(tw * 0.42, 32), 0xffffff, { x: c[0], y: c[1], z: c[2], ry: f.rot }); B.geom('stone', new THREE.TorusGeometry(tw * 0.44, 0.22, 8, 32), color, { x: c[0], y: c[1], z: c[2], ry: f.rot });
  for (const [u, h, w] of [[tw / 2, 0.2, 0.42], [W / 2, 0.25, 0.5], [W - tw / 2, 0.2, 0.42]]) { const p = q(u, 0, u === W / 2 ? -0.3 : 0.06); for (const [g, col] of [[1.35, color], [1.18, 0xb9ad98]]) B.geom('stone', new THREE.TorusGeometry(tw * w / 2 * g, 0.22, 6, 14, PI), col, { x: p[0], y: y + towerH * h * 0.72, z: p[2], ry: f.rot }); B.put('archpane', p[0], y + towerH * h / 2, p[2], f.rot, tw * w, towerH * h, 0x6a4a30); }
  if (spire) { const p = n(ng.len / 2, H + rh, -ng.depth * 0.45); B.cyl('metal', p[0], p[1] - 1, p[2], 1.5, 4, roof, 8, 1.2); B.cyl('metal', p[0], p[1] + 3, p[2], 1.3, spire, roof, 8, 0.05); }
  B.solid(r.x0, r.x1, r.z0, r.z1);
}

// Fackverkstorn på fyra ben (Eiffeltornet, Tokyo Tower). levels: [y, halva yttermåttet, benets bredd]
export function latticeTower(B, x, z, levels, colorAt, { decks = [], solid = true } = {}) {
  const y0 = heightAt(x, z);
  for (let i = 0; i + 1 < levels.length; i++) {
    const [ya, oa, wa] = levels[i], [yb, ob, wb] = levels[i + 1], c = colorAt((ya + yb) / 2), merged = wa >= oa;
    const corner = (o, w, y, sx, sz) => [[o, o], [o - w, o], [o - w, o - w], [o, o - w]].map(([a, b]) => [x + sx * a, y0 + y, z + sz * b]);
    const legs = merged ? [[1, 1]] : [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (const [sx, sz] of legs) {
      const a = merged ? corner(oa, 2 * oa, ya, 1, 1) : corner(oa, wa, ya, sx, sz), b = merged ? corner(ob, 2 * ob, yb, 1, 1) : corner(ob, wb, yb, sx, sz);
      const cells = Math.max(1, Math.round((yb - ya) / (merged ? 2 * oa : wa)));
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; B.quad('lattice', a[k], a[n], b[n], b[k], c, { uv: [0, 0, 1, cells] }); beam(B, a[k], b[k], Math.max(0.1, (merged ? oa : wa) * 0.055), c); }
    }
  }
  for (const [y, o, h, c] of decks) { B.box('plain', x - o, x + o, y0 + y, y0 + y + h, z - o, z + o, c); B.box('plain', x - o * 1.06, x + o * 1.06, y0 + y + h, y0 + y + h + 0.35, z - o * 1.06, z + o * 1.06, c); }
  if (solid) { const [, o, w] = levels[0]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = x + sx * (o - w / 2), cz = z + sz * (o - w / 2), h = w / 2 + 0.7; B.box('stone', cx - h, cx + h, y0 - 0.3, y0 + 1.5, cz - h, cz + h, 0xb9ae9b); B.solid(cx - h, cx + h, cz - h, cz + h, y0 - 1, y0 + 9); } }
}
export function beam(B, a, b, r, color, mat = 'plain', seg = 4) {
  const A = new THREE.Vector3(...a), V = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, V.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V.clone().normalize())); A.addScaledVector(V, 0.5); B.geom(mat, g, color, { x: A.x, y: A.y, z: A.z });
}

// ---- Höghus och ljusskyltar ----
// o: rektangel, h = höjd, mat = fasadmaterial, sides = sidor mot gatan, steps = antal indrag uppåt
export function tower(B, K, o, { h, mat = 'office', color = 0xffffff, sides = 'nsew', steps = 0, shops = true, tank = false, top = 0x55585a }) {
  const y = heightAt(o.x0, o.z0), base = shops ? 4.6 : 0; let r = o, yb = y + base;
  if (shops) { K.walls(B, 'stone', o, y - 0.5, yb, 0x8d8a85);
    for (const s of sides) { const f = facade(o, s), n = Math.max(1, Math.floor(f.len / 4)), st = f.len / n; for (let i = 0; i < n; i++) { const p = f.p((i + 0.5) * st, y + 1.85, 0.05); B.put('shop', p[0], p[1], p[2], f.rot, st - 0.6, 3.2); B.put('frame', p[0], p[1], p[2], f.rot, st - 0.6, 3.2, 0x2a2d30); } fbox(B, 'plain', f, 0, f.len, y + 3.7, y + 4.6, 0, 0.18, 0x24272a); } }
  for (let i = 0; i <= steps; i++) { const t = y + base + (h - base) * (steps ? (i + 1.6) / (steps + 1.6) : 1); K.walls(B, mat, r, yb, t, color); K.band(B, r, t, t + 0.7, 0.15, top, 'plain'); yb = t + 0.7; if (i < steps) { const dx = (r.x1 - r.x0) * 0.13, dz = (r.z1 - r.z0) * 0.13; r = rect(r.x0 + dx, r.x1 - dx, r.z0 + dz, r.z1 - dz); } }
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  if (tank) { const a = r.x0 + (r.x1 - r.x0) * 0.3, b = r.z0 + (r.z1 - r.z0) * 0.35; for (const s of [-1, 1]) for (const t of [-1, 1]) B.box('plain', a + s * 1.1 - 0.1, a + s * 1.1 + 0.1, yb, yb + 2.4, b + t * 1.1 - 0.1, b + t * 1.1 + 0.1, 0x3a3029); B.cyl('plain', a, yb + 2.4, b, 1.7, 3.2, 0x6f4e34, 14); B.cyl('plain', a, yb + 5.6, b, 1.85, 1.2, 0x4a3a2c, 14, 0.05); }
  else B.box('plain', cx - 2, cx + 2, yb, yb + 2, cz - 1.6, cz + 1.6, 0x777a7c);
  return { r, y: yb };
}
// Reklamskärm från affischtexturen. i väljer motiv 0–7.
export function screen(B, f, u, y, w, h, i, out = 0.35) {
  fbox(B, 'plain', f, u - w / 2 - 0.2, u + w / 2 + 0.2, y - 0.2, y + h + 0.2, 0, out - 0.03, DARK);
  const a = (i % 4) / 4, b = i % 8 < 4 ? 0.5 : 0; B.quad('poster', f.p(u - w / 2, y, out), f.p(u + w / 2, y, out), f.p(u + w / 2, y + h, out), f.p(u - w / 2, y + h, out), 0xffffff, { uv: [a, b, a + 0.25, b + 0.5] });
}
// Stående neonskylt ut från väggen, läsbar från båda hållen. i väljer text 0–15.
export function neon(B, f, u, y, h, i) {
  const w = h / 4, c = (i % 8) / 8, d = i % 16 < 8 ? 0.5 : 0, uv = [c, d, c + 0.125, d + 0.5], q = (o, yy, s) => f.p(u + s, yy, o);
  fbox(B, 'plain', f, u - 0.12, u + 0.12, y - 0.08, y + h + 0.08, 0.22, 0.38 + w, DARK);
  B.quad('neon', q(0.3 + w, y, 0.14), q(0.3, y, 0.14), q(0.3, y + h, 0.14), q(0.3 + w, y + h, 0.14), 0xffffff, { uv }); B.quad('neon', q(0.3, y, -0.14), q(0.3 + w, y, -0.14), q(0.3 + w, y + h, -0.14), q(0.3, y + h, -0.14), 0xffffff, { uv });
}
export { facade, fbox };
