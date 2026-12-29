/**
 * The shape of Greywater, as plain arithmetic: the island with its four small buildings, and the archive that lies inside the
 * rock beneath it. The ground, the walls, the collision, the map and the tests all ask these numbers.
 *
 * It is in the same world as the other places, five kilometres to the east. North is +z. The island is at height 0. The archive
 * is further north in the same space and far enough down for the light of the deep places, and a stair with a moment of
 * darkness joins the two, so nothing has to line up.
 */
import type { Rect } from './CityShape';
import { clamp, noise } from './Noise';
import { keepUnder, onFloor, type Place, type Style } from './UnderShape';

/** Everything further east than this belongs to Greywater, and this is its middle. */
export const ARCHIVE_EDGE = 4500, AX = 5000;
/** Everything further north than this is inside the rock. */
export const ROCK_Z = 90;
export const ARCHIVE_Y = -14;

// --- The island ------------------------------------------------------------------

export const ISLAND = { minX: AX - 40, maxX: AX + 40, minZ: -32, maxZ: 40 };
/** The landing stage runs out into the sea, south of the shingle. */
export const JETTY = { minX: AX - 1.6, maxX: AX + 1.6, minZ: -50, maxZ: -31 };
export const SEA_Y = -1.1;
export const BOATHOUSE = { x: AX - 23, z: -20 }, KEEPER = { x: AX + 21, z: 9 }, WAXHOUSE = { x: AX - 21, z: 12 }, GATEHOUSE = { x: AX, z: 35 };
export const LIGHT = { x: AX + 32, z: -22 }, WRECK = { x: AX - 35, z: -3 }, BOAT = { x: AX + 3.4, z: -46 };

const ease = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
/** Level where people walk. Shingle falls away into the sea on three sides, and cliffs rise on the fourth. */
export function islandHeight(x: number, z: number): number {
  const east = Math.max(0, ISLAND.minX - 1.5 - x, x - ISLAND.maxX - 1.5), south = Math.max(0, ISLAND.minZ - 1 - z), north = Math.max(0, z - ISLAND.maxZ - 1);
  const rough = noise(x * 0.11, z * 0.11, 61), cliff = ease(north / 13) * (11 + rough * 7) * (1 - ease((Math.abs(x - AX) - 30) / 40)), shore = Math.hypot(east, south) + (rough - 0.5) * 3 * clamp(Math.hypot(east, south) / 3);
  return cliff - ease(shore / 11) * 3.4 * (1 - clamp(cliff / 4));
}
const inside = (r: Rect, x: number, z: number) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
export function archiveHeight(x: number, z: number): number { return z > ROCK_Z ? ARCHIVE_Y : islandHeight(x, z); }
/** A last safeguard behind walls and water: the nearest place where Kael may stand, or null if this is one. */
export function keepOnGreywater(x: number, z: number): { x: number; z: number } | null {
  if (z > ROCK_Z) return keepUnder(x, z, ROOMS);
  if (inside(ISLAND, x, z) || inside(JETTY, x, z)) return null;
  const to = (r: Rect) => ({ x: clamp(x, r.minX, r.maxX), z: clamp(z, r.minZ, r.maxZ) }), a = to(ISLAND), b = to(JETTY); return Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b;
}

// --- The archive -------------------------------------------------------------------

const room = (id: string, style: Style, x0: number, x1: number, minZ: number, maxZ: number, high: number): Place => ({ id, style, minX: AX + x0, maxX: AX + x1, minZ, maxZ, high });
/** Where two of these touch there is a way through. Everywhere else there is a wall. */
export const ROOMS: Place[] = [
  room('desk', 'house', -8, 8, 100, 116, 5.4), room('lodge_way', 'way', -9, -8, 107, 109, 2.7), room('lodge', 'house', -19, -9, 102, 113, 3.6),
  room('reading_way', 'way', -2, 2, 116, 118, 3.4), room('reading', 'hall', -17, 17, 118, 150, 11),
  room('names_way', 'way', -18, -17, 126, 128, 2.9), room('names', 'chapel', -42, -18, 118, 136, 5.6), room('orders_way', 'way', 17, 18, 126, 128, 2.9), room('orders', 'chapel', 18, 42, 118, 136, 5.6),
  room('copy_way', 'way', -18, -17, 143, 145, 2.9), room('copyists', 'house', -38, -18, 138, 154, 4.2), room('cut_way', 'way', 17, 18, 143, 145, 2.9), room('corrections', 'house', 18, 34, 138, 151, 4.2),
  room('red_way', 'way', -2.2, 2.2, 150, 152, 4), room('red', 'door', -17, 17, 152, 182, 12), room('closed_way', 'way', -1.3, 1.3, 182, 183, 2.9), room('closed', 'house', -8, 8, 183, 195, 4.4),
];
export const roomOf = (id: string): Place => ROOMS.find((p) => p.id === id)!;
export const onArchiveFloor = (x: number, z: number, margin = 0): boolean => onFloor(x, z, margin, ROOMS);
/** Where the stair comes in, and where the Archivist's desk stands. */
export const FOOT = { x: AX, z: 101.8 }, DESK = { x: AX, z: 111 };
/** The five clips on the rail in the room of orders, from left to right as Kael faces them. */
export const CLIPS: { x: number; z: number }[] = [0, 1, 2, 3, 4].map((i) => ({ x: AX + 23.6 + i * 3.2, z: 134.9 }));
/** The three wheels beside the red door. */
export const WHEELS: { x: number; z: number }[] = [-7.4, -5.6, -3.8].map((x) => ({ x: AX + x, z: 149.6 }));
/** The middle of the Red Room, where nothing stands. */
export const RED_FLOOR = { x: AX, z: 166 };
