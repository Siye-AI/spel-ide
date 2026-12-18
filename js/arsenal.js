// Alla vapen och granater: siffror för hur de beter sig och former för hur de ser ut.
// I modellerna ligger siktlinjen på y = 0 och x = 0, och pipan pekar mot -z.
import { Part } from './parts.js';

const K = 0x23262a, D = 0x15171a, TAN = 0x8a7a5c, GREEN = 0x4a5238, GLOVE = 0x2c2f2b, SLEEVE = 0x4a5238, WOOD = 0x6b4226, STEEL = 0x8d9196;

let hands = true;                                      // av när vapnet ska visas för sig självt i menyn
const rightHand = (b, x, y, z) => hands && b.ball(0.036, x, y, z, GLOVE, [0.95, 1.2, 1.1]).box(0.05, 0.02, 0.05, x - 0.008, y + 0.01, z - 0.025, GLOVE)
  .limb([x + 0.004, y - 0.02, z + 0.03], [x + 0.07, y - 0.135, z + 0.29], 0.033, 0.05, SLEEVE);
const leftHand = (b, x, y, z) => hands && b.ball(0.034, x, y, z, GLOVE, [1.1, 0.7, 1.5]).box(0.014, 0.035, 0.08, x - 0.026, y + 0.026, z, GLOVE).box(0.014, 0.03, 0.07, x + 0.033, y + 0.023, z, GLOVE)
  .limb([x - 0.008, y - 0.019, z + 0.02], [x - 0.156, y - 0.184, z + 0.37], 0.032, 0.05, SLEEVE);
const rail = (b, z0, z1, y = -0.05) => { b.box(0.03, 0.012, z0 - z1, 0, y, (z0 + z1) / 2, D); for (let z = z0 - 0.02; z > z1; z -= 0.022) b.box(0.032, 0.005, 0.009, 0, y + 0.007, z, D); };
const grip = (b, y, z) => b.box(0.034, 0.085, 0.042, 0, y, z, D, [-0.35, 0, 0]).box(0.01, 0.006, 0.07, 0, y + 0.018, z - 0.055, D);

// damage = skada per kula, fire = sekunder mellan skott, spread = [från höften, siktat], move = hur fort man går
// near/far = avstånd där skadan börjar falla och har halverats
// slot = plats i utrustningen: ett huvudvapen, en pistol och kniven
export const ARSENAL = [
  {
    id: 'mk47', slot: 'primary', name: 'MK47', text: 'Hits hard, kicks hard', sound: 'ak', auto: true, damage: 43, fire: 0.1, mag: 30, reserve: 180, reload: 2.3, spread: [0.019, 0.0016], heat: 0.02, kick: 0.0165, back: 0.95, aimFov: 50, move: 0.98,
    hip: [0.135, -0.12, -0.33], aim: [0, 0, -0.17], muzzle: [0, -0.07, -0.7],
    build(b, left, mag) {
      b.box(0.036, 0.05, 0.25, 0, -0.084, -0.03, K).limb([0, -0.061, 0.07], [0, -0.054, -0.14], 0.016, 0.0175, K, false, 14).box(0.006, 0.014, 0.05, 0.022, -0.062, -0.04, STEEL).box(0.004, 0.01, 0.1, 0.021, -0.085, 0, D)
        .box(0.042, 0.042, 0.17, 0, -0.08, -0.25, WOOD).limb([0, -0.05, -0.17], [0, -0.05, -0.33], 0.0175, 0.015, WOOD, false, 12).box(0.044, 0.05, 0.012, 0, -0.075, -0.338, D)
        .limb([0, -0.07, -0.33], [0, -0.07, -0.6], 0.008, 0.008, D, false).limb([0, -0.048, -0.33], [0, -0.048, -0.46], 0.0075, 0.0075, D, false).box(0.02, 0.036, 0.03, 0, -0.058, -0.455, D).limb([0, -0.07, -0.58], [0, -0.07, -0.65], 0.012, 0.012, D, false)
        .box(0.012, 0.05, 0.018, 0, -0.043, -0.55, D).box(0.0022, 0.02, 0.0022, 0, -0.01, -0.55, D).box(0.022, 0.014, 0.045, 0, -0.026, -0.15, D)
        .box(0.034, 0.046, 0.11, 0, -0.092, 0.135, WOOD, [0.1, 0, 0]).box(0.036, 0.095, 0.15, 0, -0.118, 0.245, WOOD, [0.14, 0, 0]).box(0.037, 0.105, 0.012, 0, -0.128, 0.322, D, [0.14, 0, 0])
        .box(0.032, 0.09, 0.04, 0, -0.15, 0.062, WOOD, [-0.35, 0, 0]).box(0.01, 0.006, 0.07, 0, -0.135, 0.01, D);
      for (const s of [-1, 1]) b.box(0.002, 0.021, 0.008, s * 0.0085, -0.0085, -0.55, D).box(0.007, 0.014, 0.004, s * 0.0058, -0.011, -0.135, D);
      rightHand(b, 0, -0.152, 0.068); leftHand(left, -0.004, -0.12, -0.25);
      for (const [y, z, r] of [[-0.128, -0.077, 0.08], [-0.17, -0.085, 0.24], [-0.211, -0.099, 0.42], [-0.248, -0.119, 0.6]]) mag.box(0.026, 0.05, 0.06, 0, y, z, 0x33302d, [r, 0, 0]).box(0.029, 0.005, 0.05, 0, y, z, D, [r, 0, 0]);
    },
  },
  {
    id: 'rifle', slot: 'primary', name: 'Assault rifle', text: 'Steady, with red dot', sound: 'shot', auto: true, damage: 34, fire: 0.092, mag: 30, reserve: 180, reload: 2, spread: [0.016, 0.0012], heat: 0.016, kick: 0.0125, back: 0.75, aimFov: 44, move: 1,
    hip: [0.135, -0.125, -0.33], aim: [0, 0, -0.17], muzzle: [0, -0.08, -0.66], optic: -0.03,
    build(b, left, mag) {
      b.box(0.042, 0.062, 0.21, 0, -0.085, -0.02, K).box(0.036, 0.03, 0.19, 0, -0.118, -0.015, TAN).box(0.046, 0.052, 0.25, 0, -0.084, -0.255, TAN).box(0.05, 0.012, 0.24, 0, -0.112, -0.255, D)
        .limb([0, -0.08, -0.37], [0, -0.08, -0.56], 0.0085, 0.0085, D, false).limb([0, -0.08, -0.54], [0, -0.08, -0.61], 0.014, 0.014, D, false).box(0.008, 0.03, 0.014, 0, -0.035, -0.36, D)
        .limb([0, -0.085, 0.08], [0, -0.085, 0.2], 0.016, 0.016, D, false).box(0.038, 0.105, 0.11, 0, -0.1, 0.22, TAN).box(0.04, 0.11, 0.014, 0, -0.1, 0.28, D).box(0.006, 0.02, 0.06, 0.023, -0.083, -0.01, STEEL).box(0.034, 0.022, 0.05, 0, -0.036, -0.03, D);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(0.003, 0.018, 0.026, s * 0.0235, -0.082, -0.165 - i * 0.045, D);
      rail(b, 0.09, -0.37); grip(b, -0.17, 0.065); rightHand(b, 0, -0.165, 0.07); leftHand(left, -0.004, -0.126, -0.27);
      mag.box(0.026, 0.07, 0.056, 0, -0.155, -0.055, D, [0.08, 0, 0]).box(0.026, 0.07, 0.056, 0, -0.213, -0.066, D, [0.22, 0, 0]).box(0.03, 0.012, 0.062, 0, -0.25, -0.074, K, [0.22, 0, 0]);
    },
  },
  {
    id: 'pistol', slot: 'pistol', name: '9 mm pistol', text: 'Never runs out of ammo', sound: 'pistol', damage: 32, fire: 0.14, mag: 15, reserve: Infinity, reload: 1.35, spread: [0.013, 0.002], heat: 0.02, kick: 0.017, back: 1, aimFov: 56, move: 1.08, near: 20, far: 60,
    hip: [0.1, -0.1, -0.4], aim: [0, 0.004, -0.34], muzzle: [0, -0.03, -0.24],
    build(b, left, mag) {
      b.box(0.026, 0.03, 0.195, 0, -0.027, -0.085, K).box(0.024, 0.022, 0.16, 0, -0.052, -0.08, D).limb([0, -0.025, -0.18], [0, -0.025, -0.19], 0.008, 0.008, STEEL, false)
        .box(0.029, 0.1, 0.046, 0, -0.105, -0.002, D, [-0.2, 0, 0]).box(0.008, 0.005, 0.05, 0, -0.088, -0.05, D).box(0.003, 0.022, 0.003, 0, -0.072, -0.04, D)
        .box(0.004, 0.012, 0.006, 0, -0.008, -0.172, D).box(0.0025, 0.0025, 0.001, 0, -0.005, -0.1685, 0xf4f4e8);
      for (const s of [-1, 1]) b.box(0.007, 0.012, 0.008, s * 0.0085, -0.008, 0.003, D).box(0.0025, 0.0025, 0.001, s * 0.0085, -0.006, 0.0075, 0xf4f4e8);
      for (let i = 0; i < 5; i++) b.box(0.0268, 0.02, 0.003, 0, -0.027, -0.012 - i * 0.007, D);
      rightHand(b, 0.004, -0.105, 0.008); leftHand(left, -0.022, -0.115, -0.004); mag.box(0.022, 0.09, 0.036, 0, -0.118, 0, 0x303338, [-0.2, 0, 0]).box(0.03, 0.01, 0.05, 0, -0.16, 0.009, D, [-0.2, 0, 0]);
    },
  },
  {
    id: 'magnum', slot: 'pistol', name: 'Magnum', text: 'Six heavy shots', sound: 'magnum', damage: 98, fire: 0.4, mag: 6, reserve: 48, reload: 2.1, spread: [0.018, 0.0016], heat: 0.02, kick: 0.04, back: 1.7, aimFov: 52, move: 1.05, near: 26, far: 70,
    hip: [0.1, -0.1, -0.4], aim: [0, 0.004, -0.34], muzzle: [0, -0.028, -0.31],
    build(b, left, mag) {
      b.limb([0, -0.028, -0.05], [0, -0.028, -0.27], 0.011, 0.011, STEEL, false, 14).box(0.014, 0.018, 0.2, 0, -0.047, -0.16, STEEL).box(0.012, 0.008, 0.21, 0, -0.016, -0.165, STEEL).box(0.022, 0.014, 0.12, 0, -0.018, -0.01, STEEL).box(0.022, 0.016, 0.11, 0, -0.072, -0.012, STEEL).box(0.024, 0.055, 0.02, 0, -0.045, 0.04, STEEL)
        .box(0.01, 0.018, 0.012, 0, -0.03, 0.056, D, [-0.5, 0, 0]).box(0.003, 0.012, 0.012, 0, -0.007, -0.262, 0xd0402a).box(0.03, 0.1, 0.044, 0, -0.112, 0.056, WOOD, [-0.28, 0, 0]).box(0.008, 0.005, 0.05, 0, -0.1, 0, D).box(0.003, 0.02, 0.004, 0, -0.087, 0.008, D);
      for (const s of [-1, 1]) b.box(0.006, 0.01, 0.006, s * 0.0065, -0.008, 0.04, D);
      rightHand(b, 0.004, -0.115, 0.064); leftHand(left, -0.022, -0.125, 0.052);
      mag.limb([0, -0.045, -0.038], [0, -0.045, 0.026], 0.0225, 0.0225, STEEL, false, 12); for (let i = 0; i < 6; i++) mag.limb([Math.sin(i * 1.047) * 0.0215, -0.045 + Math.cos(i * 1.047) * 0.0215, -0.04], [Math.sin(i * 1.047) * 0.0215, -0.045 + Math.cos(i * 1.047) * 0.0215, 0.01], 0.0045, 0.0045, D, false, 6);
    },
  },
  {
    id: 'autopistol', slot: 'pistol', name: 'Machine pistol', text: 'Full auto up close', sound: 'smg', auto: true, damage: 19, fire: 0.058, mag: 24, reserve: 240, reload: 1.5, spread: [0.024, 0.006], heat: 0.02, kick: 0.0095, back: 0.6, aimFov: 58, move: 1.08, near: 10, far: 34,
    hip: [0.1, -0.1, -0.4], aim: [0, 0.004, -0.34], muzzle: [0, -0.03, -0.29],
    build(b, left, mag) {
      b.box(0.028, 0.032, 0.2, 0, -0.028, -0.085, 0x3a3d42).box(0.025, 0.022, 0.17, 0, -0.054, -0.085, D).limb([0, -0.028, -0.18], [0, -0.028, -0.24], 0.011, 0.011, D, false, 12).box(0.029, 0.1, 0.046, 0, -0.107, -0.002, D, [-0.2, 0, 0]).box(0.008, 0.005, 0.05, 0, -0.09, -0.05, D).box(0.003, 0.022, 0.003, 0, -0.074, -0.04, D)
        .box(0.004, 0.012, 0.006, 0, -0.008, -0.172, D).box(0.0025, 0.0025, 0.001, 0, -0.005, -0.1685, 0x8df07a).box(0.02, 0.018, 0.05, 0, -0.074, -0.125, K);
      for (const s of [-1, 1]) b.box(0.007, 0.012, 0.008, s * 0.0085, -0.008, 0.003, D).box(0.0025, 0.0025, 0.001, s * 0.0085, -0.006, 0.0075, 0x8df07a);
      for (let i = 0; i < 4; i++) b.box(0.0285, 0.012, 0.009, 0, -0.024, -0.1 - i * 0.02, D);
      rightHand(b, 0.004, -0.107, 0.008); leftHand(left, -0.022, -0.117, -0.004); mag.box(0.022, 0.15, 0.036, 0, -0.145, 0.006, 0x303338, [-0.2, 0, 0]).box(0.028, 0.01, 0.046, 0, -0.219, 0.021, D, [-0.2, 0, 0]);
    },
  },
  {
    id: 'smg', slot: 'primary', name: 'Submachine gun', text: 'Fast and light', sound: 'smg', auto: true, damage: 24, fire: 0.066, mag: 35, reserve: 245, reload: 1.7, spread: [0.02, 0.004], heat: 0.014, kick: 0.0075, back: 0.5, aimFov: 52, move: 1.06, near: 14, far: 42,
    hip: [0.125, -0.12, -0.33], aim: [0, 0, -0.18], muzzle: [0, -0.075, -0.4], optic: -0.02,
    build(b, left, mag) {
      b.box(0.04, 0.055, 0.25, 0, -0.078, -0.04, K).limb([0, -0.062, -0.28], [0, -0.062, 0.08], 0.021, 0.021, K, false).box(0.046, 0.05, 0.12, 0, -0.086, -0.215, D).limb([0, -0.075, -0.27], [0, -0.075, -0.35], 0.012, 0.012, D, false)
        .box(0.012, 0.03, 0.012, 0, -0.03, -0.265, D).box(0.034, 0.022, 0.05, 0, -0.036, -0.02, D).box(0.012, 0.012, 0.16, 0.014, -0.07, 0.16, D).box(0.012, 0.012, 0.16, -0.014, -0.07, 0.16, D).box(0.034, 0.1, 0.018, 0, -0.1, 0.245, D);
      rail(b, 0.06, -0.15); grip(b, -0.155, 0.06); rightHand(b, 0, -0.15, 0.065); leftHand(left, -0.004, -0.125, -0.215);
      mag.box(0.022, 0.07, 0.04, 0, -0.135, -0.1, D, [0.1, 0, 0]).box(0.022, 0.07, 0.04, 0, -0.197, -0.113, D, [0.28, 0, 0]).box(0.022, 0.05, 0.04, 0, -0.248, -0.133, D, [0.45, 0, 0]);
    },
  },
  {
    id: 'shotgun', slot: 'primary', name: 'Shotgun', text: 'Deadly up close', sound: 'shotgun', pellets: 8, damage: 19, fire: 0.82, mag: 7, reserve: 42, reload: 0.5, shells: true, spread: [0.05, 0.034], heat: 0, kick: 0.045, back: 1.9, aimFov: 56, move: 0.98, near: 9, far: 24, pump: true,
    hip: [0.13, -0.115, -0.32], aim: [0, -0.016, -0.36], muzzle: [0, -0.025, -0.78],
    build(b, left) {
      b.limb([0, -0.025, -0.08], [0, -0.025, -0.72], 0.0135, 0.0135, D, false, 14).limb([0, -0.056, -0.08], [0, -0.056, -0.6], 0.0125, 0.0125, D, false, 14).box(0.04, 0.07, 0.2, 0, -0.05, 0, K).box(0.034, 0.014, 0.03, 0, -0.045, -0.6, D)
        .ball(0.004, 0, -0.005, -0.715, 0xf0c060).box(0.004, 0.012, 0.07, 0.021, -0.045, 0, STEEL).box(0.012, 0.006, 0.08, 0, -0.098, 0.04, D)
        .limb([0, -0.065, 0.09], [0, -0.1, 0.19], 0.022, 0.02, WOOD).box(0.036, 0.1, 0.2, 0, -0.115, 0.28, WOOD, [0.12, 0, 0]);
      rightHand(b, 0, -0.1, 0.13); left.limb([0, -0.056, -0.24], [0, -0.056, -0.42], 0.024, 0.024, WOOD, false, 12);
      for (let i = 0; i < 6; i++) left.limb([0, -0.056, -0.262 - i * 0.026], [0, -0.056, -0.27 - i * 0.026], 0.0255, 0.0255, 0x4d2e1a, false, 12);
      leftHand(left, -0.004, -0.088, -0.33);
    },
  },
  {
    id: 'sniper', slot: 'primary', name: 'Sniper rifle', text: 'Long range, with scope', sound: 'sniper', damage: 175, pierce: true, fire: 1.25, mag: 5, reserve: 30, reload: 2.5, spread: [0.05, 0.0002], heat: 0, kick: 0.04, back: 1.8, aimFov: 13, scope: true, move: 0.92, bolt: true,
    hip: [0.13, -0.125, -0.32], aim: [0, 0, -0.15], muzzle: [0, -0.075, -0.95],
    build(b, left, mag) {
      b.limb([0, -0.075, -0.1], [0, -0.075, -0.82], 0.012, 0.0095, D, false).limb([0, -0.075, -0.82], [0, -0.075, -0.9], 0.016, 0.016, D, false).box(0.042, 0.045, 0.3, 0, -0.08, -0.02, K).box(0.05, 0.045, 0.46, 0, -0.108, -0.18, GREEN)
        .box(0.042, 0.1, 0.2, 0, -0.12, 0.25, GREEN).box(0.036, 0.05, 0.14, 0, -0.1, 0.12, GREEN).box(0.03, 0.03, 0.12, 0, -0.06, 0.25, GREEN).box(0.044, 0.11, 0.014, 0, -0.12, 0.355, D)
        .limb([0, 0, 0.08], [0, 0, -0.12], 0.016, 0.016, D, false, 18).limb([0, 0, -0.1], [0, 0, -0.2], 0.018, 0.028, D, false, 18).limb([0, 0, 0.11], [0, 0, 0.05], 0.022, 0.018, D, false, 18).ball(0.012, 0, 0.018, -0.03, D).ball(0.012, 0.018, 0, -0.03, D);
      for (const z of [-0.08, 0.04]) b.box(0.016, 0.045, 0.02, 0, -0.035, z, K);
      for (const s of [-1, 1]) b.limb([s * 0.02, -0.125, -0.38], [s * 0.03, -0.135, -0.16], 0.007, 0.007, D, false, 6);
      grip(b, -0.165, 0.085); rightHand(b, 0, -0.16, 0.09); leftHand(left, -0.004, -0.15, -0.24); mag.box(0.028, 0.06, 0.08, 0, -0.15, -0.03, D);
    },
  },
  {
    id: 'lmg', slot: 'primary', name: 'Machine gun', text: 'Huge magazine, heavy', sound: 'lmg', auto: true, damage: 33, fire: 0.08, mag: 100, reserve: 300, reload: 3.8, spread: [0.027, 0.0035], heat: 0.02, kick: 0.0105, back: 0.65, aimFov: 48, move: 0.78,
    hip: [0.14, -0.13, -0.33], aim: [0, 0, -0.18], muzzle: [0, -0.085, -0.82], optic: -0.02,
    build(b, left, mag) {
      b.box(0.052, 0.075, 0.32, 0, -0.092, -0.04, K).box(0.048, 0.012, 0.22, 0, -0.05, -0.02, D).limb([0, -0.085, -0.2], [0, -0.085, -0.7], 0.0125, 0.0125, D, false).limb([0, -0.085, -0.7], [0, -0.085, -0.77], 0.017, 0.013, D, false).limb([0, -0.115, -0.2], [0, -0.115, -0.5], 0.009, 0.009, D, false)
        .box(0.05, 0.06, 0.2, 0, -0.112, -0.29, GREEN).box(0.034, 0.022, 0.05, 0, -0.036, -0.02, D).box(0.01, 0.04, 0.012, 0, -0.055, -0.66, D).box(0.042, 0.11, 0.17, 0, -0.11, 0.23, GREEN).box(0.034, 0.04, 0.05, 0, -0.09, 0.13, K);
      for (const s of [-1, 1]) b.limb([s * 0.012, -0.12, -0.5], [s * 0.05, -0.15, -0.26], 0.006, 0.006, D, false, 6);
      for (let i = 0; i < 6; i++) b.box(0.028, 0.02, 0.004, 0, -0.085, -0.42 - i * 0.02, D);
      for (let i = 0; i < 5; i++) b.limb([-0.03 - i * 0.008, -0.085 - i * i * 0.004, -0.085], [-0.03 - i * 0.008, -0.085 - i * i * 0.004, -0.03], 0.0055, 0.003, 0xd0a040, false, 6);
      rail(b, 0.07, -0.17); grip(b, -0.18, 0.075); rightHand(b, 0, -0.175, 0.08); leftHand(left, -0.004, -0.158, -0.3); mag.box(0.1, 0.13, 0.13, -0.025, -0.2, -0.06, GREEN).box(0.104, 0.012, 0.134, -0.025, -0.14, -0.06, D);
    },
  },
  {
    id: 'rocket', slot: 'primary', name: 'Rocket launcher', text: 'Blows up groups', sound: 'rocket', rocket: true, damage: 420, radius: 6.5, fire: 0.6, mag: 1, reserve: 8, reload: 2.6, spread: [0.015, 0.002], heat: 0, kick: 0.05, back: 2, aimFov: 50, move: 0.8,
    hip: [0.07, -0.09, -0.36], aim: [0, 0, -0.3], muzzle: [0.1, -0.045, -0.75],
    build(b, left, mag) {
      b.limb([0.1, -0.045, 0.35], [0.1, -0.045, -0.5], 0.045, 0.045, GREEN, false, 20).limb([0.1, -0.045, 0.32], [0.1, -0.045, 0.42], 0.046, 0.065, D, false, 20).limb([0.1, -0.045, -0.48], [0.1, -0.045, -0.53], 0.052, 0.052, D, false, 20).limb([0.1, -0.045, -0.12], [0.1, -0.045, 0.06], 0.05, 0.05, WOOD, false, 20)
        .box(0.05, 0.01, 0.02, 0.035, -0.032, -0.1, D).box(0.004, 0.056, 0.012, -0.028, 0, -0.1, D).box(0.004, 0.056, 0.012, 0.028, 0, -0.1, D).box(0.06, 0.004, 0.012, 0, 0.028, -0.1, D).box(0.06, 0.004, 0.012, 0, -0.028, -0.1, D).box(0.034, 0.09, 0.042, 0.1, -0.13, 0, D, [-0.25, 0, 0]).box(0.032, 0.08, 0.036, 0.1, -0.125, -0.26, D);
      rightHand(b, 0.1, -0.135, 0.005); leftHand(left, 0.095, -0.145, -0.26); mag.limb([0.1, -0.045, -0.5], [0.1, -0.045, -0.6], 0.03, 0.05, 0x5d6b3a, false, 18).limb([0.1, -0.045, -0.6], [0.1, -0.045, -0.72], 0.05, 0.008, 0x5d6b3a, true, 18);
    },
  },
  {
    id: 'knife', slot: 'knife', name: 'Knife', melee: true, damage: 95, range: 2.4, fire: 0.48, mag: 0, reserve: 0, spread: [0, 0], kick: 0.006, aimFov: 72, move: 1.14,
    hip: [0.16, -0.12, -0.46], aim: [0.16, -0.12, -0.46], turn: [0.55, 0.5, 0.15], muzzle: [0, 0, -0.3],
    build(b) {
      b.limb([0, -0.02, 0.05], [0, 0, -0.05], 0.013, 0.014, D).box(0.05, 0.012, 0.012, 0, 0.002, -0.06, K).box(0.004, 0.03, 0.15, 0, 0.005, -0.14, STEEL).box(0.004, 0.0215, 0.0215, 0, 0.005, -0.215, STEEL, [Math.PI / 4, 0, 0]).box(0.0015, 0.008, 0.15, 0, -0.013, -0.14, 0xd5dade);
      rightHand(b, 0.002, -0.014, 0.01); if (hands) b.limb([0.076, -0.149, 0.3], [0.2, -0.4, 0.85], 0.05, 0.06, SLEEVE);
    },
  },
];

// Alla vapen utom raketgeväret laddar om 40 % snabbare.
for (const d of ARSENAL) if (d.reload && !d.rocket) d.reload = Math.round(d.reload * 60) / 100;

export const GRENADES = [
  {
    id: 'frag', name: 'Frag grenade', text: 'Bounces, then a big blast', max: 4, damage: 260, radius: 7.5, fuse: 2.3,
    build: () => new Part().ball(0.055, 0, 0, 0, 0x46532f, [1, 1.2, 1]).limb([0, 0.05, 0], [0, 0.1, 0], 0.02, 0.018, 0x6d7074, false, 8).box(0.015, 0.09, 0.02, 0.04, 0.06, 0, 0x8d9196, [0, 0, 0.25]).build(),
  },
  {
    id: 'impact', name: 'Impact grenade', text: 'Explodes when it hits', max: 4, damage: 190, radius: 5.5, fuse: 5, impact: true,
    build: () => new Part().ball(0.052, 0, 0, 0, 0x2a2d31).limb([0, -0.014, 0], [0, 0.014, 0], 0.055, 0.055, 0xc23a22, false, 16).limb([0, 0.045, 0], [0, 0.08, 0], 0.024, 0.02, 0x8d9196, false, 10).build(),
  },
  {
    id: 'smoke', name: 'Smoke grenade', text: 'Hides you from enemies', max: 4, radius: 4.6, fuse: 1.4, smoke: 13,
    build: () => new Part().limb([0, -0.07, 0], [0, 0.06, 0], 0.036, 0.036, 0x7d8a86, false, 16).limb([0, -0.01, 0], [0, 0.015, 0], 0.037, 0.037, 0xe6e4da, false, 16).limb([0, 0.06, 0], [0, 0.095, 0], 0.018, 0.018, 0x55595c, false, 8).box(0.012, 0.09, 0.018, 0.034, 0.05, 0, 0x8d9196, [0, 0, 0.2]).build(),
  },
];

export const LOADOUT = { primary: 'mk47', pistol: 'pistol', grenade: 'frag' };          // förvald utrustning
export const CHOICES = { primary: ARSENAL.filter((d) => d.slot === 'primary'), pistol: ARSENAL.filter((d) => d.slot === 'pistol'), grenade: GRENADES };

export function buildWeapon(def, withHands = true) {
  const body = new Part(), left = new Part(), mag = new Part();
  hands = withHands; def.build(body, left, mag); hands = true;
  return { body: body.build(), left: left.pos.length ? left.build() : null, mag: mag.pos.length ? mag.build() : null };
}
