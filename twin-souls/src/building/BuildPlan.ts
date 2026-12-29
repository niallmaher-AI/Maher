/**
 * The rules of building, with no 3D in them: what stands where, what holds it up, and whether something new would fit.
 * BuildManager.ts shows the result. Keeping the two apart means the rules can be tested in a moment, without a picture.
 */
import { CELL, GROUND_STEP, LEVEL_HEIGHT, MAX_LEVEL, MAX_PIECES, MAX_SPAN, PIECES, RAMP_RISE, type PieceDef, type PieceId } from '../data/buildables';

/**
 * One placed piece. x and z are whole metres. A cell's middle has two odd numbers. An edge has one odd and one even.
 * `turn` counts quarter turns clockwise from north, so `forwards` is north, east, south or west.
 * `base` is the height of the ground its building starts from, and `level` counts storeys above that.
 */
export interface Placed { kind: PieceId; x: number; z: number; level: number; turn: number; base: number }
/** An upright box in the world, for asking whether a place is free. */
export interface Area { minX: number; maxX: number; minZ: number; maxZ: number; bottom: number; top: number }

/** What the plan needs to know about the world around it. */
export interface Site {
  /** Height of the highest natural surface at or below `y`, ignoring what Kael built. -Infinity if there is none. */
  ground(x: number, z: number, y: number): number;
  /** Is building allowed here at all? */
  buildable(x: number, z: number, y: number): boolean;
  /** Is there a wall, tree, hillside or other object here that Kael did not build? */
  blocked(area: Area): boolean;
  /** Must this place stay open for the story? */
  reserved(area: Area): boolean;
  /** Is somebody standing here? */
  occupied(area: Area): boolean;
}

/** The ground under a piece may rise this far above its base, or fall this far below it. A footing fills the gap beneath. */
const GROUND_ABOVE = 0.25, GROUND_BELOW = 1;
/** Two heights this close count as the same. */
const LEVEL_WITH = 0.3;

const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
export const forwards = (turn: number): readonly [number, number] => DIR[((turn % 4) + 4) % 4];
const mod2 = (n: number) => ((n % 2) + 2) % 2;
const edgesOf = (x: number, z: number): [number, number][] => DIR.map(([dx, dz]) => [x + dx, z + dz]);
/** The two cells on either side of an edge. */
const cellsBeside = (x: number, z: number): [number, number][] => (mod2(z) === 0 ? [[x, z - 1], [x, z + 1]] : [[x - 1, z], [x + 1, z]]);

/** The height a piece stands at, in metres. */
export const heightOf = (p: { base: number; level: number }): number => p.base + p.level * LEVEL_HEIGHT;

/** Turns a point given as "across, forwards" into world metres. */
export function toWorld(p: Placed, across: number, ahead: number): [number, number] {
  const [dx, dz] = forwards(p.turn); return [p.x + across * dz + ahead * dx, p.z - across * dx + ahead * dz];
}
/** The space taken by each solid part of a piece. */
export function areas(p: Placed): (Area & { cameraOnly: boolean })[] {
  const sideways = p.turn % 2 !== 0, base = heightOf(p);
  return PIECES[p.kind].solids.map((s) => {
    const [x, z] = toWorld(p, s.x, s.z), hx = (sideways ? s.sz : s.sx) / 2, hz = (sideways ? s.sx : s.sz) / 2;
    return { minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, bottom: base + s.y, top: base + s.y + s.sy, cameraOnly: !!s.cameraOnly };
  });
}

/** Points under a piece where the ground is measured. */
function feet(p: Placed): [number, number][] {
  if (PIECES[p.kind].fits === 'edge') return [-0.95, 0, 0.95].map((a) => toWorld(p, a, p.kind === 'ladder' ? -0.3 : 0));
  return (p.kind === 'stairs' ? [-0.95, 0, 1, 2, 2.95] : [-0.95, 0, 0.95]).flatMap((b) => [-0.95, 0, 0.95].map((a) => toWorld(p, a, b)));
}
/** The lowest and highest ground under a piece, looking no higher than `y`. */
export function groundUnder(p: Placed, site: Site, y: number): { low: number; high: number } {
  const list = feet(p).map(([x, z]) => site.ground(x, z, y)); return { low: Math.min(...list), high: Math.max(...list) };
}
/** The base a piece would have if it stood on the ground here. */
export const baseOn = (high: number): number => Math.ceil((high - GROUND_ABOVE) / GROUND_STEP) * GROUND_STEP || 0; // Never -0

/** The two ends of a bridge or ramp: the point where the next piece would meet it, and the height there. */
function ends(p: Placed): { x: number; z: number; y: number; dx: number; dz: number }[] {
  const [dx, dz] = forwards(p.turn), y = heightOf(p);
  return [{ x: p.x - dx, z: p.z - dz, y, dx: -dx, dz: -dz }, { x: p.x + dx, z: p.z + dz, y: y + (p.kind === 'ramp' ? RAMP_RISE : 0), dx, dz }];
}

/** Is this position on the right part of the grid for this kind of piece? */
export function onGrid(p: Placed): boolean {
  if (![p.x, p.z, p.level, p.turn, p.base / GROUND_STEP].every(Number.isInteger) || p.level < 0 || p.level > MAX_LEVEL || p.turn < 0 || p.turn > 3) return false;
  if (PIECES[p.kind].spans && p.level) return false; // Bridges and ramps go by height alone.
  if (PIECES[p.kind].fits === 'cell') return mod2(p.x) === 1 && mod2(p.z) === 1;
  return p.turn % 2 === 0 ? mod2(p.x) === 1 && mod2(p.z) === 0 : mod2(p.x) === 0 && mod2(p.z) === 1;
}

/** A stretch of height that a piece uses, in one column of the grid. */
interface Slot { column: string; from: number; to: number }
type Layer = 'edge' | 'floor' | 'body';
const column = (layer: string, x: number, z: number) => `${layer}:${x}:${z}`;

export class BuildPlan {
  readonly pieces: Placed[] = [];
  /** What is taken in each column of the grid, and by what. */
  private readonly taken = new Map<string, { from: number; to: number; piece: Placed }[]>();

  /** The places a piece uses. A floor leaves room for something to stand on it. Stairs cover two cells. */
  private static places(p: Placed): Slot[] {
    const y = heightOf(p), slot = (layer: string, x: number, z: number, from = 0, to = LEVEL_HEIGHT): Slot => ({ column: column(layer, x, z), from: y + from, to: y + to });
    if (p.kind === 'ladder') return [slot(`ladder${p.turn}`, p.x, p.z)];
    if (PIECES[p.kind].fits === 'edge') return [slot('edge', p.x, p.z)];
    // Walking surfaces need two metres of headroom.
    if (p.kind === 'floor' || p.kind === 'bridge') return [slot('floor', p.x, p.z, 0, 2)];
    if (p.kind === 'ramp') return [slot('floor', p.x, p.z, 0, RAMP_RISE + 2), slot('body', p.x, p.z, 0, RAMP_RISE)];
    if (p.kind !== 'stairs') return [slot('body', p.x, p.z)];
    const [dx, dz] = forwards(p.turn), x = p.x + dx * CELL, z = p.z + dz * CELL;
    // Both cells, the edge between them, and no floor above, or there would be no way through.
    return [slot('body', p.x, p.z), slot('body', x, z), slot('edge', p.x + dx, p.z + dz), slot('floor', p.x, p.z, 2, LEVEL_HEIGHT + 0.25), slot('floor', x, z, 2, LEVEL_HEIGHT + 0.25)];
  }
  private free(p: Placed): boolean { return BuildPlan.places(p).every((s) => !this.taken.get(s.column)?.some((t) => s.from < t.to - 0.01 && s.to > t.from + 0.01)); }
  /** What starts at this height in this column, if anything. */
  private at(layer: Layer, x: number, z: number, y: number): Placed | undefined { return this.taken.get(column(layer, x, z))?.find((t) => Math.abs(t.from - y) < 0.01)?.piece; }

  add(p: Placed): void { this.pieces.push(p); for (const s of BuildPlan.places(p)) { const list = this.taken.get(s.column), t = { from: s.from, to: s.to, piece: p }; if (list) list.push(t); else this.taken.set(s.column, [t]); } }
  remove(p: Placed): void {
    const i = this.pieces.indexOf(p); if (i < 0) return; this.pieces.splice(i, 1);
    for (const s of BuildPlan.places(p)) { const left = this.taken.get(s.column)!.filter((t) => t.piece !== p); if (left.length) this.taken.set(s.column, left); else this.taken.delete(s.column); }
  }
  clear(): void { this.pieces.length = 0; this.taken.clear(); }

  /** A roof of the same slope in this cell, so that the end of the roof can be left open where it continues. */
  sameRoof(x: number, z: number, y: number, turn: number): boolean { const r = this.at('body', x, z, y); return r?.kind === 'roof' && r.turn === turn; }

  // --- What holds it up ------------------------------------------------------

  /** Does the ground hold up the lowest storey here? It may slope a little, and a footing fills the gap. */
  private stands(p: Placed, site: Site): boolean {
    if (p.level !== 0) return false;
    const { low } = groundUnder(p, site, p.base + GROUND_ABOVE); return low >= p.base - GROUND_BELOW;
  }
  /** Held by something directly underneath, rather than by a neighbour. */
  private carried(p: Placed, site: Site): boolean {
    if (this.stands(p, site)) return true;
    const { x, z } = p, y = heightOf(p), below = y - LEVEL_HEIGHT;
    const wallAt = (ex: number, ez: number) => { const w = this.at('edge', ex, ez, below); return !!w && !!PIECES[w.kind].holds; };
    if (p.kind === 'ladder') { // On the ladder below, or on a floor at its foot.
      const [dx, dz] = forwards(p.turn), foot = this.at('floor', x - dx, z - dz, y);
      return !!this.taken.get(column(`ladder${p.turn}`, x, z))?.some((t) => Math.abs(t.from - below) < 0.01) || foot?.kind === 'floor' || foot?.kind === 'bridge';
    }
    if (PIECES[p.kind].fits === 'edge') return (!!PIECES[p.kind].holds && wallAt(x, z)) || cellsBeside(x, z).some(([cx, cz]) => { const f = this.at('floor', cx, cz, y); return f?.kind === 'floor' || f?.kind === 'bridge'; });
    if (p.kind === 'floor' || p.kind === 'roof') {
      if (edgesOf(x, z).some(([ex, ez]) => wallAt(ex, ez))) return true;
      if (p.kind === 'roof') { const [dx, dz] = forwards(p.turn); return this.sameRoof(x - dx * CELL, z - dz * CELL, below, p.turn); }
      return DIR.some(([dx, dz], turn) => { const s = this.at('body', x - dx * CELL, z - dz * CELL, below); return s?.kind === 'stairs' && s.turn === turn && s.x === x - dx * CELL * 2 && s.z === z - dz * CELL * 2; });
    }
    return this.at('floor', x, z, y)?.kind === 'floor'; // Stairs and fires stand on a floor.
  }

  /**
   * Bridges and ramps are held by their ends. An end is held by a bank, by a floor or by the top of a staircase. From there the
   * strength passes along from piece to piece, up to MAX_SPAN of them. This follows the joined pieces outwards until it
   * finds something firm, so a bridge may start from either side and does not need to be finished to stand.
   */
  private spanHeld(p: Placed, site: Site): boolean {
    const seen = new Set<Placed>([p]); let now = [p];
    for (let n = 1; n <= MAX_SPAN && now.length; n++) {
      if (now.some((q) => this.firm(q, site))) return true;
      now = now.flatMap((q) => ends(q).flatMap((e) => {
        const cx = e.x + e.dx, cz = e.z + e.dz, near = [e.y, e.y - RAMP_RISE].map((y) => this.at('floor', cx, cz, y));
        return near.filter((s): s is Placed => !!s && !seen.has(s) && !!PIECES[s.kind].spans && ends(s).some((f) => f.x === e.x && f.z === e.z && Math.abs(f.y - e.y) < 0.01)).map((s) => { seen.add(s); return s; });
      }));
    }
    return false;
  }
  private firm(p: Placed, site: Site): boolean {
    return ends(p).some((e) => {
      const cx = e.x + e.dx, cz = e.z + e.dz, side = [-0.6, 0.6].map((a) => [e.x + e.dx * 0.4 + a * e.dz, e.z + e.dz * 0.4 + a * e.dx]);
      if (side.every(([x, z]) => site.ground(x, z, e.y + LEVEL_WITH) >= e.y - LEVEL_WITH)) return true;
      if (this.at('floor', cx, cz, e.y)?.kind === 'floor') return true;
      const s = this.at('body', cx, cz, e.y - LEVEL_HEIGHT); // Stairs whose top step meets this end.
      return s?.kind === 'stairs' && forwards(s.turn)[0] === -e.dx && forwards(s.turn)[1] === -e.dz && s.x === cx + e.dx * CELL && s.z === cz + e.dz * CELL;
    });
  }

  /** Floors and roofs may also reach one cell out from a neighbour that is itself carried. */
  supported(p: Placed, site: Site): boolean {
    if (PIECES[p.kind].spans) return this.spanHeld(p, site);
    if (this.carried(p, site)) return true;
    if (p.kind !== 'floor' && p.kind !== 'roof') return false;
    return DIR.some(([dx, dz]) => (['floor', 'body'] as const).some((layer) => { const n = this.at(layer, p.x + dx * CELL, p.z + dz * CELL, heightOf(p)); return !!n && (n.kind === 'floor' || n.kind === 'roof') && this.carried(n, site); }));
  }

  // --- Questions ---------------------------------------------------------------

  /** Why this piece cannot go here, in words for the player, or null if it can. */
  refusal(p: Placed, site: Site): string | null {
    const def = PIECES[p.kind], y = heightOf(p);
    if (!onGrid(p)) return 'That does not fit here';
    if (this.pieces.length >= MAX_PIECES) return `You have built ${MAX_PIECES} pieces, which is the limit`;
    if (!this.free(p)) return 'Something you built is already there';
    if (p.kind === 'roof' && p.level === 0) return 'A roof needs a wall to rest on';
    const parts = areas(p);
    if (!parts.every((a) => [[a.minX, a.minZ], [a.maxX, a.minZ], [a.minX, a.maxZ], [a.maxX, a.maxZ]].every(([x, z]) => site.buildable(x, z, y)))) return 'You cannot build here';
    if (!this.supported(p, site)) return def.spans ? `It must start from solid ground, or from another piece no more than ${MAX_SPAN - 1} from the bank` : p.level === 0 ? 'The ground is too uneven here'
      : p.kind === 'floor' || p.kind === 'roof' ? 'It needs a wall beneath it' : p.kind === 'ladder' ? 'It needs the ground, a floor or a ladder beneath it' : 'It needs a floor beneath it';
    for (const a of parts) {
      if (site.blocked(a)) return 'Something is in the way';
      // A floor on the ground is thin enough to walk over, so it never closes a path. Nor does a bridge.
      if (p.level === 0 && p.kind !== 'floor' && p.kind !== 'bridge' && site.reserved(a)) return 'This spot must stay clear';
      if (!a.cameraOnly && site.occupied(a)) return 'Somebody is standing there';
    }
    return null;
  }

  /** Would anything fall if this were taken down? */
  holdsSomething(p: Placed, site: Site): boolean {
    const reach = (MAX_SPAN + 1) * CELL, near = this.pieces.filter((q) => q !== p && Math.abs(q.x - p.x) <= reach && Math.abs(q.z - p.z) <= reach && this.supported(q, site));
    const i = this.pieces.indexOf(p); this.remove(p); const falls = near.some((q) => !this.supported(q, site));
    this.add(p); this.pieces.splice(i, 0, this.pieces.pop()!); return falls;
  }

  /**
   * Heights where a bridge or ramp could join on: beside floors, at the ends of other bridges and ramps, and at the top of
   * stairs. A ramp can also arrive at a height from below, so each is offered twice for ramps.
   */
  joins(def: PieceDef, x: number, z: number, reach: number): number[] {
    const list = new Set<number>();
    for (const p of this.pieces) {
      if (Math.hypot(p.x - x, p.z - z) > reach + CELL * 2) continue;
      if (p.kind === 'floor') list.add(heightOf(p)); else if (p.kind === 'stairs') list.add(heightOf(p) + LEVEL_HEIGHT); else if (PIECES[p.kind].spans) for (const e of ends(p)) list.add(e.y);
    }
    return def.walk === 'slope' ? [...new Set([...list].flatMap((y) => [y, y - RAMP_RISE]))] : [...list];
  }

  /**
   * Every grid position for this kind of piece near a point. `bases` gives the heights worth trying at a position: on level
   * ground that is one, and on a hillside it depends on the spot.
   */
  static positions(def: PieceDef, turn: number, x: number, z: number, reach: number, bases: (p: Placed) => number[] = () => [0]): Placed[] {
    const list: Placed[] = [], oddX = def.fits === 'cell' || turn % 2 === 0, oddZ = def.fits === 'cell' || turn % 2 !== 0;
    const start = (v: number, odd: boolean) => { let n = Math.ceil(v - reach); if ((mod2(n) === 1) !== odd) n++; return n; };
    for (let i = start(x, oddX); i <= x + reach; i += CELL) for (let j = start(z, oddZ); j <= z + reach; j += CELL) {
      if (Math.hypot(i - x, j - z) > reach) continue;
      for (const base of bases({ kind: def.id, x: i, z: j, level: 0, turn, base: 0 })) for (let level = 0; level <= (def.spans ? 0 : MAX_LEVEL); level++) list.push({ kind: def.id, x: i, z: j, level, turn, base });
    }
    return list;
  }

  // --- Saving --------------------------------------------------------------------

  /** A short form for the saved game. The height of the ground is left out where it is 0, as it always was in older saves. */
  store(): SavedPiece[] { return this.pieces.map((p) => (p.base ? [p.kind, p.x, p.z, p.level, p.turn, p.base] : [p.kind, p.x, p.z, p.level, p.turn])); }
  /** Rebuilds the plan, leaving out anything damaged or doubled. */
  restore(saved: SavedPiece[]): void {
    this.clear();
    for (const [kind, x, z, level, turn, base = 0] of saved) {
      const p: Placed = { kind, x, z, level, turn, base };
      if (PIECES[kind] && onGrid(p) && this.free(p)) this.add(p);
    }
  }
}
export type SavedPiece = [kind: PieceId, x: number, z: number, level: number, turn: number, base?: number];
