/**
 * Breaks a character into pieces. The figure's own surface is cut into chunks, so at the first moment it looks exactly like
 * the character did, and then the chunks move apart. All of them are one mesh, so the graphics card draws them in one go.
 *
 *   'stone'  heavy chunks that fall, bounce and stay on the ground
 *   'ash'    small flakes that lift away one after the other and fade to nothing
 */
import { Mesh, Quaternion, Vector3, VertexBuffer, type AbstractMesh, type Material, type Scene } from '@babylonjs/core';

interface Piece { first: number; count: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; turn: Quaternion; axis: Vector3; spin: number; delay: number; size: number; scale: number; resting: boolean }
export type BreakKind = 'stone' | 'ash';

export class Breaking {
  readonly mesh: Mesh;
  private readonly pieces: Piece[] = [];
  private readonly rest: Float32Array;
  private readonly restNormals: Float32Array;
  private readonly positions: Float32Array;
  private readonly normals: Float32Array;
  private time = 0;
  /** True once nothing moves any more. */
  done = false;

  constructor(scene: Scene, parts: AbstractMesh[], material: Material, private readonly ground: number, private readonly kind: BreakKind, count: number, /** Seconds before the first piece moves. */ wait = 0) {
    this.time = -wait;
    // 1. Collect every triangle of the figure, in its present pose.
    const p: number[] = [], n: number[] = [], u: number[] = [], c: number[] = [], tris: number[] = [], v = new Vector3(), w = new Vector3();
    for (const part of parts) {
      const mesh = part as Mesh, from = p.length / 3; mesh.skeleton?.prepare(true);
      const world = mesh.computeWorldMatrix(true), at = mesh.getPositionData(true), nn = mesh.getNormalsData(true), all = mesh.getIndices(); if (!at || !nn || !all) continue;
      const shown = mesh.subMeshes[0], index = all.slice(shown.indexStart, shown.indexStart + shown.indexCount); // People carry simpler versions of themselves in the same list (world/Detail.ts).
      const uv = mesh.getVerticesData(VertexBuffer.UVKind), colour = mesh.getVerticesData(VertexBuffer.ColorKind), total = at.length / 3, stride = colour ? colour.length / total : 4;
      for (let i = 0; i < total; i++) {
        Vector3.TransformCoordinatesFromFloatsToRef(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], world, v); p.push(v.x, v.y, v.z);
        Vector3.TransformNormalFromFloatsToRef(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2], world, w); w.normalize(); n.push(w.x, w.y, w.z);
        u.push(uv?.[i * 2] ?? 0, uv?.[i * 2 + 1] ?? 0); c.push(colour?.[i * stride] ?? 0.5, colour?.[i * stride + 1] ?? 0.5, colour?.[i * stride + 2] ?? 0.5, 1);
      }
      for (const i of index) tris.push(from + i);
    }
    // 2. Choose points on the body, and give each triangle to the nearest one.
    const triangles = tris.length / 3, middle = (t: number, axis: number) => (p[tris[t * 3] * 3 + axis] + p[tris[t * 3 + 1] * 3 + axis] + p[tris[t * 3 + 2] * 3 + axis]) / 3;
    const seeds = Array.from({ length: count }, () => { const t = Math.floor(Math.random() * triangles); return [middle(t, 0), middle(t, 1), middle(t, 2)]; }), groups: number[][] = seeds.map(() => []);
    for (let t = 0; t < triangles; t++) {
      const x = middle(t, 0), y = middle(t, 1), z = middle(t, 2); let best = 0, near = Infinity;
      for (let s = 0; s < count; s++) { const q = seeds[s], d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < near) { near = d; best = s; } }
      groups[best].push(t);
    }
    // 3. Build each chunk around its own centre, and close its open edges towards the inside so that it looks solid.
    const rp: number[] = [], rn: number[] = [], ru: number[] = [], rc: number[] = [], ri: number[] = [], top = p.reduce((m, y, i) => (i % 3 === 1 ? Math.max(m, y) : m), -Infinity), bottom = ground;
    const spine = [p.reduce((s, x, i) => (i % 3 === 0 ? s + x : s), 0) / (p.length / 3), p.reduce((s, x, i) => (i % 3 === 2 ? s + x : s), 0) / (p.length / 3)];
    for (const group of groups) {
      if (!group.length) continue;
      const centre = [0, 1, 2].map((a) => group.reduce((s, t) => s + middle(t, a), 0) / group.length), first = rp.length / 3, own = new Map<number, number>(), edges = new Map<string, [number, number]>(); let size = 0;
      const copy = (i: number): number => {
        let k = own.get(i); if (k !== undefined) return k;
        k = rp.length / 3; own.set(i, k); const d = [0, 1, 2].map((a) => p[i * 3 + a] - centre[a]); size = Math.max(size, Math.hypot(...d));
        rp.push(...d); rn.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); ru.push(u[i * 2], u[i * 2 + 1]); rc.push(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], 1); return k;
      };
      // Two corners in the same place count as one, although they may carry different parts of the picture.
      const place = (k: number) => `${Math.round(rp[k * 3] * 2000)} ${Math.round(rp[k * 3 + 1] * 2000)} ${Math.round(rp[k * 3 + 2] * 2000)}`;
      for (const t of group) {
        const k = [0, 1, 2].map((i) => copy(tris[t * 3 + i])); ri.push(...k);
        for (const [a, b] of [[k[0], k[1]], [k[1], k[2]], [k[2], k[0]]]) { const back = `${place(b)},${place(a)}`; if (edges.has(back)) edges.delete(back); else edges.set(`${place(a)},${place(b)}`, [a, b]); }
      }
      const thick = kind === 'stone' ? Math.min(0.2, size * 0.7) : 0, m = first * 3, inward = [0, 0, 0]; for (let i = m; i < rn.length; i++) inward[(i - m) % 3] -= rn[i];
      const l = Math.hypot(...inward) || 1; if (thick) for (const [a, b] of edges.values()) {
        const tip = rp.length / 3; rp.push(...inward.map((q) => q / l * thick), ...rp.slice(a * 3, a * 3 + 3), ...rp.slice(b * 3, b * 3 + 3)); rn.push(...inward.map((q) => q / l), ...inward.map((q) => q / l), ...inward.map((q) => q / l));
        ru.push(ru[a * 2] + 0.1, ru[a * 2 + 1] + 0.1, ru[a * 2], ru[a * 2 + 1], ru[b * 2], ru[b * 2 + 1]); for (let q = 0; q < 3; q++) rc.push(0.55, 0.55, 0.55, 1); ri.push(tip + 1, tip, tip + 2);
      }
      const r = () => Math.random() - 0.5, height = (centre[1] - bottom) / Math.max(0.1, top - bottom), out = [centre[0] - spine[0], centre[2] - spine[1]], stone = kind === 'stone';
      this.pieces.push({
        first, count: rp.length / 3 - first, x: centre[0], y: centre[1], z: centre[2], size, scale: 1, resting: false, turn: Quaternion.Identity(), axis: new Vector3(r(), r(), r()).normalize(),
        vx: out[0] * (stone ? 0.9 : 0.3) + r() * (stone ? 0.7 : 0.5), vy: stone ? r() * 0.4 : 0.25 + Math.random() * 0.5, vz: out[1] * (stone ? 0.9 : 0.3) + r() * (stone ? 0.7 : 0.5), spin: r() * (stone ? 4 : 5),
        // Stone gives way from the top. Ash lifts off from the ground up.
        delay: stone ? (1 - height) * 0.7 + Math.random() * 0.25 : height * 1.7 + Math.random() * 0.7,
      });
    }
    this.rest = Float32Array.from(rp); this.restNormals = Float32Array.from(rn); this.positions = new Float32Array(rp.length); this.normals = Float32Array.from(rn);
    this.mesh = new Mesh('remains', scene); this.place();
    this.mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true); this.mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true); this.mesh.setVerticesData(VertexBuffer.UVKind, ru); this.mesh.setVerticesData(VertexBuffer.ColorKind, rc); this.mesh.setIndices(ri);
    this.mesh.material = material; this.mesh.hasVertexAlpha = false; this.mesh.isPickable = false; this.mesh.alwaysSelectAsActiveMesh = true; this.mesh.receiveShadows = true;
  }

  private place(): void {
    const { positions: o, normals: on, rest: p, restNormals: n } = this;
    for (const q of this.pieces) {
      const { x, y, z, w } = q.turn, s = q.scale;
      // The nine numbers of the turn, worked out once for each piece.
      const a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - w * z), c = 2 * (x * z + w * y), d = 2 * (x * y + w * z), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - w * x), g = 2 * (x * z - w * y), h = 2 * (y * z + w * x), k = 1 - 2 * (x * x + y * y);
      for (let i = q.first * 3, end = (q.first + q.count) * 3; i < end; i += 3) {
        const px = p[i] * s, py = p[i + 1] * s, pz = p[i + 2] * s, nx = n[i], ny = n[i + 1], nz = n[i + 2];
        o[i] = q.x + a * px + b * py + c * pz; o[i + 1] = q.y + d * px + e * py + f * pz; o[i + 2] = q.z + g * px + h * py + k * pz;
        on[i] = a * nx + b * ny + c * nz; on[i + 1] = d * nx + e * ny + f * nz; on[i + 2] = g * nx + h * ny + k * nz;
      }
    }
  }

  update(dt: number): void {
    if (this.done) return;
    this.move(dt); this.draw();
  }
  private draw(): void {
    this.place(); this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions); this.mesh.updateVerticesData(VertexBuffer.NormalKind, this.normals);
    if (this.done && this.kind === 'ash') this.mesh.setEnabled(false);
  }
  private move(dt: number): void {
    this.time += dt; let moving = this.time < 0;
    for (const q of this.pieces) {
      if (this.time < q.delay) { moving = true; continue; }
      if (q.resting) continue;
      moving = true;
      if (this.kind === 'ash') { q.vx += dt * 0.35; q.vy += dt * 0.5; q.scale = Math.max(0, q.scale - dt / 1.7); if (!q.scale) q.resting = true; }
      else {
        q.vy -= 9.8 * dt; const floor = this.ground + q.size * 0.38;
        if (q.y + q.vy * dt < floor) { q.vy = Math.abs(q.vy) < 0.9 ? 0 : -q.vy * 0.24; q.vx *= 0.55; q.vz *= 0.55; q.spin *= 0.5; q.y = Math.max(floor, q.y + q.vy * dt); if (!q.vy && Math.hypot(q.vx, q.vz) < 0.12) { q.resting = true; q.y = floor; } }
      }
      q.x += q.vx * dt; q.z += q.vz * dt; if (!q.resting) q.y += q.vy * dt;
      Quaternion.RotationAxis(q.axis, q.spin * dt).multiplyToRef(q.turn, q.turn);
    }
    if (!moving) this.done = true;
  }
  /** Straight to the end, for a player who skips. */
  settle(): void { if (this.done) return; for (let i = 0; i < 600 && !this.done; i++) this.move(1 / 30); this.done = true; this.draw(); }
  dispose(): void { this.mesh.dispose(false, false); }
}
