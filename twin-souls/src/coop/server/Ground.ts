/** What the server knows about the hill when it checks a building request: the same rules as in the browser, without any 3D. */
import type { Area, Placed, SavedPiece, Site } from '../../building/BuildPlan';
import { BuildPlan } from '../../building/BuildPlan';
import { BEACON, BEAM, CLEAR, HEAPS, HILL, HILL as H, hillHeight, WALL_PARTS, WALL_Z } from '../HillShape';
import type { Pose } from '../Messages';
import { heapThere, type Rec } from '../rules/Record';

const near = (a: Area, x: number, z: number, r: number) => Math.hypot(Math.max(a.minX - x, 0, x - a.maxX), Math.max(a.minZ - z, 0, z - a.maxZ)) < r;
const site = (rec: Rec, people: (Pose | null)[]): Site => ({
  ground: (x, z) => hillHeight(x, z),
  buildable: (x, z, y) => y > -1.5 && x > H.minX && x < H.maxX && z > HILL.minZ && z < HILL.maxZ,
  blocked: (a) => WALL_PARTS.some(([from, to]) => a.minX < to - 0.1 && a.maxX > from + 0.1 && a.minZ < WALL_Z + 0.4 && a.maxZ > WALL_Z - 0.4 && a.bottom < 2.6) || near(a, BEACON.x, BEACON.z, BEACON.radius)
    || !rec.gathered.includes('beam') && near(a, BEAM.x, BEAM.z, 1) || HEAPS.some((h) => heapThere(rec, h.id) && near(a, h.x, h.z, 0.5)) && a.bottom < 1,
  reserved: (a) => CLEAR.some(([x, z, r]) => near(a, x, z, r)),
  occupied: (a) => people.some((p) => p && a.top > p.y + 0.3 && a.bottom < p.y + 1.7 && near(a, p.x, p.z, 0.4)),
});

/** Why a piece cannot be placed or taken down, or null if it can. */
export function refuses(rec: Rec, people: (Pose | null)[], [kind, x, z, level, turn, base = 0]: SavedPiece, remove: boolean): string | null {
  const plan = new BuildPlan(), s = site(rec, people), p: Placed = { kind, x, z, level, turn, base }; plan.restore(rec.built); if (!remove) return plan.refusal(p, s);
  const mine = plan.pieces.find((q) => q.kind === kind && q.x === x && q.z === z && q.level === level && q.base === base);
  return !mine ? 'It is not there any more' : plan.holdsSomething(mine, s) ? 'Something is resting on it' : null;
}
