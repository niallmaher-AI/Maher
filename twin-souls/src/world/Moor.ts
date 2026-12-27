/**
 * The high moor and the quarry, as they are seen. Their shape comes from MoorShape.ts, the rules of the two puzzles from
 * story/MoorPuzzles.ts, and their story from data/moor.ts. They are built the first time Chapter Seven opens.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, Mesh, RawTexture, Texture, TransformNode, Vector3, VertexData, type PBRMaterial, type Scene } from '@babylonjs/core';
import { BLOCK, FLOWERS, WAY_OVER, WEIGHTS, type Flower, type Pan } from '../story/MoorPuzzles';
import type { Atmosphere } from './Atmosphere';
import { ruin } from './Building';
import { Builder } from './Builder';
import { waterSurface } from './City';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { ACROSS, BALANCE, BOTHY, CAIRN, CLEFT, DOWN, FIRST_CUT, FOLD, GATE_Z, HOOTER, LODGE, MOOR, moorHeight, MOSS, MX, onTrail, PEAT, QUARRY, RING, SISTERS, SMITHY, trailX, TUSSOCK, tussockAt, WAYHOUSE, WEIGHT_SPOTS } from './MoorShape';
import { Movable } from './Movable';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from './Noise';
import { barrel, bed, bench, cart, chest, crate, rubble, table, torch } from './Props';
import { MOOR_THINGS } from '../data/dressing';
import { dress } from './Things';
import { Meadow } from './Growth';
import { GrainPlugin, WeatherPlugin } from './Shaders';

type Rgb = [number, number, number];
const AREA = { minX: MX - 100, maxX: MX + 100, minZ: -110, maxZ: 158 };
const HEATHER: Rgb = [0.95, 0.5, 1.15], GORSE: Rgb = [2.6, 1.9, 0.25], COTTON: Rgb = [2, 2, 1.9], SLATE: Rgb = [0.92, 0.98, 1.08];

export interface MoorParts {
  root: TransformNode; movables: Movable[];
  /** The planks that Gran's people lay over the Moss once somebody has shown them the way. */
  boards: TransformNode;
  /** What each of the twins left behind her on the ground: a line of heather in flower, and a line of frost. */
  trails: { solara: TransformNode; umbra: TransformNode };
  /** Puts the three weights where they are, and leans the beam: from -1, the far pan down, to 1, the near pan down. */
  weigh(at: readonly Pan[], tilt: number): void;
  /** The ring that Eclipse cuts in the floor of the quarry. */
  ring: TransformNode;
}

export function buildMoor(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): MoorParts {
  const root = new TransformNode('moor', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(707);
  ground(scene, materials, root); waterSurface(scene, root, { minX: MOSS.minX - 26, maxX: MOSS.maxX + 26, minZ: MOSS.minZ - 0.6, maxZ: MOSS.maxZ + 0.6 }, 'moss-water').position.y = -0.24;
  edges(b); plants(b); road(b); south(b); moss(b); north(b); cleft(b); quarry(b); houses(b); dress(b, 'moor-things', MOOR_THINGS);
  // Bent grass and heather over the whole moor and the hills round it, and none on the road, in the water or indoors.
  const roofed: [{ x: number; z: number }, number, number][] = [[BOTHY, 4.4, 4.9], [PEAT, 3.9, 4.9], [WAYHOUSE, 4.4, 4.9], [CAIRN, 2, 2.6]], open = (x: number, z: number) => !roofed.some(([h, w, d]) => Math.abs(x - h.x) < w && Math.abs(z - h.z) < d) && !(z > MOSS.minZ - 0.8 && z < MOSS.maxZ + 0.8) && z < 45 && !onTrail(x, z) && !WEIGHT_SPOTS.some((w) => Math.hypot(x - w.x, z - w.z) < 1.2);
  const near = { minX: MX - 66, maxX: MX + 66, minZ: -78, maxZ: 46 };
  new Meadow(scene, materials, root)
    .grow({ kind: 'turf', area: near, dense: 3.6, size: [0.5, 1.15], seed: 771, height: moorHeight, where: (x, z) => { const c = moorCover(x, z); return open(x, z) ? (1 - c.way) ** 2 * (1 - c.rock) * (1 - c.ling * 0.8) * (0.3 + c.big) : 0; } })
    .grow({ kind: 'heather', area: near, dense: 3.4, size: [0.5, 0.95], seed: 772, height: moorHeight, where: (x, z) => { const c = moorCover(x, z); return open(x, z) ? (1 - c.way) ** 2 * (1 - c.rock) * c.ling : 0; } })
    // Reeds, twice as tall, along both sides of the Moss and out in the water, clear of the way over; and a few weeds at the foot of the quarry walls.
    .grow({ kind: 'marram', area: { ...MOSS, minZ: MOSS.minZ - 2, maxZ: MOSS.maxZ + 2 }, dense: 2.4, size: [0.6, 1], tall: 2.1, seed: 773, height: (x, z) => Math.max(drawnHeight(x, z), -0.3), where: (x, z) => { const out = Math.abs(x - MX), bank = Math.min(Math.abs(z - MOSS.minZ), Math.abs(z - MOSS.maxZ)); return out < 8.4 ? 0 : clamp(1.1 - bank * 0.55) * clamp(noise(x * 0.35, z * 0.35, 176) * 3 - 1); } })
    .grow({ kind: 'turf', area: QUARRY, dense: 2.4, size: [0.4, 0.85], seed: 774, height: moorHeight, where: (x, z) => clamp(1.2 - Math.min(x - QUARRY.minX, QUARRY.maxX - x, QUARRY.maxZ - z) * 0.5) * clamp(noise(x * 0.3, z * 0.3, 177) * 3 - 1.2) });
  /** Something that is shown or hidden, or moves, and so has a node of its own. */
  const apart = (name: string, draw: (d: Builder) => void): TransformNode => { const node = new TransformNode(name, scene); node.parent = root; const d = new Builder(scene, materials, collision, atmosphere, node); d.random = randomFrom(name.length * 77); draw(d); d.build(name, scene, materials, node, false); return node; };
  const boards = apart('boards', (d) => { const way = [{ x: tussockAt(WAY_OVER[0].col, 0).x, z: MOSS.minZ - 1.4 }, ...WAY_OVER.map((c) => tussockAt(c.col, c.row)), { x: tussockAt(WAY_OVER[WAY_OVER.length - 1].col, 0).x, z: MOSS.maxZ + 1.4 }]; way.slice(1).forEach((to, i) => { const from = way[i]; for (const s of [-0.2, 0.2]) { const across = Math.abs(to.x - from.x) > 0.1; d.beam('planks', [from.x + (across ? 0 : s), 0.07, from.z + (across ? s : 0)], [to.x + (across ? 0 : s), 0.07, to.z + (across ? s : 0)], 0.36, { tint: d.between(0.7, 0.95) }, 0.06); } }); });
  return { root, boards, trails: { solara: apart('flower-line', (d) => trail(d, 'solara')), umbra: apart('frost-line', (d) => trail(d, 'umbra')) }, movables: [gate(b, scene, materials, root)], weigh: balance(b, apart), ring: apart('ring', eclipseRing) };
}

// --- The ground ---------------------------------------------------------------------------

/** What is drawn. In the Moss the ground lies under the water, and the tussocks stand up out of it. */
function drawnHeight(x: number, z: number): number { const wet = Math.min(z - MOSS.minZ, MOSS.maxZ - z); return wet > 0 && Math.abs(x - MX) < 46 ? -0.8 * step01(0, 1.4, wet) : moorHeight(x, z); }

/** The road, the heather, the wet peat and the slate, each from 0 to 1. The paint and whatever grows there both ask. */
export function moorCover(x: number, z: number): { big: number; way: number; ling: number; peat: number; rock: number } {
  const big = fbm(x * 0.05, z * 0.05, 3, 171), patch = fbm(x * 0.11, z * 0.11, 2, 172), n = (big - 0.5) * 6;
  return { big, way: step01(2.9, 1.2, Math.abs(x - MX) + (noise(x * 0.5, z * 0.5, 174) - 0.5) * 1.8) * (z < MOSS.minZ - 1 || (z > MOSS.maxZ + 1 && z < 56) ? 1 : 0), ling: step01(0.47, 0.6, patch), peat: step01(4.2, 0.4, Math.max(MOSS.minZ - z, z - MOSS.maxZ) + n * 0.4), rock: z > 44 ? step01(44, 48, z + n * 0.4) : step01(9, 16, moorHeight(x, z)) * 0.5 };
}

function ground(scene: Scene, materials: Materials, parent: TransformNode): void {
  const step = 2, w = AREA.maxX - AREA.minX, d = AREA.maxZ - AREA.minZ, nx = w / step, nz = d / step, positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = AREA.minX + i * step, z = AREA.minZ + j * step; positions.push(x, drawnHeight(x, z), z); uvs.push(i / nx, j / nz);
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices;
  const mesh = new Mesh('moor-ground', scene); data.applyToMesh(mesh);
  // Painted: dead grass and heather in great slow patches, a trodden road up the middle, black peat by the water, and slate in the quarry.
  const W = 1024, H = 1024, pixels = new Uint8Array(W * H * 4);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const x = AREA.minX + (k + 0.5) / W * w, z = AREA.minZ + (j + 0.5) / H * d, fine = 0.8 + noise(x * 3.1, z * 3.1, 173) * 0.4, { big, way, ling, peat, rock } = moorCover(x, z);
    const grass: Rgb = [lerp(0.2, 0.3, big), lerp(0.205, 0.285, big), lerp(0.105, 0.15, big)], purple: Rgb = [0.25, 0.165, 0.2], slate: Rgb = [0.235 + big * 0.08, 0.215 + big * 0.075, 0.185 + big * 0.07];
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(lerp(lerp(lerp(lerp(grass[c], purple[c], ling * 0.8), [0.36, 0.31, 0.24][c], way * 0.75), [0.085, 0.07, 0.055][c], peat * 0.85), slate[c], rock) * fine) * 255;
    pixels[i + 3] = (1 - way) * (1 - rock) * (1 - peat) * 255; // For GrainPlugin: how much of this is turf.
  }
  const painted = RawTexture.CreateRGBATexture(pixels, W, H, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); painted.anisotropicFilteringLevel = 8; painted.wrapU = painted.wrapV = Texture.CLAMP_ADDRESSMODE;
  const base = materials.get('dirt'), m = base.clone('moor-paint') as PBRMaterial; m.albedoTexture = painted; m.albedoColor = new Color3(1, 1, 1);
  m.bumpTexture = null; new GrainPlugin(m, painted, AREA, materials.textures('grass'), materials.textures('mud')); m.metallicTexture = null; m.metallic = 0; m.roughness = 0.95; new WeatherPlugin(m, false);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

/** A drystone wall between two points: two courses of odd stones, and a row on edge along the top. Here and there it has come down. */
function drystone(b: Builder, x1: number, z1: number, x2: number, z2: number, high = 1.05, gaps = 0.12): void {
  const long = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(long / 1.15)), ry = -Math.atan2(z2 - z1, x2 - x1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = moorHeight(x, z), down = b.random() < gaps, top = high * (down ? 0.45 : b.between(0.9, 1.06));
    b.box('masonry', x, y - 0.2, z, long / n + 0.03, top + 0.2, 0.5, { ry, tint: b.between(0.62, 0.86), rough: 0.05, tile: 1.4 });
    for (let k = 0; k < 3; k++) { const u = (i + (k + 0.5) / 3) / n; b.rock('rock', lerp(x1, x2, u), y + top + 0.06, lerp(z1, z2, u), 0.2, b.between(0.22, 0.34), 0.46, { ry: ry + b.between(-0.2, 0.2), tint: b.between(1.2, 1.7), rough: 0.05, tile: 1 }); }
    if (down) for (let k = 0; k < 3; k++) b.rock('rock', x + b.between(-0.7, 0.7), y + 0.1, z + b.between(-0.9, 0.9), b.between(0.25, 0.5), 0.26, b.between(0.25, 0.4), { ry: b.random() * 6, tint: 1.4, rough: 0.05, tile: 1 });
  }
}

function edges(b: Builder): void {
  // Old walls along the two sides and the south, so that where Kael has to stop is plain to see.
  for (const s of [-1, 1]) for (const [z0, z1] of [[MOOR.minZ, MOSS.minZ - 0.4], [MOSS.maxZ + 0.4, 44]]) for (let z = z0; z < z1; z += 9) drystone(b, MX + s * 40.6, z, MX + s * (40.6 + noise(z, s, 175) * 0.6), Math.min(z1, z + 9)); b.finish('walls-side', true);
  for (const s of [-1, 1]) drystone(b, MX + s * 3, MOOR.minZ - 0.6, MX + s * 40.6, MOOR.minZ - 0.6); b.finish('walls-south', true);
  // Boulders along the foot of the rock on the north side of the moor, and rock faces standing over them.
  for (let x = MOOR.minX - 2; x < MOOR.maxX + 2; x += 2.6) if (Math.abs(x - MX) > 5) { const size = b.between(1, 2.2); b.rock('rock', x, size * 0.2, MOOR.maxZ + b.between(0.8, 2), size * 1.3, size, size, { ry: b.random() * 6, tint: b.between(1, 1.5), rough: 0.15, tile: 2 }); }
  for (let x = MOOR.minX; x < MOOR.maxX; x += 5.2) if (Math.abs(x - MX) > 7) b.rock('rock', x, b.between(4, 6), MOOR.maxZ + 3.4, 6.6, b.between(10, 13), 4.6, { ry: b.between(-0.2, 0.2), tint: b.between(0.85, 1.15), rough: 0.55, tile: 3.4 }); b.finish('north-face', true);
}

function plants(b: Builder): void {
  const taken = [BOTHY, PEAT, WAYHOUSE, SMITHY, LODGE, SISTERS, FOLD, CAIRN, BALANCE], free = (x: number, z: number) => Math.abs(x - MX) > 2.9 && !(z > MOSS.minZ - 1.2 && z < MOSS.maxZ + 1.2) && !taken.some((h) => Math.hypot(x - h.x, z - h.z) < 6.6);
  for (let i = 0; i < 26; i++) { const x = MX + (i % 2 ? 1 : -1) * b.between(9, 38), z = b.between(-50, 42); if (free(x, z)) gorse(b, x, moorHeight(x, z), z, b.between(0.7, 1.2)); } b.finish('gorse', true);
  // Stones that have come up through the ground, and more on the hills all round.
  for (let i = 0; i < 34; i++) { const x = MX + b.between(-38, 38), z = b.between(-50, 43); if (free(x, z) && Math.abs(x - MX) > 5) b.rock('rock', x, 0.05, z, b.between(0.4, 1), b.between(0.3, 0.6), b.between(0.4, 0.8), { ry: b.random() * 6, tint: b.between(1.1, 1.6), rough: 0.09, tile: 1.2 }); }
  for (let i = 0; i < 44; i++) { const a = b.random() * 6.283, r = b.between(52, 88), x = MX + Math.cos(a) * r, z = -6 + Math.sin(a) * r; if (z > 40) continue; b.rock('rock', x, moorHeight(x, z) + 0.4, z, b.between(1.5, 4), b.between(1.2, 2.6), b.between(1.5, 3.4), { ry: b.random() * 6, tint: b.between(0.9, 1.4), rough: 0.3, tile: 2.6 }); } b.finish('moor-stones', true);
}
function gorse(b: Builder, x: number, y: number, z: number, size: number): void {
  for (let k = 0; k < 5; k++) { const a = k * 1.256 + x, r = k ? 0.42 * size : 0; b.rock('moss', x + Math.cos(a) * r, y + 0.42 * size, z + Math.sin(a) * r, 0.72 * size, (k ? 0.8 : 1.25) * size, 0.72 * size, { ry: a, tint: [0.5, 0.7, 0.35], rough: 0.14, tile: 0.7 }); }
  for (let k = 0; k < 34; k++) { const a = b.random() * 6.283, h = b.random(), r = (0.78 - h * 0.5) * size; b.ball('plaster', x + Math.cos(a) * r, y + (0.2 + h * 0.85) * size, z + Math.sin(a) * r, 0.1, 0.1, 0.1, { tint: GORSE }); }
}

function road(b: Builder): void {
  // The cairn at the bottom of the road, where Hesper waits with the cart. It has a sheep on the side of it.
  for (let i = 0; i < 16; i++) { const h = i / 16; b.rock('rock', CAIRN.x + 2.3 + Math.cos(i * 2.4) * 0.6 * (1 - h), h * 1.5 + 0.1, CAIRN.z - 1.5 + Math.sin(i * 2.4) * 0.6 * (1 - h), 0.7 - h * 0.35, 0.3, 0.6 - h * 0.3, { ry: i, tint: b.between(1.2, 1.7), rough: 0.05, tile: 1 }); } b.blocker(CAIRN.x + 2.3, 0, CAIRN.z - 1.5, 1.3, 1.5, 1.3);
  cart(b, CAIRN.x + 1.6, CAIRN.z + 1.9, 0.1); b.setFrame(0, 0, 0); b.finish('hesper-cart', true);
  // Posts to follow in the snow, each with a rag on it.
  for (const [z, s] of [[-39, 1], [-25, -1], [-13, 1], [12, -1], [24, 1], [36, -1]]) { const x = MX + s * 3.4; b.solid('wood', x, 0, z, 0.16, 2.1, 0.16, { tint: 0.75 }); b.box('cloth', x + 0.2, 1.75, z, 0.4, 0.22, 0.02, { tint: [0.7, 0.16, 0.1] }); } b.finish('way-posts', true);
}

function south(b: Builder): void {
  // The fold: a ring of wall with one gap, on the side towards the bothy.
  const n = 14; for (let i = 0; i < n; i++) { if (i === 10 || i === 11) continue; const a = i / n * 6.283, c = (i + 1) / n * 6.283, r = 3.5; drystone(b, FOLD.x + Math.cos(a) * r, FOLD.z + Math.sin(a) * r, FOLD.x + Math.cos(c) * r, FOLD.z + Math.sin(c) * r, 1.15, 0.05); const m = (a + c) / 2; b.blocker(FOLD.x + Math.cos(m) * r * 0.975, 0, FOLD.z + Math.sin(m) * r * 0.975, 1.7, 1.2, 0.5, -(m + Math.PI / 2)); }
  for (let k = 0; k < 3; k++) { const x = FOLD.x + [-1.2, 0.8, 0.2][k], z = FOLD.z + [0.4, 1.2, -1.2][k]; sheep(b, x, z, k * 2.1); } b.finish('fold', true);
  // Turves cut and stacked to dry, beside the peat house.
  for (let s = 0; s < 3; s++) for (let y = 0; y < 5; y++) for (let i = 0; i < 6 - y; i++) b.box('charred', PEAT.x - 5 + s * 1.9 + (i - (5 - y) / 2) * 0.3, y * 0.15, PEAT.z + 6.6 + (s % 2) * 0.7, 0.27, 0.14, 0.5, { ry: b.between(-0.08, 0.08), tint: b.between(1.3, 1.9), rough: 0.02 }); for (let s = 0; s < 3; s++) b.blocker(PEAT.x - 5 + s * 1.9, 0, PEAT.z + 6.6 + (s % 2) * 0.7, 1.7, 0.8, 0.6); b.finish('peat-stacks', true);
}
function sheep(b: Builder, x: number, z: number, ry: number): void {
  b.setFrame(x, 0, z, ry); b.rock('plaster', 0, 0.62, 0, 0.62, 0.62, 1.02, { tint: [1.35, 1.3, 1.15], rough: 0.05, tile: 0.8 }); b.ball('black', 0, 0.78, 0.6, 0.22, 0.26, 0.36, { tint: 3 }); for (const s of [-1, 1]) { b.beam('black', [s * 0.1, 0.84, 0.52], [s * 0.24, 0.8, 0.5], 0.06, { tint: 3 }); for (const e of [-0.3, 0.3]) b.beam('black', [s * 0.17, 0.4, e], [s * 0.17, 0, e], 0.07, { tint: 2.6 }); } b.blocker(0, 0, 0.1, 0.6, 1, 1.2); b.setFrame(0, 0, 0);
}

// --- The Moss -----------------------------------------------------------------------------

/** Every tussock is a low mound with one kind of plant on it, and the three can be told apart by their shapes as well as their colours. */
const PLANT: Record<Flower, (b: Builder, x: number, z: number) => void> = {
  /** Tall, dark and prickly, with yellow all over it. It stands to one side, so that there is room for a foot. */
  gorse: (b, x, z) => { for (const [ox, oz] of [[-0.72, 0.6], [0.74, 0.56], [-0.7, -0.62]]) { b.rock('moss', x + ox, 0.36, z + oz, 0.5, 0.86, 0.5, { ry: x * 3 + ox, tint: [0.42, 0.62, 0.3], rough: 0.1, tile: 0.6 }); for (let k = 0; k < 15; k++) { const a = b.random() * 6.283, h = b.random(); b.ball('plaster', x + ox + Math.cos(a) * (0.29 - h * 0.14), 0.16 + h * 0.66, z + oz + Math.sin(a) * (0.29 - h * 0.14), 0.12, 0.12, 0.12, { tint: GORSE }); } } },
  /** Low, and round, and purple. */
  heather: (b, x, z) => { for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, r = b.between(0.72, 0.92); b.rock('moss', x + Math.cos(a) * r, 0.13, z + Math.sin(a) * r, 0.44, 0.34, 0.44, { ry: a, tint: [1.25, 0.62, 1.6], rough: 0.07, tile: 0.5 }); for (let j = 0; j < 4; j++) b.beam('cloth', [x + Math.cos(a) * r, 0.2, z + Math.sin(a) * r], [x + Math.cos(a) * r + b.between(-0.18, 0.18), b.between(0.34, 0.46), z + Math.sin(a) * r + b.between(-0.18, 0.18)], 0.035, { tint: HEATHER }); } },
  /** Thin stalks, each with a ball of white on the end. */
  cotton: (b, x, z) => { for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283 + 0.2, r = b.between(0.6, 0.95), h = b.between(0.45, 0.78), tx = x + Math.cos(a) * r + 0.1, tz = z + Math.sin(a) * r; b.beam('moss', [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], [tx, h, tz], 0.018, { tint: [1.3, 1.5, 0.8] }); b.ball('plaster', tx + 0.03, h + 0.04, tz, 0.15, 0.13, 0.15, { tint: COTTON }); } },
};
function moss(b: Builder): void {
  for (let row = 0; row < DOWN; row++) for (let col = 0; col < ACROSS; col++) { const { x, z } = tussockAt(col, row); b.rock('moss', x, -0.34, z, TUSSOCK * 0.94, 0.72, TUSSOCK * 0.94, { ry: b.random() * 6, tint: [0.8, 0.85, 0.5], rough: 0.05, tile: 0.9 }); }
  b.finish('tussocks', true); for (let row = 0; row < DOWN; row++) { for (let col = 0; col < ACROSS; col++) { const { x, z } = tussockAt(col, row); PLANT[FLOWERS[row][col]](b, x, z); } b.finish(`moss-row-${row}`, false); }
  // Everywhere else, only black water, and reeds, and one or two things that nobody has been able to get back.
  for (let i = 0; i < 90; i++) { const x = MX + (i % 2 ? 1 : -1) * b.between(7.6, 44), z = b.between(MOSS.minZ + 0.6, MOSS.maxZ - 0.6); if (i % 3 === 0) b.rock('moss', x, -0.32, z, b.between(0.6, 1.6), 0.4, b.between(0.6, 1.6), { ry: b.random() * 6, tint: [0.65, 0.7, 0.42], rough: 0.05, tile: 0.9 }); for (let k = 0; k < 7; k++) b.beam('moss', [x + b.between(-0.3, 0.3), -0.3, z + b.between(-0.3, 0.3)], [x + b.between(-0.5, 0.5), b.between(0.3, 0.9), z + b.between(-0.4, 0.4)], 0.022, { tint: [1.2, 1.15, 0.6] }); } b.finish('reeds', false);
  b.setFrame(MX + 13, -0.3, -2, 0.5, ); b.beam('wood', [-0.9, 0.1, 0], [0.9, 0.9, 0.2], 0.12, { tint: 0.5 }); b.beam('wood', [0.5, 0.72, -0.5], [0.5, 0.72, 0.9], 0.1, { tint: 0.5 }); b.setFrame(0, 0, 0); b.finish('lost-cart', false);
  // The stone with the rhyme on it. It leans, as it says.
  b.beam('ancient', [MX - 3.6, -0.3, MOSS.minZ - 2.2], [MX - 3.9, 1.7, MOSS.minZ - 2.3], 0.26, { tint: 1.1 }, 0.9); b.blocker(MX - 3.7, 0, MOSS.minZ - 2.2, 0.9, 1.7, 0.5); for (let i = 0; i < 5; i++) b.box('black', MX - 3.68 - i * 0.03, 0.62 + i * 0.18, MOSS.minZ - 2.4, 0.5, 0.03, 0.02, { tint: 2 }); b.finish('rhyme-stone', true);
}

/** Solara's way over the moor is in flower. Umbra's is in frost, with bare feet in it. */
function trail(d: Builder, who: 'solara' | 'umbra'): void {
  const side = who === 'solara' ? -1 : 1;
  for (let z = -46; z < 43; z += 0.62) {
    if (z > MOSS.minZ - 0.6 && z < MOSS.maxZ + 0.6) continue; const x = trailX(side, z), y = moorHeight(x, z);
    if (who === 'solara') { for (let k = 0; k < 6; k++) d.ball('cloth', x + d.between(-0.42, 0.42), y + d.between(0.06, 0.26), z + d.between(-0.32, 0.32), 0.09, 0.13, 0.09, { tint: [0.85, 0.36, 0.8] }); if (d.random() < 0.3) d.ball('plaster', x + d.between(-0.4, 0.4), y + 0.32, z, 0.1, 0.1, 0.1, { tint: GORSE }); }
    else { d.ball('plaster', x + d.between(-0.2, 0.2), y + 0.005, z, 0.95, 0.045, 0.8, { ry: d.random() * 3, tint: [1.7, 1.85, 2.1] }); const foot = Math.round(z / 0.62) % 2 ? 0.11 : -0.11; d.ball('dirt', x + foot, y + 0.028, z, 0.1, 0.02, 0.24, { tint: 0.4 }); }
  }
}

// --- The high moor, and the gate ------------------------------------------------------------

function north(b: Builder): void {
  // The Sisters. Each is holding the other one up.
  const { x, z } = SISTERS; for (const s of [-1, 1]) { b.beam('rock', [x + s * 1.25, -0.5, z], [x + s * 0.3, 3.7 + (s > 0 ? 0.35 : 0), z + s * 0.1], 0.62, { tint: s > 0 ? 1 : 1.5, rough: 0.09, tile: 1.6 }, 1.15); b.blocker(x + s * 1.1, 0, z, 0.9, 2.2, 1.15); } for (let i = 0; i < 12; i++) { const a = b.random() * 6.283; b.rock('rock', x + Math.cos(a) * 1.9, 0.04, z + Math.sin(a) * 1.4, 0.22, 0.16, 0.2, { ry: a, tint: 1.6, rough: 0.04, tile: 0.8 }); } b.finish('sisters', true);
}
/** The slab, and the sides of the cleft that it hangs in. */
function gate(b: Builder, scene: Scene, materials: Materials, root: TransformNode): Movable {
  const m = new Movable(scene, root, 'mq_gate_open', new Vector3(0, 4.7, 0), 5), d = new Builder(scene, materials, b.collision, b.atmosphere, m.node);
  d.box('ancient', MX, -0.1, GATE_Z, 6.3, 5, 0.6, { tint: 0.95, tile: 3, rough: 0.02 }); for (const s of [-1, 1]) { d.box('ancient', MX + s * 1.1, 0.5, GATE_Z - 0.34, 0.75, 1.75, 0.1, { tint: 0.6, tile: 2 }); d.ball('ancient', MX + s * 1.1, 2.62, GATE_Z - 0.34, 0.6, 0.62, 0.16, { tint: 0.6 }); } d.box('ancient', MX, 1.15, GATE_Z - 0.36, 1.3, 0.2, 0.1, { tint: 0.6 }); d.cylinder('metal', MX - 2.2, 3.9, GATE_Z - 0.4, 0.5, 0.12, { rx: Math.PI / 2, tint: 0.4 });
  d.build('gate-slab', scene, materials, m.node, false); m.closed.push(b.collision.addBox(MX, GATE_Z, 6.6, 0.8, 0, -0.5, 5)); return m;
}
function face(b: Builder, x: number, z: number, w: number, high: number, ry: number): void { // One bay of quarried rock: flat, with the marks of the drills down it, and a ledge.
  const s = Math.sin(ry), c = Math.cos(ry), at = (o: number, f: number): [number, number] => [x + o * c + f * s, z - o * s + f * c], ledge = high * b.between(0.42, 0.6), [lx, lz] = at(0, 0.35);
  b.box('rock', lx, -0.4, lz, w + 0.05, ledge + 0.4, 1.4, { ry, tint: [SLATE[0] * b.between(0.95, 1.2), SLATE[1] * b.between(0.95, 1.2), SLATE[2] * b.between(0.95, 1.2)], rough: 0.07, tile: 3.2 }); const [hx, hz] = at(0, -0.35); b.box('rock', hx, ledge - 0.1, hz, w + 0.05, high - ledge, 1.4, { ry, tint: [SLATE[0], SLATE[1], SLATE[2]], rough: 0.1, tile: 3.2 });
  for (let i = 0; i < Math.floor(w / 0.8); i++) { const [mx, mz] = at(-w / 2 + 0.4 + i * 0.8, 1.06); b.box('black', mx, b.between(0.2, 0.7), mz, 0.05, ledge - b.between(0.8, 1.4), 0.03, { ry, tint: 3 }); }
}
function cleft(b: Builder): void {
  for (const s of [-1, 1]) { for (let z = CLEFT.minZ; z < CLEFT.maxZ; z += 3) face(b, CLEFT.minX + 3 + s * 4.3, z + 0.6, 3.1, 8, -s * Math.PI / 2); b.blocker(MX + s * 4.4, 0, 50, 2, 9, 11); }
  // The lip of the quarry, right across the north of the moor, with no way in behind the rocks beside the gate.
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) face(b, MX + s * (7.4 + i * 5), 47.4, 5, b.between(8.4, 10), Math.PI); b.blocker(MX + s * 24, 0, 47.2, 40, 9, 2); } b.finish('quarry-lip', true);
}

/** The beam and its two pans, and the three loose weights. Returns the function that puts them where they belong. */
function balance(b: Builder, apart: (name: string, draw: (d: Builder) => void) => TransformNode): MoorParts['weigh'] {
  const { x, z } = BALANCE, HIGH = 2.6, ARM = 2.1, DROP = 1.75;
  for (const s of [-0.35, 0.35]) b.beam('wood', [x - 0.0, 0, z + s * 1.6], [x, HIGH + 0.1, z + s * 0.3], 0.2, { tint: 0.6 }); b.box('masonry', x, -0.1, z, 1.3, 0.25, 1.6, { tint: 0.8 }); b.blocker(x, 0, z, 0.8, 2.6, 1.3); b.beam('metal', [x + 1.6, HIGH + 0.4, z], [MX - 3, 5.4, GATE_Z - 0.6], 0.05, { tint: 0.4 }); b.box('planks', x - 0.02, 0.7, z - 0.68, 0.9, 0.55, 0.06, { tint: 0.9 }); b.finish('balance-post', true);
  const beam = apart('beam', (d) => { d.box('wood', 0, -0.11, 0, ARM * 2 + 0.3, 0.22, 0.2, { tint: 0.8 }); d.cylinder('metal', 0, -0.13, 0, 0.42, 0.26, { rx: Math.PI / 2, tint: 0.4 }); }); beam.position.set(x, HIGH, z);
  const pan = (name: string, extra: (d: Builder) => void) => apart(name, (d) => { for (const [ox, oz] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) d.beam('metal', [0, 0, 0], [ox, -DROP, oz], 0.03, { tint: 0.5 }); d.box('planks', 0, -DROP - 0.06, 0, 1.5, 0.1, 1.2, { tint: 0.7 }); for (const e of [-1, 1]) d.box('metal', e * 0.75, -DROP - 0.07, 0, 0.05, 0.16, 1.22, { tint: 0.4 }); extra(d); });
  const far = pan('pan-far', () => {}), near = pan('pan-near', (d) => { d.box('rock', 0, -DROP + 0.04, 0.12, 0.62, 0.62, 0.62, { tint: 1.1, rough: 0.02 }); cuts(d, BLOCK, 0, -DROP + 0.4, -0.2); });
  const weights = WEIGHTS.map((w, i) => { const size = [0.56, 0.42, 0.3][i]; return apart(`weight-${w}`, (d) => { d.box('masonry', 0, 0, 0, size, size, size, { tint: 0.95, rough: 0.015 }); d.beam('metal', [-size * 0.2, size, 0], [size * 0.2, size, 0], 0.04, { tint: 0.4 }); d.beam('metal', [-size * 0.2, size + 0.1, 0], [size * 0.2, size + 0.1, 0], 0.04, { tint: 0.4 }); cuts(d, w, 0, size * 0.55, -size / 2 - 0.01); }); });
  return (at, tilt) => {
    const a = tilt * 0.17; beam.rotation.z = -a; far.position.set(x - Math.cos(a) * ARM, HIGH + Math.sin(a) * ARM, z); near.position.set(x + Math.cos(a) * ARM, HIGH - Math.sin(a) * ARM, z);
    weights.forEach((n, i) => { const p = at[i]; if (p === 'grass') { n.position.set(WEIGHT_SPOTS[i].x, 0, WEIGHT_SPOTS[i].z); return; } const on = p === 'far' ? far : near, spread = p === 'far' ? [-0.38, 0.26, 0.6][i] : [-0.5, 0.5, 0.52][i]; n.position.set(on.position.x + spread, on.position.y - DROP + 0.04, z + (p === 'near' ? -0.34 : 0)); });
  };
}
/** The weight of a stone, as cuts in its face: a long one for five, and a short one for one. */
function cuts(d: Builder, n: number, x: number, y: number, z: number): void { const fives = Math.floor(n / 5), all = fives + n % 5; for (let i = 0; i < all; i++) d.box('black', x + (i - (all - 1) / 2) * 0.075, y - (i < fives ? 0.12 : 0.06), z, 0.028, i < fives ? 0.24 : 0.12, 0.02, { tint: 1.5 }); }

// --- The quarry -------------------------------------------------------------------------------

/** One of the half-made people: a block with shoulders, the beginnings of a head, and no feet. */
function halfMade(b: Builder, x: number, z: number, ry: number, k: number): void {
  b.setFrame(x, 0, z, ry); const h = b.between(0.92, 1.18), t = b.between(0.95, 1.3); b.rock('rock', 0, 0.45 * h, -0.1, 0.95, 1.1 * h, 0.8, { ry: k, tint: t, rough: 0.09, tile: 1.3 }); b.box('rock', 0, 0.8 * h, 0, 0.62, 0.72 * h, 0.42, { tint: t, rough: 0.05, tile: 1.3 }); b.ball('rock', 0, 1.72 * h, 0.03, 0.3, 0.38, 0.32, { tint: t });
  if (k % 3) b.beam('rock', [0.32, 1.42 * h, 0], [0.42, 0.95 * h, 0.22], 0.16, { tint: t }, 0.18); if (k % 2) b.beam('rock', [-0.32, 1.42 * h, 0], [-0.36, 1.1 * h, 0.4], 0.16, { tint: t }, 0.18); b.blocker(0, 0, 0, 0.9, 1.9, 0.8); b.setFrame(0, 0, 0);
}
function quarry(b: Builder): void {
  const { minX, maxX, minZ, maxZ } = QUARRY, HIGH = 13;
  for (const s of [-1, 1]) { const x = s < 0 ? minX - 1.3 : maxX + 1.3; for (let z = minZ; z < maxZ; z += 5) face(b, x, z + 2.5, 5, HIGH, -s * Math.PI / 2); b.blocker(x + s * 0.4, 0, (minZ + maxZ) / 2, 2, HIGH, maxZ - minZ + 4); b.finish(`quarry-side-${s}`, true); }
  for (let x = minX; x < maxX; x += 5) { if (Math.abs(x + 2.5 - MX) > 4.6) face(b, x + 2.5, minZ - 1.2, 5, HIGH, 0); face(b, x + 2.5, maxZ + 1.5, 5, HIGH, Math.PI); } b.blocker(MX, 0, maxZ + 1.9, maxX - minX, HIGH, 2); for (const s of [-1, 1]) b.blocker(MX + s * 14.6, 0, minZ - 1.6, 21, HIGH, 2); b.finish('quarry-ends', true);
  // The First Cut: two gaps side by side, a step before them that is worn in the middle, and a draught.
  for (const s of [-1, 1]) { b.box('black', FIRST_CUT.x + s * 0.72, 0.18, FIRST_CUT.z + 0.02, 0.62, 1.72, 0.1, { tint: 0.3 }); for (const e of [-1, 1]) b.box('ancient', FIRST_CUT.x + s * 0.72 + e * 0.36, 0.1, FIRST_CUT.z - 0.04, 0.1, 1.86, 0.18, { tint: 0.85 }); b.box('ancient', FIRST_CUT.x + s * 0.72, 1.92, FIRST_CUT.z - 0.04, 0.84, 0.12, 0.18, { tint: 0.85 }); } b.box('ancient', FIRST_CUT.x, -0.12, FIRST_CUT.z - 0.7, 4, 0.24, 1.2, { tint: 1.1, tile: 2 }); b.ball('ancient', FIRST_CUT.x, 0.1, FIRST_CUT.z - 0.9, 1.4, 0.06, 0.8, { tint: 0.7 }); b.finish('first-cut', true);
  // The half-made people, all along the walls. None of them is in the middle of the north face.
  let k = 0; for (const z of [59, 73.5, 78, 83, 88, 93]) for (const s of [-1, 1]) { if (z < 74 && z > 60) continue; halfMade(b, MX + s * (24.1 - (k % 3) * 0.25), z + (k % 2) * 0.8, -s * Math.PI / 2 + b.between(-0.3, 0.3), k++); } for (const x of [-19, -14.5, -10, -6, 6.2, 10.4, 15, 20]) halfMade(b, MX + x, 98.7 - (k % 3) * 0.3, Math.PI + b.between(-0.3, 0.3), k++); b.finish('half-made', true);
  // Blocks that were cut and never fetched, a crane, the sledge, and chips everywhere.
  for (const [x, z, w, h, d] of [[-21, 77, 1.8, 1.2, 1.2], [-19.6, 79.4, 1.4, 0.9, 1.1], [-20.6, 77.2, 1.1, 2.1, 0.9], [20.6, 92, 1.7, 1.1, 1.3], [18.2, 94.4, 1.2, 0.8, 1.6], [9, 57.6, 1.6, 1, 1.2]]) b.solid('rock', MX + x, h > 2 ? 1.2 : 0, z, w, h > 2 ? 0.9 : h, d, { ry: b.between(-0.3, 0.3), tint: [SLATE[0] * 1.25, SLATE[1] * 1.25, SLATE[2] * 1.25], rough: 0.02, tile: 2 });
  b.setFrame(MX + 19.4, 0, 86, 0.3); for (const s of [-0.55, 0.55]) b.beam('wood', [s, 0.14, -1.5], [s, 0.14, 1.5], 0.18, { tint: 0.7 }); for (let i = 0; i < 6; i++) b.box('planks', 0, 0.24, -1.2 + i * 0.48, 1.4, 0.07, 0.4, { tint: 0.6 }); b.box('rock', 0.1, 0.32, 0.2, 0.9, 0.7, 1.2, { tint: 1.25, rough: 0.02 }); b.blocker(0, 0, 0, 1.4, 1, 3); b.setFrame(0, 0, 0);
  b.beam('wood', [MX - 13, 0, 88], [MX - 13, 5.2, 88], 0.34, { tint: 0.55 }); b.beam('wood', [MX - 13, 4.7, 88], [MX - 9, 6, 86.4], 0.24, { tint: 0.55 }); b.beam('wood', [MX - 13, 2.2, 88], [MX - 10.8, 5.3, 87.1], 0.16, { tint: 0.55 }); b.beam('metal', [MX - 9, 6, 86.4], [MX - 9, 1.3, 86.4], 0.04, { tint: 0.4 }); b.box('rock', MX - 9, 0.7, 86.4, 0.9, 0.6, 0.7, { tint: 1.2, rough: 0.02 }); b.blocker(MX - 13, 0, 88, 0.5, 5, 0.5); b.blocker(MX - 9, 0.6, 86.4, 0.9, 0.8, 0.7); b.finish('quarry-works', true);
  for (let i = 0; i < 150; i++) { const x = MX + b.between(-23.5, 23.5), z = b.between(57, 98); if (Math.hypot(x - RING.x, z - RING.z) < 5 || Math.abs(x - MX) < 1.6) continue; b.rock('rock', x, 0.02, z, b.between(0.12, 0.4), b.between(0.06, 0.2), b.between(0.12, 0.34), { ry: b.random() * 6, tint: b.between(1, 1.5), rough: 0.03, tile: 0.8 }); } b.finish('chips', false);
  // The bell on its post.
  const { x, z } = HOOTER; b.solid('wood', x, 0, z, 0.26, 3.5, 0.26, { tint: 0.6 }); b.beam('wood', [x, 3.4, z], [x - 1, 3.4, z], 0.18, { tint: 0.6 }); b.beam('wood', [x, 2.7, z], [x - 0.6, 3.35, z], 0.12, { tint: 0.6 }); b.lathe('metal', x - 0.86, 2.66, z, [[0.3, 0], [0.26, 0.1], [0.2, 0.34], [0.12, 0.48], [0.02, 0.52]], 1, 1, { tint: [0.5, 0.85, 0.7] }); b.ball('metal', x - 0.86, 2.62, z, 0.1, 0.14, 0.1, { tint: 0.4 }); b.finish('hooter', true);
  for (const [tx, tz] of [[-3.6, 57.4], [3.6, 57.4], [-5, 97.6], [5, 97.6]]) { b.box('wood', MX + tx, 0, tz, 0.1, 1.9, 0.1, { tint: 0.6 }); torch(b, MX + tx, 1.9, tz); } b.finish('quarry-torches', true);
}
/** Thirty feet across, and every stone inside it cut clean through. */
function eclipseRing(d: Builder): void {
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, r = 4.6; d.box('black', RING.x + Math.cos(a) * r, 0.005, RING.z + Math.sin(a) * r, 0.47, 0.02, 0.13, { ry: -a + Math.PI / 2, tint: 1.4 }); d.box('gold', RING.x + Math.cos(a) * (r - 0.16), 0.006, RING.z + Math.sin(a) * (r - 0.16), 0.45, 0.014, 0.03, { ry: -a + Math.PI / 2, tint: 1 }); }
}

// --- The houses ----------------------------------------------------------------------------------

function houses(b: Builder): void {
  // The bothy: one room, a fire that has not gone out since anybody can remember, and Gran's chair.
  ruin(b, { id: 'mq_bothy', x: BOTHY.x, z: BOTHY.z, faces: 90, width: 9, depth: 8, damage: 0.02, stone: true, furniture: 'none', smoke: true });
  bed(b, 3.4, 0.6); chest(b, -3.3, 0.06, -2.4, 0.9); table(b, -2.8, 1.6, 1.2, 0.8); b.cylinder('plaster', -2.8, 0.8, 1.6, 0.16, 0.12, { tint: 1.3 }); b.box('cloth', 0, 0.07, 1.6, 2.2, 0.02, 1.4, { tint: [0.5, 0.22, 0.18], rough: 0.01 });
  b.box('wood', -1.5, 0.3, 0.6, 0.56, 0.06, 0.52, { tint: 0.7 }); b.box('wood', -1.5, 0.3, 0.36, 0.56, 0.9, 0.06, { tint: 0.7 }); for (const [ox, oz] of [[-1.74, 0.38], [-1.26, 0.38], [-1.74, 0.82], [-1.26, 0.82]]) b.box('wood', ox, 0.06, oz, 0.06, 0.26, 0.06); for (let i = 0; i < 7; i++) b.box('plaster', 2.2, 0.8 + i * 0.13, -3.8, 0.22, 0.02, 0.02, { tint: 1.7 }); b.flame(0, 0.2, -3.1, 0.55); for (let i = 0; i < 4; i++) b.ball('cloth', -0.7 - i * 0.16, 0.14, 1.1 + (i % 2) * 0.16, 0.17, 0.17, 0.17, { tint: ([[0.8, 0.6, 0.2], [0.35, 0.3, 0.6], [0.7, 0.25, 0.2], [0.8, 0.75, 0.6]] as Rgb[])[i] }); b.finish('bothy', true);

  ruin(b, { id: 'mq_peat', x: PEAT.x, z: PEAT.z, faces: 270, width: 9, depth: 7, damage: 0.18, stone: true, furniture: 'none', chimney: false });
  for (let y = 0; y < 7; y++) for (let i = 0; i < 8; i++) b.box('charred', -3.7, 0.06 + y * 0.17, -2 + i * 0.4 + (y % 2) * 0.12, 0.6, 0.16, 0.36, { ry: b.between(-0.05, 0.05), tint: b.between(1.3, 1.9), rough: 0.015 }); b.blocker(-3.7, 0, -0.6, 0.8, 1.3, 3.4); chest(b, 3.3, 0.06, -1.8, -0.7); b.box('wood', -1.6, 1.1, 3.28, 0.9, 0.7, 0.05, { tint: 0.5 }); b.box('rock', -1.6, 1.16, 3.24, 0.78, 0.58, 0.04, { tint: 0.8 }); for (let i = 0; i < 3; i++) b.beam('wood', [0.6 + i * 0.5, 0.06, -3.1], [0.7 + i * 0.5, 1.7, -3.25], 0.05); barrel(b, 3.6, 1.6); b.finish('peat-house', true);

  ruin(b, { id: 'mq_way', x: WAYHOUSE.x, z: WAYHOUSE.z, faces: 270, width: 9, depth: 8, damage: 0.08, stone: true, furniture: 'none', smoke: false });
  bench(b, 2.6, -3.1, 2.4); chest(b, 3.1, 0.06, -2.3, -0.6); table(b, 1.6, 3, 1.1, 0.6); b.box('paper', 1.6, 0.8, 3, 0.46, 0.07, 0.34, { ry: 0.2, tint: 1.1 }); bench(b, -3.6, 0, 2.2, Math.PI / 2); for (let i = 0; i < 5; i++) b.beam('wood', [-2.9 + i * 0.12, 0.06, 1.5], [-3 + i * 0.16, 1.4 + (i % 2) * 0.2, 1.9], 0.04, { tint: 0.7 + i * 0.1 }); for (let i = 0; i < 6; i++) b.box('cloth', -3 + i * 1.1, 1.7, -3.74, 0.16, 0.26, 0.1, { tint: ([[0.6, 0.2, 0.2], [0.3, 0.4, 0.6], [0.7, 0.6, 0.3]] as Rgb[])[i % 3] }); b.finish('wayhouse', true);

  // The smith's house: a hearth with nothing in it, the anvil, forty hammers, and a shelf that is dusted every day.
  ruin(b, { id: 'mq_smith', x: SMITHY.x, z: SMITHY.z, faces: 90, width: 9, depth: 9, damage: 0.04, stone: true, furniture: 'none', wall: 3.4 });
  b.box('masonry', 1.6, 0.06, -3.4, 2.2, 0.8, 1.2, { tint: 0.7 }); b.blocker(1.6, 0, -3.4, 2.2, 0.9, 1.2); b.box('black', 1.6, 0.84, -3.4, 1.7, 0.05, 0.8, { tint: 1.6 }); b.beam('leather', [3, 0.7, -3.5], [3.7, 0.9, -3.3], 0.4, { tint: 0.6 }, 0.6);
  b.cylinder('bark', 1.5, 0.06, -1.2, 0.6, 0.55, { tint: 1.2 }); b.box('metal', 1.5, 0.61, -1.2, 0.62, 0.24, 0.26, { tint: 0.35 }); b.beam('metal', [1.2, 0.76, -1.2], [0.9, 0.78, -1.2], 0.14, { tint: 0.35 }); b.blocker(1.5, 0, -1.2, 0.7, 0.9, 0.5); b.box('wood', 0.1, 0.38, -1.75, 0.7, 0.08, 0.4, { tint: 0.7 }); for (const s of [-0.28, 0.28]) b.box('wood', 0.1 + s, 0.06, -1.75, 0.07, 0.32, 0.34);
  for (let i = 0; i < 20; i++) { const x = -1.2 - (i % 10) * 0.28, y = i < 10 ? 2.3 : 1.6; b.beam('wood', [x, y, -4.28], [x, y - 0.42, -4.28], 0.03, { tint: 0.8 }); b.box('metal', x, y - 0.03, -4.24, 0.17, 0.09, 0.09, { tint: 0.4 + (i % 4) * 0.1 }); } b.box('planks', 3.9, 1, 1.4, 0.4, 0.05, 1.6, { tint: 0.8 }); b.beam('wood', [4.2, 0.7, 0.9], [3.8, 1, 0.9], 0.05); b.beam('wood', [4.2, 0.7, 1.9], [3.8, 1, 1.9], 0.05); chest(b, -2.9, 0.06, -3.4, 0.5); crate(b, -3.6, 1.2, 0.6, 0.06); barrel(b, 3.7, 3.5); b.finish('smithy', true);

  ruin(b, { id: 'mq_lodge', x: LODGE.x, z: LODGE.z, faces: 270, width: 11, depth: 8, damage: 0.05, stone: true, furniture: 'none', chimney: false });
  table(b, 0.4, -0.8, 3, 0.9); for (const s of [-1.6, 0]) bench(b, 0.4, s, 2.8); for (let i = 0; i < 6; i++) b.cylinder('metal', -0.8 + i * 0.48, 0.8, -0.8 + (i % 2 ? 0.24 : -0.24), 0.11, 0.13, { tint: 0.7 }); b.box('wood', -3.3, 0.06, -3.4, 1.1, 1.9, 0.6, { tint: 0.6 }); b.box('metal', -3, 1, -3.08, 0.08, 0.16, 0.04, { tint: 0.5 }); b.blocker(-3.3, 0, -3.4, 1.1, 1.9, 0.6); for (let i = 0; i < 4; i++) b.cylinder('cloth', 3.1, 1.32 - i * 0.03, 3.68, 0.5 - i * 0.05, 0.05, { rx: Math.PI / 2, tint: [1, 0.86, 0.55] }); bed(b, 4.6, -1.6); bed(b, -4.7, 1); b.finish('lodge', true); b.setFrame(0, 0, 0);
  rubble(b, MX - 22, 96, 1.6, 0, true, 'rock'); rubble(b, MX + 22, 58, 1.3, 0, true, 'rock'); b.finish('quarry-rubble', true);
}
