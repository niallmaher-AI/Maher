/**
 * Finds a good place to hold a fight.
 *
 * A fight can start anywhere: in a doorway, in a narrow passage, beside a wall. Seen from there it looks cramped, and the
 * camera ends up against the stone. So before a fight starts, this file tries many arrangements close to where Kael stands,
 * gives each one a cost, and returns the cheapest. It only asks the collision world questions and moves nothing itself.
 */
import type { CollisionWorld } from '../world/CollisionWorld';

export interface Point { x: number; z: number }
export interface Staging {
  kael: Point;
  foes: Point[];
  /** The direction Kael faces, and the same thing as a line one metre long. */
  angle: number;
  forward: Point;
  /** Where the camera goes. `side` is 1 when it looks over his right shoulder, -1 for the left. */
  camera: { x: number; y: number; z: number; side: 1 | -1 };
  /** 1 when nothing at all is in the camera's way. Smaller means it had to be pulled in. */
  room: number;
  cost: number;
}

/** How much the camera sees in a fight. Less than while exploring, which brings everybody closer. */
export const LENS = 0.8;

/** How far Kael may be moved, in metres, and what each kind of awkwardness costs. */
const REACH = [0, 0.9, 1.8, 2.7, 3.6, 4.8];
const COST = { perMetre: 0.5, perRadian: 0.9, camera: 9, kaelByWall: 2, cameraByWall: 1, hiddenFoe: 4, foeByWall: 0.6, foeBehindKael: 14, fromIdeal: 0.7 }
/** Seen from the camera, a foe should be at least this far to one side of Kael, in radians, or his back covers it. */
const CLEAR_OF_KAEL = 0.3;
const TURNS = 24;

/**
 * @param at      where Kael stands when the fight starts
 * @param towards where the enemies come from; he faces that way if there is room
 * @param foes    how many enemies there are
 * @param big     true for the Guardian and other giants, who need more space
 * @param ideal   a spot he should be drawn towards, such as the middle of a room
 */
export function chooseGround(c: CollisionWorld, at: { x: number; y: number; z: number }, towards: Point, foes: number, big: boolean, ideal?: Point): Staging {
  const y = at.y, gap = big ? 4.3 : 3.2, back = big ? 3.5 : 2.45, wide = big ? 2.9 : 2.1, high = big ? 2.1 : 1.8;
  const level = (x: number, z: number) => Math.abs(c.groundAt(x, z, y, 0.6) - y) < 0.5;
  const free = (x: number, z: number, radius: number) => !c.push(x, z, y, radius).hit && level(x, z);
  /** Can someone walk straight from one point to the other? */
  const open = (a: Point, b: Point) => level((a.x + b.x) / 2, (a.z + b.z) / 2) && c.ray(a.x, y + 1, a.z, b.x, y + 1, b.z) === 1;
  let best: Staging | null = null;

  const attempt = (kael: Point, place: number, distance: number, angle: number, turned: number, force: boolean): void => {
    let cost = place + turned * COST.perRadian + (ideal ? Math.hypot(kael.x - ideal.x, kael.z - ideal.z) * COST.fromIdeal : 0) + (gap - distance) * 2;
    if (best && cost >= best.cost) return;
    const f = { x: Math.sin(angle), z: Math.cos(angle) }, spots: Point[] = [];
    for (let i = 0; i < foes; i++) {
      const side = (i - (foes - 1) / 2) * 1.8, s = { x: kael.x + f.x * distance + f.z * side, z: kael.z + f.z * distance - f.x * side };
      if (!force && !(free(s.x, s.z, 0.45) && open(kael, s))) return;
      if (!free(s.x, s.z, 0.9)) cost += COST.foeByWall;
      spots.push(s);
    }
    for (const side of [1, -1] as const) {
      const to = { x: kael.x - f.x * back + f.z * side * wide, y: y + high, z: kael.z - f.z * back - f.x * side * wide };
      const k = c.ray(kael.x, y + 1.5, kael.z, to.x, to.y, to.z, true), pull = k === 1 ? 1 : Math.max(0.25, k * 0.88);
      const camera = { x: kael.x + (to.x - kael.x) * pull, y: y + 1.5 + (to.y - y - 1.5) * pull, z: kael.z + (to.z - kael.z) * pull, side };
      const hidden = spots.filter((s) => c.ray(camera.x, camera.y, camera.z, s.x, y + 1.2, s.z, true) < 1).length;
      const bearing = (to: Point) => Math.atan2(to.x - camera.x, to.z - camera.z), his = bearing(kael);
      const covered = big ? 0 : spots.reduce((n, s) => { const d = bearing(s) - his; return n + Math.max(0, CLEAR_OF_KAEL - Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); }, 0);
      const total = cost + covered * COST.foeBehindKael + (1 - pull) * COST.camera + (c.push(camera.x, camera.z, y + 1.2, 0.8).hit ? COST.cameraByWall : 0) + hidden * COST.hiddenFoe;
      if (!best || total < best.cost) best = { kael, foes: spots, angle, forward: f, camera, room: pull, cost: total };
    }
  };

  const base = Math.atan2(towards.x - at.x, towards.z - at.z);
  for (const moved of REACH) for (let d = 0; d < (moved ? 12 : 1); d++) {
    const way = base + d / 12 * Math.PI * 2, kael = { x: at.x + Math.sin(way) * moved, z: at.z + Math.cos(way) * moved };
    if (moved && !(free(kael.x, kael.z, 0.45) && open(at, kael))) continue;
    const tight = c.push(kael.x, kael.z, y, 1.5).hit ? COST.kaelByWall : 0; // Elbow room: this is what gets him out of a doorway
    for (const distance of [gap, gap * 0.8]) for (let i = 0; i < TURNS; i++) {
      const turned = Math.ceil(i / 2) * Math.PI * 2 / TURNS;
      attempt(kael, moved * COST.perMetre + tight, distance, base + (i % 2 ? 1 : -1) * turned, turned, false);
    }
  }
  // Nowhere fits. This should not happen in the built levels, but a cramped fight is better than none.
  if (!best) attempt({ x: at.x, z: at.z }, 0, gap, base, 0, true);
  return best!;
}
