/**
 * The camp on the south road, as it is seen: the ground, the old sheep wall, the houses that can be entered, the tents and the
 * field in front. Its shape comes from CampShape.ts and its story from data/camp.ts. It is built the first time Chapter Five opens.
 */
import { Color3, Mesh, RawTexture, Texture, TransformNode, VertexData, type PBRMaterial, type Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import { ruin } from './Building';
import { BARN, BOARD, CAMP, campHeight, CART, FIRE, GAPS, HEALER, INN, IRON, KX, PITCHES, STONE, TOLL, WALL_PARTS, WALL_Z, WELL } from './CampShape';
import type { Box, CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from './Noise';
import { barrel, bench, brazier, cart, chest, crate, fence, grave, table, torch } from './Props';
import { CAMP_THINGS, TOY_ARMY } from '../data/dressing';
import { dress } from './Things';
import { Meadow } from './Growth';
import { GrainPlugin, WeatherPlugin } from './Shaders';

type Rgb = [number, number, number];
/** The edges of the ground mesh. */
const AREA = { minX: KX - 110, maxX: KX + 110, minZ: -104, maxZ: 124 };

/** One household's belongings: a bundle while it waits on the cart, and a tent once it has a pitch. */
export interface Household { put(pitch: number): void; hold(): void }
export interface CampParts { root: TransformNode; /** What grows there, which makes way for floors. */ meadow: Meadow; households: Household[]; /** Each stops people while there is a tent on that pitch. */ pitches: Box[]; /** The Marshal's torches, on the north road. */ torches: { node: TransformNode; light: { enabled: boolean } | null } }

export function buildCamp(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): CampParts {
  const root = new TransformNode('camp', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(505);
  ground(scene, materials, root); const meadow = new Meadow(scene, materials, root);
  sheepWall(b); field(b); hedges(b); trees(b, meadow); houses(b); middle(b); tents(b); dress(b, 'camp-things', CAMP_THINGS);
  // Grass wherever it has not been trodden away, and short stubble in the field. None indoors, in the fire or down the well.
  const roofed: [{ x: number; z: number }, number, number][] = [[HEALER, 3.9, 4.9], [BARN, 4.4, 5.9], [INN, 4.4, 6.9], [TOLL, 3.4, 3.9], [WELL, 1.2, 1.2], [CART, 1, 1.6]];
  const open = (x: number, z: number) => !roofed.some(([h, w, d]) => Math.abs(x - h.x) < w && Math.abs(z - h.z) < d) && Math.abs(z - WALL_Z) > 0.6 && Math.hypot(x - TOY_ARMY.x, z - TOY_ARMY.z) > 1.1 && !(x > STONE.minX && x < STONE.maxX && z > STONE.minZ && z < STONE.maxZ);
  const near = { minX: KX - 74, maxX: KX + 74, minZ: -66, maxZ: 90 };
  meadow.grow({ kind: 'turf', area: near, dense: 4.5, size: [0.45, 1.05], seed: 551, height: campHeight, where: (x, z) => { const c = campCover(x, z); return open(x, z) ? (1 - c.bare) ** 2 * (1 - c.field * 0.8) * clamp(c.big * 2.8 - 0.5) * clamp(1.4 - campHeight(x, z) * 0.35) : 0; } })
    .grow({ kind: 'grass', area: near, dense: 0.35, size: [0.6, 1.1], seed: 553, height: campHeight, where: (x, z) => { const c = campCover(x, z); return open(x, z) ? (1 - c.bare) ** 3 * (1 - c.field * 0.9) * clamp(c.big * 4 - 1.7) : 0; } })
    .grow({ kind: 'stubble', area: { minX: KX - 56, maxX: KX + 56, minZ: -56, maxZ: WALL_Z - 1 }, dense: 3.4, size: [0.6, 1.05], tall: 0.9, seed: 552, height: campHeight, where: (x, z) => { const c = campCover(x, z); return open(x, z) ? c.field * (1 - c.bare) * (Math.sin(x * 2.4 + noise(x * 0.1, z * 0.1, 98) * 5) > -0.2 ? 0.8 : 0.1) : 0; } });
  return { root, meadow, households: HOUSE_CLOTHS.map((cloth, i) => household(scene, materials, collision, atmosphere, root, cloth, i)), pitches: PITCHES.map((p) => collision.addBox(p.x, p.z, 2.2, 2.6, 0, 0, 1.8)), torches: torches(scene, materials, collision, atmosphere, root) };
}

/** What the feet of four thousand people have left: bare earth and the old stubble field, each from 0 to 1. The paint and the grass both ask. */
export function campCover(x: number, z: number): { big: number; bare: number; field: number } {
  const big = fbm(x * 0.09, z * 0.09, 3, 95), n = (big - 0.5) * 9;
  const road = step01(4.4, 2.2, Math.abs(x - KX) + (noise(x * 0.5, z * 0.5, 97) - 0.5) * 2), trodden = step01(34, 14, Math.hypot(x - KX, (z - 20) * 0.95) + n) * step01(WALL_Z - 2, WALL_Z + 3, z);
  const paths = Math.max(...GAPS.map((g) => step01(4.5, 1, Math.abs(x - g.x) + n * 0.2) * step01(-30, -20, z) * step01(2, -8, z))), field = step01(WALL_Z + 1, WALL_Z - 1, z) * step01(CAMP.minZ - 14, CAMP.minZ, z) * step01(58, 50, Math.abs(x - KX));
  return { big, bare: clamp(Math.max(road, trodden * 0.92, paths * 0.85)), field };
}

function ground(scene: Scene, materials: Materials, parent: TransformNode): void {
  const step = 2, w = AREA.maxX - AREA.minX, d = AREA.maxZ - AREA.minZ, nx = w / step, nz = d / step, positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = AREA.minX + i * step, z = AREA.minZ + j * step; positions.push(x, campHeight(x, z), z); uvs.push(i / nx, j / nz);
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices;
  const mesh = new Mesh('camp-ground', scene); data.applyToMesh(mesh);
  // Painted: grass on the hills, stubble in the field, and mud wherever four thousand feet have been.
  const W = 1024, H = 1024, pixels = new Uint8Array(W * H * 4);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const x = AREA.minX + (k + 0.5) / W * w, z = AREA.minZ + (j + 0.5) / H * d, fine = 0.84 + noise(x * 2.3, z * 2.3, 96) * 0.32, { big, bare, field } = campCover(x, z);
    const rut = 1 - step01(0.34, 0.08, Math.abs(Math.abs(x - KX - Math.sin(z * 0.07) * 0.5) - 0.82)) * 0.3, furrow = 0.86 + 0.14 * Math.sin(x * 2.4 + noise(x * 0.1, z * 0.1, 98) * 5), grass: Rgb = [lerp(0.19, 0.27, big), lerp(0.22, 0.28, big), lerp(0.11, 0.14, big)], stubble: Rgb = [0.40 * furrow, 0.34 * furrow, 0.20 * furrow], mud: Rgb = [0.25, 0.20, 0.155];
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(lerp(lerp(grass[c], stubble[c], field * 0.8), mud[c], bare) * fine * rut) * 255;
    pixels[i + 3] = (1 - bare) * (1 - field * 0.55) * 255; // For GrainPlugin: how much of this is turf.
  }
  const painted = RawTexture.CreateRGBATexture(pixels, W, H, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); painted.anisotropicFilteringLevel = 8; painted.wrapU = painted.wrapV = Texture.CLAMP_ADDRESSMODE;
  const base = materials.get('dirt'), m = base.clone('camp-paint') as PBRMaterial; m.albedoTexture = painted; m.albedoColor = new Color3(1, 1, 1);
  m.bumpTexture = null; new GrainPlugin(m, painted, AREA, materials.textures('grass'), materials.textures('mud')); m.metallicTexture = null; m.metallic = 0; m.roughness = 0.94; new WeatherPlugin(m, false);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

/** Dry stone, higher than a man can climb with somebody behind him. It has stood here longer than the road. */
function sheepWall(b: Builder): void {
  for (const [from, to] of WALL_PARTS) {
    b.blocker((from + to) / 2, -0.5, WALL_Z, to - from, 3.2, 0.9);
    for (let row = 0; row < 5; row++) for (let x = from + (row % 2 ? 0.1 : 0.45); x < to - 0.2;) { const w = Math.min(to - x, b.between(0.55, 1.05)); b.rock('rock', x + w / 2, 0.2 + row * 0.38, WALL_Z + b.between(-0.05, 0.05), w * 1.12, 0.5, 0.92 - row * 0.07, { tint: b.between(1.2, 1.8), rough: 0.05, tile: 1.8 }); x += w; }
    for (let x = from + 0.2; x < to; x += 0.42) b.rock('rock', x, 2.06, WALL_Z, 0.34, 0.46, 0.62, { ry: b.between(-0.2, 0.2), rz: 0.16, tint: b.between(1.1, 1.6), rough: 0.04, tile: 1.6 });
    b.finish('sheep-wall', true);
  }
  // Where the wall has come down, the fallen stones lie at the sides, clear of the building squares.
  for (const g of GAPS) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.rock('rock', g.x + s * b.between(4.6, 6.2), 0.08, WALL_Z + b.between(0.9, 2.6) * (i % 2 ? 1 : -1), b.between(0.3, 0.6), 0.3, b.between(0.3, 0.5), { ry: b.random() * 6, tint: 1.4 });
  b.finish('fallen-stones', true);
}

function field(b: Builder): void {
  // The Shepherd's Stone, with upright sides for ladders.
  const { minX, maxX, minZ, maxZ, top } = STONE, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2; b.blocker(cx, -2, cz, maxX - minX, top + 2, maxZ - minZ);
  let y0 = -0.5; while (y0 < top) { const h = Math.min(top - y0, b.between(0.5, 1.1)), out = b.between(-0.1, 0.02); b.box('rock', cx, y0, cz, maxX - minX + out, h, maxZ - minZ + out, { tint: b.between(1.6, 2.3), tile: 2.2 }); y0 += h; }
  for (let i = 0; i < 7; i++) b.rock('rock', cx + b.between(-2.6, 2.6), -0.1, minZ - 0.7, b.between(0.8, 1.6), b.between(0.6, 1.4), 1, { ry: b.random() * 6, tint: 1.8, rough: 0.15 });
  chest(b, cx - 1.6, top, cz - 1.4, 0.4); b.beam('wood', [cx + 1.8, top - 0.1, cz - 1.8], [cx + 1.8, top + 2.5, cz - 1.8], 0.08, { tint: 0.7 }); b.box('cloth', cx + 1.38, top + 1.75, cz - 1.8, 0.8, 0.55, 0.04, { tint: [0.6, 0.12, 0.08], rough: 0.05 }); b.blocker(cx + 1.8, top, cz - 1.8, 0.2, 2.4, 0.2);
  b.finish('shepherds-stone', true);
  // A cairn beside the road, a harrow, and a scarecrow that somebody has given a better hat.
  for (let i = 0; i < 6; i++) b.rock('rock', KX + 9 + b.between(-0.06, 0.06), 0.15 + i * 0.28, -33, 1.2 - i * 0.17, 0.36, 1.1 - i * 0.16, { ry: b.random() * 6, tint: 1.6 }); b.blocker(KX + 9, 0, -33, 1, 1.6, 1);
  b.beam('wood', [KX + 21, 0, -28], [KX + 21, 1.9, -28], 0.09, { tint: 0.8 }); b.beam('wood', [KX + 20.2, 1.4, -28], [KX + 21.8, 1.4, -28], 0.07, { tint: 0.8 }); b.box('cloth', KX + 21, 0.7, -28, 0.62, 0.78, 0.26, { tint: [0.35, 0.3, 0.2], rough: 0.05 }); b.ball('thatch', KX + 21, 1.72, -28, 0.3, 0.32, 0.3); b.cylinder('leather', KX + 21, 1.86, -28, 0.58, 0.04, { sides: 12, tint: 0.5 }); b.cylinder('leather', KX + 21, 1.88, -28, 0.3, 0.2, { sides: 10, tint: 0.5 });
  b.setFrame(KX - 14, 0, -36, 0.6); for (let i = -2; i <= 2; i++) b.beam('wood', [i * 0.4, 0.2, -0.8], [i * 0.4, 0.24, 0.8], 0.08, { tint: 0.7 }); for (const z of [-0.7, 0, 0.7]) b.beam('wood', [-0.95, 0.3, z], [0.95, 0.3, z], 0.09, { tint: 0.6 }); b.setFrame(0, 0, 0);
  // The turned earth of an old burying ground, in the corner. It is empty.
  for (let i = 0; i < 5; i++) grave(b, KX + 34 + (i % 3) * 2.8, -36 + Math.floor(i / 3) * 3.4, i);
  b.finish('field', true);
}

function hedges(b: Builder): void {
  // Thorn along the edges of the ground that Kael can walk on.
  const bush = (x: number, z: number) => { const y = campHeight(x, z); b.rock('bark', x, y + 0.5, z, b.between(1.3, 2.1), b.between(1.2, 1.9), b.between(1.2, 1.8), { ry: b.random() * 6, tint: [0.34, 0.42, 0.2], rough: 0.3, tile: 1.2 }); };
  for (let z = CAMP.minZ - 1; z < CAMP.maxZ; z += 1.7) { if (Math.abs(z - WALL_Z) > 1.4) { bush(CAMP.minX - 1.6, z); bush(CAMP.maxX + 1.6, z); } if (Math.round(z) % 9 === 0) b.finish('hedge', true); }
  for (let x = CAMP.minX; x < CAMP.maxX; x += 1.8) if (Math.abs(x - KX) > 5) { bush(x, CAMP.minZ - 1.8); bush(x, CAMP.maxZ + 1.8); }
  b.finish('hedge-ends', true);
}

function trees(b: Builder, meadow: Meadow): void {
  let twigs: { x: number; y: number; z: number; size: number }[] = [];
  const branch = (x: number, y: number, z: number, a: number, up: number, length: number, thick: number, level: number) => {
    const to: Rgb = [x + Math.cos(a) * Math.cos(up) * length, y + Math.sin(up) * length, z + Math.sin(a) * Math.cos(up) * length]; b.beam('bark', [x, y, z], to, thick, { tint: 0.8 }, thick * 0.8);
    if (level < 2) for (let i = 0; i < 4; i++) { const t = 0.5 + i * 0.16; branch(lerp(x, to[0], t), lerp(y, to[1], t), lerp(z, to[2], t), a + i * 1.9 + b.random(), 0.4 + b.random() * 0.5, length * b.between(0.45, 0.62), thick * 0.5, level + 1); }
    else twigs.push({ x: to[0], y: to[1], z: to[2], size: b.between(1.1, 1.7) }, { x: lerp(x, to[0], 0.55), y: lerp(y, to[1], 0.55), z: lerp(z, to[2], 0.55), size: b.between(0.9, 1.4) });
  };
  // An old orchard on the east side, which gives that gap its name, and oaks on the hills.
  for (const [x, z] of [[20, -2], [37, -3], [41, 6], [40, -9], [17, 4], [-44, 14], [-43, 40], [-20, 52], [28, 54], [42, 40], [-54, -10], [56, 12], [-58, 30], [58, -30], [-30, 72], [34, 74], [-56, -40], [20, -58], [-26, -60]]) {
    const y = campHeight(KX + x, z); branch(KX + x, y - 0.3, z, b.random() * 6, 1.4, b.between(2.4, 3.8), 0.3, 0); b.blocker(KX + x, y - 0.5, z, 0.5, 4, 0.5); b.finish('tree', true); b.atmosphere.castShadow([meadow.hang(twigs, Math.round(x * 7 + z))]); twigs = [];
  }
}

function houses(b: Builder): void {
  ruin(b, { id: 'c_healer', x: HEALER.x, z: HEALER.z, faces: 90, width: 9, depth: 7, damage: 0.05, furniture: 'none', smoke: true });
  for (const z of [-2.2, 0]) { b.solid('wood', -3.3, 0.06, z, 1, 0.45, 1.9, { tint: 0.8 }); b.box('cloth', -3.3, 0.5, z, 0.94, 0.14, 1.84, { tint: [0.62, 0.6, 0.55], rough: 0.04 }); }
  table(b, 2.6, -1.6, 1.8, 0.8); for (let i = 0; i < 5; i++) b.cylinder('paper', 2 + i * 0.28, 0.84, -1.6, 0.1, 0.18, { sides: 8, tint: [0.4 + i * 0.1, 0.55, 0.35] }); barrel(b, 3.6, 1.8); b.finish('healer', true);

  ruin(b, { id: 'c_barn', x: BARN.x, z: BARN.z, faces: 90, width: 11, depth: 8, damage: 0.12, furniture: 'none', chimney: false, wall: 3.6 });
  for (const [x, z] of [[-4, -2.6], [-3.4, -1.2], [4, -2.8], [4.2, -1.4]]) b.solid('thatch', x, 0.06, z, 1.3, 0.9, 1, { ry: b.random() * 0.4, tint: 1.2, rough: 0.06 }); b.solid('thatch', -3.8, 0.95, -2.1, 1.3, 0.8, 1, { tint: 1.3, rough: 0.06 });
  crate(b, 1.4, -3.1, 0.8); crate(b, 2.4, -3, 0.6); barrel(b, 0.2, -3.1); chest(b, 4.6, 0.06, 1.6, -Math.PI / 2); b.finish('barn', true);

  ruin(b, { id: 'c_inn', x: INN.x, z: INN.z, faces: 270, width: 13, depth: 8, damage: 0.05, furniture: 'none', smoke: true, wall: 3.1 });
  b.solid('planks', -3, 0.06, -2.4, 4.6, 1.05, 0.6, { tint: 0.7, tile: 1.6 }); b.box('wood', -3, 1.1, -2.4, 4.8, 0.08, 0.8, { tint: 0.9 }); for (let i = 0; i < 4; i++) barrel(b, -5.3 + i * 0.8, -3.4); table(b, 3, 0.6, 1.8, 0.9); bench(b, 3, 1.5, 1.6); bench(b, 3, -0.3, 1.6); table(b, 3.4, -2.6, 1.6, 0.8); bench(b, 0.4, 2.6, 1.8);
  // The sign: a loaf cut in two.
  b.beam('wood', [2.2, 2.7, 4], [2.2, 2.7, 5.2], 0.09, { tint: 0.7 }); b.box('planks', 2.2, 1.9, 4.8, 0.06, 0.66, 0.8, { tint: 1.1 }); for (const s of [-1, 1]) b.ball('thatch', 2.16, 2.23, 4.8 + s * 0.17, 0.1, 0.24, 0.26, { tint: 1.3 });
  chest(b, 5.4, 0.06, -3, -0.4); b.finish('inn', true);

  ruin(b, { id: 'c_toll', x: TOLL.x, z: TOLL.z, faces: 270, width: 7, depth: 6, damage: 0.08, stone: true, furniture: 'none' });
  table(b, -1.6, -1.6, 1.6, 0.8); b.box('paper', -1.6, 0.83, -1.6, 0.5, 0.05, 0.36, { ry: 0.2, tint: 1.1 }); chest(b, 2.4, 0.06, -2, -0.5); crate(b, 2.5, 1.4, 0.7); b.finish('toll', true);
  // The bar across the road, which nobody has lowered for some time.
  b.setFrame(0, 0, 0); b.solid('wood', KX + 5.6, 0, TOLL.z, 0.3, 1.3, 0.3, { tint: 0.7 }); b.beam('wood', [KX + 5.6, 1.1, TOLL.z], [KX + 5.2, 5.4, TOLL.z], 0.14, { tint: 1 }); b.finish('toll-bar', true);
}

function middle(b: Builder): void {
  // The great fire, and the iron beside it.
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; b.rock('rock', FIRE.x + Math.cos(a) * 1.25, 0.12, FIRE.z + Math.sin(a) * 1.25, 0.5, 0.42, 0.42, { ry: a, tint: 1.1 }); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9; b.beam('charred', [FIRE.x + Math.cos(a) * 1, 0.1, FIRE.z + Math.sin(a) * 1], [FIRE.x, 0.85, FIRE.z], 0.17, { tint: 1.8 }); }
  b.blocker(FIRE.x, 0, FIRE.z, 2.5, 0.8, 2.5); b.flame(FIRE.x, 0.35, FIRE.z, 1.7); b.atmosphere.addSmoke(FIRE.x, 1.4, FIRE.z, 1.4);
  for (const [x, z, r] of [[-3, -1, 1.4], [3.2, 2.6, -0.9], [-2.4, 3, 0.7]]) b.setFrame(FIRE.x + x, 0, FIRE.z + z, r), b.solid('bark', 0, 0, 0, 2, 0.42, 0.42, { tint: 0.9, rough: 0.03 }); b.setFrame(0, 0, 0);
  for (const s of [-0.7, 0.7]) b.solid('wood', IRON.x + s, 0, IRON.z, 0.13, 2.1, 0.13, { tint: 0.7 }); b.beam('wood', [IRON.x - 0.9, 2.1, IRON.z], [IRON.x + 0.9, 2.1, IRON.z], 0.13, { tint: 0.7 });
  // A length of iron tyre off a cart wheel, hung on two cords.
  b.beam('cloth', [IRON.x - 0.3, 2.08, IRON.z], [IRON.x - 0.3, 1.5, IRON.z], 0.025); b.beam('cloth', [IRON.x + 0.3, 2.08, IRON.z], [IRON.x + 0.3, 1.5, IRON.z], 0.025); b.beam('metal', [IRON.x - 0.5, 1.42, IRON.z], [IRON.x, 1.3, IRON.z], 0.09, { tint: 0.6 }); b.beam('metal', [IRON.x, 1.3, IRON.z], [IRON.x + 0.5, 1.42, IRON.z], 0.09, { tint: 0.6 });
  // The board.
  for (const s of [-0.75, 0.75]) b.solid('wood', BOARD.x + s, 0, BOARD.z, 0.12, 1.9, 0.12, { tint: 0.8 }); b.box('planks', BOARD.x, 0.95, BOARD.z, 1.6, 0.85, 0.06, { tint: 1.1 }); for (let i = 0; i < 5; i++) b.box('paper', BOARD.x - 0.55 + i * 0.27, 1.05 + (i % 2) * 0.3, BOARD.z - 0.045, 0.2, 0.28, 0.01, { rz: b.between(-0.1, 0.1) });
  // The well.
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; b.box('masonry', WELL.x + Math.cos(a) * 0.85, 0, WELL.z + Math.sin(a) * 0.85, 0.56, 0.85, 0.3, { ry: -a + Math.PI / 2, tint: 1.1 }); } b.box('black', WELL.x, 0.3, WELL.z, 1.3, 0.02, 1.3); b.blocker(WELL.x, 0, WELL.z, 1.9, 0.9, 1.9);
  for (const s of [-1, 1]) b.box('wood', WELL.x + s * 0.95, 0, WELL.z, 0.13, 2, 0.13, { tint: 0.8 }); b.beam('wood', [WELL.x - 1.1, 1.9, WELL.z], [WELL.x + 1.1, 1.9, WELL.z], 0.14, { tint: 0.8 }); b.beam('cloth', [WELL.x, 1.9, WELL.z], [WELL.x, 1, WELL.z], 0.03);
  // The wood-stack, and the cart that the households' bundles are waiting on.
  for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) b.cylinder('bark', KX - 17.2 + i * 0.34 + r * 0.17, 0.02 + r * 0.29, 29.6, 0.32, 0.28, { sides: 7, tint: 0.9 }); b.blocker(KX - 16.2, 0, 29.6, 2.6, 1.2, 1);
  b.setFrame(CART.x, 0, CART.z); cart(b, 0, 0, Math.PI / 2); b.setFrame(0, 0, 0);
  for (const [x, z] of [[-6, -10], [6, -10], [-20, -10], [20, -10], [-5, 40], [5.6, 30]]) torch(b, KX + x, 1.9, z), b.box('wood', KX + x, 0, z, 0.1, 1.9, 0.1, { tint: 0.7 });
  brazier(b, KX + 10, 47.6, 0, 0.8);
  fence(b, KX - 30, 8.6, KX - 30, 13.4, 0.2); barrel(b, KX + 24, 25.4); barrel(b, KX + 24.6, 26.3); crate(b, KX - 8.6, 35.6, 0.7); crate(b, KX - 9.4, 36.2, 0.5);
  b.finish('middle', true);
}

const CLOTHS: Rgb[] = [[0.5, 0.45, 0.36], [0.36, 0.33, 0.27], [0.42, 0.28, 0.2], [0.3, 0.34, 0.33], [0.52, 0.5, 0.45]];
/** A tent over a ridge pole, its open end towards +z. */
function tent(b: { box: Builder['box']; beam: Builder['beam'] }, cloth: Rgb, w = 2.6, h = 1.9, d = 3): void {
  const slope = Math.atan2(h, w / 2), side = Math.hypot(h, w / 2);
  for (const s of [-1, 1]) { b.box('cloth', s * w / 4, h / 2 - side / 2, 0, 0.05, side, d, { rz: s * (Math.PI / 2 - slope), tint: cloth, rough: 0.05, tile: 1.4 }); b.beam('cloth', [s * w / 2, 0.05, d / 2 - 0.1], [s * (w / 2 + 0.6), 0, d / 2 + 0.3], 0.02); b.beam('cloth', [s * w / 2, 0.05, 0.1 - d / 2], [s * (w / 2 + 0.6), 0, -d / 2 - 0.3], 0.02); }
  for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) b.beam('wood', [0, 0, z], [0, h + 0.12, z], 0.07, { tint: 0.8 }); b.beam('wood', [0, h, -d / 2 - 0.1], [0, h, d / 2 + 0.1], 0.06, { tint: 0.8 });
  b.box('cloth', 0.35, 0.02, -0.2, 0.7, 0.12, 1.8, { tint: [0.3, 0.26, 0.24], rough: 0.04 });
}
function tents(b: Builder): void {
  // The camp goes on over the hills to the north and west. The tents that Kael can reach are solid, and the far ones are only drawn.
  const near: [number, number, number][] = [[-15, 38, 2.6], [-22, 41, 2.9], [-29, 37, 2.4], [-12, 46, 2.9], [-33, 47, 2.2], [24, 36, -2.8], [32, 38, -2.4], [38, 33, -2.2], [25, 48, -2.6], [-9, 54, 2.8], [36, 48, -2.6], [-26, 54, 2.6]];
  near.forEach(([x, z, r], i) => { b.setFrame(KX + x, 0, z, r); tent(b, CLOTHS[i % 5]); b.blocker(0, 0, 0, 2.2, 1.8, 2.8); if (i % 3 === 2) b.finish('tents', true); });
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = KX + s * b.between(i < 24 ? 53 : 12, 78), z = i < 24 ? b.between(14, 84) : b.between(72, 104); b.setFrame(x, campHeight(x, z) - 0.1, z, b.random() * 6); tent(b, CLOTHS[i % 5]); if (i % 12 === 11) { b.setFrame(0, 0, 0); b.finish('far-tents', false); } }
  b.setFrame(0, 0, 0); b.finish('far-tents', false);
  for (const [x, z] of [[-60, 40], [62, 34], [-48, 78], [40, 88], [18, 82]]) { const y = campHeight(KX + x, z); b.flame(KX + x, y + 0.1, z, 0.7); b.atmosphere.addSmoke(KX + x, y + 0.6, z, 0.8); }
}

const HOUSE_CLOTHS: Rgb[] = [[0.62, 0.5, 0.5], [0.3, 0.3, 0.24], [0.5, 0.42, 0.24], [0.6, 0.62, 0.62], [0.26, 0.3, 0.42]];
function household(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode, cloth: Rgb, i: number): Household {
  const make = (name: string, draw: (b: Builder) => void) => { const node = new TransformNode(name, scene), b = new Builder(scene, materials, collision, atmosphere, node); node.parent = root; b.random = randomFrom(60 + i); draw(b); atmosphere.castShadow(b.build(name, scene, materials, node, false)); return node; };
  const bundle = make('bundle', (b) => { b.box('cloth', 0, 0, 0, 0.6, 0.36, 0.42, { tint: cloth, rough: 0.05 }); b.beam('leather', [-0.16, 0.38, -0.2], [-0.16, 0.38, 0.2], 0.03); b.beam('leather', [0.16, 0.38, -0.2], [0.16, 0.38, 0.2], 0.03); });
  const pitched = make('household', (b) => tent(b, cloth, 2.8, 2, 3));
  return {
    put(pitch) { const up = pitch >= 0; bundle.setEnabled(!up); pitched.setEnabled(up); bundle.position.set(CART.x - 0.8 + (i % 3) * 0.75, 0.95 + (i > 2 ? 0.34 : 0), CART.z + (i > 2 ? 0.1 : -0.1)); bundle.rotation.y = i * 0.7; if (up) { const p = PITCHES[pitch]; pitched.position.set(p.x, 0, p.z); pitched.rotation.y = Math.PI + Math.atan2(p.x - FIRE.x, p.z - FIRE.z) * 0.6; } },
    hold() { bundle.setEnabled(false); pitched.setEnabled(false); },
  };
}

/** Torches in the hands of men who are too far off to be seen, for the last morning. */
function torches(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): CampParts['torches'] {
  const node = new TransformNode('torches', scene), b = new Builder(scene, materials, collision, atmosphere, node); node.parent = root; b.random = randomFrom(77);
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = KX + s * b.between(1.4, 6), z = 72 + Math.floor(i / 2) * 2.6, y = campHeight(x, z) + 2.1; b.beam('wood', [x, y - 0.6, z], [x, y, z], 0.05, { tint: 0.6 }); atmosphere.addFlame(x, y, z, 0.42, node, false); }
  const light = atmosphere.addFlame(KX, 2.6, 70, 0.4, node).light; b.build('torches', scene, materials, node, false); return { node, light };
}
