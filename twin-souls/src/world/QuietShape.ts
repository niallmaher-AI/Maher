/**
 * The shape of the quiet country, as plain arithmetic. The ground, the collision, the map, the puzzles and the tests all ask
 * these numbers, so what the player sees and what counts can never disagree.
 *
 * It is in the same world as the other places, seven kilometres to the east. North is +z. Kael comes in over the doorstep, at the
 * south end. Then there is a village that he has seen before, a river, a field where the dead stand in line, and the gate.
 */
import type { Rect } from './CityShape';
import { clamp, noise } from './Noise';

/** Everything further east than this belongs to the quiet country, and this is its middle. */
export const QUIET_EDGE = 6500, QX = 7000;

export const STEP: Rect = { minX: QX - 8, maxX: QX + 8, minZ: -62, maxZ: -45 };
export const VILLAGE: Rect = { minX: QX - 32, maxX: QX + 32, minZ: -46, maxZ: -6 };
export const FIELD: Rect = { minX: QX - 32, maxX: QX + 32, minZ: 8, maxZ: 50 };
export const GATEWAY: Rect = { minX: QX - 17, maxX: QX + 17, minZ: 49, maxZ: 80 };
const GROUND = [STEP, VILLAGE, FIELD, GATEWAY];
/** The river has no way over it but the boat. It is the same river as at Low Ferry, and it makes no sound. */
export const RIVER = { south: VILLAGE.maxZ, north: FIELD.minZ };

/** Two gaps in a low wall, side by side. From this side they are full of daylight. */
export const DOORSTEP = { x: QX, z: -61 };
export const EDDA = { x: QX - 20, z: -35 }, VOSS = { x: QX + 20, z: -35 }, ANNIS = { x: QX - 20, z: -17 }, FERRY = { x: QX + 19, z: -16 };
export const MUSTER = { x: QX - 22, z: 17 }, LODGE = { x: QX + 10.5, z: 57 };
export const SOUTH_LANDING = { x: QX, z: -7.4 }, NORTH_LANDING = { x: QX, z: 9.4 };
/** Five places in the front rank, from the left as Kael sees them, and the one at the end that nobody is standing in. */
export const LINE = [-6, -3, 0, 3, 6].map((x) => ({ x: QX + x, z: 31 })), SPACE = { x: QX + 9, z: 31 };
/** The level floor before the gate, and the gate itself. */
export const FLOOR = { x: QX, z: 68 }, GATE = { x: QX, z: 80 };

const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const outside = (r: Rect, x: number, z: number) => Math.hypot(Math.max(0, r.minX - x, x - r.maxX), Math.max(0, r.minZ - z, z - r.maxZ));
const inside = (r: Rect, x: number, z: number) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
/** Level where people walk, and low smooth hills all round. The river is a shallow trough the whole way across. */
export function quietHeight(x: number, z: number): number {
  const wet = Math.min(z - RIVER.south, RIVER.north - z); if (wet > 0) return -ease(wet / 1.5) * 0.9;
  const out = Math.min(...GROUND.map((r) => outside(r, x, z))); if (out <= 0.6) return 0;
  return ease((out - 0.6) / 40) * (3 + noise(x * 0.02, z * 0.02, 141) * 7) * ease(-wet / 6);
}
/** The nearest place where Kael may stand, or null if this is one. */
export function keepInQuiet(x: number, z: number): { x: number; z: number } | null {
  if (GROUND.some((r) => inside(r, x, z))) return null;
  return GROUND.map((r) => ({ x: clamp(x, r.minX, r.maxX), z: clamp(z, r.minZ, r.maxZ) })).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
}
