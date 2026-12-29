/**
 * The shape of the high moor and the old quarry, as plain arithmetic. The ground, the collision, the map, the puzzles and the
 * tests all ask these numbers, so what the player sees and what counts can never disagree.
 *
 * It is in the same world as the other places, six kilometres to the east. North is +z. The drove road comes in at the south
 * end. Half way up, a bog that the shepherds call the Moss lies right across it. North of that is the high moor, and then a
 * gate in a cleft, and beyond the gate the quarry, which is a hole with straight sides.
 */
import type { Rect } from './CityShape';
import { clamp, noise, step01 } from './Noise';

/** Everything further east than this belongs to the moor, and this is its middle. */
export const MOOR_EDGE = 5500, MX = 6000;

/** The open moor, the cleft with the gate in it, and the floor of the quarry. Kael can go anywhere in these, except into the bog. */
export const MOOR: Rect = { minX: MX - 40, maxX: MX + 40, minZ: -52, maxZ: 46 };
export const CLEFT: Rect = { minX: MX - 3, maxX: MX + 3, minZ: 45, maxZ: 56 };
export const QUARRY: Rect = { minX: MX - 25, maxX: MX + 25, minZ: 55, maxZ: 100 };
export const GATE_Z = 48.5;

/** The Moss, and the tussocks across it: five to a row, and six rows from south to north. */
export const MOSS: Rect = { minX: MX - 44, maxX: MX + 44, minZ: -8, maxZ: 6.4 };
export const TUSSOCK = 2.4, ACROSS = 5, DOWN = 6;
export const TUSSOCKS: Rect = { minX: MX - ACROSS * TUSSOCK / 2, maxX: MX + ACROSS * TUSSOCK / 2, minZ: MOSS.minZ, maxZ: MOSS.minZ + DOWN * TUSSOCK };
export const tussockAt = (col: number, row: number): { x: number; z: number } => ({ x: TUSSOCKS.minX + (col + 0.5) * TUSSOCK, z: TUSSOCKS.minZ + (row + 0.5) * TUSSOCK });

/** The line of flowers or of frost that one of the twins has left beside the road: -1 is Solara's side, 1 is Umbra's. Nothing grows over it, because it shows the way. */
export const trailX = (side: -1 | 1, z: number): number => MX + side * (4.6 + Math.sin(z * 0.11) * 1.3 - step01(18, 30, z) * 1.4 + step01(30, 42, z) * 0.6);
export const onTrail = (x: number, z: number): boolean => z < 44 && Math.min(Math.abs(x - trailX(-1, z)), Math.abs(x - trailX(1, z))) < 0.85;

export const BOTHY = { x: MX - 20, z: -30 }, FOLD = { x: MX - 21, z: -17 }, PEAT = { x: MX + 22, z: -21 }, CAIRN = { x: MX + 3.6, z: -46.5 };
/** Two standing stones, close together. Every map calls them the Sisters, and nobody knows why. */
export const SISTERS = { x: MX - 17, z: 25 }, WAYHOUSE = { x: MX + 21, z: 27 };
export const SMITHY = { x: MX - 15, z: 65 }, LODGE = { x: MX + 16, z: 66 }, HOOTER = { x: MX + 9.4, z: 62 };
/** The hole that the first stone came out of, in the north face, and the level floor before it. */
export const FIRST_CUT = { x: MX, z: 100.4 }, RING = { x: MX, z: 85 };

/** The balance beside the gate: the beam, and where the three loose weights lie. */
export const BALANCE = { x: MX - 7.6, z: 43 };
export const WEIGHT_SPOTS = [1.5, 3, 4.5].map((x) => ({ x: MX + 2.8 + x, z: 42.6 }));

const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const outside = (r: Rect, x: number, z: number) => Math.hypot(Math.max(0, r.minX - x, x - r.maxX), Math.max(0, r.minZ - z, z - r.maxZ));
const inside = (r: Rect, x: number, z: number) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
/** Level where people walk, and a little lower in the bog. Long slow hills all round, and a cliff with a hole in it to the north. */
export function moorHeight(x: number, z: number): number {
  const moss = Math.min(z - MOSS.minZ, MOSS.maxZ - z), firm = Math.max(0, Math.abs(x - MX) - TUSSOCKS.maxX + MX);
  if (moss > 0) { const sunk = ease(moss / 1.6) * ease(firm / 1.2) * 0.75; if (outside(MOOR, x, z) < 3) return -sunk; }
  const out = Math.min(outside(MOOR, x, z), outside(CLEFT, x, z), outside(QUARRY, x, z)); if (out <= 0.6) return 0;
  const broad = noise(x * 0.022, z * 0.022, 131), grain = noise(x * 0.13, z * 0.13, 132), far = out - 0.6;
  // North of the open moor the rock stands straight up. Everywhere else the ground goes up like somebody getting out of a chair.
  const rock = ease((z - MOOR.maxZ + 2) / 5) * ease((112 - Math.abs(x - MX)) / 40), hill = ease(far / 34) * (4 + broad * 11) + grain * 0.8 * ease(far / 6), road = z < MOOR.minZ ? ease((Math.abs(x - MX) - 4) / 20) : 1;
  return hill * (0.15 + road * 0.85) * (1 - rock) + rock * ease((far - 2) / 1.5) * (13 + broad * 5 + grain * 1.4);
}
/** A last safeguard behind the rocks and the wet: the nearest place where Kael may stand, or null if this is one. */
export function keepOnMoor(x: number, z: number): { x: number; z: number } | null {
  const wet = (px: number, pz: number) => pz > MOSS.minZ && pz < MOSS.maxZ && (px < TUSSOCKS.minX || px > TUSSOCKS.maxX);
  if ((inside(MOOR, x, z) || inside(CLEFT, x, z) || inside(QUARRY, x, z)) && !wet(x, z)) return null;
  if (wet(x, z)) return x > MOSS.minX && Math.min(z - MOSS.minZ, MOSS.maxZ - z) < Math.min(Math.abs(x - TUSSOCKS.minX), Math.abs(x - TUSSOCKS.maxX)) ? { x: clamp(x, MOOR.minX, MOOR.maxX), z: z - MOSS.minZ < MOSS.maxZ - z ? MOSS.minZ : MOSS.maxZ } : { x: clamp(x, TUSSOCKS.minX, TUSSOCKS.maxX), z };
  return [MOOR, CLEFT, QUARRY].map((r) => ({ x: clamp(x, r.minX, r.maxX), z: clamp(z, r.minZ, r.maxZ) })).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
}
