/**
 * Loads the people: bodies, clothes and skeletons made by tools/art/people.py and saved as .glb files, the common format for
 * 3D models. You can open them in Blender or at gltf-viewer.donmccurdy.com.
 *
 * A model has bones inside it. Every point of the skin follows up to four nearby bones ("skinning"), so elbows and knees
 * bend smoothly instead of looking like joined tubes.
 *
 * Files that are written for right-handed software have x pointing the other way from Babylon, so x is mirrored here once.
 */
import { Bone, BoundingInfo, Color3, Constants, Matrix, Mesh, PBRMaterial, Skeleton, Texture, TransformNode, Vector3, VertexData, type Scene } from '@babylonjs/core';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { asset } from '../game/Assets';
import type { MaterialKey, Materials } from '../world/Materials';
import { Detail, type Part, type Person } from '../world/Detail';
import { MoonEdgePlugin } from '../world/Shaders';
import { MODEL_FILES } from './Appearance';
import { darkenMouth, Face, loadFaces, MOVING_PARTS } from './Face';

export interface Piece { material: string; positions: Float32Array; normals: Float32Array; uvs: Float32Array; colours: Float32Array; joints: Float32Array; weights: Float32Array; indices: Uint32Array;
  /** Shorter lists of triangles over the same points, for when the person is far away. An empty one means that the part is not drawn. */
  levels: Uint32Array[] }
interface Packed { byteOffset: number; byteLength: number; byteStride: number; count: number; mode: string; filter?: string }
interface Joint { name: string; parent: number; at: [number, number, number]; inverse: number[] }
interface Model { pieces: Piece[]; joints: Joint[] }

const models = new Map<string, Model>();

/** Downloads every model. Call once, before the game is built. */
export async function loadPeople(): Promise<void> {
  await MeshoptDecoder.ready;
  await Promise.all([loadFaces(), ...[...MODEL_FILES.map((name) => ['people', name]), ['animals', 'cat']].map(async ([folder, name]) => {
    const reply = await fetch(asset(`${folder}/${name}.glb`));
    if (!reply.ok) throw new Error(`Model ${name} could not be loaded (${reply.status}).`);
    models.set(name, read(await reply.arrayBuffer()));
  })]);
  for (const m of models.values()) darkenMouth(m.pieces);
}

/** Reads the parts of the .glb format that our own models use. tools/art/squeeze.mjs packs them small, and this unpacks them. */
export function read(file: ArrayBuffer): Model {
  const view = new DataView(file), length = view.getUint32(12, true), doc = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length))), start = 28 + length;
  const unpack = (v: { byteOffset?: number; byteLength: number; extensions?: Record<string, Packed> }): ArrayBuffer => {
    const p = v.extensions?.EXT_meshopt_compression; if (!p) { const at = start + (v.byteOffset ?? 0); return file.slice(at, at + v.byteLength); }
    const out = new Uint8Array(p.count * p.byteStride); MeshoptDecoder.decodeGltfBuffer(out, p.count, p.byteStride, new Uint8Array(file, start + p.byteOffset, p.byteLength), p.mode, p.filter); return out.buffer;
  };
  const values = (index: number): Float32Array | Uint32Array => {
    const a = doc.accessors[index], v = doc.bufferViews[a.bufferView], n = a.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 } as Record<string, number>)[a.type], data = unpack(v);
    if (a.componentType === 5126) return new Float32Array(data, 0, n);
    if (a.componentType === 5125) return new Uint32Array(data, 0, n);
    if (a.componentType === 5123) return Uint32Array.from(new Uint16Array(data, 0, n));
    if (a.componentType === 5122) { const raw = new Int16Array(data, 0, a.count * 4); return Float32Array.from({ length: n }, (_, i) => raw[Math.floor(i / 3) * 4 + i % 3] / 32767); } // Normals: three values, then a gap.
    const raw = new Uint8Array(data, 0, n), size = a.normalized ? 255 : 1; return Float32Array.from(raw, (x) => x / size);
  };
  const flip = (a: Float32Array) => { for (let i = 0; i < a.length; i += 3) a[i] = -a[i]; return a; };
  const upright = (a: Float32Array) => { for (let i = 1; i < a.length; i += 2) a[i] = 1 - a[i]; return a; }; // This format counts pictures from the top.
  const pieces = doc.meshes.map((m: { primitives: { attributes: Record<string, number>; indices: number; material: number; extras?: { levels: number[] } }[] }): Piece => {
    const p = m.primitives[0], at = p.attributes, f = (k: string) => values(at[k]) as Float32Array;
    return { material: doc.materials[p.material].name, positions: flip(f('POSITION')), normals: flip(f('NORMAL')), uvs: upright(f('TEXCOORD_0')), colours: f('COLOR_0'), joints: f('JOINTS_0'), weights: f('WEIGHTS_0'), indices: values(p.indices) as Uint32Array, levels: (p.extras?.levels ?? []).map((i) => (i < 0 ? new Uint32Array(0) : values(i) as Uint32Array)) };
  });
  const skin = doc.skins[0], inverse = values(skin.inverseBindMatrices) as Float32Array, parent = new Map<number, number>();
  doc.nodes.forEach((n: { children?: number[] }, i: number) => n.children?.forEach((c) => parent.set(c, i)));
  const joints = skin.joints.map((node: number, i: number): Joint => {
    const n = doc.nodes[node], m = Array.from(inverse.slice(i * 16, i * 16 + 16));
    for (const k of [1, 2, 4, 8, 12]) m[k] = -m[k]; // Mirrors the matrix in x.
    return { name: n.name, parent: parent.get(node) ?? -1, at: [-n.translation[0], n.translation[1], n.translation[2]], inverse: m };
  });
  return { pieces, joints };
}

export interface Figure { joints: Record<string, TransformNode>; meshes: Mesh[]; skeleton: Skeleton; face: Face | null; /** How closely the figure is seen now (Detail.ts). */ seen: Person }

/** A loaded model and its joints, ready to have surfaces put on it. The joints are ordinary nodes: turn them and the body follows. */
export function createSkeleton(scene: Scene, file: string, parent: TransformNode): { model: Model; joints: Record<string, TransformNode>; skeleton: Skeleton } {
  const model = models.get(file);
  if (!model) throw new Error(`Model ${file} has not been loaded.`);
  const skeleton = new Skeleton(file, file, scene), nodes: TransformNode[] = [], bones: Bone[] = [], bind: Matrix[] = [], joints: Record<string, TransformNode> = {};
  model.joints.forEach((j, i) => {
    const node = new TransformNode(j.name, scene); node.parent = j.parent < 0 ? parent : nodes[j.parent]; node.position.set(...j.at); nodes.push(node); joints[j.name] = node;
    const world = Matrix.Invert(Matrix.FromArray(j.inverse)); bind.push(world);
    const local = j.parent < 0 ? world : world.multiply(Matrix.Invert(bind[j.parent])), bone = new Bone(j.name, skeleton, j.parent < 0 ? null : bones[j.parent], Matrix.Translation(...j.at), null, local, i);
    bone.linkTransformNode(node); bones.push(bone);
  });
  return { model, joints, skeleton };
}

/** Creates one person from a loaded model. */
export function createFigure(scene: Scene, materials: Materials, file: string, parent: TransformNode, look: { dead?: boolean; eyes?: [number, number, number] }): Figure {
  const { model, joints, skeleton } = createSkeleton(scene, file, parent);
  const parts: Part[] = [], meshes = model.pieces.map((p) => {
    const mesh = new Mesh(p.material, scene), data = new VertexData(), all = allLevels(p);
    data.positions = p.positions; data.normals = p.normals; data.uvs = p.uvs; data.colors = p.colours; data.indices = all.indices; data.matricesIndices = p.joints; data.matricesWeights = p.weights;
    data.applyToMesh(mesh, MOVING_PARTS.test(p.material)); parts.push({ mesh, ranges: all.ranges }); mesh.skeleton = skeleton; mesh.numBoneInfluencers = 4; mesh.parent = parent; mesh.material = surface(scene, materials, p.material, look);
    mesh.hasVertexAlpha = p.material === 'beard'; mesh.isPickable = false; mesh.receiveShadows = true; mesh.setBoundingInfo(new BoundingInfo(new Vector3(-1.1, -0.2, -1.1), new Vector3(1.1, 2.3, 1.1))); mesh.doNotSyncBoundingInfo = false;
    return mesh;
  });
  return { joints, meshes, skeleton, face: Face.of(model.pieces, meshes), seen: Detail.of(scene).add(parts, parent) };
}

const joined = new WeakMap<Piece, { indices: Uint32Array; ranges: [number, number][] }>();
/** The three lists of triangles of a part, one after the other in a single list, and where each begins. */
function allLevels(p: Piece): { indices: Uint32Array; ranges: [number, number][] } {
  let all = joined.get(p); if (all) return all;
  const lists = [p.indices, ...p.levels]; while (lists.length < 3) lists.push(lists[lists.length - 1]);
  const indices = new Uint32Array(lists.reduce((n, l) => n + l.length, 0)); let at = 0;
  const ranges = lists.map((l): [number, number] => { indices.set(l, at); at += l.length; return [at - l.length, l.length]; });
  joined.set(p, all = { indices, ranges }); return all;
}

const made = new WeakMap<Scene, Map<string, PBRMaterial>>();

/** Matches a material name from the model with a surface. Colours in the file are stored halved, hence the 2. */
function surface(scene: Scene, materials: Materials, name: string, look: { dead?: boolean; eyes?: [number, number, number] }): PBRMaterial {
  let cache = made.get(scene); if (!cache) made.set(scene, cache = new Map());
  const [kind, picture] = name.split(':'), key = `${name}:${look.dead ? 'dead' : ''}:${kind === 'eyes' ? look.eyes ?? '' : ''}`, old = cache.get(key); if (old) return old;
  const image = (file: string) => { const t = new Texture(asset(`people/${file}.webp`), scene); t.anisotropicFilteringLevel = 8; return t; };
  let m: PBRMaterial;
  // Polished steel for a general: plain, with none of the rust and wear in the picture used for other metal.
  if (kind === 'plate') { m = new PBRMaterial(key, scene); m.metallic = 0.78; m.roughness = 0.36; m.maxSimultaneousLights = 6; m.albedoColor = new Color3(0.62, 0.62, 0.66); cache.set(key, m); return m; }
  if (!picture && kind !== 'beard') {
    const base = materials.get(kind as MaterialKey); m = base.clone(`worn:${kind}`); m.albedoTexture = base.albedoTexture; m.bumpTexture = base.bumpTexture; m.metallicTexture = base.metallicTexture; m.albedoColor = new Color3(2, 2, 2);
  } else {
    m = new PBRMaterial(key, scene); m.metallic = 0; m.maxSimultaneousLights = 6; m.albedoColor = new Color3(2, 2, 2);
    if (kind === 'skin') { m.albedoTexture = image(look.dead ? 'skin_dead' : `skin_${picture}`); m.bumpTexture = image('skin_n'); m.bumpTexture.level = 0.8; m.roughness = look.dead ? 0.66 : 0.5; }
    else if (kind === 'eyes') { m.albedoTexture = image(look.dead ? 'eyes_dead' : `eyes_${picture}`); m.roughness = 0.07; if (look.eyes) { m.emissiveTexture = m.albedoTexture; m.emissiveColor = new Color3(...look.eyes).scale(1.5); } }
    else if (kind === 'beard') { m.albedoTexture = image('fur'); const t = m.albedoTexture as Texture; t.uScale = t.vScale = 11; m.roughness = 0.75; }
    else { m.albedoTexture = image(kind === 'hair' ? `hair_${picture}` : picture); m.roughness = kind === 'hair' ? 0.5 : 0.8; m.backFaceCulling = false; m.twoSidedLighting = kind === 'hair'; }
    if (kind === 'hair') { m.albedoTexture!.hasAlpha = true; m.useAlphaFromAlbedoTexture = true; m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = 0.42; }
    if (kind === 'brow' || kind === 'lash' || kind === 'beard') { m.albedoTexture!.hasAlpha = true; m.useAlphaFromAlbedoTexture = true; m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND; m.zOffset = -1; m.alphaMode = Constants.ALPHA_COMBINE; }
  }
  if (kind !== 'eyes') new MoonEdgePlugin(m);
  cache.set(key, m); return m;
}
