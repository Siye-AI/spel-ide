// Handgranater som studsar och raketer som flyger. onBoom(punkt, vapen, ägare) anropas när något smäller.
// ägare är null för våra egna, annars id för den spelare på nätet som kastade eller sköt.
import * as THREE from 'three';
import { BOUNDS, WATER, heightAt } from './site.js';
import { GRENADES } from './arsenal.js';
import { Part } from './parts.js';

const ROCKET_SPEED = 48, R = 0.06;

export class Explosives {
  constructor(scene, world, fx, sound, onBoom) {
    Object.assign(this, { scene, world, fx, sound, onBoom }); this.live = [];
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.grenadeGeo = Object.fromEntries(GRENADES.map((d) => [d.id, d.build()]));
    this.rocketGeo = new Part().limb([0, 0, 0.3], [0, 0, -0.1], 0.03, 0.03, 0x5d6b3a, false).limb([0, 0, 0.1], [0, 0, 0.25], 0.05, 0.05, 0x5d6b3a, false).limb([0, 0, 0.25], [0, 0, 0.42], 0.05, 0.01, 0x5d6b3a).box(0.16, 0.004, 0.09, 0, 0, -0.1, 0x2a2c2d).box(0.004, 0.16, 0.09, 0, 0, -0.1, 0x2a2c2d).build();
  }

  add(geo, p, v, extra) { const m = new THREE.Mesh(geo, this.mat); m.position.copy(p); this.scene.add(m); this.live.push({ m, v, ...extra }); return m; }
  throwGrenade(p, dir, carry, def) { const v = dir.clone().multiplyScalar(17).add(new THREE.Vector3(carry.x * 0.6, 3.2, carry.z * 0.6)); this.grenade(p, v, def, null); return v; }
  grenade(p, v, def, owner) { this.add(this.grenadeGeo[def.id], p, v.clone(), { fuse: def.fuse, def, owner }); }
  launchRocket(p, dir, dist, def, owner = null) { this.add(this.rocketGeo, p, dir.clone().multiplyScalar(ROCKET_SPEED), { rocket: true, left: dist, smoke: 0, dir: dir.clone(), def, owner }).lookAt(p.clone().add(dir)); }
  clear() { for (const g of this.live) this.scene.remove(g.m); this.live = []; }

  inside(p) {
    if (p.x > BOUNDS.x0 && p.x < BOUNDS.x1 && p.z > BOUNDS.z0 && p.z < BOUNDS.z1 && p.y < heightAt(p.x, p.z) + R) return true;
    return this.world.solids.some((s) => p.x > s.x0 - R && p.x < s.x1 + R && p.z > s.z0 - R && p.z < s.z1 + R && p.y > s.y0 - R && p.y < s.y1 + R);
  }

  update(dt, enemies) {
    for (const g of this.live) {
      const p = g.m.position;
      if (g.rocket) {
        const step = Math.min(g.left, ROCKET_SPEED * dt), hit = enemies.raycast(p, g.dir, step + 0.3);
        p.addScaledVector(g.dir, hit ? Math.max(0, hit.dist - 0.1) : step); g.left -= step;
        if ((g.smoke -= dt) <= 0) { g.smoke = 0.025; this.fx.addPuff(p, 0xd9d6d0, 0.25, 0.7, 0.5, 0.4); }
        if (hit || g.left <= 0.01) g.done = true;
      } else {
        g.fuse -= dt; g.v.y -= 15 * dt;
        for (const k of ['y', 'x', 'z']) {             // en riktning i taget, studsa vid krock
          const old = p[k]; p[k] += g.v[k] * dt;
          if (!this.inside(p)) continue;
          p[k] = old; if (g.def.impact) { g.done = true; break; }
          if (Math.abs(g.v[k]) > 1.5) this.sound.play('bounce', p);
          g.v[k] *= -0.38; if (k === 'y') { g.v.x *= 0.72; g.v.z *= 0.72; if (Math.abs(g.v.y) < 0.8) g.v.y = 0; }
        }
        if (!g.done && this.inside(p)) p.y = Math.max(p.y, heightAt(p.x, p.z) + R);      // marken lutar
        g.m.rotation.x += g.v.length() * dt * 2; g.m.rotation.z += g.v.x * dt * 2;
        if (p.y < WATER) { this.fx.addPuff(p, 0xeaf4f8, 1.4, 0.8, 0.9, 2.5); g.drop = true; }
        if (g.fuse <= 0) g.done = true;
      }
    }
    const out = this.live.filter((g) => g.done || g.drop);
    this.live = this.live.filter((g) => !g.done && !g.drop);
    for (const g of out) { this.scene.remove(g.m); if (g.done) this.onBoom(g.m.position.clone(), g.def, g.owner); }
  }
}
