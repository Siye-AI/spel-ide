// Skydd ute på gatorna: låga murar, hörn, sandsäckar, betongblock och väggar med skottglugg.
// Platserna väljs automatiskt där det är fritt runt om, så att vägarna aldrig blockeras.
import { BOUNDS as E, ID, SITE, heightAt } from './site.js';
import { barrier } from './props.js';
import { rng } from './textures.js';

const STYLE = { stockholm: ['stone', 0xb5ab9a], paris: ['stone', 0xd8caa8], rome: ['brick', 0xb98a62], london: ['brick', 0x9a6a50], newyork: ['plain', 0xa3a29c], tokyo: ['plain', 0xa9a7a4] };
const [WALL, COLOR] = STYLE[ID], CAP = 0xcfc7b6, BAGS = [0xa8966c, 0x9c8a60, 0xb3a27a, 0x8f8058];
const LOW = 1.12, TALL = 2.4;

// u går längs muren och v tvärs över. box = [material, u0, u1, y0, y1, v0, v1, färg]
const wall = (u0, u1, v0, v1) => [[WALL, u0, u1, -0.4, LOW - 0.1, v0, v1, COLOR], ['plain', u0 - 0.05, u1 + 0.05, LOW - 0.1, LOW, v0 - 0.05, v1 + 0.05, CAP]];
const KINDS = {
  low: { size: [-1.9, 1.9, -0.3, 0.3], boxes: wall(-1.8, 1.8, -0.2, 0.2), solids: [[-1.8, 1.8, -0.2, 0.2, LOW]] },
  corner: { size: [-1.8, 1.8, -0.3, 2.2], boxes: [...wall(-1.7, 1.7, -0.2, 0.2), ...wall(-1.7, -1.3, 0.2, 2.1)], solids: [[-1.7, 1.7, -0.2, 0.2, LOW], [-1.7, -1.3, 0.2, 2.1, LOW]] },
  gap: {                                               // skjut genom gluggen i mitten
    size: [-2.1, 2.1, -0.35, 0.35],
    boxes: [[WALL, -2, 2, -0.4, 1.2, -0.22, 0.22, COLOR], [WALL, -2, -0.75, 1.2, 1.85, -0.22, 0.22, COLOR], [WALL, 0.75, 2, 1.2, 1.85, -0.22, 0.22, COLOR], [WALL, -2, 2, 1.85, TALL - 0.12, -0.22, 0.22, COLOR],
      ['plain', -2.06, 2.06, TALL - 0.12, TALL, -0.28, 0.28, CAP], ['plain', -0.8, 0.8, 1.14, 1.2, -0.27, 0.27, CAP]],
    solids: [[-2, 2, -0.22, 0.22, 1.2], [-2, -0.75, -0.22, 0.22, TALL, 1.2], [0.75, 2, -0.22, 0.22, TALL, 1.2], [-2, 2, -0.22, 0.22, TALL, 1.85]],
  },
  bags: { size: [-1.9, 1.9, -0.3, 1.5], bags: [[-1.75, 1.75, 0, 0], [-1.6, -1.6, 0.42, 1.3], [1.6, 1.6, 0.42, 1.3]], solids: [[-1.8, 1.8, -0.2, 0.2, LOW], [-1.8, -1.4, 0.2, 1.4, LOW], [1.4, 1.8, 0.2, 1.4, LOW]] },
  blocks: { size: [-2.8, 2.8, -0.4, 0.4], boxes: [['plain', -0.7, 0.7, -0.4, 2.3, -0.14, 0.14, 0xaaa8a2], ['plain', -0.7, 0.7, -0.4, 0.22, -0.36, 0.36, 0xa09e98]], solids: [[-0.7, 0.7, -0.2, 0.2, 2.3]], barriers: [-1.75, 1.75] },
};
const ORDER = ['bags', 'low', 'gap', 'corner', 'blocks', 'bags', 'gap', 'low'];

export function placeCover(B) {
  const R = rng(4711), city = [...B.solids], done = [], keep = [[...SITE.spawn.slice(0, 2), 3.5], ...SITE.crates.map((p) => [...p, 2.4]), ...SITE.vests.map((p) => [...p, 2.4])];
  for (const [a, b] of SITE.shots) for (let t = 0; t <= 1; t += 0.1) if (a[1] + (b[1] - a[1]) * t < 4.5) keep.push([a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, 2.8]);   // menyns kamera ska inte åka genom murar
  const rect = ([u0, u1, v0, v1], x, z, along, f) => { const u = [u0, u1], v = [v0 * f, v1 * f].sort((a, b) => a - b); return along === 'x' ? [x + u[0], x + u[1], z + v[0], z + v[1]] : [x + v[0], x + v[1], z + u[0], z + u[1]]; };
  const hits = ([x0, x1, z0, z1], m) => city.some((s) => s.y1 > heightAt((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2) + 0.15 && s.x1 > x0 - m && s.x0 < x1 + m && s.z1 > z0 - m && s.z0 < z1 + m);
  const inside = ([x0, x1, z0, z1], m) => x0 - m > E.x0 && x1 + m < E.x1 && z0 - m > E.z0 && z1 + m < E.z1;
  const near = (x, z, gap) => done.some(([a, b]) => Math.hypot(a - x, b - z) < gap) || keep.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 1.5);
  const ground = ([x0, x1, z0, z1]) => { const h = [heightAt(x0, z0), heightAt(x1, z0), heightAt(x0, z1), heightAt(x1, z1)], lo = Math.min(...h); return Math.max(...h) - lo < 0.3 ? lo : null; };

  const put = (kind, x, z, along, f, y) => {
    const at = (b) => rect(b, x, z, along, f);
    for (const [mat, u0, u1, y0, y1, v0, v1, c] of kind.boxes ?? []) { const [a, b, d, e] = at([u0, u1, v0, v1]); B.box(mat, a, b, y + y0, y + y1, d, e, c); }
    for (const [u0, u1, v0, v1, top, bottom] of kind.solids) { const [a, b, d, e] = at([u0, u1, v0, v1]); B.solid(a, b, d, e, bottom === undefined ? y - 1 : y + bottom, y + top); }
    for (const u of kind.barriers ?? []) along === 'x' ? barrier(B, x + u, z, 'x', 2) : barrier(B, x, z + u, 'z', 2);
    for (const [u0, u1, v0, v1] of kind.bags ?? []) {
      const side = u0 === u1, L = side ? v1 - v0 : u1 - u0, n = Math.max(2, Math.round(L / 0.58));
      for (let row = 0; row < 6; row++) for (let i = 0; i < n - row % 2; i++) {
        const t = ((i + 0.5 + (row % 2) * 0.5) / n) * L, u = side ? u0 : u0 + t, v = (side ? v0 + t : v0) * f, turn = side !== (along === 'z');
        B.put('bag', along === 'x' ? x + u : x + v, y + 0.1 + row * 0.185, along === 'x' ? z + v : z + u, (turn ? Math.PI / 2 : 0) + (R() - 0.5) * 0.16, 0.63, 0.23, BAGS[(R() * 4) | 0], 0.4);
      }
    }
    done.push([x, z]);
  };

  // Fristående skydd på torg och breda gator. Minst 1,5 meter fritt åt alla håll.
  for (let i = 0, n = 0; i < 9000 && n < 64; i++) {
    const x = E.x0 + R() * (E.x1 - E.x0), z = E.z0 + R() * (E.z1 - E.z0), along = R() < 0.5 ? 'x' : 'z', f = R() < 0.5 ? 1 : -1, kind = KINDS[ORDER[n % ORDER.length]], r = rect(kind.size, x, z, along, f);
    if (near(x, z, 10.5) || !inside(r, 2) || hits(r, 1.5)) continue;
    const y = ground(r); if (y === null) continue;
    put(kind, x, z, along, f, y); n++;
  }
  // Murar som sticker ut från husen i smala gränder. Minst 1,9 meter lämnas fria.
  const tall = (x, z, d) => city.some((s) => s.y1 > heightAt(x, z) + 3 && x + d[0] > s.x0 && x + d[0] < s.x1 && z + d[1] > s.z0 && z + d[1] < s.z1);
  for (let i = 0, n = 0; i < 6000 && n < 34; i++) {
    const x = E.x0 + R() * (E.x1 - E.x0), z = E.z0 + R() * (E.z1 - E.z0); if (near(x, z, 11) || tall(x, z, [0, 0])) continue;
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      let a = 0, b = 0; while (a < 6 && !tall(x, z, [-dx * a, -dz * a])) a += 0.1; while (b < 6 && !tall(x, z, [dx * b, dz * b])) b += 0.1;
      const w = a + b; if (w < 3.4 || w > 6.5) continue;
      const len = Math.min(w - 1.9, w * 0.5), s = R() < 0.5 ? -1 : 1, from = s < 0 ? -a : b, p = [from, from - s * len].sort((q, k) => q - k);
      const r = dx ? [x + p[0], x + p[1], z - 0.2, z + 0.2] : [x - 0.2, x + 0.2, z + p[0], z + p[1]], free = dx ? [x - a + 0.2, x + b - 0.2, z - 1.6, z + 1.6] : [x - 1.6, x + 1.6, z - a + 0.2, z + b - 0.2];
      const y = ground(r); if (y === null || !inside(r, 2) || hits(free, 0)) continue;
      const h = R() < 0.5 ? 2.2 : LOW; B.box(WALL, r[0], r[1], y - 0.4, y + h - 0.1, r[2], r[3], COLOR); B.box('plain', r[0] - 0.05, r[1] + 0.05, y + h - 0.1, y + h, r[2] - 0.05, r[3] + 0.05, CAP);
      B.solid(...r, y - 1, y + h); done.push([x, z]); n++; break;
    }
  }
  return done;
}
