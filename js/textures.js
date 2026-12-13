// Alla texturer ritas i kod, så spelet behöver inga bildfiler.
import * as THREE from 'three';

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mod = (a, n) => ((a % n) + n) % n;

// Brus som upprepas sömlöst efter `per` rutor.
export function noise(x, y, per = 1 << 20) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(mod(a, per), mod(b, per));
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, oct = 4, per = 1 << 20) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y, per); n += a; a /= 2; x *= 2; y *= 2; per *= 2; }
  return s / n;
}

function finish(tex, metres, srgb) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (metres) tex.repeat.set(1 / metres[0], 1 / metres[1]);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// fn(u,v) -> [höjd, r, g, b] (0..1). Ger färgtextur och normaltextur.
function surface(size, metres, fn, strength) {
  const H = new Float32Array(size * size), col = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, [h, r, g, b] = fn(x / size, y / size);
    H[i] = h;
    col[i * 4] = r * 255; col[i * 4 + 1] = g * 255; col[i * 4 + 2] = b * 255; col[i * 4 + 3] = 255;
  }
  const map = finish(new THREE.DataTexture(col, size, size), metres, true);
  if (!strength) return { map };
  const nor = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const dx = (H[y * size + mod(x + 1, size)] - H[y * size + mod(x - 1, size)]) * strength;
    const dy = (H[mod(y + 1, size) * size + x] - H[mod(y - 1, size) * size + x]) * strength;
    const l = Math.hypot(dx, dy, 1);
    nor[i * 4] = (-dx / l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (-dy / l * 0.5 + 0.5) * 255;
    nor[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  return { map, normalMap: finish(new THREE.DataTexture(nor, size, size), metres, false) };
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function cobble() {
  const N = 18;
  return surface(512, [2.6, 2.6], (u, v) => {
    const x = u * N, y = v * N, xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = mod(xi + i, N), cy = mod(yi + j, N);
      const px = xi + i + 0.5 + (hash(cx, cy) - 0.5) * 0.5 + (cy % 2) * 0.25;
      const py = yi + j + 0.5 + (hash(cx + 50, cy) - 0.5) * 0.4;
      const d = Math.max(Math.abs(px - x) * 0.95, Math.abs(py - y)) * 0.6 + Math.hypot(px - x, py - y) * 0.4;
      if (d < d1) { d2 = d1; d1 = d; id = hash(cx + 9, cy + 77); } else if (d < d2) d2 = d;
    }
    const edge = clamp((d2 - d1) * 5), h = Math.sqrt(edge);
    const grain = fbm(u * 40, v * 40, 3, 40);
    const s = (0.36 + id * 0.26 + grain * 0.16) * (0.4 + 0.6 * h);
    const warm = hash(Math.floor(id * 999), 3) * 0.07;
    return [h + grain * 0.15, s + warm, s + warm * 0.45, s * 0.98];
  }, 2.2);
}

export function plaster() {
  return surface(512, [5, 5], (u, v) => {
    const big = fbm(u * 4, v * 4, 4, 4), streak = fbm(u * 24, v * 3, 3, 3 * 8);
    const fine = fbm(u * 64, v * 64, 2, 64);
    const s = clamp(0.72 + big * 0.26 + (streak - 0.5) * 0.06 + (fine - 0.5) * 0.12);
    return [big * 0.5 + fine * 0.22 + fbm(u * 20, v * 20, 2, 20) * 0.3, s, s * 0.99, s * 0.975];
  }, 2.2);
}

export function ashlar() {
  return surface(512, [4, 2.4], (u, v) => {
    const row = Math.floor(v * 4), x = u * 4 + (row % 2) * 0.5;
    const fx = x - Math.floor(x), fy = v * 4 - row;
    const e = Math.min(Math.min(fx, 1 - fx) * 1.6, Math.min(fy, 1 - fy));
    const joint = clamp(e * 22), id = hash(mod(Math.floor(x), 4), row);
    const s = (0.78 + id * 0.1 + fbm(u * 24, v * 24, 3, 24) * 0.14) * (0.62 + 0.38 * joint);
    return [joint + fbm(u * 40, v * 40, 2, 40) * 0.35, s, s * 0.985, s * 0.96];
  }, 1.6);
}

export function brick() {
  return surface(512, [2, 1.2], (u, v) => {
    const row = Math.floor(v * 14), x = u * 8 + (row % 2) * 0.5;
    const fx = x - Math.floor(x), fy = v * 14 - row;
    const m = fx < 0.05 || fy < 0.12, id = hash(mod(Math.floor(x), 8), row);
    if (m) return [0, 0.72, 0.66, 0.6];
    const s = 0.72 + id * 0.28;
    return [1 + fbm(u * 60, v * 60, 2, 60) * 0.4, s, s * 0.95, s * 0.92];
  }, 1.1);
}

export function pantile() {
  return surface(256, [1.6, 1.6], (u, v) => {
    const c = u * 6, r = v * 5, fx = c - Math.floor(c), fy = r - Math.floor(r);
    const id = hash(Math.floor(c), Math.floor(r));
    const h = Math.sin(fx * Math.PI);
    const s = (0.5 + 0.35 * h + id * 0.18) * (0.6 + 0.4 * clamp(fy * 5));
    return [h * 0.8 + fy * 0.5, s, s * 0.95, s * 0.92];
  }, 1.8);
}

export function waterNormal() {
  return surface(256, null, (u, v) => {
    const h = fbm(u * 6, v * 6, 4, 6);
    return [h, 0, 0, 0];
  }, 7).normalMap;
}

export function farFacade() {
  return surface(64, [3, 3.4], (u, v) => {
    const w = u > 0.32 && u < 0.68 && v > 0.25 && v < 0.75;
    const frame = u > 0.27 && u < 0.73 && v > 0.2 && v < 0.8;
    if (w) return [0, 0.24, 0.29, 0.35];
    return frame ? [0, 0.95, 0.93, 0.88] : [0, 0.88, 0.87, 0.85];
  });
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export const windowPane = () => canvasTex(128, 208, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w * 0.5, h);
  gr.addColorStop(0, '#5d7286'); gr.addColorStop(0.5, '#33414d'); gr.addColorStop(1, '#1d242b');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(236,228,208,.55)';                         // gardiner
  g.beginPath(); g.moveTo(8, 8); g.lineTo(44, 8); g.quadraticCurveTo(34, 110, 14, 190); g.lineTo(8, 200); g.fill();
  g.beginPath(); g.moveTo(w - 8, 8); g.lineTo(w - 44, 8); g.quadraticCurveTo(w - 34, 110, w - 14, 190); g.lineTo(w - 8, 200); g.fill();
  g.fillStyle = '#efe9dc';
  g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h);
  g.fillRect(w / 2 - 6, 0, 12, h); g.fillRect(0, h * 0.34 - 4, w, 8); g.fillRect(0, h * 0.67 - 2, w, 5);
});

export const shopPane = () => canvasTex(256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#4b4436'); gr.addColorStop(0.6, '#8a6a3a'); gr.addColorStop(1, '#3a2c1c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(4), cols = ['#c9a25a', '#7d3b2a', '#d8cfb8', '#48604f', '#33506b', '#b5793a'];
  for (let s = 0; s < 3; s++) {                                   // hyllor med varor
    const y = 92 + s * 58;
    for (let x = 18; x < w - 30;) { const bw = 10 + r() * 20, bh = 14 + r() * 28; g.fillStyle = cols[(r() * 6) | 0]; g.fillRect(x, y - bh, bw, bh); x += bw + 3 + r() * 8; }
    g.fillStyle = '#241a10'; g.fillRect(8, y, w - 16, 5);
  }
  g.fillStyle = 'rgba(190,215,235,.16)';
  g.beginPath(); g.moveTo(40, 0); g.lineTo(130, 0); g.lineTo(30, h); g.lineTo(-60, h); g.fill();
  g.fillStyle = '#2c2a26';
  g.fillRect(0, 0, w, 12); g.fillRect(0, h - 22, w, 22); g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); g.fillRect(w / 2 - 5, 0, 10, h);
});

export const doorTex = () => canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);
  for (const x of [8, 68]) for (const [y, hh] of [[60, 78], [148, 92]]) {
    g.fillStyle = '#9c9c9c'; g.fillRect(x, y, 52, hh); g.fillStyle = '#efefef'; g.fillRect(x + 5, y + 5, 47, hh - 5);
    g.fillStyle = '#c4c4c4'; g.fillRect(x + 9, y + 9, 34, hh - 18);
  }
  g.fillStyle = '#28323a'; g.fillRect(6, 6, w - 12, 42); g.fillStyle = '#d8d8d8'; g.fillRect(w / 2 - 3, 6, 6, 42);
  g.fillStyle = '#555'; g.fillRect(w / 2 - 1, 52, 2, h); g.fillStyle = '#caa04a'; g.fillRect(w / 2 + 6, 140, 6, 10);
});

export const clockTex = () => canvasTex(256, 256, (g, w) => {
  const c = w / 2;
  g.fillStyle = '#1d2226'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
  g.strokeStyle = g.fillStyle = '#d9b35a'; g.lineWidth = 7; g.beginPath(); g.arc(c, c, c - 8, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { g.save(); g.translate(c, c); g.rotate(i * Math.PI / 6); g.fillRect(-4, -c + 22, 8, 24); g.restore(); }
  const hand = (a, l, b) => { g.save(); g.translate(c, c); g.rotate(a); g.fillRect(-b / 2, -l, b, l + 12); g.restore(); };
  hand(4.85, 58, 11); hand(1.05, 88, 7);
});

// Skyltar delar på en enda textur.
export class SignAtlas {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = 1024; this.c.height = 2048;
    this.g = this.c.getContext('2d'); this.slots = new Map();
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
  }
  uv(text, bg, fg) {
    const key = text + bg;
    if (!this.slots.has(key)) {
      const i = this.slots.size; this.slots.set(key, i);
      const x = (i % 2) * 512, y = (i >> 1) * 80, g = this.g;
      g.fillStyle = bg; g.fillRect(x, y, 512, 80);
      g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(x + 7, y + 7, 498, 66);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = 50; do g.font = `600 ${s}px Georgia, serif`; while (g.measureText(text).width > 470 && (s -= 2) > 12);
      g.fillText(text, x + 256, y + 43); this.tex.needsUpdate = true;
    }
    const i = this.slots.get(key), u = (i % 2) / 2, v = 1 - ((i >> 1) * 80 + 80) / 2048;
    return [u, v, u + 0.5, v + 80 / 2048];
  }
}

// Morgonhimmel med moln, som bakgrund och som reflex i vatten och fönster.
export function skyTexture(sun, { zenith = [72, 128, 186], horizon = [214, 224, 232], glow: G = [255, 236, 200], cloud = 1, cloudTint = [255, 247, 238] } = {}) {
  const W = 2048, H = 1024, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const el = ((y + 0.5) / H - 0.5) * Math.PI, sy = Math.sin(el), cy = Math.cos(el);
    for (let x = 0; x < W; x++) {
      const az = ((x + 0.5) / W - 0.5) * 2 * Math.PI, dx = Math.cos(az) * cy, dz = Math.sin(az) * cy;
      const t = Math.pow(clamp(sy), 0.5), s = clamp(dx * sun.x + sy * sun.y + dz * sun.z);
      let [r, g, b] = horizon.map((h, i) => h + (zenith[i] - h) * t);
      const glow = Math.pow(s, 6) * 0.35 + Math.pow(s, 60) * 0.5;
      r += (G[0] - r) * glow; g += (G[1] - g) * glow; b += (G[2] - b) * glow;
      if (sy > 0.02) {
        const k = 2.1 / (sy + 0.16), px = dx * k, pz = dz * k;
        const n = fbm(px + 40, pz * 1.5 + 40, 5);
        const c = clamp((n - 0.5) * 4.2 * cloud) * clamp(sy * 7) * 0.9;
        const lit = clamp(1.12 - (n - 0.5) * 0.9, 0.84, 1);
        r += (cloudTint[0] * lit - r) * c; g += (cloudTint[1] * lit - g) * c; b += (cloudTint[2] * lit - b) * c;
      }
      if (s > 0.9994) r = g = b = 255;
      const i = (y * W + x) * 4; d[i] = clamp(r, 0, 255); d[i + 1] = clamp(g, 0, 255); d[i + 2] = clamp(b, 0, 255); d[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, W, H);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

// Lövverk och säckväv
export function leaves() {
  const t = surface(256, null, (u, v) => {
    const N = 22, x = u * N, y = v * N, xi = Math.floor(x), yi = Math.floor(y); let best = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = mod(xi + i, N), cy = mod(yi + j, N), a = hash(cx + 31, cy) * 6.28, px = x - xi - i - hash(cx, cy), py = y - yi - j - hash(cx, cy + 60);
      const d = Math.hypot((px * Math.cos(a) + py * Math.sin(a)) * 0.75, (py * Math.cos(a) - px * Math.sin(a)) * 1.5); if (d < best) { best = d; id = hash(cx + 7, cy + 13); }
    }
    const h = clamp(1 - best * 1.25), s = 0.3 + h * 0.55 + id * 0.4; return [h, Math.min(1, s * (0.9 + id * 0.15)), Math.min(1, s), s * 0.75];
  }, 2.2);
  for (const k of ['map', 'normalMap']) t[k].repeat.set(4, 2.5);
  return t;
}
export function burlap() {
  return surface(64, null, (u, v) => { const h = Math.abs(Math.sin(u * 64 * 0.785)) * 0.5 + Math.abs(Math.sin(v * 64 * 0.785)) * 0.5, s = 0.72 + h * 0.18 + noise(u * 8, v * 8, 8) * 0.14; return [h, s, s * 0.98, s * 0.93]; }, 0.7);
}

// ---- Ytor för de andra städerna ----
export function asphalt() {
  return surface(256, [4, 4], (u, v) => { const s = 0.42 + fbm(u * 64, v * 64, 2, 64) * 0.2 + fbm(u * 5, v * 5, 3, 5) * 0.14; return [0, s, s, s * 1.02]; });
}
export function slabs() {
  return surface(512, [3, 3], (u, v) => {
    const row = Math.floor(v * 5), x = u * 3 + (row % 2) * 0.5, fx = x - Math.floor(x), fy = v * 5 - row;
    const e = Math.min(Math.min(fx, 1 - fx) * 1.7, Math.min(fy, 1 - fy)), s = (0.7 + hash(mod(Math.floor(x), 3), row) * 0.12 + fbm(u * 30, v * 30, 3, 30) * 0.18) * (0.7 + 0.3 * clamp(e * 24));
    return [clamp(e * 24) + fbm(u * 40, v * 40, 2, 40) * 0.3, s, s * 0.985, s * 0.96];
  }, 1.2);
}
export function grass() {
  return surface(256, [3, 3], (u, v) => { const s = 0.5 + fbm(u * 48, v * 48, 3, 48) * 0.5; return [0, s * 0.9, s, s * 0.72]; });
}
export function office() {                              // glasfasad
  return surface(256, [6, 7], (u, v) => {
    const x = u * 4, y = v * 2, fx = x - Math.floor(x), fy = y - Math.floor(y), id = hash(Math.floor(x), Math.floor(y));
    if (fy < 0.26) return [0, 0.62, 0.64, 0.66];
    if (fx < 0.07 || fy > 0.97) return [0, 0.78, 0.79, 0.8];
    const s = 0.28 + id * 0.14 + fy * 0.2; return [0, s * 0.78, s * 0.95, s * 1.12];
  });
}
export function apartment() {                           // murad fasad med fönster
  return surface(256, [5.2, 6.8], (u, v) => {
    const x = u * 2, y = v * 2, fx = x - Math.floor(x), fy = y - Math.floor(y);
    if (fx > 0.3 && fx < 0.7 && fy > 0.26 && fy < 0.76) { if (fx < 0.33 || fx > 0.67 || Math.abs(fy - 0.51) < 0.02) return [0, 0.8, 0.79, 0.75]; const s = 0.2 + hash(Math.floor(x), Math.floor(y) + 7) * 0.14 + fy * 0.12; return [0, s, s * 1.14, s * 1.3]; }
    if (fx > 0.27 && fx < 0.73 && fy > 0.2 && fy < 0.82 && (fy < 0.26 || fy > 0.76)) return [0, 0.98, 0.96, 0.92];
    const s = 0.8 + fbm(u * 40, v * 40, 2, 40) * 0.2 - (fy > 0.95 ? 0.14 : 0); return [0, s, s * 0.98, s * 0.95];
  });
}
export const lattice = () => {                          // fackverk med genomskinliga hål
  const t = canvasTex(128, 128, (g, w) => { g.strokeStyle = '#fff'; g.lineWidth = 11; g.strokeRect(0, 0, w, w); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, w); g.moveTo(w, 0); g.lineTo(0, w); g.stroke(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
export const rose = () => canvasTex(256, 256, (g, w) => {  // rosettfönster
  const c = w / 2, K = ['#3b5fa8', '#8a3550', '#c79a45', '#3f7f78'];
  g.fillStyle = '#b9ad98'; g.fillRect(0, 0, w, w);
  for (const [r, n, s] of [[104, 24, 12], [74, 16, 12], [44, 10, 11]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.fillStyle = K[(i + n) % 4]; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, s, 0, 7); g.fill(); }
  g.fillStyle = K[2]; g.beginPath(); g.arc(c, c, 22, 0, 7); g.fill();
});
// list: åtta [rubrik, underrad, bakgrund, textfärg]
export const posters = (list) => canvasTex(2048, 1024, (g) => list.forEach(([a, b, bg, fg], i) => {
  const x = (i % 4) * 512, y = (i >> 2) * 512, r = rng(i + 9);
  g.save(); g.beginPath(); g.rect(x, y, 512, 512); g.clip(); g.fillStyle = bg; g.fillRect(x, y, 512, 512);
  g.globalAlpha = 0.22; g.fillStyle = fg; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x + r() * 512, y + r() * 512, 30 + r() * 110, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 190; do g.font = `900 ${s}px Impact, "Yu Gothic", "Meiryo", sans-serif`; while (g.measureText(a).width > 450 && (s -= 6) > 20);
  g.fillText(a, x + 256, y + 225); g.font = '600 44px Arial, "Yu Gothic", "Meiryo", sans-serif'; g.fillText(b, x + 256, y + 400, 460); g.restore();
}));
// list: sexton [text, bakgrund, textfärg], skrivna uppifrån och ner
export const neons = (list) => canvasTex(1024, 1024, (g) => list.forEach(([t, bg, fg], i) => {
  const x = (i % 8) * 128, y = (i >> 3) * 512, n = [...t].length, s = Math.min(98, 470 / n);
  g.fillStyle = bg; g.fillRect(x, y, 128, 512); g.strokeStyle = g.fillStyle = fg; g.lineWidth = 6; g.strokeRect(x + 7, y + 7, 114, 498);
  g.font = `700 ${s * 0.92}px "Yu Gothic", "Meiryo", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...t].forEach((c, k) => g.fillText(c, x + 64, y + 256 + (k - (n - 1) / 2) * s));
}));
