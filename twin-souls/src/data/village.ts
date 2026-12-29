/** The layout of Harrowmere, in metres. +x is east, +z is north, and the square is at 0, 0. */
import type { HouseSpec } from '../world/Building';

export const TAVERN: HouseSpec = { id: 'tavern', x: -26, z: 4, faces: 90, width: 14, depth: 14, damage: 0.3, wall: 3.6, furniture: 'none' };
export const SMITHY: HouseSpec = { id: 'smithy', x: 24, z: -4, faces: 270, width: 9, depth: 8, damage: 0.35, openFront: true, furniture: 'none', chimney: false };
export const CHAPEL: HouseSpec = { id: 'chapel', x: 0, z: 50, faces: 180, width: 10, depth: 18, damage: 0.42, wall: 6, stone: true, furniture: 'none', chimney: false };

export const HOUSES: HouseSpec[] = [
  // The south road, where the soldiers came in. The worst of the damage is here.
  { id: 'south-1', x: -11, z: -58, faces: 90, width: 8, depth: 7, damage: 0.95 },
  { id: 'south-2', x: 12, z: -60, faces: 270, width: 8, depth: 8, damage: 0.8, smoke: true },
  { id: 'south-3', x: -12, z: -41, faces: 90, width: 9, depth: 8, damage: 0.65 },
  { id: 'brannoc', x: 12, z: -43, faces: 270, width: 8, depth: 8, damage: 0.35 },
  { id: 'south-5', x: -11, z: -24, faces: 90, width: 9, depth: 8, damage: 0.75, smoke: true },
  { id: 'south-6', x: 11, z: -26, faces: 270, width: 8, depth: 7, damage: 0.55 },
  // East street.
  { id: 'east-1', x: 30, z: 20, faces: 180, width: 9, depth: 8, damage: 0.7 },
  { id: 'maren', x: 43, z: 20, faces: 180, width: 8, depth: 8, damage: 0.12 },
  { id: 'east-3', x: 56, z: 20, faces: 180, width: 8, depth: 7, damage: 0.85, smoke: true },
  { id: 'east-4', x: 40, z: 3, faces: 0, width: 10, depth: 7, damage: 0.6 },
  { id: 'east-5', x: 54, z: 3, faces: 0, width: 8, depth: 7, damage: 0.4 },
  // West street.
  { id: 'west-1', x: -46, z: -3, faces: 180, width: 9, depth: 7, damage: 0.5 },
  { id: 'west-2', x: -58, z: -3, faces: 180, width: 8, depth: 7, damage: 0.9 },
  { id: 'west-3', x: -28, z: -21, faces: 0, width: 8, depth: 7, damage: 0.65 },
  { id: 'cooperage', x: -42, z: -21, faces: 0, width: 10, depth: 8, damage: 0.45, furniture: 'store' },
  { id: 'west-5', x: -55, z: -21, faces: 0, width: 8, depth: 7, damage: 0.6, smoke: true },
  // The chapel road.
  { id: 'north-1', x: -13, z: 27, faces: 90, width: 9, depth: 8, damage: 0.7 },
  { id: 'north-2', x: 13, z: 30, faces: 270, width: 9, depth: 8, damage: 0.45 },
  // Outlying farm buildings.
  { id: 'barn', x: -42, z: 32, faces: 180, width: 12, depth: 9, damage: 0.4, furniture: 'store', chimney: false },
  { id: 'farm', x: 38, z: 42, faces: 180, width: 10, depth: 8, damage: 0.55 },
];
export const ALL_BUILDINGS = [TAVERN, SMITHY, CHAPEL, ...HOUSES];

/** Roads as x1, z1, x2, z2, width. */
export const ROADS: [number, number, number, number, number][] = [
  [0, -100, 1.5, -66, 4.6], [1.5, -66, 0, -40, 4.6], [0, -40, 0, -10, 5], [0, 10, 0, 41, 4.4],
  [10, 5, 24, 12, 4.4], [24, 12, 64, 12, 4.4], [-9, -9, -22, -12, 4.2], [-22, -12, -64, -12, 4.2],
  [-14, 9, -20, 16, 2.4], [-20, 16, -42, 22, 2.4], [30, 13, 36, 34, 2], [3, 40, 16, 50, 2],
];

/** Openings where a staircase goes down from a building, in world coordinates. */
export const TAVERN_HATCH = { minX: -30.2, maxX: -27.8, minZ: 0, maxZ: 5.5 };
export const CHAPEL_STAIR = { minX: -1.2, maxX: 1.2, minZ: 47, maxZ: 52.5 };

/** The way Corin leads Kael: down from the chapel road, across the square, into the tavern. */
export const CORIN_ROUTE: [number, number][] = [[-3, 19], [-11, 9.5], [-16.5, 4], [-20.5, 4], [-25.6, 2.6]];
/** Where people stand or arrive during the story. Nothing can be built here. */
export const KEEP_CLEAR: [x: number, z: number][] = [[0, 28.5], [0, 22], [42.3, 19.2], [11.1, -42.7], [-41, -19.4], [2.9, 3], [1.6, 4], [0, -4.5], [0, -78]];

export const STANDING_STONES = { x: -58, z: 48 };
export const HUNTERS_CAMP = { x: 66, z: -36 };
export const VILLAGE_RADIUS = 92;

/** Places that appear on the map once Kael has been close to them. */
export interface PlaceDef { id: string; name: string; x: number; z: number; level: 'surface' | 'under'; radius: number }
export const PLACES: PlaceDef[] = [
  { id: 'square', name: 'Village Square', x: 0, z: 0, level: 'surface', radius: 14 },
  { id: 'tavern', name: 'The Drowned Lantern', x: -26, z: 4, level: 'surface', radius: 12 },
  { id: 'smithy', name: 'Blacksmith', x: 24, z: -4, level: 'surface', radius: 10 },
  { id: 'chapel', name: 'Ruined Chapel', x: 0, z: 50, level: 'surface', radius: 15 },
  { id: 'cooperage', name: 'Hale\'s Cooperage', x: -42, z: -21, level: 'surface', radius: 10 },
  { id: 'maren', name: 'Healer\'s House', x: 43, z: 20, level: 'surface', radius: 8 },
  { id: 'graveyard', name: 'Graveyard', x: 18, z: 57, level: 'surface', radius: 10 },
  { id: 'barn', name: 'Tithe Barn', x: -42, z: 32, level: 'surface', radius: 10 },
  { id: 'stones', name: 'Standing Stones', x: STANDING_STONES.x, z: STANDING_STONES.z, level: 'surface', radius: 9 },
  { id: 'camp', name: 'Foresters\' Camp', x: HUNTERS_CAMP.x, z: HUNTERS_CAMP.z, level: 'surface', radius: 9 },
  { id: 'mill', name: 'The Mill Race', x: 61, z: -14, level: 'surface', radius: 5 },
  { id: 'shrine', name: 'Shepherds\' Shrine', x: -65, z: 13, level: 'surface', radius: 5 },
  { id: 'storage', name: 'Smugglers\' Store', x: -29, z: 20, level: 'under', radius: 7 },
  { id: 'hoard', name: 'Jory\'s Hoard', x: -39, z: 20, level: 'under', radius: 3 },
  { id: 'junction', name: 'The Old Crossing', x: -29, z: 42, level: 'under', radius: 7 },
  { id: 'crypt', name: 'Chapel Crypt', x: 0, z: 62, level: 'under', radius: 6 },
  { id: 'doorway', name: 'The Great Door', x: -17, z: 42, level: 'under', radius: 5 },
  { id: 'sanctuary', name: 'Sanctuary of Two Souls', x: 20, z: 42, level: 'under', radius: 13 },
  { id: 'chamber_light', name: 'Chamber of Light', x: 20, z: 68, level: 'under', radius: 8 },
  { id: 'chamber_shadow', name: 'Chamber of Shadow', x: 20, z: 14, level: 'under', radius: 9 },
  { id: 'chamber_unity', name: 'Chamber of Unity', x: 51, z: 42, level: 'under', radius: 10 },
];
