/**
 * The rules of building, with no 3D in them: what stands where, what holds it up, and whether something new would fit.
 * BuildManager.ts shows the result. Keeping the two apart means the rules can be tested in a moment, without a picture.
 */
import { CELL, LEVEL_HEIGHT, MAX_LEVEL, MAX_PIECES, PIECES, type PieceDef, type PieceId } from '../data/buildables';

/**
 * One placed piece. x and z are whole metres. A cell's middle has two odd numbers. An edge has one odd and one even.
 * `turn` counts quarter turns clockwise from north, so `forwards` is north, east, south or west.
 */
export interface Placed { kind: PieceId; x: number; z: number; level: number; turn: number }
/** An upright box in the world, for asking whether a place is free. */
export interface Area { minX: number; maxX: number; minZ: number; maxZ: number; bottom: number; top: number }

/** What the plan needs to know about the world around it. */
export interface Site {
  /** Is this ground level and inside the village? */
  buildable(x: number, z: number): boolean;
  /** Is there a wall, tree or other object here that Kael did not build? */
  blocked(area: Area): boolean;
  /** Must this place stay open for the story? */
  reserved(area: Area): boolean;
  /** Is somebody standing here? */
  occupied(area: Area): boolean;
}

const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
export const forwards = (turn: number): readonly [number, number] => DIR[((turn % 4) + 4) % 4];
const mod2 = (n: number) => ((n % 2) + 2) % 2;
const edgesOf = (x: number, z: number): [number, number][] => DIR.map(([dx, dz]) => [x + dx, z + dz]);
/** The two cells on either side of an edge. */
const cellsBeside = (x: number, z: number): [number, number][] => (mod2(z) === 0 ? [[x, z - 1], [x, z + 1]] : [[x - 1, z], [x + 1, z]]);

/** Turns a point given as "across, forwards" into world metres. */
export function toWorld(p: Placed, across: number, ahead: number): [number, number] {
  const [dx, dz] = forwards(p.turn); return [p.x + across * dz + ahead * dx, p.z - across * dx + ahead * dz];
}
/** The space taken by each solid part of a piece. */
export function areas(p: Placed): (Area & { cameraOnly: boolean })[] {
  const sideways = p.turn % 2 !== 0, base = p.level * LEVEL_HEIGHT;
  return PIECES[p.kind].solids.map((s) => {
    const [x, z] = toWorld(p, s.x, s.z), hx = (sideways ? s.sz : s.sx) / 2, hz = (sideways ? s.sx : s.sz) / 2;
    return { minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, bottom: base + s.y, top: base + s.y + s.sy, cameraOnly: !!s.cameraOnly };
  });
}

/** Is this position on the right part of the grid for this kind of piece? */
export function onGrid(p: Placed): boolean {
  if (![p.x, p.z, p.level, p.turn].every(Number.isInteger) || p.level < 0 || p.level > MAX_LEVEL || p.turn < 0 || p.turn > 3) return false;
  if (PIECES[p.kind].fits === 'cell') return mod2(p.x) === 1 && mod2(p.z) === 1;
  return p.turn % 2 === 0 ? mod2(p.x) === 1 && mod2(p.z) === 0 : mod2(p.x) === 0 && mod2(p.z) === 1;
}

export class BuildPlan {
  readonly pieces: Placed[] = [];
  /** Each place on the grid that is taken, and by what. */
  private readonly taken = new Map<string, Placed>();

  private static key(layer: string, x: number, z: number, level: number): string { return `${layer}:${x}:${z}:${level}`; }
  /** The places a piece uses. A floor leaves room for something to stand on it. Stairs cover two cells. */
  private static places(p: Placed): string[] {
    const { key } = BuildPlan;
    if (PIECES[p.kind].fits === 'edge') return [key('edge', p.x, p.z, p.level)];
    if (p.kind === 'floor') return [key('floor', p.x, p.z, p.level)];
    if (p.kind !== 'stairs') return [key('body', p.x, p.z, p.level)];
    const [dx, dz] = forwards(p.turn), x = p.x + dx * CELL, z = p.z + dz * CELL;
    // Both cells, the edge between them, and no floor above, or there would be no way through.
    return [key('body', p.x, p.z, p.level), key('body', x, z, p.level), key('edge', p.x + dx, p.z + dz, p.level), key('floor', p.x, p.z, p.level + 1), key('floor', x, z, p.level + 1)];
  }
  private at(layer: 'edge' | 'floor' | 'body', x: number, z: number, level: number): Placed | undefined { return this.taken.get(BuildPlan.key(layer, x, z, level)); }

  add(p: Placed): void { this.pieces.push(p); for (const k of BuildPlan.places(p)) this.taken.set(k, p); }
  remove(p: Placed): void { const i = this.pieces.indexOf(p); if (i < 0) return; this.pieces.splice(i, 1); for (const k of BuildPlan.places(p)) this.taken.delete(k); }
  clear(): void { this.pieces.length = 0; this.taken.clear(); }

  /** A roof of the same slope in this cell, so that the end of the roof can be left open where it continues. */
  sameRoof(x: number, z: number, level: number, turn: number): boolean { const r = this.at('body', x, z, level); return r?.kind === 'roof' && r.turn === turn; }

  // --- What holds it up ------------------------------------------------------

  /** Held by something directly underneath, rather than by a neighbour. */
  private carried(p: Placed): boolean {
    const { x, z, level } = p; if (level === 0) return true;
    const wallAt = (ex: number, ez: number) => { const w = this.at('edge', ex, ez, level - 1); return !!w && !!PIECES[w.kind].holds; };
    if (PIECES[p.kind].fits === 'edge') return (!!PIECES[p.kind].holds && wallAt(x, z)) || cellsBeside(x, z).some(([cx, cz]) => this.at('floor', cx, cz, level)?.kind === 'floor');
    if (p.kind === 'floor' || p.kind === 'roof') {
      if (edgesOf(x, z).some(([ex, ez]) => wallAt(ex, ez))) return true;
      if (p.kind === 'roof') { const [dx, dz] = forwards(p.turn); return this.sameRoof(x - dx * CELL, z - dz * CELL, level - 1, p.turn); }
      return DIR.some(([dx, dz], turn) => { const s = this.at('body', x - dx * CELL, z - dz * CELL, level - 1); return s?.kind === 'stairs' && s.turn === turn && s.x === x - dx * CELL * 2 && s.z === z - dz * CELL * 2; });
    }
    return this.at('floor', x, z, level)?.kind === 'floor'; // Stairs and fires stand on a floor.
  }
  /** Floors and roofs may also reach one cell out from a neighbour that is itself carried. */
  supported(p: Placed): boolean {
    if (this.carried(p)) return true;
    if (p.kind !== 'floor' && p.kind !== 'roof') return false;
    return DIR.some(([dx, dz]) => (['floor', 'body'] as const).some((layer) => { const n = this.at(layer, p.x + dx * CELL, p.z + dz * CELL, p.level); return !!n && (n.kind === 'floor' || n.kind === 'roof') && this.carried(n); }));
  }

  // --- Questions ---------------------------------------------------------------

  /** Why this piece cannot go here, in words for the player, or null if it can. */
  refusal(p: Placed, site: Site): string | null {
    if (!onGrid(p)) return 'That does not fit here';
    if (this.pieces.length >= MAX_PIECES) return `You have built ${MAX_PIECES} pieces, which is the limit`;
    for (const k of BuildPlan.places(p)) if (this.taken.has(k)) return 'Something you built is already there';
    if (p.kind === 'roof' && p.level === 0) return 'A roof needs a wall to rest on';
    if (!this.supported(p)) return p.kind === 'floor' || p.kind === 'roof' ? 'It needs a wall beneath it' : 'It needs a floor beneath it';
    const parts = areas(p);
    for (const a of parts) {
      if (![[a.minX, a.minZ], [a.maxX, a.minZ], [a.minX, a.maxZ], [a.maxX, a.maxZ]].every(([x, z]) => site.buildable(x, z))) return 'The ground is too uneven here';
      if (site.blocked(a)) return 'Something is in the way';
      // A floor on the ground is thin enough to walk over, so it never closes a path.
      if (p.level === 0 && p.kind !== 'floor' && site.reserved(a)) return 'This spot must stay clear';
      if (!a.cameraOnly && site.occupied(a)) return 'Somebody is standing there';
    }
    return null;
  }

  /** Would anything fall if this were taken down? */
  holdsSomething(p: Placed): boolean {
    this.remove(p);
    const falls = this.pieces.some((q) => Math.abs(q.x - p.x) <= 6 && Math.abs(q.z - p.z) <= 6 && !this.supported(q));
    this.add(p); return falls;
  }

  /** Every grid position for this kind of piece near a point. */
  static positions(def: PieceDef, turn: number, x: number, z: number, reach: number): Placed[] {
    const list: Placed[] = [], oddX = def.fits === 'cell' || turn % 2 === 0, oddZ = def.fits === 'cell' || turn % 2 !== 0;
    const start = (v: number, odd: boolean) => { let n = Math.ceil(v - reach); if ((mod2(n) === 1) !== odd) n++; return n; };
    for (let i = start(x, oddX); i <= x + reach; i += CELL) for (let j = start(z, oddZ); j <= z + reach; j += CELL) {
      if (Math.hypot(i - x, j - z) > reach) continue;
      for (let level = 0; level <= MAX_LEVEL; level++) list.push({ kind: def.id, x: i, z: j, level, turn });
    }
    return list;
  }

  // --- Saving --------------------------------------------------------------------

  /** A short form for the saved game. */
  store(): SavedPiece[] { return this.pieces.map((p) => [p.kind, p.x, p.z, p.level, p.turn]); }
  /** Rebuilds the plan, leaving out anything damaged or doubled. */
  restore(saved: SavedPiece[]): void {
    this.clear();
    for (const [kind, x, z, level, turn] of saved) {
      const p: Placed = { kind, x, z, level, turn };
      if (PIECES[kind] && onGrid(p) && !BuildPlan.places(p).some((k) => this.taken.has(k))) this.add(p);
    }
  }
}
export type SavedPiece = [kind: PieceId, x: number, z: number, level: number, turn: number];
