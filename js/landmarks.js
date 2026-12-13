// Kända byggnader i och runt Gamla stan, plus stadens siluett på andra sidan vattnet.
import * as THREE from 'three';
import { facade, fbox } from './builder.js';
import { heightAt, WATER } from './city.js';
import { rng } from './textures.js';

const R = rng(1523), COPPER = 0x6fa08c, GOLD = 0xe0b040, TRIM = 0xe9e0cc;
const rect = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const dome = (r) => new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);

export function walls(B, mat, r, y0, y1, color) {
  for (const s of 'nsew') {
    const f = facade(r, s);
    B.quad(mat, f.p(0, y0), f.p(f.len, y0), f.p(f.len, y1), f.p(0, y1), color, { low: 0.7 });
  }
}

export function band(B, r, y0, y1, out, color, mat = 'stone') {
  B.box(mat, r.x0 - out, r.x1 + out, y0, y1, r.z0 - out, r.z1 + out, color);
}

// Valmat tak som smalnar av `inset` meter på varje sida.
export function hip(B, mat, r, y, h, inset, color, over = 0.3) {
  const a = rect(r.x0 - over, r.x1 + over, r.z0 - over, r.z1 + over);
  const ix = Math.min(inset, (a.x1 - a.x0) / 2), iz = Math.min(inset, (a.z1 - a.z0) / 2);
  const b = rect(a.x0 + ix, a.x1 - ix, a.z0 + iz, a.z1 - iz), t = y + h;
  B.quad(mat, [a.x0, y, a.z1], [a.x1, y, a.z1], [b.x1, t, b.z1], [b.x0, t, b.z1], color);
  B.quad(mat, [a.x1, y, a.z0], [a.x0, y, a.z0], [b.x0, t, b.z0], [b.x1, t, b.z0], color);
  B.quad(mat, [a.x1, y, a.z1], [a.x1, y, a.z0], [b.x1, t, b.z0], [b.x1, t, b.z1], color);
  B.quad(mat, [a.x0, y, a.z0], [a.x0, y, a.z1], [b.x0, t, b.z1], [b.x0, t, b.z0], color);
  if (b.x1 - b.x0 > 0.01 && b.z1 - b.z0 > 0.01)
    B.quad(mat, [b.x0, t, b.z1], [b.x1, t, b.z1], [b.x1, t, b.z0], [b.x0, t, b.z0], color);
}

// rows: [y, höjd, bredd, sort]
export function windows(B, f, n, rows, frame = TRIM, skip = () => false) {
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * f.len / n;
    if (skip(u)) continue;
    for (const [y, h, w, kind = ''] of rows) {
      const p = f.p(u, y + h / 2, 0.03);
      B.put(kind + 'pane', p[0], p[1], p[2], f.rot, w, h);
      B.put(kind + 'frame', p[0], p[1], p[2], f.rot, w, h, frame);
    }
  }
}

export function clock(B, f, u, y, d, out = 0.12) {
  const p = f.p(u, y, out);
  B.geom('clock', new THREE.CircleGeometry(d / 2, 28), 0xffffff, { x: p[0], y, z: p[2], ry: f.rot });
}

export function buttresses(B, mat, f, k, y0, y1, half, out, color) {
  for (let i = 0; i <= k; i++) {
    const u = Math.min(f.len - half, Math.max(half, i * f.len / k));
    fbox(B, mat, f, u - half, u + half, y0, y1, 0, out, color);
  }
}

export function borshuset(B) {
  const r = rect(-21, 21, -40, -18), y = 6, c = 0xe2cba6, top = y + 11.4;
  walls(B, 'wall', r, y - 2, top, c);
  band(B, r, y - 2, y + 0.9, 0.15, 0xb5aa98);
  band(B, r, y + 5.3, y + 5.65, 0.16, TRIM);
  band(B, r, top - 0.6, top, 0.45, TRIM);
  const wy = [[y + 1.5, 3.1, 1.7, 'arch'], [y + 6.6, 3.2, 1.6]];
  windows(B, facade(r, 's'), 13, wy, TRIM, (u) => Math.abs(u - 21) < 5.8);
  windows(B, facade(r, 'n'), 13, wy);
  windows(B, facade(r, 'e'), 6, wy);
  windows(B, facade(r, 'w'), 6, wy);

  const m = rect(-5.6, 5.6, -19, -17.2), F = facade(m, 's');          // mittparti med pelare
  walls(B, 'wall', m, y - 1, top, c);
  for (const u of [0.35, 3.75, 7.45, 10.85]) {
    fbox(B, 'plain', F, u - 0.33, u + 0.33, y, top - 0.8, 0, 0.26, TRIM);
    fbox(B, 'plain', F, u - 0.48, u + 0.48, top - 1.2, top - 0.7, 0, 0.38, TRIM);
  }
  windows(B, F, 3, [[y + 6.6, 3.2, 1.6]]);
  windows(B, F, 3, [[y + 1.5, 3.1, 1.7, 'arch']], TRIM, (u) => Math.abs(u - 5.6) < 1);
  const d = F.p(5.6, y + 1.75, 0.08);
  B.put('door', d[0], d[1], d[2], F.rot, 2, 3.5, 0x3d5a48);
  fbox(B, 'stone', F, 3.9, 7.3, y - 0.5, y + 0.14, 0, 1.3, 0xa7a095);
  fbox(B, 'stone', F, 4.2, 7, y + 3.6, y + 4, 0, 0.7, TRIM);

  const q = F.p, g = top + 2.9;                                       // fronton med klocka
  B.tri('wall', q(0, top, 0.25), q(11.2, top, 0.25), q(5.6, g, 0.25), c);
  fbox(B, 'stone', F, -0.4, 11.6, top - 0.4, top, 0, 0.65, TRIM);
  for (const [a, ya, b, yb] of [[-0.5, top, 5.6, g + 0.25], [5.6, g + 0.25, 11.7, top]]) {
    B.quad('metal', q(a, ya, 0.7), q(b, yb, 0.7), q(b, yb, -4), q(a, ya, -4), COPPER);
    B.quad('plain', q(a, ya - 0.3, 0.7), q(b, yb - 0.3, 0.7), q(b, yb, 0.7), q(a, ya, 0.7), TRIM);
  }
  clock(B, F, 5.6, top + 1.15, 1.5, 0.34);
  hip(B, 'metal', r, top, 4.2, 5, 0x3c4443, 0.5);

  const lz = -29, ly = top + 4.2;                                     // lanterninen på taket
  B.box('wall', -2.6, 2.6, ly - 0.5, ly + 1.2, lz - 2.6, lz + 2.6, TRIM);
  B.cyl('wall', 0, ly + 1.2, lz, 2, 3.6, c, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4, b = i * Math.PI / 4;
    B.put('archpane', Math.sin(a) * 1.88, ly + 3, lz + Math.cos(a) * 1.88, a, 0.8, 2.3);
    B.cyl('plain', Math.sin(b) * 2, ly + 1.2, lz + Math.cos(b) * 2, 0.16, 3.6, TRIM, 6);
  }
  B.cyl('plain', 0, ly + 4.8, lz, 2.4, 0.35, TRIM, 16);
  B.geom('metal', dome(2.1), COPPER, { y: ly + 5.15, z: lz, sy: 1.1 });
  B.cyl('metal', 0, ly + 7.3, lz, 0.5, 1, COPPER, 8, 0.3);
  B.cyl('gold', 0, ly + 8.2, lz, 0.07, 2, GOLD, 6, 0.03);
  B.geom('gold', new THREE.SphereGeometry(0.3, 10, 8), GOLD, { y: ly + 9, z: lz });
  B.solid(-21, 21, -40, -18);
  B.solid(-5.6, 5.6, -19, -17.2);
}

export function brunnen(B) {                                          // Stortorgsbrunnen
  const y = 6, S = 0xc9c0ae;
  B.cyl('stone', 0, y - 0.3, 1, 2.9, 0.36, 0xa39c90, 8);
  B.box('stone', -1.15, 1.15, y, y + 0.75, -0.15, 2.15, S);
  B.box('stone', -0.95, 0.95, y + 0.7, y + 3, 0.05, 1.95, S);
  B.box('stone', -1.2, 1.2, y + 3, y + 3.3, -0.2, 2.2, S);
  B.box('stone', -0.7, 0.7, y + 3.3, y + 3.75, 0.3, 1.7, S);
  const urn = [[0.01, 0], [0.4, 0], [0.22, 0.2], [0.62, 0.7], [0.72, 1.1], [0.5, 1.35], [0.58, 1.45], [0.2, 1.75], [0.01, 2]];
  B.geom('plain', new THREE.LatheGeometry(urn.map((p) => new THREE.Vector2(...p)), 16), S, { y: y + 3.75, z: 1 });
  for (const s of [-1, 1]) {
    B.box('stone', s * 1.0, s * 1.85, y, y + 0.85, 0.5, 1.5, 0xb0a99c);
    B.box('plain', s * 1.2, s * 1.77, y + 0.85, y + 0.86, 0.6, 1.4, 0x33505a);
    B.geom('gold', new THREE.SphereGeometry(0.16, 8, 6), 0x7a6a40, { x: s * 0.98, y: y + 1.7, z: 1 });
  }
  B.solid(-1.2, 1.2, -0.2, 2.2, 0, y + 5);
  B.solid(-1.85, 1.85, 0.5, 1.5, 0, y + 0.86);
}

export function storkyrkan(B) {
  const n = rect(-18, 20, -66, -46), y = 6, c = 0xe0b27c, top = y + 14;
  walls(B, 'wall', n, 0, top, c);
  band(B, n, 0, y + 0.8, 0.2, 0xa39a8a);
  band(B, n, top - 0.7, top, 0.5, TRIM, 'wall');
  for (const s of 'nse') {
    const f = facade(n, s), k = Math.round(f.len / 6.2);
    windows(B, f, k, [[y + 2.6, 8, 2.1, 'arch']]);
    buttresses(B, 'wall', f, k, 0, top - 0.7, 0.55, 0.75, TRIM);
  }
  hip(B, 'metal', n, top, 8, 9, 0x3a4140, 0.5);

  const t = rect(-30, -18, -62, -50), yt = y + 34, cx = -24, cz = -56, K = 0x2a3031;
  walls(B, 'wall', t, 0, yt, c);
  band(B, t, 0, y + 1, 0.2, 0xa39a8a);
  for (const h of [14, 24, 33]) band(B, t, y + h, y + h + 0.7, 0.4, TRIM, 'wall');
  for (const s of 'nsew') {
    const f = facade(t, s);
    windows(B, f, 1, [[y + 4, 5, 2, 'arch'], [y + 16.5, 5.2, 2, 'arch']]);
    clock(B, f, 6, y + 28.6, 4.4);
    for (const u of [0.6, 11.4]) fbox(B, 'wall', f, u - 0.6, u + 0.6, 0, yt - 1, 0, 0.3, TRIM);
  }
  hip(B, 'metal', t, yt, 3, 3, 0x262c2d, 0.6);
  B.cyl('metal', cx, yt + 3, cz, 3, 5, K, 8, 2.8);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    B.put('archpane', cx + Math.sin(a) * 2.75, yt + 5.4, cz + Math.cos(a) * 2.75, a, 1.1, 3.2);
  }
  B.geom('metal', dome(3.4), K, { x: cx, y: yt + 8, z: cz, sy: 0.85 });
  B.cyl('metal', cx, yt + 10.6, cz, 1.3, 3, K, 8, 1.1);
  B.cyl('metal', cx, yt + 13.6, cz, 1.6, 4, K, 8, 0.1);
  B.geom('gold', new THREE.SphereGeometry(0.5, 10, 8), GOLD, { x: cx, y: yt + 17.6, z: cz });
  B.cyl('gold', cx, yt + 17.6, cz, 0.1, 2.4, GOLD, 6);
  B.solid(-18.8, 20.8, -66.8, -45.2);
  B.solid(-30.3, -17, -62.3, -49.7);
}

export function slottet(B) {                                          // Kungliga slottet
  const r = rect(-45, 72, -150, -98), y = 6, c = 0xb3946c, C = 0xcdb88f, top = y + 23;
  walls(B, 'stone', r, -1.5, y + 6, 0xa58b68);
  walls(B, 'wall', r, y + 6, top, c);
  band(B, r, y + 6, y + 6.5, 0.3, C);
  band(B, r, top - 1, top, 0.9, C);
  band(B, r, y - 0.2, y + 0.5, 0.25, 0x9a8460);
  const rows = [[y + 1.4, 2.7, 1.6], [y + 7.8, 3.5, 1.7], [y + 13.4, 3.5, 1.7], [y + 18.4, 2.2, 1.6]];
  for (const s of 'nsew') {
    const f = facade(r, s), k = Math.round(f.len / 4.5);
    const mid = (u) => s === 's' && Math.abs(u - f.len / 2) < 10.6;
    windows(B, f, k, rows, 0xd9c8a2, mid);
    for (let i = 0; i < k; i++) {
      const u = (i + 0.5) * f.len / k;
      if (mid(u)) continue;
      fbox(B, 'stone', f, u - 1.15, u + 1.15, y + 11.6, y + 11.9, 0, 0.4, C);
      fbox(B, 'stone', f, u - 1.1, u + 1.1, y + 17.2, y + 17.45, 0, 0.3, C);
    }
    for (let u = 0.6; u < f.len; u += 2.6) fbox(B, 'plain', f, u - 0.14, u + 0.14, top, top + 1.1, -0.5, -0.2, C);
    fbox(B, 'plain', f, 0, f.len, top + 1.1, top + 1.35, -0.6, -0.1, C);
  }
  B.quad('metal', [r.x0, top + 0.05, r.z1], [r.x1, top + 0.05, r.z1], [r.x1, top + 0.05, r.z0], [r.x0, top + 0.05, r.z0], 0x5a605c);

  const f = facade(r, 's'), m = f.len / 2, S = 0xd2bb8e, T = 0xdcc99f;  // triumfbågen mot Slottsbacken
  fbox(B, 'stone', f, m - 9.5, m + 9.5, y - 0.5, top - 1, 0, 0.8, 0xc2a679);
  for (const u of [-6, 0, 6]) {
    const p = f.p(m + u, 0, 0.86), w = u ? 2.6 : 3.6, h = u ? 4.6 : 6;
    B.put('archpane', p[0], y + h / 2, p[2], f.rot, w, h, 0x8a7a66);
    B.put('archframe', p[0], y + h / 2, p[2], f.rot, w, h, T);
    B.put('archpane', p[0], y + 11.4, p[2], f.rot, 2.2, 4.6);
    B.put('archframe', p[0], y + 11.4, p[2], f.rot, 2.2, 4.6, T);
    B.put('pane', p[0], y + 18.6, p[2], f.rot, 1.9, 2.6);
    B.put('frame', p[0], y + 18.6, p[2], f.rot, 1.9, 2.6, T);
  }
  for (const u of [-8.4, -3.6, 3.6, 8.4]) {
    const p = f.p(m + u, 0, 1.3);
    fbox(B, 'stone', f, m + u - 0.85, m + u + 0.85, y - 0.5, y + 7.4, 0.6, 2, 0xb99d72);
    B.cyl('plain', p[0], y + 7.4, p[2], 0.6, 8.2, S, 14, 0.5);
    fbox(B, 'stone', f, m + u - 0.8, m + u + 0.8, y + 15.6, y + 16.5, 0.6, 2, S);
    B.solid(p[0] - 0.85, p[0] + 0.85, p[2] - 0.8, p[2] + 0.8);
  }
  fbox(B, 'stone', f, m - 9.5, m + 9.5, y + 16.5, y + 17, 0.6, 2.1, S);
  B.solid(-45.3, 72.3, -150.3, -97.2);

  const ox = 34, oz = -82, oy = heightAt(ox, oz);                     // obelisken
  B.box('stone', ox - 2.2, ox + 2.2, oy - 1, oy + 0.5, oz - 2.2, oz + 2.2, 0xa8a095);
  B.box('stone', ox - 1.3, ox + 1.3, oy + 0.5, oy + 3.4, oz - 1.3, oz + 1.3, 0xb8a89a);
  B.cyl('stone', ox, oy + 3.4, oz, 1.15, 15, 0xc0a99a, 4, 0.7, { ry: Math.PI / 4 });
  B.cyl('stone', ox, oy + 18.4, oz, 0.7, 1.2, 0xc0a99a, 4, 0.01, { ry: Math.PI / 4 });
  B.solid(ox - 2.2, ox + 2.2, oz - 2.2, oz + 2.2, oy - 2, oy + 0.5);
  B.solid(ox - 1.3, ox + 1.3, oz - 1.3, oz + 1.3);
}

function spire(B, x, y, z, r, h, color) {
  B.cyl('metal', x, y, z, r * 1.12, h * 0.1, color, 8, r * 0.72);
  B.cyl('metal', x, y + h * 0.1, z, r * 0.72, h * 0.9, color, 8, 0.05);
  B.geom('gold', new THREE.SphereGeometry(0.55, 10, 8), GOLD, { x, y: y + h, z });
  B.cyl('gold', x, y + h, z, 0.12, 3, GOLD, 6);
}

export function tyskaKyrkan(B) {
  const n = rect(21, 52, 60, 76), y = heightAt(26, 68), c = 0xa9583c, L = 0xcdbb9a, F = 0xd9c7a2, top = y + 11;
  walls(B, 'brick', n, -1, top, c);
  band(B, n, top - 0.5, top, 0.4, L);
  for (const s of 'nse') {
    const f = facade(n, s), k = Math.round(f.len / 5);
    windows(B, f, k, [[y + 2.2, 7, 1.9, 'arch']], F);
    buttresses(B, 'brick', f, k, -1, top - 1.5, 0.45, 0.8, c);
  }
  hip(B, 'metal', n, top, 8.5, 7.5, COPPER, 0.4);

  const t = rect(11.5, 21, 63.2, 72.8), yt = y + 34;
  walls(B, 'brick', t, 0, yt, c);
  band(B, t, 0, y + 0.9, 0.2, 0x9c948a);
  for (const h of [12, 22, 33.4]) band(B, t, y + h, y + h + 0.6, 0.35, L);
  for (const s of 'nsew') {
    const f = facade(t, s), q = f.p, e = f.len, m = e / 2;
    windows(B, f, 1, [[y + 14, 5.5, 1.7, 'arch']], F);
    windows(B, f, 2, [[y + 28, 4, 1.3, 'arch']], F);
    clock(B, f, m, y + 25.2, 3.6);
    B.tri('brick', q(1, yt, 0.05), q(e - 1, yt, 0.05), q(m, yt + 6, 0.05), c);
    B.quad('metal', q(1, yt, -4.5), q(1, yt, 0.2), q(m, yt + 6.2, 0.2), q(m, yt + 6.2, -4.5), COPPER);
    B.quad('metal', q(e - 1, yt, 0.2), q(e - 1, yt, -4.5), q(m, yt + 6.2, -4.5), q(m, yt + 6.2, 0.2), COPPER);
  }
  const w = facade(t, 'w'), m = w.len / 2, d = w.p(m, 0, 0.28), gy = heightAt(d[0], d[2]);
  B.put('door', d[0], gy + 1.8, d[2], w.rot, 2.2, 3.6, 0x4a3524);
  fbox(B, 'stone', w, m - 1.7, m - 1.1, gy - 0.5, gy + 4.2, 0, 0.5, L);
  fbox(B, 'stone', w, m + 1.1, m + 1.7, gy - 0.5, gy + 4.2, 0, 0.5, L);
  fbox(B, 'stone', w, m - 2, m + 2, gy + 4.2, gy + 4.8, 0, 0.7, L);
  spire(B, 16.25, yt + 0.5, 68, 5, 36, COPPER);
  B.solid(20, 52.8, 59.2, 76.8);
  B.solid(11.2, 21, 62.9, 73.1);
}

// ---- Vyn över vattnet. Dit kan man inte gå, så husen är enklare. ----
const FAR = [0xd8b078, 0xe3cfa8, 0xc98f62, 0xd9c2a0, 0xb9694a, 0xcfc4ae, 0xe0bd86];
const ROOF = [0x7c4a3a, 0x3d4443, 0x6b8f80, 0x8a5340];
const any = (a) => a[(R() * a.length) | 0];

function far(B, x0, x1, z0, z1, y, h, color, roof = ROOF[0], rh = 5) {
  const r = rect(x0, x1, z0, z1);
  walls(B, 'far', r, y, y + h, color);
  hip(B, 'metal', r, y + h, rh, Math.min(x1 - x0, z1 - z0) / 2.4, roof, 0.4);
}
// Husrad längs x, eller längs z om alongZ är satt.
function farRow(B, a0, a1, b0, b1, y, h0, h1, alongZ = false) {
  for (let a = a0; a < a1;) {
    const e = Math.min(a + 15 + R() * 16, a1), h = h0 + R() * (h1 - h0);
    far(B, ...(alongZ ? [b0, b1, a, e] : [a, e, b0, b1]), y, h, any(FAR), any(ROOF), 4 + R() * 3);
    a = e;
  }
}
const shore = (B, x0, x1, z0, z1, y, color = 0x8f887c) => B.box('stone', x0, x1, -9, y, z0, z1, color);

function steamer(B, x, z, s = 1) {                                    // skärgårdsbåt, fören mot norr
  const L = 17 * s, W = 3.6 * s, hull = new THREE.Shape();
  hull.moveTo(-W, -L * 0.8);
  hull.quadraticCurveTo(-W * 1.05, L * 0.45, 0, L);
  hull.quadraticCurveTo(W * 1.05, L * 0.45, W, -L * 0.8);
  hull.quadraticCurveTo(0, -L * 1.02, -W, -L * 0.8);
  const layer = (d, y, k, c) => B.geom('plain', new THREE.ExtrudeGeometry(hull, { depth: d, bevelEnabled: false, curveSegments: 10 }), c, { x, y, z, rx: -Math.PI / 2, sx: k, sy: k });
  layer(1.4, WATER - 0.5, 0.97, 0x7c2a20); layer(1.7, WATER + 0.6, 1, 0xf2efe6); layer(0.12, WATER + 2.3, 1.02, 0x8a5c34);
  for (const [a, b, y, w] of [[-0.62, 0.45, 0.8, 0.8], [-0.5, 0.3, 3.2, 0.68]]) {
    const r = rect(x - W * w, x + W * w, z - L * b, z - L * a);
    B.box('plain', r.x0, r.x1, y, y + 2.3, r.z0, r.z1, 0xf2efe6);
    B.box('plain', r.x0 - 0.4, r.x1 + 0.4, y + 2.3, y + 2.42, r.z0 - 0.4, r.z1 + 0.4, 0xe0d7c2);
    for (const q of 'ew') { const f = facade(r, q); windows(B, f, Math.round(f.len / 1.7), [[y + 0.9, 0.9, 0.9]], 0x8a5c34); }
  }
  B.box('plain', x - 1.4, x + 1.4, 5.6, 7.8, z - L * 0.25, z - L * 0.08, 0x9a6a3c);
  B.cyl('plain', x, 5.6, z + 1.5, 0.95, 4.6, 0xe3b23c, 16);
  B.cyl('plain', x, 10.2, z + 1.5, 1, 1, 0x1f2224, 16);
  B.cyl('plain', x, 2, z - L * 0.6, 0.12, 9, 0xb98a50, 8, 0.06);
}

function afChapman(B, x, z) {                                         // den vita fullriggaren
  const h = new THREE.Shape(), W = 0xd8c69a;
  h.moveTo(-5, -38); h.quadraticCurveTo(-6, 22, 0, 42); h.quadraticCurveTo(6, 22, 5, -38); h.lineTo(-5, -38);
  B.geom('plain', new THREE.ExtrudeGeometry(h, { depth: 6, bevelEnabled: false }), 0xf3f1ea, { x, y: WATER - 1, z, rx: -Math.PI / 2 });
  B.cyl('plain', x, 0, 0, 0.35, 16, W, 6, 0.15, { y: 6.2, z: z - 46, rx: -1.25 });
  for (const [dz, m] of [[-20, 38], [2, 41], [24, 33]]) {
    B.cyl('plain', x, 4, z + dz, 0.5, m, W, 8, 0.2);
    for (const [k, w] of [[0.35, 11], [0.52, 9.5], [0.68, 8], [0.82, 6]])
      B.cyl('plain', x, 0, z + dz, 0.18, w * 2, W, 6, 0.18, { y: 4 + m * k, rz: Math.PI / 2, ry: 0.5 });
    for (const s of [-1, 1]) B.cyl('plain', x, 0, z + dz, 0.05, m * 0.8, 0x3a3a3a, 3, 0.05, { x: x + s * 2.6, y: 4 + m * 0.38, rz: s * 0.14 });
  }
}

function norrmalm(B) {
  shore(B, -420, 430, -520, -235, 1.2);
  farRow(B, -260, 60, -262, -244, 1.2, 16, 23);
  farRow(B, -330, 400, -310, -285, 1.2, 20, 30);
  farRow(B, -400, 420, -370, -345, 1.2, 24, 36);
  far(B, 72, 150, -268, -244, 1.2, 25, 0xe6d6b8, 0x5f8a7a, 8);         // Grand Hôtel
  far(B, 172, 215, -266, -244, 1.2, 20, 0xd5b98e, 0x3d4443, 6);        // Nationalmuseum
  far(B, -118, -102, -338, -322, 1.2, 34, 0xa9583c);                   // Klara kyrka
  B.cyl('metal', -110, 35, -330, 6, 42, 0x5f8a7a, 8, 0.1);
}

function skeppsholmen(B, city) {
  B.geom('plain', new THREE.SphereGeometry(1, 28, 10), 0x6f8a4a, { x: 330, y: -6, z: -50, sx: 95, sy: 17, sz: 120 });
  for (const [x, z, w] of [[272, -70, 34], [282, -15, 26], [300, 30, 30], [318, -105, 30]]) far(B, x, x + 16, z, z + w, 0, 13, any([0xe0bd7a, 0xd9a860]));
  for (let i = 0; i < 46; i++) {
    const a = R() * 7, d = Math.sqrt(R());
    city.tree(335 + Math.cos(a) * d * 75, -50 + Math.sin(a) * d * 95, 1.5 + R(), 4 + 5 * (1 - d));
  }
  afChapman(B, 222, -35);
}

function sodermalm(B) {                                               // bergskant med hus på toppen
  for (let i = 0; i < 34; i++)
    B.geom('plain', new THREE.IcosahedronGeometry(1, 1), any([0x80776c, 0x8b8175, 0x746c62]), { x: -400 + i * 24 + R() * 10, y: 4, z: 262 + R() * 12, rx: R() * 3, ry: R() * 3, sx: 20 + R() * 8, sy: 17 + R() * 8, sz: 18 + R() * 5 });
  shore(B, -430, 430, 268, 560, 23, 0x80776c);
  shore(B, -430, 430, 226, 270, 1.2);
  farRow(B, -300, 330, 230, 242, 1.2, 9, 14);
  farRow(B, -380, 400, 276, 294, 23, 10, 19);
  farRow(B, -400, 400, 325, 345, 23, 14, 26);
  const K = 0xe3cfa8, G = 0x3d5a50;                                    // Katarina kyrka
  far(B, 70, 100, 298, 320, 23, 22, K, 0x3d4443, 5);
  B.cyl('wall', 85, 46, 309, 9, 9, K, 8);
  B.geom('metal', dome(10), G, { x: 85, y: 55, z: 309 });
  B.cyl('wall', 85, 64, 309, 2.4, 6, K, 8);
  spire(B, 85, 70, 309, 2.8, 10, G);
}

function riddarholmen(B, city) {
  const BR = 0xa9583c, F = 0xd9c7a2, IRON = 0x23282a;
  shore(B, -265, -146, -75, 78, 0.6);
  farRow(B, -72, 72, -262, -246, 0.6, 13, 18, true);
  far(B, -176, -152, -70, -34, 0.6, 16, 0xe0bd86, 0x3d4443);
  far(B, -176, -154, 42, 74, 0.6, 15, 0xd9c2a0, 0x3d4443);             // Wrangelska palatset
  for (const z of [42, 74]) { B.cyl('wall', -154, 0, z, 5, 16, 0xd9c2a0, 16); B.cyl('metal', -154, 16, z, 5.4, 5, 0x3d4443, 16, 0.5); }
  const k = rect(-215, -172, -5, 15), t = rect(-172, -160, -1, 11), x = -166, z = 5;
  walls(B, 'brick', k, 0, 17, BR);
  hip(B, 'metal', k, 17, 9, 8, 0x3d4443);
  for (const s of 'ns') windows(B, facade(k, s), 7, [[4, 9, 2.4, 'arch']], F);
  walls(B, 'brick', t, 0, 37, BR);
  for (const s of 'nsew') windows(B, facade(t, s), 2, [[12, 7, 1.6, 'arch'], [26, 7, 1.6, 'arch']], F);
  band(B, t, 36, 37, 0.5, 0xcdbb9a);
  for (let i = 0; i < 8; i++) {                                        // genombruten spira i gjutjärn
    const a = i * Math.PI / 4, v = new THREE.Vector3(Math.cos(a) * 5.4, -40, Math.sin(a) * 5.4);
    const g = new THREE.CylinderGeometry(0.1, 0.42, v.length(), 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.clone().normalize()));
    B.geom('plain', g, IRON, { x: x + v.x / 2, y: 57, z: z + v.z / 2 });
  }
  for (let i = 0; i < 9; i++) B.geom('plain', new THREE.TorusGeometry(5.3 * (1 - i / 10), 0.2, 4, 8), IRON, { x, y: 37.5 + i * 4, z, rx: Math.PI / 2 });
  B.cyl('metal', x, 37, z, 2.4, 34, 0x2c3234, 8, 0.1);
  for (const [a, b] of [[-5, -5], [5, -5], [5, 5], [-5, 5]]) B.cyl('metal', x + a, 37, z + b, 0.9, 7, IRON, 6, 0.02);
  B.cyl('gold', x, 77, z, 0.2, 4, GOLD, 6);
  for (let i = 0; i < 12; i++) city.tree(-150, -28 + i * 6, 0.9 + R() * 0.3, 0.6);
}

function stadshuset(B, city) {                                        // på Kungsholmen
  const h = rect(-372, -300, -215, -150), BR = 0x9a4b34, x = -302, z = -152;
  shore(B, -520, -285, -330, -120, 1);
  walls(B, 'brick', h, 0, 25, BR);
  hip(B, 'metal', h, 25, 7, 12, COPPER);
  for (const s of 'se') windows(B, facade(h, s), 15, [[2.5, 6, 2.4, 'arch'], [12, 5, 1.6, 'arch'], [19.5, 2.4, 1.4]], 0xcdb08a);
  B.cyl('brick', x, 0, z, 12.5, 80, BR, 4, 10.5, { ry: Math.PI / 4 });
  B.box('stone', x - 9, x + 9, 80, 81.5, z - 9, z + 9, 0xc9b694);
  B.cyl('metal', x, 81.5, z, 6, 4, COPPER, 8);
  for (let i = 0; i < 8; i++) B.cyl('plain', x + Math.cos(i * 0.785) * 4.6, 85.5, z + Math.sin(i * 0.785) * 4.6, 0.6, 9, COPPER, 8);
  B.cyl('metal', x, 94.5, z, 6, 3.5, COPPER, 8, 2.4);
  B.cyl('metal', x, 98, z, 2, 6, COPPER, 8, 0.2);
  for (const d of [-1.7, 0, 1.7]) B.geom('gold', new THREE.TorusGeometry(0.85, 0.32, 6, 12), GOLD, { x: x + d, y: 105 + (d ? 0 : 1.5), z });   // tre kronor
  for (let i = 0; i < 14; i++) city.tree(-390 - i * 8, -140 + R() * 10, 1.4, 1);
}

export function skyline(B, city) {
  norrmalm(B); skeppsholmen(B, city); sodermalm(B); riddarholmen(B, city); stadshuset(B, city);
  steamer(B, 115.2, -58); steamer(B, 115.2, 48, 1.1); steamer(B, 180, 120, 0.9);
}
