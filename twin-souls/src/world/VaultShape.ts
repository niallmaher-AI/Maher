/**
 * The plan of what lies beneath Cairnhold, as plain numbers, and of the Hall of the Banner. The visible rooms, the map, the
 * building rules and the tests all read this file. Both stand well to the east of the pass, so that they overlap nothing.
 */
export interface Room { id: string; x0: number; x1: number; z0: number; z1: number; high: number }
/** Deep enough for the cold light of the oldest places. */
export const VAULT_Y = -14;
/** Everything this far down belongs to the vault or the hall, and not to the mountain above. */
export const isBelow = (y: number): boolean => y < 10;

/** From the foot of the stair to the last muster. They follow one another to the north, joined along x = 1100. */
export const VAULT: Room[] = [
  { id: 'landing', x0: 1097, x1: 1103, z0: 0, z1: 8, high: 4.2 },
  { id: 'first_way', x0: 1098.4, x1: 1101.6, z0: 8, z1: 14, high: 3.6 },
  { id: 'muster', x0: 1091, x1: 1109, z0: 14, z1: 30, high: 6 },
  { id: 'second_way', x0: 1098.4, x1: 1101.6, z0: 30, z1: 36, high: 3.6 },
  { id: 'niches', x0: 1088, x1: 1112, z0: 36, z1: 58, high: 9.5 },
  { id: 'third_way', x0: 1098.4, x1: 1101.6, z0: 58, z1: 64, high: 3.6 },
  { id: 'last_muster', x0: 1086, x1: 1114, z0: 64, z1: 92, high: 11 },
];
/** A gallery in the hall of niches. Its east face is upright and on an even number, for ladders. Two of them reach it. */
export const GALLERY = { minX: 1088, maxX: 1092, minZ: 44, maxZ: 54, top: VAULT_Y + 5 };

export const HALL = { x0: 1142, x1: 1158, z0: 0, z1: 26, y: -6, high: 8 };
export const HALL_X = (HALL.x0 + HALL.x1) / 2;
/** Which part of the mountain somebody at this point is in. */
export type Region = 'above' | 'vault' | 'hall';
export const regionAt = (x: number, y: number): Region => (!isBelow(y) ? 'above' : x > 1130 ? 'hall' : 'vault');
