// Gamla stan: terräng, gator och kvarter. x = öster, z = söder, måtten är i meter.
// Kartan är förenklad och ihoptryckt, men gatorna ligger rätt i förhållande till varandra.
import * as THREE from 'three';
import { facade, fbox } from './builder.js';
import { rng, noise } from './textures.js';
import { BOUNDS, WATER, heightAt, placeAt } from './site.js';

const R = rng(1252);                       // Stockholm nämns första gången 1252
const pick = (a) => a[(R() * a.length) | 0];
export { BOUNDS, WATER, heightAt, placeAt };

const WALLS = [0xd9a04e, 0xcf8a45, 0xc4683f, 0xe0b878, 0xd8b48a, 0xb85c3c, 0xe3cb9b, 0xcdb994, 0xd39a6a, 0xa9ad8c, 0xdcc3a6, 0xc97b55];
const TILES = [0xa8573a, 0x9c4c34, 0xb0634a, 0x8f4a38];
const METALS = [0x2e3234, 0x3b3f40, 0x5d8a78];
const STONE = 0xcabfa9;
const DOORS = [0x35523f, 0x6b2b22, 0x4a3524, 0x27405a, 0x2c2c2c, 0x7a4a26];
const SHOPS = [['Bageri', '#5a2c1e'], ['Kafé', '#26382f'], ['Antikt', '#3a3226'], ['Bokhandel', '#1f3046'], ['Glass', '#8a3b4a'],
  ['Krog', '#2b2119'], ['Konditori', '#6b3a2e'], ['Guldsmed', '#2a2a2a'], ['Leksaker', '#22506b'], ['Teater', '#5c1a1f'], ['Garn & tyg', '#54613a'], ['Vin & ost', '#4a1f2c']];

export class City {
  // style styr husens utseende, så att varje stad får sin egen arkitektur.
  constructor(B, signs, style = {}) {
    this.B = B; this.signs = signs;
    this.style = { walls: WALLS, tiles: TILES, metals: METALS, doors: DOORS, shops: SHOPS, mat: 'wall', base: null, trim: 0xe2d8c3, frame: 0xe9e0cd, mansard: 0.35, anchors: 0.25, dormers: 0.7, floors: 3, leaves: [0x5f8038, 0x6e8f40, 0x547234], chimney: 0xb9a48c, ...style };
  }

  sign(f, u, y, out, w, h, text, bg, fg = '#f4ead2') {
    const uv = this.signs.uv(text, bg, fg);
    fbox(this.B, 'plain', f, u - w / 2 - 0.03, u + w / 2 + 0.03, y - 0.03, y + h + 0.03, out - 0.05, out - 0.01, 0x22201d);
    this.B.quad('sign', f.p(u - w / 2, y, out), f.p(u + w / 2, y, out), f.p(u + w / 2, y + h, out), f.p(u - w / 2, y + h, out), 0xffffff, { uv });
  }

  // Skylt som hänger ut över gatan, läsbar från båda hållen.
  hangingSign(f, u, y, text, bg) {
    const { B } = this, uv = this.signs.uv(text, bg, '#f4ead2'), w = 1.15, h = 0.42;
    fbox(B, 'plain', f, u - 0.02, u + 0.02, y + h + 0.08, y + h + 0.13, 0, w + 0.3, 0x1c1c1c);
    const a = (o, yy, d) => f.p(u + d, yy, o);
    B.quad('sign', a(w + 0.2, y, 0.02), a(0.2, y, 0.02), a(0.2, y + h, 0.02), a(w + 0.2, y + h, 0.02), 0xffffff, { uv });
    B.quad('sign', a(0.2, y, -0.02), a(w + 0.2, y, -0.02), a(w + 0.2, y + h, -0.02), a(0.2, y + h, -0.02), 0xffffff, { uv });
  }

  lantern(f, u, y) {
    const { B } = this, o = 0.55;
    fbox(B, 'plain', f, u - 0.025, u + 0.025, y + 0.62, y + 0.68, 0, o + 0.05, 0x191a1a);
    fbox(B, 'plain', f, u - 0.17, u + 0.17, y + 0.46, y + 0.54, o - 0.17, o + 0.17, 0x191a1a);
    fbox(B, 'glow', f, u - 0.12, u + 0.12, y, y + 0.46, o - 0.12, o + 0.12, 0xffd79a);
    fbox(B, 'plain', f, u - 0.14, u + 0.14, y - 0.05, y, o - 0.14, o + 0.14, 0x191a1a);
  }

  door(f, u, color, w = 1.25, h = 2.5) {
    const { B } = this, p = f.p(u, 0, 0.05), g = heightAt(p[0], p[2]);
    B.put('door', p[0], g + h / 2, p[2], f.rot, w, h, color);
    fbox(B, 'stone', f, u - w / 2 - 0.22, u - w / 2, g - 0.6, g + h + 0.05, 0, 0.16, STONE);
    fbox(B, 'stone', f, u + w / 2, u + w / 2 + 0.22, g - 0.6, g + h + 0.05, 0, 0.16, STONE);
    fbox(B, 'stone', f, u - w / 2 - 0.3, u + w / 2 + 0.3, g + h + 0.05, g + h + 0.36, 0, 0.24, STONE);
    fbox(B, 'stone', f, u - w / 2 - 0.22, u + w / 2 + 0.22, g - 0.5, g + 0.09, 0, 0.4, 0x9a948a);
  }

  window(f, u, y, w = 1.05, h = 1.7, frame = 0xe9e0cd, upper = false) {
    const p = f.p(u, y + h / 2, 0.02);
    const tint = 0.75 + R() * 0.5, c = new THREE.Color(tint, tint, tint * 1.02).getHex();
    this.B.put('pane', p[0], p[1], p[2], f.rot, w, h, c);
    this.B.put('frame', p[0], p[1], p[2], f.rot, w, h, frame);
    if (upper) this.style.window?.(this.B, f, u, y, w, h);
  }

  gableRoof(f, yt, yr, tile, color, wall, wallColor) {       // nock längs gatan
    const { B } = this, L = f.len, D = f.depth, o = 0.35, ye = yt - o * (yr - yt) / (D / 2) + 0.12, q = f.p;
    B.quad(tile, q(0, ye, o), q(L, ye, o), q(L, yr, -D / 2), q(0, yr, -D / 2), color);
    B.quad(tile, q(L, ye, -D - o), q(0, ye, -D - o), q(0, yr, -D / 2), q(L, yr, -D / 2), color);
    B.tri(wall, q(L, yt, 0), q(L, yt, -D), q(L, yr, -D / 2), wallColor);
    B.tri(wall, q(0, yt, -D), q(0, yt, 0), q(0, yr, -D / 2), wallColor);
  }

  mansardRoof(f, yt, color, wall, wallColor) {
    const { B } = this, L = f.len, D = f.depth, i = 1.15, y1 = yt + 2.5, yr = y1 + 1.5, q = f.p, t = 'metal';
    B.quad(t, q(0, yt, 0.2), q(L, yt, 0.2), q(L, y1, -i), q(0, y1, -i), color);
    B.quad(t, q(0, y1, -i), q(L, y1, -i), q(L, yr, -D / 2), q(0, yr, -D / 2), color);
    B.quad(t, q(L, yt, -D - 0.2), q(0, yt, -D - 0.2), q(0, y1, i - D), q(L, y1, i - D), color);
    B.quad(t, q(L, y1, i - D), q(0, y1, i - D), q(0, yr, -D / 2), q(L, yr, -D / 2), color);
    B.quad(wall, q(L, yt, 0), q(L, yt, -D), q(L, y1, i - D), q(L, y1, -i), wallColor);
    B.quad(wall, q(0, yt, -D), q(0, yt, 0), q(0, y1, -i), q(0, y1, i - D), wallColor);
    B.tri(wall, q(L, y1, -i), q(L, y1, i - D), q(L, yr, -D / 2), wallColor);
    B.tri(wall, q(0, y1, i - D), q(0, y1, -i), q(0, yr, -D / 2), wallColor);
  }

  walls(r, yb, y0, yt, color, mat = 'wall') {
    const { B } = this;
    const base = this.style.base ?? new THREE.Color(color).multiplyScalar(0.8).getHex(), low = this.style.base ? 'wall' : mat;
    for (const s of 'nsew') {
      const f = facade(r, s), q = f.p, L = f.len, ym = y0 + 3.55;
      B.quad(low, q(0, yb, 0), q(L, yb, 0), q(L, ym, 0), q(0, ym, 0), base, { low: 0.45 });
      B.quad(mat, q(0, ym, 0), q(L, ym, 0), q(L, yt, 0), q(0, yt, 0), color, { low: 0.86 });
    }
  }

  // sides = de väderstreck som syns från gatan, front = huvudfasaden.
  house(o) {
    const { B, style: S } = this, M = S.mat, { sides, front } = o, f = facade(o, front), L = f.len, D = f.depth;
    const color = o.color ?? pick(S.walls), floors = o.floors ?? S.floors + ((R() * 3) | 0);
    const mid = f.p(L / 2, 0, 0), y0 = heightAt(mid[0], mid[2]);
    const yb = Math.min(...[[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1]].map(([x, z]) => heightAt(x, z))) - 0.6;
    const yt = y0 + 3.75 + (floors - 1) * 2.95;
    this.walls(o, yb, y0, yt, color, M);

    const shop = o.shop && R() < 0.75 ? pick(S.shops) : null;
    for (const s of sides) {
      const g = facade(o, s), n = Math.max(1, Math.floor((g.len - 0.5) / 2.15)), st = g.len / n;
      const isFront = s === front, doorAt = isFront ? o.doorAt ?? (R() * n) | 0 : -1;
      fbox(B, 'wall', g, -0.02, g.len + 0.02, y0 + 3.5, y0 + 3.66, 0, 0.1, S.trim);
      fbox(B, 'wall', g, -0.05, g.len + 0.05, yt - 0.28, yt, 0, 0.26, S.trim);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * st, p = g.p(u, 0), gy = heightAt(p[0], p[2]);
        if (i === doorAt) this.door(g, u, pick(S.doors));
        else if (shop && isFront) {
          const w = Math.min(1.8, st - 0.35), c = g.p(u, gy + 1.65, 0.04);
          B.put('shop', c[0], c[1], c[2], g.rot, w, 2.0);
          B.put('frame', c[0], c[1], c[2], g.rot, w, 2.0, 0x4a4036);
        } else if (y0 + 1.2 - gy > 0.4) this.window(g, u, y0 + 1.2, 1.0, 1.5, S.frame);
        for (let k = 1; k < floors; k++) this.window(g, u, y0 + 4.4 + (k - 1) * 2.95, 1.0, k === floors - 1 ? 1.35 : 1.75, S.frame, true);
        if (i && R() < S.anchors) B.put('anchor', ...g.p(i * st, y0 + 6.7, 0.05), g.rot);
      }
      S.facade?.(B, g, y0, floors, yt, isFront);
      if (R() < (isFront ? 0.5 : 0.35)) {
        const u = R() < 0.5 ? 0.4 : g.len - 0.4, p = g.p(u, 0);
        this.lantern(g, u, heightAt(p[0], p[2]) + 3.0);
      }
    }
    if (shop) {
      const u = L / 2, p = f.p(u, 0), gy = heightAt(p[0], p[2]);
      this.sign(f, u, gy + 2.95, 0.14, Math.min(3.2, L - 1.2), 0.5, shop[0], shop[1]);
      if (R() < 0.6) this.hangingSign(f, R() < 0.5 ? 0.5 : L - 0.5, gy + 3.7, shop[0], shop[1]);
    }

    let yr;
    if (o.gable) yr = this.gableFront(f, yt, o);
    else if (R() < S.mansard && D > 9) { this.mansardRoof(f, yt, pick(S.metals), M, color); yr = yt + 4; this.dormers(f, yt + 0.5, -0.55, color, L); }
    else {
      const rise = D * (0.36 + R() * 0.08); yr = yt + rise;
      this.gableRoof(f, yt, yr, 'tile', pick(S.tiles), M, color);
      if (R() < S.dormers) this.dormers(f, yt + 0.9, -0.9, color, L);
    }
    for (let i = 0, n = 1 + (R() * 2 | 0); i < n; i++) {
      const u = o.gable ? L / 2 + (i ? 1 : -1) : 1 + R() * (L - 2), out = -D / 2 + (o.gable ? -i * 2 : R() < 0.5 ? 1 : -1);
      fbox(B, 'wall', f, u - 0.5, u + 0.5, yr - 2, yr + 0.9, out - 0.35, out + 0.35, S.chimney);
      fbox(B, 'plain', f, u - 0.58, u + 0.58, yr + 0.9, yr + 1.02, out - 0.43, out + 0.43, 0x3a3836);
    }
  }

  dormers(f, y, out, color, L) {
    const { B } = this, n = Math.max(1, Math.floor(L / 3.4)), st = L / n, h = 1.45, w = 0.62;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * st, q = f.p, r = h + 0.55, bk = out - 2.4;
      fbox(B, 'wall', f, u - w, u + w, y, y + h, bk, out, color);
      B.tri('wall', q(u - w, y + h, out), q(u + w, y + h, out), q(u, y + r, out), color);
      B.quad('metal', q(u - w - 0.12, y + h - 0.06, bk), q(u - w - 0.12, y + h - 0.06, out + 0.14), q(u, y + r + 0.05, out + 0.14), q(u, y + r + 0.05, bk), 0x33383a);
      B.quad('metal', q(u + w + 0.12, y + h - 0.06, out + 0.14), q(u + w + 0.12, y + h - 0.06, bk), q(u, y + r + 0.05, bk), q(u, y + r + 0.05, out + 0.14), 0x33383a);
      const p = q(u, y + 0.75, out + 0.02);
      B.put('pane', p[0], p[1], p[2], f.rot, 0.85, 1.15); B.put('frame', p[0], p[1], p[2], f.rot, 0.85, 1.15, 0xe9e0cd);
    }
  }

  // Svängd eller trappad gavel mot torget, som på husen vid Stortorget.
  gableFront(f, yt, o) {
    const { B } = this, L = f.len, D = f.depth, q = f.p, H = L * 0.72, yr = yt + H, c = pick(TILES);
    B.quad('tile', q(-0.1, yt, -D), q(-0.1, yt, -0.2), q(L / 2, yr, -0.2), q(L / 2, yr, -D), c);
    B.quad('tile', q(L + 0.1, yt, -0.2), q(L + 0.1, yt, -D), q(L / 2, yr, -D), q(L / 2, yr, -0.2), c);
    B.tri('wall', q(L, yt, -D), q(0, yt, -D), q(L / 2, yr, -D), o.color);
    const s = new THREE.Shape(), P = [];
    if (o.gable === 'step') {
      for (let i = 0, n = 5; i < n; i++) { const x = L / 2 * (1 - i / n), y = (i + 1) / n * (H + 0.5); P.push([x, y - (H + 0.5) / n], [x, y]); }
      s.moveTo(-L / 2, 0); P.forEach(([x, y]) => s.lineTo(-x, y)); [...P].reverse().forEach(([x, y]) => s.lineTo(x, y));
    } else {
      const a = L / 2, hh = H + 0.6;
      s.moveTo(-a, 0); s.lineTo(-a, 0.9); s.quadraticCurveTo(-a * 0.62, hh * 0.2, -a * 0.62, hh * 0.5); s.lineTo(-a * 0.5, hh * 0.5);
      s.quadraticCurveTo(-a * 0.3, hh * 0.62, -a * 0.3, hh * 0.85); s.quadraticCurveTo(0, hh * 1.15, a * 0.3, hh * 0.85);
      s.quadraticCurveTo(a * 0.3, hh * 0.62, a * 0.5, hh * 0.5); s.lineTo(a * 0.62, hh * 0.5);
      s.quadraticCurveTo(a * 0.62, hh * 0.2, a, 0.9); s.lineTo(a, 0);
    }
    const p = q(L / 2, yt, -0.35);
    for (const [k, out, z, colr] of [[1.035, -0.12, 0.3, 0xe6dcc6], [1, 0, 0.36, o.color]]) {  // ljus kant bakom gaveln
      const g = new THREE.ExtrudeGeometry(s, { depth: z, bevelEnabled: false, curveSegments: 8 }), b = q(L / 2, yt, -0.35 + out);
      B.geom('plain', g, colr, { x: b[0], y: b[1], z: b[2], ry: f.rot, sx: k, sy: k });
    }
    this.window(f, L / 2 - 1.1, yt + 0.7, 0.95, 1.5); this.window(f, L / 2 + 1.1, yt + 0.7, 0.95, 1.5);
    this.window(f, L / 2, yt + H * 0.52, 0.85, 1.2);
    if (o.gable === 'curve') B.geom('plain', new THREE.SphereGeometry(0.28, 10, 8), 0xe6dcc6, { x: p[0], y: yr + 1.1, z: p[2] });
    return yr;
  }

  // Ett kvarter: rader av hus, rygg mot rygg om det är djupt nog.
  block(x0, x1, z0, z1, opt = {}) {
    const deep = x1 - x0 > 13, cols = deep ? [[x0, (x0 + x1) / 2, 'w'], [(x0 + x1) / 2, x1, 'e']] : [[x0, x1, opt.front ?? 'e']];
    for (const [a, b, front] of cols) {
      const n = Math.max(1, Math.round((z1 - z0) / 9.5)), cuts = [z0];
      for (let i = 1; i < n; i++) cuts.push(z0 + (z1 - z0) * (i + (R() - 0.5) * 0.35) / n);
      cuts.push(z1);
      let last;
      for (let i = 0; i < n; i++) {
        let sides = deep ? front : 'ew'; if (i === 0) sides += 'n'; if (i === n - 1) sides += 's';
        let color; do color = pick(this.style.walls); while (color === last && this.style.walls.length > 1); last = color;
        this.house({ x0: a, x1: b, z0: cuts[i], z1: cuts[i + 1], sides, front, color, shop: opt.shops?.includes(front), floors: opt.floors && opt.floors + (R() * 2 | 0) });
      }
    }
    this.B.solid(x0, x1, z0, z1);
  }

  build() {
    const { B } = this;
    // Väster om Västerlånggatan
    for (const [a, b] of [[-146, -118], [-114.5, -86], [-82, -51], [-47.5, -16], [-12.5, 18], [21, 50], [53, 81], [84.5, 113], [116, 147]]) this.block(-84, -61, a, b, { shops: 'e' });
    // Mellan Västerlånggatan och Prästgatan
    for (const [a, b] of [[-66, -44], [-40, -20], [-17, 20], [23, 47], [50, 84], [85.7, 108], [111, 133]]) this.block(-56, -40, a, b, { shops: 'w', floors: 3 });
    this.block(-36, -24, -40, -20, { floors: 3 });
    for (const [a, b] of [[23, 46], [50, 84], [88, 108]]) this.block(-36, -24, a, b, { front: 'w', floors: 3 });
    // Söder om Stortorget: huvudfasaden vetter mot torget
    this.row('n', -20.5, -2, 20, 31); this.row('n', 1.8, 24, 20, 31);
    this.block(-20.5, -2, 31, 46); this.block(1.8, 24, 31, 46);
    this.block(-20.5, -2, 50, 84); this.block(-20.5, -2, 88, 108); this.block(1.8, 24, 88, 108);
    // Öster om torget
    this.block(24, 56, -42, -6, { shops: 'e', floors: 3 }); this.block(24, 56, 0, 20, { shops: 'e', floors: 3 });
    this.block(27.5, 56, 23.5, 46, { shops: 'e' }); this.block(27.5, 56, 88, 109, { shops: 'e' });
    this.block(38, 56, 112, 133);
    // Skeppsbroraden
    for (const [a, b] of [[-66, -44], [-41, -14], [-10.5, 14], [17, 40], [43, 70], [73, 98], [101, 133]]) this.block(62, 84, a, b, { shops: 'w', floors: 4 });
    // Söder om Järntorget
    this.row('n', -56, -22, 136, 147, true); this.row('n', -18, 18, 136, 147, true); this.row('n', 22, 56, 136, 147, true); this.row('s', 62, 84, 136, 147, true);
    this.famousHouses(); this.ground(); this.trotzig(); this.streetSigns(); this.props();
  }

  row(front, x0, x1, z0, z1, free = false) {
    const n = Math.max(1, Math.round((x1 - x0) / 9.5)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) this.house({
      x0: x0 + i * w, x1: x0 + (i + 1) * w, z0, z1, front, shop: true, floors: this.style.floors + (R() * 2 | 0),
      sides: (free ? 'ns' : front) + (i === 0 ? 'w' : '') + (i === n - 1 ? 'e' : ''),
    });
    this.B.solid(x0, x1, z0, z1);
  }

  // De berömda färgglada husen på Stortorgets västra sida.
  famousHouses() {
    const list = [[-17, -8, 0x9aa58a, 4], [-8, 1.2, 0xc9812f, 4, 'curve'], [1.2, 10.8, 0x9c2f22, 4, 'curve'], [10.8, 20, 0xdcb765, 4, 'step']];
    list.forEach(([z0, z1, color, floors, gable], i) => {
      this.house({ x0: -36, x1: -24, z0, z1, front: 'e', sides: 'ew' + (i === 0 ? 'n' : '') + (i === 3 ? 's' : ''), color, floors, gable, shop: i !== 2, doorAt: i === 2 ? 1 : undefined });
      if (i !== 2) return;
      // Schantzska huset: vita stenar runt fönstren och en praktfull sandstensportal
      const f = facade({ x0: -36, x1: -24, z0, z1 }, 'e'), n = Math.floor((f.len - 0.5) / 2.15), st = f.len / n, du = 1.5 * st;
      for (let k = 1; k < floors; k++) for (let j = 0; j < n; j++) {
        const u = (j + 0.5) * st, y = 6 + 4.4 + (k - 1) * 2.95, h = k === floors - 1 ? 1.35 : 1.75;
        for (const s of [-1, 1]) for (const t of [0.08, 0.5, 0.92]) fbox(this.B, 'plain', f, u + s * 0.72 - 0.15, u + s * 0.72 + 0.15, y + h * t - 0.16, y + h * t + 0.16, 0, 0.09, 0xefe6d2);
      }
      for (const s of [-1, 1]) fbox(this.B, 'stone', f, du + s * 1.02 - 0.2, du + s * 1.02 + 0.2, 5.8, 9.1, 0, 0.45, 0xd8c7a2);
      fbox(this.B, 'stone', f, du - 1.4, du + 1.4, 9.1, 9.5, 0, 0.6, 0xd8c7a2);
    });
    this.B.solid(-36, -24, -17, 20);
  }

  ground() {
    const { x0, x1, z0, z1 } = BOUNDS, B = this.B, g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 107, 160);
    g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); p.setY(i, heightAt(x, z)); uv.setXY(i, x, z);
      const s = 0.78 + noise(x / 9 + 50, z / 9 + 50) * 0.34 + noise(x / 2.5 + 90, z / 2.5 + 90) * 0.14, quay = x > 85 || x < -85 ? 1.12 : 1;
      c.set([s * quay, s * quay * 0.97, s * quay * 0.93], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    this.groundGeometry = g;
    // Kajkanter i granit med pollare
    const K = 0xa39d94;
    B.box('stone', x1 - 1, x1 + 0.4, -9, 0.18, z0 - 0.4, z1 + 0.4, K); B.box('stone', x0 - 0.4, x0 + 1, -9, 0.18, z0 - 0.4, z1 + 0.4, K);
    B.box('stone', x0, x1, -9, 0.18, z0 - 0.4, z0 + 1, K); B.box('stone', x0, x1, -9, 0.18, z1 - 1, z1 + 0.4, K);
    for (let z = z0 + 8; z < z1; z += 14) for (const x of [x1 - 2, x0 + 2]) {
      B.cyl('plain', x, 0, z, 0.24, 0.6, 0x2a2c2d, 10, 0.17); B.cyl('plain', x, 0.6, z, 0.27, 0.12, 0x2a2c2d, 10);
      B.solid(x - 0.25, x + 0.25, z - 0.25, z + 0.25, -1, 0.72);
    }
  }

  // Mårten Trotzigs gränd, stadens smalaste gränd, med trappsteg.
  trotzig() {
    const n = 18, w = 16 / n;
    for (let i = 0; i < n; i++) {
      const x = -56 + i * w, y = heightAt(x + w / 2, 84.85);
      this.B.box('stone', x, x + w + 0.05, y - 0.9, y + 0.06, 84, 85.7, 0xb3aca0);
    }
  }

  streetSigns() {
    const blue = '#16365c', put = (r, side, u, t) => {
      const f = facade({ x0: r[0], x1: r[1], z0: r[2], z1: r[3] }, side), p = f.p(u, 0), L = Math.max(1.3, t.length * 0.115);
      this.sign(f, u, heightAt(p[0], p[2]) + 3.0, 0.13, L, 0.34, t, blue, '#ffffff');
    };
    put([-21, 21, -40, -18], 's', 2.6, 'Stortorget'); put([24, 56, 0, 20], 'w', 18.4, 'Köpmangatan'); put([24, 56, -42, -6], 's', 2, 'Köpmangatan');
    put([-56, -40, 50, 84], 'w', 32, 'Mårten Trotzigs gränd'); put([-56, -40, 85.7, 108], 'e', 21, 'Mårten Trotzigs gränd');
    for (const z of [[-82, -51], [-12.5, 18], [53, 81]]) put([-84, -61, ...z], 'e', 2, 'Västerlånggatan');
    put([-56, -40, 111, 133], 'w', 2, 'Västerlånggatan');
    for (const z of [[-41, -14], [17, 40], [73, 98]]) { put([62, 84, ...z], 'w', 2, 'Österlånggatan'); put([62, 84, ...z], 'e', 2, 'Skeppsbron'); }
    put([-36, -24, 23, 46], 'w', 2, 'Prästgatan'); put([1.8, 24, 31, 46], 'w', 12, 'Svartmangatan');
    put([-84, -61, -12.5, 18], 'w', 3, 'Munkbron'); put([1.8, 24, 88, 108], 's', 3, 'Järntorget'); put([62, 84, -66, -44], 'n', 3, 'Slottsbacken');
  }

  // ---- Lösa föremål. De flesta går att ta skydd bakom. ----
  bench(x, z, alongX = true) {
    const { B } = this, y = heightAt(x, z), [a, b] = alongX ? [0.9, 0.25] : [0.25, 0.9];
    for (const s of [-0.75, 0.75]) { const cx = x + (alongX ? s : 0), cz = z + (alongX ? 0 : s); B.box('plain', cx - 0.06, cx + 0.06, y, y + 0.42, cz - 0.06, cz + 0.06, 0x26292a); }
    B.box('plain', x - a, x + a, y + 0.42, y + 0.5, z - b, z + b, 0x6e4a2c);
    B.solid(x - a, x + a, z - b, z + b, y - 1, y + 0.5);
  }
  planter(x, z, w = 1.5) {
    const { B } = this, y = heightAt(x, z), h = w / 2;
    B.box('stone', x - h, x + h, y - 0.3, y + 0.75, z - h, z + h, 0xb7afa2); B.box('plain', x - h + 0.1, x + h - 0.1, y + 0.75, y + 0.78, z - h + 0.1, z + h - 0.1, 0x3b2d20);
    B.put('bush', x, y + 1.15, z, R() * 6, w * 0.62, 0.62, 0x5d7d3c, w * 0.62);
    for (let i = 0; i < 14; i++) B.geom('plain', new THREE.IcosahedronGeometry(0.07, 0), pick([0xd6402f, 0xf0c23c, 0xe8e4dc]), { x: x + (R() - 0.5) * w * 0.9, y: y + 1.35 + R() * 0.3, z: z + (R() - 0.5) * w * 0.9 });
    B.solid(x - h, x + h, z - h, z + h, y - 1, y + 1.3);
  }
  crates(x, z) {
    const { B } = this, y = heightAt(x, z);
    for (const [dx, dy, dz, s] of [[0, 0, 0, 1.1], [1.15, 0, 0.1, 0.95], [0.1, 1.1, 0, 0.85]]) {
      const a = x + dx, b = y + dy, c = z + dz, h = s / 2;
      B.box('plain', a - h, a + h, b, b + s, c - h, c + h, 0x8d6a42);
      for (const t of [0, s - 0.12]) B.box('plain', a - h - 0.03, a + h + 0.03, b + t, b + t + 0.12, c - h - 0.03, c + h + 0.03, 0x6a4c2c);
      B.solid(a - h, a + h, c - h, c + h, b - (dy ? 0 : 1), b + s);
    }
  }
  cafe(x, z, color) {
    const { B } = this, y = heightAt(x, z);
    B.cyl('plain', x, y, z, 0.03, 2.7, 0x5d4730, 6); B.cyl('plain', x, y, z, 0.3, 0.08, 0x333333, 12);
    B.geom('fabric', new THREE.ConeGeometry(1.75, 0.65, 8, 1, true), color, { x, y: y + 2.6, z });
    B.cyl('plain', x, y + 0.72, z, 0.48, 0.04, 0xe8e1d2, 14);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + x, cx = x + Math.cos(a) * 0.85, cz = z + Math.sin(a) * 0.85;
      B.box('plain', cx - 0.2, cx + 0.2, y + 0.42, y + 0.47, cz - 0.2, cz + 0.2, 0x7b5432);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box('plain', cx + sx * 0.17 - 0.02, cx + sx * 0.17 + 0.02, y, y + 0.42, cz + sz * 0.17 - 0.02, cz + sz * 0.17 + 0.02, 0x33281c);
      const bx = cx + Math.cos(a) * 0.19, bz = cz + Math.sin(a) * 0.19; B.geom('plain', new THREE.BoxGeometry(0.04, 0.42, 0.4), 0x7b5432, { x: bx, y: y + 0.68, z: bz, ry: -a });
    }
    B.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, y - 1, y + 0.76);
  }
  tree(x, z, s = 1, y = heightAt(x, z)) {
    const { B } = this;
    B.cyl('plain', x, y - 0.3, z, 0.26 * s, 3.6 * s, 0x4f4032, 8, 0.17 * s);
    for (const [dx, dy, dz, r] of [[0, 5.1, 0, 2.2], [1.2, 4.2, 0.5, 1.6], [-1.1, 4.4, -0.6, 1.7], [0.2, 4.1, -1.2, 1.5], [-0.3, 4.3, 1.3, 1.5]])
      B.put('bush', x + dx * s, y + dy * s, z + dz * s, R() * 6, r * s, r * s * 0.9, pick(this.style.leaves), r * s);
  }
  cannon(x, z) {
    const { B } = this, y = heightAt(x, z);
    B.cyl('plain', x, y - 0.1, z, 0.2, 2.1, 0x27302c, 14, 0.14, { rx: 1.45, y: y + 0.85 });
    for (const s of [-0.42, 0.42]) B.cyl('plain', x, 0, z, 0.5, 0.1, 0x5a3d25, 16, 0.5, { rz: Math.PI / 2, x: x + s, y: y + 0.5 });
    B.box('plain', x - 0.34, x + 0.34, y + 0.4, y + 0.62, z - 1.3, z + 0.5, 0x5a3d25);
    B.solid(x - 0.5, x + 0.5, z - 1.2, z + 0.9, y - 1, y + 1);
  }

  props() {
    for (const [x, z, c] of [[-20.5, -13, 0xe9dfc8], [-20.5, -9, 0xe9dfc8], [-20.5, -4.5, 0xb9472f], [-20.5, 14, 0x3f6250], [-20.5, 17.5, 0x3f6250], [20.5, 5, 0xe9dfc8], [20.5, 9, 0xe9dfc8], [20.5, 13, 0xe9dfc8]]) this.cafe(x, z, c);
    for (const [x, z] of [[-10, 10], [10, 10], [-10, -8], [11, -7]]) this.planter(x, z, 1.7);
    for (const [x, z] of [[-4.5, 8], [4.5, 8]]) this.bench(x, z);
    this.bench(-7, 1, false); this.bench(7, 1, false);
    for (const [x, z] of [[17, -14.5], [-15, 16.5], [89, -30], [91, 22], [89, 78], [98, 120], [-90, -60], [-92, 12], [-90, 92], [-30, 121], [26, 125], [-2, -156], [50, -157]]) this.crates(x, z);
    for (const [x, z] of [[-12, 116], [12, 116], [-12, 128], [12, 128]]) this.planter(x, z);
    for (const x of [-8, 0, 8]) this.cafe(x, 111.5, 0xb9472f);
    for (const x of [-34, -27, 52, 59]) this.cannon(x, -92);
    for (const [x, z] of [[8, 54], [24, 54], [40, 54], [52, 56], [8, 82], [24, 83], [40, 82], [52, 80]]) this.tree(x, z, 0.9 + R() * 0.25);
    for (const z of [58, 79]) this.bench(30, z);
    for (let z = -140; z < 150; z += 22) { this.tree(-96, z, 1); this.lamppost(-89, z + 11); this.lamppost(88, z + 11); if (z % 44) this.planter(92, z, 1.6); }
    for (const x of [-20, 10, 70]) this.lamppost(x, -72);
    for (const x of [-18, 18]) for (const z of [-12, 15]) this.lamppost(x * 0.92, z);
  }
  lamppost(x, z) {
    const { B } = this, y = heightAt(x, z), K = 0x1d2422;
    B.cyl('plain', x, y, z, 0.17, 0.7, K, 8, 0.1); B.cyl('plain', x, y + 0.7, z, 0.06, 2.7, K, 8, 0.045);
    B.cyl('glow', x, y + 3.45, z, 0.13, 0.5, 0xffe0ac, 6, 0.2); B.cyl('plain', x, y + 3.95, z, 0.26, 0.2, K, 6, 0.04); B.cyl('plain', x, y + 3.38, z, 0.15, 0.07, K, 6);
    B.solid(x - 0.14, x + 0.14, z - 0.14, z + 0.14, y - 1, y + 4);
  }
}

