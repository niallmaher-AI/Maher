/**
 * How much work goes into each person, according to how large they are on the screen.
 *
 * A figure has up to 100,000 triangles. That is right for a face in a conversation, and wasted on somebody across a square.
 * So every figure carries three lists of triangles over the same points: full, middle and far (see tools/art/levels.mjs).
 * Changing over only means telling the graphics card to read a different part of the list, which costs nothing.
 *
 * Shadows use the next simpler list, because nobody can see a missing button in a shadow.
 *
 * This needs only a scene and its camera, so the one-player game and the two-player game can both use it.
 */
import type { AbstractMesh, CascadedShadowGenerator, Mesh, Scene, SubMesh, TransformNode } from '@babylonjs/core';

/** 0 is the full figure, 1 the middle one, and 2 the one for far away. */
export type Level = 0 | 1 | 2;
/** Up to these distances, in metres, a person of ordinary height is shown at levels 0 and 1. */
export const REACH = [8, 20] as const;
/** Nobody changes back until they are this much nearer, so that standing on the line does not make them flicker. */
const HOLD = 0.88;
/** The width of view that REACH is meant for, in radians. A closer lens counts as being nearer. */
const VIEW = Math.tan(0.9 / 2);

/** Chooses the level for a distance, given the level shown now. `share` is less than 1 where the computer needs help. */
export function levelFor(distance: number, now: Level, share = 1): Level {
  const far = distance > REACH[1] * share * (now === 2 ? HOLD : 1), middle = distance > REACH[0] * share * (now >= 1 ? HOLD : 1);
  return far ? 2 : middle ? 1 : 0;
}

/** Where each list begins and how long it is. A length of 0 means that the part is not drawn at that level. */
export interface Part { mesh: Mesh; ranges: [number, number][] }
export interface Person { parts: Part[]; at: TransformNode; level: Level }

const scenes = new WeakMap<Scene, Detail>();

export class Detail {
  /** The one that looks after this scene. */
  static of(scene: Scene): Detail { let d = scenes.get(scene); if (!d) scenes.set(scene, d = new Detail(scene)); return d; }

  /** Less than 1 changes to simpler figures sooner. Atmosphere.ts sets it with the graphics quality. */
  share = 1;
  /** Fights, conversations and films look closely at people, so there it is larger than 1. */
  closeness = 1;
  private readonly people = new Set<Person>();

  private constructor(private readonly scene: Scene) { scene.onBeforeRenderObservable.add(() => this.update()); }

  /** Looks after a new figure until it is disposed of. `at` is the node at its feet. */
  add(parts: Part[], at: TransformNode): Person {
    const person: Person = { parts, at, level: 0 }; this.people.add(person); this.show(person, 0);
    at.onDisposeObservable.addOnce(() => this.people.delete(person)); parts[0]?.mesh.onDisposeObservable.addOnce(() => this.people.delete(person)); return person;
  }

  private update(): void {
    const camera = this.scene.activeCamera; if (!camera) return;
    const eye = camera.globalPosition, lens = Math.tan(camera.fov / 2) / VIEW, share = this.share * this.closeness;
    for (const p of this.people) {
      if (!p.at.isEnabled()) continue;
      const m = p.at.getWorldMatrix().m, size = Math.hypot(m[4], m[5], m[6]) || 1; // Somebody twice the height is seen as well from twice as far.
      const level = levelFor(Math.hypot(m[12] - eye.x, m[13] + size - eye.y, m[14] - eye.z) * lens / size, p.level, share);
      if (level !== p.level) { p.level = level; this.show(p, level); }
    }
  }
  private show(p: Person, level: Level): void {
    for (const { mesh, ranges } of p.parts) {
      const [start, count] = ranges[level], part = mesh.subMeshes?.[0]; if (!part) continue;
      mesh.isVisible = count > 0; if (count > 0) { part.indexStart = start; part.indexCount = count; }
    }
  }

  /** Makes a shadow map cheaper: simpler figures, and in each of its rings only the things whose shadow can fall there. */
  lightenShadows(shadows: CascadedShadowGenerator): void {
    const map = shadows.getShadowMap(); if (!map) return;
    const changed: [SubMesh, number, number][] = [];
    map.onBeforeBindObservable.add(() => {
      for (const p of this.people) for (const { mesh, ranges } of p.parts) {
        const [start, count] = ranges[Math.min(2, p.level + 1)], part = mesh.subMeshes?.[0]; if (!part || !count || !mesh.isVisible) continue;
        changed.push([part, part.indexStart, part.indexCount]); part.indexStart = start; part.indexCount = count;
      }
    });
    map.onAfterUnbindObservable.add(() => { for (const [part, start, count] of changed) { part.indexStart = start; part.indexCount = count; } changed.length = 0; });
    const lists: AbstractMesh[][] = [];
    map.getCustomRenderList = (ring, all, length) => {
      const m = shadows.getCascadeTransformMatrix(ring)?.m; if (!all || !m || !m[15]) return null;
      const list = lists[ring] ??= []; list.length = 0;
      for (let i = 0; i < length; i++) if (reaches(all[i], m)) list.push(all[i]);
      return list;
    };
  }
}

/** Can this mesh throw a shadow into the box that the matrix describes? Whatever stands between the box and the sun counts too. */
function reaches(mesh: AbstractMesh, m: ArrayLike<number>): boolean {
  if (!mesh.isVisible || !mesh.isEnabled()) return false;
  if (mesh.alwaysSelectAsActiveMesh || mesh.hasInstances || mesh.hasThinInstances) return true; // One outline cannot stand for all the copies.
  const { centerWorld: c, radiusWorld: r } = mesh.getBoundingInfo().boundingSphere;
  for (const k of [0, 1, 2]) {
    const at = c.x * m[k] + c.y * m[k + 4] + c.z * m[k + 8] + m[k + 12], size = r * Math.hypot(m[k], m[k + 4], m[k + 8]);
    if (at - size > 1 || (k < 2 && at + size < -1)) return false;
  }
  return true;
}
