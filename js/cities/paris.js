// Paris: Eiffeltornet på Marsfältet, Triumfbågen, Notre-Dame och kajen längs Seine. Avstånden är ihoptryckta.
import { Town, THREE, K, P, rect, facade, fbox } from './common.js';

const ZINC = 0x75818c, IRON = 0x6f5238;
const style = {
  walls: [0xe9dcc2, 0xe3d4b6, 0xece2cd, 0xddcfb4, 0xe6d6bd], tiles: [ZINC, 0x6a7680], metals: [ZINC, 0x67737f, 0x7d8890], mansard: 1, anchors: 0, floors: 5, trim: 0xf0e6d2, frame: 0xf2ead9, chimney: 0xb5683f, leaves: [0x6b8f3e, 0x7a9a48, 0x5c8238],
  shops: [['Boulangerie', '#6b2f1c'], ['Café', '#1f4a36'], ['Brasserie', '#7a1f24'], ['Fromagerie', '#2c4a6b'], ['Librairie', '#233a2c'], ['Pâtisserie', '#8a4a5c'], ['Fleuriste', '#3f5a2c'], ['Bistro', '#7a2a1c'], ['Tabac', '#a3281e'], ['Antiquités', '#3a3226'], ['Parfums', '#2a2540']],
  facade(B, f, y0, floors, yt, front) {                // smidesbalkonger längs andra och översta våningen
    if (!front) return;
    for (const k of [1, floors - 1]) {
      const y = y0 + 4.28 + (k - 1) * 2.95, L = f.len - 0.1;
      fbox(B, 'wall', f, 0.1, L, y - 0.16, y, 0, 0.62, 0xe9dcc2); fbox(B, 'plain', f, 0.1, L, y + 0.8, y + 0.86, 0.56, 0.64, 0x1d2022);
      B.quad('lattice', f.p(0.1, y, 0.6), f.p(L, y, 0.6), f.p(L, y + 0.8, 0.6), f.p(0.1, y + 0.8, 0.6), 0x3a4043, { uv: [0, 0, Math.round(f.len / 0.7), 1] });
    }
  },
};

function arch(B) {                                     // Triumfbågen, i halv skala
  const r = rect(-14, 14, 31, 43), C = 0xe2d2b0;
  P.archPanel(B, 'stone', { x: 0, y: 0, z: 43, w: 28, h: 20, d: 12, color: C, holes: [[0, 9, 16.5]] });
  K.band(B, r, 20, 21.2, 0.7, C); B.box('stone', -14, 14, 21.2, 26, 31, 43, C); K.band(B, r, 26, 26.8, 0.5, C);
  for (const s of 'ns') {
    const f = facade(r, s);
    for (const u of [4.75, 23.25]) {
      fbox(B, 'stone', f, u - 2.6, u + 2.6, 0, 2.4, 0, 0.9, C); fbox(B, 'stone', f, u - 2.2, u + 2.2, 15, 18.6, 0, 0.25, 0xd6c6a2); fbox(B, 'stone', f, u - 4.6, u + 4.5, 13.8, 14.3, 0, 0.3, C);
      for (const d of [-1.1, 0, 1.1]) { const p = f.p(u + d, 2.4, 0.5); P.statue(B, p[0], 2.4, p[2], d ? 4.2 : 6, 0xd3c29c, 'plain', f.rot); }
    }
    for (let u = 1.5; u < 28; u += 2.5) fbox(B, 'plain', f, u - 0.5, u + 0.5, 22.4, 24.8, 0, 0.2, 0xd6c6a2);
  }
  for (const [a, b] of [[-14, -4.5], [4.5, 14]]) B.solid(a, b, 30.2, 43.8, -1, 27);
  B.solid(-14, 14, 31, 43, 16.5, 27);
  B.cyl('stone', 0, 0, 37, 0.9, 0.22, 0x8d877c, 20); B.geom('glow', new THREE.ConeGeometry(0.25, 0.7, 8), 0xffa83a, { x: 0, y: 0.5, z: 37 });
}
function eiffel(B) {
  const levels = [[0, 31, 12], [14, 25.6, 10], [28, 20, 8], [42, 15, 6.4], [56, 11, 5], [74, 7.4, 7.4], [98, 4.6, 4.6], [124, 2.9, 2.9], [146, 2, 2]];
  P.latticeTower(B, 0, -64, levels, (y) => (y < 60 ? IRON : 0x7a5b3f), { decks: [[28, 21.4, 2, IRON], [56, 11.8, 1.6, IRON], [146, 3.2, 2.4, 0x5e452f]] });
  for (const s of 'nsew') { const f = facade(rect(-25, 25, -89, -39), s), c = f.p(25, 8.5, 1.6); for (const [r, w] of [[19, 0.55], [17.4, 0.3]]) B.geom('plain', new THREE.TorusGeometry(r, w, 5, 28, Math.PI), IRON, { x: c[0], y: 8.5, z: c[2], ry: f.rot }); }
  B.cyl('plain', 0, 148.4, -64, 1.6, 5, 0x5e452f, 12, 1.1); B.cyl('plain', 0, 153, -64, 0.25, 9, 0x5e452f, 6, 0.05);
}
function morris(x, z, text, bg) {                      // affischpelare
  const { B } = this; B.cyl('plain', x, 0, z, 0.85, 0.5, 0x23473a, 18); B.cyl('plain', x, 0.5, z, 0.72, 2.6, 0xd9cfb6, 18); B.cyl('metal', x, 3.1, z, 1, 0.35, 0x23473a, 18); B.geom('metal', P.dome(0.8, 0.9), 0x23473a, { x, y: 3.45, z }); B.cyl('metal', x, 4.1, z, 0.1, 0.7, 0x23473a, 8, 0.02);
  for (const s of 'nsew') this.sign(facade(rect(x - 0.72, x + 0.72, z - 0.72, z + 0.72), s), 0.72, 1.5, 0.05, 1.2, 0.6, text, bg);
  B.solid(x - 0.75, x + 0.75, z - 0.75, z + 0.75, -1, 3.5);
}

export default {
  flag: [['#22367d', '#ffffff', '#d02c33'], 'v'],
  async build(B, signs, { step, flag }) {
    const t = new Town(B, signs, style, 1889);
    for (const [a, b] of [[-118, -88], [-81, -45], [-38, -4], [6, 40], [47, 88]]) {
      t.block(-104, -80, a, b, { shops: 'we', floors: 4 }); t.block(-73, -49, a, b, { shops: 'we', floors: 5 });
      if (a < 0) { t.block(49, 73, a, b, { shops: 'we', floors: 5 }); t.block(80, 104, a, b, { shops: 'we', floors: 4 }); }
    }
    for (const [a, b] of [[-40, -16], [16, 40]]) t.block(a, b, 52, 88, { shops: 'we', floors: 5 });
    t.perimeter('nwe'); for (const s of 'nwe') t.horizon(s, { h: [17, 23] });
    await step('Raising the Eiffel Tower …');
    eiffel(B); arch(B);
    P.cathedral(B, K, rect(62, 92, 12, 64), 's', { towerH: 33, naveH: 18, color: 0xddd0b4, roof: 0x5d6b73, spire: 24 });
    for (let i = 0; i < 28; i++) P.statue(B, 63.5 + i, 12.4, 64.5, 2.2, 0xcdbf9f);

    // Marken
    t.pave(-44, 44, -122, -2, 'slab', 0xe2d4b4);
    for (const [a, b] of [[-118, -101], [-27, -6]]) for (const [c, d] of [[-40, -14], [14, 40]]) t.pave(c, d, a, b, 'grass', 0x9cc06a, 0.008);
    const plain = { dash: false };
    t.road(-49, 49, -2, 5); t.road(-42, 42, 21, 29, plain); t.road(-42, 42, 44.5, 51, plain); t.road(-8, 8, 5, 21, plain); t.road(-9, 9, 51, 89); t.road(-110, 110, 89, 97);
    t.zebra(-9, 9, 85, 88); t.zebra(-8, 8, 6, 9); for (const x of [-79.5, 73.5]) t.road(x, x + 6, -118, x < 0 ? 89 : 4, plain); t.pave(49, 110, 4, 88.5, 'slab', 0xe6dcc6);

    // Smådetaljer och skydd
    t.all([[-4, 16, 'z', 0x2d4a6b], [4.5, 65, 'z', 0x8a8d90], [-5, 78, 'z', 0x1d1f21], [-30, 1, 'x', 0xb8b2a4], [28, 2.5, 'x', 0x7a1d1d], [-64, 91.5, 'x', 0x24503a], [30, 94.5, 'x', 0xd8d4c8], [-77, 22, 'z', 0x2a2c30], [76.5, -20, 'z', 0x39506b], [-34, 25, 'x', 0x1d1f21], [30, 48, 'x', 0x8a8d90]], (...a) => P.car(B, ...a));
    t.all([[-45, -112], [-45, -94], [45, -112], [45, -94], [-45, -20], [45, -20], [-30, -8], [30, -8], [-12, -24], [12, -24], [-12, -110], [12, -110], [56, 92], [78, 100], [100, 100], [10, 101], [-16, 101], [-44, 101], [-74, 101], [-98, 101]], (x, z) => t.tree(x, z, 0.95 + t.r() * 0.25));
    t.all([[-38, 8, 'Cabaret', '#8a1620'], [38, 9, 'Grand Opéra', '#22364f'], [52, 70, 'Le Chat Gris', '#26221c'], [-20, 98.5, 'Jazz Club', '#54203f'], [17, -34, 'Cirque', '#7a3a16']], morris);
    t.all([[-46, 12, 0x9c2f22], [-46, 17, 0x9c2f22], [-46, 22, 0x9c2f22], [46.5, 30, 0x24503a], [46.5, 35, 0x24503a], [-12, 60, 0xe9dfc8], [-12, 66, 0xe9dfc8], [12.5, 72, 0x9c2f22], [12.5, 78, 0x9c2f22], [54, 46, 0xe9dfc8], [54, 52, 0xe9dfc8]], t.cafe);
    for (let x = -90; x < 100; x += 18) { B.box('plain', x - 1.6, x + 1.6, 0.9, 1.7, 114.6, 116.4, 0x2c5a40); for (const s of [-1.4, 1.4]) B.box('plain', x + s - 0.06, x + s + 0.06, 0, 0.9, 114.8, 116.2, 0x22332a); B.solid(x - 1.6, x + 1.6, 114.6, 116.4, -1, 1.7); }   // bokhandlarnas lådor
    t.all([[-18, 8, 1.7], [18, 8, 1.7], [-32, 33, 1.7], [32, 33, 1.7], [58, 80, 1.7], [96, 76, 1.7], [-6, -14, 1.7], [6, -14, 1.7], [-20, -94, 1.7], [20, -30, 1.7]], t.planter);
    t.all([[-12, -16], [12, -16], [-8, -98], [8, -98], [70, 78], [84, 78], [-30, 107], [34, 107]], t.bench);
    t.all([[-4, -60], [10, -74], [-16, -50], [-60, -41.5], [60, -84.5], [102, 20], [66, 108], [-88, 108], [-106.5, -30]], t.crates);
    t.all([[-18, -4], [18, -4], [-18, 19], [18, 19], [-18, 49], [-10.5, 75], [10.5, 60], [52, 90], [-48, 90], [52, 10], [100, 88]], t.lamppost);
    t.kiosk(-36, 18, 0x23473a, 'Journaux', '#1c3a2e'); t.kiosk(100, 60, 0x23473a, 'Crêpes', '#7a2a1c');
    t.all([[[-40, -16, 52, 88], 'e', 3, 'Avenue Kléber'], [[16, 40, 52, 88], 'w', 3, 'Avenue Kléber'], [[-73, -49, 47, 88], 's', 3, 'Quai de Seine'], [[-73, -49, 6, 40], 'e', 3, 'Place de l’Étoile'], [[49, 73, -38, -4], 'w', 3, 'Champ de Mars']], (r, s, u, n) => t.street(r, s, u, n, '#16407a'));
    flag(0, 26.8, 37, 4.5, 9); flag(-22, 0, 10, 3, 9); flag(22, 0, 10, 3, 9);

    // Seine, bron och andra stranden
    t.quay('s'); t.horizon('s', { dist: 92, rows: 3, h: [17, 23] });
    for (const s of [-1, 1]) { P.archPanel(B, 'stone', { x: s * 9.5, y: -1.6, z: 154, ry: s * Math.PI / 2, w: 72, h: 3.2, d: 1, color: 0xd9ccb0, holes: [-24, 0, 24].map((c) => [c, 5, 2.7]) }); B.box('stone', s * 9 - 0.3, s * 9 + 0.3, 1.2, 2.3, 118.5, 190, 0xd9ccb0); }
    B.box('stone', -9, 9, 0.6, 1.2, 118.5, 190, 0xc9bda2);
    for (const x of [-58, 62]) { B.box('plain', x - 16, x + 16, -1.8, 0.2, 138, 145, 0xe9e6dd); B.box('gloss', x - 13, x + 11, 0.2, 2.6, 139, 144, 0x2b3a44); B.box('plain', x - 13.4, x + 11.4, 2.6, 2.8, 138.6, 144.4, 0xe9e6dd); }   // turistbåtar
    // Sacré-Cœur på sin kulle
    B.cyl('plain', -120, -2, 330, 120, 34, 0x7d8f62, 28, 50); K.walls(B, 'wall', rect(-138, -102, 318, 345), 30, 48, 0xf3efe6); P.cathedralDome(B, -120, 48, 331, 9, 0xf6f2ea, 0xf0ebe0, { squash: 1.5 });
    for (const x of [-136, -104]) { B.cyl('plain', x, 48, 320, 3.2, 7, 0xf3efe6, 12); B.geom('plain', P.dome(3.4, 1.5), 0xf0ebe0, { x, y: 55, z: 320 }); }
    return t.flatGround('cobble', [1.02, 0.98, 0.9]);
  },
};
