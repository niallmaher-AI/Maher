/**
 * Where things stand in Ostrey in Chapter Nine. The streets themselves are in CityShape.ts: this is only what people have brought
 * into them since. Plain numbers, for the visible things, the story, the map and the tests.
 */
import type { Hide, Street } from '../story/FallenPuzzles';
import { COURT, CX, LODGING, STATUES } from './CityShape';

type Spot = readonly [x: number, y: number, z: number, yaw: number];
/** Where whoever holds a street stands, facing the way that trouble comes from. */
export const POSTS: Record<Street, Spot> = {
  gate: [CX + 1.4, 0, -76.4, Math.PI], lantern: [CX - 17.5, 0, -48.4, Math.PI / 2], rope: [CX + 17, 0, -36.4, -Math.PI / 2], bridge: [CX - 1.5, 0, -18.4, Math.PI], lane: [CX + 42.2, 0, 14.6, Math.PI],
};
/** The middle of the ground where a street is fought for. All of them are in the open, and nowhere near a door. */
export const GROUND: Record<Street, { x: number; z: number; yaw: number }> = {
  gate: { x: CX - 0.4, z: -65, yaw: Math.PI }, lantern: { x: CX - 24, z: -48, yaw: Math.PI / 2 }, rope: { x: CX + 27, z: -36.4, yaw: -Math.PI / 2 }, bridge: { x: CX - 12, z: -18, yaw: Math.PI / 2 }, lane: { x: CX + 10.6, z: 1.8, yaw: Math.PI / 2 },
};
/** The baker's five tables, one for each street, from south to north, and where Kael stands to use them. */
export const TABLES = [0, 1, 2, 3, 4].map((i) => ({ x: CX + 13, z: 13.4 + i * 3.1 })), REACH = 1.15;
/** The five street lamps that somebody will have to light. */
export const LAMPS: readonly [x: number, z: number][] = [[CX - 4.2, -56], [CX - 27, -45.2], [CX + 24, -32.9], [CX - 14, 1.6], [CX + 5.4, 36.4]];
/** Where a small person hides, and where somebody who looks there stands. */
const behind = (i: number) => ({ x: STATUES[i].x, z: STATUES[i].z + 1.55 });
export const HIDING: Record<Hide, { x: number; z: number }> = { aldren: behind(0), maude: behind(1), edric: behind(2), halvard: behind(3), barrel: { x: CX + 11.5, z: 49.6 }, cart: { x: CX - 11.3, z: 49.6 }, yew: { x: CX - 8.2, z: 63 } };
/** Where the palace doors are, and the grave of a small dog. */
export const PALACE_DOOR = { x: CX, z: COURT.maxZ + 0.3 }, DOG_GRAVE = { x: CX - 39.6, z: 30.6 };
/** The floor of the Court, and of the throne hall, where the two great fights are. */
export const COURT_FLOOR = { x: CX, z: 49.6 }, HALL_FLOOR = { x: CX, z: 88 };
export const HOME = LODGING;
/** The bridge, now that somebody has let it down. */
export const BRIDGE = { minX: CX - 2.6, maxX: CX + 2.6, minZ: -14.7, maxZ: -1.3, y: 0.05 };
