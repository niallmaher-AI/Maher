/**
 * The quiet country, as it is seen. Its shape comes from QuietShape.ts, the rules of the two puzzles from story/QuietPuzzles.ts,
 * and its story from data/quiet.ts. It is built the first time Chapter Eight opens.
 *
 * It is a copy of places that Kael has already been to, made by somebody who remembers them kindly and not very exactly: every
 * roof is whole, nothing has fallen down, and nothing moves. Only one lamp in the whole of it is lit.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, Mesh, RawTexture, Texture, TransformNode, VertexData, type PBRMaterial, type Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { ruin } from './Building';
import { Builder } from './Builder';
import { waterSurface } from './City';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from './Noise';
import { barrel, bed, bench, chest, crate, table } from './Props';
import { ANNIS, DOORSTEP, EDDA, FERRY, FIELD, GATE, GATEWAY, LODGE, MUSTER, QUIET_EDGE, quietHeight, QX, RIVER, SPACE, STEP, VILLAGE, VOSS } from './QuietShape';
import { Meadow } from './Growth';
import { GrainPlugin, WeatherPlugin } from './Shaders';

type Rgb = [number, number, number];
const AREA = { minX: QX - 100, maxX: QX + 100, minZ: -120, maxZ: 140 };
const PALE: Rgb = [1.25, 1.28, 1.32], CHALK: Rgb = [1.7, 1.75, 1.85];

export interface QuietParts {
  root: TransformNode;
  /** The boat, and the sacks of barley. Both are put where the crossing says that they are. */
  boat: TransformNode; barley: TransformNode;
}

export function buildQuiet(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): QuietParts {
  const root = new TransformNode('quiet', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(808);
  ground(scene, materials, root); waterSurface(scene, root, { minX: QX - 90, maxX: QX + 90, minZ: RIVER.south - 0.4, maxZ: RIVER.north + 0.4 }, 'quiet-water').position.y = -0.3;
  edges(b); doorstep(b); village(b); river(b); field(b); gate(b);
  // Grass that is all of one height, and stops in a clean line at the road and the walls.
  const roofed: [{ x: number; z: number }, number, number][] = [[EDDA, 4.4, 4.9], [VOSS, 4.4, 4.9], [ANNIS, 4.4, 4.9], [FERRY, 3.9, 4.4], [MUSTER, 4.4, 5.9], [LODGE, 4.4, 4.4]];
  new Meadow(scene, materials, root).grow({ kind: 'pale', area: { minX: QX - 52, maxX: QX + 52, minZ: -66, maxZ: 60 }, dense: 5, size: [0.78, 0.86], seed: 881, height: quietHeight, where: (x, z) => { const c = quietCover(x, z); return Math.max(c.road, c.stone, c.silt) > 0.35 || c.trodden > 0.5 || roofed.some(([h, w, d]) => Math.abs(x - h.x) < w && Math.abs(z - h.z) < d) ? 0 : 0.8; } });
  const apart = (name: string, draw: (d: Builder) => void): TransformNode => { const node = new TransformNode(name, scene); node.parent = root; const d = new Builder(scene, materials, collision, atmosphere, node); draw(d); d.build(name, scene, materials, node, false); return node; };
  return { root, boat: apart('boat', boat), barley: apart('barley', (d) => { for (const [x, z, y] of [[-0.24, 0, 0], [0.26, 0.05, 0], [0.02, 0.02, 0.34]]) d.ball('cloth', x, y + 0.2, z, 0.48, 0.42, 0.62, { tint: [0.95, 0.8, 0.5] }); }) };
}

/** The white road, where the dead stand in line, the paving before the gate and the silt of the river, each from 0 to 1. */
function quietCover(x: number, z: number): { road: number; trodden: number; stone: number; silt: number } {
  const road = step01(2.5, 1.3, Math.abs(x - QX) + (noise(x * 0.4, z * 0.4, 184) - 0.5)) * (z > STEP.minZ && z < GATE.z ? 1 : 0), trodden = step01(3, 0.5, Math.max(Math.abs(x - QX) - 11, Math.abs(z - 33) - 6)), stone = step01(48, 51, z) * step01(20, 17, Math.abs(x - QX)), silt = step01(2.4, 0.2, Math.max(RIVER.south - z, z - RIVER.north));
  return { road, trodden, stone, silt };
}

/** The ground is grass that has been bleached, with a white road up the middle of it. */
function ground(scene: Scene, materials: Materials, parent: TransformNode): void {
  const step = 2, w = AREA.maxX - AREA.minX, d = AREA.maxZ - AREA.minZ, nx = w / step, nz = d / step, positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = AREA.minX + i * step, z = AREA.minZ + j * step; positions.push(x, quietHeight(x, z), z); uvs.push(i / nx, j / nz);
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices;
  const mesh = new Mesh('quiet-ground', scene); data.applyToMesh(mesh);
  const S = 1024, pixels = new Uint8Array(S * S * 4);
  for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i += 4) {
    const x = AREA.minX + (k + 0.5) / S * w, z = AREA.minZ + (j + 0.5) / S * d, big = fbm(x * 0.05, z * 0.05, 3, 181), fine = 0.86 + noise(x * 3.1, z * 3.1, 183) * 0.28;
    const { road, trodden, stone, silt } = quietCover(x, z);
    const grass: Rgb = [lerp(0.33, 0.42, big), lerp(0.36, 0.44, big), lerp(0.32, 0.38, big)];
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(lerp(lerp(lerp(grass[c], [0.55, 0.55, 0.53][c], Math.max(road * 0.85, trodden * 0.6)), [0.47, 0.48, 0.51][c], stone * 0.8), [0.3, 0.31, 0.32][c], silt * 0.8) * fine) * 255;
    pixels[i + 3] = (1 - Math.max(road, trodden * 0.6, stone, silt)) * 255; // For GrainPlugin: how much of this is turf.
  }
  const painted = RawTexture.CreateRGBATexture(pixels, S, S, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); painted.anisotropicFilteringLevel = 8; painted.wrapU = painted.wrapV = Texture.CLAMP_ADDRESSMODE;
  const base = materials.get('dirt'), m = base.clone('quiet-paint') as PBRMaterial; m.albedoTexture = painted; m.albedoColor = new Color3(1, 1, 1);
  m.bumpTexture = null; new GrainPlugin(m, painted, AREA, materials.textures('grass'), materials.textures('mud'), 0.6); m.metallicTexture = null; m.metallic = 0; m.roughness = 0.97; new WeatherPlugin(m, false);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

/** A clipped hedge, white as if with frost. Every hedge here is exactly as high as every other. */
function hedge(b: Builder, x1: number, z1: number, x2: number, z2: number): void {
  const long = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(long / 1.1)), ry = -Math.atan2(z2 - z1, x2 - x1);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.rock('moss', lerp(x1, x2, t), 0.5, lerp(z1, z2, t), long / n + 0.35, 1.25, 0.85, { ry, tint: [1.6, 1.75, 1.7], rough: 0.07, tile: 0.8 }); }
  b.blocker((x1 + x2) / 2, 0, (z1 + z2) / 2, long, 1.4, 0.6, ry);
}
/** A tree in full leaf, all of it white. */
function tree(b: Builder, x: number, z: number, size: number): void {
  const y = quietHeight(x, z); b.beam('bark', [x, y - 0.2, z], [x, y + 2.6 * size, z], 0.3 * size, { tint: 1.5 }); for (let k = 0; k < 7; k++) { const a = k * 0.9, r = k ? 0.95 * size : 0; b.rock('moss', x + Math.cos(a) * r, y + (3.2 + (k % 3) * 0.5) * size, z + Math.sin(a) * r, 1.7 * size, 1.5 * size, 1.7 * size, { ry: a, tint: [2, 2.1, 2.15], rough: 0.2, tile: 1 }); }
}
function edges(b: Builder): void {
  for (const s of [-1, 1]) {
    hedge(b, QX + s * 32.5, VILLAGE.minZ, QX + s * 32.5, VILLAGE.maxZ); hedge(b, QX + s * 32.5, FIELD.minZ, QX + s * 32.5, FIELD.maxZ); hedge(b, QX + s * 8.6, -46.6, QX + s * 32.5, -46.6);
    hedge(b, QX + s * 8.6, STEP.minZ, QX + s * 8.6, -46.6); hedge(b, QX + s * 17.6, 50.6, QX + s * 32.5, 50.6); b.finish(`quiet-hedges-${s}`, true);
    for (let z = GATEWAY.minZ + 2; z < GATEWAY.maxZ; z += 3.5) { b.box('ancient', QX + s * 18, 0, z, 1.1, 5.4, 1.1, { tint: CHALK, tile: 2 }); b.box('ancient', QX + s * 18, 5.4, z, 1.5, 0.3, 1.5, { tint: CHALK, tile: 2 }); b.box('masonry', QX + s * 18, 0, z + 1.75, 0.5, 3.3, 2.5, { tint: PALE, tile: 2 }); } b.blocker(QX + s * 18, 0, 65.5, 1, 5, 31); b.finish(`gateway-side-${s}`, true);
  }
  for (const [x, z, k] of [[-28, -26, 1], [27, -27, 1.1], [-9, -42, 0.9], [9.5, -23, 0.8], [-9, -11, 0.9], [28, -42, 1], [28, 14, 1], [-29, 44, 1.1], [26, 45, 0.9]]) { tree(b, QX + x, z, k); b.blocker(QX + x, 0, z, 0.5, 3, 0.5); } b.finish('quiet-trees', true);
  for (let i = 0; i < 40; i++) { const x = QX + (i % 2 ? 1 : -1) * b.between(42, 86), z = b.between(-90, 110); if (z < RIVER.south - 3 || z > RIVER.north + 3) tree(b, x, z, b.between(0.9, 1.5)); } b.finish('quiet-far-trees', false);
}

/** The other side of the First Cut. */
function doorstep(b: Builder): void {
  const { x, z } = DOORSTEP; b.box('ancient', x, -0.12, z + 0.8, 4, 0.24, 1.2, { tint: 1.2, tile: 2 });
  for (const s of [-1, 1]) { b.box('plaster', x + s * 0.72, 0.18, z - 0.4, 0.62, 1.72, 0.06, { tint: [5, 4.4, 3.4] }); for (const e of [-1, 1]) b.box('ancient', x + s * 0.72 + e * 0.36, 0.1, z - 0.34, 0.1, 1.86, 0.2, { tint: 1 }); b.box('ancient', x + s * 0.72, 1.92, z - 0.34, 0.84, 0.12, 0.2, { tint: 1 }); b.box('masonry', x + s * 4.9, 0, z - 0.5, 7.4, 2.4, 0.6, { tint: PALE, tile: 2 }); } b.box('masonry', x, 2.04, z - 0.5, 2.5, 0.36, 0.6, { tint: PALE, tile: 2 }); b.blocker(x, 0, z - 0.6, 18, 3, 0.6); b.finish('doorstep', true);
}

function village(b: Builder): void {
  // Edda's: a pillow with a piece of lace on it that is nearly done, and a hundred bobbins.
  ruin(b, { id: 'rd_edda', x: EDDA.x, z: EDDA.z, faces: 90, width: 9, depth: 8, damage: 0, furniture: 'none', smoke: false });
  table(b, -1.8, -1.2, 1.5, 0.9); b.ball('cloth', -1.8, 0.9, -1.2, 0.8, 0.3, 0.6, { tint: [0.4, 0.5, 0.7] }); b.box('plaster', -1.8, 1.04, -1.2, 0.34, 0.01, 0.5, { tint: 2 }); for (let i = 0; i < 9; i++) b.beam('plaster', [-2.1 + i * 0.07, 1.02, -0.95], [-2.12 + i * 0.075, 0.86, -0.72], 0.018, { tint: 1.7 }); bench(b, -1.8, -0.3, 1.3); bed(b, 3.4, -2.4); chest(b, -3.4, 0.06, 2.4, 0.9); b.box('wood', 0.6, 1.5, -3.76, 0.36, 0.46, 0.04, { tint: 0.7 }); b.ball('metal', 0.6, 1.72, -3.7, 0.12, 0.12, 0.03, { tint: 1.3 }); b.finish('edda-house', true);
  // Anneke Voss's: two of everything, side by side.
  ruin(b, { id: 'rd_voss', x: VOSS.x, z: VOSS.z, faces: 270, width: 9, depth: 8, damage: 0, furniture: 'none', smoke: false });
  table(b, 0.6, -1, 1.7, 0.9); for (const s of [-0.4, 0.4]) { b.cylinder('plaster', 0.6 + s, 0.8, -1, 0.2, 0.03, { tint: 1.6 }); b.cylinder('metal', 0.6 + s, 0.8, -0.72, 0.09, 0.12, { tint: 0.9 }); } bench(b, 0.6, -1.9, 1.6); bed(b, -3.4, -2.4); bed(b, -2.35, -2.4); chest(b, 3.4, 0.06, -2.7, -0.7); for (const s of [0, 0.3]) b.box('cloth', 2.4 + s, 1.4, -3.74, 0.22, 0.5, 0.06, { tint: s ? [0.6, 0.3, 0.3] : [0.3, 0.38, 0.55] }); b.finish('voss-house', true);
  // Annis's, out of Low Ferry. The nets are the right colour. The lamp in it is the only one that is lit.
  ruin(b, { id: 'rd_annis', x: ANNIS.x, z: ANNIS.z, faces: 90, width: 9, depth: 8, damage: 0, furniture: 'none', smoke: false });
  table(b, 1.4, 2.6, 1.1, 0.7); b.flame(1.4, 0.82, 2.6, 0.32); bed(b, 3.4, -2.2); b.box('wood', 2.1, 0.06, -2.9, 0.6, 0.45, 0.9, { tint: 0.8 }); b.box('cloth', 2.1, 0.42, -2.9, 0.5, 0.12, 0.8, { tint: [0.75, 0.8, 0.95] }); chest(b, -3.4, 0.06, -2.7, 0.6);
  for (let i = 0; i < 11; i++) { b.beam('leather', [-3.9 + i * 0.26, 2.3, -3.7], [-3.9 + i * 0.26, 0.6, -3.55], 0.014, { tint: 1.8 }); b.beam('leather', [-3.9, 2.3 - i * 0.16, -3.68], [-1.3, 2.3 - i * 0.16, -3.68], 0.014, { tint: 1.8 }); } bench(b, -1.6, 0.4, 1.4, Math.PI / 2); for (let i = 0; i < 5; i++) b.ball('wood', -3.6 + i * 0.5, 0.5, -3.45, 0.14, 0.14, 0.14, { tint: 1.3 }); b.finish('annis-house', true);
  // The hut at the landing: oars, a bell with no tongue, and a book of fares.
  ruin(b, { id: 'rd_ferry', x: FERRY.x, z: FERRY.z, faces: 270, width: 8, depth: 7, damage: 0, furniture: 'none', smoke: false, chimney: false });
  for (let i = 0; i < 4; i++) { b.beam('wood', [2.2 + i * 0.3, 0.06, -3], [2.3 + i * 0.3, 2.3, -3.25], 0.06, { tint: 0.9 }); b.box('planks', 2.3 + i * 0.3, 1.8, -3.22, 0.18, 0.55, 0.04, { tint: 0.9 }); } table(b, -1.8, -1.6, 1.2, 0.7); b.box('paper', -1.8, 0.8, -1.6, 0.4, 0.06, 0.3, { ry: 0.2, tint: 1.3 }); chest(b, 3, 0.06, 1.8, -1.2); barrel(b, -3.1, 2.2); b.finish('ferry-hut', true); b.setFrame(0, 0, 0);
}

function boat(d: Builder): void {
  d.box('planks', 0, -0.2, 0, 1.3, 0.1, 3.2, { tint: 0.9 }); for (const s of [-1, 1]) { d.beam('planks', [s * 0.7, 0.1, -1.6], [s * 0.7, 0.1, 1.6], 0.08, { tint: 1 }, 0.5); d.box('planks', 0, -0.15, s * 1.62, 1.4, 0.5, 0.08, { tint: 1 }); d.beam('wood', [s * 0.5, 0.42, 0.4], [s * 1.6, 0.1, -0.6], 0.05, { tint: 1 }); } for (const z of [-0.7, 0.7]) d.box('planks', 0, 0.16, z, 1.3, 0.06, 0.3, { tint: 0.8 });
}
function river(b: Builder): void {
  for (const [z, s] of [[RIVER.south, 1], [RIVER.north, -1]]) { for (let i = 0; i < 5; i++) b.box('planks', QX, -0.02, z - s * 1.4 + s * i * 0.62, 3, 0.08, 0.56, { tint: 1.1 }); for (const e of [-1, 1]) b.solid('wood', QX + e * 1.7, -0.6, z + s * 0.7, 0.18, 1.7, 0.18, { tint: 1 }); } b.finish('landings', true);
  for (let i = 0; i < 70; i++) { const x = QX + (i % 2 ? 1 : -1) * b.between(4, 60), z = i % 4 < 2 ? RIVER.south + b.between(0.2, 1.4) : RIVER.north - b.between(0.2, 1.4); for (let k = 0; k < 6; k++) b.beam('moss', [x + b.between(-0.3, 0.3), -0.4, z], [x + b.between(-0.35, 0.35), b.between(0.6, 1.3), z], 0.024, { tint: [2.2, 2.3, 2.1] }); } b.finish('quiet-reeds', false);
}

/** Somebody who has been standing for so long that there is hardly anything of him left but the shape. */
function standing(b: Builder, x: number, z: number, ry: number): void {
  b.setFrame(x, 0, z, ry); const h = b.between(0.94, 1.06), t = b.between(1, 1.4), tint: Rgb = [t, t * 1.03, t * 1.1];
  b.lathe('cloth', 0, 0, 0, [[0.3, 0], [0.27, 0.5], [0.23, 1], [0.27, 1.36], [0.12, 1.5], [0.001, 1.52]], h, 1, { tint, tile: 1 }); b.ball('plaster', 0, 1.62 * h, 0.03, 0.2, 0.26, 0.23, { tint: t * 0.9 }); b.ball('metal', 0, 1.7 * h, 0, 0.25, 0.18, 0.27, { tint: 0.8 }); b.beam('wood', [0.33, 0, 0.1], [0.33, 2.2, 0.1], 0.035, { tint: 1.3 }); b.blocker(0, 0, 0, 0.6, 1.8, 0.6); b.setFrame(0, 0, 0);
}
function field(b: Builder): void {
  // The rest of the garrison, in ranks. The front rank is made up of people whom one can talk to.
  for (let r = 0; r < 4; r++) { for (let i = -5; i <= 5; i++) if (Math.abs(i) !== 0 || r) standing(b, QX + i * 2.2, 36 + r * 2.4, Math.PI); b.finish(`rank-${r}`, true); }
  // A worn place on the ground, with nobody in it.
  b.cylinder('ancient', SPACE.x, -0.03, SPACE.z, 1.1, 0.05, { tint: CHALK, sides: 20 }); b.solid('wood', QX - 9, 0, 30, 0.16, 3.4, 0.16, { tint: 1.2 }); b.box('cloth', QX - 8.4, 2.3, 30, 1.1, 0.9, 0.03, { tint: [0.6, 0.62, 0.66] }); b.finish('muster-place', true);
  // The muster house: a book on a stand, and four hundred and twelve pegs.
  ruin(b, { id: 'rd_muster', x: MUSTER.x, z: MUSTER.z, faces: 90, width: 11, depth: 8, damage: 0, stone: true, furniture: 'none', smoke: false });
  table(b, 0, -1.6, 2, 0.9); b.box('leather', 0, 0.8, -1.6, 0.9, 0.12, 0.6, { tint: 0.9 }); b.box('paper', 0, 0.92, -1.6, 0.84, 0.03, 0.54, { tint: 1.5 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) b.beam('wood', [-4.6 + i * 0.43, 1.3 + r * 0.4, -3.8], [-4.6 + i * 0.43, 1.34 + r * 0.4, -3.65], 0.04, { tint: 1.2 }); bench(b, 3, 2.9, 3); chest(b, -4.4, 0.06, -2.7, 0.7); crate(b, 4.6, -2.8, 0.7, 0.06); b.cylinder('leather', -2.6, 0.06, 2.6, 0.46, 0.5, { tint: 1.1, sides: 18 }); b.finish('muster-house', true); b.setFrame(0, 0, 0);
}

function gate(b: Builder): void {
  const { x, z } = GATE;
  for (const s of [-1, 1]) { b.box('ancient', x + s * 3.6, 0, z + 1, 2, 9, 2, { tint: CHALK, tile: 3 }); b.box('ancient', x + s * 3.6, 9, z + 1, 2.6, 0.5, 2.6, { tint: CHALK, tile: 3 }); b.box('masonry', x + s * 11.2, 0, z + 1, 13.4, 6.4, 1.2, { tint: PALE, tile: 3 }); b.box('ancient', x + s * 1.32, 0, z + 1, 2.6, 7.6, 0.4, { tint: 0.75, tile: 3 }); for (let k = 0; k < 4; k++) b.box('metal', x + s * 1.32, 0.9 + k * 1.8, z + 0.76, 2.4, 0.16, 0.08, { tint: 0.6 }); }
  b.box('ancient', x, 7.6, z + 1, 5.4, 1.4, 1.4, { tint: CHALK, tile: 3 }); b.box('black', x, 0, z + 0.78, 0.06, 7.6, 0.05, { tint: 1 }); b.blocker(x, 0, z + 1.2, 36, 9, 1.6); b.finish('the-gate', true);
  // The stand with the roll on it, beside the gate.
  b.box('ancient', x - 3.6, 0, z - 2.2, 0.6, 1.05, 0.5, { tint: 1.2 }); b.box('leather', x - 3.6, 1.05, z - 2.2, 1.1, 0.14, 0.8, { rx: -0.25, tint: 0.7 }); b.box('paper', x - 3.6, 1.18, z - 2.24, 1.02, 0.04, 0.72, { rx: -0.25, tint: 1.6 }); b.blocker(x - 3.6, 0, z - 2.2, 0.9, 1.2, 0.7); b.finish('the-roll', true);
  // The porter's lodge: one stool, one cup, one coat on a peg.
  ruin(b, { id: 'rd_lodge', x: LODGE.x, z: LODGE.z, faces: 270, width: 8, depth: 8, damage: 0, stone: true, furniture: 'none', smoke: false, chimney: false });
  table(b, 0.4, -2.4, 1.2, 0.7); b.cylinder('plaster', 0.4, 0.8, -2.4, 0.1, 0.1, { tint: 1.5 }); b.box('wood', 0.4, 0.06, -1.5, 0.4, 0.42, 0.4, { tint: 1 }); chest(b, 3, 0.06, -2.6, -0.7); b.box('cloth', -2, 0.9, -3.7, 0.5, 1.1, 0.12, { tint: [0.4, 0.4, 0.46] }); for (let i = 0; i < 14; i++) b.box('leather', -3.55, 0.06 + (i % 7) * 0.13, -1.6 + (i > 6 ? 0.8 : 0), 0.5, 0.12, 0.66, { ry: b.between(-0.1, 0.1), tint: b.between(0.5, 1) }); b.blocker(-3.55, 0, -1.2, 0.6, 1, 1.6); b.finish('lodge', true); b.setFrame(0, 0, 0);
}
export { QUIET_EDGE };
