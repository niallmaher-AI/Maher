import { FALLEN_PATROLS } from '../../src/data/fallen';
import { QUIET_PATROLS } from '../../src/data/quiet';
import { describe, expect, it } from 'vitest';
import { UNDER_PATROLS } from '../../src/data/under';
import { LAST_PATROLS } from '../../src/data/last';
import { VISITS } from '../../src/data/visits';
import { CITY_PATROLS } from '../../src/data/city';
import { CAMP_PATROLS } from '../../src/data/camp';
import { MOOR_PATROLS } from '../../src/data/moor';
import { ARCHIVE_PATROLS } from '../../src/data/archive';
import { SNEAK } from '../../src/data/balance';
import { DIALOGUE } from '../../src/data/dialogue';
import { PATROLS } from '../../src/data/enemies';
import { MOUNTAIN_PATROLS } from '../../src/data/mountain';
import { AT_REST, PARLEY } from '../../src/data/parley';
import { DEEDS, type Manner } from '../../src/data/reputation';
import type { Condition } from '../../src/story/Script';
import { countDeeds, knownFor } from '../../src/story/Reputation';
import { notice, slip, suspect, type Sight } from '../../src/story/Watch';

const sight = (s: Partial<Sight>): Sight => ({ distance: 5, bearing: 0, facing: 0, clear: true, sneaking: true, alert: false, ...s });

describe('being noticed', () => {
  it('on foot, Kael is seen at once within nine metres, from any side, unless a wall is in the way', () => {
    expect(notice(sight({ sneaking: false, distance: 8.9, facing: Math.PI }))).toBe(Infinity);
    expect(notice(sight({ sneaking: false, distance: 9.1 }))).toBe(0); expect(notice(sight({ sneaking: false, clear: false }))).toBe(0);
  });
  it('sneaking, only guards who face him notice, and never at once unless he touches them', () => {
    expect(notice(sight({}))).toBeGreaterThan(0); expect(notice(sight({}))).toBeLessThan(Infinity);
    expect(notice(sight({ facing: Math.PI }))).toBe(0); expect(notice(sight({ distance: 1.5, facing: Math.PI }))).toBe(Infinity);
    expect(notice(sight({ distance: 2 }))).toBeGreaterThan(notice(sight({ distance: 6 })));
  });
  it('gives at least half a second to step back, and forgets', () => {
    let s = 0, t = 0; while (s < 1) { s = suspect(s, notice(sight({ distance: 1.7 })), 1 / 60); t += 1 / 60; } expect(t).toBeGreaterThan(0.5);
    for (let i = 0; i < 60 * 4; i++) s = suspect(s, 0, 1 / 60); expect(s).toBe(0);
  });
  it('once seen, hiding does not help until he is well away', () => { expect(notice(sight({ alert: true, distance: SNEAK.chase - 1, facing: Math.PI }))).toBe(Infinity); expect(notice(sight({ alert: true, distance: SNEAK.chase + 1 }))).toBe(0); });
});

describe('slipping past', () => {
  const walk = (points: [distance: number, bearing: number, sneaking: boolean][]) => { let now: ReturnType<typeof slip>['slip'] = null, past = false; for (const [d, b, s] of points) { const r = slip(now, d, b, s); now = r.slip; past ||= r.past; } return past; };
  it('counts when Kael comes out on the other side', () => expect(walk([[12, 0, true], [8, 0.2, true], [4, 1.5, true], [8, 2.8, true], [11, 3, true]])).toBe(true));
  it('does not count when he turns back, or walks round at a distance', () => { expect(walk([[12, 0, true], [8, 0, true], [5, 0.3, true], [11, 0.1, true]])).toBe(false); expect(walk([[12, 0, true], [12, 1.5, true], [12, 3, true]])).toBe(false); });
});

describe('talking to patrols', () => {
  const patrols = [...PATROLS, ...MOUNTAIN_PATROLS, ...CITY_PATROLS, ...UNDER_PATROLS, ...CAMP_PATROLS, ...ARCHIVE_PATROLS, ...MOOR_PATROLS, ...QUIET_PATROLS, ...FALLEN_PATROLS, ...LAST_PATROLS, ...Object.values(VISITS).flatMap((v) => v.patrols)], setsOf = (id: string) => Object.values(PARLEY[id].nodes).flatMap((n) => n.do ?? []).flatMap((e) => ('set' in e ? [e.set] : []));
  it('every conversation belongs to a patrol, and the tunnel ambush has none', () => {
    for (const id of Object.keys(PARLEY)) { const p = patrols.find((q) => `parley_${q.id}` === id)!; expect(p, id).toBeDefined(); expect(p.ambush).toBeUndefined(); expect(DIALOGUE[id]).toBe(PARLEY[id]); }
  });
  it('can end three ways without a fight, and always allows one', () => {
    for (const [id, talk] of Object.entries(PARLEY)) { expect(setsOf(id).filter((f) => f === id.replace('parley', 'talked')).length, id).toBe(3); expect(talk.nodes.hub.choices!.some((c) => !c.if && !c.to), id).toBe(true); }
    for (const [id, flag] of Object.entries(AT_REST)) expect(setsOf(`parley_${id}`)).toContain(flag);
  });
  it('every flag that counts as a deed is set somewhere', () => {
    const all = new Set([...Object.values(DIALOGUE).flatMap((t) => Object.values(t.nodes)).flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]).flatMap((e) => ('set' in e ? [e.set] : [])), ...patrols.map((p) => `beat_${p.id}`)]);
    for (const d of DEEDS) for (const c of d.if) if ('flag' in c) expect(all.has(c.flag), c.flag).toBe(true);
  });
});

describe('what Kael is known for', () => {
  const known = (...flags: string[]): Manner | null => knownFor(countDeeds((list: Condition[]) => list.every((c) => ('flag' in c ? flags.includes(c.flag) : 'notFlag' in c ? !flags.includes(c.notFlag) : false))));
  it('takes two deeds of one kind, and more than of any other', () => { expect(known('soldier_mercy')).toBeNull(); expect(known('soldier_mercy', 'brannoc_helped')).toBe('mercy'); expect(known('soldier_fear', 'beat_kings_patrol', 'field_mercy', 'brannoc_helped')).toBeNull(); });
  it('counts sending the patrol away once, for how it was done', () => { expect(known('patrol_dismissed', 'kings_deceit', 'field_deceit')).toBe('deceit'); expect(known('patrol_dismissed', 'brannoc_helped')).toBe('mercy'); });
  it('takes no notice of Corin', () => { const deeds = JSON.stringify(DEEDS); expect(deeds).not.toContain('corin'); expect(deeds).not.toContain('wren'); });
});
