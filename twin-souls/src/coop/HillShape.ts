/**
 * The plan of Beacon Hill, where The Broken Oath begins: what is where, with no 3D in it.
 *
 *                 north: the dead come from here
 *        ───────┤ gap ├───────┤ gap ├───────┤ gap ├───────   the old wall (z = 14)
 *            moon stone                     moon stone
 *                           BEACON (0, 0)
 *            sun stone                      sun stone
 *        ═════════════════ the gorge ═════════════════════   (z = -32 to -26), three bridges wide
 *                      the two players start here
 *
 * All positions are relative to HX, which keeps the hill far away from every place in the one-player game.
 */
import type { SavedPiece } from '../building/BuildPlan';

export const HX = -3000;
/** The ground that the players can walk on. */
export const HILL = { minX: HX - 25, maxX: HX + 25, minZ: -50, maxZ: 29 };

/** Three building squares wide, with sheer sides. LIP is how far the edge leans out. */
export const GORGE = { south: -32, north: -26, bed: -15, lip: 0.3 };
export const BEACON = { x: HX, z: 0, radius: 1.5, top: 1.9 };
export const START = [{ x: HX - 1.2, z: -46 }, { x: HX + 1.2, z: -46 }] as const;

export const WALL_Z = 14;
/** `x` is the middle of the three building squares that close the gap. */
export const GAPS = [{ x: HX - 15, name: 'the west gap' }, { x: HX + 1, name: 'the middle gap' }, { x: HX + 17, name: 'the east gap' }] as const;
/** The parts of the wall that still stand: from x, to x. */
export const WALL_PARTS: [number, number][] = [[HILL.minX - 6, HX - 18], [HX - 12, HX - 2], [HX + 4, HX + 14], [HX + 20, HILL.maxX + 6]];

/** The four stones that keep the beacon shut. Only the hero named here can turn them. */
export const STONES = [
  { x: HX - 9.5, z: -7, side: 'flame', name: 'the west sun stone' }, { x: HX + 9.5, z: -7, side: 'flame', name: 'the east sun stone' },
  { x: HX - 10, z: 7, side: 'shade', name: 'the west moon stone' }, { x: HX + 10, z: 7, side: 'shade', name: 'the east moon stone' },
] as const;

/** The two runes at the broken bridge. Each answers to one hero, and they must burn at the same time. */
export const RUNES = [{ x: HX - 4.6, z: -33.6, side: 'flame' }, { x: HX + 4.6, z: -33.6, side: 'shade' }] as const;
/** The parts of the old bridge that the runes bring back. The middle row, at z = -29, is left for the players to build. */
export const RAISED: SavedPiece[] = [-1, 1].flatMap((x) => [-31, -27].map((z): SavedPiece => ['bridge', HX + x, z, 0, 0, 0]));
export const KEEPER = { x: HX + 6.4, z: -40.5, yaw: -2 };

/** The roof-beam that it takes two to lift. */
export const BEAM = { x: HX + 13, z: -15, timber: 15 };

export interface Heap { id: string; x: number; z: number; material: 'timber' | 'stone'; /** Lies there only after this many waves: what the dead have left behind. */ after?: number }
export const HEAPS: Heap[] = [
  // South of the gorge: enough for the middle of the bridge, but not to cross without the runes.
  { id: 't_road', x: HX - 8, z: -41, material: 'timber' }, { id: 's_road', x: HX + 16, z: -45, material: 'stone' },
  // The hill.
  { id: 't_hill1', x: HX - 18, z: -20, material: 'timber' }, { id: 't_hill2', x: HX - 6, z: -17, material: 'timber' }, { id: 't_hill3', x: HX + 20, z: -10, material: 'timber' }, { id: 't_hill4', x: HX - 21, z: 1, material: 'timber' }, { id: 't_hill5', x: HX + 19, z: 3, material: 'timber' },
  { id: 's_hill1', x: HX + 6, z: -21, material: 'stone' }, { id: 's_hill2', x: HX - 20, z: -8, material: 'stone' }, { id: 's_hill3', x: HX + 21, z: -18, material: 'stone' }, { id: 's_hill4', x: HX - 16, z: 9, material: 'stone' }, { id: 's_hill5', x: HX + 14, z: 9, material: 'stone' },
  // Beyond the wall.
  { id: 't_field1', x: HX - 9, z: 22, material: 'timber' }, { id: 's_field1', x: HX + 10, z: 21, material: 'stone' }, { id: 's_field2', x: HX - 20, z: 25, material: 'stone' },
  { id: 't_wave1a', x: HX - 12, z: 18, material: 'timber', after: 1 }, { id: 't_wave1b', x: HX + 4, z: 19, material: 'timber', after: 1 }, { id: 't_wave1c', x: HX + 20, z: 18, material: 'timber', after: 1 }, { id: 's_wave1', x: HX - 3, z: 24, material: 'stone', after: 1 },
  { id: 't_wave2a', x: HX - 18, z: 19, material: 'timber', after: 2 }, { id: 't_wave2b', x: HX, z: 21, material: 'timber', after: 2 }, { id: 't_wave2c', x: HX + 15, z: 24, material: 'timber', after: 2 }, { id: 's_wave2', x: HX + 7, z: 17, material: 'stone', after: 2 },
];

/** The horn that says: we are ready. */
export const HORN = { x: HX - 4.4, z: -3.4 };

/** Where a fight is held: in front of the fire, with room on every side. */
export const STAND = { x: HX, z: 4, players: [{ x: HX - 1.7, z: 3.9 }, { x: HX + 1.7, z: 3.9 }], foesZ: 8.4, camera: { x: HX - 6.8, y: 3.1, z: -1.2 }, look: { x: HX + 0.9, y: 1, z: 5 } } as const;

/** Circles in which nothing may be built, apart from floors. */
export const CLEAR: [x: number, z: number, radius: number][] = [
  ...RUNES.map((r): [number, number, number] => [r.x, r.z, 1.4]), [KEEPER.x, KEEPER.z, 1.6],
  [STAND.x, STAND.z, 7], [BEACON.x, BEACON.z, 4], ...STONES.map((s): [number, number, number] => [s.x, s.z, 1.7]), [BEAM.x, BEAM.z, 2.4], [HORN.x, HORN.z, 1.6], [START[0].x + 1.2, START[0].z, 2.6],
];

/** The height of the land. Flat where people build, with hills all round. */
export function hillHeight(x: number, z: number): number {
  const { south, north, bed, lip } = GORGE;
  if (z > south && z < north) return bed * Math.min(1, Math.min(z - south, north - z) / lip);
  const out = Math.max(HILL.minX - 3 - x, x - HILL.maxX - 3, HILL.minZ - 3 - z, z - HILL.maxZ - 5, 0);
  return Math.min(out * out * 0.02, out * 0.36) * (0.8 + 0.2 * Math.sin(x * 0.07) * Math.cos(z * 0.06));
}
export function keepOnHill(x: number, z: number): { x: number; z: number } | null {
  const cx = Math.max(HILL.minX, Math.min(HILL.maxX, x)), cz = Math.max(HILL.minZ, Math.min(HILL.maxZ, z));
  return cx === x && cz === z ? null : { x: cx, z: cz };
}
