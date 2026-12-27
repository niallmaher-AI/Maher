/**
 * The plan of what lies below the door, as plain numbers. The walls, the map, the collision and the tests all read this file.
 *
 * Like the older city it is a list of open places: where two of them touch there is a way through, and everywhere else there is a
 * wall (see UnderShape.ts, which has the arithmetic). It lies at x near 8000. North is +z. Kael comes down the stair at the south end,
 * and the other side of the door is at the north end.
 */
import { keepUnder, onFloor, type Place, type Style } from './UnderShape';
import { clamp } from './Noise';

/** Everything further east than this is below the door, and this is the middle of it. */
export const LAST_EDGE = 7500, NX = 8000;
/** The height of the first rooms, and of those below the steps. */
export const UPPER_Y = -14, LOWER_Y = -19;
export const STEPS = { from: 65.5, to: 77 };

const place = (id: string, style: Style, x0: number, x1: number, minZ: number, maxZ: number, high: number): Place => ({ id, style, minX: NX + x0, maxX: NX + x1, minZ, maxZ, high });
export const ROOMS: Place[] = [
  place('stair', 'hall', -11, 11, 0, 22, 9), place('way_in', 'way', -2.2, 2.2, 22, 23, 4), place('long', 'street', -16, 16, 23, 62, 12),
  place('names_door', 'way', -17, -16, 40, 42, 2.9), place('names', 'chapel', -39, -17, 30, 52, 7),
  place('room_door', 'way', 16, 17, 36, 38, 2.7), place('room', 'house', 17, 33, 29, 45, 4.4),
  place('ford_door', 'way', 16, 17, 53, 55, 2.9), place('ford', 'chapel', 17, 37, 48, 62, 9),
  place('gate', 'way', -2.2, 2.2, 62, 63, 4), place('steps', 'hall', -4, 4, 63, 78, 6), place('post', 'hall', -15, 15, 78, 104, 10),
  place('arms_door', 'way', -16, -15, 90, 92, 2.9), place('arms', 'hall', -31, -16, 83, 99, 5.5),
  place('cottage_door', 'way', 15, 16, 90, 92, 2.4), place('cottage', 'house', 16, 27, 85, 97, 3.4),
  place('lamps_door', 'way', -2.2, 2.2, 104, 105, 4), place('lamps', 'hall', -5, 5, 105, 141, 8), place('hall_door', 'way', -3, 3, 141, 142, 6),
  place('calling', 'door', -26, 26, 142, 192, 22),
];
export const room = (id: string): Place => ROOMS.find((p) => p.id === id)!;
export const lastHeight = (z: number): number => UPPER_Y + (LOWER_Y - UPPER_Y) * clamp((z - STEPS.from) / (STEPS.to - STEPS.from));
export const keepBelow = (x: number, z: number) => keepUnder(x, z, ROOMS);
export const onLastFloor = (x: number, z: number, margin = 0) => onFloor(x, z, margin, ROOMS);

/** The sixteen lamps, one for each hope in data/legacy.ts and in the same order: left and right by turns, from the south. */
export const LAMPS_AT: { x: number; z: number }[] = Array.from({ length: 16 }, (_, i) => ({ x: NX + (i % 2 ? 3.7 : -3.7), z: 109 + Math.floor(i / 2) * 4.1 }));
/** Four people who have no names, and the wall where the names are. */
export const NAMELESS: { x: number; z: number; yaw: number }[] = [{ x: NX - 21, z: 33.4, yaw: 0.4 }, { x: NX - 32.5, z: 33.6, yaw: 0.3 }, { x: NX - 21.5, z: 48.8, yaw: 2.8 }, { x: NX - 32.5, z: 48.6, yaw: 2.6 }];
export const NAME_WALL = { x: NX - 38.4, z: 41 };
/** In the room with two beds: what Sunny and Moth did on their last evening, each in its place. */
export const BEDTIME_AT = { candle: { x: NX + 25, z: 42.6 }, book: { x: NX + 19.6, z: 43 }, basin: { x: NX + 31.4, z: 37 }, milk: { x: NX + 25.4, z: 36.6 }, boots: { x: NX + 19, z: 33.4 } };
/** Level ground for the two great fights, well away from every door, and the other side of the door that the twins shut. */
export const POST_FLOOR = { x: NX, z: 91 }, LAST_FLOOR = { x: NX, z: 165 }, LAST_DOOR = { x: NX, z: 191.4, width: 7, high: 12 };
