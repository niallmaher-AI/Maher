/**
 * The plan of Cairnhold as plain numbers. The visible fortress, the map, the building rules and the tests all read this file.
 *
 * Ladders need upright faces on even whole numbers, and bridges and ramps lie on two-metre squares between even numbers. That
 * is why every edge below that Kael may build against is even.
 */
import type { Roof } from './Precipitation';

export interface Block { minX: number; maxX: number; minZ: number; maxZ: number; top: number }
const block = (minX: number, maxX: number, minZ: number, maxZ: number, top: number): Block => ({ minX, maxX, minZ, maxZ, top });

/** The level of the ward, and of the walks along the tops of the walls, which are two ladders higher. */
export const WARD = { minX: 980, maxX: 1022, minZ: 86, maxZ: 128, y: 54, walk: 59 };
export const INNER_DOOR = { x: 1001, z: 82, half: 2 };

/** Everything that can be stood on. */
export const CAIRNHOLD = {
  /** Over the inner door, joining the west wall to the east wall. The door opens beneath it. */
  southWall: block(976, 1026, 82, 86, 59),
  westWall: block(976, 980, 86, 122, 59),
  /** Wide and open, so that a fight here has room. */
  bastion: block(972, 988, 122, 136, 59),
  /** Broken off at its north end, six metres short of the east tower. */
  eastWall: block(1022, 1026, 86, 104, 59),
  /** One ramp higher than the wall it stands beside. */
  eastTower: block(1022, 1030, 110, 118, 60),
  /** The foot of the highest tower, four ladders below its top. */
  shelf: block(1022, 1030, 122, 126, 60),
  highTower: block(1022, 1030, 126, 134, 70),
  /** The two soldiers who keep the hall watch. Eight metres of air between them. */
  westTwin: block(988, 996, 128, 136, 64),
  eastTwin: block(1004, 1012, 128, 136, 64),
  /** The sealed granary: one ladder up to its loft. */
  granary: block(1014, 1022, 116, 122, 56.5),
} satisfies Record<string, Block>;

/** The stone stair up to the west wall. It rises towards the north. */
export const STAIR = { minX: 980, maxX: 983, from: 90, to: 100, landing: 103 };

/** What keeps the snow off: the stores, the bunks, the armourer's awning and the way through the south wall. */
export const CAIRNHOLD_ROOFS: Roof[] = [[1013, 88.4, 5, 2.7, 56.9], [1020.2, 98.3, 1.9, 3.8, 56.4], [977.3, 111, 0.85, 2.3, 61.4], [1001, 84, 2, 2, 58]].map(([x, z, w, d, top]) => ({ x, z, w, d, turn: 0, top }));

/** Can Kael walk from one twin tower to the other? `floor` gives the height of the ground, or of what is built, at a point. */
export function twinsJoined(floor: (x: number, z: number, y: number) => number): boolean {
  const { westTwin: w, eastTwin: e } = CAIRNHOLD;
  for (let z = w.minZ + 1; z < w.maxZ; z += 2) { let whole = true; for (let x = w.maxX + 1; x < e.minX; x += 2) if (Math.abs(floor(x, z, w.top) - w.top) > 0.4) { whole = false; break; } if (whole) return true; }
  return false;
}
