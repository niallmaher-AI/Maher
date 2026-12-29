/**
 * What a film is made of. A film is DATA: a list of shots, captions and cues, each with a time in seconds. Cinema.ts plays
 * it. To change a scene, change the numbers in films.ts. Nothing here knows about 3D, so the tests can check every film.
 */
import type { Actor } from '../world/Actor';
import type { FilmSet } from './FilmSet';

/**
 * A place measured from the feet of the one who is dying, in metres: [to their right, up, towards Kael].
 * Films can therefore be played anywhere there is room, without writing them again.
 */
export type Spot = readonly [right: number, up: number, ahead: number];

/** One piece of film between two cuts. The camera moves smoothly from `eye` to `toEye`, if there is one. */
export interface Shot {
  at: number;
  eye: Spot; look: Spot;
  toEye?: Spot; toLook?: Spot;
  /** How much the lens takes in, in radians. Small numbers bring things closer. */
  lens?: number;
}
export interface Caption { at: number; until: number; who?: string; text: string }
export interface Cue { at: number; do: (s: FilmSet) => void }

export interface Film {
  seconds: number;
  /** How far in front of the dying one Kael stands. */
  kael: number;
  /** Where the others in the fight are put, if they are handed to the film. They face the way the dying one does. */
  others?: { right: number; ahead: number }[];
  shots: Shot[];
  captions: Caption[];
  cues: Cue[];
  /** How the world must look afterwards. It always runs, also when the player skips, so nothing may depend on the cues. */
  end: (s: FilmSet) => void;
}
export interface FilmRequest { film: Film; boss: Actor; /** Those who stood beside the boss, in the order of `film.others`. */ others?: Actor[]; /** Where the scene is played. Without it, where the fight ended. */ mark?: { x: number; z: number; yaw: number } }

export const smooth = (k: number): number => k * k * (3 - 2 * k);

/** The shot on screen at a moment, and how far through it is, from 0 to 1. */
export function shotAt(film: Film, time: number): { shot: Shot; k: number } {
  let i = 0; while (i + 1 < film.shots.length && film.shots[i + 1].at <= time) i++;
  const shot = film.shots[i], until = film.shots[i + 1]?.at ?? film.seconds;
  return { shot, k: Math.max(0, Math.min(1, (time - shot.at) / (until - shot.at))) };
}
export const captionAt = (film: Film, time: number): Caption | null => film.captions.find((c) => time >= c.at && time < c.until) ?? null;
/** Turns a spot into a place in the world. `yaw` is the way the dying one faces. */
export function toWorld([right, up, ahead]: Spot, at: { x: number; y: number; z: number; yaw: number }): { x: number; y: number; z: number } {
  const s = Math.sin(at.yaw), c = Math.cos(at.yaw);
  return { x: at.x + s * ahead + c * right, y: at.y + up, z: at.z + c * ahead - s * right };
}
