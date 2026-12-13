// Mjuk skugga där hus, murar och mark möts. Räknas ut en gång som en karta över staden och läses sedan
// av alla material, vilket är mycket billigare än skärmbaserad ambient occlusion.
import * as THREE from 'three';
import { BOUNDS as E, heightAt } from './site.js';

const PX = 3, TOP = 10;                                // bildpunkter per meter, högsta markhöjd som ryms
const uShade = { value: null }, uArea = { value: new THREE.Vector4(E.x0, E.z0, 1 / (E.x1 - E.x0), 1 / (E.z1 - E.z0)) };

function blur(src, W, H, r) {                          // två varv med ett glidande medelvärde åt varje håll
  let a = src, b = new Float32Array(W * H);
  for (let pass = 0; pass < 2; pass++) for (const [n, m, s, t] of [[H, W, 1, W], [W, H, W, 1]]) {
    for (let j = 0; j < n; j++) {
      let sum = 0; const o = j * t;
      for (let i = -r; i < m; i++) { if (i + r < m) sum += a[o + (i + r) * s]; if (i - r - 1 >= 0) sum -= a[o + (i - r - 1) * s]; if (i >= 0) b[o + i * s] = sum / (2 * r + 1); }
    }
    [a, b] = [b, a === src ? new Float32Array(W * H) : a];
  }
  return a;
}

export function bakeShade(solids) {
  const W = (E.x1 - E.x0) * PX, H = (E.z1 - E.z0) * PX, full = new Float32Array(W * H);
  for (const s of solids) {
    const y = heightAt((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2); if (s.y0 > y + 0.8 || s.y1 < y + 0.3) continue;
    const k = Math.min(1, (s.y1 - y) / 1.6);
    for (let j = Math.max(0, Math.round((s.z0 - E.z0) * PX)); j < Math.min(H, (s.z1 - E.z0) * PX); j++) for (let i = Math.max(0, Math.round((s.x0 - E.x0) * PX)); i < Math.min(W, (s.x1 - E.x0) * PX); i++) full[j * W + i] = Math.max(full[j * W + i], k);
  }
  const near = blur(full, W, H, 1), wide = blur(full, W, H, 5), d = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    d[i * 4] = 255 * Math.min(1, near[i] * 0.5 + wide[i] * 0.75);
    d[i * 4 + 1] = 255 * Math.min(1, Math.max(0, heightAt(E.x0 + (i % W + 0.5) / PX, E.z0 + (Math.floor(i / W) + 0.5) / PX) / TOP)); d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; uShade.value = t;
}

function patch(shader) {
  Object.assign(shader.uniforms, { uShade, uArea });
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTown;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 town = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        town = instanceMatrix * town;
      #endif
      vTown = ( modelMatrix * town ).xyz;`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTown; uniform sampler2D uShade; uniform vec4 uArea;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 shadeUv = ( vTown.xz - uArea.xy ) * uArea.zw;
      if ( shadeUv == clamp( shadeUv, 0.0, 1.0 ) ) {
        vec2 sh = texture2D( uShade, shadeUv ).rg;
        diffuseColor.rgb *= 1.0 - 0.62 * sh.r * exp( - 0.95 * max( 0.0, vTown.y - sh.g * ${TOP}.0 ) );
      }`);
}
export function shaded(material) { material.onBeforeCompile = patch; return material; }
