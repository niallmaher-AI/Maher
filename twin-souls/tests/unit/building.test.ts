import { describe, expect, it } from 'vitest';
import { areas, baseOn, BuildPlan, groundUnder, type Placed, type SavedPiece, type Site } from '../../src/building/BuildPlan';
import { BUILDABLES, PAGES, PIECES, type PieceId } from '../../src/data/buildables';
import { ITEMS } from '../../src/data/items';
import { newGame } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { CollisionWorld } from '../../src/world/CollisionWorld';

const open: Site = { ground: () => 0, buildable: () => true, blocked: () => false, reserved: () => false, occupied: () => false };
const at = (kind: PieceId, x: number, z: number, level = 0, turn = 0, base = 0): Placed => ({ kind, x, z, level, turn, base });
/** Adds pieces in order, checking that each is allowed. */
function plan(...pieces: Placed[]): BuildPlan { const b = new BuildPlan(); for (const p of pieces) { expect(b.refusal(p, open), JSON.stringify(p)).toBeNull(); b.add(p); } return b; }

describe('building', () => {
  it('accepts a two-storey house with stairs and a roof', () => {
    const b = plan(at('floor', 1, 1), at('floor', 1, 3), at('wall', 1, 0), at('wall', 1, 4), at('window', 0, 1, 0, 1), at('stone_wall', 2, 3, 0, 1), at('doorway', 0, 3, 0, 1),
      at('floor', 1, 1, 1), at('wall', 1, 0, 1), at('roof', 1, 1, 2), at('stairs', 5, 1), at('campfire', 9, 9), at('fence', 9, 6));
    expect(b.pieces).toHaveLength(13);
  });
  it('needs something to hold up floors, walls and roofs', () => {
    const b = plan(at('wall', 1, 0));
    expect(b.refusal(at('floor', 9, 9, 1), open)).toMatch(/wall/); expect(b.refusal(at('wall', 9, 8, 1), open)).toMatch(/floor/); expect(b.refusal(at('roof', 9, 9), open)).toMatch(/wall/);
    // One cell out from the wall is carried by its neighbour. Two cells out is too far.
    b.add(at('floor', 1, 1, 1)); expect(b.refusal(at('floor', 1, 3, 1), open)).toBeNull(); b.add(at('floor', 1, 3, 1)); expect(b.refusal(at('floor', 1, 5, 1), open)).toMatch(/wall/);
    expect(plan(at('fence', 1, 0)).refusal(at('floor', 1, 1, 1), open)).toMatch(/wall/);
  });
  it('will not take down what something else rests on', () => {
    const b = plan(at('wall', 1, 0), at('floor', 1, 1, 1)), [wall, floor] = b.pieces;
    expect(b.holdsSomething(wall, open)).toBe(true); expect(b.holdsSomething(floor, open)).toBe(false); expect(b.pieces).toHaveLength(2);
    b.remove(floor); expect(b.holdsSomething(wall, open)).toBe(false);
  });
  it('keeps the way up a staircase open, and lets a floor start at the top', () => {
    const b = plan(at('stairs', 1, 1));
    expect(b.refusal(at('wall', 1, 2), open)).toMatch(/already/); expect(b.refusal(at('campfire', 1, 3), open)).toMatch(/already/); expect(b.refusal(at('floor', 1, 3, 1), open)).toMatch(/already/);
    expect(b.refusal(at('floor', 1, 5, 1), open)).toBeNull();
  });
  it('refuses a taken place, uneven ground, obstacles, story places and people', () => {
    const b = plan(at('wall', 1, 0)), p = at('wall', 5, 0);
    expect(b.refusal(at('doorway', 1, 0), open)).toMatch(/already/); expect(b.refusal(at('wall', 1, 1), open)).toMatch(/fit/);
    expect(b.refusal(p, { ...open, buildable: () => false })).toMatch(/cannot build/); expect(b.refusal(p, { ...open, blocked: () => true })).toMatch(/in the way/);
    expect(b.refusal(p, { ...open, reserved: () => true })).toMatch(/clear/); expect(b.refusal(p, { ...open, occupied: () => true })).toMatch(/Somebody/);
    expect(b.refusal(at('floor', 5, 1), { ...open, reserved: () => true })).toBeNull();
  });
  it('offers only positions that are on the grid', () => {
    for (const d of BUILDABLES) for (let turn = 0; turn < 4; turn++) { const list = BuildPlan.positions(d, turn, -3.3, 7.8, 5); expect(list.length).toBeGreaterThan(d.spans ? 10 : 20); for (const p of list) expect(new BuildPlan().refusal(p, open) ?? '').not.toMatch(/fit/); }
  });
  it('turns stairs so that they rise away from the player', () => {
    for (const [turn, x, z] of [[0, 1, 3.75], [1, 3.75, 1], [2, 1, -1.75], [3, -1.75, 1]]) { const top = areas(at('stairs', 1, 1, 0, turn)).at(-1)!; expect(Math.hypot((top.minX + top.maxX) / 2 - x, (top.minZ + top.maxZ) / 2 - z)).toBeLessThan(0.01); }
  });
  it('is the same after saving and loading, and drops damaged entries', () => {
    const b = plan(at('wall', 1, 0), at('floor', 1, 1, 1)), data = newGame(); data.built = b.store(); data.gathered = ['stone:barn'];
    const loaded = parseSave(JSON.stringify(data))!, c = new BuildPlan(); c.restore(loaded.built); expect(c.store()).toEqual(b.store()); expect(loaded.gathered).toEqual(['stone:barn']);
    c.restore([['wall', 1, 0, 0, 0], ['wall', 1, 0, 0, 0], ['castle', 1, 1, 0, 0], ['floor', 0.5, 1, 0, 0], ['floor', 1, 1, 0]] as unknown as SavedPiece[]); expect(c.pieces).toHaveLength(1);
  });
  it('loads a save made before building existed', () => {
    const { built: _b, gathered: _g, ...old } = newGame(); const loaded = parseSave(JSON.stringify(old))!; expect(loaded.built).toEqual([]); expect(loaded.gathered).toEqual([]);
  });
  it('charges only materials that exist', () => { for (const d of BUILDABLES) { expect(Object.keys(d.cost).length).toBeGreaterThan(0); for (const id of Object.keys(d.cost)) expect(ITEMS[id]?.kind).toBe('material'); expect(PIECES[d.id]).toBe(d); } });
});

/** The ravine of Chapter Two: flat banks at 50, a gap from z = 2 to z = 10 with its bed at 36, and a ledge at 55 from x = 20. */
const pass: Site = { ...open, ground: (x, z, y) => { const h = x > 20 ? 55 : z > 2 && z < 10 ? 36 : 50; return h <= y + 0.001 ? h : -Infinity; } };
const try_ = (b: BuildPlan, site: Site, ...pieces: Placed[]) => pieces.map((p) => { const no = b.refusal(p, site); if (!no) b.add(p); return no; });

describe('building across and up', () => {
  it('bridges a ravine from one bank, and not from the middle', () => {
    const b = new BuildPlan(); expect(b.refusal(at('bridge', 1, 5, 0, 0, 50), pass)).toMatch(/solid ground/); expect(b.refusal(at('floor', 1, 5, 0, 0, 50), pass)).toMatch(/uneven/);
    expect(try_(b, pass, ...[3, 5, 7, 9].map((z) => at('bridge', 1, z, 0, 0, 50)))).toEqual([null, null, null, null]);
    expect(b.refusal(at('bridge', 3, 5, 0, 1, 50), pass)).toMatch(/solid ground/); // It joins only at the ends.
  });
  it('holds five cells from a bank and no more, whichever bank comes first', () => {
    const wide: Site = { ...open, ground: (_x, z, y) => (z > 2 && z < 40 ? 0 : 50) <= y ? (z > 2 && z < 40 ? 0 : 50) : -Infinity }, b = new BuildPlan();
    expect(try_(b, wide, ...[3, 5, 7, 9, 11, 13].map((z) => at('bridge', 1, z, 0, 0, 50))).map((r) => !r)).toEqual([true, true, true, true, true, false]);
    const c = new BuildPlan(); expect(try_(c, wide, ...[39, 37, 35, 33, 31, 29].map((z) => at('bridge', 1, z, 0, 2, 50))).map((r) => !r)).toEqual([true, true, true, true, true, false]);
  });
  it('will not take down a piece that others hang from, unless both banks hold them', () => {
    const b = new BuildPlan(); try_(b, pass, ...[3, 5, 7].map((z) => at('bridge', 1, z, 0, 0, 50)));
    expect(b.holdsSomething(b.pieces[0], pass)).toBe(true); expect(b.holdsSomething(b.pieces[2], pass)).toBe(false);
    try_(b, pass, at('bridge', 1, 9, 0, 0, 50)); expect(b.holdsSomething(b.pieces[0], pass)).toBe(false);
  });
  it('joins ramps to bridges only where their ends meet', () => {
    const b = new BuildPlan(); expect(try_(b, pass, at('bridge', 1, 3, 0, 0, 50), at('ramp', 1, 5, 0, 0, 50), at('bridge', 1, 7, 0, 0, 51))).toEqual([null, null, null]);
    expect(b.refusal(at('bridge', 1, 9, 0, 0, 50), pass)).toBeNull(); // From the far bank.
    expect(b.refusal(at('ramp', 1, 9, 0, 2, 50), pass)).toBeNull(); expect(b.joins(PIECES.bridge, 1, 5, 6)).toEqual(expect.arrayContaining([50, 51])); expect(b.joins(PIECES.ramp, 1, 5, 6)).toContain(49);
  });
  it('lets a railing stand on a bridge', () => { const b = new BuildPlan(); try_(b, pass, at('bridge', 1, 3, 0, 0, 50)); expect(b.refusal(at('fence', 2, 3, 0, 1, 50), pass)).toBeNull(); expect(b.refusal(at('fence', 4, 3, 0, 1, 50), pass)).toMatch(/uneven/); });
  it('stacks ladders up a rock face', () => {
    const b = new BuildPlan(); expect(b.refusal(at('ladder', 20, 1, 1, 1, 50), pass)).toMatch(/ladder beneath/);
    expect(try_(b, pass, at('ladder', 20, 1, 0, 1, 50), at('ladder', 20, 1, 1, 1, 50))).toEqual([null, null]); expect(b.holdsSomething(b.pieces[0], pass)).toBe(true);
    expect(b.refusal(at('wall', 20, 1, 0, 1, 50), { ...pass, ground: () => 50 })).toBeNull(); // It may lean on a wall.
  });
  it('stands on a gentle slope, and not on a steep one', () => {
    const slope = (k: number): Site => ({ ...open, ground: (x, _z, y) => (x * k <= y + 0.001 ? x * k : -Infinity) }), p = at('floor', 5, 1);
    const g = slope(0.25), { high, low } = groundUnder(p, g, 99); expect([low, high]).toEqual([4.05 * 0.25, 5.95 * 0.25]); expect(baseOn(high)).toBe(1.5);
    expect(new BuildPlan().refusal({ ...p, base: 1.5 }, g)).toBeNull(); expect(new BuildPlan().refusal({ ...p, base: 1 }, g)).toMatch(/uneven/);
    const s = slope(0.9); expect(new BuildPlan().refusal({ ...p, base: baseOn(groundUnder(p, s, 99).high) }, s)).toMatch(/uneven/); expect(baseOn(0)).toBe(0);
  });
  it('treats equal heights as neighbours, whatever ground each building started from', () => {
    const b = plan(at('wall', 1, 0)); expect(b.refusal(at('floor', 1, 1, 0, 0, 2.5), open)).toBeNull(); expect(b.refusal(at('wall', 1, 0, 0, 0, 1), open)).toMatch(/already/);
  });
  it('keeps the height of the ground in the saved game, and reads older saves', () => {
    const b = new BuildPlan(); try_(b, pass, at('bridge', 1, 3, 0, 0, 50)); expect(b.store()).toEqual([['bridge', 1, 3, 0, 0, 50]]); const c = new BuildPlan(); c.restore(b.store()); expect(c.pieces).toEqual(b.pieces);
    c.restore([['wall', 1, 0, 1, 0]]); expect(c.pieces[0].base).toBe(0); c.restore([['wall', 1, 0, 0, 0, 0.3], ['bridge', 1, 1, 1, 0]]); expect(c.pieces).toHaveLength(0);
  });
  it('shows every piece on some page, with a number key for each', () => { for (const d of BUILDABLES) expect(PAGES.some((p) => p.pieces.includes(d.id))).toBe(true); for (const p of PAGES) expect(p.pieces.length).toBeLessThanOrEqual(9); });
});

describe('collision for building', () => {
  it('finds a ladder only from its climbing side', () => {
    const w = new CollisionWorld(), l = w.addLadder({ x: 1, z: 2, dx: 0, dz: 1, bottom: 0, top: 2.5 });
    expect(w.ladderAt(1, 1.4, 0)).toBe(l); expect(w.ladderAt(1, 2.4, 0)).toBeNull(); expect(w.ladderAt(1.8, 1.4, 0)).toBeNull(); expect(w.ladderAt(1, 1.4, 2.6)).toBeNull(); w.remove([l]); expect(w.ladderAt(1, 1.4, 0)).toBeNull();
  });
  it('takes boxes away again', () => {
    const w = new CollisionWorld(), b = w.addBox(0, 0, 4, 0.4, 0, 0, 3); expect(w.push(0, 0.1, 0, 0.35).hit).toBe(true);
    w.remove([b]); expect(w.push(0, 0.1, 0, 0.35).hit).toBe(false); expect(w.boxes).toHaveLength(0);
  });
  it('knows whether an area is free, even beside a turned wall', () => {
    const w = new CollisionWorld(); w.addBox(0, 0, 6, 0.3, Math.PI / 4, 0, 3);
    const area = (x: number, z: number) => ({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5, bottom: 0, top: 1 }), any = () => true;
    expect(w.overlaps(area(0, 0), any)).toBe(true); expect(w.overlaps(area(1.6, 1.6), any)).toBe(false); expect(w.overlaps(area(1.6, -1.6), any)).toBe(true); expect(w.overlaps({ ...area(0, 0), bottom: 4, top: 5 }, any)).toBe(false);
  });
});
