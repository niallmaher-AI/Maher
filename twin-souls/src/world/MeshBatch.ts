/**
 * MeshBatch collects many small shapes and joins them into one mesh per material.
 *
 * Why: the graphics card is quick at drawing triangles but slow at being told to start drawing a new object. A ruined house
 * is about 200 beams, stones and boards. Joined, it needs about six "draw calls" instead of 200.
 */
import { CreateBoxVertexData, CreateCylinderVertexData, CreateIcoSphereVertexData, CreateSphereVertexData, Matrix, Mesh, Quaternion, Vector3, VertexData, type Scene, type TransformNode } from '@babylonjs/core';
import type { Materials, MaterialKey } from './Materials';
import { hash, noise } from './Noise';

export interface ShapeOptions {
  /** Rotation in radians around each axis. */
  rx?: number; ry?: number; rz?: number;
  /** Brightness or colour multiplier. A single number is grey. */
  tint?: number | [number, number, number];
  /** Extra darkening at the bottom of the shape: a cheap stand-in for soft contact shadows. */
  ground?: number;
  /** Extra darkening at the top, for soot. */
  soot?: number;
  /** Metres covered by one repeat of the texture. */
  tile?: number;
  /** Moves corners randomly by up to this many metres, so that nothing looks machine-made. */
  rough?: number;
  /** How much higher the top is at its +x end than at its -x end, in metres. Makes the sloping top of a broken wall. */
  slope?: number;
}

interface Buffers { positions: number[]; normals: number[]; uvs: number[]; colours: number[]; indices: number[] }

/** Materials whose pattern should run along the length of a beam. */
const GRAINED = new Set<MaterialKey>(['wood', 'planks', 'charred', 'leather', 'metal', 'bark']);
/** Materials with a pattern that must run on unbroken from one piece to the next, as stone courses do along a wall. */
const JOINED = new Set<MaterialKey>(['masonry', 'plaster', 'flagstone', 'ancient']);
const UNIT_BOX = CreateBoxVertexData({ size: 1 });
const ROCKS = CreateIcoSphereVertexData({ radius: 0.5, subdivisions: 2, flat: true });
const UNIT_BALL = CreateSphereVertexData({ diameter: 1, segments: 8 });
const cylinders = new Map<string, VertexData>();
function unitCylinder(sides: number, topRatio: number): VertexData {
  const key = `${sides}:${topRatio}`;
  let v = cylinders.get(key);
  if (!v) { v = CreateCylinderVertexData({ height: 1, diameterBottom: 1, diameterTop: topRatio, tessellation: sides }); cylinders.set(key, v); }
  return v;
}

export class MeshBatch {
  private readonly parts = new Map<MaterialKey, Buffers>();
  private frame = Matrix.Identity();
  private seed = 1;
  /** Fixes the random variation of the next shapes, so that rebuilding a mesh does not change how each part looks. */
  startAt(seed: number): void { this.seed = seed; }

  /** Everything added after this is placed relative to this point and turned by `rotation`. */
  setFrame(x: number, y: number, z: number, rotation = 0): void {
    this.frame = Matrix.RotationY(rotation).multiply(Matrix.Translation(x, y, z));
  }

  /** A box. x, z are its centre; y is its BASE, which is easier when building upwards from the ground. */
  box(material: MaterialKey, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: ShapeOptions = {}): void {
    this.shape(material, UNIT_BOX, x, y + sy / 2, z, sx, sy, sz, o);
  }
  /** A box between two points, such as a beam or rafter. */
  beam(material: MaterialKey, a: [number, number, number], b: [number, number, number], thickness: number, o: ShapeOptions = {}, width = thickness): void {
    const from = new Vector3(...a), to = new Vector3(...b), dir = to.subtract(from), length = dir.length();
    const yaw = Math.atan2(dir.x, dir.z), pitch = -Math.asin(dir.y / length);
    const mid = from.add(to).scale(0.5);
    this.shape(material, UNIT_BOX, mid.x, mid.y, mid.z, width, thickness, length, { ...o, rx: pitch, ry: yaw });
  }
  cylinder(material: MaterialKey, x: number, y: number, z: number, diameter: number, height: number, o: ShapeOptions & { sides?: number; top?: number } = {}): void {
    this.shape(material, unitCylinder(o.sides ?? 12, o.top ?? 1), x, y + height / 2, z, diameter, height, diameter, o);
  }
  rock(material: MaterialKey, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: ShapeOptions = {}): void {
    this.shape(material, ROCKS, x, y, z, sx, sy, sz, { rough: Math.min(sx, sy, sz) * 0.22, ...o });
  }

  /** A smooth ball, stretched to any size. x, y, z are its centre. */
  ball(material: MaterialKey, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: ShapeOptions = {}): void {
    this.shape(material, UNIT_BALL, x, y, z, sx, sy, sz, o);
  }
  /** A shape turned on a lathe: a list of [radius, height] rings, squashed by `wide` and `deep`. Good for bodies and limbs. */
  lathe(material: MaterialKey, x: number, y: number, z: number, profile: [number, number][], wide = 1, deep = 1, o: ShapeOptions & { sides?: number } = {}): void {
    const sides = o.sides ?? 12, positions: number[] = [], indices: number[] = [], normals: number[] = [];
    for (const [r, h] of profile) for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2;
      positions.push(Math.sin(a) * r * wide, h, Math.cos(a) * r * deep);
    }
    for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < sides; i++) {
      const a = j * (sides + 1) + i, c = a + 1, d = a + sides + 1, e = d + 1;
      indices.push(a, c, d, c, e, d);
    }
    VertexData.ComputeNormals(positions, indices, normals);
    // The surface must face away from the axis, whether the profile was listed upwards or downwards.
    let outward = 0;
    for (let i = 0; i < positions.length; i += 3) outward += positions[i] * normals[i] + positions[i + 2] * normals[i + 2];
    if (outward < 0) { indices.reverse(); for (let i = 0; i < normals.length; i++) normals[i] *= -1; }
    // The first and last corner of each ring are the same point, so give them the same normal. Otherwise a seam shows.
    for (let j = 0; j < profile.length; j++) for (let k = 0; k < 3; k++) {
      const a = (j * (sides + 1)) * 3 + k, b = a + sides * 3, m = (normals[a] + normals[b]) / 2;
      normals[a] = normals[b] = m;
    }
    const data = new VertexData(); data.positions = positions; data.indices = indices; data.normals = normals;
    this.shape(material, data, x, y, z, 1, 1, 1, { tile: 0.6, ...o });
  }

  private shape(material: MaterialKey, source: VertexData, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: ShapeOptions): void {
    const local = Matrix.Compose(Vector3.One(), Quaternion.RotationYawPitchRoll(o.ry ?? 0, o.rx ?? 0, o.rz ?? 0), new Vector3(x, y, z)).multiply(this.frame);
    const b = this.buffers(material);
    const p = source.positions!, n = source.normals!, start = b.positions.length / 3, tile = o.tile ?? 2;
    const seed = this.seed++, shiftU = hash(seed, 1) * 7, shiftV = hash(seed, 2) * 7;
    const tint: [number, number, number] = typeof o.tint === 'number' ? [o.tint, o.tint, o.tint] : o.tint ?? [1, 1, 1];
    const joined = JOINED.has(material) && !o.rx && !o.rz, cy = Math.cos(o.ry ?? 0), sy2 = Math.sin(o.ry ?? 0);
    const du = joined ? x * cy - z * sy2 : 0, dv = joined ? y : 0, dw = joined ? x * sy2 + z * cy : 0;
    const v = new Vector3(), w = new Vector3();
    for (let i = 0; i < p.length; i += 3) {
      let lx = p[i] * sx, ly = p[i + 1] * sy, lz = p[i + 2] * sz;
      if (o.slope && p[i + 1] > 0) ly += p[i] * o.slope;
      if (o.rough) {
        // The offset depends only on the corner's position, so corners shared by several faces stay joined.
        const a = Math.round(p[i] * 50), c = Math.round(p[i + 1] * 50) * 131 + Math.round(p[i + 2] * 50);
        lx += (hash(a, c, seed) - 0.5) * 2 * o.rough; ly += (hash(a, c, seed + 1) - 0.5) * 2 * o.rough; lz += (hash(a, c, seed + 2) - 0.5) * 2 * o.rough;
      }
      Vector3.TransformCoordinatesFromFloatsToRef(lx, ly, lz, local, v);
      b.positions.push(v.x, v.y, v.z);
      // Correct the normal for the shape's stretch, then rotate it.
      const nx = n[i] / sx, ny = n[i + 1] / sy, nz = n[i + 2] / sz, l = Math.hypot(nx, ny, nz) || 1;
      Vector3.TransformNormalFromFloatsToRef(nx / l, ny / l, nz / l, local, w);
      b.normals.push(w.x, w.y, w.z);
      // Project the texture along whichever axis the face points at, in real metres.
      const ax = Math.abs(nx / l), ay = Math.abs(ny / l), az = Math.abs(nz / l);
      const [tu, tv] = ax >= ay && ax >= az ? [lz + dw, ly + dv] : ay >= az ? [lx + du, lz + dw] : [lx + du, ly + dv];
      // Long thin pieces keep the grain running along their length.
      const alongZ = sz > sx * 2 && sz > sy * 2, alongX = sx > sz * 2 && sx > sy * 2;
      const grainFlip = GRAINED.has(material) && ((alongZ && !(ay >= ax && ay >= az)) || (alongX && !(ax >= ay && ax >= az)));
      b.uvs.push((grainFlip ? tv : tu) / tile + (joined ? 0 : shiftU), (grainFlip ? tu : tv) / tile + (joined ? 0 : shiftV));
      const h = p[i + 1] + 0.5, shade = (1 - (o.ground ?? 0) * (1 - h)) * (1 - (o.soot ?? 0) * h);
      b.colours.push(tint[0] * shade, tint[1] * shade, tint[2] * shade, 1);
    }
    for (const i of source.indices!) b.indices.push(start + i);
  }

  /**
   * A flat patch divided into a grid, pushed in and out by noise. Used for cave walls, floors and ceilings.
   * `u` and `v` are the two edges leaving `origin`; the visible side faces along `normal`.
   */
  patch(material: MaterialKey, origin: [number, number, number], u: [number, number, number], v: [number, number, number], normal: [number, number, number], depth: number, o: ShapeOptions = {}): void {
    const lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.round(lu / 0.9)), nv = Math.max(1, Math.round(lv / 0.9));
    const b = this.buffers(material), start = b.positions.length / 3, tile = o.tile ?? 3;
    const positions: number[] = [], indices: number[] = [], normals: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv;
      let x = origin[0] + u[0] * s + v[0] * t, y = origin[1] + u[1] * s + v[1] * t, z = origin[2] + u[2] * s + v[2] * t;
      const push = depth * noise(x * 0.9 + z * 0.37, y * 0.9 + z * 0.8, 77);
      x += normal[0] * push; y += normal[1] * push; z += normal[2] * push;
      positions.push(x, y, z);
      b.uvs.push(s * lu / tile, t * lv / tile);
      const shade = (typeof o.tint === 'number' ? o.tint : 1) * (1 - (o.ground ?? 0) * (1 - t)) * (1 - (o.soot ?? 0) * t);
      b.colours.push(shade, shade, shade, 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, c = a + 1, d = a + nu + 1, e = d + 1;
      indices.push(a, c, d, c, e, d);
    }
    VertexData.ComputeNormals(positions, indices, normals);
    // A triangle is only visible from one side. If ours face the wrong way, reverse them.
    let facing = 0;
    for (let i = 0; i < normals.length; i += 3) facing += normals[i] * normal[0] + normals[i + 1] * normal[1] + normals[i + 2] * normal[2];
    const sign = facing < 0 ? -1 : 1;
    if (sign < 0) indices.reverse();
    const p = new Vector3(), q = new Vector3();
    for (let i = 0; i < positions.length; i += 3) {
      Vector3.TransformCoordinatesFromFloatsToRef(positions[i], positions[i + 1], positions[i + 2], this.frame, p);
      Vector3.TransformNormalFromFloatsToRef(normals[i] * sign, normals[i + 1] * sign, normals[i + 2] * sign, this.frame, q);
      b.positions.push(p.x, p.y, p.z); b.normals.push(q.x, q.y, q.z);
    }
    for (const i of indices) b.indices.push(start + i);
  }

  private buffers(material: MaterialKey): Buffers {
    let b = this.parts.get(material);
    if (!b) { b = { positions: [], normals: [], uvs: [], colours: [], indices: [] }; this.parts.set(material, b); }
    return b;
  }

  /** Creates the joined meshes. Static ones are frozen, which saves work every frame. */
  build(name: string, scene: Scene, materials: Materials, parent: TransformNode | null, isStatic = true): Mesh[] {
    const meshes: Mesh[] = [];
    for (const [key, b] of this.parts) {
      const mesh = new Mesh(`${name}:${key}`, scene);
      const data = new VertexData();
      data.positions = b.positions; data.normals = b.normals; data.uvs = b.uvs; data.colors = b.colours; data.indices = b.indices;
      data.applyToMesh(mesh);
      mesh.material = materials.get(key); mesh.parent = parent; mesh.receiveShadows = true; mesh.isPickable = false;
      if (isStatic) { mesh.freezeWorldMatrix(); mesh.doNotSyncBoundingInfo = true; }
      meshes.push(mesh);
    }
    this.parts.clear();
    return meshes;
  }
}
