/**
 * Greywater, as it is seen: a small grey island with four houses on it, and the archive that lies inside the rock. Its shape
 * comes from ArchiveShape.ts and its story from data/archive.ts. It is built the first time Chapter Six opens.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, Mesh, RawTexture, Texture, TransformNode, Vector3, VertexData, type PBRMaterial, type Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { ARCHIVE_Y, AX, BOAT, BOATHOUSE, CLIPS, DESK, GATEHOUSE, ISLAND, islandHeight, JETTY, KEEPER, LIGHT, ROOMS, roomOf, SEA_Y, WAXHOUSE, WHEELS, WRECK } from './ArchiveShape';
import { openSea } from './Sea';
import { ruin } from './Building';
import { Builder } from './Builder';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { Movable } from './Movable';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from './Noise';
import { barrel, bed, bench, brazier, chest, crate, table, torch } from './Props';
import { ARCHIVE_THINGS, ISLAND_THINGS } from '../data/dressing';
import { dress } from './Things';
import { Meadow } from './Growth';
import { GrainPlugin, WeatherPlugin } from './Shaders';
import { hanging, shellWalls, type Skin } from './UnderCity';
import type { Place } from './UnderShape';

type Rgb = [number, number, number];
const AREA = { minX: AX - 90, maxX: AX + 90, minZ: -80, maxZ: 88 };
/** Drowned oak, and the red that everything is sealed with. */
const OAK = 0.42, RED: Rgb = [0.5, 0.05, 0.04];

export interface ArchiveParts {
  root: TransformNode; movables: Movable[];
  /** The five letters: put one on a clip, or take it out of sight while Kael holds it. */
  letters: { put(clip: number): void; hold(): void }[];
  /** The three catalogue wheels, turned to one of their words. */
  wheels: { turn(k: number): void }[];
}

export function buildArchive(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): ArchiveParts {
  const root = new TransformNode('archive', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(606);
  ground(scene, materials, root);
  openSea(scene, root, AX, SEA_Y, 0);
  shore(b); jetty(b); houses(b); oldLight(b);
  shells(b); longDesk(b); reading(b); sideRooms(b); redRoom(b); dress(b, 'island-things', ISLAND_THINGS); dress(b, 'archive-things', ARCHIVE_THINGS, ARCHIVE_Y);
  // The pale grass of the shore grows on the turf. None grows indoors, in the garden or where people walk.
  const roofed: [{ x: number; z: number }, number, number][] = [[BOATHOUSE, 4.4, 4.9], [KEEPER, 3.9, 4.9], [WAXHOUSE, 3.9, 4.9], [GATEHOUSE, 5.4, 4.4], [LIGHT, 2.4, 2.4], [{ x: KEEPER.x - 0.9, z: KEEPER.z + 8.2 }, 3.4, 2.3]], open = (x: number, z: number) => !roofed.some(([h, w, d]) => Math.abs(x - h.x) < w && Math.abs(z - h.z) < d);
  const turf = (x: number, z: number) => { const c = islandCover(x, z); return open(x, z) ? c.grass * (1 - c.way) ** 2 * (0.25 + c.big) : 0; }, land = { minX: ISLAND.minX - 2, maxX: ISLAND.maxX + 2, minZ: ISLAND.minZ, maxZ: ISLAND.maxZ + 1 };
  new Meadow(scene, materials, root).grow({ kind: 'marram', area: land, dense: 3, size: [0.45, 1.1], seed: 661, height: islandHeight, where: turf }).grow({ kind: 'turf', area: land, dense: 4, size: [0.4, 0.95], seed: 662, height: islandHeight, where: turf });
  return { root, movables: doors(b, scene, materials, root), letters: letters(scene, materials, collision, atmosphere, root), wheels: wheels(scene, materials, collision, atmosphere, root) };
}

/** How much lamplight there is inside the rock, besides the flames nearest to Kael. */
export function archiveLight(x: number, z: number): number {
  const p = ROOMS.find((o) => x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ); return p ? { street: 0.4, house: 0.62, chapel: 0.56, hall: 0.85, way: 0.5, door: 0.5 }[p.style] : 0;
}

// --- The island --------------------------------------------------------------------

/** Where the turf is, and the trodden way across it, each from 0 to 1. The paint and the grass both ask. */
export function islandCover(x: number, z: number): { big: number; grass: number; way: number } {
  const big = fbm(x * 0.08, z * 0.08, 3, 71), n = (big - 0.5) * 12, edge = Math.min(x - ISLAND.minX, ISLAND.maxX - x, z - ISLAND.minZ);
  return { big, grass: step01(5, 13, edge + n) * step01(43, 38, z), way: Math.max(step01(3.4, 1.4, Math.abs(x - AX) + (noise(x * 0.5, z * 0.5, 73) - 0.5) * 2) * step01(37, 34, z), step01(2.6, 1, Math.abs(z - 11) + n * 0.15) * step01(20, 14, Math.abs(x - AX))) };
}

function ground(scene: Scene, materials: Materials, parent: TransformNode): void {
  const step = 2, w = AREA.maxX - AREA.minX, d = AREA.maxZ - AREA.minZ, nx = w / step, nz = d / step, positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = AREA.minX + i * step, z = AREA.minZ + j * step; positions.push(x, islandHeight(x, z), z); uvs.push(i / nx, j / nz);
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices;
  const mesh = new Mesh('island-ground', scene); data.applyToMesh(mesh);
  // Painted: shingle by the water, thin grass in the middle, a trodden way from the landing stage to the gate, and grey rock behind.
  const W = 1024, H = 1024, pixels = new Uint8Array(W * H * 4);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const x = AREA.minX + (k + 0.5) / W * w, z = AREA.minZ + (j + 0.5) / H * d, fine = 0.8 + noise(x * 3.1, z * 3.1, 72) * 0.4, { big, grass, way } = islandCover(x, z);
    const rock = step01(0.4, 2.5, islandHeight(x, z)), pebble = 0.8 + noise(x * 7, z * 7, 74) * 0.4, shingle: Rgb = [0.36 * pebble, 0.355 * pebble, 0.34 * pebble], turf: Rgb = [lerp(0.23, 0.33, big), lerp(0.26, 0.32, big), lerp(0.15, 0.18, big)], stone: Rgb = [0.27, 0.275, 0.28];
    const wet = step01(0.1, -1, islandHeight(x, z)) * 0.5;
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(lerp(lerp(lerp(shingle[c], turf[c], grass), [0.33, 0.3, 0.25][c], way * 0.8), stone[c], rock) * fine * (1 - wet)) * 255;
    pixels[i + 3] = grass * (1 - way) * (1 - rock) * 255; // For GrainPlugin: how much of this is turf.
  }
  const painted = RawTexture.CreateRGBATexture(pixels, W, H, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); painted.anisotropicFilteringLevel = 8; painted.wrapU = painted.wrapV = Texture.CLAMP_ADDRESSMODE;
  const base = materials.get('dirt'), m = base.clone('island-paint') as PBRMaterial; m.albedoTexture = painted; m.albedoColor = new Color3(1, 1, 1);
  m.bumpTexture = null; new GrainPlugin(m, painted, AREA, materials.textures('grass'), materials.textures('mud')); m.metallicTexture = null; m.metallic = 0; m.roughness = 0.92; new WeatherPlugin(m, false);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

function shore(b: Builder): void {
  // Boulders along the edge of the walking ground, so that where Kael has to stop is plain to see.
  const boulder = (x: number, z: number, size: number) => { const y = islandHeight(x, z); b.rock('rock', x, y + size * 0.2, z, size * b.between(1, 1.5), size * b.between(0.7, 1), size * b.between(0.9, 1.3), { ry: b.random() * 6, tint: b.between(1.2, 1.9), rough: size * 0.12, tile: 2 }); };
  for (let z = ISLAND.minZ; z < ISLAND.maxZ; z += 1.5) for (const [x, s] of [[ISLAND.minX, -1], [ISLAND.maxX, 1]]) { boulder(x + s * b.between(1.3, 2.4), z, b.between(0.7, 1.5)); if (b.random() < 0.4) boulder(x + s * b.between(4, 9), z, b.between(0.8, 2)); }
  b.finish('shore-sides', true);
  for (let x = ISLAND.minX; x < ISLAND.maxX; x += 1.5) if (Math.abs(x - AX) > 3.2) { boulder(x, ISLAND.minZ - b.between(1.3, 2.4), b.between(0.6, 1.3)); if (b.random() < 0.4) boulder(x, ISLAND.minZ - b.between(5, 11), b.between(0.8, 2.2)); }
  // The foot of the cliff.
  for (let x = ISLAND.minX; x < ISLAND.maxX; x += 2.1) if (Math.abs(x - AX) > 5) boulder(x, ISLAND.maxZ + b.between(1.5, 3), b.between(1.2, 2.6));
  b.finish('shore-ends', true);
  // Driftwood, and sea-stacks out in the grey.
  for (let i = 0; i < 9; i++) { const x = AX + b.between(-36, 36), z = b.between(-31, -26); if (Math.abs(x - AX) < 4) continue; b.beam('bark', [x, 0.08, z], [x + b.between(-1.4, 1.4), 0.12, z + b.between(-0.5, 0.5)], b.between(0.1, 0.2), { tint: 1.7 }); }
  for (const [x, z, h] of [[-70, -40, 11], [-82, 20, 16], [74, -58, 13], [96, 6, 18], [48, -92, 9], [-34, -110, 12]]) for (let k = 0; k < 4; k++) b.rock('rock', AX + x + b.between(-1.5, 1.5), h * (k + 0.4) / 4 - 2, z + b.between(-1.5, 1.5), 9 - k * 1.7, h / 2.6, 8 - k * 1.5, { ry: b.random() * 6, tint: b.between(1, 1.5), rough: 0.7, tile: 4 });
  b.finish('island-litter', false);
  // What is left of a ship, on the west side: ribs, a keel, and a figurehead with her face worn off.
  b.setFrame(WRECK.x, 0, WRECK.z, 0.25); b.beam('charred', [0, 0.15, -5], [0, 0.3, 5.4], 0.34, { tint: 2 });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = -4 + i * 1.35, t = 1 - Math.abs(i - 3) * 0.09, high = b.between(1.2, 2.6) * t; b.beam('charred', [0, 0.2, z], [s * 1.5 * t, 0.6, z], 0.17, { tint: 1.9 }); b.beam('charred', [s * 1.5 * t, 0.55, z], [s * 1.9 * t, high, z + 0.1], 0.15, { tint: 1.9 }); }
  b.blocker(-1.6, 0, 0.2, 0.7, 1.6, 9); b.blocker(1.6, 0, -1.4, 0.7, 1.6, 6); b.beam('wood', [0, 0.3, 5.3], [0, 2.1, 6.4], 0.3, { tint: 1.1 }); b.ball('wood', 0, 2.1, 6.45, 0.36, 0.44, 0.36, { tint: 1.2 }); b.blocker(0, 0, 5.6, 0.7, 2, 1); crate(b, 0.7, 3.2, 0.6, 0, 0.5); b.setFrame(0, 0, 0); b.finish('wreck', true);
}

function jetty(b: Builder): void {
  const { minX, maxX, minZ, maxZ } = JETTY, w = maxX - minX;
  b.collision.addFloor(minX - 0.4, maxX + 0.4, minZ, maxZ + 1, 0.1);
  for (let z = minZ; z < maxZ + 1; z += 0.42) b.box('planks', AX, 0, z + 0.2, w + 0.8 + b.between(-0.1, 0.1), 0.1, 0.38, { ry: b.between(-0.015, 0.015), tint: b.between(0.6, 0.85), tile: 1.6 });
  for (let z = minZ + 0.3; z < maxZ; z += 3) for (const s of [-1, 1]) { b.solid('bark', AX + s * (w / 2 + 0.5), -4, z, 0.26, 4 + b.between(0.7, 1.1), 0.26, { tint: 1 }); }
  torch(b, AX - 2.1, 1.9, -47.4); b.box('wood', AX - 2.1, 0, -47.4, 0.1, 1.9, 0.1, { tint: 0.7 }); barrel(b, AX - 1.4, -34, 0.1); b.finish('jetty', true);
  // Hesper's boat. She has never owned one before, and has painted a sheep on it.
  b.setFrame(BOAT.x, SEA_Y + 0.1, BOAT.z, 0.06);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.beam('planks', [s * (0.45 + i * 0.14), 0.05 + i * 0.22, -1.9], [s * (0.45 + i * 0.14), 0.05 + i * 0.22, 1.7], 0.05, { tint: 0.8 }, 0.24); for (let i = 0; i < 4; i++) b.beam('planks', [s * (0.45 + i * 0.14), 0.05 + i * 0.22, 1.7], [0, 0.2 + i * 0.24, 3], 0.05, { tint: 0.8 }, 0.24); }
  b.box('planks', 0, 0, -0.1, 1, 0.08, 3.6, { tint: 0.6 }); b.box('planks', 0, 0.05, -1.9, 1.7, 0.85, 0.07, { tint: 0.8 }); for (const z of [-1, 0.5]) b.box('planks', 0, 0.45, z, 1.6, 0.06, 0.34, { tint: 0.9 });
  b.beam('wood', [0, 0.1, 1.1], [0, 4, 1.1], 0.1, { tint: 0.9 }); b.beam('cloth', [-0.1, 3.7, 1.1], [-0.1, 1.1, 0.2], 0.2, { tint: [0.5, 0.42, 0.32] }); b.ball('plaster', 0.84, 0.5, -0.6, 0.06, 0.2, 0.34, { tint: 1.6 }); b.setFrame(0, 0, 0); b.finish('boat', true);
}

function houses(b: Builder): void {
  ruin(b, { id: 'gw_boat', x: BOATHOUSE.x, z: BOATHOUSE.z, faces: 90, width: 9, depth: 8, damage: 0.1, furniture: 'none', chimney: false, wall: 3.3 });
  // A hull upside down on trestles, half tarred, and nets.
  for (const z of [-1.8, 0.4]) { b.beam('wood', [-3.6, 0, z], [-2.8, 0.8, z], 0.1); b.beam('wood', [-2, 0, z], [-2.8, 0.8, z], 0.1); } b.ball('charred', -2.8, 0.62, -0.7, 1.4, 0.8, 4.2, { tint: 2.6 }); b.blocker(-2.8, 0, -0.7, 1.5, 1.3, 3.8);
  for (let i = 0; i < 9; i++) b.beam('cloth', [1.2 + i * 0.3, 2.6, -3.7], [1.1 + i * 0.32, 0.5, -3.6], 0.025, { tint: 0.8 }); for (let i = 0; i < 6; i++) b.beam('cloth', [1.1, 0.7 + i * 0.35, -3.65], [3.7, 0.7 + i * 0.35, -3.65], 0.02, { tint: 0.8 }); barrel(b, 3.8, 1.4); barrel(b, 3.7, 2.2); crate(b, 2.4, -2.6, 0.7); chest(b, 3.6, 0.06, -2.4, -0.7); b.finish('boathouse', true);

  ruin(b, { id: 'gw_keeper', x: KEEPER.x, z: KEEPER.z, faces: 270, width: 9, depth: 7, damage: 0.02, stone: true, furniture: 'none', smoke: true });
  bed(b, -3.6, -1.8); table(b, 1.4, -1.2, 1.7, 0.9); bench(b, 1.4, -0.3, 1.4); b.cylinder('plaster', 1.1, 0.8, -1.2, 0.12, 0.1, { tint: 1.4 }); b.cylinder('plaster', 1.8, 0.8, -1.1, 0.12, 0.1, { tint: 1.4 }); chest(b, -3.4, 0.06, 1.4, Math.PI / 2); shelf(b, 3.9, -2, 2, Math.PI / 2, 2.2); b.box('cloth', 0, 0.07, 0.6, 2.4, 0.02, 1.6, { tint: [0.24, 0.27, 0.34], rough: 0.01 }); b.finish('keeper', true);
  // Her garden: four rows of cabbages, very straight, each with a label.
  b.setFrame(0, 0, 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const x = KEEPER.x - 3 + i * 1.1, z = KEEPER.z + 6.6 + r * 1.1; b.rock('moss', x, 0.12, z, 0.5, 0.36, 0.5, { ry: b.random() * 6, tint: [0.75, 1.1, 0.7], rough: 0.06, tile: 0.6 }); if (!i) { b.box('wood', x - 0.7, 0, z, 0.04, 0.4, 0.04); b.box('paper', x - 0.7, 0.3, z - 0.03, 0.26, 0.16, 0.02); } } b.finish('garden', false);

  ruin(b, { id: 'gw_wax', x: WAXHOUSE.x, z: WAXHOUSE.z, faces: 90, width: 9, depth: 7, damage: 0.06, stone: true, furniture: 'none', smoke: true });
  // The vat, over a small fire that the porters keep in. Two ladles hang above it.
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.box('masonry', Math.cos(a) * 0.8, 0.06, -1.7 + Math.sin(a) * 0.8, 0.5, 0.5, 0.26, { ry: -a + Math.PI / 2, tint: 0.8 }); } b.lathe('metal', 0, 0.5, -1.7, [[0.3, 0], [0.78, 0.2], [0.86, 0.6], [0.8, 0.62], [0.7, 0.3]], 1, 1, { tint: 0.3 }); b.cylinder('cloth', 0, 0.98, -1.7, 1.5, 0.03, { sides: 24, tint: [0.75, 0.05, 0.035] }); b.blocker(0, 0, -1.7, 1.7, 1.2, 1.7); b.flame(0, 0.14, -0.95, 0.45);
  b.beam('metal', [-0.9, 2.1, -1.7], [0.9, 2.1, -1.7], 0.05, { tint: 0.3 }); for (const [x, r] of [[-0.5, 0.17], [0.5, 0.13]]) { b.beam('metal', [x, 2.1, -1.7], [x, 1.45, -1.7], 0.03, { tint: 0.4 }); b.ball('metal', x, 1.3, -1.7, r * 2, r * 1.6, r * 2, { tint: 0.5 }); }
  shelf(b, -4, -0.6, 3.4, Math.PI / 2, 2.2, true); table(b, 2.9, -1.4, 1.8, 0.9); b.box('cloth', 2.6, 0.8, -1.4, 0.3, 0.1, 0.3, { tint: RED }); b.box('cloth', 3.2, 0.8, -1.3, 0.3, 0.1, 0.3, { tint: RED }); crate(b, 3.4, 1.6, 0.7); b.finish('waxhouse', true);

  ruin(b, { id: 'gw_gate', x: GATEHOUSE.x, z: GATEHOUSE.z, faces: 180, width: 10, depth: 8, damage: 0, stone: true, furniture: 'none', chimney: false, wall: 4.2 });
  // The door in the rock, with a brass plate and a slot for paper.
  b.box('masonry', 0, 0.06, -3.74, 3.4, 3.3, 0.3, { tint: 1.05, tile: 2 }); b.box('wood', 0, 0.06, -3.6, 2.2, 2.7, 0.16, { tint: 0.5 }); for (const y of [0.5, 1.3, 2.1]) b.box('metal', 0, y, -3.5, 2.2, 0.12, 0.05, { tint: 0.3 }); b.box('gold', 0.55, 1.2, -3.5, 0.5, 0.36, 0.06, { tint: 0.7 }); b.box('black', 0.55, 1.36, -3.46, 0.36, 0.04, 0.02); b.cylinder('cloth', 0, 2.78, -3.55, 0.5, 0.08, { rx: Math.PI / 2, tint: RED }); b.blocker(0, 0, -3.7, 3.4, 3.3, 0.3);
  bench(b, -3.8, -0.6, 2, Math.PI / 2); table(b, 3.4, -2.2, 1.2, 0.7); b.box('paper', 3.4, 0.8, -2.2, 0.5, 0.12, 0.36, { ry: 0.2, tint: 1.1 }); for (const s of [-1, 1]) torch(b, s * 2.2, 2, -3.5); b.finish('gatehouse', true); b.setFrame(0, 0, 0);
  for (const s of [-1, 1]) { torch(b, AX + s * 2.4, 2, 30.6); b.box('wood', AX + s * 2.4, 0, 30.6, 0.1, 2, 0.1, { tint: 0.7 }); } b.finish('gate-torches', true);
}

/** A small lighthouse, dark for a hundred years. Its lens is still in its box at the foot of the stair. */
function oldLight(b: Builder): void {
  const { x, z } = LIGHT, SIDES = 12;
  // The tower is three rings of flat stones, each a little narrower than the one below it.
  for (const [r, from, to] of [[2.3, -0.2, 3.2], [2.05, 3.2, 6.4], [1.8, 6.4, 9.3]]) {
    for (let i = 0; i < SIDES; i++) { const a = i / SIDES * Math.PI * 2; b.box('plaster', x + Math.sin(a) * (r - 0.2), from, z + Math.cos(a) * (r - 0.2), 2 * r * Math.tan(Math.PI / SIDES) + 0.04, to - from, 0.4, { ry: a, tint: 1.1, tile: 3 }); b.box('masonry', x + Math.sin(a) * (r - 0.1), to - 0.12, z + Math.cos(a) * (r - 0.1), 2 * r * Math.tan(Math.PI / SIDES) + 0.1, 0.24, 0.4, { ry: a, tint: 0.9 }); }
  }
  b.cylinder('masonry', x, 9.3, z, 4, 0.16, { tint: 0.8 }); b.blocker(x, 0, z, 3.9, 9, 3.9); b.lathe('metal', x, 11.2, z, [[1.35, 0], [0.7, 0.7], [0.05, 1.1]], 1, 1, { tint: 0.35 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.beam('metal', [x + Math.cos(a) * 1.2, 9.4, z + Math.sin(a) * 1.2], [x + Math.cos(a) * 1.2, 11.2, z + Math.sin(a) * 1.2], 0.07, { tint: 0.35 }); }
  b.box('wood', x - 2.32, 0, z, 0.16, 2, 1, { tint: 0.5 }); chest(b, x - 2.9, 0, z + 1.9, Math.PI / 2 - 0.3); b.finish('old-light', true);
}

// --- Inside the rock ------------------------------------------------------------------

/** A tall shelf, packed on both sides. `wax` fills it with cakes of red wax instead of books. */
function shelf(b: Builder, x: number, z: number, w: number, ry: number, high = 3.2, wax = false): void {
  const s = Math.sin(ry), c = Math.cos(ry), at = (o: number, f: number): [number, number] => [x + o * c + f * s, z - o * s + f * c]; b.box('wood', x, 0, z, w, high, 0.12, { ry, tint: OAK * 0.8 }); b.blocker(x, 0, z, w, high, 0.7, ry);
  for (const e of [-1, 1]) { const [px, pz] = at(e * w / 2, 0); b.box('wood', px, 0, pz, 0.08, high + 0.1, 0.74, { ry, tint: OAK }); }
  for (let y = 0.1; y < high - 0.2; y += 0.52) {
    b.box('wood', x, y, z, w, 0.05, 0.7, { ry, tint: OAK });
    for (const face of [-1, 1]) for (let o = -w / 2 + 0.08; o < w / 2 - 0.1;) {
      const wide = b.between(0.16, 0.5), size = b.between(0.26, 0.42), [px, pz] = at(Math.min(o + wide / 2, w / 2 - wide / 2), face * 0.19); o += wide + (b.random() < 0.12 ? 0.3 : 0.015);
      if (wax) b.box('cloth', px, y + 0.05, pz, wide, 0.16, 0.26, { ry, tint: RED }); else b.box(b.random() < 0.3 ? 'paper' : 'leather', px, y + 0.05, pz, wide, size, 0.28, { ry, tint: ([[0.5, 0.32, 0.2], [0.34, 0.4, 0.36], [0.6, 0.2, 0.16], [0.55, 0.5, 0.4]] as Rgb[])[Math.floor(b.random() * 4)] });
    }
  }
}
const style = (p: Place): Skin => (p.style === 'house' ? { material: 'siding', tint: [0.62, 0.5, 0.38] } : p.id.startsWith('red') ? { material: 'ancient', tint: [1.05, 0.62, 0.55] } : { material: 'masonry', tint: [0.72, 0.74, 0.76] });

function shells(b: Builder): void {
  const y = ARCHIVE_Y;
  for (const p of ROOMS) {
    const w = p.maxX - p.minX, d = p.maxZ - p.minZ, planks = p.style === 'house' || p.style === 'chapel';
    for (let x0 = p.minX; x0 < p.maxX - 0.01; x0 += 10) for (let z0 = p.minZ; z0 < p.maxZ - 0.01; z0 += 10) { const x1 = Math.min(p.maxX, x0 + 10), z1 = Math.min(p.maxZ, z0 + 10); b.box(planks ? 'planks' : 'flagstone', (x0 + x1) / 2, y - 0.5, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, { tint: planks ? 0.6 : 0.62, tile: 2.6 }); }
    b.box(planks ? 'planks' : 'ancient', (p.minX + p.maxX) / 2, y + p.high, (p.minZ + p.maxZ) / 2, w + 1, 0.4, d + 1, { tint: planks ? 0.4 : 0.6, tile: 3 }); b.finish(`archive-${p.id}`, true);
  }
  shellWalls(b, ROOMS, () => y, (p) => y + p.high, style); b.finish('archive-walls', true);
}

function longDesk(b: Builder): void {
  const y = ARCHIVE_Y, p = roomOf('desk'), roof = y + p.high; b.setFrame(0, y, 0);
  // The foot of the stair, and grey light coming down it.
  for (let i = 0; i < 9; i++) b.solid('masonry', AX, 0, 101.2 - i * 0.14, 3.6, 0.18 * (i + 1), 0.16, { tint: 0.8 }); b.box('black', AX, 1.6, 99.98, 3.4, 2.6, 0.04); b.atmosphere.addLight(AX, y + 3.4, 101.6, new Color3(0.6, 0.72, 0.9), 5, 10, false);
  // The long desk. The bell, the book, and a rack of pens in order of size.
  b.solid('planks', DESK.x, 0, DESK.z, 6, 1.05, 1, { tint: 0.62, tile: 1.4 }); b.box('wood', DESK.x, 1.05, DESK.z, 6.3, 0.08, 1.2, { tint: 0.7 }); b.lathe('gold', DESK.x - 1.1, 1.13, DESK.z - 0.2, [[0.001, 0.14], [0.05, 0.13], [0.11, 0.02], [0.12, 0]], 1, 1, { tint: 1 }); b.box('paper', DESK.x + 0.4, 1.13, DESK.z - 0.1, 0.9, 0.08, 0.6, { tint: 1.2 }); for (let i = 0; i < 6; i++) b.beam('wood', [DESK.x + 1.6 + i * 0.12, 1.13, DESK.z], [DESK.x + 1.6 + i * 0.12, 1.3 + i * 0.05, DESK.z + 0.04], 0.02, { tint: 1.3 });
  shelf(b, AX - 7.4, 112.6, 5, Math.PI / 2, 3.2); shelf(b, AX + 7.4, 109, 8, Math.PI / 2, 3.2); bench(b, AX + 4.4, 103.2, 2.4); b.box('cloth', AX, 0.01, 105.6, 2.6, 0.02, 7, { tint: [0.26, 0.06, 0.05], rough: 0.01 });
  // The porters' lodge: two beds, a stove, wet boots in a row.
  bed(b, AX - 18, 104.4); bed(b, AX - 16.4, 104.4); table(b, AX - 11.6, 104, 1.6, 0.9); bench(b, AX - 11.6, 105, 1.4); chest(b, AX - 18, 0, 111.6, Math.PI / 2); brazier(b, AX - 14, 111.8, 0, 0.8); for (let i = 0; i < 6; i++) b.box('leather', AX - 10 - i * 0.3, 0, 112.6, 0.12, 0.3, 0.28, { tint: 0.4 });
  b.setFrame(0, 0, 0); hanging(b, AX - 3, y + 3, 106, roof); hanging(b, AX + 3, y + 3, 113, roof); hanging(b, AX - 13, y + 2.6, 107.6, y + 3.6, 0.4); b.finish('long-desk', true);
}

function reading(b: Builder): void {
  const y = ARCHIVE_Y, p = roomOf('reading'), roof = y + p.high; b.setFrame(0, y, 0);
  for (const s of [-1, 1]) for (const z of [124, 134, 144]) { b.lathe('masonry', AX + s * 10.5, 0, z, [[0.8, 0], [0.8, 0.4], [0.5, 0.7], [0.46, 9], [0.9, 10], [0.9, 11]], 1, 1, { tint: 0.85 }); b.blocker(AX + s * 10.5, 0, z, 1.1, 11, 1.1); }
  // Six tables in two rows, with green-shaded lamps, and one book that somebody has not put back.
  for (const s of [-1, 1]) for (const z of [123, 130, 137]) { table(b, AX + s * 5.2, z, 5, 1.5); for (const q of [-1, 1]) bench(b, AX + s * 5.2, z + q * 1.25, 4.4); b.cylinder('gold', AX + s * 5.2, 0.79, z, 0.08, 0.34, { tint: 0.7 }); b.lathe('cloth', AX + s * 5.2, 1.1, z, [[0.3, 0], [0.12, 0.2]], 1, 1, { tint: [0.1, 0.42, 0.24] }); b.atmosphere.addLight(AX + s * 5.2, y + 1.25, z, new Color3(1, 0.78, 0.45), 6, 9, false); for (let i = 0; i < 3; i++) b.box('paper', AX + s * 5.2 - 1.7 + i * 1.6, 0.79, z + b.between(-0.3, 0.3), 0.34, 0.03, 0.44, { ry: b.random(), tint: 1.1 }); }
  // Shelves round the walls, a gallery above them, and more shelves above that.
  for (const s of [-1, 1]) { for (const z of [121.6, 133.4, 139.6]) shelf(b, AX + s * 16.4, z, 5, Math.PI / 2, 4); b.box('planks', AX + s * 16, 4.4, 134, 2, 0.14, 32, { tint: 0.55 }); for (let z = 119; z < 150; z += 1) b.box('metal', AX + s * 15.05, 4.5, z, 0.04, 0.9, 0.04, { tint: 0.3 }); b.box('wood', AX + s * 15.05, 5.4, 134, 0.08, 0.07, 32, { tint: 0.6 }); b.setFrame(0, y + 4.54, 0); for (const z of [123, 130, 137, 144.6]) shelf(b, AX + s * 16.5, z, 6, Math.PI / 2, 4.4); b.setFrame(0, y, 0); }
  shelf(b, AX - 9, 118.6, 9, 0, 4); shelf(b, AX + 9, 118.6, 9, 0, 4); shelf(b, AX + 10.4, 149.4, 10, 0, 4);
  // The red door's frame, and the brass plate beside the three wheels.
  for (const s of [-1, 1]) b.solid('ancient', AX + s * 2.9, 0, 149.7, 1.2, 4.6, 0.6, { tint: [1.3, 0.5, 0.42] }); b.box('ancient', AX, 4.1, 149.7, 7, 0.8, 0.7, { tint: [1.3, 0.5, 0.42] }); b.cylinder('cloth', AX, 4.5, 149.3, 0.9, 0.1, { rx: Math.PI / 2, tint: RED });
  b.box('wood', AX - 5.6, 0.7, 149.86, 5.6, 1.8, 0.16, { tint: 0.5 }); for (const w of WHEELS) { b.box('gold', w.x, 2.16, 149.74, 0.9, 0.16, 0.04, { tint: 0.8 }); b.beam('gold', [w.x, 2.1, 149.6], [w.x, 1.98, 149.6], 0.05, { tint: 1 }); }
  b.setFrame(0, 0, 0); for (const [x, z] of [[0, 126], [0, 140], [-13, 129], [13, 129], [-13, 141], [13, 141]]) hanging(b, AX + x, y + 5.4, z, roof, 0.6); b.finish('reading-room', true);
}

function sideRooms(b: Builder): void {
  const y = ARCHIVE_Y; b.setFrame(0, y, 0);
  // West: everybody who was ever born in the kingdom, by the year.
  for (const x of [-38, -34, -30, -26]) for (const z of [121.4, 132.6]) shelf(b, AX + x, z, 5, Math.PI / 2); b.solid('planks', AX - 21.4, 0, 121, 1.6, 1.05, 0.8, { tint: 0.6 }); b.box('paper', AX - 21.4, 1.07, 121, 0.9, 0.12, 0.6, { rx: -0.1, tint: 1.15 }); chest(b, AX - 40.6, 0, 134.4, Math.PI / 2 + 0.4);
  // East: the King's orders. A brass rail with five clips along the north wall.
  for (const x of [26, 31, 36]) shelf(b, AX + x, 121.6, 4.6, Math.PI / 2); b.beam('gold', [AX + 22, 2, 135.6], [AX + 38, 2, 135.6], 0.05, { tint: 0.9 }); for (const c of CLIPS) b.box('gold', c.x, 1.84, 135.58, 0.12, 0.16, 0.06, { tint: 1.1 }); b.box('wood', AX + 30, 0.5, 135.85, 17, 1.8, 0.1, { tint: 0.4 }); table(b, AX + 39.6, 128, 1.1, 2.4); b.box('paper', AX + 39.6, 0.8, 128, 0.5, 0.04, 0.7, { tint: 1.1 }); chest(b, AX + 40.6, 0, 120, -Math.PI / 2);
  // North-west: the copyists, who have been copying the same page for some time.
  for (const x of [-34, -28.5, -23]) for (const z of [141.4, 150.4]) { b.solid('planks', AX + x, 0, z, 1.3, 0.95, 0.7, { tint: 0.6 }); b.box('planks', AX + x, 0.95, z, 1.4, 0.06, 0.9, { rx: -0.2, tint: 0.75 }); b.box('paper', AX + x, 1.03, z, 0.6, 0.02, 0.6, { rx: -0.2, tint: 1.2 }); bench(b, AX + x, z - 0.95, 0.9); } chest(b, AX - 37.2, 0, 146, Math.PI / 2); shelf(b, AX - 19, 150.6, 5, Math.PI / 2);
  // North-east: where things are corrected. A long table, a row of small knives, and drawers of thin strips.
  table(b, AX + 27, 146.4, 5, 1.3); b.box('leather', AX + 26, 0.79, 146.4, 1.5, 0.02, 0.7, { tint: 0.4 }); for (let i = 0; i < 6; i++) b.beam('metal', [AX + 25.5 + i * 0.2, 0.82, 146.2], [AX + 25.5 + i * 0.2, 0.82, 146.56 + i * 0.03], 0.02, { tint: 1.2 }); for (let i = 0; i < 9; i++) b.box('paper', AX + 27.4 + b.between(0, 1.6), 0.79, 146.4 + b.between(-0.4, 0.4), 0.5, 0.012, 0.05, { ry: b.random() * 3, tint: 1.2 });
  b.solid('planks', AX + 33.3, 0, 144.4, 1, 1.9, 5, { tint: 0.5 }); for (let r = 0; r < 6; r++) for (let i = 0; i < 8; i++) { b.box('planks', AX + 32.78, 0.12 + r * 0.29, 142.2 + i * 0.62, 0.05, 0.25, 0.56, { tint: 0.7 }); b.ball('gold', AX + 32.74, 0.24 + r * 0.29, 142.2 + i * 0.62, 0.05, 0.05, 0.05, { tint: 0.8 }); } shelf(b, AX + 22, 139, 5, 0);
  b.setFrame(0, 0, 0); for (const [x, z, r] of [[-32, 127, 5.6], [-22, 127, 5.6], [24, 128, 5.6], [34, 129, 5.6], [-31, 146, 4.2], [-24, 146, 4.2], [27, 144.6, 4.2]]) hanging(b, AX + x, y + r - 1.8, z, y + r, 0.4); b.finish('side-rooms', true);
}

function redRoom(b: Builder): void {
  const y = ARCHIVE_Y, p = roomOf('red'), roof = y + p.high; b.setFrame(0, y, 0);
  // Everything that was ever sealed. Red to the roof, and no ladder.
  for (const s of [-1, 1]) for (const z of [156, 162.5, 171.5, 178]) shelf(b, AX + s * 16.4, z, 5.6, Math.PI / 2, 8); for (const s of [-1, 1]) for (const x of [6, 12.4]) shelf(b, AX + s * x, 181.4, 5.4, 0, 8);
  for (const s of [-1, 1]) for (const z of [159.2, 175]) { b.lathe('ancient', AX + s * 12, 0, z, [[0.9, 0], [0.9, 0.4], [0.6, 0.8], [0.55, 10], [1.1, 12]], 1, 1, { tint: [1.2, 0.6, 0.5] }); b.blocker(AX + s * 12, 0, z, 1.3, 12, 1.3); brazier(b, AX + s * 9.4, z, 0, 1.1); }
  b.cylinder('cloth', AX, -0.005, 166, 13, 0.02, { sides: 48, tint: [0.3, 0.04, 0.035] }); b.cylinder('flagstone', AX, 0, 166, 12.4, 0.02, { sides: 48, tint: 0.55 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; b.beam('cloth', [AX + Math.sin(a) * 1.2, 0.025, 164.6 + Math.cos(a) * 1.2], [AX + Math.sin(a) * 3.6, 0.025, 164.6 + Math.cos(a) * 3.6], 0.02, { tint: RED }, 0.4); }
  // Runs of wax down the walls, where seals have been melting for eight hundred years.
  for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1, z = b.between(153, 181), h = b.between(0.6, 2.6); b.cylinder('cloth', AX + s * 16.95, p.high - h, z, 0.12, h, { sides: 6, top: 1.7, tint: RED }); }
  // The closed shelf: one small room, one chair, one box.
  table(b, AX, 191.6, 2.2, 1.1); b.box('wood', AX, 0.8, 191.6, 0.8, 0.3, 0.55, { tint: 0.5 }); b.cylinder('cloth', AX, 1.1, 191.6, 0.26, 0.04, { tint: RED }); bench(b, AX, 193, 1.4); shelf(b, AX - 6.9, 189, 9, Math.PI / 2, 3.4); shelf(b, AX + 6.9, 189, 9, Math.PI / 2, 3.4); chest(b, AX + 4.6, 0, 194, Math.PI);
  b.setFrame(0, 0, 0); hanging(b, AX, y + 5.6, 166, roof, 0.8); hanging(b, AX - 2.6, y + 2.9, 190, y + 4.4, 0.4); b.finish('red-room', true);
}

function doors(b: Builder, scene: Scene, materials: Materials, root: TransformNode): Movable[] {
  const y = ARCHIVE_Y, make = (flag: string, offset: Vector3, x: number, z: number, w: number, h: number, draw: (d: Builder) => void) => { const m = new Movable(scene, root, flag, offset, 2.6), d = new Builder(scene, materials, b.collision, b.atmosphere, m.node); draw(d); d.build(`door-${flag}`, scene, materials, m.node, false); m.closed.push(b.collision.addBox(x, z, w, 0.4, 0, y, y + h)); return m; };
  return [
    make('gw_met', new Vector3(0, -2.4, 0), AX, 117, 4, 2.2, (d) => { for (let i = 0; i < 9; i++) d.box('gold', AX - 1.9 + i * 0.475, y, 117, 0.07, 2, 0.07, { tint: 0.6 }); for (const h of [0.3, 1.9]) d.box('gold', AX, y + h, 117, 4, 0.1, 0.1, { tint: 0.7 }); }),
    make('gw_red_open', new Vector3(0, 3.95, 0), AX, 151, 4.4, 4, (d) => { d.box('wood', AX, y, 151, 4.4, 3.95, 0.3, { tint: [0.9, 0.16, 0.12] }); for (const h of [0.5, 1.9, 3.3]) d.box('metal', AX, y + h, 150.82, 4.4, 0.16, 0.06, { tint: 0.25 }); d.cylinder('cloth', AX, y + 2.1, 150.8, 0.9, 0.1, { rx: Math.PI / 2, tint: [0.7, 0.06, 0.05] }); }),
    make('archivist_fate', new Vector3(0, 2.85, 0), AX, 182.5, 2.6, 2.9, (d) => { d.box('wood', AX, y, 182.5, 2.6, 2.85, 0.24, { tint: 0.45 }); d.box('gold', AX + 0.8, y + 1.1, 182.34, 0.16, 0.24, 0.05, { tint: 0.8 }); }),
  ];
}

/** The wear on the King's seal, as cuts in the wax: how many of the five points of the crown are left on each letter. */
const POINTS = [5, 5, 4, 3, 2];
function letters(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): ArchiveParts['letters'] {
  return CLIPS.map((_c, i) => {
    const node = new TransformNode(`letter-${i}`, scene), l = new Builder(scene, materials, collision, atmosphere, node); node.parent = root;
    l.box('paper', 0, -0.62, 0, 0.5, 0.66, 0.015, { tint: 1.15 - (i * 7 % 5) * 0.05 }); for (let r = 0; r < 5; r++) l.box('black', -0.02, -0.12 - r * 0.07, -0.01, 0.36 - (r % 2) * 0.08, 0.014, 0.004); l.cylinder('cloth', 0, -0.52, -0.02, 0.2, 0.03, { rx: Math.PI / 2, tint: [0.75, 0.05, 0.04] });
    for (let k = 0; k < POINTS[i]; k++) l.box('cloth', -0.06 + k * 0.03, -0.53, -0.04, 0.014, 0.07, 0.01, { tint: [1, 0.2, 0.15] }); l.build(`letter-${i}`, scene, materials, node, false);
    return { put(clip) { node.setEnabled(true); node.position.set(CLIPS[clip].x, ARCHIVE_Y + 1.84, 135.5); }, hold() { node.setEnabled(false); } };
  });
}
function wheels(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): ArchiveParts['wheels'] {
  return WHEELS.map((w, i) => {
    const node = new TransformNode(`wheel-${i}`, scene), l = new Builder(scene, materials, collision, atmosphere, node); node.parent = root; node.position.set(w.x, ARCHIVE_Y + 1.42, 149.62);
    l.cylinder('planks', 0, -0.05, 0, 1.06, 0.1, { rx: Math.PI / 2, sides: 28, tint: 0.8 }); l.cylinder('gold', 0, -0.06, -0.02, 0.24, 0.12, { rx: Math.PI / 2, sides: 16, tint: 0.9 }); for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * Math.PI * 0.4; l.box('paper', Math.cos(a) * 0.36, Math.sin(a) * 0.36 - 0.06, -0.06, 0.3, 0.13, 0.015, { rz: a - Math.PI / 2, tint: 1.1 }); l.beam('gold', [Math.cos(a + 0.63) * 0.1, Math.sin(a + 0.63) * 0.1, -0.06], [Math.cos(a + 0.63) * 0.5, Math.sin(a + 0.63) * 0.5, -0.06], 0.025, { tint: 0.8 }); }
    l.build(`wheel-${i}`, scene, materials, node, false); return { turn(k) { node.rotation.z = -k * Math.PI * 0.4; } };
  });
}
