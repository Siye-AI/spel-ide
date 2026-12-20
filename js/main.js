import * as THREE from 'three';
import * as T from './textures.js';
import { Builder } from './builder.js';
import { ID, SITE, WATER } from './site.js';
import { Player } from './player.js';
import { Game } from './game.js';
import { Sound } from './sound.js';
import { Menu } from './menu.js';
import { AVATARS } from './parts.js';
import { placeCover } from './cover.js';
import { bakeShade, shaded } from './shade.js';
import { AutoResolution, cheapShadows, hideFar, screenRate, setRelief, withoutBack } from './quality.js';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.08, 1100);
const animated = [];                                  // funktioner som körs varje bildruta
let renderer, player, game, frames = [], quality = Math.min(devicePixelRatio, 1.5);

function resize() {
  renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight);
  for (const c of [camera, game?.weapon.camera]) if (c) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }
}
function render() {                                    // staden först, sedan vapnet ovanpå
  renderer.clear(); game?.placeView(); renderer.render(scene, camera); game?.restoreView();
  if (!player.active || game.third || (game.online && game.over)) return;
  const w = game.weapon; w.camera.quaternion.copy(camera.quaternion);
  renderer.clearDepth(); renderer.render(w.scene, w.camera);
}

// ---- Små former som återanvänds tusentals gånger ----
function arch(s, w, bottom, rise) {                   // fönsterform med rundad överdel
  s.moveTo(-w, bottom); s.lineTo(w, bottom); s.lineTo(w, 0.22);
  s.absellipse(0, 0.22, w, rise, 0, Math.PI); s.lineTo(-w, bottom);
  return s;
}
function box(s, w, y0, y1) { s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1); s.lineTo(-w, y1); s.lineTo(-w, y0); return s; }
function frameGeometry(arched) {                      // karm runt ett fönster som är 1×1 stort
  const o = arched ? arch(new THREE.Shape(), 0.6, -0.53, 0.34) : box(new THREE.Shape(), 0.6, -0.55, 0.57);
  o.holes.push(arched ? arch(new THREE.Path(), 0.5, -0.5, 0.28) : box(new THREE.Path(), 0.5, -0.5, 0.5));
  return withoutBack(new THREE.ExtrudeGeometry(o, { depth: 0.1, bevelEnabled: false, curveSegments: 6 }));
}
function archPane() {
  const g = new THREE.ShapeGeometry(arch(new THREE.Shape(), 0.5, -0.5, 0.28), 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
  return g;
}
function bush() {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = T.noise(x * 5 + 20, y * 5 + z * 7 + 30), k = 0.78 + n * 0.42;
    const s = 0.45 + n * 0.5 + y * 0.2;
    p.setXYZ(i, x * k, y * k, z * k); c.set([s, s, s * 0.9], i * 3);
    g.attributes.normal.setXYZ(i, x, y, z);           // runda normaler, annars syns trekanterna
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
function bag() {                                       // sandsäck, 1×1×1 stor
  const g = new THREE.SphereGeometry(1, 9, 6), p = g.attributes.position, soft = (v) => Math.sign(v) * Math.abs(v) ** 0.55 * 0.5;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, soft(p.getX(i)), soft(p.getY(i)), soft(p.getZ(i)));
  return g;
}
function anchor() {                                   // ankarslut, järnkorsen på gamla fasader
  const s = new THREE.Shape(), w = 0.035, a = 0.4, b = 0.2;
  [[-w, -a], [w, -a], [w, -w], [b, -w], [b, w], [w, w], [w, a], [-w, a], [-w, w], [-b, w], [-b, -w], [-w, -w]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ShapeGeometry(s);
}

// ---- Sådant som rör sig ----
// Korsflagga [bottenfärg, korsfärg, 'cross'] eller ränder [[färger], 'v' eller 'h'] eller cirkel [botten, färg, 'disc'].
function flagTexture([a, b, kind]) {
  const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 160; c.height = 100;
  if (Array.isArray(a)) a.forEach((k, i) => { q.fillStyle = k; if (b === 'v') q.fillRect(i * 160 / a.length, 0, 160 / a.length + 1, 100); else q.fillRect(0, i * 100 / a.length, 160, 100 / a.length + 1); });
  else {
    q.fillStyle = a; q.fillRect(0, 0, 160, 100); q.fillStyle = b;
    if (kind === 'disc') { q.beginPath(); q.arc(80, 50, 30, 0, 7); q.fill(); }
    else if (kind === 'cross') { q.fillRect(50, 0, 20, 100); q.fillRect(0, 40, 160, 20); }
    else if (kind === 'union') {
      const x = (w, k) => { q.strokeStyle = k; q.lineWidth = w; q.beginPath(); q.moveTo(0, 0); q.lineTo(160, 100); q.moveTo(160, 0); q.lineTo(0, 100); q.stroke(); };
      x(20, '#fff'); x(7, b); q.fillStyle = '#fff'; q.fillRect(64, 0, 32, 100); q.fillRect(0, 34, 160, 32); q.fillStyle = b; q.fillRect(71, 0, 18, 100); q.fillRect(0, 41, 160, 18);
    }
  }
  if (kind === 'stars') { q.fillStyle = '#26336b'; q.fillRect(0, 0, 68, 54); q.fillStyle = '#fff'; for (let i = 0; i < 30; i++) q.fillRect(6 + (i % 6) * 10.5, 6 + (i / 6 | 0) * 9.8, 3, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let cloth;
function flag(x, y, z, w = 3.2, pole = 9) {
  const h = w * 0.625, g = new THREE.PlaneGeometry(w, h, 16, 1);
  g.translate(w / 2, 0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: cloth, side: THREE.DoubleSide }));
  m.position.set(x, y + pole - h / 2, z); m.rotation.y = 0.5;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, pole, 8), new THREE.MeshLambertMaterial({ color: 0xf2efe8 }));
  p.position.set(x, y + pole / 2, z);
  scene.add(m, p);
  const a = g.attributes.position;
  animated.push((s) => {
    for (let i = 0; i < a.count; i++) { const u = a.getX(i); a.setZ(i, Math.sin(u * 2.2 - s * 5 + x) * 0.32 * u / w); }
    a.needsUpdate = true;
  });
}

function gulls() {
  const g = new THREE.BufferGeometry(), mat = new THREE.MeshBasicMaterial({ color: 0xf1f3f4, side: THREE.DoubleSide });
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 0, 0, 0.35, 0.95, 0, 0.1, 0, 0, 0.35, 0, 0, -0.3, -0.95, 0, 0.1], 3));
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(g.clone(), mat), a = m.geometry.attributes.position;
    const r = 18 + i * 5, cx = i % 2 ? 105 : -20, cz = -70 + i * 17;
    scene.add(m);
    animated.push((s) => {
      const t = s * 6.5 / r + i * 2, f = Math.sin(s * 7 + i * 3) * 0.35;
      m.position.set(cx + Math.cos(t) * r, 24 + (i % 5) * 3 + Math.sin(s * 0.4 + i), cz + Math.sin(t) * r);
      m.rotation.set(0, -t + Math.PI, 0.3);
      a.setY(2, f); a.setY(5, f); a.needsUpdate = true;
    });
  }
}

async function build() {
  const step = async (t) => { $('status').textContent = t; await new Promise((r) => setTimeout(r, 20)); };
  cheapShadows();
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);
  addEventListener('resize', resize); resize();
  const mood = SITE.mood, sun = new THREE.Vector3(...mood.sun).normalize(), { default: town } = await import(`./cities/${ID}.js`);
  $('title').textContent = SITE.name; document.title = `Around the block · ${SITE.name}`; cloth = flagTexture(town.flag);

  await step('Painting the sky …');
  const sky = T.skyTexture(sun, mood.sky), pm = new THREE.PMREMGenerator(renderer);
  scene.background = sky; scene.fog = new THREE.Fog(mood.fog, 130, 900);
  scene.environment = pm.fromEquirectangular(sky).texture; scene.environmentIntensity = 0.55; pm.dispose();
  scene.add(new THREE.HemisphereLight(mood.hemi[0], mood.hemi[1], mood.hemi[2] * 0.82));
  const light = new THREE.DirectionalLight(mood.light, mood.power * 1.2);
  light.position.copy(sun).multiplyScalar(320); light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -185, right: 185, top: 165, bottom: -165, near: 40, far: 620 });
  light.shadow.mapSize.set(4096, 4096); light.shadow.normalBias = 0.16; light.shadow.bias = -0.0004;
  scene.add(light);

  await step('Paving the streets …');
  const signs = new T.SignAtlas(), both = THREE.DoubleSide;
  const lift = (n) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 }), matte = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const materials = {
    wall: matte(T.plaster()), stone: matte(T.ashlar()), brick: matte(T.brick()), far: matte(T.farFacade()),
    tile: matte({ ...T.pantile(), side: both }), plain: matte(), fabric: matte({ side: both }),
    sign: matte({ map: signs.tex }), clock: matte({ map: T.clockTex() }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25, side: both }),
    ...town.surfaces?.(T, matte),
    asphalt: matte({ ...T.asphalt(), ...lift(1) }), slab: matte({ ...T.slabs(), ...lift(1) }), grass: matte({ ...T.grass(), ...lift(2) }), path: matte({ ...T.slabs(), ...lift(3) }), mark: matte(lift(4)),
    lattice: matte({ map: T.lattice(), alphaTest: 0.4, alphaToCoverage: true, side: both }), rose: matte({ map: T.rose() }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.2, side: both }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.45 }),
    gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.9 }),
  };
  const glass = new THREE.MeshStandardMaterial({ map: T.windowPane(), roughness: 0.18, metalness: 0.15, envMapIntensity: 1.3 });
  const quad = new THREE.PlaneGeometry(1, 1), frame = new THREE.MeshLambertMaterial();
  const B = new Builder(materials, {
    pane: { geometry: quad, material: glass, shadow: false },
    archpane: { geometry: archPane(), material: glass, shadow: false },
    frame: { geometry: frameGeometry(false), material: frame, shadow: false },
    archframe: { geometry: frameGeometry(true), material: frame, shadow: false },
    shop: { geometry: quad, material: new THREE.MeshStandardMaterial({ map: T.shopPane(), roughness: 0.15, metalness: 0.1 }), shadow: false },
    door: { geometry: quad, material: new THREE.MeshLambertMaterial({ map: T.doorTex() }), shadow: false },
    anchor: { geometry: anchor(), material: new THREE.MeshLambertMaterial({ color: 0x25221f }), shadow: false },
    bush: { geometry: bush(), material: matte(T.leaves()) },
    bag: { geometry: bag(), material: new THREE.MeshLambertMaterial(T.burlap()) },
  });
  for (const [k, m] of Object.entries(materials)) if (!['glow', 'glass', 'neon', 'poster'].includes(k)) shaded(m);
  for (const { material } of Object.values(B.instanced)) shaded(material);

  await step('Building the streets …');
  const ground = await town.build(B, signs, { step, flag });
  await step('Building cover …');
  placeCover(B); bakeShade(B.solids);
  const meshes = B.build(scene); frames = meshes.filter((m) => m.kind === 'frame' || m.kind === 'archframe').map((m) => m.mesh);
  const paving = T[ground.surface](), floor = new THREE.Mesh(ground.geometry, shaded(new THREE.MeshStandardMaterial({ ...paving, vertexColors: true, roughness: 0.82, normalScale: new THREE.Vector2(0.9, 0.9) })));
  floor.receiveShadow = true; scene.add(floor);

  if (SITE.water) {
  const waves = T.waterNormal(); waves.repeat.set(130, 130);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200), new THREE.MeshStandardMaterial({ color: 0x1f4552, roughness: 0.16, metalness: 0.35, normalMap: waves, normalScale: new THREE.Vector2(0.45, 0.45), envMapIntensity: 1.5 }));
  water.rotation.x = -Math.PI / 2; water.position.y = WATER; scene.add(water);
  animated.push((s) => waves.offset.set(s * 0.02, s * 0.013));
  gulls();
  }

  await step('Setting the sun …');
  player = new Player(camera);
  game = new Game({ scene, camera, player, solids: B.solids, meshes, sun, sound: new Sound(camera) });
  player.place(...SITE.spawn); renderer.autoClear = false;
  const pictures = { ...game.weapon.pictures(renderer), ...game.enemies.pictures(renderer, AVATARS.map((a) => a.id)) }; resize();
  const q = new URLSearchParams(location.search).get('kamera');       // ?kamera=x,z,grader,lutning,höjd visar en viss plats
  if (q) {
    const [x, z, yaw = 0, pitch = 0, y] = q.split(',').map(Number);
    player.place(x, z, yaw * Math.PI / 180, pitch * Math.PI / 180);
    if (y !== undefined) camera.position.y = y;
    document.body.classList.add('look');
  }
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // staden står still, så skuggorna räknas bara en gång
  render();
  window.spel = { scene, camera, renderer, player, game, render, auto, pictures };                  // för felsökning i konsolen
}

// ---- Meny och spelslinga ----
let menu;
const auto = new AutoResolution((q) => { quality = q; if (renderer) resize(); });
const QUALITY = { low: 0.65, medium: 1, high: 1.5 };
document.addEventListener('mousemove', (e) => { if (!player?.active) return; player.look(e.movementX, e.movementY); game.mouse.dx += e.movementX; game.mouse.dy += e.movementY; });
const button = (e, on) => { if (!player?.active) return; if (e.button === 0) { game.mouse.fire = on; if (on) game.mouse.click = true; } if (e.button === 2) game.mouse.aim = on; };
addEventListener('mousedown', (e) => button(e, true));
addEventListener('mouseup', (e) => button(e, false));
let wheelAt = 0;
addEventListener('wheel', (e) => { if (!player?.active || e.timeStamp - wheelAt < 90 || !e.deltaY) return; wheelAt = e.timeStamp; game.cycleWeapon(Math.sign(e.deltaY)); }, { passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (player?.active && !e.repeat) game.key(e.code); });

const clock = new THREE.Clock();
function loop() {
  const raw = clock.getDelta(), time = clock.elapsedTime;
  auto.frame(raw);
  if (player.active || (game.online && game.started)) game.update(Math.min(raw, 0.05));          // på nätet fortsätter spelet även i pausen
  if (!player.active) menu?.update(Math.min(raw, 0.1));
  for (const f of animated) f(time);
  hideFar(frames, camera);
  render();
}

build().then(async () => {
  if (!document.hidden) auto.setScreen(await screenRate());
  const setQuality = (q) => { auto.setMax(Math.min(devicePixelRatio, QUALITY[q]), `gamlastan.sharpness.${ID}.${q}`); setRelief(scene, q !== 'low'); };
  setQuality('high');
  if (!document.body.classList.contains('look')) menu = window.spel.menu = new Menu({ pictures: window.spel.pictures, game, player, canvas: renderer.domElement, camera, setQuality });
  $('status').hidden = true; document.body.classList.add('ready');
  renderer.setAnimationLoop(loop); document.body.dataset.ready = '1';
}).catch((e) => { console.error(e); $('status').textContent = 'The game could not start: ' + e.message; });
