// London: Parliament Square med Big Ben, Westminster Abbey, Trafalgar Square, St Paul's och Themsen.
import { Town, THREE, K, P, rect, facade, fbox } from './common.js';

const GOTH = 0xd2b27c, PALE = 0xdcc08c, SLATE = 0x525a62, PORT = 0xdfdbd0, GOLD = 0xe0b040, RED = 0xb3161b;
const style = {
  walls: [0xa8644a, 0x96543f, 0xc2a878, 0xb08f68, 0x8f4c3a, 0xb97a58], tiles: [SLATE, 0x5d656c, 0x4a5158], metals: [SLATE], mat: 'brick', base: 0xe6e1d4, mansard: 0.3, anchors: 0, floors: 3, trim: 0xece7da, frame: 0xf2efe6, chimney: 0x9a5a44, leaves: [0x55783a, 0x648642, 0x4b6c34],
  doors: [0x15181c, 0x7a1c20, 0x1f3a5c, 0x1f4a36, 0x2a2c2d], shops: [['The Red Lion', '#7a1a1e'], ['Fish & Chips', '#1f4668'], ['Tea Rooms', '#4a5d3c'], ['Bookshop', '#22344f'], ['Tailor', '#22252a'], ['The Crown', '#1f4a36'], ['Bakery', '#7a4a24'], ['Records', '#5c1a4a'], ['Chemist', '#2a5a52'], ['Florist', '#5a3a5c']],
  window(B, f, u, y, w, h) { fbox(B, 'plain', f, u - w / 2 - 0.12, u + w / 2 + 0.12, y - 0.14, y - 0.02, 0, 0.16, 0xece7da); fbox(B, 'plain', f, u - w / 2 - 0.14, u + w / 2 + 0.14, y + h + 0.04, y + h + 0.26, 0, 0.07, 0xece7da); },
};
const pinnacle = (B, x, y, z, w, h) => { B.box('stone', x - w / 2, x + w / 2, y, y + h * 0.45, z - w / 2, z + w / 2, GOTH); B.cyl('stone', x, y + h * 0.45, z, w * 0.75, h * 0.55, GOTH, 4, 0.02, { ry: Math.PI / 4 }); };

function gothicWing(B, r, h, sides = 'nsew') {         // en flygel av Westminsterpalatset
  K.walls(B, 'stone', r, -1, h, GOTH); K.hip(B, 'metal', r, h, 5, 5, SLATE, -0.4);
  for (const s of sides) {
    const f = facade(r, s), n = Math.max(2, Math.round(f.len / 4.2)), st = f.len / n;
    K.windows(B, f, n, [[1.4, 3.4, 1.7, 'arch'], [6.2, 4.4, 1.9, 'arch'], [h - 6.2, 4, 1.9, 'arch']], GOTH);
    for (const y of [5.3, h - 7.2, h - 1]) fbox(B, 'stone', f, 0, f.len, y, y + 0.5, 0, 0.3, PALE);
    for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.4, Math.max(0.4, i * st)), p = f.p(u, 0, 0.25); fbox(B, 'stone', f, u - 0.35, u + 0.35, 0, h + 1, 0, 0.6, GOTH); pinnacle(B, p[0], h + 1, p[2], 0.7, 3.4); }
  }
  B.solid(r.x0, r.x1, r.z0, r.z1);
}
function bigBen(B, x, z) {
  const w = 5.2, r = rect(x - w, x + w, z - w, z + w), H = 46, c = rect(x - 6, x + 6, z - 6, z + 6), b = rect(x - 5, x + 5, z - 5, z + 5);
  K.walls(B, 'stone', r, -1, H, GOTH); B.box('stone', c.x0, c.x1, H, H + 12.4, c.z0, c.z1, GOTH); K.band(B, c, H, H + 0.8, 0.5, PALE); K.band(B, c, H + 11.6, H + 12.6, 0.5, GOLD, 'plain'); K.walls(B, 'stone', b, H + 12, H + 17, GOTH);
  for (const s of 'nsew') {
    const f = facade(r, s), g = facade(c, s), p = g.p(6, H + 6.2, 0.25);
    for (let i = 0; i < 6; i++) fbox(B, 'stone', f, 0.07 + i * 1.94, 0.63 + i * 1.94, 0, H, 0, 0.35, PALE);
    for (let k = 1; k < 9; k++) for (let i = 0; i < 5; i++) { const q = f.p(1.32 + i * 1.94, 3 + k * 4.7, 0.05); B.put('archpane', q[0], q[1], q[2], f.rot, 0.7, 2.6, 0x9a9a9a); }
    for (let y = 5; y < H; y += 9.4) fbox(B, 'stone', f, 0, f.len, y, y + 0.5, 0, 0.45, PALE);
    fbox(B, 'plain', g, 1, 11, H + 1.2, H + 11.2, 0, 0.1, 0x2c3640);
    B.geom('plain', new THREE.CircleGeometry(4.5, 40), 0xf3eedd, { x: p[0], y: p[1], z: p[2], ry: g.rot }); B.geom('gold', new THREE.TorusGeometry(4.55, 0.22, 6, 40), GOLD, { x: p[0], y: p[1], z: p[2], ry: g.rot });
    const bar = (a, m, l, t, o) => { const q = g.p(6 + Math.sin(a) * m, H + 6.2 + Math.cos(a) * m, o), k = new THREE.BoxGeometry(t, l, 0.05); k.rotateZ(-a); B.geom('plain', k, 0x14181c, { x: q[0], y: q[1], z: q[2], ry: g.rot }); };
    for (let i = 0; i < 12; i++) bar(i * Math.PI / 6, 3.8, 0.9, 0.22, 0.3); bar(5.15, 1.3, 2.6, 0.4, 0.34); bar(1.05, 2, 4, 0.26, 0.38);
    K.windows(B, facade(b, s), 5, [[H + 13, 3.4, 1.2, 'arch']], GOTH);
  }
  K.hip(B, 'metal', b, H + 17, 6, 2.6, SLATE, 0.6); B.box('plain', x - 2.4, x + 2.4, H + 23, H + 26, z - 2.4, z + 2.4, GOLD); B.cyl('metal', x, H + 26, z, 3.6, 10, SLATE, 4, 0.1, { ry: Math.PI / 4 }); B.cyl('gold', x, H + 35.5, z, 0.12, 3, GOLD, 6);
  for (const a of [-6, 6]) for (const d of [-6, 6]) pinnacle(B, x + a, H + 12.4, z + d, 0.9, 5);
  B.solid(x - w - 0.4, x + w + 0.4, z - w - 0.4, z + w + 0.4);
}
function victoriaTower(B, r) {
  K.walls(B, 'stone', r, -1, 50, GOTH); K.band(B, r, 49.6, 50, 0, 0x8a8478);
  for (const s of 'nsew') { const f = facade(r, s); K.windows(B, f, 3, [[14, 9, 2.4, 'arch'], [28, 9, 2.4, 'arch'], [41, 6, 2.4, 'arch']], GOTH); for (const y of [12, 26, 39, 48.5]) fbox(B, 'stone', f, 0, 16, y, y + 0.7, 0, 0.5, PALE); }
  for (const x of [r.x0, r.x1]) for (const z of [r.z0, r.z1]) { B.cyl('stone', x, 0, z, 1.6, 54, GOTH, 8); B.cyl('stone', x, 54, z, 1.8, 6, GOTH, 8, 0.05); }
  B.solid(r.x0 - 1.4, r.x1 + 1.4, r.z0 - 1.4, r.z1 + 1.4);
}
function stPauls(B) {
  const r = rect(-56, -28, -104, -62), f = facade(r, 's'), d = f.p(14, 2.8, 0.06); K.walls(B, 'stone', r, -1, 15, PORT); K.band(B, r, 14.2, 15.2, 0.5, PORT); K.hip(B, 'metal', r, 15, 3, 8, 0x6f7a82, 0);
  for (const s of 'new') K.windows(B, facade(r, s), s === 'n' ? 5 : 7, [[1.6, 4.6, 1.9, 'arch'], [8.6, 3.6, 1.7, 'arch']], PORT);
  P.portico(B, f, 5, 23, 0, 11, 5, 6, PORT, 0x6f7a82); B.put('door', d[0], 2.8, d[2], f.rot, 3.4, 5.6, 0x4a3426); B.solid(r.x0, r.x1, r.z0, r.z1);
  for (const u of [2.6, 25.4]) { const [x, , z] = f.p(u, 0, -2.6); B.box('stone', x - 2.6, x + 2.6, 15, 22, z - 2.6, z + 2.6, PORT); B.cyl('stone', x, 22, z, 2.2, 5, PORT, 10, 1.7); B.geom('metal', P.dome(1.9, 1.5), 0x6f7a82, { x, y: 27, z }); }
  P.cathedralDome(B, -42, 17, -84, 11, PORT, 0x7d8a93, { drum: 11, n: 24 });
}
function nelson(B, x, z) {
  B.box('stone', x - 3, x + 3, -0.2, 1, z - 3, z + 3, 0xc9c2b2); B.box('stone', x - 2, x + 2, 1, 5, z - 2, z + 2, 0xd6cfbe); P.column(B, x, 5, z, 1.15, 27, 0xcfc8b8); P.statue(B, x, 32, z, 5, 0x9c9688); B.solid(x - 3, x + 3, z - 3, z + 3, -1, 1); B.solid(x - 2, x + 2, z - 2, z + 2, -1, 32);
  const lion = new THREE.SphereGeometry(0.7, 10, 8), C = 0x3a3f3c; lion.scale(0.75, 0.75, 2);
  for (const a of [-5.4, 5.4]) for (const d of [-5.4, 5.4]) { const X = x + a, Z = z + d; B.box('stone', X - 1, X + 1, 0, 1.2, Z - 1.6, Z + 1.6, 0xc9c2b2); const s = Math.sign(d); B.geom('metal', lion.clone(), C, { x: X, y: 1.6, z: Z - s * 0.15 }); B.geom('metal', new THREE.SphereGeometry(0.56, 10, 8), C, { x: X, y: 2.1, z: Z + s * 0.75, sz: 0.8 }); B.box('metal', X - 0.24, X + 0.24, 1.9, 2.3, Z + s * 1.1, Z + s * 1.5, C); for (const k of [-0.42, 0.42]) { B.box('metal', X + k - 0.15, X + k + 0.15, 1.2, 1.5, Z + s * 0.4, Z + s * 1.6, C); B.geom('metal', new THREE.SphereGeometry(0.15, 6, 5), C, { x: X + k, y: 2.55, z: Z + s * 0.7 }); } B.solid(X - 1, X + 1, Z - 1.6, Z + 1.6, -1, 2.4); }
}
function phoneBox(x, z) {
  const { B } = this, o = rect(x - 0.48, x + 0.48, z - 0.48, z + 0.48); B.box('plain', o.x0, o.x1, 0, 2.35, o.z0, o.z1, RED); B.geom('plain', P.dome(0.6, 0.35), RED, { x, y: 2.35, z }); B.solid(o.x0, o.x1, o.z0, o.z1, -1, 2.6);
  for (const s of 'nsew') { const f = facade(o, s); fbox(B, 'gloss', f, 0.14, 0.82, 0.35, 1.95, 0, 0.015, 0x9fb4bd); B.quad('lattice', f.p(0.14, 0.35, 0.03), f.p(0.82, 0.35, 0.03), f.p(0.82, 1.95, 0.03), f.p(0.14, 1.95, 0.03), RED, { uv: [0, 0, 2, 4] }); this.sign(f, 0.48, 2.03, 0.04, 0.8, 0.2, 'TELEPHONE', '#f1ede2', '#1a1a1a'); }
}
function pillarBox(x, z) { const { B } = this; B.cyl('plain', x, 0, z, 0.3, 1.45, RED, 14); B.cyl('plain', x, 1.45, z, 0.36, 0.14, RED, 14, 0.2); B.box('plain', x - 0.16, x + 0.16, 1.16, 1.2, z - 0.31, z + 0.31, 0x14181c); B.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, -1, 1.55); }

function towerBridge(B, z) {
  for (const x of [142, 186]) {
    const r = rect(x - 7, x + 7, z - 8, z + 8); B.box('stone', x - 9, x + 9, -4, 4, z - 12, z + 12, 0xb0a892); K.walls(B, 'stone', r, 4, 42, 0xd6c8a6); K.hip(B, 'metal', r, 42, 11, 5.8, 0x5f6f7c);
    for (const s of 'nsew') K.windows(B, facade(r, s), 3, [[16, 5, 1.8, 'arch'], [25, 5, 1.8, 'arch'], [34, 5, 1.8, 'arch']], 0xe6dcc2);
    for (const a of [-7, 7]) for (const d of [-8, 8]) { B.cyl('stone', x + a, 4, z + d, 1.5, 42, 0xd6c8a6, 8); B.cyl('metal', x + a, 46, z + d, 1.6, 7, 0x5f6f7c, 8, 0.05); }
  }
  for (const d of [-4, 4]) B.box('plain', 149, 179, 33, 36, z + d - 1.2, z + d + 1.2, 0x7fb0c8); B.box('plain', 100, 230, 7, 8.2, z - 6, z + 6, 0x6f8fa4);
  for (const s of [-1, 1]) for (const d of [-6, 6]) { let p = null; for (let i = 0; i <= 10; i++) { const u = i / 10, q = [s > 0 ? 193 + u * 40 : 135 - u * 40, 9 + 27 * (1 - u) ** 2, z + d]; if (p) P.beam(B, p, q, 0.4, 0x7fb0c8); P.beam(B, q, [q[0], 8, q[2]], 0.14, 0xe9eef0); p = q; } }
}
function londonEye(B, x, z) {
  const R = 36, y = 41; for (const d of [-1, 1]) B.geom('plain', new THREE.TorusGeometry(R, 0.45, 5, 64), 0xf1f3f4, { x: x + d, y, z, ry: Math.PI / 2 }); B.cyl('plain', x, 0, z, 1.3, 9, 0xf1f3f4, 12, 1.3, { rz: Math.PI / 2, y });
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, g = new THREE.SphereGeometry(1.5, 10, 8); g.scale(1.5, 0.85, 0.85); P.beam(B, [x + (i % 2 ? 1.5 : -1.5), y, z], [x, y + Math.cos(a) * R, z + Math.sin(a) * R], 0.07, 0xe2e6e8, 'plain', 3); B.geom('gloss', g, 0xa9c2cf, { x: x - 1, y: y + Math.cos(a) * (R + 1.6), z: z + Math.sin(a) * (R + 1.6) }); }
  for (const d of [-13, 13]) P.beam(B, [x + 16, 0, z + d], [x + 2, y, z], 0.9, 0xf1f3f4, 'plain', 10);
}

export default {
  flag: ['#1f3472', '#c8202c', 'union'],
  surfaces: (T, matte) => ({ office: matte(T.office()) }),
  async build(B, signs, { step, flag }) {
    const t = new Town(B, signs, style, 1066), f3 = { shops: 'we', floors: 3 }, f4 = { shops: 'we', floors: 4 };
    for (const [a, b] of [[-106, -74], [-66, -30], [-22, 14], [22, 58], [66, 104]]) t.block(-104, -84, a, b, f3);
    for (const [a, b] of [[22, 58], [66, 104]]) { t.block(-72, -48, a, b, f3); t.block(-38, -14, a, b, f3); }
    for (const [a, b] of [[-106, -80], [-72, -48]]) { t.block(-4, 18, a, b, f4); t.block(26, 46, a, b, f4); }
    t.block(58, 88, -106, -64, f4); t.strip(-4, 42, 90, 105);
    t.perimeter('nsw'); for (const s of 'nsw') t.horizon(s, { h: [11, 19], to: s === 'w' ? 260 : 92 });
    await step('Winding up Big Ben …');
    gothicWing(B, rect(62, 90, -12, 62), 19); gothicWing(B, rect(66, 86, -22, -12), 15, 'nwe'); bigBen(B, 72, -29); victoriaTower(B, rect(64, 80, 64, 80));
    P.cathedral(B, K, rect(10, 38, 22, 80), 'n', { towerH: 34, naveH: 17, color: 0xd9cfb8, roof: 0x6d7880 });
    await step('Raising St Paul’s …');
    stPauls(B); nelson(B, -38, -14); P.fountain(B, -56, -14, 4, 0xd6cfbe); P.fountain(B, -20, -14, 4, 0xd6cfbe);

    // Gator och gräs
    const plain = { dash: false };
    t.road(-112, 60, -47, -40); t.road(-72, 48, 14.6, 20.6); t.road(48, 57, -112, 112); t.road(-12, -5, -112, 112); t.road(57, 108, -56, -40, plain); t.road(-82, -74, -112, 112);
    t.pave(3, 44, -36, 12, 'grass', 0x86ad5c); t.pave(21, 26, -36, 12, 'path', 0xcfc9bb, 0.01); t.pave(3, 44, -14.5, -9.5, 'path', 0xcfc9bb, 0.01);
    t.zebra(48, 57, -38, -35.5); t.zebra(-12, -5, -38, -35.5); t.zebra(48, 57, 11, 13.5); t.zebra(-82, -74, 15.5, 18);

    // Smådetaljer och skydd
    t.all([[54.5, -20, 'z'], [-30, -42, 'x'], [-7, 36, 'z'], [50.2, 92, 'z'], [-79.8, -14, 'z'], [94, -44, 'x']], (...a) => P.bus(B, ...a));
    t.all([[50, 2, 'z', 0x14171a], [12, -45, 'x', 0x14171a], [0, 19, 'x', 0x14171a], [-76, 62, 'z', 0x14171a], [-9.5, -62, 'z', 0x3a4a5c], [54.6, 40, 'z', 0x7a1d1d], [-56, 19, 'x', 0x14171a], [-44, 62.5, 'x', 0x8a8d90]], (...a) => P.car(B, ...a));
    t.all([[-1.5, -34], [-1.5, 10], [46, 16], [-66, 12], [-66, -38], [98, -20], [-44, 40]], phoneBox); t.all([[46, -37], [-13, 18], [60, 92], [22, -44.5]], pillarBox);
    t.all([[6, -32], [6, -20], [6, -4], [6, 8], [41, -32], [41, 8], [100, 10], [100, 40], [100, 74], [100, 100], [100, -70], [100, -92], [-66, -100], [-66, -80], [-18, -100], [-18, -76]], (x, z) => t.tree(x, z, 1 + t.r() * 0.25));
    t.all([[32, -24], [32, -2], [14, -24], [14, -2]], (x, z) => { B.box('stone', x - 0.8, x + 0.8, 0, 1.9, z - 0.8, z + 0.8, 0xbdb6a8); P.statue(B, x, 1.9, z, 2.7, 0x3f4a44, 'metal'); B.solid(x - 0.8, x + 0.8, z - 0.8, z + 0.8, -1, 4); });
    t.all([[18, -16], [30, -8], [-50, 2], [-26, 2], [97, 0, false], [97, 56, false]], t.bench);
    t.all([[-60, 6, 1.7], [-16, 6, 1.7], [-60, -34, 1.7], [-16, -34, 1.7], [60, 10, 1.7], [97, 24, 1.7]], t.planter);
    t.all([[36, -16], [-46, -30], [-28, 10], [-1, 24], [53, 76], [104, -10], [22, -90], [-24, -52], [-43, 34], [-60, 62], [53, -70], [104, 88]], t.crates);
    t.all([[1, -12], [46, -12], [24, 13], [24, -38], [-72, -14], [-4, 6], [59, -2], [59, 30], [59, 56], [-43, 80], [-76, -60], [22, -60], [52, -100]], t.lamppost);
    t.kiosk(-30, -32, 0x7a1a1e, 'Newspapers', '#22252a'); t.kiosk(98, -60, 0x1f4a36, 'Ice Cream', '#7a3a5c');
    t.all([[[-4, 18, -72, -48], 's', 3, 'PARLIAMENT SQ SW1'], [[26, 46, -72, -48], 'e', 4, 'WHITEHALL SW1'], [[-104, -84, -22, 14], 'n', 3, 'PALL MALL SW1'], [[-38, -14, 22, 58], 'n', 4, 'TRAFALGAR SQ WC2'], [[58, 88, -106, -64], 'e', 4, 'VICTORIA EMBANKMENT']], (r, s, u, n) => t.street(r, s, u, n, '#f1ede2', '#16181a'));
    flag(72, 50, 72, 4, 14); flag(42, 0, -38, 3, 9); flag(2, 0, 13, 3, 9); flag(-62, 0, -40, 3, 9);

    // Themsen med Westminster Bridge, London Eye och Tower Bridge
    t.quay('e', 0xb0a998); t.horizon('e', { dist: 112, rows: 3, h: [12, 26] }); B.box('stone', 108, 220, 0.2, 1, -57, -39, 0x9ab08c);
    for (const z of [-57, -39]) B.box('plain', 108, 220, 1, 2.1, z - 0.3, z + 0.3, 0x5f8468); for (let x = 124; x < 220; x += 22) B.box('stone', x - 2, x + 2, -4, 0.2, -59, -37, 0xb0a998);
    for (let d = -55.5; d < -40; d += 3) P.barrier(B, 106.4, d, 'z');
    londonEye(B, 200, 14); towerBridge(B, 205); K.walls(B, 'office', rect(228, 246, -92, -78), 0, 70, 0xbfd0dc); B.cyl('office', 270, 0, 70, 22, 120, 0xc9dbe6, 4, 1.5);
    return t.flatGround('slabs', [0.76, 0.75, 0.72]);
  },
};
