/**
 * The plan of Ostrey, the King's city, as plain numbers. The visible city, the map, the collision, the building rules and
 * the tests all read this file, so they can never disagree about where a wall stands.
 *
 * The city shares one world with Harrowmere (x near 0) and the mountain (x near 1000). It lies at x near 2000, on ground
 * that is level at height 0. North is +z: Kael comes in at the south gate and works his way up to the palace.
 */
import type { Roof } from './Precipitation';
import { clamp } from './Noise';

export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, maxX: number, minZ: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });

/** Everything further east than this belongs to the city. */
export const CITY_EDGE = 1500;
/** The middle of the King's Way, which runs the whole length of the city. */
export const CX = 2000;
/** The streets of the city, from wall to wall. The palace is north of them. */
export const CITY = rect(CX - 46, CX + 46, -92, 66);

/** The canal crosses the whole city. It is too wide to leap, even with Umbra. Lock gates divide it into three pounds. */
export const CANAL = { south: -14, north: -2, bed: -5, gates: [CX - 8, CX + 14] as const };
/** Where the grain barge lies. Its deck is level with both quays only when the middle pound is two marks deep. */
export const BARGE = rect(CX + 5, CX + 8.6, CANAL.south - 0.3, CANAL.north + 0.3);
/** Height of the water in a pound that is this many marks deep. */
export const waterAt = (marks: number): number => -3.9 + marks * 1.6;
/** Height of the barge's deck when the middle pound is this many marks deep: 2 marks is level with the quay. */
export const deckAt = (marks: number): number => waterAt(marks) + 0.72;

/** The old cistern on the south quay, where the cat is. A low wall runs round it. */
export const CISTERN = { ...rect(CX + 26, CX + 32, -23, -18), bed: -4 };

/** The bell tower. The ringing hall is at ground level and the belfry is high above it. */
export const TOWER = { ...rect(CX - 38, CX - 20, 11, 29), wall: 1.6, high: 9, belfry: 24, door: 20 };
/** The almshouse, with one door on the square and one on the lane behind. */
export const ALMSHOUSE = { ...rect(CX + 20, CX + 40, 12, 30), wall: 0.6, high: 5.2, door: 21 };
/** The lane behind the almshouse. A grating closes it at the quay. */
export const LANE = rect(CX + 40, CX + 45, 6, 30);
/** The open square between the tower and the almshouse. */
export const SQUARE = rect(CX - 20, CX + 20, 6, 34);
/** The Court of Kings, with its four statues. */
export const COURT = rect(CX - 16, CX + 16, 34, 66);
export const STATUES: { id: number; x: number; z: number }[] = [{ id: 0, x: CX - 9, z: 43 }, { id: 1, x: CX + 9, z: 43 }, { id: 2, x: CX - 9, z: 56 }, { id: 3, x: CX + 9, z: 56 }];
/** The throne hall, behind the palace gate at z = 66. */
export const THRONE_HALL = { ...rect(CX - 13, CX + 13, 68, 108), high: 13 };
export const THRONE = { x: CX, z: 101, step: 0.4 };

/** Kael's old lodging, at the end of Lantern Street. Its door faces north, on to the street. */
export const LODGING = { x: CX - 37, z: -57, width: 9, depth: 8.4 };

/** A row of tall houses. The front runs from one point to the other, and the houses stand behind it. */
export interface Row { id: string; from: [x: number, z: number]; to: [x: number, z: number]; /** The way the fronts face, in degrees: 0 north, 90 east, 180 south, 270 west. */ faces: 0 | 90 | 180 | 270; deep: number }
export const ROWS: Row[] = [
  { id: 'way-west-south', from: [CX - 5, -90], to: [CX - 5, -52], faces: 90, deep: 8 },
  { id: 'way-east-south', from: [CX + 5, -90], to: [CX + 5, -41], faces: 270, deep: 8 },
  { id: 'way-west-north', from: [CX - 5, -44], to: [CX - 5, -24], faces: 90, deep: 8 },
  { id: 'way-east-north', from: [CX + 5, -32], to: [CX + 5, -24], faces: 270, deep: 8 },
  { id: 'lantern-south', from: [CX - 13, -52], to: [CX - 31, -52], faces: 0, deep: 8 },
  { id: 'lantern-north', from: [CX - 46, -44], to: [CX - 13, -44], faces: 180, deep: 8 },
  { id: 'rope-south', from: [CX + 46, -41], to: [CX + 13, -41], faces: 0, deep: 8 },
  { id: 'rope-north', from: [CX + 13, -32], to: [CX + 46, -32], faces: 180, deep: 7 },
  { id: 'quay-south-west', from: [CX - 13, -24], to: [CX - 46, -24], faces: 0, deep: 8 },
  { id: 'quay-north-west', from: [CX - 46, 6], to: [CX - 20, 6], faces: 180, deep: 5 },
  { id: 'quay-north-east', from: [CX + 20, 6], to: [CX + 40, 6], faces: 180, deep: 6 },
  { id: 'square-north-west', from: [CX - 4, 34], to: [CX - 20, 34], faces: 180, deep: 6 },
  { id: 'square-north-east', from: [CX + 20, 34], to: [CX + 4, 34], faces: 180, deep: 6 },
];
/** The ground a row stands on. */
export function rowBase(r: Row): Rect {
  const x0 = Math.min(r.from[0], r.to[0]), x1 = Math.max(r.from[0], r.to[0]), z0 = Math.min(r.from[1], r.to[1]), z1 = Math.max(r.from[1], r.to[1]);
  return r.faces === 0 ? rect(x0, x1, z0 - r.deep, z0) : r.faces === 180 ? rect(x0, x1, z0, z0 + r.deep) : r.faces === 90 ? rect(x0 - r.deep, x0, z0, z1) : rect(x0, x0 + r.deep, z0, z1);
}

const within = (r: Rect, x: number, z: number, margin = 0): boolean => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
export { within };

/** The natural ground: level, with the canal and the cistern cut into it. */
export function cityHeight(x: number, z: number): number {
  if (z > CANAL.south && z < CANAL.north) return CANAL.bed * clamp(Math.min(z - CANAL.south, CANAL.north - z) / 0.2);
  if (within(CISTERN, x, z)) return CISTERN.bed * clamp(Math.min(x - CISTERN.minX, CISTERN.maxX - x, z - CISTERN.minZ, CISTERN.maxZ - z) / 0.2);
  return 0;
}

/** Keeps Kael inside the walls: returns where he should be instead, or null if he is fine where he is. */
export function keepInCity(x: number, z: number): { x: number; z: number } | null {
  const inPalace = z > CITY.maxZ - 0.5, area = inPalace ? THRONE_HALL : CITY;
  const nx = clamp(x, area.minX + 0.6, area.maxX - 0.6), nz = clamp(z, CITY.minZ + 0.8, THRONE_HALL.maxZ - 0.8);
  return nx === x && nz === z ? null : { x: nx, z: nz };
}

/** What keeps the rain off. */
export const CITY_ROOFS: Roof[] = [...ROWS.map((r) => ({ ...rowBase(r), top: 9 })), { ...TOWER, top: 31 }, { ...ALMSHOUSE, top: 7 }, { ...THRONE_HALL, top: 15 }]
  .map(({ minX, maxX, minZ, maxZ, top }): Roof => ({ x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w: (maxX - minX) / 2, d: (maxZ - minZ) / 2, turn: 0, top }));
/** Kael's own roof, once he has mended it. */
export const LODGING_ROOF: Roof = { x: LODGING.x, z: LODGING.z, w: LODGING.width / 2, d: LODGING.depth / 2, turn: 0, top: 4.4 };
