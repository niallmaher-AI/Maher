/**
 * The arc that a sword leaves in the air. It remembers where the blade was in the last fifth of a second, draws a smooth curve
 * through those places, and joins them up as one ribbon. Where the blade moves slowly the ribbon cannot be seen, so nobody has
 * to say when a swing begins: the sword draws only its fast strokes.
 */
import { Constants, Mesh, Vector3, VertexBuffer, VertexData, type Scene, type StandardMaterial, type TransformNode } from '@babylonjs/core';

/** One moment: where the foot and the point of the blade were, and how long ago. */
export interface Moment { foot: Vector3; tip: Vector3; age: number; /** Metres per second at the point. */ speed: number }

/** How a kind of sword draws. */
export interface Stroke {
  /** Seconds before the ribbon has faded. */
  life: number;
  /** Where the ribbon starts on the blade: 0 is the hand and 1 the point. */
  from: number;
  /** Colour and strength across the ribbon, from the foot of the blade to the point. */
  across: [r: number, g: number, b: number, a: number][];
  /** From 0, a clean arc, to 1, a torn one. */
  torn: number;
  /** Dark strokes cover what is behind them. Bright ones add light to it. */
  dark?: boolean;
}

/** Below the first speed nothing is drawn, and from the second on the stroke has its full strength. In metres per second. */
export const SLOW = 4, FAST = 11;
/** How many pieces the curve is cut into. */
const PIECES = 36;

/** A point on the smooth curve through four points (Catmull-Rom), between the second and the third. */
export function between(a: Vector3, b: Vector3, c: Vector3, d: Vector3, t: number, to: Vector3): Vector3 {
  const f = (p: number, q: number, r: number, s: number) => q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
  return to.set(f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y), f(a.z, b.z, c.z, d.z));
}
/** How strongly one moment of a stroke shows, from 0 to 1. */
export function strength(m: { age: number; speed: number }, life: number): number {
  const fresh = Math.max(0, 1 - m.age / life), quick = Math.max(0, Math.min(1, (m.speed - SLOW) / (FAST - SLOW)));
  return fresh * fresh * quick;
}

export class Trail {
  private readonly moments: Moment[] = [];
  private readonly mesh: Mesh;
  private readonly positions: Float32Array;
  private readonly colours: Float32Array;
  private readonly foot = new Vector3();
  private readonly tip = new Vector3();
  /** Seconds for which the blade is still followed. After that the ribbon only fades. */
  private left: number;
  private seed = Math.random() * 100;

  /** `blade` is the node that the sword hangs from. The blade runs along its +z, from `foot` metres to `length` metres. */
  constructor(scene: Scene, private readonly blade: TransformNode, private readonly reach: { foot: number; tip: number }, private readonly stroke: Stroke, material: StandardMaterial, seconds: number) {
    const rows = stroke.across.length, indices: number[] = []; this.left = seconds;
    this.positions = new Float32Array((PIECES + 1) * rows * 3); this.colours = new Float32Array((PIECES + 1) * rows * 4);
    for (let i = 0; i < PIECES; i++) for (let r = 0; r < rows - 1; r++) { const o = i * rows + r; indices.push(o, o + 1, o + rows, o + 1, o + rows + 1, o + rows); }
    const data = new VertexData(); data.positions = this.positions; data.colors = this.colours; data.indices = indices;
    this.mesh = new Mesh('sword-trail', scene); data.applyToMesh(this.mesh, true); this.mesh.material = material; this.mesh.hasVertexAlpha = true;
    this.mesh.alwaysSelectAsActiveMesh = true; this.mesh.isPickable = false; this.mesh.applyFog = false; this.mesh.alphaIndex = stroke.dark ? 10 : 20; this.mesh.setEnabled(false);
  }

  /** Call once a frame, after the figures have moved. Returns false when nothing is left to see. */
  update(dt: number): boolean {
    for (const m of this.moments) m.age += dt;
    while (this.moments.length > 2 && this.moments[1].age > this.stroke.life) this.moments.shift();
    this.left -= dt;
    if (this.left > 0 && dt > 0 && !this.blade.isDisposed()) this.remember(dt);
    const seen = this.moments.length > 1 && this.moments.some((m) => strength(m, this.stroke.life) > 0.01);
    this.mesh.setEnabled(seen); if (seen) this.draw();
    return this.left > 0 || seen;
  }
  private remember(dt: number): void {
    // The joints have been turned in this frame, but their places in the world are only worked out when the picture is drawn. Do it now, from the top down.
    const line: TransformNode[] = []; for (let n: TransformNode | null = this.blade; n; n = n.parent as TransformNode | null) line.unshift(n);
    line.forEach((n) => n.computeWorldMatrix(true)); const world = this.blade.getWorldMatrix(), { foot, tip } = this.reach;
    Vector3.TransformCoordinatesFromFloatsToRef(0, 0, foot + (tip - foot) * this.stroke.from, world, this.foot); Vector3.TransformCoordinatesFromFloatsToRef(0, 0, tip, world, this.tip);
    const last = this.moments[this.moments.length - 1];
    this.moments.push({ foot: this.foot.clone(), tip: this.tip.clone(), age: 0, speed: last ? Vector3.Distance(last.tip, this.tip) / dt : 0 });
  }
  private draw(): void {
    const list = this.moments, n = list.length, { across, life, torn } = this.stroke, rows = across.length, foot = Vector3.Zero(), tip = Vector3.Zero(); let p = 0, c = 0;
    for (let i = 0; i <= PIECES; i++) {
      const at = i / PIECES * (n - 1), k = Math.min(n - 2, Math.floor(at)), t = at - k, m = (j: number) => list[Math.max(0, Math.min(n - 1, j))];
      between(m(k - 1).foot, m(k).foot, m(k + 1).foot, m(k + 2).foot, t, foot); between(m(k - 1).tip, m(k).tip, m(k + 1).tip, m(k + 2).tip, t, tip);
      const show = strength(m(k), life) * (1 - t) + strength(m(k + 1), life) * t, old = (m(k).age * (1 - t) + m(k + 1).age * t) / life;
      for (let r = 0; r < rows; r++) {
        const out = r / (rows - 1), [red, green, blue, alpha] = across[r];
        // Torn strokes have gaps that open as they grow old, and their loose edge drifts.
        const rag = torn ? Math.sin(i * 1.9 + r * 2.3 + this.seed) * 0.5 + Math.sin(i * 0.83 - r * 4.1 + this.seed * 2) * 0.5 : 0, tear = torn ? Math.max(0, Math.min(1, 1.25 - torn * (0.5 + rag) * (0.5 + old * 2))) : 1, drift = torn * old * 0.16;
        this.positions[p++] = foot.x + (tip.x - foot.x) * out + rag * drift; this.positions[p++] = foot.y + (tip.y - foot.y) * out + drift * 0.8 + rag * drift; this.positions[p++] = foot.z + (tip.z - foot.z) * out - rag * drift;
        this.colours[c++] = red; this.colours[c++] = green; this.colours[c++] = blue; this.colours[c++] = alpha * show * tear;
      }
    }
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions); this.mesh.updateVerticesData(VertexBuffer.ColorKind, this.colours);
  }
  dispose(): void { this.mesh.dispose(false, false); }
}

export const ADD = Constants.ALPHA_ADD, COVER = Constants.ALPHA_COMBINE;
