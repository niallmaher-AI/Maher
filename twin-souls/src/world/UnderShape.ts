/**
 * The plan of the older city beneath Ostrey, as plain numbers. The visible streets, the map, the collision and the tests all
 * read this file, so they can never disagree about where a wall stands.
 *
 * It is a list of open places. Where two of them touch, there is a way through; everywhere else World draws a wall. It shares
 * one world with the other chapters and lies at x near 3000, far enough down for the light of the deep places. North is +z:
 * Kael comes down the stair at the south end, and the door is at the north end.
 */
import type { Rect } from './CityShape';
import { clamp } from './Noise';

/** Everything further east than this belongs to the older city, and this is the middle of its one great street. */
export const UNDER_EDGE = 2500, UX = 3000;
/** The height of the street, and of the halls below the second stair. */
export const STREET_Y = -14, HALLS_Y = -20;
/** The second stair runs between these. */
export const LOWER_STAIR = { from: 99.5, to: 112.5 };

export type Style = 'street' | 'house' | 'chapel' | 'hall' | 'way' | 'door';
export interface Place extends Rect { id: string; high: number; style: Style }
const place = (id: string, style: Style, x0: number, x1: number, minZ: number, maxZ: number, high: number): Place => ({ id, style, minX: UX + x0, maxX: UX + x1, minZ, maxZ, high });

export const OPEN: Place[] = [
  place('street', 'street', -6, 6, 0, 66, 15), place('square', 'street', -22, 22, 66, 98, 17),
  place('alley', 'street', 6, 20, 52, 56, 15), place('court', 'street', 20, 34, 46, 65, 15),
  place('lamp_door', 'way', -7, -6, 22.1, 23.9, 2.6), place('lamp_house', 'house', -17, -7, 18, 28, 3.6),
  place('roll_door', 'way', 6, 7, 37.1, 38.9, 2.6), place('roll_house', 'house', 7, 18, 32, 44, 4.4),
  place('nan_back', 'way', 26, 27.8, 65, 70, 2.6), place('nan_door', 'way', 22, 23, 80, 82, 2.9), place('nan_house', 'chapel', 23, 40, 70, 92, 6.5),
  place('children_door', 'way', -23, -22, 81, 83, 2.7), place('children_house', 'house', -41, -23, 73, 91, 4.4),
  place('gate', 'way', -2.2, 2.2, 98, 99, 4), place('lower_stair', 'hall', -4, 4, 99, 113, 5),
  place('servants', 'hall', -12, 12, 113, 127, 6), place('guard_door', 'way', -1.8, 1.8, 127, 130, 3.4),
  place('guard_hall', 'hall', -17, 17, 130, 158, 11), place('last_way', 'hall', -3, 3, 158, 165, 4.6),
  place('door_hall', 'door', -20, 20, 165, 195, 18),
];
export const openPlace = (id: string): Place => OPEN.find((p) => p.id === id)!;
/** Where the door itself stands. */
export const THE_DOOR = { x: UX, z: 194.4, width: 7, high: 12 };
/** The five lamps round the dry basin, in order. Turning the tap of one also turns its two neighbours. */
export const LAMPS: { x: number; z: number }[] = [0, 1, 2, 3, 4].map((i) => ({ x: UX + Math.sin(i * Math.PI * 0.4) * 8.5, z: 82 + Math.cos(i * Math.PI * 0.4) * 8.5 }));
export const BASIN = { x: UX, z: 82, radius: 3 };
/** The two beds in the children's house, and the shelf on which the four things were found. */
export const BEDS = { sun: { x: UX - 36.8, z: 86.6 }, moon: { x: UX - 36.8, z: 77.4 } };
export const TOYS_AT: { x: number; z: number }[] = [0, 1, 2, 3].map((i) => ({ x: UX - 31, z: 78.4 + i * 2.4 }));

export function underHeight(z: number): number { const k = clamp((z - LOWER_STAIR.from) / (LOWER_STAIR.to - LOWER_STAIR.from)); return STREET_Y + (HALLS_Y - STREET_Y) * k; }

/** Is this point on open floor, at least `margin` from a wall? Places that touch count as one. */
export function onFloor(x: number, z: number, margin = 0, plan: Place[] = OPEN): boolean {
  const free = (px: number, pz: number) => plan.some((p) => px >= p.minX - 1e-6 && px <= p.maxX + 1e-6 && pz >= p.minZ - 1e-6 && pz <= p.maxZ + 1e-6);
  if (!margin) return free(x, z);
  for (let i = 0; i < 8; i++) if (!free(x + Math.cos(i * Math.PI / 4) * margin, z + Math.sin(i * Math.PI / 4) * margin)) return false; return free(x, z);
}
/** A last safeguard behind the walls: the nearest open floor, or null if this is open floor already. */
export function keepUnder(x: number, z: number, plan: Place[] = OPEN): { x: number; z: number } | null {
  if (onFloor(x, z, 0, plan)) return null; let best = { x, z }, near = Infinity;
  for (const p of plan) { const nx = clamp(x, p.minX, p.maxX), nz = clamp(z, p.minZ, p.maxZ), d = Math.hypot(nx - x, nz - z); if (d < near) { near = d; best = { x: nx, z: nz }; } }
  return best;
}

export interface Wall { x0: number; z0: number; x1: number; z1: number; /** The way it faces, from the open side: 0 north, 1 east, 2 south, 3 west. */ side: 0 | 1 | 2 | 3; of: Place }
/** Every stretch of edge that touches no other open place. This is where the walls stand. */
export function walls(plan: Place[] = OPEN): Wall[] {
  const out: Wall[] = [];
  for (const p of plan) for (const side of [0, 1, 2, 3] as const) {
    const along = side % 2 === 0, at = side === 0 ? p.maxZ : side === 1 ? p.maxX : side === 2 ? p.minZ : p.minX, [from, to] = along ? [p.minX, p.maxX] : [p.minZ, p.maxZ];
    const gaps = plan.filter((q) => q !== p && (along ? q.minZ <= at && q.maxZ >= at && (side === 0 ? q.minZ === at : q.maxZ === at) : q.minX <= at && q.maxX >= at && (side === 1 ? q.minX === at : q.maxX === at)))
      .map((q) => (along ? [q.minX, q.maxX] : [q.minZ, q.maxZ])).filter(([a, b]) => b > from && a < to).sort((a, b) => a[0] - b[0]);
    let start = from; const add = (a: number, b: number) => { if (b - a > 0.01) out.push(along ? { x0: a, x1: b, z0: at, z1: at, side, of: p } : { x0: at, x1: at, z0: a, z1: b, side, of: p }); };
    for (const [a, b] of gaps) { add(start, a); start = Math.max(start, b); } add(start, to);
  }
  return out;
}
