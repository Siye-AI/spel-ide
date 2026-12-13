// Tokyo i solnedgång: korsningen i Shibuya, Tokyo Tower och templet Sensō-ji, med Fuji i fjärran.
import { Town, THREE, K, P, rect, facade, fbox } from './common.js';

const RED = 0xb5301f, ROOF = 0x4a5258, PLASTER = 0xefe6d6;
const style = { walls: [0xd9d4cc, 0xc4bfb8, 0xb3b0ae, 0xe3dccf, 0xa9adb0, 0xcfc2b4, 0xb98a74, 0x8b9ba6, 0xd8b98e], tiles: [ROOF], leaves: [0xf3b6c8, 0xf7cad6, 0xe99db6] };
const ADS = [['渋谷', 'SHIBUYA NIGHTS', '#d81e5c', '#ffffff'], ['ラーメン', '24 HOURS', '#f2b619', '#8a1010'], ['ゲーム', 'NEXT LEVEL', '#2418a8', '#5affea'], ['抹茶', 'MATCHA LATTE', '#2c7a3c', '#f4ffe0'],
  ['音楽', 'NEW SINGLE OUT NOW', '#14101c', '#ff6ad0'], ['新発売', 'COLD AND CLEAR', '#1c8ad8', '#ffffff'], ['ロボット', 'THE MOVIE', '#101418', '#ff4a2c'], ['寿司', 'FRESH EVERY MORNING', '#f4efe2', '#b01c1c']];
const SIGNS = [['ラーメン', '#b01c1c', '#ffffff'], ['カラオケ', '#5a1ca8', '#fff24a'], ['居酒屋', '#14181c', '#ff9a3a'], ['寿司', '#f4efe2', '#b01c1c'], ['焼肉', '#14181c', '#ff4a3a'], ['喫茶店', '#4a2c14', '#ffe0b0'], ['ゲーム', '#1c2ca8', '#5affea'], ['薬局', '#f4f4f0', '#1c8a3c'],
  ['ホテル', '#14245c', '#ffffff'], ['本屋', '#1c5c8a', '#ffffff'], ['牛丼', '#f28a14', '#3a0f04'], ['映画館', '#14181c', '#ff6ad0'], ['酒場', '#a8201a', '#ffe08a'], ['電気', '#f2e019', '#b01c1c'], ['うどん', '#f4efe2', '#22345c'], ['歯科', '#f4f4f0', '#1c6ab8']];

// Tempeltak i två fall med uppåtböjda hörn.
function templeRoof(B, r, y, h, over) {
  const o = rect(r.x0 - over, r.x1 + over, r.z0 - over, r.z1 + over), lx = o.x1 - o.x0, lz = o.z1 - o.z0, i = Math.min(lx, lz) / 4, m = rect(o.x0 + i, o.x1 - i, o.z0 + i, o.z1 - i), D = 0x33393d;
  K.hip(B, 'tile', o, y, h * 0.36, i, ROOF, 0); K.hip(B, 'tile', m, y + h * 0.36, h * 0.64, i * 0.96, ROOF, 0); B.box('plain', o.x0, o.x1, y - 0.22, y, o.z0, o.z1, 0xe6ddc8);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s < 0 ? o.x0 : o.x1, z = t < 0 ? o.z0 : o.z1; P.beam(B, [x - s * 1.6, y + 0.4, z - t * 1.6], [x + s * 0.2, y + 0.8, z + t * 0.2], 0.16, D); }
  const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, l = Math.abs(lx - lz) / 2 + 0.5, [a, b] = lx > lz ? [l, 0.35] : [0.35, l]; B.box('plain', cx - a, cx + a, y + h - 0.2, y + h + 0.5, cz - b, cz + b, D);
}
function lantern(B, x, y, z, r, h) {
  B.cyl('plain', x, y + h * 0.08, z, r * 0.8, h * 0.42, 0xd1281c, 18, r); B.cyl('plain', x, y + h * 0.5, z, r, h * 0.42, 0xd1281c, 18, r * 0.8); for (const k of [0, 0.92]) B.cyl('plain', x, y + h * k, z, r * 0.74, h * 0.08, 0x14161a, 18);
  if (r > 0.5) for (let i = 1; i < 8; i++) B.geom('plain', new THREE.TorusGeometry(r * (0.82 + 0.2 * Math.sin(i / 8 * Math.PI)), 0.03, 4, 18), 0x8a1610, { x, y: y + h * (0.08 + i * 0.105), z, rx: Math.PI / 2 });
}
function gate(t, z) {                                   // Kaminarimon
  const { B } = t; for (const x of [52, 56.6, 63.4, 68]) { B.cyl('plain', x, 0, z, 0.5, 6.4, RED, 14); B.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, -1, 6.4); }
  for (const [a, b] of [[51.5, 57], [63, 68.5]]) { B.box('plain', a, b, 0, 5, z - 1.6, z + 1.2, 0x8a2418); for (const d of [-1.65, 1.25]) B.box('plain', a + 1, b - 1, 0.8, 4.2, z + d - 0.05, z + d + 0.05, 0x2a2420); B.solid(a, b, z - 1.6, z + 1.2, -1, 8); }
  B.box('plain', 51, 69, 6, 7.2, z - 1.8, z + 1.8, RED); templeRoof(B, rect(52, 68, z - 2, z + 2), 7.4, 5, 2); lantern(B, 60, 2.75, z, 1.5, 3.3); t.sign(facade(rect(58, 62, z - 1.9, z + 1.9), 's'), 2, 6.2, 0.2, 2.6, 0.8, '雷門', '#14161a', '#e8c860');
}
function stalls(t) {                                    // gatan med stånd fram till tempelhallen
  const { B } = t;
  for (const x of [50.5, 69.5]) for (let i = 0; i < 4; i++) {
    const z = -35 - i * 6.2, o = rect(x - 1.6, x + 1.6, z - 2.4, z + 2.4), f = facade(o, x < 60 ? 'e' : 'w'), p = f.p(2.4, 1.5, 0.04);
    B.box('plain', o.x0, o.x1, 0, 2.6, o.z0, o.z1, 0x9a6a44); B.box('tile', o.x0 - 0.5, o.x1 + 0.5, 2.6, 2.9, o.z0 - 0.2, o.z1 + 0.2, ROOF); B.put('shop', p[0], p[1], p[2], f.rot, 4.2, 1.8); B.solid(o.x0, o.x1, o.z0, o.z1, -1, 2.9);
    for (let k = 0; k < 3; k++) { const q = f.p(0.9 + k * 1.5, 0, 0.5); lantern(B, q[0], 2.05, q[2], 0.17, 0.46); }
  }
}
function temple(B) {
  const h = rect(46, 74, -98, -78); B.box('stone', 44, 76, -0.4, 1.2, -100, -75, 0xb9b2a4); B.solid(44, 76, -100, -75, -1, 1.2); K.walls(B, 'wall', h, 1.2, 9, PLASTER); B.solid(h.x0, h.x1, h.z0, h.z1);
  for (let i = 0; i < 3; i++) { const y = 0.9 - i * 0.3, z = -74.4 + i * 0.6; B.box('stone', 53, 67, 0, y, -75, z, 0xc4bdae); B.solid(53, 67, -75, z, -1, y); }
  for (const s of 'nsew') {
    const f = facade(h, s), n = Math.round(f.len / 4); for (const y of [4.8, 8]) fbox(B, 'plain', f, -0.9, f.len + 0.9, y, y + 0.7, 0.55, 1.25, RED); if (s === 's') for (let i = 1; i < n - 1; i++) fbox(B, 'plain', f, i * 4 + 0.5, i * 4 + 3.5, 1.2, 4.7, 0, 0.12, 0x6a3a24);
    for (let i = 0; i <= n; i++) { const [x, , z] = f.p(i * f.len / n, 0, 0.9); B.cyl('plain', x, 1.2, z, 0.35, 7.8, RED, 10); if (s === 's') B.solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 9); }
  }
  templeRoof(B, h, 9, 11, 4); lantern(B, 60, 3.9, -76.2, 1.1, 2.6);
  const x = 60, z = -68; B.cyl('metal', x, 0.5, z, 0.9, 0.9, 0x4a4438, 16, 1.2); B.cyl('metal', x, 0, z, 0.5, 0.5, 0x4a4438, 10); B.solid(x - 1.1, x + 1.1, z - 1.1, z + 1.1, -1, 1.4); templeRoof(B, rect(x - 1, x + 1, z - 1, z + 1), 3, 1.3, 0.8); for (const a of [-1.4, 1.4]) for (const b of [-1.4, 1.4]) B.cyl('plain', x + a, 0, z + b, 0.1, 3, RED, 6);   // rökelsekaret
}
function pagoda(B, x, z) {
  B.box('stone', x - 6, x + 6, -0.4, 1, z - 6, z + 6, 0xb9b2a4); B.solid(x - 6, x + 6, z - 6, z + 6, -1, 1); B.solid(x - 4.6, x + 4.6, z - 4.6, z + 4.6);
  for (let i = 0; i < 5; i++) {
    const w = 4.6 - i * 0.45, y = 1 + i * 5.4, r = rect(x - w, x + w, z - w, z + w); K.walls(B, 'wall', r, y, y + 3.6, PLASTER); K.hip(B, 'tile', r, y + 3.6, 1.8, 2.6, ROOF, 2.2); B.box('plain', r.x0 - 2.1, r.x1 + 2.1, y + 3.4, y + 3.58, r.z0 - 2.1, r.z1 + 2.1, 0x9a3a28);
    for (const s of 'nsew') { const f = facade(r, s); for (let k = 0; k <= 3; k++) fbox(B, 'plain', f, k * f.len / 3 - 0.16, k * f.len / 3 + 0.16, y, y + 3.6, 0, 0.14, RED); fbox(B, 'plain', f, -0.6, f.len + 0.6, y + 0.8, y + 1, 0.5, 0.65, RED); }
  }
  B.cyl('gold', x, 28, z, 0.18, 8, 0xc9a040, 8, 0.05); for (let i = 0; i < 6; i++) B.geom('gold', new THREE.TorusGeometry(0.55 - i * 0.05, 0.07, 5, 14), 0xc9a040, { x, y: 29.5 + i * 0.8, z, rx: Math.PI / 2 });
}
function torii(B, x, z, w) {
  for (const s of [-1, 1]) { const a = x + s * w / 2; B.cyl('plain', a, 0, z, 0.32, 5.6, RED, 12, 0.26); B.solid(a - 0.35, a + 0.35, z - 0.35, z + 0.35, -1, 5.6); }
  for (const [o, y0, y1, d, c] of [[1.3, 5.6, 6.05, 0.3, RED], [1.5, 6.05, 6.3, 0.4, 0x1d2022], [0.6, 4.3, 4.65, 0.16, RED]]) B.box('plain', x - w / 2 - o, x + w / 2 + o, y0, y1, z - d, z + d, c);
}
let vendings = 0;
function vending(x, z, side) {                          // läskautomat
  const { B } = this, i = vendings++, C = [0xd8262c, 0x1c62b8, 0xf1efe8, 0x2c8a4a], o = 'ew'.includes(side) ? rect(x - 0.4, x + 0.4, z - 0.6, z + 0.6) : rect(x - 0.6, x + 0.6, z - 0.4, z + 0.4), f = facade(o, side);
  B.box('gloss', o.x0, o.x1, 0, 1.95, o.z0, o.z1, C[i % 4]); fbox(B, 'glow', f, 0.1, 1.1, 0.95, 1.8, 0, 0.02, 0xe6f4ff); fbox(B, 'plain', f, 0.2, 0.8, 0.25, 0.5, 0, 0.03, 0x14181c); B.solid(o.x0, o.x1, o.z0, o.z1, -1, 1.95);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) fbox(B, 'plain', f, 0.16 + k * 0.155, 0.26 + k * 0.155, 1.02 + r * 0.4, 1.28 + r * 0.4, 0.02, 0.05, [0xd8262c, 0x2c8a4a, 0xf2b619, 0x1c62b8][(k + r + i) % 4]);
}
function fuji(B, x, z) {
  const cone = (y0, r0, y1, r1, c) => B.cyl('plain', x, y0, z, r0, y1 - y0, c, 40, r1); cone(-2, 330, 70, 170, 0x6a7390); cone(70, 170, 112, 96, 0x757e9c); cone(112, 96, 158, 34, 0xf1edf0);
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, h = [104, 92, 99, 88][i % 4], q = (y) => 170 + (96 - 170) * (y - 70) / 42 + 0.8, p = (b, y, r) => [x + Math.cos(b) * r, y, z + Math.sin(b) * r]; B.tri('mark', p(a + 0.16, 112.2, 96.8), p(a - 0.16, 112.2, 96.8), p(a, h, q(h)), 0xf1edf0); B.tri('mark', p(a - 0.16, 112.2, 96.8), p(a + 0.16, 112.2, 96.8), p(a, h, q(h)), 0xf1edf0); }
}

export default {
  flag: ['#ffffff', '#bc1f35', 'disc'],
  surfaces: (T, matte) => ({ office: matte(T.office()), apart: matte(T.apartment()), poster: new THREE.MeshBasicMaterial({ map: T.posters(ADS) }), neon: new THREE.MeshBasicMaterial({ map: T.neons(SIGNS) }) }),
  async build(B, signs, { step, flag }) {
    const t = new Town(B, signs, style, 1457); let n = 0;
    const glass = [0xd2dde6, 0xc2ccd6, 0xe0d9d2], put = (o, sides, h) => { const g = t.r() < 0.35; P.tower(B, K, o, { h, sides, mat: g ? 'office' : 'apart', color: t.pick(g ? glass : style.walls) }); };
    const block = (x0, x1, z0, z1, h) => {
      const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      for (const [a, b, sx] of x1 - x0 > 17 ? [[x0, xm, 'w'], [xm, x1, 'e']] : [[x0, x1, 'we']]) for (const [c, d, sz] of z1 - z0 > 17 ? [[z0, zm, 'n'], [zm, z1, 's']] : [[z0, z1, 'ns']]) {
        const o = rect(a, b, c, d), H = h[0] + t.r() * (h[1] - h[0]); put(o, sx + sz, H);
        for (const s of sx + sz) { const f = facade(o, s), m = H > 22 ? 3 : 2; for (let k = 0; k < m; k++) if (t.r() < 0.8) P.neon(B, f, 1.2 + (f.len - 2.4) * (k + 0.3 * t.r()) / (m - 0.7), 4.8, 5 + t.r() * 3, n++); }
      }
      B.solid(x0, x1, z0, z1);
    };
    const C = [[18, 42], [48, 72], [78, 102]], hi = [20, 42], lo = [12, 28];
    for (const [a, b] of C) for (const [c, d] of C) { const h = a < 20 || c < 20 ? hi : lo; block(a, b, c, d, h); block(-b, -a, c, d, h); }
    block(-42, -18, -42, -18, [24, 44]); block(-72, -48, -38, -18, [16, 30]); block(-102, -78, -38, -18, lo); for (const [a, b] of [[-38, -18], [-66, -44], [-102, -72]]) block(18, 34, a, b, hi); block(80, 102, -38, -18, lo);
    t.edge = (o, f) => { const h = 14 + t.r() * 20; put(o, f, h); if (t.r() < 0.6) P.neon(B, facade(o, f), 2 + t.r() * 5, 4.8, 6, n++); }; t.perimeter('nsew', 12, { w: [-12, 12] });
    for (const s of 'nsew') t.horizon(s, { h: [14, 46], w: [12, 24], dist: 24, mat: 'apart', flat: true, gap: s === 'w' ? [-16, 16] : null });

    await step('Raising Tokyo Tower …');
    P.latticeTower(B, -62, -76, [[0, 19, 6.5], [12, 14.6, 5.2], [26, 10.6, 4.2], [50, 6, 6], [74, 3.6, 3.6], [96, 2, 2], [124, 0.6, 0.6]], (h) => ((h > 60 && h < 74) || (h > 90 && h < 104) ? 0xf4efe6 : 0xe0482a), { decks: [[50, 7.6, 5, 0xf4efe6], [84, 3.6, 3, 0xf4efe6]] }); B.box('glow', -69.7, -54.3, 51.6, 53.4, -83.7, -68.3, 0xffe2a8);
    gate(t, -27); stalls(t); temple(B); pagoda(B, 92, -62); torii(B, -62, -46, 7); torii(B, 60, -19.5, 7); fuji(B, -640, 10);
    const SE = [18, 42, 18, 42], SW = [-42, -18, 18, 42], NW = [-42, -18, -42, -18], NE = [18, 34, -38, -18];
    for (const [r, s, u, y, w, h, i] of [[SE, 'w', 12, 8, 17, 12, 0], [SE, 'n', 12, 8, 17, 12, 2], [SW, 'e', 12, 8, 17, 13, 4], [SW, 'n', 12, 8, 17, 12, 5], [NW, 'e', 12, 9, 17, 14, 6], [NW, 's', 12, 8, 17, 12, 1], [NE, 's', 8, 7, 13, 10, 7], [NE, 'w', 10, 7, 14, 10, 3]]) P.screen(B, facade(rect(...r), s), u, y, w, h, i, 2.5);

    // Gatorna, med övergångsställen åt alla håll i korsningen
    const grey = 0x8d8f92, white = 0xeeece6; t.pave(-12, 12, -108, 108, 'asphalt', grey); t.pave(-340, -12, -12, 12, 'asphalt', grey); t.pave(12, 108, -12, 12, 'asphalt', grey); t.zebra(-12, 12, -16.5, -12.5); t.zebra(-12, 12, 12.5, 16.5); t.zebra(-16.5, -12.5, -12, 12, 'z'); t.zebra(12.5, 16.5, -12, 12, 'z');
    for (let i = -10; i <= 10; i++) for (const s of [-1, 1]) { const a = i * 0.95, q = [[-1.52, 1.18], [-1.18, 1.52], [1.52, -1.18], [1.18, -1.52]].map(([dx, dz]) => [a + dx, 0.011, s * (a + dz)]); if (s < 0) q.reverse(); B.quad('mark', ...q, white); }
    for (const d of [-1, 1]) for (let x = 20; x < 104; x += 6) { t.pave(d * x - 1.3, d * x + 1.3, -0.08, 0.08, 'mark', white, 0.009); t.pave(-0.08, 0.08, d * x - 1.3, d * x + 1.3, 'mark', white, 0.009); }
    t.pave(-106, -44, -106, -44, 'grass', 0x93b566); t.pave(-66, -58, -106, -44, 'path', 0xcfc6ba, 0.01); t.pave(-106, -44, -80, -72, 'path', 0xcfc6ba, 0.01); t.pave(40, 106, -106, -16, 'slab', 0xd9cfbf);

    // Smådetaljer och skydd
    t.all([[-6, -24, 'z', 0x2c8a5a, true], [6, 26, 'z', 0xf2b210, true], [-5, 46, 'z', 0x1d1f21], [5, -52, 'z', 0xe6e2d6], [-30, -5, 'x', 0x1d1f21], [28, 5, 'x', 0x2c8a5a, true], [58, -6, 'x', 0xe6e2d6], [-64, 6, 'x', 0xb8302a], [-88, -5, 'x', 0xf2b210, true], [6, 82, 'z', 0x39506b], [-6, -84, 'z', 0x8a8d90], [88, 5, 'x', 0x1d1f21]], (...a) => P.car(B, ...a));
    P.bus(B, 5, -32, 'z', 0x3a7a4a, false); P.bus(B, -46, 5.6, 'x', 0xd8d4c8, false); P.bus(B, -5.4, 66, 'z', 0xb3301f, false);
    t.all([[17.5, 22, 'w'], [17.5, 23.4, 'w'], [-17.5, 30, 'e'], [-17.5, 31.4, 'e'], [22, 17.5, 'n'], [-30, 17.5, 'n'], [-31.4, 17.5, 'n'], [-17.5, -24, 'e'], [45, 47.5, 'n'], [47.5, 56, 'w'], [-47.5, 52, 'e'], [42.5, 64, 'e'], [-42.5, 70, 'w'], [60, 47.5, 'n'], [-60, 72.5, 's'], [77.5, 60, 'w'], [34.5, -50, 'e'], [34.5, -51.4, 'e'], [90, -17.5, 's']], vending);
    t.all([[-47, -50], [-76, -50], [-100, -50], [-48, -100], [-76, -100], [-102, -84], [-46, -66], [40, -40], [40, -58], [40, -90], [80, -46], [80, -80], [100, -78], [84, -100], [102, -46], [-102, -66]], (x, z) => t.tree(x, z, 0.95 + t.r() * 0.3));
    t.all([[-14, 8], [14, -8], [-14, -20], [15, 34], [-15, 52], [62, -58], [78, -90], [-72, -60], [-50, -82], [45, 30], [45, 86], [-45, 60], [-75, 46], [75, 60], [-60, 14.5], [60, 14], [0, 44], [0, -62], [94, -14], [-94, 14]], t.crates);
    t.all([[14.5, 8.5, 1.5], [-14.5, -8.5, 1.5], [14.6, 14.6, 1.5], [-14.6, 14.6, 1.5], [52, -62, 1.5], [68, -62, 1.5], [-56, -60, 1.5], [-68, -90, 1.5]], t.planter);
    t.all([[-54, -70], [-70, -70], [54, -66, false], [84, -52], [-90, -90], [72, -70]], t.bench);
    t.all([[0, 22, 'x'], [0, -40, 'x'], [0, 92, 'x'], [40, 0, 'z'], [-72, 0, 'z'], [74, 0, 'z'], [-40, -2, 'z'], [75, 44, 'x'], [-75, 75.5, 'z'], [45, 60, 'x']], (...a) => P.barrier(B, ...a));
    t.all([[17, 17], [-17, 17], [-17, -17], [17, -17], [17, 46], [-17, 46], [17, -60], [-17, -60], [45, 17], [-45, 17], [75, 17], [-75, 17], [44, -22], [76, -22], [-54, -44], [-70, -44]], t.lamppost);
    t.kiosk(-84, -62, 0xa8201a, 'Takoyaki', '#22252a'); t.kiosk(78, -44, 0x2c5a7a, 'Taiyaki', '#8a3a14'); flag(-40, 0, -50, 3, 9); flag(76, 0, -73, 3, 9);
    return t.flatGround('slabs', [0.88, 0.86, 0.86]);
  },
};
