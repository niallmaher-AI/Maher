/**
 * Where to put the camera in a story scene. This file is only geometry: it is given places and heights, and gives back
 * places. It knows nothing about the game or about 3D objects, so the tests can check it, and the two-player game can use it.
 *
 * Three habits of film-makers are built in:
 *   - The camera stays on one side of the line between two people, so that each keeps to their own side of the picture.
 *   - Coming back to a face brings the camera a little nearer than the last time.
 *   - A wall or a bystander in the way is never filmed: another angle is tried, and then a shorter distance.
 */
export interface Point { x: number; y: number; z: number }
/** Somebody who can be filmed. `y` is the ground, and `eyes` is the height of the eyes now, which is lower when they kneel. */
export interface Subject extends Point { yaw: number; height: number; eyes: number }
/** One picture: where the camera is, what it looks at, and how much it takes in from top to bottom, in radians. */
export interface View { eye: Point; look: Point; lens: number }
/** How far a straight line gets before something solid stops it, from 0 to 1. */
export type Sight = (from: Point, to: Point) => number;

/** How a picture that lasts changes while the player reads. All of them are slow. */
export type Move = 'in' | 'out' | 'left' | 'right' | 'rise' | 'still';

export const between = (a: Point, b: Point, k: number): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
const flat = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.z - a.z);

/** How far a bystander is from the line between the camera and a face, seen from above. */
function aside(p: Point, from: Point, to: Point): number {
  const dx = to.x - from.x, dz = to.z - from.z, k = Math.max(0, Math.min(1, ((p.x - from.x) * dx + (p.z - from.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - from.x - dx * k, p.z - from.z - dz * k);
}

/** Close shots see little, so that the background goes soft and far away. */
export const FACE_LENS = 0.5;
/** Angles from the way that somebody is looking, best first. Straight on is the last choice, because it looks like a passport. */
const ANGLES = [0.52, 0.8, 0.28, -0.52, 1.1, -0.8, 0];

/**
 * A face. `towards` is whoever they are talking to, `side` (1 or -1) the side of the line to stay on, and `visit` how often
 * this face has been shown before in the scene.
 */
export function face(who: Subject, towards: Point | null, side: number, visit: number, sight: Sight, others: Point[] = []): View {
  // Somebody who has turned their back on the other is filmed from where their face is.
  const size = who.height / 1.8, turned = towards && flat(who, towards) > 0.5 ? Math.atan2(towards.x - who.x, towards.z - who.z) : who.yaw, facing = Math.cos(turned - who.yaw) < -0.3 ? who.yaw : turned;
  const head = { x: who.x, y: who.eyes, z: who.z }, wanted = size * Math.max(1.25, 1.75 - visit * 0.17);
  let best: { eye: Point; score: number; reach: number } | null = null;
  for (const [i, turn] of ANGLES.entries()) {
    const a = facing + turn * side, eye = { x: who.x + Math.sin(a) * wanted, y: who.eyes + 0.02 * size, z: who.z + Math.cos(a) * wanted };
    // Somebody on their knees is looking at the ground, so the camera goes down to find the face.
    if (who.eyes - who.y < who.height * 0.75) eye.y -= 0.3 * size;
    // A giant is filmed from below, from the height of a man.
    if (size > 1.4) eye.y = who.y + (who.eyes - who.y) * 0.5;
    const reach = sight(head, eye), crowded = others.some((p) => aside(p, eye, head) < 0.42 && flat(p, who) > 0.3) ? 1 : 0, score = (1 - Math.min(1, reach / 0.98)) * 3 + crowded * 2 + i * 0.12;
    if (!best || score < best.score) best = { eye, score, reach };
  }
  const { eye, reach } = best!, near = reach < 0.98 ? Math.max(0.42, reach * 0.88) : 1;
  // The words are at the bottom of the screen, so the face belongs above the middle.
  return { eye: near < 1 ? between(head, eye, near) : eye, look: { ...head, y: head.y - 0.13 * size * near }, lens: FACE_LENS };
}

/** From behind somebody's shoulder, at whatever they are looking at. */
export function behind(who: Subject, side: number, sight: Sight): View {
  const s = Math.sin(who.yaw), c = Math.cos(who.yaw), head = { x: who.x, y: who.eyes + 0.1, z: who.z }, eye = { x: who.x - s * 2.3 + c * 0.75 * side, y: who.eyes + 0.32, z: who.z - c * 2.3 - s * 0.75 * side }, reach = sight(head, eye);
  return { eye: reach < 0.98 ? between(head, eye, reach * 0.88) : eye, look: { x: who.x + s * 4, y: who.eyes - 0.35, z: who.z + c * 4 }, lens: 0.75 };
}

/** Two people from the side, both of them whole down to the knee. Null if there is no room for it. */
export function both(a: Subject, b: Subject, side: number, sight: Sight, others: Point[] = []): View | null {
  const d = flat(a, b); if (d < 0.6 || d > 9) return null;
  const mid = between(a, b, 0.5), top = Math.max(a.eyes, b.eyes), fx = (b.x - a.x) / d, fz = (b.z - a.z) / d, look = { x: mid.x, y: top - 0.42, z: mid.z }, away = 1.8 + d * 0.9;
  for (const s of [side, -side]) for (const slant of [0.35, 0, -0.35]) {
    const eye = { x: mid.x + (fz * Math.cos(slant) + fx * Math.sin(slant)) * s * away, y: top - 0.12, z: mid.z + (-fx * Math.cos(slant) + fz * Math.sin(slant)) * s * away };
    if (sight(look, eye) > 0.98 && !others.some((p) => aside(p, eye, mid) < 0.5)) return { eye, look, lens: 0.62 };
  }
  return null;
}

/** The camera as it creeps: k goes from 0 to 1 over the whole move. It never goes through a wall. */
export function creep(v: View, move: Move, k: number, sight: Sight): View {
  if (move === 'still' || !k) return v;
  const { eye, look } = v, dx = eye.x - look.x, dz = eye.z - look.z, by = (turn: number, far: number, up: number): View => {
    const c = Math.cos(turn), s = Math.sin(turn), to = { x: look.x + (dx * c + dz * s) * far, y: look.y + (eye.y - look.y) * far + up, z: look.z + (dz * c - dx * s) * far };
    const clear = sight(eye, to); return { eye: clear < 1 ? between(eye, to, clear * 0.8) : to, look, lens: v.lens };
  };
  switch (move) {
    case 'in': return by(0, 1 - 0.14 * k, 0);
    case 'out': return by(0, 1 + 0.2 * k, 0.12 * k);
    case 'left': return by(-0.13 * k, 1 - 0.04 * k, 0);
    case 'right': return by(0.13 * k, 1 - 0.04 * k, 0);
    case 'rise': return by(0.04 * k, 1 + 0.12 * k, 1.1 * k);
  }
}
/** Starts at once and comes slowly to rest, because nobody knows how long the player will read. */
export const settle = (seconds: number, over: number): number => 1 - (1 - Math.min(1, seconds / over)) ** 2;
