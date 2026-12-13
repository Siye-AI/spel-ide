// Frågor om världen: krockar, fri sikt, vad en kula träffar och vägen till spelaren.
import * as THREE from 'three';
import { SITE, BOUNDS, WATER, heightAt } from './site.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GLASS = new Set(['pane', 'archpane', 'shop', 'glass', 'poster', 'neon']);
const STEP = 0.35;

export class World {
  constructor(solids, meshes) {
    this.solids = solids;
    this.targets = meshes.map(({ mesh, kind }) => {
      if (mesh.isInstancedMesh) mesh.computeBoundingBox(); else mesh.geometry.computeBoundingBox();
      mesh.updateMatrixWorld(true);
      return { mesh, box: mesh.boundingBox ?? mesh.geometry.boundingBox, surface: GLASS.has(kind) ? 'glass' : ['metal', 'gold', 'gloss', 'lattice'].includes(kind) ? 'metal' : kind === 'bush' ? 'leaf' : 'stone' };
    });
    this.caster = new THREE.Raycaster();
    this.ray = new THREE.Ray();
    this.v = new THREE.Vector3();
  }

  // Skjut ut en figur ur alla hinder som är för höga att kliva upp på.
  collide(p, radius, body) {
    for (let pass = 0; pass < 2; pass++) for (const s of this.solids) {
      if (p.y >= s.y1 - STEP || p.y + body <= s.y0) continue;
      const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1);
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      if (d2 > 1e-9) { const k = radius / Math.sqrt(d2); p.x = cx + dx * k; p.z = cz + dz * k; continue; }
      const w = p.x - s.x0, e = s.x1 - p.x, n = p.z - s.z0, o = s.z1 - p.z, m = Math.min(w, e, n, o);
      if (m === w) p.x = s.x0 - radius; else if (m === e) p.x = s.x1 + radius;
      else if (m === n) p.z = s.z0 - radius; else p.z = s.z1 + radius;
    }
    p.x = clamp(p.x, BOUNDS.x0 + 1, BOUNDS.x1 - 1);
    p.z = clamp(p.z, BOUNDS.z0 + 1, BOUNDS.z1 - 1);
  }

  floor(p) {
    const m = 0.2;
    let y = heightAt(p.x, p.z);
    for (const s of this.solids)
      if (s.y1 > y && s.y1 <= p.y + STEP && p.x > s.x0 - m && p.x < s.x1 + m && p.z > s.z0 - m && p.z < s.z1 + m) y = s.y1;
    return y;
  }

  // Avstånd till första hinder längs en stråle, med enkla lådor. top = högsta hushöjd att räkna med.
  solidDistance(o, d, max, top = 100) {
    let best = max;
    for (const s of this.solids) {
      let t0 = 0, t1 = best;
      for (const [p, q, a, b] of [[o.x, d.x, s.x0, s.x1], [o.y, d.y, s.y0, Math.min(s.y1, top)], [o.z, d.z, s.z0, s.z1]]) {
        if (Math.abs(q) < 1e-7) { if (p < a || p > b) { t1 = -1; break; } continue; }
        let u = (a - p) / q, v = (b - p) / q;
        if (u > v) [u, v] = [v, u];
        if (u > t0) t0 = u;
        if (v < t1) t1 = v;
        if (t0 > t1) break;
      }
      if (t0 <= t1) best = t0;
    }
    return best;
  }

  clear(a, b) {
    const d = this.v.subVectors(b, a), l = d.length();
    return this.solidDistance(a, d.divideScalar(l), l) >= l - 0.01;
  }

  ground(o, d, max) {
    const below = (t) => {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      const land = x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1;
      return y < (land ? heightAt(x, z) : WATER) ? (land || !SITE.water ? 'stone' : 'water') : null;
    };
    for (let t = 0.5; t < max; t += 0.5) {
      const s = below(t);
      if (!s) continue;
      let a = t - 0.5, b = t;
      for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (below(m)) b = m; else a = m; }
      return { dist: b, surface: s };
    }
    return null;
  }

  // Exakt träff mot det som syns på skärmen.
  raycast(o, d, max = 320) {
    const { ray, v } = this, g = this.ground(o, d, max);
    ray.set(o, d);
    let best = g?.dist ?? max, surface = g?.surface, normal = new THREE.Vector3(0, 1, 0);
    const near = [];
    for (const t of this.targets) {
      if (t.box.containsPoint(o)) near.push([0, t]);
      else if (ray.intersectBox(t.box, v)) near.push([v.distanceTo(o), t]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [entry, t] of near) {
      if (entry > best) break;
      if (t.mesh.isInstancedMesh) {
        this.caster.set(o, d); this.caster.far = best;
        const h = this.caster.intersectObject(t.mesh, false)[0];
        if (h && h.distance < best) {
          best = h.distance; surface = t.surface;
          const m = new THREE.Matrix4(); t.mesh.getMatrixAt(h.instanceId, m);
          normal = h.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m)).normalize();
        }
      } else {
        const h = hitTriangles(t.mesh.geometry.attributes, o, d, best);
        if (h) { best = h.dist; normal = h.normal; surface = t.surface; }
      }
    }
    if (!surface) return null;
    if (normal.dot(d) > 0) normal.negate();
    return { dist: best, normal, surface, point: o.clone().addScaledVector(d, best) };
  }
}

// Möller–Trumbore direkt på talen, mycket snabbare än Three.js allmänna metod.
function hitTriangles(attr, o, d, max) {
  const p = attr.position.array;
  let best = max, at = -1;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i], ay = p[i + 1], az = p[i + 2];
    const e1x = p[i + 3] - ax, e1y = p[i + 4] - ay, e1z = p[i + 5] - az, e2x = p[i + 6] - ax, e2y = p[i + 7] - ay, e2z = p[i + 8] - az;
    const hx = d.y * e2z - d.z * e2y, hy = d.z * e2x - d.x * e2z, hz = d.x * e2y - d.y * e2x;
    const det = e1x * hx + e1y * hy + e1z * hz;
    if (det > -1e-9 && det < 1e-9) continue;
    const f = 1 / det, sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = f * (sx * hx + sy * hy + sz * hz);
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d.x * qx + d.y * qy + d.z * qz);
    if (v < 0 || u + v > 1) continue;
    const t = f * (e2x * qx + e2y * qy + e2z * qz);
    if (t > 0.01 && t < best) { best = t; at = i; }
  }
  return at < 0 ? null : { dist: best, normal: new THREE.Vector3().fromArray(attr.normal.array, at) };
}

// Rutnät på 1 meter där varje ruta vet avståndet till spelaren. Fienderna följer det nedåt.
const W = BOUNDS.x1 - BOUNDS.x0, H = BOUNDS.z1 - BOUNDS.z0, FAR = 1e9, REACH = 1300;
const NEXT = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];

export class Nav {
  constructor(solids) {
    this.blocked = new Uint8Array(W * H);
    this.dist = new Int32Array(W * H).fill(FAR);
    const m = 0.42;
    for (const s of solids) {
      const y = heightAt((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2);
      if (s.y1 < y + STEP) continue;
      for (let j = Math.max(0, Math.floor(s.z0 - m - BOUNDS.z0)); j <= Math.min(H - 1, s.z1 + m - BOUNDS.z0); j++)
        for (let i = Math.max(0, Math.floor(s.x0 - m - BOUNDS.x0)); i <= Math.min(W - 1, s.x1 + m - BOUNDS.x0); i++) {
          const x = BOUNDS.x0 + i + 0.5, z = BOUNDS.z0 + j + 0.5;
          if (x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m) this.blocked[j * W + i] = 1;
        }
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (i < 2 || j < 2 || i > W - 3 || j > H - 3) this.blocked[j * W + i] = 1;
    this.width = W; this.height = H;
  }

  cell(x, z) { return clamp(Math.floor(z - BOUNDS.z0), 0, H - 1) * W + clamp(Math.floor(x - BOUNDS.x0), 0, W - 1); }
  at(x, z) { return this.dist[this.cell(x, z)]; }

  update(px, pz) {                                     // Dijkstra med hinkar: kostnad 10 rakt, 14 diagonalt
    const { dist, blocked } = this, q = Array.from({ length: 15 }, () => []);
    dist.fill(FAR);
    const ci = Math.floor(px - BOUNDS.x0), cj = Math.floor(pz - BOUNDS.z0);
    let left = 0;
    for (let r = 0; r <= 3 && !left; r++)              // står spelaren på en låda börjar vi i rutorna bredvid
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        const c = j * W + i;
        if (i >= 0 && j >= 0 && i < W && j < H && !blocked[c]) { dist[c] = 0; q[0].push(c); left++; }
      }
    for (let d = 0; left && d < REACH; d++) {
      const b = q[d % 15];
      for (let k = 0; k < b.length; k++) {
        const c = b[k]; left--;
        if (dist[c] !== d) continue;
        for (const [dx, dz, w] of NEXT) {
          const n = c + dx + dz * W;
          if (blocked[n] || dist[n] <= d + w || (w === 14 && (blocked[c + dx] || blocked[c + dz * W]))) continue;
          dist[n] = d + w; q[(d + w) % 15].push(n); left++;
        }
      }
      b.length = 0;
    }
  }

  next(c) {
    const { dist, blocked } = this;
    let best = c, v = blocked[c] ? FAR : dist[c];
    for (const [dx, dz, w] of NEXT) {
      const n = c + dx + dz * W;
      if (n < 0 || n >= W * H || blocked[n] || dist[n] >= v) continue;
      if (w === 14 && !blocked[c] && (blocked[c + dx] || blocked[c + dz * W])) continue;
      best = n; v = dist[n];
    }
    return best;
  }

  // Riktning mot spelaren längs gatorna, två rutor framåt för mjukare svängar.
  direction(x, z, out) {
    const c = this.cell(x, z), n = this.blocked[c] ? this.next(c) : this.next(this.next(c));
    out.set(BOUNDS.x0 + (n % W) + 0.5 - x, 0, BOUNDS.z0 + Math.floor(n / W) + 0.5 - z);
    return n === c ? out.set(0, 0, 0) : out.normalize();
  }

  // Slumpad plats på lagom gångavstånd (meter) som uppfyller villkoret.
  spot(min, max, ok) {
    for (let k = 0; k < 900; k++) {
      const c = (Math.random() * W * H) | 0, d = this.dist[c] / 10;
      if (this.blocked[c] || d < min || d > max) continue;
      const x = BOUNDS.x0 + (c % W) + 0.5, z = BOUNDS.z0 + Math.floor(c / W) + 0.5;
      if (ok(x, z)) return [x, z];
    }
    return null;
  }
}
