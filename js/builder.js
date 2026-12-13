// Samlar tusentals små ytor i få stora nät, uppdelade i rutor, så att spelet
// flyter även på datorer utan grafikkort.
import * as THREE from 'three';

const CELL = 70;
const V = (p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]));
const col = new THREE.Color(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

export class Builder {
  constructor(materials, instanced) {
    this.materials = materials;   // namn -> material
    this.instanced = instanced;   // namn -> { geometry, material }
    this.buckets = new Map();
    this.instances = new Map();
    this.solids = [];             // hinder för spelare, och senare för skott
  }

  solid(x0, x1, z0, z1, y0 = -10, y1 = 100) { this.solids.push({ x0, x1, z0, z1, y0, y1 }); }

  _bucket(mat, x, z) {
    const key = `${mat}|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, b = { mat, pos: [], nor: [], uv: [], col: [] });
    return b;
  }

  // Hörnen moturs sett utifrån: vänster-nere, höger-nere, höger-uppe, vänster-uppe.
  quad(mat, a, b, c, d, color = 0xffffff, { low = 1, uv = null } = {}) {
    a = V(a); b = V(b); c = V(c); d = V(d);
    const k = this._bucket(mat, (a.x + c.x) / 2, (a.z + c.z) / 2);
    n.crossVectors(e1.subVectors(c, a), e2.subVectors(d, b)).normalize();
    const w = a.distanceTo(b), h = a.distanceTo(d);
    const U = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]
      : [[a.x + a.z, a.y], [a.x + a.z + w, a.y], [a.x + a.z + w, a.y + h], [a.x + a.z, a.y + h]];
    col.set(color);
    const P = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const s = i < 2 ? low : 1;
      k.pos.push(P[i].x, P[i].y, P[i].z); k.nor.push(n.x, n.y, n.z); k.uv.push(U[i][0], U[i][1]);
      k.col.push(col.r * s, col.g * s, col.b * s);
    }
  }

  tri(mat, a, b, c, color) {
    a = V(a); b = V(b); c = V(c);
    const k = this._bucket(mat, a.x, a.z);
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
    col.set(color);
    for (const p of [a, b, c]) {
      k.pos.push(p.x, p.y, p.z); k.nor.push(n.x, n.y, n.z); k.uv.push(p.x + p.z, p.y); k.col.push(col.r, col.g, col.b);
    }
  }

  box(mat, x0, x1, y0, y1, z0, z1, color, opt) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, opt);
    this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, opt);
    this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, opt);
    this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, opt);
    this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color);
    this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
  }

  // Valfri Three-geometri (cylindrar, koner, klot ...).
  geom(mat, g, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
    const k = this._bucket(mat, x, z), p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv;
    col.set(color);
    for (let i = 0; i < p.count; i++) {
      k.pos.push(p.getX(i), p.getY(i), p.getZ(i)); k.nor.push(q.getX(i), q.getY(i), q.getZ(i));
      k.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); k.col.push(col.r, col.g, col.b);
    }
    g.dispose();
  }

  // y = underkanten.
  cyl(mat, x, y, z, r, h, color, seg = 12, rTop = r, opt = {}) {
    let g = new THREE.CylinderGeometry(rTop, r, h, seg);
    if (seg <= 8) { g = g.toNonIndexed(); g.computeVertexNormals(); }   // kantiga torn ska ha skarpa kanter
    this.geom(mat, g, color, { x, y: y + h / 2, z, ...opt });
  }

  put(kind, x, y, z, ry, sx = 1, sy = 1, color = 0xffffff, sz = 1) {
    const key = `${kind}|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`;
    let b = this.instances.get(key);
    if (!b) this.instances.set(key, b = { kind, list: [] });
    b.list.push([x, y, z, ry, sx, sy, sz, color]);
  }

  build(scene) {
    const meshes = [];
    for (const b of this.buckets.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      const m = new THREE.Mesh(g, this.materials[b.mat]);
      m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); meshes.push({ mesh: m, kind: b.mat });
    }
    const o = new THREE.Object3D();
    for (const b of this.instances.values()) {
      const { geometry, material, shadow = true } = this.instanced[b.kind];
      const m = new THREE.InstancedMesh(geometry, material, b.list.length);
      b.list.forEach(([x, y, z, ry, sx, sy, sz, c], i) => {
        o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(sx, sy, sz); o.updateMatrix();
        m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(c));
      });
      m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); meshes.push({ mesh: m, kind: b.kind });
    }
    this.buckets.clear(); this.instances.clear();
    return meshes;
  }
}

// En husfasad sedd utifrån: u går åt höger, y uppåt, ut är riktningen från väggen.
export function facade(r, side) {
  const t = {
    s: [r.x0, r.z1, 1, 0, 0, 1, r.x1 - r.x0, r.z1 - r.z0, 0],
    n: [r.x1, r.z0, -1, 0, 0, -1, r.x1 - r.x0, r.z1 - r.z0, Math.PI],
    e: [r.x1, r.z1, 0, -1, 1, 0, r.z1 - r.z0, r.x1 - r.x0, Math.PI / 2],
    w: [r.x0, r.z0, 0, 1, -1, 0, r.z1 - r.z0, r.x1 - r.x0, -Math.PI / 2],
  }[side];
  const [ox, oz, dx, dz, nx, nz, len, depth, rot] = t;
  return { side, len, depth, rot, p: (u, y, out = 0) => [ox + dx * u + nx * out, y, oz + dz * u + nz * out] };
}

// Låda som sitter på en fasad.
export function fbox(B, mat, f, u0, u1, y0, y1, o0, o1, color) {
  const a = f.p(u0, y0, o0), b = f.p(u1, y1, o1);
  B.box(mat, a[0], b[0], y0, y1, a[2], b[2], color);
}
