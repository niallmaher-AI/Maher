import { describe, expect, it } from 'vitest';
import { areas, BuildPlan, type Placed, type SavedPiece, type Site } from '../../src/building/BuildPlan';
import { BUILDABLES, PIECES, type PieceId } from '../../src/data/buildables';
import { ITEMS } from '../../src/data/items';
import { newGame } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { CollisionWorld } from '../../src/world/CollisionWorld';

const open: Site = { buildable: () => true, blocked: () => false, reserved: () => false, occupied: () => false };
const at = (kind: PieceId, x: number, z: number, level = 0, turn = 0): Placed => ({ kind, x, z, level, turn });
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
    expect(b.holdsSomething(wall)).toBe(true); expect(b.holdsSomething(floor)).toBe(false); expect(b.pieces).toHaveLength(2);
    b.remove(floor); expect(b.holdsSomething(wall)).toBe(false);
  });
  it('keeps the way up a staircase open, and lets a floor start at the top', () => {
    const b = plan(at('stairs', 1, 1));
    expect(b.refusal(at('wall', 1, 2), open)).toMatch(/already/); expect(b.refusal(at('campfire', 1, 3), open)).toMatch(/already/); expect(b.refusal(at('floor', 1, 3, 1), open)).toMatch(/already/);
    expect(b.refusal(at('floor', 1, 5, 1), open)).toBeNull();
  });
  it('refuses a taken place, uneven ground, obstacles, story places and people', () => {
    const b = plan(at('wall', 1, 0)), p = at('wall', 5, 0);
    expect(b.refusal(at('doorway', 1, 0), open)).toMatch(/already/); expect(b.refusal(at('wall', 1, 1), open)).toMatch(/fit/);
    expect(b.refusal(p, { ...open, buildable: () => false })).toMatch(/uneven/); expect(b.refusal(p, { ...open, blocked: () => true })).toMatch(/in the way/);
    expect(b.refusal(p, { ...open, reserved: () => true })).toMatch(/clear/); expect(b.refusal(p, { ...open, occupied: () => true })).toMatch(/Somebody/);
    expect(b.refusal(at('floor', 5, 1), { ...open, reserved: () => true })).toBeNull();
  });
  it('offers only positions that are on the grid', () => {
    for (const d of BUILDABLES) for (let turn = 0; turn < 4; turn++) { const list = BuildPlan.positions(d, turn, -3.3, 7.8, 5); expect(list.length).toBeGreaterThan(20); for (const p of list) expect(new BuildPlan().refusal(p, open) ?? '').not.toMatch(/fit/); }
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

describe('collision for building', () => {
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
