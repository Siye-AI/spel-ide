// Rom: Colosseum som går att gå in i, Konstantins båge, Forum Romanum och Pantheon.
import { Town, THREE, K, P, rect, facade, fbox } from './common.js';

const TRAV = 0xe0cca4, MARBLE = 0xe9e2d2, OLD = 0xb98e68, SHUT = [0x35523f, 0x4a5f45, 0x5d4632, 0x3d5048];
const style = {
  walls: [0xd98f52, 0xcf7d48, 0xe0a867, 0xc96f4a, 0xe3b98a, 0xd9a06c, 0xb9603f, 0xe8c99a], tiles: [0xb06a45, 0xa55f3e, 0xbd7a52], mansard: 0, anchors: 0, dormers: 0.15, floors: 3, trim: 0xeadfc6, frame: 0xe6d9bf, leaves: [0x4f6f35, 0x5c7a3a, 0x466231],
  shops: [['Gelateria', '#8a3b4a'], ['Trattoria', '#24452f'], ['Pizzeria', '#8a2a1c'], ['Caffè Roma', '#4a2c1c'], ['Panificio', '#7a4a1c'], ['Farmacia', '#1f5a3a'], ['Libreria', '#22344f'], ['Osteria', '#5a1f24'], ['Alimentari', '#2c4a3a'], ['Pasticceria', '#7a3a4a']],
  window(B, f, u, y, w, h) { const o = f.p(0, 0), c = SHUT[Math.abs(Math.round(o[0] + o[2])) % 4]; for (const s of [-1, 1]) { const m = u + s * (w / 2 + 0.3); fbox(B, 'plain', f, m - 0.2, m + 0.2, y - 0.02, y + h + 0.02, 0.01, 0.08, c); } },
};

function colosseum(B, cx, cz, a = 44, b = 36) {
  const N = 48, H = 6.6, G = 2.1, at = (p) => [cx + Math.cos(p) * a, cz + Math.sin(p) * b];
  for (let i = 0; i < N; i++) {
    const m = i / N * Math.PI * 2, gate = i % 12 === 0, [x0, z0] = at(m - Math.PI / N), [x1, z1] = at(m + Math.PI / N), w = Math.hypot(x1 - x0, z1 - z0) + 0.15, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    let nx = Math.cos(m) / a, nz = Math.sin(m) / b; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const ry = Math.atan2(nx, nz), f = { x, z, ry, w, d: 1.4, color: [0xe3d0a8, 0xd9c398, 0xdcc9a2][i % 3] }, tall = Math.sin(m) < 0.35, n = tall ? 3 : 2;   // södra sidan har rasat
    for (let k = 0; k < n; k++) P.archPanel(B, 'stone', { ...f, y: k * H, h: H, holes: [[0, gate && !k ? w * 0.84 : w * 0.6, gate && !k ? 5.8 : 5]] });
    if (tall) P.archPanel(B, 'stone', { ...f, y: n * H, h: 5.6, holes: i % 2 ? [[0, 1.1, 3.4, 2]] : [] });
    for (let k = 1; k <= n + (tall ? 1 : 0); k++) B.geom('stone', new THREE.BoxGeometry(w + 0.2, 0.5, 2), TRAV, { x: x - nx * 0.5, y: k <= n ? k * H : n * H + 5.6, z: z - nz * 0.5, ry });
    for (let k = 0; k < n; k++) B.cyl('plain', x1 + nx * 0.15, k * H, z1 + nz * 0.15, 0.42, H - 0.3, f.color, 8, 0.36);
  }
  // Läktarna, ett kvarter i taget, med fyra gångar rakt in till arenan
  const T = 7, S = 12, ring = (i) => [20 + (a - 24.5) * i / T, 13 + (b - 17.5) * i / T];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const flip = sx * sz > 0, pt = ([ra, rb], k, y) => { const p = k / S * Math.PI / 2; return [cx + sx * Math.max(G, ra * Math.cos(p)), y, cz + sz * Math.max(G, rb * Math.sin(p))]; };
    const quad = (mat, p, c, f) => (f ? B.quad(mat, p[1], p[0], p[3], p[2], c) : B.quad(mat, ...p, c));
    for (let i = 0; i <= T; i++) {
      const y0 = i ? 2.4 + (i - 1) * 1.65 : 0, y1 = 2.4 + i * 1.65, r0 = ring(i), r1 = i < T ? ring(i + 1) : [a - 1.2, b - 1.2], c = i % 2 ? 0xb98f6c : 0xc9a580;
      for (let k = 0; k < S; k++) { quad('stone', [pt(r0, k, y0), pt(r0, k + 1, y0), pt(r0, k + 1, y1), pt(r0, k, y1)], c, !flip); quad('stone', [pt(r0, k, y1), pt(r0, k + 1, y1), pt(r1, k + 1, y1), pt(r1, k, y1)], 0xcdb592, !flip); }
      const A = cx + sx * r0[0], D = cx + sx * r1[0], C = cz + sz * r0[1], F = cz + sz * r1[1], X = cx + sx * G, Z = cz + sz * G;   // gångarnas sidor
      quad('brick', [[A, 0, Z], [D, 0, Z], [D, y1, Z], [A, y1, Z]], OLD, flip); quad('brick', [[X, 0, C], [X, 0, F], [X, y1, F], [X, y1, C]], OLD, !flip);
    }
    for (let k = 0; k < S; k++) quad('brick', [pt(ring(T), k, 0), pt(ring(T), k + 1, 0), pt(ring(T), k + 1, 13.6), pt(ring(T), k, 13.6)], 0x8f6a4e, flip);   // väggen bakom arkaderna
    for (let z = G; z < b; z += 2) {
      const e = Math.min(b, z + 2), m = (z + e) / 2, p = Math.max(G, m < 13 ? 20 * Math.sqrt(1 - (m / 13) ** 2) : 0), q = Math.max(G, a * Math.sqrt(1 - (m / b) ** 2)); if (q - p < 0.3) continue;
      const u = [cx + sx * p, cx + sx * q].sort((i, j) => i - j), v = [cz + sz * z, cz + sz * e].sort((i, j) => i - j); B.solid(...u, ...v, -1, 13);
    }
  }
  B.geom('mark', new THREE.CircleGeometry(1, 40), 0xd8bd8c, { x: cx, y: 0.012, z: cz, rx: -Math.PI / 2, sx: 20, sy: 13 });
}
function triumph(B) {                                  // Konstantins båge
  const r = rect(-60, -36, 5, 12), C = 0xe3d7bd; P.archPanel(B, 'stone', { x: -48, y: 0, z: 12, w: 24, h: 13, d: 7, color: C, holes: [[0, 6, 10.5], [-8, 3.3, 6.6], [8, 3.3, 6.6]] });
  K.band(B, r, 13, 13.8, 0.6, C); B.box('stone', -60, -36, 13.8, 18.4, 5, 12, C); K.band(B, r, 18.4, 19, 0.4, C);
  for (const s of 'ns') {
    const f = facade(r, s); fbox(B, 'plain', f, 8, 16, 14.6, 17.8, 0, 0.12, 0xf0e8d6);
    for (const u of [0.9, 7.3 - 1.1, 17.8, 23.1]) { const [x, , z] = f.p(u, 0, 0.8); P.column(B, x, 1.6, z, 0.42, 11.4, 0xcf9f6a); B.box('stone', x - 0.7, x + 0.7, 0, 1.6, z - 0.7, z + 0.7, C); P.statue(B, x, 13.8, z, 3, 0xd9cdb4, 'plain', f.rot); B.solid(x - 0.7, x + 0.7, z - 0.7, z + 0.7, -1, 13); }
  }
  for (const [a, b] of [[-60, -57.65], [-54.35, -51], [-45, -41.65], [-38.35, -36]]) B.solid(a, b, 5, 12, -1, 19);
  B.solid(-60, -36, 5, 12, 10.5, 19);
}
function forum(t) {
  const { B } = t, col = (x, z, h) => { P.column(B, x, 0, z, 0.55, h, MARBLE); B.solid(x - 0.7, x + 0.7, z - 0.7, z + 0.7, -1, h); };
  // Saturnus tempel: pelare med bjälklag på en sockel
  B.box('stone', -94, -70, -0.5, 1.6, 28, 40, 0xbfa98a); B.solid(-94, -70, 28, 40, -1, 1.6);
  for (let i = 0; i < 5; i++) { B.box('stone', -92, -72, 0, 1.3 - i * 0.3, 27.4 - i * 0.6, 28 - i * 0.6, 0xbfa98a); B.solid(-92, -72, 27.4 - i * 0.6, 28 - i * 0.6, -1, 1.3 - i * 0.3); }
  for (let i = 0; i < 6; i++) { const x = -92 + i * 4; P.column(B, x, 1.6, 30, 0.65, 10, 0xcfc4b2); B.solid(x - 0.7, x + 0.7, 29.3, 30.7, 0, 12); }
  for (const x of [-92, -72]) { P.column(B, x, 1.6, 34.5, 0.65, 10, 0xcfc4b2); B.solid(x - 0.7, x + 0.7, 33.8, 35.2, 0, 12); B.box('stone', x - 0.9, x + 0.9, 11.6, 13.4, 29.1, 35.4, MARBLE); } B.box('stone', -91.1, -72.9, 11.6, 13.4, 29.1, 30.9, MARBLE);
  // Tre ensamma pelare och raderna från basilikan
  for (const x of [-44, -40.6, -37.2]) col(x, 30, 12); B.box('stone', -45, -36.2, 12, 13.6, 29.2, 30.8, MARBLE);
  for (let i = 0; i < 9; i++) { col(-62 + i * 6, 50, [7, 2.2, 7, 4.5, 1.2, 7, 2.8, 7, 1.2][i]); col(-62 + i * 6, 61, [1.2, 5, 1.2, 7, 7, 2.4, 1.2, 4, 7][i]); } B.box('stone', -44.8, -37.2, 7, 7.9, 60.3, 61.7, MARBLE);
  for (const [x0, x1, z0, z1, h] of [[-100, -97, 44, 56, 5], [-97, -86, 54, 56, 3.4], [-82, -80, 46, 56, 2.2], [-30, -18, 24, 25.6, 4.6], [-19.6, -18, 25.6, 36, 3], [-10, -2, 40, 41.4, 1.2], [-76, -70, 62, 63.4, 1.2], [-28, -22, 40, 41.2, 1.1], [-12, -10.6, 54, 64, 2.6]]) {
    B.box('brick', x0, x1, -0.3, h, z0, z1, OLD); B.solid(x0, x1, z0, z1, -1, h);
    for (let i = 0; i < 3; i++) { const x = x0 + (x1 - x0) * t.r() * 0.7, z = z0 + (z1 - z0) * t.r() * 0.7; B.box('brick', x, Math.min(x1, x + 1.5), h, h + 0.3 + t.r() * 0.8, z, Math.min(z1, z + 1.5), 0xae8260); }
  }
  for (const [x, z, r] of [[-52, 36, 1], [-48, 44, 0], [-24, 48, 1], [-66, 44, 0], [-14, 32, 1], [-84, 64, 0], [-34, 40, 0], [-6, 48, 1]]) {   // omkullfallna pelartrummor
    B.cyl('plain', x, 0, z, 0.55, 1.9, MARBLE, 12, 0.55, { y: 0.5, rx: r ? Math.PI / 2 : 0, rz: r ? 0 : Math.PI / 2 }); const [a, b] = r ? [0.5, 1] : [1, 0.5]; B.solid(x - a, x + a, z - b, z + b, -1, 1.05);
  }
  for (const [x, z] of [[-56, 26], [-26, 66]]) { B.box('stone', x - 0.8, x + 0.8, 0, 1.7, z - 0.8, z + 0.8, 0xcabb9e); P.statue(B, x, 1.7, z, 2.6, MARBLE); B.solid(x - 0.8, x + 0.8, z - 0.8, z + 0.8, -1, 4); }
}
function pantheon(B) {
  const x = 75, z = -82, r = rect(61, 89, -72, -62), f = facade(r, 's'), d = f.p(14, 4, 0.06);
  B.cyl('brick', x, 0, z, 18, 17, 0xc79f78, 40); for (const y of [6, 11.5, 16.6]) B.cyl('stone', x, y, z, 18.4, 0.7, 0xdccbab, 40); B.geom('metal', P.dome(16.5, 0.5), 0xa9a49a, { x, y: 17.2, z }); for (let i = 0; i < 4; i++) B.cyl('plain', x, 17.2, z, 17.8 - i * 0.9, 0.7 + i * 0.75, 0xb5aea2, 40);
  K.walls(B, 'stone', r, 0, 16, 0xcdb592); B.box('stone', 61, 89, 16, 16.6, -72, -62, 0xdccbab); P.portico(B, f, 0, 28, 0, 12, 9, 8, 0xd5c7b2, 0x9a7a60); fbox(B, 'plain', f, 3, 25, 12.3, 13.1, 8.98, 9.06, 0x8d7a5e);
  for (const u of [8.4, 19.6]) { const p = f.p(u, 0, 4); P.column(B, p[0], 0, p[2], 0.66, 12, 0xd5c7b2); B.solid(p[0] - 0.7, p[0] + 0.7, p[2] - 0.7, p[2] + 0.7, -1, 12); } B.put('door', d[0], 4, d[2], f.rot, 5, 8, 0x6b5a3c);
  B.solid(x - 18, x + 18, z - 7, z + 7); B.solid(x - 13, x + 13, z - 13, z + 13); B.solid(x - 7, x + 7, z - 18, z + 18); B.solid(61, 89, -72, -62);
}

export default {
  flag: [['#1f8a4c', '#ffffff', '#c8323a'], 'v'],
  async build(B, signs, { step, flag }) {
    const t = new Town(B, signs, style, 753), we = { shops: 'we', floors: 3 };
    t.strip(-104, -66, -106, -88); t.strip(-58, -4, -106, -88);
    for (const [a, b] of [[-106, -74], [-66, -32], [-24, 10], [18, 48], [56, 80], [88, 106]]) t.block(10, 34, a, b, we);
    for (const [a, b] of [[4, 36], [44, 74], [82, 106]]) { t.block(44, 68, a, b, we); t.block(80, 104, a, b, we); }
    for (const [a, b] of [[-104, -72], [-64, -34], [-26, 2]]) t.strip(a, b, 80, 104);
    t.perimeter('nsew'); for (const s of 'nsew') t.horizon(s, { h: [11, 19] });
    await step('Rebuilding the Colosseum …');
    colosseum(B, -48, -42); triumph(B); forum(t); pantheon(B); P.fountain(B, 75, -26, 5, 0xddd0b8); P.obelisk(B, 75, -26, 15, 0xc98f6c);

    t.pave(-108, 4, 20, 76, 'grass', 0xc9b47e); t.pave(-70, -4, 31.5, 35, 'path', 0xcab899, 0.01); t.pave(-51, -45, 12, 70, 'path', 0xcab899, 0.01);
    t.all([[-100, 24], [-64, 70], [-30, 72], [-4, 72], [-102, 70], [-100, -10], [2, -80], [0, 22], [-98, -76], [-76, 72]], (x, z) => {   // pinjer
      B.cyl('plain', x, -0.2, z, 0.34, 8.6, 0x6a4e3a, 8, 0.2); for (const [a, b, r] of [[0, 0, 3.6], [2, 0.8, 2.4], [-1.8, 1.2, 2.5], [0.3, -2, 2.4]]) B.put('bush', x + a, 9.2, z + b, t.r() * 6, r, 1.25, 0x4a6a35, r); B.solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35, -1, 8);
    });
    for (const [x, z] of [[38, 0], [40, 54], [74, 78], [106, -8]]) for (const [a, h] of [[0, 8], [1.6, 6.4]]) { B.cyl('plain', x + a, 0, z, 0.15, 0.8, 0x5a4230, 6); B.put('bush', x + a, h * 0.52, z, t.r() * 6, 0.75, h * 0.5, 0x3c5632, 0.75); B.solid(x + a - 0.3, x + a + 0.3, z - 0.3, z + 0.3, -1, h); }   // cypresser
    t.all([[48, -36, 0xe9dfc8], [48, -30, 0xe9dfc8], [48, -20, 0x9c3f22], [102, -34, 0x35523f], [102, -28, 0x35523f], [102, -18, 0xe9dfc8], [39, 24, 0x9c3f22], [39, 30, 0x9c3f22], [74, 14, 0xe9dfc8], [74, 60, 0x35523f], [5.5, 34, 0x9c3f22]], t.cafe);
    t.all([[6, -56, 'z', 0xb8302a], [4, 60, 'z', 0xe6e2d6], [40, -52, 'z', 0x2c5a7a], [71.5, 30, 'z', 0xe3b53a], [-20, 77.5, 'x', 0x8a8d90], [-82, 14, 'x', 0x3a4a3c], [90, 77, 'x', 0xb8302a], [38, 78, 'z', 0x1d1f21]], (...a) => P.car(B, ...a));
    t.all([[-56, -46], [-38, -37], [-46, -50], [-14, -8], [-92, -6], [-72, 16], [60, -42], [92, -42], [75, 2], [-68, 56], [4, -34], [38, 62], [106, 40]], t.crates);
    t.all([[62, -16, 1.7], [88, -16, 1.7], [62, -36, 1.7], [88, -36, 1.7], [-24, 14, 1.7], [2, 12, 1.7], [75, -6, 1.7]], t.planter);
    t.all([[68, -18], [82, -18], [-20, 10], [-74, 8], [5, 4, false]], t.bench);
    t.all([[6, -22], [6, 14], [58, -46], [92, -46], [56, -8], [94, -8], [-28, 4], [-70, 4], [38, 40], [74, 40], [8, 78]], t.lamppost);
    t.kiosk(-8, 8, 0x35523f, 'Gelato', '#8a3b4a'); t.kiosk(75, -10, 0x8a5a3a, 'Panini', '#24452f');
    t.all([[[10, 34, -24, 10], 'w', 4, 'Via dei Fori'], [[10, 34, -66, -32], 'e', 4, 'Via del Corso'], [[44, 68, 4, 36], 'n', 4, 'Piazza della Rotonda'], [[-64, -34, 80, 104], 'n', 4, 'Via Sacra']], (r, s, u, n) => t.street(r, s, u, n, '#e9e4d6', '#2a2622'));
    flag(-30, 0, 16, 3, 9); flag(58, 0, -12, 3, 9);
    K.walls(B, 'wall', rect(-290, -230, -70, 0), -1, 30, 0xe3d3b2); P.cathedralDome(B, -262, 30, -38, 17, 0xe6d9bd, 0x8fa3a8, { drum: 15 });   // Peterskyrkan
    return t.flatGround('cobble', [0.98, 0.92, 0.84]);
  },
};
