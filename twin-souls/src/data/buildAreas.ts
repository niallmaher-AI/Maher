/**
 * Where building is allowed. Each part of the world that allows it has one entry in BUILD_AREAS. To open another place to
 * building, write an entry for it and add it to the list: nothing in src/building/ has to change.
 */
import type { MaterialId } from './buildables';
import { PATROLS } from './enemies';
import { CAIRNHOLD_INTERACTIONS, CAIRNHOLD_PATROLS, CAIRNHOLD_PILES, KERROW_FIRE, RESIDENTS } from './cairnhold';
import { CITY_INTERACTIONS, CITY_PATROLS, CITY_PILES } from './city';
import { INTERACTIONS } from './interactions';
import { LIFE_CLEAR } from './life';
import { CAMP_CLEAR, CAMP_PATROLS, CAMP_PILES } from './camp';
import { MOUNTAIN_INTERACTIONS, MOUNTAIN_PATROLS, MOUNTAIN_PILES, MOUNTAIN_START } from './mountain';
import { CAMP, CAMP_EDGE } from '../world/CampShape';
import { CX } from '../world/CityShape';
import { CAIRNHOLD, STAIR, WARD } from '../world/CairnholdShape';
import { VAULT_Y } from '../world/VaultShape';
import { halfWidth, MOUNTAIN_EDGE, PASS, RAVINE, roadX } from '../world/MountainShape';
import { CHAPEL_STAIR, CORIN_ROUTE, KEEP_CLEAR, TAVERN_HATCH, VILLAGE_RADIUS } from './village';

export type Circle = [x: number, z: number, radius: number];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
/** A heap of timber or stone at a chosen place. Its height is found from the ground there. */
export interface PileDef { id: string; x: number; z: number; material: MaterialId }

export interface BuildArea {
  id: string;
  /** May something be built at this point? y is the height Kael or the piece stands at, so that places above and below each other can differ. */
  inside(x: number, z: number, y: number): boolean;
  /** Circles that must stay open for the story. Floors and bridges may cross them. */
  reserved: Circle[];
  /** Rectangles where nothing at all may stand near the ground, such as over a hidden stair. */
  shut: Rect[];
  /** Heaps of material. Harrowmere's are scattered around its houses instead (see Gathering.ts). */
  piles: PileDef[];
}

/** Points along a path, half a metre apart, so that the whole path can be kept open. */
export function along(path: [number, number][], radius: number): Circle[] {
  return path.slice(1).flatMap(([x2, z2], i) => { const [x1, z1] = path[i], n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 2); return Array.from({ length: n + 1 }, (_, k): Circle => [x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, radius]); });
}

const HARROWMERE: BuildArea = {
  id: 'harrowmere',
  inside: (x, z, y) => y > -0.8 && Math.hypot(x, z) < VILLAGE_RADIUS,
  reserved: [
    ...INTERACTIONS.filter((i) => i.at[1] > -1).map((i): Circle => [i.at[0], i.at[2], 1.2]),
    ...[...KEEP_CLEAR, ...LIFE_CLEAR].map(([x, z]): Circle => [x, z, 1.3]),
    ...along([[0, 28.5], ...CORIN_ROUTE], 0.9), ...PATROLS.filter((p) => p.level === 'surface').flatMap((p) => along([...p.route, p.route[0]], 0.9)),
  ],
  shut: [TAVERN_HATCH, CHAPEL_STAIR],
  piles: [],
};

/** The pass as far as the fortress. The gorge itself is inside, but its bottom is not, and nor is the ground in front of the gate. */
const CAIRN_PASS: BuildArea = {
  id: 'cairn_pass',
  inside: (x, z, y) => x > MOUNTAIN_EDGE && y > RAVINE.bed + 5 && z > PASS.south && z < 54 && Math.abs(x - roadX(z)) < halfWidth(z),
  reserved: [
    ...MOUNTAIN_INTERACTIONS.map((i): Circle => [i.at[0], i.at[2], 1.2]), [MOUNTAIN_START.x, MOUNTAIN_START.z, 1.5],
    ...MOUNTAIN_PATROLS.flatMap((p) => along([...p.route, p.route[0]], 0.9)),
  ],
  shut: [],
  piles: MOUNTAIN_PILES,
};

/** The ward, the walls and the towers. The way from the inner door to the hall, and the stair, stay clear. */
const FORTRESS: BuildArea = {
  id: 'cairnhold',
  inside: (x, z, y) => y > WARD.y - 1 && x > CAIRNHOLD.bastion.minX && x < CAIRNHOLD.highTower.maxX && z > CAIRNHOLD.southWall.minZ && z < CAIRNHOLD.highTower.maxZ,
  reserved: [
    ...CAIRNHOLD_INTERACTIONS.map((i): Circle => [i.at[0], i.at[2], 1.1]), ...[KERROW_FIRE, ...RESIDENTS.map((r) => r.at)].map((p): Circle => [p[0], p[2], 1.1]),
    ...along([[1001, 82], [1001, 131]], 1.2), ...CAIRNHOLD_PATROLS.flatMap((p) => along([...p.route, p.route[0]], 0.7)),
  ],
  shut: [{ minX: STAIR.minX, maxX: STAIR.maxX + 1, minZ: STAIR.from - 2, maxZ: STAIR.to }],
  piles: CAIRNHOLD_PILES,
};

/** Beneath the fortress, only in the hall of niches, where there is a gallery to climb to. */
const VAULT_HALL: BuildArea = {
  id: 'vault', inside: (x, z, y) => y < VAULT_Y + 8 && y > VAULT_Y - 1 && x > 1088 && x < 1112 && z > 36 && z < 58,
  reserved: along([[1100, 36], [1100, 58]], 1.2), shut: [], piles: [],
};

/** Only Lantern Street, so that nothing can be built across the canal. The road itself, the doors and Kael's own house stay clear. */
const LANTERN_STREET: BuildArea = {
  id: 'ostrey',
  inside: (x, z, y) => y > -0.5 && x > CX - 45.5 && x < CX - 12.5 && z > -51.6 && z < -44.4,
  reserved: [...CITY_INTERACTIONS.filter((i) => i.at[1] < 1).map((i): Circle => [i.at[0], i.at[2], 1.1]), ...along([[CX - 12, -48], [CX - 37, -48.4], [CX - 37, -53]], 1), ...CITY_PATROLS.flatMap((p) => along([...p.route, p.route[0]], 0.8))],
  shut: [], piles: CITY_PILES,
};

/** The whole of the camp on the south road, and the field in front of it. The spots where Kael makes his stand stay clear. */
const LONG_CAMP: BuildArea = {
  id: 'long_camp',
  inside: (x, z, y) => x > CAMP_EDGE && y > -0.5 && x > CAMP.minX && x < CAMP.maxX && z > CAMP.minZ && z < CAMP.maxZ - 8,
  reserved: [...CAMP_CLEAR, ...CAMP_PATROLS.flatMap((p) => along([...p.route, p.route[0]], 0.8))],
  shut: [], piles: CAMP_PILES,
};

export const BUILD_AREAS: BuildArea[] = [HARROWMERE, VAULT_HALL, CAIRN_PASS, FORTRESS, LANTERN_STREET, LONG_CAMP];
export const buildAreaAt = (x: number, z: number, y: number): BuildArea | undefined => BUILD_AREAS.find((a) => a.inside(x, z, y));
