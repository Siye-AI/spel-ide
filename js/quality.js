// Håller spelet på 60 bilder per sekund: billigare skuggor, dolda smådetaljer och upplösning som anpassar sig.
import * as THREE from 'three';

// Three.js läser skuggkartan 16 gånger per pixel. Kartan är så skarp att fyra läsningar räcker för mjuka kanter.
export function cheapShadows() {
  const name = 'shadowmap_pars_fragment', code = THREE.ShaderChunk[name];
  const from = code.indexOf('shadow = (', code.indexOf('SHADOWMAP_TYPE_PCF_SOFT')), to = code.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
  if (from < 0 || to < from) return;                   // annan version av Three.js: behåll originalet
  THREE.ShaderChunk[name] = `${code.slice(0, from)}shadow = mix(
    mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ), f.x ),
    mix( texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );
    ${code.slice(to)}`;
}

// Tar bort baksidan på en form som sitter mot en vägg, den syns aldrig.
export function withoutBack(g) {
  const { position: p, normal: n } = g.attributes, out = new THREE.BufferGeometry(), keep = [];
  for (let i = 0; i < p.count; i += 3) if (n.getZ(i) > -0.9) keep.push(i, i + 1, i + 2);
  for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i, c))), a.itemSize));
  g.dispose(); return out;
}

// Fönsterkarmar är tunnare än en halv pixel på långt håll. Kikarsikte förstorar, så då syns de längre bort.
const FAR = 95;
export function hideFar(meshes, camera) {
  const zoom = Math.tan(camera.fov * Math.PI / 360);
  for (const m of meshes) m.visible = (m.boundingSphere.center.distanceTo(camera.position) - m.boundingSphere.radius) * zoom < FAR;
}

// Ytstruktur på väggar och tak går att stänga av på svaga datorer.
export function setRelief(scene, on) {
  scene.traverse(({ material: m }) => {
    if (!m?.isMeshLambertMaterial || !(m.normalMap || m.userData.relief)) return;
    m.userData.relief ??= m.normalMap; const want = on ? m.userData.relief : null; if (m.normalMap !== want) { m.normalMap = want; m.needsUpdate = true; }
  });
}

// Sänker upplösningen när bilder kommer för sent och höjer den försiktigt när det finns marginal.
// Skärmens uppdateringsfrekvens, mätt med tomma bildrutor. Fler bilder än så går aldrig att visa.
export async function screenRate(n = 24) {
  const times = []; let last = await new Promise(requestAnimationFrame);
  for (let i = 0; i < n; i++) { const t = await new Promise(requestAnimationFrame); times.push(t - last); last = t; }
  return 1000 / times.sort((a, b) => a - b)[n >> 1];
}

const MIN = 0.6, FIRST_WAIT = 6, MAX_WAIT = 60;
export class AutoResolution {
  constructor(apply) { this.apply = apply; this.target = 60; this.setMax(1); }
  // key = var den senaste upplösningen sparas, så att nästa omgång börjar rätt direkt.
  setMax(max, key) {
    let last = null; try { last = key && +localStorage.getItem(key); } catch { /* sparas inte i privat läge */ }
    this.max = max; this.key = key; this.value = last ? Math.min(max, Math.max(MIN, last)) : max;
    this.wait = FIRST_WAIT; this.raised = false; this.good = 0; this.restart(); this.apply(this.value);
  }
  // 60 bilder per sekund, eller så många som skärmen klarar.
  setScreen(hz) { this.target = Math.min(60, Math.max(30, hz || 60)); this.restart(); }
  restart() { this.time = this.frames = this.slow = 0; }
  change(v) { this.value = Math.min(this.max, Math.max(Math.min(MIN, this.max), v)); this.good = 0; this.restart(); this.time = -0.3; this.apply(this.value); try { if (this.key) localStorage.setItem(this.key, this.value.toFixed(2)); } catch { /* sparas inte */ } }

  frame(dt) {
    if (dt > 0.25) return this.restart();              // fliken var dold eller något laddades
    if ((this.time += dt) < 0) return;                 // låt bytet av upplösning lugna sig innan vi mäter
    this.frames++; if (dt > 1.5 / this.target) this.slow++;
    if (this.time < 1) return;
    const fps = this.frames / this.time, late = this.slow / this.frames, span = this.time; this.restart();
    if (late > 0.05 || fps < this.target * 0.92) {                     // enstaka hack räknas inte
      if (this.raised) this.wait = Math.min(MAX_WAIT, this.wait * 2);             // höjningen var för mycket, vänta längre nästa gång
      this.raised = false; this.good = 0;
      if (this.value > MIN) this.change(this.value * Math.max(0.8, Math.min(0.93, Math.sqrt(fps / this.target))));
    } else if ((this.good += span) > this.wait) {
      this.raised = false; this.good = 0;
      if (this.value < this.max) { this.change(this.value * 1.08); this.raised = true; }
    }
  }
}
