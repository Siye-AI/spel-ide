// New York: Times Square, Empire State Building och hamnen med Frihetsgudinnan och Brooklyn Bridge.
import { Town, THREE, K, P, rect, facade, fbox } from './common.js';

const style = { walls: [0xb5694c, 0xc9b08a, 0xa8998a, 0xd6c8ac, 0x8f5a48, 0xbfb8ac], tiles: [0x55585a], leaves: [0x5f8a3c, 0x6f9a48, 0x527c36] };
const ADS = [['BROADWAY', 'The show everyone is talking about', '#7a1030', '#ffd76a'], ['FIZZ!', 'Ice cold since 1921', '#d01c24', '#ffffff'], ['PIZZA', '99¢ a slice, all night', '#f2b619', '#8a1a10'], ['JAZZ', 'Live every night at nine', '#16245c', '#6fd6ff'],
  ['NEWS', 'Around the clock', '#0d1f3c', '#ffffff'], ['SNEAKS', 'Run the city', '#101214', '#c8ff3a'], ['LIONS', 'The musical', '#e89a14', '#1c0f04'], ['SKYLINE', 'New phone. New view.', '#4a1c8a', '#ffd0f0']];
const SIGNS = [['HOTEL', '#14181c', '#ff4a3a'], ['PIZZA', '#8a1a10', '#ffe08a'], ['DINER', '#0f3a5c', '#ffffff'], ['JAZZ', '#1c0f3a', '#6fd6ff'], ['CINEMA', '#3a0f1c', '#ffc84a'], ['DELI', '#0f4a2c', '#ffffff'], ['BAGELS', '#5a3414', '#ffe6b0'], ['PARKING', '#f2c419', '#14181c'],
  ['MUSIC', '#101214', '#ff6ad0'], ['THEATRE', '#5c1020', '#ffe08a'], ['TATTOO', '#14181c', '#ff5a4a'], ['COFFEE', '#2c1a10', '#ffd9a0'], ['BURGERS', '#a8201a', '#ffffff'], ['BOOKS', '#14345c', '#ffffff'], ['LIQUOR', '#14181c', '#5aff8a'], ['BAR', '#14181c', '#ff9a3a']];

function empireState(B, r) {
  const C = 0xd9cfbd, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, hx = (r.x1 - r.x0) / 2, hz = (r.z1 - r.z0) / 2; let y = 16;
  P.tower(B, K, r, { h: 16, mat: 'apart', color: C });
  for (const [k, h] of [[0.82, 34], [0.66, 104], [0.5, 120], [0.36, 128]]) {
    const o = rect(x - hx * k, x + hx * k, z - hz * k, z + hz * k); K.walls(B, 'apart', o, y, h, C); K.band(B, o, h, h + 0.8, 0.2, C, 'plain');
    for (const s of 'nsew') { const f = facade(o, s); for (let u = 0.4; u < f.len; u += 2.6) fbox(B, 'plain', f, u - 0.25, u + 0.25, y, h + 0.8, 0, 0.3, 0xe6ddcc); } y = h;
  }
  B.cyl('metal', x, 128, z, 4, 15, 0xb9c0c4, 8, 3); B.cyl('metal', x, 143, z, 2.6, 5, 0xb9c0c4, 12, 1); B.cyl('metal', x, 148, z, 0.6, 24, 0x9aa1a6, 6, 0.08); B.solid(r.x0, r.x1, r.z0, r.z1);
}
function chrysler(B, r) {
  const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, { r: o, y } = P.tower(B, K, r, { h: 104, mat: 'apart', color: 0xe3e0da, steps: 2 }), w = (o.x1 - o.x0) / 2;
  for (let i = 0; i < 6; i++) {
    const k = w * (1 - i * 0.15), Y = y + i * 3.6; B.box('metal', x - k * 0.98, x + k * 0.98, Y - 0.1, Y + 1.6, z - k * 0.98, z + k * 0.98, 0xb3babf);
    for (const s of 'nsew') { const p = facade(rect(x - k, x + k, z - k, z + k), s).p(k, Y, 0); B.geom('metal', new THREE.CircleGeometry(k, 20, 0, Math.PI), i % 2 ? 0xc9ced2 : 0xb3babf, { x: p[0], y: Y, z: p[2], ry: facade(o, s).rot, sy: 1.25 }); }
  }
  B.cyl('metal', x, y + 20, z, w * 0.3, 26, 0xc9ced2, 8, 0.04); B.solid(r.x0, r.x1, r.z0, r.z1);
}
function liberty(B, x, z) {                             // tittar mot staden, alltså mot norr
  const G = 0x7fb39c, y = 27; B.cyl('plain', x, -5, z, 34, 6, 0x8a8f78, 24, 31); B.cyl('stone', x, 1, z, 19, 5, 0xc0b49c, 8); B.cyl('stone', x, 6, z, 11, 19, 0xcfc4ac, 4, 7, { ry: Math.PI / 4 }); B.box('stone', x - 6, x + 6, 24.5, y, z - 6, z + 6, 0xcfc4ac);
  B.cyl('plain', x, y, z, 4.8, 18, G, 14, 3.3); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; P.beam(B, [x + Math.cos(a) * 4.9, y, z + Math.sin(a) * 4.9], [x + Math.cos(a) * 3.2, y + 18, z + Math.sin(a) * 3.2], 0.4, 0x74a892); }
  B.cyl('plain', x, y + 18, z, 3.3, 9, G, 14, 2.6); B.cyl('plain', x, y + 27, z, 1.1, 2, G, 10); B.geom('plain', new THREE.SphereGeometry(2, 14, 12), G, { x, y: y + 30.6, z }); B.cyl('plain', x, y + 31.6, z, 2.15, 0.9, G, 14);
  for (let i = -3; i <= 3; i++) { const a = i * 0.42; P.beam(B, [x + Math.sin(a) * 1.8, y + 32, z - 0.6], [x + Math.sin(a) * 4.6, y + 32 + Math.cos(a) * 3.6, z - 0.9], 0.2, G); }
  P.beam(B, [x - 2.4, y + 26, z], [x - 4.6, y + 41, z - 0.6], 0.95, G, 'plain', 8); B.cyl('plain', x - 4.6, y + 41, z - 0.6, 0.6, 2, G, 8, 1.5); B.geom('gold', new THREE.ConeGeometry(1.2, 3.4, 10), 0xffc94a, { x: x - 4.6, y: y + 44.6, z: z - 0.6 });
  P.beam(B, [x + 2.8, y + 25, z], [x + 4, y + 18, z - 2.4], 0.95, G, 'plain', 8); B.box('plain', x + 3, x + 5.4, y + 15.5, y + 21.5, z - 3.6, z - 2.8, G);
}
function brooklynBridge(B, x) {
  const C = 0xb59a7a; B.box('plain', x - 8, x + 8, 13, 14.4, 126, 440, 0x6b5a4a); for (const s of [-8, 8]) B.box('plain', x + s - 0.3, x + s + 0.3, 14.4, 16, 126, 440, 0x7a6754);
  for (const z of [196, 320]) { P.archPanel(B, 'stone', { x, y: 13, z: z + 4, w: 24, h: 40, d: 8, color: C, holes: [[-5.2, 6.4, 26, 1], [5.2, 6.4, 26, 1]] }); B.box('stone', x - 13, x + 13, -4, 13, z - 5, z + 5, C); B.box('stone', x - 13, x + 13, 53, 55.5, z - 5, z + 5, C); }
  B.box('stone', x - 10, x + 10, -4, 13, 126, 134, C);
  for (const s of [-7, 0, 7]) for (const [a, b, dip] of [[128, 196, 0], [196, 320, 1], [320, 440, 2]]) { let p = null; for (let i = 0; i <= 14; i++) { const u = i / 14, v = dip === 1 ? (2 * u - 1) ** 2 : dip ? (1 - u) ** 2 : u ** 2, q = [x + s, 16 + 37 * v, a + (b - a) * u]; if (p) P.beam(B, p, q, 0.28, 0x8d8478); if (s) P.beam(B, q, [q[0], 14.4, q[2]], 0.07, 0xa39a8c, 'plain', 3); p = q; } }
}
function hydrant(x, z) { const { B } = this; B.cyl('plain', x, 0, z, 0.15, 0.62, 0xb3261c, 10); B.geom('plain', P.dome(0.17), 0xb3261c, { x, y: 0.62, z }); B.box('plain', x - 0.26, x + 0.26, 0.38, 0.5, z - 0.07, z + 0.07, 0xb3261c); B.solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2, -1, 0.75); }
function signal(x, z, dx, dz) {
  const { B } = this, e = [x + dx * 5, 5.8, z + dz * 5]; B.cyl('plain', x, 0, z, 0.1, 6, 0x3a4a3c, 8); P.beam(B, [x, 5.8, z], e, 0.07, 0x3a4a3c); B.box('plain', e[0] - 0.18, e[0] + 0.18, 4.7, 5.8, e[2] - 0.18, e[2] + 0.18, 0xe3b01c);
  for (const [y, c] of [[5.5, 0xff3b2c], [5.2, 0x4a3a10], [4.9, 0x10401c]]) B.box('glow', e[0] - 0.11, e[0] + 0.11, y - 0.11, y + 0.11, e[2] - 0.21, e[2] + 0.21, c); B.solid(x - 0.1, x + 0.1, z - 0.1, z + 0.1, -1, 6);
}

export default {
  flag: [['#b3202c', '#ffffff', '#b3202c', '#ffffff', '#b3202c', '#ffffff', '#b3202c', '#ffffff', '#b3202c', '#ffffff', '#b3202c', '#ffffff', '#b3202c'], 'h', 'stars'],
  surfaces: (T, matte) => ({ office: matte(T.office()), apart: matte(T.apartment()), poster: new THREE.MeshBasicMaterial({ map: T.posters(ADS) }), neon: new THREE.MeshBasicMaterial({ map: T.neons(SIGNS) }) }),
  async build(B, signs, { step, flag }) {
    const t = new Town(B, signs, style, 1624), cols = [[-104, -72], [-58, -27], [-5, 25], [41, 70], [84, 105]], rows = [[-109, -78], [-68, -34], [-24, 12], [24, 58], [68, 88]];
    const glass = [0xbfd3e0, 0xd2dcd9, 0xa9bfcc, 0xc9c4b8], put = (o, sides, h) => { const g = t.r() < 0.42; P.tower(B, K, o, { h, sides, mat: g ? 'office' : 'apart', color: t.pick(g ? glass : style.walls), steps: h > 60 && t.r() < 0.7 ? 1 + (t.r() * 2 | 0) : 0, tank: !g && h < 62 }); };
    cols.forEach(([x0, x1], i) => rows.forEach(([z0, z1], j) => {
      if (i === 3 && j === 1) return empireState(B, rect(x0, x1, z0, z1));
      if (i === 4 && j === 2) return chrysler(B, rect(x0, x1, z0, z1));
      const a = i === 2 && j === 2 ? 10 : x0, xm = (a + x1) / 2, zm = (z0 + z1) / 2;
      for (const [p, q, sx] of x1 - a > 24 ? [[a, xm, 'w'], [xm, x1, 'e']] : [[a, x1, 'we']]) for (const [u, v, sz] of z1 - z0 > 24 ? [[z0, zm, 'n'], [zm, z1, 's']] : [[z0, z1, 'ns']]) put(rect(p, q, u, v), sx + sz, j === 4 ? 22 + t.r() * 26 : 30 + t.r() * 62);
      B.solid(a, x1, z0, z1);
    }));
    t.edge = (o, front) => put(o, front, 26 + t.r() * 50); t.perimeter('nwe', 14);
    for (const s of 'nwe') t.horizon(s, { dist: 30, rows: 3, h: [34, 88], w: [15, 26], mat: 'apart', step: 28, flat: true, to: s === 'n' ? 260 : 96 });
    K.walls(B, 'office', rect(-176, -156, 40, 60), 0, 150, 0xc2d8e6); B.cyl('office', -166, 150, 50, 13, 14, 0xc2d8e6, 4, 9); B.cyl('metal', -166, 164, 50, 0.8, 30, 0xb9c0c4, 6, 0.1);   // One World Trade Center

    await step('Switching on Times Square …');
    const W = (j) => facade(rect(-58, -27, ...rows[j]), 'e'), L = (j) => facade(rect(j === 2 ? 10 : -5, 25, ...rows[j]), 'w'), S = facade(rect(-5, 25, -68, -34), 's'), side = (i, j, s) => facade(rect(...cols[i], ...rows[j]), s);
    for (const a of [[W(2), 8, 7, 11, 11, 0], [W(2), 22, 6, 13, 9, 1], [W(2), 22, 16.5, 13, 10, 5], [W(2), 32, 7, 5.5, 14, 7], [W(1), 8, 7, 12, 12, 3], [W(1), 25, 7, 13, 9, 6], [W(1), 25, 17.5, 13, 9, 4], [W(3), 8, 7, 12, 12, 2], [W(3), 24, 7, 12, 10, 7], [L(2), 7, 7, 11, 9, 4], [L(2), 7, 17, 11, 9, 2], [L(2), 24, 7, 14, 13, 6],
      [L(1), 9, 7, 13, 10, 5], [L(1), 26, 7, 12, 12, 1], [L(3), 9, 7, 12, 10, 0], [L(3), 26, 7, 12, 12, 3], [S, 7, 6, 11, 9, 7], [S, 7, 16, 11, 12, 1], [S, 21.5, 7, 13, 10, 3]]) P.screen(B, ...a);
    for (const a of [[W(2), 1.2, 0], [W(2), 14.6, 4], [W(1), 16.5, 9], [W(3), 16, 3], [L(2), 14.8, 12], [L(1), 17.5, 8], [L(3), 17.5, 11], [side(3, 2, 'w'), 12, 1], [side(3, 3, 'w'), 20, 5], [side(1, 2, 'w'), 10, 15], [side(0, 3, 'e'), 14, 2], [side(3, 3, 'e'), 9, 13], [side(1, 3, 's'), 8, 14], [side(2, 3, 'e'), 16, 10], [side(0, 1, 'e'), 10, 7], [side(2, 2, 'e'), 8, 6]]) P.neon(B, a[0], a[1], 5, 6, a[2]);
    for (let i = 0; i < 8; i++) { const y = (i + 1) * 0.3, z = -14 - i; B.box('plain', -3, 7, y - 0.3, y, -24, z, 0xd8262c); B.box('glow', -3, 7, y - 0.3, y - 0.05, z - 0.02, z + 0.01, 0x9c1218); B.solid(-3, 7, -24, z, -1, y); }   // den röda trappan går att gå uppför

    // Gator: avenyer i nord-syd, gator i öst-väst
    const plain = { dash: false }; for (const z of [-73, -29, 18, 63]) t.road(-112, 112, z - 3, z + 3, plain);
    for (const [a, b] of [[-72, -58], [-27, -5], [25, 41], [70, 84]]) {
      const m = (a + b) / 2; t.pave(a + 2.6, b - 2.6, -116, 90, 'asphalt', 0x8d8f92, 0.007); for (const d of [-0.2, 0.2]) t.pave(m + d - 0.07, m + d + 0.07, -116, 88, 'mark', 0xe3b01c, 0.01);
      for (const [, z] of rows) { t.zebra(a + 3, b - 3, z - 2.6, z - 0.2); if (z < 80) t.zebra(a + 3, b - 3, z + 10.2, z + 12.6); }
    }
    t.pave(-5, 10, -24, 12, 'slab', 0xa9b4bd); t.pave(-112, 112, 90, 111, 'slab', 0xcfc9bc); for (const [a, b] of [[-106, -72], [-30, 20], [44, 70]]) t.pave(a, b, 95, 106, 'grass', 0x8db560, 0.009);

    const TAXI = 0xf2b210;
    t.all([[-19, 6, 'z', TAXI, true], [-12.5, -12, 'z', TAXI, true], [-20, -30, 'z', TAXI, true], [-12, -56, 'z', 0x1d1f21], [-19.5, 40, 'z', TAXI, true], [-11, 56, 'z', 0x8a8d90], [30, -8, 'z', TAXI, true], [36, 34, 'z', TAXI, true], [30, 72, 'z', 0x24405c], [36, -62, 'z', TAXI, true], [-67.5, -18, 'z', TAXI, true], [-62.5, 44, 'z', 0x7a1d1d], [-66, -60, 'z', TAXI, true], [75, 2, 'z', TAXI, true], [79, -50, 'z', 0x1d1f21], [75, 46, 'z', TAXI, true], [14, 19.6, 'x', TAXI, true], [-42, 16.5, 'x', 0x8a8d90], [54, 64.5, 'x', TAXI, true], [-88, -30.5, 'x', TAXI, true]], (...a) => P.car(B, ...a));
    P.bus(B, 35.6, -88, 'z', 0x2c6a9a, false); P.bus(B, -63, 76, 'z', 0x2c6a9a, false); P.bus(B, -12, 43, 'z', 0xb3161b, true);
    t.all([[-25.6, -4], [-6, 30], [26.4, 20], [39.6, -20], [-71, 30], [71.4, 10], [26.4, -80]], hydrant);
    t.all([[-26, 13, 1, 0], [-6, -33, -1, 0], [26, 13, 1, 0], [40, 23, -1, 0], [-71, 23, 1, 0], [-59, -33, -1, 0], [71, -25, 1, 0]], signal);
    t.all([[3, 9, 'Hot Dogs', '#a8201a'], [-24, -16, 'Pretzels', '#7a4a14'], [28, -42, 'Hot Dogs', '#a8201a'], [10, 92.6, 'Ice Cream', '#2c6a9a']], (x, z, n, c) => t.kiosk(x, z, 0xb9bec2, n, c));
    t.all([[0, -4], [7.5, 0], [-70, 92], [70, 93], [-24.8, 24], [39.4, 50], [26.6, 6]], (x, z) => t.planter(x, z, 1.6));
    t.all([[-100, 100], [-84, 98], [-26, 102], [-10, 98], [12, 102], [48, 98], [64, 102], [26.6, -50], [39.4, -100], [-70.6, 52], [-59.4, -100], [71.4, 80]], (x, z) => t.tree(x, z, 0.85 + t.r() * 0.25));
    t.all([[-90, 94], [-18, 94], [4, 108], [56, 94], [56, 108], [-50, 100, false]], t.bench);
    t.all([[-7, 4], [-24.5, 50], [-6.5, -62], [-8, 20.5], [38.6, -6], [27.4, 62], [-60, 18], [-70, -44], [72.6, -20], [72.6, 64], [-40, 107], [30, 104], [-108, -20], [108.5, 40], [0, -74]], t.crates);
    t.all([[-16, -2, 'x'], [-16, -42, 'x'], [-14, 60, 'x'], [33, 14, 'x'], [33, -70, 'x'], [-65, 8, 'x'], [77, 34, 'x'], [-40, -30, 'z'], [55, 18, 'z'], [0, 63, 'z'], [-90, 63, 'z']], (...a) => P.barrier(B, ...a));
    t.all([[-25.8, -22], [-25.8, 34], [-6.2, 48], [-6.2, -48], [26.2, -14], [39.8, 8], [-30, 92], [30, 92], [90, 92], [-90, 108]], t.lamppost);
    t.all([[[10, 25, -24, 12], 's', 2, 'W 42 ST'], [[-58, -27, -24, 12], 'e', 35, 'BROADWAY'], [[-5, 25, -68, -34], 's', 28.6, '5 AV'], [[41, 70, -68, -34], 's', 2, 'W 34 ST'], [[-58, -27, 24, 58], 'n', 2, '7 AV']], (r, s, u, n) => t.street(r, s, u, n, '#16603a'));
    flag(-8, 0, -2, 3, 9); flag(0, 0, 101, 4, 11); flag(43, 16, -33, 3, 6);

    await step('Lighting the torch …');
    t.quay('s'); liberty(B, -62, 268); brooklynBridge(B, 96); t.horizon('s', { dist: 340, rows: 2, h: [12, 46], w: [16, 34], from: -420, to: 420, flat: true });
    { const x = 10, z = 160; B.box('plain', x - 20, x + 20, -2, 2.4, z - 5, z + 5, 0xe8822a); B.box('plain', x - 17, x + 17, 2.4, 6, z - 4, z + 4, 0xe8822a); B.box('gloss', x - 17.1, x + 17.1, 3.4, 4.8, z - 4.1, z + 4.1, 0x2b3a44); B.box('plain', x - 4, x + 4, 6, 8, z - 2.5, z + 2.5, 0xf1ede2); }   // färjan
    return t.flatGround('slabs', [0.82, 0.82, 0.83]);
  },
};
