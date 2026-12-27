/**
 * The shape of the camp on the south road, as plain arithmetic. The ground, the collision, the map, the rules of the defence and
 * the tests all ask these numbers, so what the player sees and what counts can never disagree.
 *
 * The camp is in the same world as the other places, four kilometres to the east. North is +z: Ostrey is that way, and the dead
 * come up the road from the south. Between them runs an old sheep wall with three gaps in it.
 */
import { clamp, noise } from './Noise';

/** Everything further east than this belongs to the camp. */
export const CAMP_EDGE = 3500;
/** The middle of the camp. It is an even number, so that the building squares fall on both sides of the road. */
export const KX = 4000;
/** How far Kael can go. */
export const CAMP = { minX: KX - 46, maxX: KX + 46, minZ: -44, maxZ: 62 };
/** The old wall runs from west to east along this line. */
export const WALL_Z = -16;

export type GapId = 'west' | 'road' | 'east';
/** Each gap is four building squares wide. `x` is its middle. */
export interface Gap { id: GapId; name: string; x: number }
export const GAP_WIDTH = 8;
export const GAPS: Gap[] = [{ id: 'west', name: 'the mill gap', x: KX - 26 }, { id: 'road', name: 'the road', x: KX }, { id: 'east', name: 'the orchard gap', x: KX + 26 }];
export const gapOf = (id: GapId): Gap => GAPS.find((g) => g.id === id)!;
/** What Kael builds counts for a gap if it stands on the line of the old wall, or one square before or behind it. */
export const LINES = [WALL_Z - 2, WALL_Z, WALL_Z + 2];
/** Kael makes his stand this far behind the wall, and nothing may be built there. */
export const STAND_Z = -7;

export const FIRE = { x: KX, z: 12 }, IRON = { x: KX + 3.4, z: 10.4 }, BOARD = { x: KX - 3.6, z: 17.6 }, CART = { x: KX - 2.6, z: 34 };
export const HEALER = { x: KX - 32, z: 22 }, BARN = { x: KX - 36, z: 2 }, INN = { x: KX + 32, z: 20 }, TOLL = { x: KX + 14, z: 44 }, WELL = { x: KX + 9.5, z: 31 };
/** The five pitches, from west to east. */
export const PITCHES = [-20, -13, -6, 6, 13].map((x) => ({ x: KX + x, z: 25 }));
/** The Shepherd's Stone: a flat-topped rock in the west field. Its sides are upright and lie on even numbers, which ladders need. */
export const STONE = { minX: KX - 42, maxX: KX - 36, minZ: -40, maxZ: -34, top: 5 };

const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
/** Level where people walk, and rising into low hills all round. The road goes on through them, north and south. */
export function campHeight(x: number, z: number): number {
  const out = Math.hypot(Math.max(0, CAMP.minX - 2 - x, x - CAMP.maxX - 2), Math.max(0, CAMP.minZ - 3 - z, z - CAMP.maxZ - 3)); if (out === 0) return 0;
  const road = ease((Math.abs(x - KX) - 5) / 22), broad = noise(x * 0.03, z * 0.03, 91), grain = noise(x * 0.12, z * 0.12, 92);
  return ease(out / 26) * (3.5 + broad * 9 + grain * 1.2) * (0.12 + road * 0.88) + Math.max(0, out - 26) * 0.12 * road;
}
export function keepInCamp(x: number, z: number): { x: number; z: number } | null {
  const nx = clamp(x, CAMP.minX, CAMP.maxX), nz = clamp(z, CAMP.minZ, CAMP.maxZ); return nx === x && nz === z ? null : { x: nx, z: nz };
}
/** The stretches of old wall that still stand, as [from, to]. */
export const WALL_PARTS: [number, number][] = [[CAMP.minX - 2, KX - 30], [KX - 22, KX - 4], [KX + 4, KX + 22], [KX + 30, CAMP.maxX + 2]];
