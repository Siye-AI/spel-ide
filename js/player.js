// Förstapersonsstyrning: gå, spring, hoppa och krocka med omgivningen.
import * as THREE from 'three';
import { heightAt } from './site.js';

const RADIUS = 0.34, EYE = 1.68, LOW = 1.02, GRAVITY = 20, WALK = 4.8, RUN = 8.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Player {
  constructor(camera) {                                // this.world sätts av Game
    this.camera = camera; this.keys = new Set(); this.active = false;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.grounded = true; this.bob = 0; this.eye = 0;
    this.low = 0; this.slow = 1; this.load = 1; this.sensitivity = 1; this.recover = 0; this.sprinting = false; this.noSprint = false;
    camera.rotation.order = 'YXZ';
    addEventListener('keydown', (e) => {
      if (!this.active || e.code === 'Escape' || /^F\d/.test(e.code)) return;
      this.keys.add(e.code); e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  look(dx, dy) {
    const k = 0.0021 * this.sensitivity * this.camera.fov / 72;            // långsammare när man siktar
    this.yaw -= dx * k;
    this.pitch = clamp(this.pitch - dy * k, -1.5, 1.5);
  }

  place(x, z, yaw = 0, pitch = 0) {
    this.pos.set(x, heightAt(x, z), z); this.vel.set(0, 0, 0);
    this.yaw = yaw; this.pitch = pitch; this.eye = this.pos.y; this.low = 0; this.recover = 0; this.grounded = true; this.sync();
  }

  // Rekyl: siktet hoppar upp och sjunker sedan tillbaka större delen av vägen.
  recoil(up, side) {
    this.pitch = clamp(this.pitch + up, -1.5, 1.5); this.yaw += side; this.recover += up * 0.7;
  }

  update(dt) {
    const k = (...c) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    let fx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), fz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp');
    const l = Math.hypot(fx, fz) || 1, crouch = k('KeyC');
    this.sprinting = !!k('ShiftLeft', 'ShiftRight') && fz < 0 && !crouch && !this.noSprint;
    const speed = this.load * (this.sprinting ? RUN : WALK * this.slow * (crouch ? 0.5 : 1));
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), ease = 1 - Math.exp(-dt * (this.grounded ? 12 : 3));
    fx /= l; fz /= l;
    this.vel.x += ((fx * c + fz * s) * speed - this.vel.x) * ease;
    this.vel.z += ((fz * c - fx * s) * speed - this.vel.z) * ease;
    if (this.grounded && k('Space')) { this.vel.y = 6.6; this.grounded = false; }

    const bx = this.pos.x, bz = this.pos.z;
    const n = Math.max(1, Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / 0.2));   // små steg, så man aldrig går genom väggar
    for (let i = 0; i < n; i++) { this.pos.x += this.vel.x * dt / n; this.pos.z += this.vel.z * dt / n; this.world.collide(this.pos, RADIUS, crouch ? 1.2 : 1.8); }

    const y = this.world.floor(this.pos);
    if (this.grounded && this.pos.y - y < 0.5) this.pos.y = y;
    else {
      this.vel.y -= GRAVITY * dt; this.pos.y += this.vel.y * dt; this.grounded = false;
      if (this.pos.y <= y) { this.pos.y = y; this.vel.y = 0; this.grounded = true; }
    }
    if (this.grounded) this.bob += Math.hypot(this.pos.x - bx, this.pos.z - bz) * 1.9;
    this.low += (crouch - this.low) * (1 - Math.exp(-dt * 12));
    const back = this.recover * (1 - Math.exp(-dt * 7)); this.recover -= back; this.pitch -= back;
    this.eye += (this.pos.y - this.eye) * (this.grounded ? 1 - Math.exp(-dt * 18) : 1);
    this.sync();
  }

  sync() {
    const a = Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 5);
    this.camera.position.set(this.pos.x, this.eye + EYE + (LOW - EYE) * this.low + Math.sin(this.bob) * 0.035 * a, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
