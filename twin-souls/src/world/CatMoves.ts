/**
 * How a cat moves: where its paws go when it walks, trots or runs, how it sits, crouches and washes, and how a leg bends so
 * that the paw arrives where it should. Only numbers here. Cat.ts puts them on the model.
 *
 * Animating "from the paw up" (called inverse kinematics) is what keeps the paws still on the ground while the body moves over
 * them. Metres here are for a real cat. Cat.ts makes it a little larger.
 *
 * Positive pitch turns the nose down. Paws are listed front left, front right, hind left, hind right.
 */
export interface Paw { x: number; y: number; z: number; /** How far the heel leans back from upright, in radians. */ heel: number }
export interface CatPose {
  /** The hips: height, place along the body, and pitch. Then the pitch of each part of the back, from there to the head. */
  height: number; along: number; hips: number; loin: number; back: number; chest: number; neck: number; nape: number; head: number;
  /** Bends to the side, spread along the back and along the neck. */
  sway: number; look: number; tilt: number;
  /** The tail: pitch at its root, how much each joint after that curls up, and how much each curls round to the side. */
  tail: number; curl: number; wrap: number;
  /** 0 is open and 1 is shut. */
  lids: number; /** 0 is pricked and 1 is laid flat. */ ears: number;
  paws: [Paw, Paw, Paw, Paw];
}

const FRONT = { x: 0.034, z: 0.094, heel: 0.39 }, HIND = { x: 0.034, z: -0.146, heel: 0.28 }, FLAT = 0.012;
const paws = (front: Partial<Paw> = {}, hind: Partial<Paw> = {}): CatPose['paws'] => [-1, 1].map((s) => ({ y: FLAT, z: FRONT.z, heel: FRONT.heel, ...front, x: s * (front.x ?? FRONT.x) })).concat([-1, 1].map((s) => ({ y: FLAT, z: HIND.z, heel: HIND.heel, ...hind, x: s * (hind.x ?? HIND.x) }))) as CatPose['paws'];
/** How far the front reaches ahead of the hips is set by the back, so each pose places the hips to suit the front paws. */
export const STAND: CatPose = { height: 0.232, along: -0.125, hips: 0, loin: 0, back: 0, chest: 0, neck: -0.12, nape: -0.06, head: 0.16, sway: 0, look: 0, tilt: 0, tail: 0.25, curl: 0.06, wrap: 0.03, lids: 0, ears: 0, paws: paws() };
export const SIT: CatPose = { ...STAND, height: 0.074, along: -0.052, hips: -1.12, loin: 0.08, back: 0.24, chest: 0.2, neck: 0.1, nape: 0.18, head: 0.34, tail: 1.06, curl: 0.0, wrap: 0.42, paws: paws({ x: 0.022, z: 0.103, heel: 0.12 }, { x: 0.052, z: 0.040, heel: 1.42 }) };
/** Lying with the paws tucked in, as cats do when they mean to stay. */
export const LOAF: CatPose = { ...STAND, height: 0.082, along: -0.105, hips: -0.34, loin: 0.24, back: 0.26, chest: -0.02, neck: -0.18, nape: -0.1, head: 0.16, tail: 0.3, curl: 0.0, wrap: 0.42, lids: 0.35, paws: paws({ x: 0.026, z: 0.128, heel: 1.5 }, { x: 0.058, z: -0.045, heel: 1.45 }) };
export const ASLEEP: CatPose = { ...LOAF, neck: 0.42, nape: 0.2, head: -0.18, look: 0.35, tilt: 0.12, lids: 1, ears: 0.15 };
/** Under a hand: up on its toes, back raised, chin up. */
export const STROKED: CatPose = { ...STAND, height: 0.240, hips: 0.1, loin: -0.1, back: 0.02, chest: 0.02, neck: -0.42, nape: -0.16, head: 0.24, tail: 0.95, curl: 0.10, wrap: 0.05, lids: 0.86, ears: 0.12 };

/** Every hair on end: back arched, ears flat, tail straight up. */
export const ARCHED: CatPose = { ...STAND, height: 0.246, along: -0.105, hips: -0.42, loin: 0.32, back: 0.36, chest: 0.2, neck: -0.1, nape: 0.05, head: 0.05, tail: 1.35, curl: 0.05, wrap: 0, ears: 0.9, paws: paws({ z: 0.082, heel: 0.2 }, { z: -0.112, heel: 0.1 }) };

const mix = (a: number, b: number, k: number) => a + (b - a) * k, ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type Numbers = Exclude<keyof CatPose, 'paws'>;
const NUMBERS = Object.keys(STAND).filter((k) => k !== 'paws') as Numbers[], PARTS = ['x', 'y', 'z', 'heel'] as const;
export const copy = (p: CatPose): CatPose => ({ ...p, paws: p.paws.map((q) => ({ ...q })) as CatPose['paws'] });
/** Moves `from` towards `to`: not at all when `k` is 0, and all the way when it is 1. */
export function blend(from: CatPose, to: CatPose, k: number): CatPose { const out = copy(from); for (const n of NUMBERS) out[n] = mix(from[n], to[n], k); out.paws.forEach((p, i) => { for (const n of PARTS) p[n] = mix(p[n], to.paws[i][n], k); }); return out; }

// --- Walking, trotting and running ----------------------------------------------

/** Metres covered by one full cycle of the four legs. */
export const catStride = (speed: number) => 0.2 + 0.22 * speed;
/** The part of a cycle for which each paw is on the ground. */
export const onGround = (speed: number) => Math.min(0.66, (0.22 + 0.012 * speed) / catStride(speed));
/** When each paw lands. A walk lands them one at a time, a trot in crosswise pairs, and a run hind pair first. */
export function landings(speed: number): number[] {
  const trot = ramp(1.0, 1.7, speed), run = ramp(3.0, 4.2, speed), at = (walk: number, two: number, gallop: number) => mix(mix(walk, two, trot), gallop, run);
  return [at(0.25, 0.5, 0.46), at(0.75, 1, 0.58), at(0, 0, 0), at(0.5, 0.5, 0.12)];
}
/** `cycle` counts full cycles, and `speed` is in metres per second. */
export function catGait(cycle: number, speed: number): CatPose {
  const run = ramp(3.0, 4.2, speed), trot = ramp(1.0, 1.7, speed), down = onGround(speed), reach = catStride(speed) * down, lift = 0.022 + 0.018 * trot + 0.03 * run, whole = cycle * Math.PI * 2, p = copy(STAND);
  landings(speed).forEach((land, i) => {
    const at = cycle - land - Math.floor(cycle - land), paw = p.paws[i], hind = i > 1; paw.x *= 1 - 0.35 * Math.min(1, speed);
    if (at < down) { const u = at / down; paw.z += reach * (0.5 - u); paw.heel += (hind ? 0.75 : 0.6) * (u - 0.4); return; } // On the ground it moves back exactly as fast as the cat moves forward.
    const u = (at - down) / (1 - down), swing = u * u * (3 - 2 * u); paw.z += reach * (swing - 0.5); paw.y += Math.sin(u * Math.PI) ** 0.8 * lift * (hind ? 1 : 1.15);
    paw.heel += mix((hind ? 0.75 : 0.6) * 0.6, (hind ? 0.75 : 0.6) * -0.4, swing) + Math.sin(u * Math.PI) * (hind ? 0.55 : 1.15);
  });
  // The back bends and stretches in a run, and the shoulders dip in turn in a walk.
  const bend = Math.sin(whole + 0.6) * run, twice = Math.sin(whole * 2);
  p.height += -0.012 - 0.010 * trot - 0.014 * run + twice * (0.003 + 0.006 * trot * (1 - run)) + bend * 0.014;
  p.hips = -0.02 + bend * 0.3; p.loin = -bend * 0.24; p.back = -bend * 0.2; p.chest = bend * 0.1; p.neck += 0.12 + 0.16 * trot + 0.08 * run; p.nape += 0.08 * trot; p.head -= 0.1 + 0.2 * trot + 0.06 * run + bend * 0.04 + twice * 0.012;
  p.sway = Math.sin(whole) * 0.05 * (1 - run); p.look = -p.sway * 0.8; p.tail = mix(mix(0.62, 0.42, trot), 0.12, run); p.curl = mix(mix(0.13, 0.07, trot), 0.02, run); p.wrap = Math.sin(whole) * 0.025; p.ears = 0.3 * run;
  return p;
}

// --- Bending a leg ----------------------------------------------------------------

export interface LegShape { upper: number; lower: number }
/** The angle of a direction, measured from straight up and growing towards the front. A joint turned by `t` adds `t` to it. */
export const angleOf = (y: number, z: number) => Math.atan2(z, y);
/**
 * Bends a leg of two bones so that it ends at (y, z), measured from its top joint. Returns the angles of both bones.
 * A front leg folds its elbow backwards. A hind leg folds its knee forwards.
 */
export function bendLeg(leg: LegShape, y: number, z: number, hind: boolean): [upper: number, lower: number] {
  const { upper: a, lower: b } = leg, far = Math.min((a + b) * 0.998, Math.max(Math.abs(a - b) + 0.002, Math.hypot(y, z))), along = angleOf(y, z), open = Math.acos(Math.min(1, Math.max(-1, (a * a + far * far - b * b) / (2 * a * far))));
  const top = along + (hind ? -open : open), ty = Math.cos(along) * far - Math.cos(top) * a, tz = Math.sin(along) * far - Math.sin(top) * a;
  return [top, angleOf(ty, tz)];
}
