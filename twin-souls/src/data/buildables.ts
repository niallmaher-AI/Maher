/**
 * Everything Kael can build. To change a price, a name or the order on the bar, edit this file.
 *
 * Pieces fit a grid. A CELL is 2 metres square and a LEVEL is 2.5 metres high. A piece either fills a cell (a floor) or
 * stands on the edge between two cells (a wall), which is why pieces always meet neatly. On uneven land, the height a piece
 * starts from is rounded to steps of half a metre (GROUND_STEP), so that neighbours still line up.
 */
export type PieceId = 'floor' | 'wall' | 'stone_wall' | 'doorway' | 'window' | 'stairs' | 'roof' | 'fence' | 'campfire' | 'bridge' | 'ramp' | 'ladder' | 'barricade';
export type MaterialId = 'timber' | 'stone';

export const CELL = 2, LEVEL_HEIGHT = 2.5, MAX_LEVEL = 3, MAX_PIECES = 400;
/** Pieces on uneven ground start at multiples of this height, in metres. RAMP_RISE is how much higher the far end of a ramp is. */
export const GROUND_STEP = 0.5, RAMP_RISE = 1;
/** How many bridges and ramps in a row one bank can hold, with nothing beneath them. */
export const MAX_SPAN = 5;
/** How far from Kael a piece can be placed or taken down, in metres. */
export const REACH = 6.5;

/** An invisible box used for collision. x is across the piece, z is forwards, and y is the height of its base. */
export interface Solid { x: number; y: number; z: number; sx: number; sy: number; sz: number; /** Stops only the camera, not people. */ cameraOnly?: boolean }

export interface PieceDef {
  id: PieceId;
  name: string;
  cost: Partial<Record<MaterialId, number>>;
  fits: 'cell' | 'edge';
  solids: Solid[];
  /** A surface to walk on: flat, stairs rising forwards over two cells, or a gentle slope within one cell. */
  walk?: 'flat' | 'stairs' | 'slope';
  /** Can hang over a drop, held by its two ends (see `spans` in BuildPlan.ts). */
  spans?: boolean;
  /** Can hold up a floor or a roof on the level above. */
  holds?: boolean;
  /** The middle of the piece, for deciding what the player is aiming at. */
  middle: { y: number; z: number };
}

const full = (thick: number): Solid => ({ x: 0, y: 0, z: 0, sx: CELL, sy: LEVEL_HEIGHT, sz: thick });
const halfWall = { y: 1.25, z: 0 };

export const BUILDABLES: PieceDef[] = [
  { id: 'floor', name: 'Floor', cost: { timber: 2 }, fits: 'cell', walk: 'flat', middle: { y: 0.06, z: 0 },
    solids: [{ x: 0, y: -0.12, z: 0, sx: CELL, sy: 0.24, sz: CELL, cameraOnly: true }] },
  { id: 'wall', name: 'Timber wall', cost: { timber: 3 }, fits: 'edge', holds: true, middle: halfWall, solids: [full(0.2)] },
  { id: 'stone_wall', name: 'Stone wall', cost: { stone: 4 }, fits: 'edge', holds: true, middle: halfWall, solids: [full(0.36)] },
  { id: 'doorway', name: 'Doorway', cost: { timber: 3 }, fits: 'edge', holds: true, middle: halfWall, solids: [
    { x: -0.79, y: 0, z: 0, sx: 0.42, sy: LEVEL_HEIGHT, sz: 0.2 }, { x: 0.79, y: 0, z: 0, sx: 0.42, sy: LEVEL_HEIGHT, sz: 0.2 }, { x: 0, y: 2.15, z: 0, sx: 1.16, sy: 0.35, sz: 0.2 }] },
  { id: 'window', name: 'Window', cost: { timber: 3 }, fits: 'edge', holds: true, middle: halfWall, solids: [
    { x: 0, y: 0, z: 0, sx: CELL, sy: 0.95, sz: 0.2 }, { x: 0, y: 1.85, z: 0, sx: CELL, sy: 0.65, sz: 0.2 }, { x: -0.75, y: 0.95, z: 0, sx: 0.5, sy: 0.9, sz: 0.2 }, { x: 0.75, y: 0.95, z: 0, sx: 0.5, sy: 0.9, sz: 0.2 }] },
  // The steps are boxes, so that nobody can walk into the side of a staircase. The ramp above them is what feet follow.
  { id: 'stairs', name: 'Stairs', cost: { timber: 5 }, fits: 'cell', walk: 'stairs', middle: { y: 1.1, z: 1 },
    solids: Array.from({ length: 7 }, (_, i) => ({ x: 0, y: 0, z: -0.25 + i * 0.5, sx: 1.9, sy: (i + 1) * LEVEL_HEIGHT / 8, sz: 0.5 })) },
  { id: 'roof', name: 'Thatched roof', cost: { timber: 3 }, fits: 'cell', middle: { y: 1.25, z: 0 },
    solids: Array.from({ length: 4 }, (_, i) => ({ x: 0, y: i * 0.625 - 0.05, z: -0.75 + i * 0.5, sx: CELL, sy: 0.625, sz: 0.5 })) },
  { id: 'fence', name: 'Fence', cost: { timber: 1 }, fits: 'edge', middle: { y: 0.55, z: 0 }, solids: [{ x: 0, y: 0, z: 0, sx: CELL, sy: 1.1, sz: 0.12 }] },
  { id: 'campfire', name: 'Campfire', cost: { timber: 2, stone: 3 }, fits: 'cell', middle: { y: 0.2, z: 0 }, solids: [{ x: 0, y: 0, z: 0, sx: 1, sy: 0.25, sz: 1 }] },
  { id: 'bridge', name: 'Bridge', cost: { timber: 3 }, fits: 'cell', walk: 'flat', spans: true, middle: { y: 0.06, z: 0 },
    solids: [{ x: 0, y: -0.2, z: 0, sx: CELL, sy: 0.3, sz: CELL }] },
  // As with stairs, the steps are boxes and the slope above them is what feet follow.
  { id: 'ramp', name: 'Ramp', cost: { timber: 3 }, fits: 'cell', walk: 'slope', spans: true, middle: { y: 0.5, z: 0 },
    solids: Array.from({ length: 4 }, (_, i) => ({ x: 0, y: i * 0.25 - 0.2, z: -0.75 + i * 0.5, sx: 1.9, sy: 0.25, sz: 0.5 })) },
  // A ladder stands just in front of its edge, so that it can lean on a wall or a rock face.
  { id: 'ladder', name: 'Ladder', cost: { timber: 2 }, fits: 'edge', middle: { y: 1.25, z: -0.2 }, solids: [{ x: 0, y: 0, z: -0.2, sx: 0.8, sy: LEVEL_HEIGHT, sz: 0.12 }] },
  // Stakes on a trestle, sharp towards whoever is coming. Chest high, so that those behind it can see. Made for the camp in Chapter Five.
  { id: 'barricade', name: 'Barricade', cost: { timber: 2 }, fits: 'edge', middle: { y: 0.6, z: 0 }, solids: [{ x: 0, y: 0, z: 0, sx: CELL, sy: 1.15, sz: 0.5 }] },
];
export const PIECES = Object.fromEntries(BUILDABLES.map((p) => [p.id, p])) as Record<PieceId, PieceDef>;

/** The pages of the building bar. A piece may be on more than one. Up to nine each, because they are chosen with 1 to 9. */
export const PAGES: { name: string; pieces: PieceId[] }[] = [
  { name: 'Houses', pieces: ['floor', 'wall', 'stone_wall', 'doorway', 'window', 'stairs', 'roof', 'fence', 'campfire'] },
  { name: 'Ways across and up', pieces: ['bridge', 'ramp', 'ladder', 'stairs', 'floor', 'fence'] },
  { name: 'Defences', pieces: ['barricade', 'wall', 'stone_wall', 'doorway', 'window', 'fence', 'campfire', 'ladder'] },
];

/** What each source gives. */
export const GATHERING = {
  tree: { timber: 6, strikes: 3 },
  timberPile: { timber: 5 },
  stonePile: { stone: 5 },
};
