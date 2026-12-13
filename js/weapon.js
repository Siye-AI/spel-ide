// Vapnet i spelarens händer: byta, skjuta, ladda om och alla rörelser. Ritas i en egen scen
// ovanpå staden, så att pipan aldrig sticker in i väggar.
import * as THREE from 'three';
import { ARSENAL, GRENADES, LOADOUT, buildWeapon } from './arsenal.js';
import { flashTexture } from './effects.js';

const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), clamp = THREE.MathUtils.clamp;
const SWAP = 0.42;

export class Weapon {
  constructor(env, sun) {
    this.scene = new THREE.Scene(); this.scene.environment = env; this.scene.environmentIntensity = 0.7;
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.01, 5);
    this.sun = new THREE.DirectionalLight(0xffe2b8, 3); this.sun.position.copy(sun);
    this.flashLight = new THREE.PointLight(0xffb050, 0, 2);
    this.scene.add(this.sun, new THREE.HemisphereLight(0xdbe3ea, 0xb5a892, 1.8), this.camera);
    this.gun = new THREE.Group(); this.camera.add(this.gun); this.gun.add(this.flashLight);

    const mat = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
    const black = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.6, side: THREE.DoubleSide });
    const lens = new THREE.MeshStandardMaterial({ color: 0x88b8c8, transparent: true, opacity: 0.08, roughness: 0.05 });
    this.dot = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false, depthTest: false, transparent: true });
    this.models = ARSENAL.map((def) => {
      const g = new THREE.Group(), parts = buildWeapon(def), m = { group: g };
      for (const k of ['body', 'left', 'mag']) if (parts[k]) { g.add(m[k] = new THREE.Mesh(parts[k], mat)); m[k].name = k; }
      if (def.optic !== undefined) {                   // rödpunktssikte
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.042, 28, 1, true), black); tube.rotation.x = Math.PI / 2; tube.position.z = def.optic;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0022, 8, 28), black); rim.position.z = def.optic + 0.021;
        const glass = new THREE.Mesh(new THREE.CircleGeometry(0.0268, 24), lens); glass.position.z = def.optic - 0.02;
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.00075, 14), this.dot); dot.position.z = def.optic - 0.018;
        g.add(tube, rim, glass, dot);
      }
      if (def.rocket) { const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0012, 14), this.dot); dot.position.z = -0.1; g.add(dot); }
      if (def.bolt) {                                  // slutstycket på prickskyttegeväret
        const b = new THREE.Group(), h = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 8), black), k = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), black);
        h.rotation.z = Math.PI / 2; h.position.set(0.04, 0, 0); k.position.set(0.067, 0, 0); b.add(h, k); b.position.set(0, -0.08, 0.06); g.add(b); m.bolt = b;
      }
      g.visible = false; this.gun.add(g);
      return m;
    });
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.gun.add(this.flash);
    this.reset();
  }

  // Bilder av allt man kan välja, som { id: canvas }. Ritas en gång när spelet startar.
  pictures(renderer, w = 300, h = 120) {
    const scene = new THREE.Scene(), light = new THREE.DirectionalLight(0xffffff, 3.4), out = {}, box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
    scene.environment = this.scene.environment; light.position.set(3, 5, 1); scene.add(light, new THREE.HemisphereLight(0xffffff, 0x8d99a3, 2.6));
    const draw = (id, g) => {
      box.setFromObject(g).getSize(size); box.getCenter(mid);
      const k = Math.max(size.z * 1.12, size.y * 1.2 * w / h) / 2, cam = new THREE.OrthographicCamera(-k, k, k * h / w, -k * h / w, 0.1, 20);
      cam.position.set(mid.x + 4, mid.y + 0.5, mid.z); cam.lookAt(mid);
      scene.add(g); renderer.clear(); renderer.render(scene, cam); scene.remove(g);
      const c = out[id] = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
    };
    renderer.setPixelRatio(1); renderer.setSize(w, h); renderer.setClearColor(0x2a3944);
    ARSENAL.forEach((def, i) => {
      const g = this.models[i].group.clone(), parts = buildWeapon(def, false); g.visible = true;
      for (const m of [...g.children]) if (m.name) { if (parts[m.name]) m.geometry = parts[m.name]; else g.remove(m); }
      draw(def.id, g);
    });
    for (const def of GRENADES) draw(def.id, new THREE.Group().add(new THREE.Mesh(def.build(), this.mat)));
    return out;
  }

  // slots = platserna 1, 2 och 3 som nummer i ARSENAL: huvudvapen, pistol, kniv.
  reset({ primary, pistol } = LOADOUT) {
    this.slots = [primary, pistol, 'knife'].map((id) => ARSENAL.findIndex((d) => d.id === id));
    this.stock = ARSENAL.map((d) => ({ mag: d.mag, reserve: d.reserve }));
    Object.assign(this, { index: this.slots[0], next: this.slots[0], last: this.slots[1], swap: 0, cool: 0, ads: 0, reload: 0, kick: 0, lit: 0, run: 0, tilt: 0, dip: 0, swing: 0, time: 0, heat: 0, sway: new THREE.Vector2() });
  }

  get def() { return ARSENAL[this.index]; }
  get ammo() { return this.stock[this.index].mag; }
  get reserve() { return this.stock[this.index].reserve; }
  get low() { return Number.isFinite(this.reserve) && !this.def.melee && this.reserve <= this.def.mag; }
  get scoped() { return !!this.def.scope && this.ads > 0.85; }

  refill() {
    if (this.slots.every((i) => this.stock[i].reserve === ARSENAL[i].reserve)) return false;
    for (const i of this.slots) this.stock[i].reserve = ARSENAL[i].reserve;
    return true;
  }
  select(i) {                                          // i = nummer i ARSENAL
    if (i === this.next) return false;
    if (this.swap < SWAP / 2) { this.last = this.index; this.swap = SWAP; }       // redan på väg ner? byt bara mål
    this.next = i; this.reload = 0;
    return true;
  }
  startReload() {
    const { def, stock: { [this.index]: s } } = this;
    if (def.melee || this.reload > 0 || this.swap > 0 || s.mag === def.mag || !s.reserve) return false;
    this.reload = def.reload; this.loaded = false;
    return true;
  }

  // Nuvarande spridning i radianer.
  spread(speed) {
    const { spread: [hip, aim], heat = 0 } = this.def;
    return mix(hip + speed * 0.0035 + this.heat * heat, aim + speed * 0.0012 + this.heat * heat * 0.13, this.ads);
  }

  // Returnerar 'shot', 'empty' eller null. click = nytt tryck, fire = knappen hålls in.
  update(dt, { fire, click, aim, sprint, speed, look, bob, lit, sound }) {
    const t = (target, v, k) => v + (target - v) * (1 - Math.exp(-dt * k));
    this.time += dt; this.cool -= dt;
    if (this.swap > 0) {
      this.swap -= dt;
      if (this.swap <= SWAP / 2 && this.index !== this.next) { this.index = this.next; this.cool = 0; this.heat = 0; this.ads = 0; sound.play('click'); }
    }
    const def = this.def, s = this.stock[this.index], swapping = this.swap > 0;
    if (def.shells && this.reload > 0 && click && s.mag > 0) this.reload = 0;     // avbryt laddningen och skjut
    const busy = this.reload > 0;
    this.ads = t(aim && !busy && !sprint && !swapping && !def.melee ? 1 : 0, this.ads, def.scope ? 11 : 14); this.run = t(sprint && !busy ? 1 : 0, this.run, 9);
    this.kick = t(0, this.kick, def.back > 1.5 ? 7 : 13); this.lit = Math.max(0, this.lit - dt); this.heat = Math.max(0, this.heat - dt * 2.2);
    this.tilt = t(busy ? 1 : 0, this.tilt, 10); this.dip = t(0, this.dip, 6); this.swing = Math.max(0, this.swing - dt / 0.36);
    this.sway.x = t(clamp(look.x * 0.0022, -0.05, 0.05), this.sway.x, 10); this.sway.y = t(clamp(look.y * 0.0022, -0.05, 0.05), this.sway.y, 10);

    let result = null;
    if (busy) {
      this.reload -= dt;
      if (def.shells) {                                // en patron i taget
        if (this.reload <= 0) { s.mag++; s.reserve--; sound.play('shell'); if (s.mag < def.mag && s.reserve > 0) this.reload = def.reload; }
      } else if (!this.loaded && this.reload < def.reload * 0.42) { const n = Math.min(def.mag - s.mag, s.reserve); s.mag += n; s.reserve -= n; this.loaded = true; sound.play('magIn'); }
    } else if ((def.auto ? fire || click : click) && !sprint && !swapping && this.cool <= 0) {
      if (def.melee) { this.cool = def.fire; this.swing = 1; result = 'shot'; }
      else if (s.mag > 0) { s.mag--; this.cool = def.fire; this.kick = Math.min(def.back * 1.9, this.kick + def.back); this.heat = Math.min(1, this.heat + 0.17); this.lit = 0.045; this.flash.material.rotation = Math.random() * 6; result = 'shot'; }
      else { this.cool = 0.3; result = 'empty'; }
    }
    this.pose(def, s, speed, bob, busy);
    this.sun.intensity = t(lit ? 3 : 0.25, this.sun.intensity, 6);
    return result;
  }

  pose(def, s, speed, bob, busy) {
    const g = this.gun, a = ease(this.ads), h = 1 - a, w = Math.min(1, speed / 5), m = this.models[this.index];
    this.models.forEach((q) => { q.group.visible = q === m && !this.scoped; });
    g.position.set(...def.hip.map((v, i) => mix(v, def.aim[i], a)));
    g.position.x += Math.cos(bob / 2) * 0.012 * w * (h + 0.08) - this.sway.x * 0.35 * h;
    g.position.y += (-Math.abs(Math.sin(bob / 2)) * 0.012 * w + Math.sin(this.time * 1.6) * 0.0016) * (h + 0.05) + this.sway.y * 0.35 * h;
    g.position.z += this.kick * mix(0.028, 0.016, a);
    g.rotation.set(this.kick * 0.045 * h + this.sway.y * 0.8 * h, 0.035 * h + this.sway.x * h, -this.sway.x * 1.2 * h);
    if (def.turn) { g.rotation.x += def.turn[0] * (1 - this.swing); g.rotation.y += def.turn[1]; g.rotation.z += def.turn[2]; }
    if (this.run > 0.01) { const r = ease(this.run); g.position.y -= 0.05 * r; g.position.x -= 0.02 * r; g.rotation.x -= 0.3 * r; if (!def.melee) g.rotation.y += 0.85 * r; }
    const down = Math.max(this.swap > 0 ? 1 - Math.abs(this.swap / SWAP * 2 - 1) : 0, this.dip);
    g.position.y -= 0.3 * ease(down); g.rotation.x -= 0.5 * ease(down);
    g.rotation.z += 0.45 * this.tilt; g.rotation.x += 0.22 * this.tilt; g.position.y += 0.055 * this.tilt; g.position.x -= 0.03 * this.tilt;
    if (this.swing > 0) { const p = 1 - this.swing, k = Math.sin(p * Math.PI); g.position.x -= 0.2 * k; g.position.z -= 0.22 * k; g.position.y += 0.06 * k; g.rotation.y += 0.45 * Math.sin(p * 6.28); g.rotation.z += 0.5 * k; }

    m.left?.position.set(0, 0, 0); m.mag?.position.set(0, 0, 0);
    if (m.mag) m.mag.visible = !def.rocket || s.mag > 0 || busy;
    if (busy && def.shells) { const k = Math.sin((1 - this.reload / def.reload) * Math.PI); m.left.position.set(-0.02, -0.05 * k, 0.3); }
    else if (busy && m.left) {                         // ur med magasinet, i med ett nytt
      const p = 1 - this.reload / def.reload, out = ease(clamp(p < 0.4 ? (p - 0.14) / 0.2 : (0.6 - p) / 0.16, 0, 1)), reach = ease(clamp(Math.min(p / 0.14, (0.92 - p) / 0.2), 0, 1));
      if (def.rocket) { const k = s.mag ? 0 : ease(clamp((0.56 - p) / 0.3, 0, 1)); m.mag.position.set(-0.05 * k, -0.2 * k, -0.3 * k); m.mag.visible = p > 0.2; m.left.position.set(-0.05 * k, -0.1 * k, -0.25 * reach); }
      else { m.mag.position.set(-0.05 * out, -0.26 * out, 0.06 * out); m.mag.visible = out < 0.97; m.left.position.set(-0.05 * out, -0.1 * reach - 0.26 * out, 0.2 * reach + 0.06 * out); }
    }
    const cycle = this.cool > 0 && !busy ? Math.sin(clamp((1 - this.cool / def.fire - 0.35) / 0.5, 0, 1) * Math.PI) : 0;
    if (def.pump) { m.left.position.z += 0.085 * cycle; g.rotation.x += 0.05 * cycle; }
    if (m.bolt) { m.bolt.position.z = 0.06 + 0.07 * cycle; m.bolt.rotation.z = -0.5 + Math.min(1, cycle * 3) * 1.1; g.rotation.z += 0.12 * cycle * h; }

    const on = this.lit > 0 && !this.scoped; this.flash.visible = on; this.flash.position.set(...def.muzzle); this.flashLight.position.set(def.muzzle[0] + 0.05, def.muzzle[1] + 0.08, def.muzzle[2] + 0.06);
    this.flash.scale.setScalar(mix(0.3, 0.16, a) * (def.back > 1.5 ? 1.8 : 1) * (0.8 + Math.random() * 0.4)); this.flashLight.intensity = on ? 1.6 : 0;
    this.dot.opacity = a; this.camera.fov = mix(52, 44, a); this.camera.updateProjectionMatrix();
  }
}
