/**
 * Our own small collision system.
 *
 * A full physics engine would be overkill: nothing in the game tumbles or bounces. We need three answers:
 *   groundAt()  how high is the floor under this point?
 *   push()      if a person (a circle seen from above) overlaps a wall, where should they be moved to?
 *   ray()       what does a line hit first? (used by the camera, and for enemies' line of sight)
 *
 * Walls are boxes that can be turned around the vertical axis. Floors are flat rectangles or straight ramps, so the
 * village and the tunnels beneath it exist in ONE continuous world: stairs really do lead down.
 */
export interface Box {
  x: number; z: number; halfX: number; halfZ: number;
  cos: number; sin: number;
  bottom: number; top: number;
  enabled: boolean;
  /** Blocks only the camera, not people. Used for ceilings and thin earth layers. */
  cameraOnly: boolean;
}
export interface Floor {
  minX: number; maxX: number; minZ: number; maxZ: number;
  /** Height at the min and max end of the ramp. Equal for flat floors. */
  y0: number; y1: number; axis: 'x' | 'z';
  enabled: boolean;
}
/** A rectangle where the terrain has been cut away. */
export interface Hole { minX: number; maxX: number; minZ: number; maxZ: number; enabled: boolean }

/** Something to climb. dx, dz point from the climber into the wall behind it, and x, z is the foot of that wall. */
export interface Ladder { x: number; z: number; dx: number; dz: number; bottom: number; top: number }

type Solid = Box | Floor | Ladder | Hole;

const CELL = 6;

export class CollisionWorld {
  readonly boxes: Box[] = [];
  readonly floors: Floor[] = [];
  readonly holes: Hole[] = [];
  readonly ladders: Ladder[] = [];
  /** Grid of nearby boxes, so that we test about ten boxes per step instead of two thousand. */
  private readonly grid = new Map<string, Box[]>();
  terrain: (x: number, z: number) => number = () => 0;
  /** The edge of the area Kael may walk in. Returns where he should be instead, or null if he is inside it. */
  limit: (x: number, y: number, z: number) => { x: number; z: number } | null = () => null;

  addBox(x: number, z: number, sizeX: number, sizeZ: number, rotation: number, bottom: number, top: number, cameraOnly = false): Box {
    const box: Box = { x, z, halfX: sizeX / 2, halfZ: sizeZ / 2, cos: Math.cos(rotation), sin: Math.sin(rotation), bottom, top, enabled: true, cameraOnly };
    this.boxes.push(box);
    const reachX = Math.abs(box.halfX * box.cos) + Math.abs(box.halfZ * box.sin);
    const reachZ = Math.abs(box.halfX * box.sin) + Math.abs(box.halfZ * box.cos);
    for (let i = Math.floor((x - reachX - 1) / CELL); i <= Math.floor((x + reachX + 1) / CELL); i++) {
      for (let j = Math.floor((z - reachZ - 1) / CELL); j <= Math.floor((z + reachZ + 1) / CELL); j++) {
        const key = `${i},${j}`;
        const cell = this.grid.get(key);
        if (cell) cell.push(box); else this.grid.set(key, [box]);
      }
    }
    return box;
  }

  /** Everything that has been added since `before` was taken with this same function. */
  since(before?: number[]): { count: number[]; parts: Solid[] } { const lists: Solid[][] = [this.boxes, this.floors, this.ladders, this.holes]; return { count: lists.map((l) => l.length), parts: before ? lists.flatMap((l, i) => l.slice(before[i])) : [] }; }
  /** Takes boxes and floors away again, for things Kael builds and dismantles, and for a place that he has left. */
  remove(parts: Solid[]): void {
    const gone = new Set<Solid>(parts), keep = <T extends Solid>(list: T[]) => { for (let i = list.length - 1; i >= 0; i--) if (gone.has(list[i])) list.splice(i, 1); };
    keep(this.boxes); keep(this.floors); keep(this.ladders); keep(this.holes);
    for (const [key, cell] of this.grid) { keep(cell); if (!cell.length) this.grid.delete(key); }
  }

  /** Does any box that `counts` overlap this upright, unrotated area? Used to decide whether there is room to build. */
  overlaps(a: { minX: number; maxX: number; minZ: number; maxZ: number; bottom: number; top: number }, counts: (b: Box) => boolean): boolean {
    const cx = (a.minX + a.maxX) / 2, cz = (a.minZ + a.maxZ) / 2, hx = (a.maxX - a.minX) / 2, hz = (a.maxZ - a.minZ) / 2;
    const seen = new Set<Box>();
    for (let i = Math.floor(a.minX / CELL); i <= Math.floor(a.maxX / CELL); i++) for (let j = Math.floor(a.minZ / CELL); j <= Math.floor(a.maxZ / CELL); j++) for (const b of this.grid.get(`${i},${j}`) ?? []) {
      if (seen.has(b)) continue;
      seen.add(b); if (b.bottom >= a.top || b.top <= a.bottom || !counts(b)) continue;
      // Two rectangles are apart if, looking along one side of either of them, there is a gap between their shadows.
      const dx = b.x - cx, dz = b.z - cz, c = Math.abs(b.cos), s = Math.abs(b.sin);
      if (Math.abs(dx) >= hx + b.halfX * c + b.halfZ * s || Math.abs(dz) >= hz + b.halfX * s + b.halfZ * c) continue;
      if (Math.abs(dx * b.cos - dz * b.sin) >= b.halfX + hx * c + hz * s || Math.abs(dx * b.sin + dz * b.cos) >= b.halfZ + hx * s + hz * c) continue;
      return true;
    }
    return false;
  }

  addFloor(minX: number, maxX: number, minZ: number, maxZ: number, y0: number, y1 = y0, axis: 'x' | 'z' = 'z'): Floor {
    const floor: Floor = { minX, maxX, minZ, maxZ, y0, y1, axis, enabled: true };
    this.floors.push(floor);
    return floor;
  }
  addHole(minX: number, maxX: number, minZ: number, maxZ: number, enabled: boolean): Hole {
    const hole = { minX, maxX, minZ, maxZ, enabled };
    this.holes.push(hole);
    return hole;
  }

  private near(x: number, z: number): Box[] { return this.grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []; }

  addLadder(ladder: Ladder): Ladder { this.ladders.push(ladder); return ladder; }
  /** The ladder within arm's reach of someone at this point, if there is one. */
  ladderAt(x: number, z: number, y: number): Ladder | null {
    return this.ladders.find((l) => { const px = l.x - x, pz = l.z - z, ahead = px * l.dx + pz * l.dz, aside = Math.abs(px * l.dz - pz * l.dx); return ahead > 0 && ahead < 0.95 && aside < 0.55 && y > l.bottom - 0.3 && y < l.top; }) ?? null;
  }

  /** Highest surface that someone standing at height y could be standing on (allowing one small step up). `skip` leaves some out. */
  groundAt(x: number, z: number, y: number, step = 0.45, skip?: (part: Box | Floor) => boolean): number {
    let best = -Infinity;
    const reach = y + step + 0.001;
    const inHole = this.holes.some((h) => h.enabled && x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ);
    if (!inHole) { const t = this.terrain(x, z); if (t <= reach) best = t; }
    for (const f of this.floors) {
      if (!f.enabled || x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ || skip?.(f)) continue;
      const k = f.axis === 'x' ? (x - f.minX) / (f.maxX - f.minX) : (z - f.minZ) / (f.maxZ - f.minZ);
      const h = f.y0 + (f.y1 - f.y0) * k;
      if (h <= reach && h > best) best = h;
    }
    for (const b of this.near(x, z)) {
      if (!b.enabled || b.cameraOnly || b.top > reach || b.top <= best || skip?.(b)) continue;
      const dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx * b.cos - dz * b.sin) <= b.halfX && Math.abs(dx * b.sin + dz * b.cos) <= b.halfZ) best = b.top;
    }
    return best;
  }

  /** Moves a circle out of every wall it overlaps. Two passes settle inside corners. */
  push(x: number, z: number, y: number, radius: number, height = 1.75, step = 0.45): { x: number; z: number; hit: boolean } {
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const b of this.near(x, z)) {
        if (!b.enabled || b.cameraOnly || b.bottom >= y + height || b.top <= y + step) continue;
        // Work in the box's own axes, where it is not rotated.
        const dx = x - b.x, dz = z - b.z;
        let lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos;
        const cx = Math.max(-b.halfX, Math.min(b.halfX, lx)), cz = Math.max(-b.halfZ, Math.min(b.halfZ, lz));
        let ox = lx - cx, oz = lz - cz;
        const d2 = ox * ox + oz * oz;
        if (d2 >= radius * radius) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), k = (radius - d) / d;
          lx += ox * k; lz += oz * k;
        } else {
          // The centre is inside the box: leave by the nearest side.
          const px = b.halfX + radius - Math.abs(lx), pz = b.halfZ + radius - Math.abs(lz);
          if (px < pz) lx += (lx < 0 ? -px : px); else lz += (lz < 0 ? -pz : pz);
        }
        x = b.x + lx * b.cos + lz * b.sin;
        z = b.z - lx * b.sin + lz * b.cos;
        hit = moved = true;
      }
      if (!moved) break;
    }
    return { x, z, hit };
  }

  /** Distance along a line from a to b to the first obstacle, as a fraction 0..1. Returns 1 when nothing is hit. */
  ray(ax: number, ay: number, az: number, bx: number, by: number, bz: number, forCamera = false): number {
    let nearest = 1;
    const seen = new Set<Box>();
    const length = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(length / (CELL / 2)));
    for (let s = 0; s <= steps; s++) {
      for (const b of this.near(ax + (bx - ax) * s / steps, az + (bz - az) * s / steps)) {
        if (!b.enabled || seen.has(b) || (b.cameraOnly && !forCamera)) continue;
        seen.add(b);
        const t = rayBox(b, ax, ay, az, bx, by, bz);
        if (t !== null && t < nearest) nearest = t;
      }
    }
    return nearest;
  }
}

/** How far along a line from a to b it enters a box, from 0 to 1, or null if it misses. */
export function rayBox(b: Box, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number | null {
  const ox = ax - b.x, oz = az - b.z, vx = bx - ax, vz = bz - az;
  return slab([ox * b.cos - oz * b.sin, ay, ox * b.sin + oz * b.cos], [vx * b.cos - vz * b.sin, by - ay, vx * b.sin + vz * b.cos], [-b.halfX, b.bottom, -b.halfZ], [b.halfX, b.top, b.halfZ]);
}

/** Standard ray against box test: clip the line by each pair of parallel faces in turn. */
function slab(origin: number[], direction: number[], min: number[], max: number[]): number | null {
  let enter = 0, leave = 1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(direction[i]) < 1e-9) { if (origin[i] < min[i] || origin[i] > max[i]) return null; continue; }
    let a = (min[i] - origin[i]) / direction[i], b = (max[i] - origin[i]) / direction[i];
    if (a > b) [a, b] = [b, a];
    enter = Math.max(enter, a); leave = Math.min(leave, b);
    if (enter > leave) return null;
  }
  return enter;
}
