import { describe, expect, it } from 'vitest';
import { CAMP_CLEAR, CAMP_INTERACTIONS, CAMP_PATROLS, CAMP_PILES, CAMPERS, FOLK } from '../../src/data/camp';
import { ARCHIVE_INTERACTIONS, ARCHIVE_PATROLS, HESPER_AT, IDLE_ALLY, KEEPER_AT, PELL_AT, PELL_IN } from '../../src/data/archive';
import { GRAN_AT, HESPER_ON_MOOR, MOOR_INTERACTIONS, MOOR_PATROLS, SMITH_AFTER, SMITH_AT } from '../../src/data/moor';
import { DRESSING } from '../../src/data/dressing';
import { along } from '../../src/data/buildAreas';
import { THINGS, type Placed } from '../../src/world/Things';
import { CAMP, GAPS, KX, PITCHES } from '../../src/world/CampShape';
import { ISLAND, onArchiveFloor, AX, RED_FLOOR } from '../../src/world/ArchiveShape';
import { BALANCE, MOOR, MOSS, MX, QUARRY, RING, trailX, WEIGHT_SPOTS } from '../../src/world/MoorShape';

type Spot = readonly [x: number, z: number, room: number, what: string];
const person = (p: readonly number[], what: string): Spot => [p[0], p[2], 0.6, what];
const routes = (list: typeof CAMP_PATROLS): Spot[] => list.flatMap((p) => along([...p.route, p.route[0]], 0.7).map(([x, z, r]): Spot => [x, z, r, p.id]));
const uses = (list: typeof CAMP_INTERACTIONS): Spot[] => list.filter((i) => !i.id.includes('_look_')).map((i) => [i.at[0], i.at[2], 0.7, i.id]);
const line = (x1: number, z1: number, x2: number, z2: number, r: number, what: string): Spot[] => along([[x1, z1], [x2, z2]], r).map(([x, z, w]): Spot => [x, z, w, what]);

const CLEAR: Record<keyof typeof DRESSING, Spot[]> = {
  camp: [...uses(CAMP_INTERACTIONS), ...routes(CAMP_PATROLS), ...CAMPERS.map((c) => person(c.at, c.id)), ...FOLK.map((f): Spot => [f[1], f[2], 0.4, f[0]]), ...CAMP_CLEAR.filter(([x, z]) => !CAMP_INTERACTIONS.some((i) => i.id.includes('_look_') && i.at[0] === x && i.at[2] === z)).map(([x, z, r], i): Spot => [x, z, r - 0.3, `clear ${i}`]), ...CAMP_PILES.map((p): Spot => [p.x, p.z, 0.8, p.id]), ...PITCHES.map((p): Spot => [p.x, p.z, 1.7, 'pitch']),
    ...line(KX, -44, KX, 62, 2.6, 'the road'), ...GAPS.flatMap((g) => line(g.x, -38, g.x, -4, 3, `through ${g.id}`)), ...GAPS.flatMap((g) => line(g.x, -5, KX, 9, 1, `back from ${g.id}`))],
  island: [...uses(ARCHIVE_INTERACTIONS.filter((i) => i.at[1] > -5)), ...routes(ARCHIVE_PATROLS.filter((p) => p.y > -5)), ...[HESPER_AT, PELL_AT, IDLE_ALLY.idony, IDLE_ALLY.corin].map((p, i) => person(p, `person ${i}`)), ...line(AX, -31, AX, 31, 2.2, 'the way'), ...line(AX - 15, 11, AX + 15, 11, 1.2, 'the cross way')],
  archive: [...uses(ARCHIVE_INTERACTIONS.filter((i) => i.at[1] < -5)), ...routes(ARCHIVE_PATROLS.filter((p) => p.y < -5)), person(KEEPER_AT, 'keeper'), person(PELL_IN, 'pell'), ...line(AX, 101, AX, 150, 1.6, 'the aisle'), ...line(AX - 40, 127, AX + 40, 127, 0.8, 'the way across'), ...line(AX - 30, 144, AX + 28, 144, 0.7, 'the way to the copyists'), [RED_FLOOR.x, RED_FLOOR.z, 9, 'the red floor']],
  moor: [...uses(MOOR_INTERACTIONS), ...routes(MOOR_PATROLS), ...[GRAN_AT, HESPER_ON_MOOR, SMITH_AT, SMITH_AFTER].map((p, i) => person(p, `person ${i}`)), ...line(MX, -51, MX, 98, 2.4, 'the road'), [BALANCE.x, BALANCE.z, 3.4, 'the balance'], ...WEIGHT_SPOTS.map((w): Spot => [w.x, w.z, 1, 'a weight']), [RING.x, RING.z, 7, 'the ring'],
    ...([-1, 1] as const).flatMap((s) => Array.from({ length: 178 }, (_, i): Spot => [trailX(s, -46 + i * 0.5), -46 + i * 0.5, 0.5, 'the trail']))],
};
const gap = (t: Placed, s: Spot) => Math.hypot(t.x - s[0], t.z - s[1]) - s[2] - THINGS[t.kind].solid;

describe('the small things in Chapters Five to Seven', () => {
  for (const place of Object.keys(DRESSING) as (keyof typeof DRESSING)[]) {
    it(`${place}: nothing solid is in the way of a person, a path or a puzzle`, () => { const bad: string[] = []; for (const t of DRESSING[place]) for (const s of CLEAR[place]) if (THINGS[t.kind].solid || s[3] === 'the trail') if (gap(t, s) < 0) { bad.push(`${t.kind} at ${t.x}, ${t.z}: ${s[3]} (${gap(t, s).toFixed(1)})`); break; } expect(bad).toEqual([]); });
    it(`${place}: two solid things never stand in the same place`, () => { const solid = DRESSING[place].filter((t) => THINGS[t.kind].solid), bad: string[] = []; solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.z - b.z) < (THINGS[a.kind].solid + THINGS[b.kind].solid) * 0.7) bad.push(`${a.kind} and ${b.kind} at ${a.x}, ${a.z}`); })); expect(bad).toEqual([]); });
  }
  it('each has something to look at, which gives nothing, asks for nothing, and never competes with the story', () => {
    for (const [list, id] of [[CAMP_INTERACTIONS, 'c_look_'], [ARCHIVE_INTERACTIONS, 'gw_look_'], [MOOR_INTERACTIONS, 'mq_look_']] as const) {
      const looks = list.filter((i) => i.id.startsWith(id)); expect(looks.length).toBeGreaterThan(3);
      for (const l of looks) { expect(l.do ?? l.if, l.id).toBeUndefined(); expect(l.repeat && Boolean(l.thought ?? l.read), l.id).toBe(true); for (const o of list) if (o !== l) expect(Math.hypot(o.at[0] - l.at[0], o.at[2] - l.at[2]), `${l.id} and ${o.id}`).toBeGreaterThan((o.radius ?? 2) + 1); }
    }
  });
  it('they are all on ground that Kael can reach', () => {
    const within = (t: Placed, r: { minX: number; maxX: number; minZ: number; maxZ: number }) => t.x > r.minX && t.x < r.maxX && t.z > r.minZ && t.z < r.maxZ;
    expect(DRESSING.camp.filter((t) => !within(t, CAMP))).toEqual([]); expect(DRESSING.island.filter((t) => !within(t, ISLAND))).toEqual([]); expect(DRESSING.archive.filter((t) => !onArchiveFloor(t.x, t.z, 0.2))).toEqual([]);
    expect(DRESSING.moor.filter((t) => !(within(t, MOOR) || within(t, QUARRY)) || (t.z > MOSS.minZ - 1 && t.z < MOSS.maxZ + 1))).toEqual([]);
  });
});
