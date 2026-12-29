/**
 * Moves the points of one face: eyelids, brows, lips, jaw and eyes.
 *
 * tools/art/faces.py saved how far each point moves for 15 small movements ("units"), such as one eye closing or the mouth
 * opening. A face at any moment is its resting shape plus a share of each unit. All the people were made from one body, so one
 * small file serves everybody: a point is recognised by its place in the picture of the skin, which is the same for them all.
 *
 * This file only knows how to move a face. What the face should do is decided in Expression.ts.
 */
import { VertexBuffer, type Mesh } from '@babylonjs/core';
import { asset } from '../game/Assets';
import type { Piece } from './People';

export const UNITS = ['blinkL', 'blinkR', 'wide', 'squint', 'browDown', 'browInner', 'browUp', 'open', 'smile', 'frown', 'press', 'pucker', 'stretch', 'part', 'sneer'] as const;
export type Unit = (typeof UNITS)[number];
export type Shape = Partial<Record<Unit, number>>;

interface Stored { count: number; uv: number; moves: Partial<Record<Unit, { count: number; index: number; by: number }>> }
export interface FaceFile { corners: [number, number]; apart: number; /** Points of the skin behind the lips. */ inside: Uint16Array; pieces: Record<string, { uv: Float32Array; moves: { unit: number; index: Uint16Array; by: Int16Array }[] }> }

let file: FaceFile | null = null;

/** Without this file people have still faces, and everything else works. So a failure is reported, and the game goes on. */
export async function loadFaces(): Promise<void> {
  try {
    const reply = await fetch(asset('people/faces.bin')); if (!reply.ok) throw new Error(`The server answered ${reply.status}.`);
    file = readFaces(await reply.arrayBuffer());
  } catch (problem) { console.error('The movements of the face could not be loaded, so faces stay still.', problem); }
}
export function readFaces(data: ArrayBuffer): FaceFile {
  const length = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as { corners: [number, number]; apart: number; inside: { count: number; index: number }; pieces: Record<string, Stored> }, at = 4 + length;
  const pieces = Object.fromEntries(Object.entries(head.pieces).map(([name, p]) => [name, {
    uv: new Float32Array(data, at + p.uv, p.count * 2),
    moves: UNITS.flatMap((u, unit) => { const m = p.moves[u]; return m ? [{ unit, index: new Uint16Array(data, at + m.index, m.count), by: new Int16Array(data, at + m.by, m.count * 3) }] : []; }),
  }]));
  return { corners: head.corners, apart: head.apart, inside: new Uint16Array(data, at + head.inside.index, head.inside.count), pieces };
}

/** What is the same for everybody who uses one part of one model. */
interface Plan {
  /** For each unit: which points move, and by how much at full strength, in metres. */
  moves: { unit: number; points: Uint32Array; by: Float32Array }[];
  /** All the points that ever move, and the triangles that touch them. */
  points: Uint32Array; triangles: Uint32Array;
  /** The normals worked out from those triangles at rest. Only the change from this is added to the good normals in the file. */
  rest: Float32Array;
}
const plans = new WeakMap<Piece, Plan | null>();
const SAME = 0.0006;

/** Finds the points of the file among the points of this part. Two points can share one place, along a seam or in a beard's layers. */
export function match(uv: Float32Array, uvs: Float32Array): number[][] {
  const cell = (u: number, v: number) => Math.round(u / SAME) * 4096 + Math.round(v / SAME), at = new Map<number, number[]>();
  for (let i = 0; i < uvs.length / 2; i++) { const key = cell(uvs[i * 2], uvs[i * 2 + 1]), list = at.get(key); if (list) list.push(i); else at.set(key, [i]); }
  return Array.from({ length: uv.length / 2 }, (_, k) => {
    const u = uv[k * 2], v = uv[k * 2 + 1], found: number[] = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of at.get(cell(u + a * SAME, v + b * SAME)) ?? []) if (Math.hypot(uvs[i * 2] - u, uvs[i * 2 + 1] - v) < SAME) found.push(i);
    return found;
  });
}

/** No light reaches the inside of a mouth. Done once for each model, before anybody is made from it. */
export function darkenMouth(pieces: Piece[]): void {
  const skin = pieces.find((p) => p.material.startsWith('skin')); if (!file || !skin) return;
  const uv = file.pieces.skin.uv; for (const list of match(Float32Array.from([...file.inside].flatMap((k) => [uv[k * 2], uv[k * 2 + 1]])), skin.uvs)) for (const i of list) for (let c = i * 4; c < i * 4 + 3; c++) skin.colours[c] *= 0.1;
}

/** How large this face is, compared with the one that the movements were made for. 0 if the eyes cannot be found. */
export function sizeOf(faces: FaceFile, skin: Piece): number {
  const uv = faces.pieces.skin.uv, [a, b] = match(Float32Array.from(faces.corners.flatMap((c) => [uv[c * 2], uv[c * 2 + 1]])), skin.uvs).map((m) => m[0]); if (a === undefined || b === undefined) return 0;
  const p = skin.positions; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]) / faces.apart;
}

export function planFor(faces: FaceFile, piece: Piece, size: number): Plan | null {
  const kind = piece.material.split(':')[0], from = faces.pieces[kind === 'beard' ? 'skin' : kind === 'skin' ? 'skin' : piece.material]; if (!from || !size) return null;
  const found = match(from.uv, piece.uvs), touched = new Set<number>();
  const moves = from.moves.map(({ unit, index, by }) => {
    const points: number[] = [], amount: number[] = [];
    index.forEach((k, i) => { for (const point of found[k]) { points.push(point); touched.add(point); amount.push(-by[i * 3] * size / 10000, by[i * 3 + 1] * size / 10000, by[i * 3 + 2] * size / 10000); } }); // x is mirrored, as in People.ts.
    return { unit, points: Uint32Array.from(points), by: Float32Array.from(amount) };
  }).filter((m) => m.points.length);
  if (!touched.size) return null;
  const triangles: number[] = []; for (let i = 0; i < piece.indices.length; i += 3) if (touched.has(piece.indices[i]) || touched.has(piece.indices[i + 1]) || touched.has(piece.indices[i + 2])) triangles.push(piece.indices[i], piece.indices[i + 1], piece.indices[i + 2]);
  const plan: Plan = { moves, points: Uint32Array.from(touched), triangles: Uint32Array.from(triangles), rest: new Float32Array(piece.positions.length) };
  slopes(piece.positions, plan, plan.rest); return plan;
}

/** Works out which way the skin faces at each moving point. */
function slopes(p: Float32Array, plan: Plan, out: Float32Array): void {
  const { points, triangles: t } = plan; for (const i of points) out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
    for (const k of [a, b, c]) { out[k] += nx; out[k + 1] += ny; out[k + 2] += nz; }
  }
  for (const i of points) { const k = i * 3, l = Math.hypot(out[k], out[k + 1], out[k + 2]) || 1; out[k] /= l; out[k + 1] /= l; out[k + 2] /= l; }
}

/** The middle of the ball that these points lie on (least squares). */
export function ballOf(p: Float32Array, points: number[]): [number, number, number] {
  const mid = [0, 1, 2].map((k) => points.reduce((n, i) => n + p[i * 3 + k], 0) / points.length), m = Array.from({ length: 4 }, () => new Array<number>(5).fill(0));
  for (const i of points) { const x = p[i * 3] - mid[0], y = p[i * 3 + 1] - mid[1], z = p[i * 3 + 2] - mid[2], row = [x, y, z, 1], r = x * x + y * y + z * z; for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) m[a][b] += row[a] * row[b]; m[a][4] += row[a] * r; } }
  for (let c = 0; c < 4; c++) { let best = c; for (let r = c + 1; r < 4; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r; [m[c], m[best]] = [m[best], m[c]]; if (Math.abs(m[c][c]) < 1e-14) return mid as [number, number, number]; for (let r = 0; r < 4; r++) if (r !== c) { const f = m[r][c] / m[c][c]; for (let k = c; k < 5; k++) m[r][k] -= f * m[c][k]; } }
  return [mid[0] + m[0][4] / m[0][0] / 2, mid[1] + m[1][4] / m[1][1] / 2, mid[2] + m[2][4] / m[2][2] / 2];
}

interface Moving { piece: Piece; mesh: Mesh; plan: Plan; positions: Float32Array; normals: Float32Array; now: Float32Array }

export class Face {
  private readonly parts: Moving[];
  private eyes: { piece: Piece; mesh: Mesh; positions: Float32Array; normals: Float32Array; balls: { points: number[]; at: [number, number, number] }[] } | null = null;
  private readonly shown = new Float32Array(UNITS.length);
  private side = 0;
  private up = 0;

  private constructor(parts: Moving[], eyes: { piece: Piece; mesh: Mesh } | null) {
    this.parts = parts;
    if (eyes) {
      const p = eyes.piece.positions, sides: number[][] = [[], []]; for (let i = 0; i < p.length / 3; i++) sides[p[i * 3] < 0 ? 0 : 1].push(i);
      this.eyes = { ...eyes, positions: p.slice(), normals: eyes.piece.normals.slice(), balls: sides.filter((s) => s.length > 6).map((points) => ({ points, at: ballOf(p, points) })) };
    }
  }

  /** The face of a new figure, or null if it has none that can move. The meshes must have been made with buffers that can change. */
  static of(pieces: Piece[], meshes: Mesh[]): Face | null {
    const skin = pieces.find((p) => p.material.startsWith('skin')); if (!file || !skin) return null;
    const size = sizeOf(file, skin); if (!size) return null;
    const parts = pieces.flatMap((piece, i): Moving[] => {
      let plan = plans.get(piece); if (plan === undefined) plans.set(piece, plan = planFor(file!, piece, size));
      return plan ? [{ piece, mesh: meshes[i], plan, positions: piece.positions.slice(), normals: piece.normals.slice(), now: new Float32Array(piece.positions.length) }] : [];
    });
    const e = pieces.findIndex((p) => p.material.startsWith('eyes'));
    return new Face(parts, e < 0 ? null : { piece: pieces[e], mesh: meshes[e] });
  }

  /** Shows a face. `side` and `up` turn the eyes, in radians; to the person's own right and upwards are positive. Costs nothing if nothing has changed. */
  show(shape: Shape, side: number, up: number): void {
    let changed = false; UNITS.forEach((u, i) => { const w = shape[u] ?? 0; if (Math.abs(w - this.shown[i]) > 0.004 || (w === 0 && this.shown[i] !== 0)) { this.shown[i] = w; changed = true; } });
    if (changed) for (const p of this.parts) if (p.mesh.isEnabled()) this.bend(p);
    if (this.eyes && (Math.abs(side - this.side) > 0.003 || Math.abs(up - this.up) > 0.003)) { this.side = side; this.up = up; this.turnEyes(); }
  }

  private bend({ piece, mesh, plan, positions, normals, now }: Moving): void {
    for (const i of plan.points) { const k = i * 3; positions[k] = piece.positions[k]; positions[k + 1] = piece.positions[k + 1]; positions[k + 2] = piece.positions[k + 2]; }
    for (const { unit, points, by } of plan.moves) { const w = this.shown[unit]; if (w) for (let i = 0; i < points.length; i++) { const k = points[i] * 3; positions[k] += by[i * 3] * w; positions[k + 1] += by[i * 3 + 1] * w; positions[k + 2] += by[i * 3 + 2] * w; } }
    slopes(positions, plan, now);
    for (const i of plan.points) for (let k = i * 3; k < i * 3 + 3; k++) normals[k] = piece.normals[k] + now[k] - plan.rest[k];
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions); mesh.updateVerticesData(VertexBuffer.NormalKind, normals);
  }

  private turnEyes(): void {
    const e = this.eyes!, cy = Math.cos(this.side), sy = Math.sin(this.side), cx = Math.cos(-this.up), sx = Math.sin(-this.up);
    const turn = (from: Float32Array, to: Float32Array, i: number, [a, b, c]: readonly number[]) => { const k = i * 3, x = from[k] - a, y = from[k + 1] - b, z = from[k + 2] - c, y2 = y * cx - z * sx, z2 = y * sx + z * cx; to[k] = a + x * cy + z2 * sy; to[k + 1] = b + y2; to[k + 2] = c - x * sy + z2 * cy; };
    for (const { points, at } of e.balls) for (const i of points) { turn(e.piece.positions, e.positions, i, at); turn(e.piece.normals, e.normals, i, [0, 0, 0]); }
    e.mesh.updateVerticesData(VertexBuffer.PositionKind, e.positions); e.mesh.updateVerticesData(VertexBuffer.NormalKind, e.normals);
  }
}
/** The parts of a figure whose points can move by themselves. */
export const MOVING_PARTS = /^(skin|beard|brow|lash|eyes)/;
