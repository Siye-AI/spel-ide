// Alla ljud skapas i kod med Web Audio, så inga ljudfiler behövs.
// [volym, smällens ljushet, dess längd, mullrets ljushet, dess längd, bastonens start och slut]
const GUNS = {
  ak: [0.85, 4300, 0.1, 800, 0.38, 165, 42], magnum: [1, 3700, 0.12, 640, 0.48, 145, 36],
  pistol: [0.65, 4200, 0.07, 1200, 0.2, 230, 70], smg: [0.55, 5600, 0.055, 1300, 0.16, 210, 70], lmg: [0.85, 4300, 0.1, 750, 0.36, 140, 40],
  shotgun: [1.05, 3000, 0.14, 600, 0.5, 120, 34], sniper: [1.15, 6500, 0.12, 520, 0.95, 130, 30], rocket: [1, 1500, 0.4, 420, 0.9, 90, 30],
};

export class Sound {
  constructor(camera) { this.camera = camera; this.muted = false; this.volume = 0.5; }
  setVolume(v) { this.volume = v * 0.72; if (this.master && !this.muted) this.master.gain.value = this.volume; }

  unlock() {                                           // måste ske efter ett klick
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.volume;
    const comp = c.createDynamicsCompressor(); this.master.connect(comp); comp.connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  toggle() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : this.volume; return this.muted; }

  // Volym och sida beroende på var ljudet kommer ifrån.
  out(vol, pos) {
    const c = this.ctx, g = c.createGain(); let pan = 0, d = 0;
    if (pos) {
      const e = this.camera.matrixWorld.elements, x = pos.x - e[12], y = pos.y - e[13], z = pos.z - e[14];
      d = Math.hypot(x, y, z) || 1; pan = (x * e[0] + y * e[1] + z * e[2]) / d * 0.8; vol *= 1 / (1 + d / 12);
    }
    g.gain.value = vol;
    const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.master);
    return { g, d };
  }
  burst(to, len, freq, q, vol, type = 'lowpass', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * 0.5, len + 0.02);
  }
  tone(to, len, f0, f1, vol, type = 'sine', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.02);
  }

  play(name, pos) {
    if (!this.ctx || this.muted) return;
    const on = (v) => this.out(v, pos);
    if (name === 'shot') { const { g } = on(0.75); this.burst(g, 0.09, 5200, 0.6, 1); this.burst(g, 0.34, 900, 0.5, 0.55); this.tone(g, 0.12, 170, 45, 0.9); }
    else if (GUNS[name]) {
      const [vol, crack, crackLen, body, bodyLen, f0, f1] = GUNS[name], { g } = on(vol);
      this.burst(g, crackLen, crack, 0.6, 1); this.burst(g, bodyLen, body, 0.5, 0.6); this.tone(g, bodyLen * 0.4, f0, f1, 0.9);
      if (name === 'shotgun') { this.burst(g, 0.05, 1500, 3, 0.5, 'bandpass', 0.34); this.burst(g, 0.05, 1100, 3, 0.55, 'bandpass', 0.55); }
      if (name === 'sniper') { this.burst(g, 0.04, 2400, 3, 0.4, 'bandpass', 0.5); this.burst(g, 0.05, 1700, 3, 0.45, 'bandpass', 0.95); }
    }
    else if (name === 'knife') { const { g } = on(0.5); this.burst(g, 0.16, 1900, 1.5, 0.7, 'bandpass'); }
    else if (name === 'armor') { const { g } = on(0.5); this.tone(g, 0.07, 480, 300, 0.7, 'square'); this.burst(g, 0.05, 1800, 2, 0.8, 'bandpass'); }
    else if (name === 'shell') { const { g } = on(0.5); this.burst(g, 0.04, 1600, 3, 1, 'bandpass'); this.burst(g, 0.03, 2700, 3, 0.7, 'bandpass', 0.06); }
    else if (name === 'bounce') { const { g } = on(0.5); this.tone(g, 0.05, 900, 600, 0.5, 'triangle'); }
    else if (name === 'enemyShot') { const { g, d } = on(1); this.burst(g, 0.1, Math.max(700, 4200 - d * 60), 0.6, 0.8); this.burst(g, 0.3, 500, 0.5, 0.5); }
    else if (name === 'laser') { const { g } = on(0.7); this.tone(g, 0.2, 1500, 190, 0.5, 'sawtooth'); this.tone(g, 0.15, 720, 90, 0.4, 'square'); }
    else if (name === 'stone') { const { g } = on(0.6); this.burst(g, 0.06, 2600, 2, 0.8, 'bandpass'); }
    else if (name === 'metal') { const { g } = on(0.5); this.tone(g, 0.2, 2300, 1700, 0.4, 'triangle'); this.burst(g, 0.04, 4000, 1, 0.5, 'highpass'); }
    else if (name === 'glass') { const { g } = on(0.7); this.burst(g, 0.2, 5200, 3, 0.8, 'bandpass'); for (let i = 0; i < 4; i++) this.tone(g, 0.1, 2600 + Math.random() * 2600, 2400, 0.14, 'triangle', i * 0.03); }
    else if (name === 'hit') { const { g } = on(0.35); this.tone(g, 0.05, 1250, 900, 0.8, 'square'); }
    else if (name === 'head') { const { g } = on(0.45); this.tone(g, 0.07, 1900, 1800, 0.7, 'triangle'); this.tone(g, 0.12, 2600, 2500, 0.5, 'triangle', 0.05); }
    else if (name === 'kill') { const { g } = on(0.5); this.tone(g, 0.16, 620, 300, 0.6, 'triangle'); }
    else if (name === 'hurt') { const { g } = on(0.8); this.burst(g, 0.12, 500, 1, 1); this.tone(g, 0.14, 140, 70, 0.8); }
    else if (name === 'whiz') { const { g } = on(0.6); this.burst(g, 0.12, 3200, 5, 0.5, 'bandpass'); }
    else if (name === 'boom') { const { g } = on(2.2); this.burst(g, 0.9, 420, 0.5, 1); this.tone(g, 0.6, 110, 28, 1); }
    else if (name === 'smoke') { const { g } = on(1); this.burst(g, 1.6, 3000, 0.6, 0.5, 'bandpass'); }
    else if (name === 'slide') { const { g } = on(0.5); this.burst(g, 0.75, 900, 0.8, 0.8, 'bandpass'); this.burst(g, 0.5, 2600, 1, 0.25, 'bandpass'); }
    else if (name === 'click') { const { g } = on(0.5); this.burst(g, 0.03, 3000, 3, 0.8, 'bandpass'); }
    else if (name === 'magOut') { const { g } = on(0.5); this.burst(g, 0.05, 1700, 3, 1, 'bandpass'); this.burst(g, 0.06, 800, 2, 0.6, 'bandpass', 0.07); }
    else if (name === 'magIn') { const { g } = on(0.6); this.burst(g, 0.05, 1200, 3, 1, 'bandpass'); this.burst(g, 0.04, 2600, 3, 0.9, 'bandpass', 0.22); this.burst(g, 0.05, 1900, 3, 1, 'bandpass', 0.31); }
    else if (name === 'step') { const { g } = on(0.16); this.burst(g, 0.07, 700 + Math.random() * 300, 1, 1); }
    else if (name === 'pickup') { const { g } = on(0.4); this.tone(g, 0.08, 520, 540, 0.6, 'triangle'); this.tone(g, 0.12, 780, 800, 0.6, 'triangle', 0.08); }
    else if (name === 'wave') { const { g } = on(0.5); for (const [i, f] of [220, 277, 330].entries()) this.tone(g, 0.9, f, f, 0.35, 'sawtooth', i * 0.12); }
  }
}
