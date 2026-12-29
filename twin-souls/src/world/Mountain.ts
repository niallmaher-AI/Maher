/**
 * Cairn Pass and the outer gate of Cairnhold: the visible mountain. Its shape comes from MountainShape.ts and its story from
 * data/mountain.ts. It is built the first time Chapter Two is opened, so Chapter One starts as quickly as before.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, Mesh, RawTexture, Texture, TransformNode, Vector3, VertexData, type PBRMaterial, type Scene } from '@babylonjs/core';
import { KERROW } from '../data/mountain';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import { buildCairnhold } from './Cairnhold';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { GATE, halfWidth, LEDGE, mountainHeight, PASS, RAVINE, roadHeight, roadX, snowAt } from './MountainShape';
import { Movable } from './Movable';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from './Noise';
import { GrainPlugin, WeatherPlugin } from './Shaders';
import { buildVault } from './Vault';
import { barrel, brazier, cart, crate, rubble, table, torch } from './Props';

type Rgb = [number, number, number];
const COLD: Rgb = [0.62, 0.68, 0.78], SNOW: Rgb = [0.62, 0.67, 0.75];
const cold = (k: number): Rgb => [COLD[0] * k, COLD[1] * k, COLD[2] * k];
/** The edges of the ground mesh. */
const AREA = { minX: 925, maxX: 1077, minZ: -150, maxZ: 184 };

/** The top of the stick that the scout's cloak hangs from. */
const CLOAK_AT = [987.4, LEDGE.top + 2.2, 34.6] as const;

export interface MountainParts { root: TransformNode; movables: Movable[]; /** The scout's cloak, which MountainLife stirs in the wind. */ cloak: TransformNode }

export function buildMountain(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): MountainParts {
  const root = new TransformNode('mountain', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(83);
  ground(scene, materials, root);
  cliffs(b); road(b); gorge(b); ledge(b); trees(b);
  const gate = fortress(b, scene, materials, root, collision);
  const cloak = whiteCloak(scene, materials, root, collision, atmosphere);
  buildVault(b);
  atmosphere.addSmoke(roadX(PASS.south) - 6, 30, -138, 5); // Harrowmere, far below and behind.
  return { root, movables: [gate, cloak, ...buildCairnhold(scene, materials, collision, atmosphere, root)], cloak: cloak.node };
}

/** The ground: one mesh, with a painted picture of snow, rock and road laid over it. */
function ground(scene: Scene, materials: Materials, parent: TransformNode): void {
  // Lines of the grid from south to north. Extra ones at the lips of the gorge keep its edges sharp.
  const zs: number[] = [];
  for (let z = AREA.minZ; z <= AREA.maxZ; z += 1.6) if (z < RAVINE.south - 0.3 || z > RAVINE.north + 0.3) zs.push(z);
  zs.push(RAVINE.south, RAVINE.south + 0.35, 4, 6, 8, RAVINE.north - 0.35, RAVINE.north); zs.sort((a, b) => a - b);
  // Lines from west to east follow the road, so that the foot of each cliff lies exactly on one of them instead of cutting across.
  const inner = 14, outer = [0.5, 1.1, 1.8, 2.6, 3.5, 4.6, 6, 7.6, 9.4, 11.5, 14, 17, 20.5, 25, 31, 39, 50, 64], columns: ((z: number) => number)[] = [
    ...[...outer].reverse().map((o) => (z: number) => roadX(z) - halfWidth(z) - o), ...Array.from({ length: inner + 1 }, (_, i) => (z: number) => roadX(z) + (i / inner * 2 - 1) * halfWidth(z)), ...outer.map((o) => (z: number) => roadX(z) + halfWidth(z) + o)];
  const w = AREA.maxX - AREA.minX, d = AREA.maxZ - AREA.minZ, positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [], n = columns.length;
  zs.forEach((z, j) => columns.forEach((at, i) => {
    const x = at(z); positions.push(x, mountainHeight(x, z), z); uvs.push((x - AREA.minX) / w, (z - AREA.minZ) / d);
    if (i < n - 1 && j < zs.length - 1) { const k = j * n + i; indices.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
  }));
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices;
  const mesh = new Mesh('mountain-ground', scene); data.applyToMesh(mesh);

  const W = 512, H = 1124, pixels = new Uint8Array(W * H * 4);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const x = AREA.minX + (k + 0.5) / W * w, z = AREA.minZ + (j + 0.5) / H * d, big = fbm(x * 0.12, z * 0.12, 3, 65), fine = 0.88 + noise(x * 1.9, z * 1.9, 66) * 0.24, snow = snowAt(x, z);
    const trodden = step01(3.2, 1.8, Math.abs(x - roadX(z))) * (z > RAVINE.south && z < RAVINE.north ? 0 : 1);
    const rock: Rgb = [lerp(0.27, 0.40, big), lerp(0.28, 0.41, big), lerp(0.31, 0.44, big)], earth: Rgb = [0.33, 0.31, 0.30];
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(lerp(lerp(rock[c], earth[c], trodden), [0.66, 0.70, 0.76][c] - big * 0.08, snow) * fine) * 255;
    pixels[i + 3] = snow * 255; // For GrainPlugin: snow, or bare rock.
  }
  const painted = RawTexture.CreateRGBATexture(pixels, W, H, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); painted.anisotropicFilteringLevel = 8; painted.wrapU = painted.wrapV = Texture.CLAMP_ADDRESSMODE;
  const base = materials.get('dirt'), m = base.clone('mountain-paint') as PBRMaterial;
  m.albedoTexture = painted; m.albedoColor = new Color3(1, 1, 1);
  m.bumpTexture = null; new GrainPlugin(m, painted, AREA, materials.textures('mud'), materials.textures('rock'), 0.35); m.metallicTexture = null; m.metallic = 0; m.roughness = 0.92; new WeatherPlugin(m, false);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

/** Snow blown up against the foot of something, which also hides where it meets the ground. */
function drift(b: Builder, x: number, y: number, z: number, wide: number, deep: number): void { b.ball('snow', x, y - 0.06, z, wide, 0.34, deep, { tint: SNOW, rough: 0.03 }); }

/** A boulder with snow lying on it. y is the ground there, and a third of the boulder is under it. */
function boulder(b: Builder, x: number, y: number, z: number, size: number, snowy = true): void {
  const wide = size * b.between(0.9, 1.3), high = size * b.between(0.8, 1.2), ry = b.random() * 6;
  b.rock('rock', x, y + high * 0.16, z, wide, high, size, { ry, tint: cold(b.between(1.5, 2.1)), rough: size * 0.14, tile: 2.6 });
  if (snowy) b.rock('snow', x, y + high * 0.5, z, wide * 0.74, high * 0.32, size * 0.74, { ry, tint: SNOW, rough: size * 0.05 });
}

/** Fallen rock along the foot of the cliffs. It lies on the level ground at the edge, or on ledges gentle enough to hold it. */
function cliffs(b: Builder): void {
  let count = 0;
  for (let z = PASS.south - 6; z < PASS.north + 6; z += 2.3) {
    if (z > RAVINE.south - 2.4 && z < RAVINE.north + 2.4) continue;
    for (const s of [-1, 1]) {
      const at = (out: number) => roadX(z) + s * (halfWidth(z) + out), size = b.between(0.9, 2.9);
      if (b.random() < 0.72) boulder(b, at(size * 0.42), roadHeight(z), z + b.between(-0.6, 0.6), size, b.random() < 0.75);
      const far = at(b.between(9, 20)), y = mountainHeight(far, z), slope = Math.hypot(mountainHeight(far + 1, z) - y, mountainHeight(far, z + 1) - y);
      if (slope < 1.1 && z < 66) boulder(b, far, y - 0.5, z, b.between(1.8, 4));
      // Joined in groups, so that the ones out of view are not drawn.
      if (++count % 24 === 0) b.finish(`cliffs-${count}`, true);
    }
  }
  b.finish('cliffs-last', true);
}

function road(b: Builder): void {
  // Cairns beside the road, as marks for travellers in snow. The pass is named after them.
  for (const [z, s] of [[-76, 1], [-62, -1], [-48, -1], [-34, 1], [-20, -1], [17, 1], [46, -1]]) {
    const x = roadX(z) + s * 3.9, y = roadHeight(z);
    b.setFrame(x, y, z);
    for (let i = 0; i < 5; i++) b.rock('rock', b.between(-0.06, 0.06), 0.14 + i * 0.27, 0, 0.95 - i * 0.16, 0.34, 0.85 - i * 0.14, { ry: b.random() * 6, tint: cold(1.3), tile: 1.3 });
    b.blocker(0, 0, 0, 0.8, 1.3, 0.8); drift(b, 0.1, 0, 0.05, 1.5, 1.4);
    b.setFrame(0, 0, 0);
  }
  // The milestone.
  const mz = -46, mx = roadX(mz) + 3.4, my = roadHeight(mz);
  b.setFrame(mx, my, mz, -0.5); b.solid('rock', 0, -0.35, 0, 0.62, 1.5, 0.28, { tint: cold(2.6), rz: 0.05, rough: 0.025, tile: 1.6 }); b.box('snow', 0.02, 1.14, 0, 0.6, 0.07, 0.3, { tint: SNOW, rz: 0.05, rough: 0.02 }); b.setFrame(0, 0, 0);
  drift(b, mx, my, mz, 1.5, 1.1);
  // Things the garrison never got back for.
  b.setFrame(roadX(-58) - 4.6, roadHeight(-58), -58); cart(b, 0, 0, 2.1); crate(b, 1.9, 0.6, 0.6); barrel(b, 2.3, -0.9); b.setFrame(0, 0, 0);
  b.finish('road', true);
}

/** The gorge, and what is left of the King's bridge. The squares between the two abutments are kept clear for building. */
function gorge(b: Builder): void {
  for (const [z, into] of [[RAVINE.south, 1], [RAVINE.north, -1]]) {
    // Rock faces below each lip. They hang inwards by less than a step, so that nothing sticks out where Kael walks.
    for (let x = 968; x < 1034; x += 2.4) for (let k = 0; k < 3; k++) {
      const size = b.between(2.2, 3.4), y = Math.min(RAVINE.bank, mountainHeight(x, z)) - 1.5 - k * 3.4 - b.random();
      b.rock('rock', x + b.between(-0.6, 0.6), y - 0.9, z + into * 0.1, size * 1.2, size * 1.25, 1.1, { tint: cold(1.9 - k * 0.4), rough: 0.3, tile: 2.4 });
    }
    b.blocker(1001, RAVINE.bed - 1, z - into, 90, RAVINE.bank - RAVINE.bed, 2); // Whoever falls meets the rock face instead of passing into it.
    const back = z - into * 0.9;
    for (const x of [996.6, 1005.4]) {
      b.solid('masonry', x, RAVINE.bank - 0.4, back, 1.5, 1.7, 1.6, { tint: cold(1.15), rough: 0.04, ground: 0.3 }); b.box('masonry', x, RAVINE.bank + 1.3, back, 1.75, 0.22, 1.85, { tint: cold(1.3), rough: 0.03 });
      b.box('snow', x, RAVINE.bank + 1.5, back, 1.62, 0.12, 1.72, { tint: SNOW, rough: 0.05 });
      drift(b, x, RAVINE.bank, back - into * 0.75, 2.3, 1.1);
      b.beam('wood', [x, RAVINE.bank - 0.28, z - into * 1.2], [x, RAVINE.bank - 0.3, z + into * 0.8], 0.4, { tint: 0.9 }); // A sawn stump of the old timbers
    }
  }
  // The timbers lie at the bottom.
  for (let i = 0; i < 9; i++) { const x = 994 + i * 1.7, y = RAVINE.bed + 0.9; b.beam('wood', [x, y, 3.2 + b.random()], [x + b.between(-3, 3), y + b.between(0, 2.4), 8.4], 0.36, { tint: 0.4 }); }
  brazier(b, 1008.2, 13.2, RAVINE.bank, 0.75);
  b.finish('gorge', true);
}

/** The scout's ledge: a true upright face on a whole even number, because ladders stand on the lines between building squares. */
function ledge(b: Builder): void {
  const { minX, maxX, minZ, maxZ, foot, top } = LEDGE, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  b.blocker(cx, foot - 3, cz, maxX - minX, top - foot + 3, maxZ - minZ);
  // Drawn as layers of stone, each a hand's breadth further in or out than the one below.
  let y0 = foot - 1; while (y0 < top) { const h = Math.min(top - y0, b.between(0.55, 1.15)), out = b.between(-0.1, 0.03); b.box('rock', cx + out / 2, y0, cz, maxX - minX + out, h, maxZ - minZ + out, { tint: cold(b.between(1.9, 2.7)), tile: 2.2 }); y0 += h; }
  b.box('snow', cx - 0.1, top - 0.04, cz, maxX - minX - 0.3, 0.07, maxZ - minZ - 0.2, { tint: SNOW, rough: 0.02 });
  for (let i = 0; i < 9; i++) boulder(b, minX - 0.2 - b.random(), top - 1.2 + b.random(), minZ + i, b.between(1.6, 2.8)); // The mountain behind it
  // Sheer buttresses on both sides, higher than the ledge. Loose boulders here looked like steps, and a player tried to climb them.
  for (const s of [-1, 1]) {
    const z = s < 0 ? minZ - 1.5 : maxZ + 1.5; b.blocker(cx - 0.5, foot - 3, z, maxX - minX - 1, top - foot + 5.4, 3);
    let y = foot - 1; while (y < top + 2.2) { const h = b.between(0.9, 1.7), out = b.between(-0.25, 0.05), slim = Math.max(0, y - top) * 0.5; b.box('rock', cx - 0.5 + out - slim, y, z, maxX - minX - 1 + out * 2, h, 3 + out - slim, { tint: cold(b.between(1.7, 2.5)), tile: 2.4, rough: 0.07 }); y += h; }
    b.rock('rock', cx - 0.9, y - 1, z, 5.4, 4.4, 3.8, { ry: 0.3 * s, tint: cold(1.9), rough: 0.5, tile: 2.6 }); b.rock('rock', cx - 0.2, foot + 3.4, z + s * 0.6, 5, 7.4, 3.2, { ry: -0.2 * s, tint: cold(2.1), rough: 0.35, tile: 2.6 });
    b.box('snow', cx - 1.6, y - 0.05, z, maxX - minX - 2.6, 0.16, 1.9, { tint: SNOW, rough: 0.05 });
  }
  // The scout's own way up, in pieces at the foot of the face.
  b.setFrame(maxX + 1.5, foot, 34.3, 0.5); for (const x of [-0.24, 0.24]) b.beam('wood', [x, 0.1, -1.1], [x, 0.16, 1.1], 0.08, { tint: 0.75 }); for (let i = 0; i < 6; i++) if (i !== 3) b.beam('wood', [-0.24, 0.13, -0.95 + i * 0.38], [0.24, 0.13, -0.95 + i * 0.38], 0.05, { tint: 0.75 });
  b.setFrame(0, 0, 0); b.beam('wood', [maxX + 0.5, foot + 0.05, 35.2], [maxX + 0.12, foot + 1.5, 35.3], 0.08, { tint: 0.75 }); b.beam('wood', [maxX + 0.12, foot + 0.6, 35.25], [maxX + 0.6, foot + 0.2, 34.6], 0.05, { tint: 0.75 });
  // The camp: a bedroll, a dead fire, and the cloak on its stick, which can be seen from below.
  b.box('cloth', 983.6, top, 31, 0.8, 0.14, 1.9, { tint: [0.16, 0.17, 0.2], rough: 0.04 }); b.box('leather', 984.5, top, 34.4, 0.45, 0.28, 0.32, { ry: 0.5, tint: [0.17, 0.09, 0.05] });
  for (let i = 0; i < 7; i++) b.rock('rock', 985.6 + Math.sin(i * 0.9) * 0.42, top + 0.06, 32 + Math.cos(i * 0.9) * 0.42, 0.22, 0.18, 0.2, { tint: 0.6 }); b.ball('charred', 985.6, top + 0.03, 32, 0.6, 0.1, 0.6);
  b.beam('wood', [CLOAK_AT[0], top - 0.1, CLOAK_AT[2]], [CLOAK_AT[0], CLOAK_AT[1] + 0.15, CLOAK_AT[2]], 0.07, { tint: 0.6 });
  b.finish('ledge', true);
}

/** The scout's white cloak on its stick. It is gone once Kael has taken it. */
function whiteCloak(scene: Scene, materials: Materials, root: TransformNode, collision: CollisionWorld, atmosphere: Atmosphere): Movable {
  const cloak = new Movable(scene, root, 'scout_found', Vector3.Zero(), 0.1, 0, true), b = new Builder(scene, materials, collision, atmosphere, cloak.node);
  cloak.node.setPivotPoint(new Vector3(CLOAK_AT[0], 0, CLOAK_AT[2]));
  // Five strips, each lower and further out than the last, as if the wind had it.
  for (let i = 0; i < 5; i++) b.box('cloth', CLOAK_AT[0], CLOAK_AT[1] - 1.25 - i * 0.07, CLOAK_AT[2] - 0.14 - i * 0.25, 0.05 + (i % 2) * 0.05, 1.3 - i * 0.05, 0.28, { tint: [1.6, 1.65, 1.75], ry: i % 2 ? 0.35 : -0.35, rough: 0.03 });
  b.build('white-cloak', scene, materials, cloak.node, false); return cloak;
}

/** Bare trees, killed by the height. */
function trees(b: Builder): void {
  const branch = (x: number, y: number, z: number, a: number, up: number, length: number, thick: number, level: number) => {
    const to: Rgb = [x + Math.cos(a) * Math.cos(up) * length, y + Math.sin(up) * length, z + Math.sin(a) * Math.cos(up) * length];
    // Each limb is drawn in two parts, the outer one thinner, so that it tapers.
    const mid: Rgb = [lerp(x, to[0], 0.5) + b.between(-0.08, 0.08), lerp(y, to[1], 0.5), lerp(z, to[2], 0.5) + b.between(-0.08, 0.08)];
    b.beam('bark', [x, y, z], mid, thick, { tint: 0.75 }); b.beam('bark', mid, to, thick * 0.66, { tint: 0.7 });
    if (level < 2) for (let i = 0; i < 3; i++) { const t = 0.55 + i * 0.2; branch(lerp(x, to[0], t), lerp(y, to[1], t), lerp(z, to[2], t), a + i * 2.1 + b.random(), 0.35 + b.random() * 0.6, length * b.between(0.4, 0.6), thick * 0.5, level + 1); }
  };
  for (const [z, off] of [[-80, -7], [-70, 6.2], [-55, 6], [-43, -6], [-30, 7.4], [-17, -11], [-9, 13.5], [15, -14], [20, 16], [42, 16], [47, -13]]) {
    const x = roadX(z) + off, y = mountainHeight(x, z); branch(x, y - 0.3, z, b.random() * 6, 1.5, b.between(3.4, 5), 0.2, 0); b.blocker(x, y - 0.5, z, 0.45, 4, 0.45);
  }
  b.finish('dead-trees', true);
}

/** The outer wall, the gate that Sergeant Kerrow opens, and the small yard behind it. */
function fortress(b: Builder, scene: Scene, materials: Materials, root: TransformNode, collision: CollisionWorld): Movable {
  const { x, z, y } = GATE, stone = cold(1.12), snow = { tint: SNOW, rough: 0.04 };
  const battlements = (x0: number, x1: number, at: number, top: number, deep: number) => { for (let px = x0 + 0.5; px < x1; px += 1.7) { b.box('masonry', px, top, at - deep / 2 + 0.3, 0.95, b.between(0.5, 1.05), 0.5, { tint: stone, rough: 0.04 }); } b.box('snow', (x0 + x1) / 2, top, at + 0.3, x1 - x0, 0.1, deep - 0.9, snow); };
  // The wall, on both sides of the opening and over it.
  for (const s of [-1, 1]) { b.solid('masonry', x + s * 9.5, y - 2, z, 15, 11, 3, { tint: stone, ground: 0.25, tile: 3 }); battlements(x + s * 9.5 - 7.5, x + s * 9.5 + 7.5, z, y + 9, 3); }
  b.box('masonry', x, y + 4.5, z, 4.1, 4.5, 3, { tint: stone, tile: 3 }); b.blocker(x, y + 4.5, z, 4.1, 4.5, 3); battlements(x - 2, x + 2, z, y + 9, 3);
  // Two towers. The western one has lost its top.
  for (const [s, high] of [[-1, 9.6], [1, 15]] as const) {
    const tx = x + s * 6.6; b.solid('masonry', tx, y - 2, z - 0.6, 5, high + 2, 6, { tint: cold(1.02), ground: 0.25, tile: 3 }); battlements(tx - 2.5, tx + 2.5, z - 2.4, y + high, 1.4); battlements(tx - 2.5, tx + 2.5, z + 1.6, y + high, 1.4);
    for (const h of [4.4, 7.4]) if (h < high - 1) b.box('black', tx, y + h, z - 3.62, 0.22, 1.1, 0.05);
    b.box('cloth', x + s * 3.05, y + 4.4, z - 1.56, 0.95, 3.4, 0.05, { tint: [0.16, 0.025, 0.03], rough: 0.05 }); // The old banners
  }
  rubble(b, x - 9.6, z - 5.2, 1.7, 0);
  b.setFrame(0, y, 0); torch(b, x - 2.5, 2.6, z - 1.7); torch(b, x + 2.5, 2.6, z - 1.7); b.setFrame(0, 0, 0);
  // Arch stones round the opening, and the mat.
  for (const s of [-1, 1]) b.box('ancient', x + s * 2.02, y - 0.1, z - 1.52, 0.4, 4.7, 0.3, { tint: 1.9 }); b.box('ancient', x, y + 4.35, z - 1.54, 4.6, 0.42, 0.34, { tint: 1.9 });
  b.box('flagstone', x, y - 0.26, z, 4, 0.3, 8, { tint: cold(1.15) }); b.box('thatch', x, y + 0.03, 60.8, 1.5, 0.05, 0.9, { tint: 0.75, rough: 0.02 });
  // Kerrow's desk and book.
  const [kx, , kz, facing] = KERROW, dx = Math.sin(facing), dz = Math.cos(facing);
  b.setFrame(0, y, 0); table(b, kx + dx * 0.72, kz + dz * 0.72, 1.15, 0.55, facing); b.box('paper', kx + dx * 0.72, 0.8, kz + dz * 0.72, 0.62, 0.05, 0.4, { ry: facing, rx: 0.04 }); b.box('leather', kx + dx * 0.72, 0.785, kz + dz * 0.72, 0.68, 0.03, 0.45, { ry: facing, tint: [0.12, 0.05, 0.04] });
  brazier(b, kx + 2.3, kz + 0.3, 0, 0.45);
  b.setFrame(0, 0, 0); b.finish('gate', true);

  // The yard. Its far end is the inner wall of the fortress (see Cairnhold.ts).
  for (const s of [-1, 1]) b.solid('masonry', x + s * 9.6, y - 1, z + 9.6, 1.4, 7, 16.6, { tint: cold(0.95), ground: 0.3, tile: 3 });
  b.setFrame(0, y, 0); brazier(b, x - 4.6, 78.6, 0, 1); brazier(b, x + 4.6, 78.6, 0, 1); brazier(b, x - 5, 69, 0, 0.8); barrel(b, x + 7.6, 70.4); barrel(b, x + 7.9, 71.3); crate(b, x + 7.2, 72.8, 0.8); cart(b, x - 6.4, 74.6, 0.5);
  b.setFrame(0, 0, 0); b.finish('yard', true);

  // The gate itself: iron bars that rise into the wall when the flag is set.
  const gate = new Movable(scene, root, 'm_admitted', new Vector3(0, 4.3, 0), 3.4), g = new Builder(scene, materials, collision, b.atmosphere, gate.node);
  for (let i = -4; i <= 4; i++) g.box('metal', x + i * 0.45, y + 0.02, z - 0.7, 0.09, 4.5, 0.09, { tint: 0.32 });
  for (let i = 0; i < 6; i++) g.box('metal', x, y + 0.4 + i * 0.78, z - 0.7, 4, 0.1, 0.06, { tint: 0.3 });
  g.build('portcullis', scene, materials, gate.node, false);
  gate.closed.push(collision.addBox(x, z - 0.7, 4.1, 0.3, 0, y, y + 4.6));
  return gate;
}
