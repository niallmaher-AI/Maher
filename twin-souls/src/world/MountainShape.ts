/**
 * The shape of Cairn Pass, as plain arithmetic. The ground mesh, the collision, the map and the tests all ask these functions,
 * so what the player sees and what they can stand on can never disagree.
 *
 * The mountain is in the same world as Harrowmere, one kilometre to the east, so nothing of the two places can overlap.
 */
import { clamp, noise, step01 } from './Noise';

/** Everything further east than this belongs to the mountain. */
export const MOUNTAIN_EDGE = 500;
/** The gorge crosses the whole pass. Its banks are flat and level, which bridges need. It is four building squares wide. */
export const RAVINE = { south: 2, north: 10, bank: 50, bed: 36 };
/** The scout's ledge: a block of rock with an upright east face on x = 988. Its top is two ladders above the ground. */
export const LEDGE = { minX: 982, maxX: 988, minZ: 28, maxZ: 36, foot: 50, top: 55 };
export const GATE = { x: 1001, z: 64, y: 54 };
/** How far south and north Kael can go. */
export const PASS = { south: -92, north: 138 };

const ease = (from: number, to: number, v: number) => { const t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t); };

/** The middle of the King's road. It winds up from the south and then runs straight to the gate. */
export function roadX(z: number): number { return 1001 + 13 * Math.sin((z + 20) * 0.075) * ease(-20, -42, z); }
/** Half the width of the open ground at this point of the pass. */
export function halfWidth(z: number): number { return z < 44 ? 7.5 + 11.5 * ease(-30, -10, z) : 19 - 8 * ease(44, 60, z) + 20 * ease(78, 81, z); }
/** The height of the road, as if the bridge still stood. */
export function roadHeight(z: number): number {
  if (z < PASS.south) return 40 - Math.min(16, (PASS.south - z) * 0.3);
  return 40 + 10 * ease(-92, -10, z) + 4 * ease(42, 60, z);
}
export const inRavine = (z: number): boolean => z > RAVINE.south && z < RAVINE.north;

export function mountainHeight(x: number, z: number): number {
  const out = Math.abs(x - roadX(z)) - halfWidth(z), grain = noise(x * 0.11, z * 0.11, 61), broad = noise(x * 0.035, z * 0.035, 62);
  let y = roadHeight(z);
  // Cliffs on both sides: steep at first, then rising more slowly to the ridges.
  if (out > 0) y += Math.min(out * 2.6, 7 + out * 0.75) * (0.6 + broad * 0.8) + Math.min(out, 4) * (grain - 0.5) * 1.5;
  // Ridges and hollows in the cliffs, growing with the distance from the road so that the walking ground stays smooth.
  if (out > 0) y += (0.5 - Math.abs(noise(x * 0.17, z * 0.17, 67) * 2 - 1)) * Math.min(out * 0.8, 4.5);
  if (z > PASS.north + 6) y += Math.min(40, (z - PASS.north - 6) * 1.3);
  if (inRavine(z)) {
    const into = Math.min(z - RAVINE.south, RAVINE.north - z), k = clamp(into / 0.35);
    y += (RAVINE.bed + grain * 1.6 - y) * k;
  }
  return y;
}

/** Keeps Kael in the pass: returns where he should be instead, or null if he is fine where he is. */
export function keepInPass(x: number, z: number): { x: number; z: number } | null {
  const nz = clamp(z, PASS.south, PASS.north), w = halfWidth(nz) - 0.4, off = x - roadX(nz);
  const nx = Math.abs(off) > w ? roadX(nz) + Math.sign(off) * w : x;
  return nx === x && nz === z ? null : { x: nx, z: nz };
}

/** How much snow lies here, from 0 to 1. Snow does not hold on steep rock, and the road has been trodden. */
export function snowAt(x: number, z: number): number {
  const d = 0.8, slope = Math.hypot(mountainHeight(x + d, z) - mountainHeight(x - d, z), mountainHeight(x, z + d) - mountainHeight(x, z - d)) / (2 * d);
  const road = step01(3.4, 1.6, Math.abs(x - roadX(z)) + (noise(x * 0.5, z * 0.5, 63) - 0.5) * 2.2);
  return step01(1.5, 0.7, slope + (noise(x * 0.6, z * 0.6, 64) - 0.5) * 0.7) * (1 - road * 0.72);
}
