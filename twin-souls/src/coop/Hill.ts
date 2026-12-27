/**
 * Beacon Hill as it is seen. HillShape.ts says where everything is, and this file draws it.
 * PLACEHOLDERS: the hills, trees and graves are simple shapes, as in the camp of Chapter Five.
 */
import { Color3, CreatePlane, Mesh, RawTexture, Texture, TransformNode, VertexData, type PBRMaterial, type Scene } from '@babylonjs/core';
import type { Atmosphere } from '../world/Atmosphere';
import { Builder } from '../world/Builder';
import type { CollisionWorld } from '../world/CollisionWorld';
import { drawGlyph, SOLARA_COLOUR, UMBRA_COLOUR, type Materials } from '../world/Materials';
import { MeshBatch } from '../world/MeshBatch';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from '../world/Noise';
import { cart, crate, fence, grave } from '../world/Props';
import { WeatherPlugin } from '../world/Shaders';
import { BEACON, BEAM, GAPS, GORGE, HEAPS, HILL, hillHeight, HORN, HX, RUNES, STONES, WALL_PARTS, WALL_Z } from './HillShape';
import { SIGNS } from './rules/Signs';

type Rgb = [number, number, number];
const AREA = { minX: HX - 90, maxX: HX + 90, minZ: -110, maxZ: 90 };

export interface HillParts {
  root: TransformNode;
  heaps: Map<string, Mesh>;
  beam: TransformNode;
  /** Shows which sign each stone is turned to, and, above each one, the sign it needs, if this player may see it. */
  stones: { turn(sign: number): void; need(sign: number | null): void; spin(time: number): void }[];
  /** How high the fire burns, from 0 (out) to 1. */
  burn(level: number): void;
  hood: TransformNode;
  /** The runes at the bridge glow for whoever can wake them, and brightly once woken. */
  runes: { mesh: Mesh; side: string }[];
}

export function buildHill(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): HillParts {
  const root = new TransformNode('hill', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(909);
  ground(scene, materials, root); gorge(b); oldWall(b); edges(b); road(b); field(b);
  return { root, heaps: heaps(scene, materials, root), beam: beam(scene, materials, root), stones: STONES.map((s) => signStone(scene, materials, b, root, s)), ...beacon(scene, materials, b, root, atmosphere), runes: runes(scene, materials, root) };
}

/** The ground: a sheet of points two metres apart, with extra rows at the edges of the gorge so that its sides are sheer. */
function ground(scene: Scene, materials: Materials, parent: TransformNode): void {
  const w = AREA.maxX - AREA.minX, d = AREA.maxZ - AREA.minZ, nx = w / 2, rows = [...Array.from({ length: d / 2 + 1 }, (_, i) => AREA.minZ + i * 2), GORGE.south + GORGE.lip, GORGE.north - GORGE.lip].sort((a, c) => a - c), positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  rows.forEach((z, j) => { for (let i = 0; i <= nx; i++) {
    const x = AREA.minX + i * 2; positions.push(x, hillHeight(x, z), z); uvs.push(i / nx, (z - AREA.minZ) / d);
    if (i < nx && j < rows.length - 1) { const k = j * (nx + 1) + i; indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  } });
  VertexData.ComputeNormals(positions, indices, normals);
  // The banks are flat right up to the edge. Without this, the light would bend over it.
  for (let i = 0; i < positions.length; i += 3) if (positions[i + 1] === 0) { normals[i] = normals[i + 2] = 0; normals[i + 1] = 1; }
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices; const mesh = new Mesh('hill-ground', scene); data.applyToMesh(mesh);
  // Painted: heath on the hill, bare earth round the beacon, on the road and in the gaps.
  const W = 1024, H = 1024, pixels = new Uint8Array(W * H * 4);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const x = AREA.minX + (k + 0.5) / W * w, z = AREA.minZ + (j + 0.5) / H * d, big = fbm(x * 0.09, z * 0.09, 3, 71), fine = 0.82 + noise(x * 2.3, z * 2.3, 72) * 0.34, n = (big - 0.5) * 8;
    const way = step01(3.2, 1.4, Math.abs(x - HX - Math.sin(z * 0.11) * 1.6) + (noise(x * 0.6, z * 0.6, 73) - 0.5) * 2) * step01(16, 8, z), round = step01(12, 5, Math.hypot(x - HX, z - 2) + n), gaps = Math.max(...GAPS.map((g) => step01(4.4, 1.5, Math.abs(x - g.x) + n * 0.2) * step01(7, 2, Math.abs(z - WALL_Z)))), rock = z > GORGE.south && z < GORGE.north ? 1 : step01(1.6, 0.2, Math.min(Math.abs(z - GORGE.south), Math.abs(z - GORGE.north)) + n * 0.15);
    const heather = step01(0.52, 0.7, fbm(x * 0.2 + 9, z * 0.2, 2, 74)), grass: Rgb = [lerp(0.2, 0.28, big), lerp(0.215, 0.265, big), lerp(0.115, 0.14, big)], purple: Rgb = [0.25, 0.175, 0.19], mud: Rgb = [0.25, 0.205, 0.16], stone: Rgb = [0.2, 0.19, 0.185], bare = clamp(Math.max(way, round * 0.85, gaps * 0.8));
    for (let c = 0; c < 3; c++) pixels[i + c] = clamp(lerp(lerp(lerp(grass[c], purple[c], heather * 0.6), mud[c], bare), stone[c], rock) * fine) * 255;
    pixels[i + 3] = 255;
  }
  const painted = RawTexture.CreateRGBATexture(pixels, W, H, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); painted.anisotropicFilteringLevel = 8; painted.wrapU = painted.wrapV = Texture.CLAMP_ADDRESSMODE;
  const base = materials.get('dirt'), m = base.clone('hill-paint') as PBRMaterial; m.albedoTexture = painted; m.albedoColor = new Color3(1, 1, 1);
  const bump = base.bumpTexture!.clone() as Texture; bump.uScale = w / 2.6; bump.vScale = d / 2.6; bump.anisotropicFilteringLevel = 8; m.bumpTexture = bump; m.metallicTexture = null; m.metallic = 0; m.roughness = 0.94; new WeatherPlugin(m, false);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

/** Broken rock down both faces of the gorge, and boulders at the bottom. The lips stay clear, because bridges rest on them. */
function gorge(b: Builder): void {
  for (const [face, s] of [[GORGE.south + GORGE.lip, 1], [GORGE.north - GORGE.lip, -1]] as const) for (let x = HILL.minX - 30; x < HILL.maxX + 30; x += 1.7) {
    for (let y = -1.2; y > -9; y -= 1.7) b.rock('rock', x + b.between(-0.5, 0.5), y + b.between(-0.4, 0.3), face - s * b.between(0.05, 0.3), b.between(1.6, 2.6), b.between(1.4, 2.2), 0.8, { ry: b.between(-0.3, 0.3), tint: lerp(1.25, 0.5, -y / 9), rough: 0.16, tile: 2 });
    if (Math.round(x * 10) % 9 === 0) b.finish('gorge', false);
  }
  for (let i = 0; i < 40; i++) b.rock('rock', b.between(HILL.minX - 20, HILL.maxX + 20), GORGE.bed + 0.3, b.between(GORGE.south + 1, GORGE.north - 1), b.between(0.8, 2.4), b.between(0.6, 1.6), b.between(0.8, 2), { ry: b.random() * 6, tint: 0.5 });
  b.finish('gorge', false);
}

function oldWall(b: Builder): void {
  for (const [from, to] of WALL_PARTS) {
    b.blocker((from + to) / 2, -0.5, WALL_Z, to - from, 3.2, 0.9);
    for (let row = 0; row < 5; row++) for (let x = from + (row % 2 ? 0.1 : 0.45); x < to - 0.2;) { const w = Math.min(to - x, b.between(0.55, 1.05)); b.rock('rock', x + w / 2, 0.2 + row * 0.4, WALL_Z + b.between(-0.05, 0.05), w * 1.12, 0.52, 0.92 - row * 0.07, { tint: b.between(1.1, 1.7), rough: 0.05, tile: 1.8 }); x += w; }
    for (let x = from + 0.2; x < to; x += 0.42) b.rock('rock', x, 2.12, WALL_Z, 0.34, 0.46, 0.62, { ry: b.between(-0.2, 0.2), rz: 0.16, tint: b.between(1, 1.5), rough: 0.04, tile: 1.6 }); b.finish('old-wall', true);
  }
  for (const g of GAPS) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.rock('rock', g.x + s * b.between(3.8, 5.6), 0.08, WALL_Z + b.between(0.9, 2.4) * (i % 2 ? 1 : -1), b.between(0.3, 0.6), 0.3, b.between(0.3, 0.5), { ry: b.random() * 6, tint: 1.3 });
  b.finish('fallen-stones', true);
}

function edges(b: Builder): void {
  const bush = (x: number, z: number) => b.rock('bark', x, hillHeight(x, z) + 0.45, z, b.between(1.3, 2.1), b.between(1.1, 1.8), b.between(1.2, 1.8), { ry: b.random() * 6, tint: [0.32, 0.38, 0.2], rough: 0.3, tile: 1.2 });
  for (let z = HILL.minZ - 1; z < HILL.maxZ + 1; z += 1.7) { if ((z < GORGE.south - 1 || z > GORGE.north + 1) && Math.abs(z - WALL_Z) > 1.4) { bush(HILL.minX - 1.6, z); bush(HILL.maxX + 1.6, z); } if (Math.round(z) % 9 === 0) b.finish('thorn', true); }
  for (let x = HILL.minX; x < HILL.maxX; x += 1.8) if (Math.abs(x - HX) > 3) bush(x, HILL.minZ - 1.8); b.finish('thorn', true);
  const branch = (x: number, y: number, z: number, a: number, up: number, length: number, thick: number, level: number) => { const to: Rgb = [x + Math.cos(a) * Math.cos(up) * length, y + Math.sin(up) * length, z + Math.sin(a) * Math.cos(up) * length]; b.beam('bark', [x, y, z], to, thick, { tint: 0.7 }, thick * 0.8); if (level < 3) for (let i = 0; i < 3; i++) { const t = 0.5 + i * 0.22; branch(lerp(x, to[0], t), lerp(y, to[1], t), lerp(z, to[2], t), a + i * 2.1 + b.random(), 0.3 + b.random() * 0.6, length * b.between(0.45, 0.66), thick * 0.52, level + 1); } };
  // Bare trees, on the slopes where nobody walks.
  for (const [x, z] of [[-34, -44], [-38, -14], [-33, 6], [-40, 24], [-30, 40], [-12, 44], [9, 40], [27, 44], [36, 27], [34, 2], [40, -16], [33, -42], [16, -60], [-18, -62], [-6, 56], [18, 58]]) { branch(HX + x, hillHeight(HX + x, z) - 0.3, z, b.random() * 6, 1.4, b.between(2.4, 3.8), 0.3, 0); b.finish('tree', true); }
}

function road(b: Builder): void {
  b.setFrame(HX + 11, 0, -43, 0); cart(b, 0, 0, 0.5); b.setFrame(0, 0, 0); crate(b, HX + 13.6, -41.8, 0.7); crate(b, HX + 13.9, -40.9, 0.5); fence(b, HX - 20, -40, HX - 12, -40.6, 0.3);
  // The runes at the broken bridge: one for each hero.
  for (const r of RUNES) { b.setFrame(r.x, 0, r.z, 0); b.solid('ancient', 0, 0, 0, 0.8, 1.35, 0.4, { tint: 1, ground: 0.3 }); b.box(r.side === 'flame' ? 'gold' : 'metal', 0, 1.35, 0, 0.9, 0.09, 0.5, { tint: r.side === 'flame' ? 1 : 0.35 }); } b.setFrame(0, 0, 0);
  // What is left of the old bridge: two posts on each bank.
  for (const z of [GORGE.south - 0.6, GORGE.north + 0.6]) for (const s of [-1, 1]) { b.solid('wood', HX + s * 4.2, -0.4, z, 0.3, b.between(1.3, 1.9), 0.3, { tint: 0.6, rough: 0.03 }); b.beam('cloth', [HX + s * 4.2, 1, z], [HX + s * 4.1, 0.1, z + 0.4], 0.04); }
  b.finish('road', true);
}
function field(b: Builder): void {
  // An old burying ground, beyond the wall. The dead come from here.
  for (const [x, z] of [[-5, 27], [-2, 27.4], [6, 26.6], [13, 27.6], [23, 25], [-14, 27.4], [-23, 20]]) grave(b, HX + x, z, Math.abs(x) % 3);
  for (const x of [-7, 8]) for (let i = 0; i < 5; i++) b.rock('rock', HX + x + b.between(-0.06, 0.06), 0.15 + i * 0.3, 34, 1.3 - i * 0.18, 0.38, 1.1 - i * 0.16, { ry: b.random() * 6, tint: 1.4 });
  b.finish('field', true);
}

/** The heaps, all of one shape for each material. */
function heaps(scene: Scene, materials: Materials, root: TransformNode): Map<string, Mesh> {
  const list = new Map<string, Mesh>(), r = randomFrom(44), shape = (name: string, draw: (b: MeshBatch) => void) => { const b = new MeshBatch(); draw(b); const m = Mesh.MergeMeshes(b.build(name, scene, materials, null, false), true, true, undefined, false, true)!; m.isVisible = false; m.isPickable = false; m.receiveShadows = true; return m; };
  const timber = shape('timber-heap', (b) => { for (const [x, y, z, a] of [[-0.22, 0.02, 0, 0.05], [0.04, 0.02, 0.05, -0.04], [0.28, 0.02, -0.05, 0.1], [-0.08, 0.18, 0, -0.1], [0.17, 0.18, 0.03, 0.12], [0.03, 0.34, 0, 0.3]]) b.box('wood', x, y, z, 0.2, 0.15, 1.5, { ry: a, tint: 1.15, rough: 0.012 }); });
  const stone = shape('stone-heap', (b) => { for (const [x, y, z, a] of [[-0.3, 0, 0, 0.2], [0.18, 0, 0.16, -0.3], [0.1, 0, -0.3, 0.9], [-0.2, 0, 0.42, 1.2], [-0.08, 0.24, 0, 0.5], [0.42, 0, -0.1, 0.1]]) b.box('masonry', x, y, z, 0.42, 0.24, 0.3, { ry: a, tint: 1.25, rough: 0.02, tile: 1.1 }); });
  for (const h of HEAPS) { const m = (h.material === 'timber' ? timber : stone).createInstance(`heap:${h.id}`) as unknown as Mesh; m.position.set(h.x, 0, h.z); m.rotation.y = r() * 6; m.parent = root; m.isPickable = false; list.set(h.id, m); }
  return list;
}
function beam(scene: Scene, materials: Materials, root: TransformNode): TransformNode {
  const node = new TransformNode('roof-beam', scene), b = new MeshBatch(); node.parent = root; node.position.set(BEAM.x, 0, BEAM.z); node.rotation.y = 0.35;
  b.beam('wood', [-2.6, 0.26, 0], [2.6, 0.2, 0], 0.46, { tint: 1, rough: 0.02 }, 0.5); for (const s of [-1.4, 0.4, 1.7]) b.beam('metal', [s, 0.24, 0], [s + 0.09, 0.24, 0], 0.52, { tint: 0.4 }, 0.56); b.beam('wood', [-0.8, 0.1, 0.5], [0.9, 0.12, 0.7], 0.2, { tint: 0.8 }); b.build('beam', scene, materials, node, false); return node;
}

/** One of the four stones: a pillar with a face that turns, and a place in the air above it for the sign that it needs. */
function signStone(scene: Scene, materials: Materials, b: Builder, root: TransformNode, s: (typeof STONES)[number]): HillParts['stones'][number] {
  const sun = s.side === 'flame', colour = sun ? SOLARA_COLOUR : UMBRA_COLOUR, yaw = Math.atan2(s.x - BEACON.x, s.z - BEACON.z) + Math.PI;
  b.setFrame(s.x, 0, s.z, yaw); b.solid('ancient', 0, 0, 0, 0.95, 0.4, 0.95, { tint: 0.9, ground: 0.4 }); b.solid('ancient', 0, 0.4, 0, 0.62, 1.1, 0.42, { tint: 1.1 }); b.beam(sun ? 'gold' : 'metal', [-0.36, 1.06, 0], [0.36, 1.06, 0], 0.07, { tint: sun ? 1 : 0.4 }, 0.5); b.finish('sign-stone', true); b.setFrame(0, 0, 0);
  const node = new TransformNode('sign-stone', scene); node.parent = root; node.position.set(s.x, 0, s.z); node.rotation.y = yaw;
  const sign = (name: string, size: number, strength: number, c: Color3, additive = false) => SIGNS.map((g) => { const p = CreatePlane(name, { size }, scene); p.material = materials.drawn(`coop:${name}:${g}:${c.r > 0.9}`, 256, (ctx, n) => drawGlyph(ctx, n, g), { emissive: c.scale(strength), additive }); p.parent = node; p.isPickable = false; p.setEnabled(false); return p; });
  // The face shows its present sign to everybody, on both sides.
  const front = sign('face', 0.56, 0.75, colour), back = sign('face', 0.56, 0.75, colour); front.forEach((p) => { p.position.set(0, 0.75, 0.225); p.rotation.y = Math.PI; }); back.forEach((p) => p.position.set(0, 0.75, -0.225));
  // What it needs burns in the colour of the hero who can see it, which is the other one.
  const above = sign('need', 0.95, sun ? 2.4 : 1.7, sun ? UMBRA_COLOUR : SOLARA_COLOUR, true); above.forEach((p) => { p.position.y = 2.25; p.billboardMode = Mesh.BILLBOARDMODE_Y; });
  let shown: number | null = null;
  return { turn: (k) => [front, back].forEach((l) => l.forEach((p, i) => p.setEnabled(i === k))), need: (k) => { shown = k; above.forEach((p, i) => p.setEnabled(i === k)); }, spin: (t) => { if (shown !== null) above[shown].position.y = 2.25 + Math.sin(t * 1.4 + s.x) * 0.06; } };
}

function runes(scene: Scene, materials: Materials, root: TransformNode): HillParts['runes'] {
  return RUNES.map((r) => { const sun = r.side === 'flame', p = CreatePlane('rune', { size: 0.66 }, scene); p.material = materials.drawn(`coop:rune:${r.side}`, 256, (c, n) => drawGlyph(c, n, sun ? 'sun' : 'moon'), { emissive: (sun ? SOLARA_COLOUR : UMBRA_COLOUR).scale(1.6), additive: true }); p.position.set(r.x, 0.82, r.z - 0.212); p.parent = root; p.isPickable = false; return { mesh: p, side: r.side }; });
}
function beacon(scene: Scene, materials: Materials, b: Builder, root: TransformNode, atmosphere: Atmosphere): Pick<HillParts, 'burn' | 'hood'> {
  const { x, z, top } = BEACON; b.setFrame(x, 0, z);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.rock('rock', Math.cos(a) * 2.1, 0.05, Math.sin(a) * 2.1, 0.7, 0.3, 0.5, { ry: a, tint: 1.3 }); }
  b.lathe('masonry', 0, 0, 0, [[1.5, 0], [1.5, 0.3], [1.28, 0.34], [1.12, 1.25], [1.32, 1.35], [1.32, 1.55], [0.001, 1.55]], 1, 1, { sides: 10, tint: 1, tile: 1.4, ground: 0.3 }); b.blocker(0, 0, 0, 2.5, 2.6, 2.5); b.blocker(0, 0, 0, 2.5, 2.6, 2.5, Math.PI / 4);
  // An iron basket, with timber laid ready in it.
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, c = Math.cos(a), s = Math.sin(a); b.beam('metal', [c * 0.62, 1.55, s * 0.62], [c * 0.98, 2.35, s * 0.98], 0.06, { tint: 0.35 }); const n = a + 0.6283; for (const [y, r] of [[1.95, 0.8], [2.33, 0.97]]) b.beam('metal', [c * r, y, s * r], [Math.cos(n) * r, y, Math.sin(n) * r], 0.06, { tint: 0.35 }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7; b.beam('charred', [Math.cos(a) * 0.75, 1.62, Math.sin(a) * 0.75], [Math.cos(a) * -0.2, 2.45, Math.sin(a) * -0.2], 0.15, { tint: 2.4 }); }
  b.finish('beacon', true);
  // The horn, on its post.
  b.setFrame(HORN.x, 0, HORN.z, 0.5); b.solid('wood', 0, 0, 0, 0.16, 1.7, 0.16, { tint: 0.7, rough: 0.02 }); b.beam('wood', [-0.4, 1.5, 0], [0.4, 1.5, 0], 0.08, { tint: 0.7 });
  for (let i = 0; i < 7; i++) { const at = (k: number): Rgb => [-0.42 + k * 0.13, 1.32 - Math.sin(k / 7 * 3.14) * 0.2, 0.1], r = 0.045 + i * 0.017; b.beam('paper', at(i), at(i + 1.1), r * 2, { tint: 0.9 }, r * 2); } b.finish('horn', true);
  b.setFrame(0, 0, 0);
  // The hood that keeps it shut. It slides back when the stones are right.
  const hood = new TransformNode('hood', scene), h = new MeshBatch(); hood.parent = root; hood.position.set(x, 2.35, z); h.lathe('metal', 0, 0, 0, [[1.12, 0], [1.02, 0.42], [0.6, 0.78], [0.14, 0.95], [0.001, 0.96]], 1, 1, { sides: 12, tint: 0.4 }); h.lathe('gold', 0, 0.02, 0, [[1.13, 0], [1.15, 0.04], [1.12, 0.08]], 1, 1, { sides: 24, tint: 0.8 }); h.build('hood', scene, materials, hood, false);
  let step = 0, flames: ReturnType<Atmosphere['addFlame']>[] = [];
  return { hood, burn: (level) => {
    const want = level <= 0 ? 0 : level < 0.25 ? 1 : level < 0.5 ? 2 : level < 0.8 ? 3 : 4; if (want === step) return; step = want; flames.forEach((f) => atmosphere.removeFlame(f)); flames = []; if (!want) return;
    const size = [0, 0.9, 1.5, 2.1, 2.8][want]; flames.push(atmosphere.addFlame(x, top, z, size, root)); if (want > 1) for (const [dx, dz] of [[0.4, 0.2], [-0.35, 0.3], [0.05, -0.4]]) flames.push(atmosphere.addFlame(x + dx, top - 0.05, z + dz, size * 0.6, root, false)); const l = flames[0].light!; l.y = top + 1.4; l.range = 16 + want * 5; l.intensity = 6 + want * 3;
  } };
}
