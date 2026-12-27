/**
 * How people move. A pose is a set of joint angles. Walking and running follow measured human gait curves; actions such as
 * attacks are short lists of poses with times. PersonModel.ts blends smoothly from one pose to the next.
 *
 * Negative x swings a limb forwards; positive x swings it backwards.
 */
import type { ActionName } from './CharacterModel';

export type Angles = [number, number, number];
export type PoseJoint = 'hips' | 'chest' | 'head' | 'armL' | 'armR' | 'elbowL' | 'elbowR' | 'handL' | 'handR' | 'legL' | 'legR' | 'kneeL' | 'kneeR' | 'footL' | 'footR';
export type Pose = Partial<Record<PoseJoint, Angles>> & { drop?: number };
export const POSE_JOINTS: PoseJoint[] = ['hips', 'chest', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'handL', 'handR', 'legL', 'legR', 'kneeL', 'kneeR', 'footL', 'footR'];

export const GUARD: Pose = { hips: [0, 0.35, 0], chest: [0.12, -0.1, 0], armR: [-0.75, 0, 0.12], elbowR: [-0.85, 0, 0], armL: [-0.6, 0, -0.2], elbowL: [-1.0, 0, 0], legL: [-0.35, 0, -0.06], kneeL: [0.45, 0, 0], legR: [0.2, 0, 0.1], kneeR: [0.35, 0, 0], drop: 0.05 };

/** `hold` keeps the last pose until the action is cleared. `lying` actions set the height of the hips themselves. */
export interface Action { frames: [time: number, pose: Pose][]; hold?: boolean; lying?: boolean; /** How quickly the body follows. Normally 26; a small number is slow and heavy. */ pace?: number }
/** Kneeling, with the right arm out. `arm` is how far it is raised and `across` how far it reaches to the side. */
const STROKE = (arm: number, across: number): Pose => ({ hips: [0.24, 0, 0], chest: [0.58, across * 0.5, 0], head: [0.3, 0, 0], armL: [-0.55, 0, 0.1], elbowL: [-0.75, 0, 0], armR: [arm, across, -0.12], elbowR: [-0.25, 0, 0], handR: [0.35, 0, 0], legL: [-1.55, 0, 0], kneeL: [1.6, 0, 0], legR: [-0.1, 0, 0], kneeR: [1.65, 0, 0], drop: 0.43 });
/** Hands and head while talking. Slow, small and never held, so that the next line can begin with another. */
const TALK = (pose: Pose, seconds = 1.5): Action => ({ pace: 7, frames: [[0.15, {}], [seconds * 0.5, pose], [seconds, { ...pose, chest: [(pose.chest?.[0] ?? 0) + 0.03, pose.chest?.[1] ?? 0, 0] }], [seconds + 0.55, {}]] });
/** Blows land at a fixed moment, which CombatStage.ts relies on: 0.36 s into `attack` and 0.72 s into `heavy`. */
export const ACTIONS: Record<ActionName, Action> = {
  attack: { frames: [[0.22, { chest: [-0.15, 0.7, 0], armR: [-2.5, 0, 0.5], elbowR: [-1.1, 0, 0], armL: [0.3, 0, -0.4] }], [0.36, { chest: [0.4, -0.7, 0], armR: [-0.75, -0.5, -0.3], elbowR: [-0.15, 0, 0], armL: [0.6, 0, -0.5], legR: [-0.5, 0, 0], kneeR: [0.5, 0, 0], legL: [0.45, 0, 0] }], [0.55, { chest: [-0.1, -0.7, 0], armL: [-2.4, 0, -0.4], elbowL: [-0.9, 0, 0], armR: [0.2, 0, 0.4] }], [0.7, { chest: [0.4, 0.6, 0], armL: [-0.7, 0.5, 0.3], elbowL: [-0.1, 0, 0], armR: [0.5, 0, 0.5] }], [1.0, {}]] },
  heavy: { frames: [[0.5, { chest: [-0.3, 0, 0], armR: [-2.9, 0, -0.1], elbowR: [-0.7, 0, 0], armL: [-2.9, 0, 0.1], elbowL: [-0.7, 0, 0] }], [0.72, { hips: [0.15, 0, 0], chest: [0.75, 0, 0], armR: [-0.8, 0, -0.2], elbowR: [-0.1, 0, 0], armL: [-0.8, 0, 0.2], elbowL: [-0.1, 0, 0], legL: [-0.6, 0, 0], kneeL: [0.8, 0, 0], legR: [0.5, 0, 0], drop: 0.12 }], [1.0, { chest: [0.6, 0, 0], armR: [-0.7, 0, -0.2], armL: [-0.7, 0, 0.2], drop: 0.1 }], [1.3, {}]] },
  cast: { frames: [[0.35, { chest: [-0.2, 0, 0], head: [-0.25, 0, 0], armL: [-2.6, 0, -0.25], elbowL: [-0.2, 0, 0], armR: [-0.3, 0, 0.5] }], [0.95, { chest: [-0.22, 0, 0], head: [-0.25, 0, 0], armL: [-2.7, 0, -0.2], elbowL: [-0.1, 0, 0], armR: [-0.3, 0, 0.5] }], [1.25, {}]] },
  dash: { frames: [[0.1, { hips: [0.45, 0, 0], chest: [0.3, 0, 0], armL: [0.9, 0, -0.3], armR: [0.9, 0, 0.3], legL: [-0.9, 0, 0], kneeL: [0.9, 0, 0], legR: [0.7, 0, 0], drop: 0.16 }], [0.3, { hips: [0.45, 0, 0], chest: [0.3, 0, 0], armL: [0.9, 0, -0.3], armR: [0.9, 0, 0.3], legL: [-0.9, 0, 0], kneeL: [0.9, 0, 0], legR: [0.7, 0, 0], drop: 0.16 }], [0.5, {}]] },
  defend: { hold: true, frames: [[0.18, { hips: [0, 0.3, 0], chest: [0.18, 0, 0], armR: [-1.45, -0.6, 0], elbowR: [-1.0, 0, 0], armL: [-1.45, 0.6, 0], elbowL: [-1.0, 0, 0], legL: [-0.5, 0, 0], kneeL: [0.8, 0, 0], legR: [0.25, 0, 0], kneeR: [0.5, 0, 0], drop: 0.12 }]] },
  hurt: { frames: [[0.1, { hips: [-0.15, 0, 0], chest: [-0.4, 0.3, 0], head: [0.3, 0, 0], armL: [-0.4, 0, -0.6], armR: [-0.4, 0, 0.6], legR: [0.4, 0, 0] }], [0.45, {}]] },
  drink: { frames: [[0.3, { head: [-0.4, 0, 0], armR: [-1.6, -0.5, 0], elbowR: [-1.9, 0, 0] }], [0.9, { head: [-0.5, 0, 0], armR: [-1.7, -0.5, 0], elbowR: [-1.95, 0, 0] }], [1.2, {}]] },
  speak: { frames: [[0.3, { chest: [0.1, 0, 0], armR: [-1.2, 0, 0.1], elbowR: [-0.35, 0, 0] }], [1.0, { chest: [0.12, 0, 0], armR: [-1.25, 0, 0.1], elbowR: [-0.3, 0, 0] }], [1.3, {}]] },
  reach: { frames: [[0.25, { chest: [0.35, 0, 0], armR: [-1.1, 0, 0], elbowR: [-0.2, 0, 0], drop: 0.05 }], [0.6, {}]] },
  jump: { lying: true, frames: [[0.12, { armL: [-0.7, 0, -0.5], armR: [-0.5, 0, 0.5], legL: [-0.75, 0, 0], kneeL: [1.0, 0, 0], legR: [0.2, 0, 0], kneeR: [0.6, 0, 0] }], [0.5, { armL: [-0.4, 0, -0.6], armR: [-0.4, 0, 0.6], legL: [-0.4, 0, 0], kneeL: [0.5, 0, 0], legR: [0.1, 0, 0], kneeR: [0.3, 0, 0] }], [0.7, {}]] },
  fall: { hold: true, lying: true, frames: [[0.4, { hips: [-0.2, 0, 0.1], chest: [0.5, 0, 0], legL: [-1.2, 0, 0], kneeL: [2.0, 0, 0], legR: [-0.4, 0, 0], kneeR: [1.9, 0, 0], drop: 0.48 }], [0.95, { hips: [1.5, 0, 0.1], chest: [0.05, 0, 0], head: [0, 0.8, 0], armL: [-2.4, 0, -0.5], armR: [-0.5, 0, 0.7], legL: [0.05, 0, 0], legR: [0.05, 0, 0.1], kneeL: [0.1, 0, 0], drop: 0.8 }]] },
  /** Struck hard, bent over the wound and swaying. */
  stagger: { hold: true, pace: 9, frames: [[0.25, { hips: [-0.12, 0.2, 0], chest: [-0.3, 0.25, 0.1], head: [0.25, 0, 0], armL: [-0.5, 0, -0.7], armR: [-0.3, 0, 0.8], legR: [0.45, 0, 0], kneeR: [0.3, 0, 0] }], [0.9, { hips: [0.2, 0.1, 0], chest: [0.5, 0.1, 0], head: [0.35, 0, 0], armL: [-0.75, 0.7, 0.1], elbowL: [-1.7, 0, 0], armR: [-0.1, 0, 0.3], legL: [-0.45, 0, 0], kneeL: [0.6, 0, 0], legR: [0.15, 0, 0], kneeR: [0.4, 0, 0] }]] },
  /** Still on one knee, but looking up. */
  gaze: { hold: true, lying: true, pace: 2.6, frames: [[0.6, { hips: [0, 0, 0], chest: [-0.02, 0, 0], head: [-0.22, 0, 0], armL: [-0.25, 0, -0.12], elbowL: [-0.45, 0, 0], armR: [-0.25, 0, 0.12], elbowR: [-0.45, 0, 0], legL: [-1.45, 0, 0], kneeL: [1.6, 0, 0], legR: [-0.05, 0, 0], kneeR: [1.65, 0, 0], drop: 0.43 }]] },
  kneel: { hold: true, lying: true, frames: [[0.6, { hips: [0.1, 0, 0], chest: [0.35, 0, 0], head: [0.45, 0, 0], armL: [-0.5, 0, 0.1], elbowL: [-0.7, 0, 0], armR: [-0.5, 0, -0.1], elbowR: [-0.7, 0, 0], legL: [-1.45, 0, 0], kneeL: [1.6, 0, 0], legR: [-0.05, 0, 0], kneeR: [1.65, 0, 0], drop: 0.43 }]] },
  /** Down on one knee, stroking something small from its head along its back, three times. */
  openHand: TALK({ armR: [-0.42, 0.25, 0.24], elbowR: [-1.15, 0.3, 0], handR: [-0.1, 0, 0.2], armL: [0.0, 0, -0.17], elbowL: [-0.35, 0, 0], head: [0.04, 0.05, 0] }),
  otherHand: TALK({ armL: [-0.38, -0.25, -0.24], elbowL: [-1.05, -0.3, 0], handL: [-0.1, 0, -0.2], armR: [0.0, 0, 0.17], elbowR: [-0.35, 0, 0], head: [0.03, -0.06, 0] }),
  shrug: TALK({ armR: [-0.3, 0.45, 0.3], elbowR: [-1.0, 0.5, 0], armL: [-0.3, -0.45, -0.3], elbowL: [-1.0, -0.5, 0], head: [0.02, 0, 0.12] }, 1.3),
  toHeart: TALK({ armR: [-0.5, -0.75, 0.1], elbowR: [-1.75, 0, 0], armL: [0.0, 0, -0.17], elbowL: [-0.35, 0, 0], head: [0.14, 0, 0], chest: [0.05, 0, 0] }, 2),
  point: TALK({ armR: [-1.05, 0.7, 0.35], elbowR: [-0.25, 0, 0], armL: [0.0, 0, -0.17], elbowL: [-0.35, 0, 0], head: [0, 0.35, 0], chest: [0, 0.15, 0] }, 1.6),
  nod: { pace: 12, frames: [[0.1, {}], [0.3, { head: [0.26, 0, 0] }], [0.5, { head: [-0.03, 0, 0] }], [0.72, { head: [0.18, 0, 0] }], [1, {}]] },
  shake: { pace: 12, frames: [[0.1, {}], [0.32, { head: [0.05, 0.3, 0] }], [0.6, { head: [0.05, -0.3, 0] }], [0.86, { head: [0.05, 0.2, 0] }], [1.15, {}]] },
  stroke: { lying: true, pace: 7, frames: [[0.45, STROKE(-1.2, -0.12)], ...[0, 1, 2].flatMap((n): [number, Pose][] => [[0.85 + n * 0.8, STROKE(-1.08, 0.22)], [1.25 + n * 0.8, STROKE(-1.28, -0.2)]]), [3.3, {}]] },
};

/**
 * How each kind of fighter strikes. Kael, with two swords, uses the strokes above. The moment a blow lands is the same for
 * every one of them, because the player's timing depends on it: only the way the body gets there is different.
 */
export const STYLES: Partial<Record<string, Partial<Record<ActionName, Action>>>> = {
  /** Sword and shield: a short cut from behind the shield, and a lunge for the heavy blow. */
  sword: {
    attack: { frames: [[0.22, { hips: [0, 0.4, 0], chest: [-0.08, 0.6, 0], armR: [-2.2, 0, 0.55], elbowR: [-1.3, 0, 0], armL: [-1.0, 0.4, 0], elbowL: [-1.2, 0, 0] }], [0.36, { hips: [0.08, -0.15, 0], chest: [0.32, -0.6, 0], armR: [-0.8, -0.5, -0.3], elbowR: [-0.12, 0, 0], armL: [-0.3, 0, -0.35], elbowL: [-1.2, 0, 0], legR: [-0.5, 0, 0], kneeR: [0.5, 0, 0], legL: [0.45, 0, 0] }], [0.6, { hips: [0.05, -0.1, 0], chest: [0.28, -0.5, 0], armR: [-0.45, -0.6, -0.3], elbowR: [-0.3, 0, 0], armL: [-0.6, 0, -0.2], elbowL: [-1.2, 0, 0], legR: [-0.4, 0, 0], kneeR: [0.45, 0, 0], legL: [0.3, 0, 0] }], [1.0, {}]] },
    heavy: { frames: [[0.5, { hips: [0, 0.75, 0], chest: [-0.1, 0.55, 0], head: [0, -0.9, 0], armR: [0.35, 0, 0.35], elbowR: [-1.75, 0, 0], handR: [0.5, 0, 0], armL: [-1.3, 0.1, 0], elbowL: [-0.7, 0, 0], legL: [-0.2, 0, 0], kneeL: [0.3, 0, 0], legR: [0.15, 0, 0], kneeR: [0.6, 0, 0], drop: 0.05 }], [0.72, { hips: [0.2, -0.35, 0], chest: [0.35, -0.55, 0], armR: [-1.35, -0.1, 0], elbowR: [-0.08, 0, 0], handR: [0.9, 0, 0], armL: [0.3, 0, -0.5], elbowL: [-0.9, 0, 0], legR: [-0.95, 0, 0], kneeR: [1.0, 0, 0], legL: [0.65, 0, 0], drop: 0.14 }], [1.0, { hips: [0.18, -0.3, 0], chest: [0.32, -0.5, 0], armR: [-1.25, -0.1, 0], elbowR: [-0.2, 0, 0], handR: [0.8, 0, 0], armL: [0.2, 0, -0.5], elbowL: [-0.9, 0, 0], legR: [-0.85, 0, 0], kneeR: [0.95, 0, 0], legL: [0.55, 0, 0], drop: 0.12 }], [1.3, {}]] },
  },
  /** A spear is drawn back, level, and driven home. */
  spear: {
    attack: { frames: [[0.22, { hips: [0, 0.6, 0], chest: [0, 0.45, 0], head: [0, -0.7, 0], armR: [0.45, 0, 0.3], elbowR: [-1.6, 0, 0], armL: [-1.1, 0.3, 0], elbowL: [-0.6, 0, 0] }], [0.36, { hips: [0.12, -0.2, 0], chest: [0.28, -0.5, 0], armR: [-1.2, -0.15, 0], elbowR: [-0.1, 0, 0], armL: [-0.2, 0, -0.4], elbowL: [-0.9, 0, 0], legR: [-0.7, 0, 0], kneeR: [0.75, 0, 0], legL: [0.5, 0, 0] }], [0.58, { hips: [0.1, -0.1, 0], chest: [0.22, -0.35, 0], armR: [-0.9, 0, 0.05], elbowR: [-0.7, 0, 0], armL: [-0.5, 0, -0.3], elbowL: [-0.9, 0, 0], legR: [-0.5, 0, 0], kneeR: [0.6, 0, 0], legL: [0.35, 0, 0] }], [1.0, {}]] },
  },
  /** A greatsword comes round level, with both hands and the whole body behind it. */
  greatsword: {
    attack: { frames: [[0.22, { hips: [0, 0.6, 0], chest: [0, 0.8, 0], head: [0, -0.8, 0], armR: [-1.0, 0.7, 0.5], elbowR: [-0.9, 0, 0], armL: [-1.25, 0.9, 0.2], elbowL: [-0.7, 0, 0], legR: [0.3, 0, 0], kneeR: [0.4, 0, 0] }], [0.36, { hips: [0.1, -0.4, 0], chest: [0.25, -0.75, 0], armR: [-1.25, -0.5, -0.2], elbowR: [-0.1, 0, 0], armL: [-1.15, 0.2, 0.15], elbowL: [-0.5, 0, 0], legR: [-0.5, 0, 0], kneeR: [0.6, 0, 0], legL: [0.4, 0, 0], drop: 0.06 }], [0.66, { hips: [0.08, -0.6, 0], chest: [0.2, -0.95, 0], armR: [-1.0, -0.8, -0.3], elbowR: [-0.35, 0, 0], armL: [-0.9, -0.2, 0], elbowL: [-0.8, 0, 0], legR: [-0.45, 0, 0], kneeR: [0.55, 0, 0], legL: [0.35, 0, 0], drop: 0.05 }], [1.0, {}]] },
  },
  /** A hammer goes up slowly, and its own weight brings it down. */
  hammer: {
    attack: { frames: [[0.22, { hips: [-0.05, 0.3, 0], chest: [-0.28, 0.35, 0], armR: [-2.75, 0, 0.25], elbowR: [-0.9, 0, 0], armL: [-0.9, 0, -0.3], elbowL: [-0.8, 0, 0] }], [0.36, { hips: [0.16, -0.1, 0], chest: [0.62, -0.3, 0], armR: [-0.75, -0.2, -0.15], elbowR: [-0.12, 0, 0], armL: [0.45, 0, -0.45], legR: [-0.5, 0, 0], kneeR: [0.65, 0, 0], legL: [0.35, 0, 0], drop: 0.08 }], [0.68, { hips: [0.16, -0.1, 0], chest: [0.68, -0.25, 0], armR: [-0.6, -0.2, -0.15], elbowR: [-0.2, 0, 0], armL: [0.2, 0, -0.4], legR: [-0.45, 0, 0], kneeR: [0.6, 0, 0], legL: [0.3, 0, 0], drop: 0.08 }], [1.05, {}]] },
  },
};

/** One full step cycle in ten equal parts, in degrees, starting as the heel lands. Hip and ankle: positive lifts forwards or upwards. */
const WALK = { hip: [28, 22, 12, 2, -8, -11, 3, 21, 31, 31], knee: [5, 16, 14, 7, 5, 12, 38, 60, 45, 13], ankle: [0, -6, 2, 6, 10, 4, -16, -4, 1, 1] };
const RUN = { hip: [36, 28, 12, -4, -17, -11, 13, 38, 48, 44], knee: [18, 38, 36, 22, 24, 58, 94, 92, 58, 24], ankle: [4, 14, 16, 4, -20, -14, 0, 4, 4, 4] };

/** A smooth curve through the ten values (Catmull-Rom), repeating for ever. */
function curve(v: number[], at: number): number {
  const x = (at - Math.floor(at)) * 10, i = Math.floor(x), t = x - i, a = v[(i + 9) % 10], b = v[i % 10], c = v[(i + 1) % 10], d = v[(i + 2) % 10];
  return (b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) * Math.PI / 180;
}
/** Metres covered by one full cycle. Matching this to the ground speed keeps the feet from sliding. */
export const strideLength = (speed: number) => 0.75 + Math.min(speed, 8) * 0.40;

/** `cycle` counts steps, `speed` is in metres per second and `hunch` is how far the dead stoop. */
export function gait(cycle: number, speed: number, hunch: number): Pose {
  const run = Math.min(1, Math.max(0, (speed - 2.6) / 3.6)), size = Math.min(1, speed / 1.3) * (1 - hunch * 0.6), mix = (k: 'hip' | 'knee' | 'ankle', at: number) => (curve(WALK[k], at) * (1 - run) + curve(RUN[k], at) * run) * size;
  const l = cycle, r = cycle + 0.5, p = Math.cos(cycle * Math.PI * 2), q = Math.sin(cycle * Math.PI * 4), swing = (0.36 + run * 0.42) * size, limp = hunch * Math.sin(cycle * Math.PI * 2) * 0.3;
  return {
    hips: [run * 0.10 + 0.02, -p * (0.09 + run * 0.06), Math.sin(cycle * Math.PI * 2) * 0.035 + limp * 0.3], chest: [0.03 + run * 0.15 + hunch + q * 0.015, p * (0.16 + run * 0.12), limp], head: [-run * 0.12 - hunch * 0.6 - q * 0.012, -p * 0.07, -limp * 0.6],
    legL: [-mix('hip', l), 0, -0.02], legR: [-mix('hip', r), 0, 0.02], kneeL: [mix('knee', l), 0, 0], kneeR: [mix('knee', r), 0, 0], footL: [-mix('ankle', l), 0, 0], footR: [-mix('ankle', r), 0, 0],
    armL: [p * swing + 0.05 - hunch * 0.9, 0, -0.17], armR: [-p * swing + 0.05 - hunch * 0.9, 0, 0.17],
    elbowL: [-0.28 - run * 1.05 - Math.max(0, -p) * 0.25 * size, 0, 0], elbowR: [-0.28 - run * 1.05 - Math.max(0, p) * 0.25 * size, 0, 0],
  };
}
/** On a ladder, the opposite hand and foot reach up together. */
export function climb(cycle: number): Pose {
  const s = Math.sin(cycle * Math.PI * 2);
  return {
    chest: [0.06, s * 0.08, 0], head: [-0.25, 0, 0], armL: [-2.2 - s * 0.45, 0, -0.1], armR: [-2.2 + s * 0.45, 0, 0.1], elbowL: [-0.5 + s * 0.35, 0, 0], elbowR: [-0.5 - s * 0.35, 0, 0],
    legL: [-0.6 + s * 0.45, 0, -0.06], legR: [-0.6 - s * 0.45, 0, 0.06], kneeL: [0.95 - s * 0.55, 0, 0], kneeR: [0.95 + s * 0.55, 0, 0],
  };
}
/** The same movement, bent low. The knees fold as much as the hips do, so the feet stay flat. */
export function crouched(p: Pose): Pose {
  const add = (joint: PoseJoint, x: number): Angles => { const a = p[joint] ?? [0, 0, 0]; return [a[0] + x, a[1], a[2]]; };
  return { ...p, hips: add('hips', 0.3), chest: add('chest', 0.35), head: add('head', -0.45), legL: add('legL', -1.0), legR: add('legR', -1.0), kneeL: add('kneeL', 1.2), kneeR: add('kneeR', 1.2), footL: add('footL', -0.5), footR: add('footR', -0.5), armL: add('armL', -0.45), armR: add('armR', -0.45), elbowL: add('elbowL', -0.5), elbowR: add('elbowR', -0.5) };
}
export function standing(time: number, hunch: number): Pose {
  const breathe = Math.sin(time * 1.7) * 0.02, shift = Math.sin(time * 0.31) * 0.03;
  return {
    hips: [0, 0.06 + shift, shift * 0.5], chest: [hunch + breathe, -shift, -shift * 0.6], head: [-hunch * 0.6 - breathe, Math.sin(time * 0.4) * 0.14, hunch * Math.sin(time * 0.9) * 0.6], armL: [0.04 - hunch * 0.9 + breathe, 0, -0.17], armR: [-0.03 - hunch * 0.9 + breathe, 0, 0.17],
    elbowL: [-0.24, 0, 0], elbowR: [-0.32, 0, 0], legL: [-0.05, 0.10, -0.055], legR: [0.04, -0.12, 0.065], kneeL: [0.09, 0, 0], kneeR: [0.05, 0, 0],
  };
}
