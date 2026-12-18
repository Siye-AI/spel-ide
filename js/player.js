// Förstapersonsstyrning: gå, spring, glid, hoppa och krocka med omgivningen.
import * as THREE from 'three';
import { heightAt } from './site.js';

const RADIUS = 0.34, EYE = 1.68, LOW = 1.02, GRAVITY = 20, WALK = 4.8, RUN = 8.2;
const SLIDE = { push: 1.38, time: 0.95, drag: 1.15, end: 4.2, wait: 0.5 };      // fart i starten, längsta tid, inbromsning, slutfart, paus
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Player {
  constructor(camera) {                                // this.world sätts av Game
    this.camera = camera; this.keys = new Set(); this.active = false;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.grounded = true; this.bob = 0; this.eye = 0;
    this.low = 0; this.slow = 1; this.load = 1; this.sensitivity = 1; this.recover = 0; this.sprinting = false; this.noSprint = false;
    this.slide = 0; this.slideWait = 0; this.slideDir = new THREE.Vector3(); this.held = 0; this.tilt = 0; this.rush = 0; this.tapW = this.tapS = -1e9; this.dash = false; this.ducked = false;
    camera.rotation.order = 'YXZ';
    addEventListener('keydown', (e) => {
      if (!this.active || e.code === 'Escape' || /^F\d/.test(e.code)) return;
      // W två gånger snabbt: spring framåt utan att hålla W, tills man trycker W (eller S) igen.
      // S två gånger snabbt: huka utan att hålla något, tills man trycker S två gånger igen eller hoppar.
      if (!e.repeat && e.code === 'KeyW') {
        if (this.dash) { this.dash = false; this.tapW = -1e9; }
        else { if (e.timeStamp - this.tapW < 300) this.dash = true; this.tapW = e.timeStamp; }
      }
      if (!e.repeat && e.code === 'KeyS') {
        this.dash = false;
        if (e.timeStamp - this.tapS < 300) { this.ducked = !this.ducked; this.tapS = -1e9; } else this.tapS = e.timeStamp;
      }
      if (e.code === 'Space') this.ducked = false;
      this.keys.add(e.code); e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());
  }

  release() { this.keys.clear(); this.dash = this.ducked = false; }   // släpp alla knappar, t.ex. vid paus

  look(dx, dy) {
    const k = 0.0021 * this.sensitivity * this.camera.fov / 72;            // långsammare när man siktar
    this.yaw -= dx * k;
    this.pitch = clamp(this.pitch - dy * k, -1.5, 1.5);
  }

  place(x, z, yaw = 0, pitch = 0) {
    this.pos.set(x, heightAt(x, z), z); this.vel.set(0, 0, 0);
    this.yaw = yaw; this.pitch = pitch; this.eye = this.pos.y; this.low = 0; this.recover = 0; this.grounded = true; this.slide = this.slideWait = this.tilt = this.rush = 0; this.dash = this.ducked = false; this.sync();
  }

  get sliding() { return this.slide > 0; }
  // Fart som räknas för siktet: man siktar stadigare när man glider än när man springer.
  get pace() { return Math.min(Math.hypot(this.vel.x, this.vel.z), this.sliding ? 3.5 : 99); }

  startSlide() {
    const v = Math.hypot(this.vel.x, this.vel.z);
    this.slide = SLIDE.time; this.slideSpeed = v * SLIDE.push; this.slideDir.set(this.vel.x / v, 0, this.vel.z / v); this.onSlide?.();
  }

  // Rekyl: siktet hoppar upp och sjunker sedan tillbaka större delen av vägen.
  recoil(up, side) {
    this.pitch = clamp(this.pitch + up, -1.5, 1.5); this.yaw += side; this.recover += up * 0.7;
  }

  update(dt) {
    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    let fx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), fz = k('KeyS', 'ArrowDown') - Math.max(k('KeyW', 'ArrowUp'), this.dash ? 1 : 0);
    const l = Math.hypot(fx, fz) || 1, down = k('KeyC') || this.ducked, fast = Math.hypot(this.vel.x, this.vel.z) > RUN * this.load * 0.75;
    // C medan man springer ger en glidning. Håller man C när man landar glider man också.
    this.slideWait -= dt; if (!down) this.held = 0;
    if (down && !this.held && this.grounded && !this.sliding) { this.held = 1; if (fast && this.slideWait <= 0) this.startSlide(); }
    if (this.sliding) {
      this.slide -= dt; this.slideSpeed *= Math.exp(-dt * SLIDE.drag);
      if (this.slideSpeed < SLIDE.end * this.load || !this.grounded || k('Space')) this.slide = 0;
      if (!this.sliding) { this.slide = 0; this.slideWait = SLIDE.wait; }
    }
    const crouch = down || this.sliding;
    this.sprinting = (!!k('ShiftLeft', 'ShiftRight') || this.dash) && fz < 0 && !crouch && !this.noSprint;
    const speed = this.load * (this.sprinting ? RUN : WALK * this.slow * (crouch ? 0.5 : 1));
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), ease = 1 - Math.exp(-dt * (this.grounded ? 12 : 3));
    fx /= l; fz /= l;
    if (this.sliding) {                                // låst riktning, men A och D svänger lite
      const d = this.slideDir, turn = fx * dt * 0.9, x = d.x * Math.cos(turn) - d.z * Math.sin(turn); d.z = d.x * Math.sin(turn) + d.z * Math.cos(turn); d.x = x;
      this.vel.x = d.x * this.slideSpeed; this.vel.z = d.z * this.slideSpeed;
    } else {
      this.vel.x += ((fx * c + fz * s) * speed - this.vel.x) * ease;
      this.vel.z += ((fz * c - fx * s) * speed - this.vel.z) * ease;
    }
    if (this.grounded && k('Space')) { this.vel.y = 6.6; this.grounded = false; }

    const bx = this.pos.x, bz = this.pos.z;
    const n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.2));   // små steg, så man aldrig går genom väggar
    for (let i = 0; i < n; i++) { this.pos.x += this.vel.x * dt / n; this.pos.z += this.vel.z * dt / n; this.world.collide(this.pos, RADIUS, crouch ? 1.2 : 1.8); }

    if (this.sliding && Math.hypot(this.pos.x - bx, this.pos.z - bz) < this.slideSpeed * dt * 0.4) { this.slide = 0; this.slideWait = SLIDE.wait; this.vel.multiplyScalar(0.3); }   // tog emot

    const y = this.world.floor(this.pos);
    if (this.grounded && this.pos.y - y < 0.5) this.pos.y = y;
    else {
      this.vel.y -= GRAVITY * dt; this.pos.y += this.vel.y * dt; this.grounded = false;
      if (this.pos.y <= y) { this.pos.y = y; this.vel.y = 0; this.grounded = true; }
    }
    if (this.grounded && !this.sliding) this.bob += Math.hypot(this.pos.x - bx, this.pos.z - bz) * 1.9;
    this.low += ((this.sliding ? 1.2 : crouch ? 1 : 0) - this.low) * (1 - Math.exp(-dt * 13));
    this.tilt += ((this.sliding ? 0.055 : 0) - this.tilt) * (1 - Math.exp(-dt * 10)); this.rush += ((this.sliding ? 9 : this.sprinting ? 3 : 0) - this.rush) * (1 - Math.exp(-dt * 10));
    const back = this.recover * (1 - Math.exp(-dt * 7)); this.recover -= back; this.pitch -= back;
    this.eye += (this.pos.y - this.eye) * (this.grounded ? 1 - Math.exp(-dt * 18) : 1);
    this.sync();
  }

  sync() {
    const a = Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 5);
    this.camera.position.set(this.pos.x, this.eye + EYE + (LOW - EYE) * this.low + Math.sin(this.bob) * 0.035 * a, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, this.tilt);
  }
}
