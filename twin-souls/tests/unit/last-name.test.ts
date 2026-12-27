import { describe, expect, it } from 'vitest';
import { BOSS_FILMS } from '../../src/cinema/bossDeaths';
import { BOSS, firstKingRule, knightRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import { ALLIES, allyWith } from '../../src/data/allies';
import { CHAPTERS } from '../../src/data/chapters';
import { DIALOGUE } from '../../src/data/dialogue';
import { ENEMIES } from '../../src/data/enemies';
import { ITEMS } from '../../src/data/items';
import { ENDINGS, FOOT_AT, HOME_WALK, KNIGHT_AT, LAST_DECISIONS, LAST_FINDS, LAST_INTERACTIONS, LAST_NAME, LAST_PATROLS, LAST_PLACES, LAST_QUEST, LAST_START, LAST_STORIES, LAST_TRIGGERS, NAN_AT, PELL_AT, type Ending } from '../../src/data/last';
import { LAST_DIALOGUE, LAST_PARLEY } from '../../src/data/lastTalk';
import { HOPES } from '../../src/data/legacy';
import { RECAP } from '../../src/data/recap';
import { canCarryOver, carryOver, chapterAfter, readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { travelTo } from '../../src/game/Travel';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { hopes } from '../../src/story/Legacy';
import { allCalled, BEDTIME, doNext, EVENING_RULES, everyEvening, helpers, howMany, LAMPS_NEEDED, LAST_EVENING, NAMES, nextName, readCalled, readEvening, RIGHT_NAMES } from '../../src/story/LastPuzzles';
import { QuestManager } from '../../src/story/QuestManager';
import { BEDTIME_AT, keepBelow, LAMPS_AT, LAST_FLOOR, NAMELESS, POST_FLOOR } from '../../src/world/LastShape';

const TALK = { ...LAST_DIALOGUE, ...LAST_PARLEY }, nodes = Object.values(TALK).flatMap((t) => Object.values(t.nodes));
const effects = () => [...LAST_INTERACTIONS, ...LAST_TRIGGERS].flatMap((i) => i.do ?? []).concat(nodes.flatMap((n) => [...(n.do ?? []), ...(n.choices ?? []).flatMap((c) => c.do ?? [])]));
const battle = (foes: string[], rule: ReturnType<typeof knightRule>) => { const state = new GameState(); state.data = readyMade(10); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory), energy = new SpiritEnergy(state, inventory); stats.restore(); energy.fill(); return new CombatManager(foes, { stats, energy, inventory, souls: new TwinSouls(state) }, rule, () => 0.5, undefined, () => 'story'); };
const ENDS = Object.keys(ENDINGS) as Ending[];

describe('the four names', () => {
  it('each belong to one person, and the hints lead to all of them from any start', () => {
    expect([...RIGHT_NAMES].sort()).toEqual([...NAMES].sort());
    for (const a of [null, ...NAMES]) for (const b of [null, ...NAMES]) { const c = [a, b, a, null]; let n = 0; for (let t = nextName(c); t; t = nextName(c)) { c[t.who] = t.name; expect(++n).toBeLessThan(5); } expect(howMany(c)).toBe(4); expect(allCalled(c)).toBe(true); }
  });
  it('damaged saves count as nobody', () => expect(readCalled({ ln_called_0: 'x', ln_called_1: 7, ln_called_2: 'osric' })).toEqual([null, null, 'osric', null]));
  it('nobody says their own name before they have been given it', () => { for (let i = 0; i < 4; i++) { const t = LAST_DIALOGUE[`ln_who_${i}`]; for (const n of ['a', 'b']) expect(t.nodes[n].text.toLowerCase()).not.toContain(RIGHT_NAMES[i]); } });
});

describe('the last evening', () => {
  it('has one right order, and needs every line under the bed', () => {
    const ok = (skip = -1) => everyEvening().filter((o) => EVENING_RULES.every((r, i) => i === skip || r.ok(o))); expect(everyEvening()).toHaveLength(120); expect(ok()).toEqual([LAST_EVENING]); EVENING_RULES.forEach((r, i) => expect(ok(i).length, r.text).toBeGreaterThan(1));
    const under = LAST_INTERACTIONS.find((i) => i.id === 'ln_scratches')!.read!.body; expect(under).toMatch(/candle out FIRST/); expect(under).toMatch(/Boots LAST/); expect(under).toMatch(/very minute that she had washed/); expect(under).toMatch(/story before the milk/);
  });
  it('goes on with the right thing, and begins again with a wrong one', () => { let o = readEvening(''); for (const x of LAST_EVENING) { for (const y of BEDTIME) if (y !== x) expect(doNext(o, y)).toEqual([]); o = doNext(o, x); } expect(o).toEqual(LAST_EVENING); for (const s of [undefined, 'boots', 'candle,boots', 3]) expect(readEvening(s)).toEqual([]); });
});

describe('the sixteen lamps', () => {
  it('there is one for each hope, and every dark one says what would have lit it', () => { expect(LAMPS_AT).toHaveLength(HOPES.length); for (const h of HOPES) expect(h.missed.length).toBeGreaterThan(30); expect(helpers(0)).toBe(3); expect(helpers(16)).toBe(7); });
  it('the hopeful ending is out of reach for somebody who was never kind, and can be reached by a ready-made Kael', () => {
    const cruel = readyMade(10); cruel.flags = { m_choice: 'accept', guard_fate: 'slain', king_fate: 'judged', boy_below: true, ln_idony_told: true, ln_nan_told: true, ln_form: true }; expect(hopes(cruel).filter((h) => h.met).length).toBeLessThan(LAMPS_NEEDED);
    expect(hopes(readyMade(10)).filter((h) => h.met).length).toBeGreaterThanOrEqual(LAMPS_NEEDED);
  });
  it('three can still be lit at the very end', () => { const d = readyMade(10); d.flags = {}; const n = () => hopes(d).filter((h) => h.met).length, was = n(); for (const f of ['ln_idony_told', 'ln_nan_told', 'ln_form']) d.flags[f] = true; expect(n()).toBe(was + 3); });
  it('the choice to let them go is always shown, but he believes it only when there are enough', () => {
    const { choices } = LAST_DIALOGUE.ln_yields.nodes.hub, free = choices!.filter((c) => c.tag === ENDINGS.free); expect(free.map((c) => c.to)).toEqual(['go', 'dark']); expect(JSON.stringify(free[0].if)).toContain('"flag":"ln_hopeful"'); expect(JSON.stringify(free[1].if)).toContain('"notFlag":"ln_hopeful"'); for (const e of ['hold', 'crown'] as const) expect(choices!.find((c) => c.tag === ENDINGS[e])!.if).toBeUndefined();
  });
});

describe('the great fights', () => {
  const great = (id: string, rule: ReturnType<typeof knightRule>, action: string) => { const c = battle([id], rule); for (let i = 0; i < 8; i++) { c.player.stats.restore(); c.player.energy.fill(); const heavy = !!c.enemies[0].intent.heavy; c.act(heavy ? action : 'attack', 0, () => 'ordinary'); if (heavy) break; } return c.rule.meter!.value; };
  it('Sir Emeric gives ground when his great blow is broken or withstood, and not otherwise', () => { expect(great('knight_before', knightRule(), 'umbra_strike')).toBe(BOSS.post.start - 1); expect(great('knight_before', knightRule(), 'defend')).toBe(BOSS.post.start - 1); expect(great('knight_before', knightRule(), 'attack')).toBe(BOSS.post.start); });
  it('a friend takes somebody by the hand in every round, and there are only so many friends', () => {
    const c = battle(['first_king'], firstKingRule(3)), seen: number[] = []; for (let i = 0; i < 2; i++) { c.player.stats.restore(); c.act('defend', 0); seen.push(c.rule.meter!.value); } expect(seen).toEqual([BOSS.roll.start - 1, BOSS.roll.start - 2]);
  });
  it('a name can be said three times. Two of them go each time, and he does not strike', () => {
    const c = battle(['first_king'], firstKingRule(0)); let n = 0; for (let i = 0; i < 5; i++) { const a = c.actions().find((x) => x.id === 'name')!; if (a.blocked) break; const { health } = c.player.stats, was = c.rule.meter!.value; expect(c.act('name', 0).some((e) => e.t === 'text' && /undefined/.test(e.text))).toBe(false); expect(c.player.stats.health).toBe(health); expect(c.rule.meter!.value).toBe(was - BOSS.roll.taken); n++; } expect(n).toBe(BOSS.roll.names);
  });
  it('he calls Kael once, and it does not take hold of somebody who has another name', () => {
    const called = (minnow: boolean) => { const c = battle(['first_king'], firstKingRule(0, minnow)), said: string[] = []; c.enemies[0].health = Math.round(c.enemies[0].maxHealth * 0.6); for (let i = 0; i < 3; i++) { c.player.stats.restore(); for (const e of c.act('defend', 0)) if (e.t === 'text') said.push(e.text); } return said.filter((t) => t.startsWith('"KAEL,"')); };
    expect(called(false)).toHaveLength(1); expect(called(false)[0]).toContain('stop belonging'); expect(called(true)[0]).toContain('another one');
  });
});

describe('Chapter Ten story data', () => {
  it('uses real items, enemies and conversations', () => {
    for (const e of effects()) if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined(); for (const a of ALLIES) if (a.talks?.[10]) expect(DIALOGUE[a.talks[10]]).toBeDefined(); expect(allyWith({ with_idony: true }, 10)?.id).toBe('idony');
    for (const p of LAST_PATROLS) { expect(LAST_PARLEY[`parley_${p.id}`], p.id).toBeDefined(); for (const m of p.members) expect(ENEMIES[m], m).toBeDefined(); } expect(new Set(LAST_QUEST.map((q) => q.done)).size).toBe(LAST_QUEST.length); for (const t of Object.keys(FOOT_AT)) expect(DIALOGUE[`ln_${t}`], t).toBeDefined();
  });
  it('every conversation leads only to parts that exist, and none is left over', () => { for (const [id, t] of Object.entries(TALK)) { const to = new Set([...t.start.map((s) => s.node), ...Object.values(t.nodes).flatMap((n) => [n.to, ...(n.fork ?? []).map((f) => f.to), ...(n.choices ?? []).map((c) => c.to)])]); for (const x of to) if (x) expect(t.nodes[x], `${id}.${x}`).toBeDefined(); for (const n of Object.keys(t.nodes)) expect(to.has(n), `${id}.${n} is never said`).toBe(true); } });
  it('the last page names decisions and finds that exist', () => {
    const made = new Set(effects().flatMap((e) => ('decision' in e ? [e.decision] : []))); for (const d of LAST_DECISIONS) expect(made.has(d), d).toBe(true);
    for (const f of LAST_FINDS) expect(LAST_INTERACTIONS.some((i) => `used_${i.id}` === f && i.secret), f).toBe(true); expect(LAST_INTERACTIONS.filter((i) => i.secret)).toHaveLength(LAST_FINDS.length);
  });
  it('each of the three endings has its film, its words, its way home and its line in the story so far', () => {
    const chosen = effects().flatMap((e) => ('set' in e && e.set === 'last_end' ? [e.to] : [])); expect(chosen.sort()).toEqual([...ENDS].sort());
    for (const e of ENDS) { expect(BOSS_FILMS[`first_king_${e}`], e).toBeDefined(); for (const t of ['ln_after_', 'ln_home_', 'ln_close_']) expect(DIALOGUE[t + e], t + e).toBeDefined(); expect(HOME_WALK[e]).toBeDefined(); expect(RECAP.some((r) => r.chapter === 10 && r.is === e)).toBe(true); expect(LAST_INTERACTIONS.some((i) => i.id.startsWith('ln_h_') && i.do?.some((d) => 'run' in d && d.run === 'ln_close') && JSON.stringify(i.if).includes(`"is":"${e}"`)), e).toBe(true); }
    const set = new Set(effects().flatMap((e) => ('set' in e ? [e.set] : []))); for (const f of LAST_QUEST.map((q) => q.done)) if (!['never', 'chapter_ten_complete', 'ln_story_over'].includes(f)) expect(set.has(f), f).toBe(true); expect(LAST_STORIES[0].started).toEqual(['ln_late_known']);
  });
  it('nobody in it says his name before it has been found on the mug', () => { const early = ['ln_open', 'ln_nan', 'ln_knight', 'ln_knight_yields', 'ln_names_right', 'ln_bed_right', ...Object.keys(FOOT_AT).map((t) => `ln_${t}`)]; for (const id of early) expect(JSON.stringify(LAST_DIALOGUE[id]), id).not.toContain(LAST_NAME); });
  it('words that change have a value', () => { for (const n of nodes) for (const m of `${n.who} ${n.text}`.matchAll(/\{(\w+)\}/g)) expect(/^(leader|lamps|cat|interact|listen|inventory|jump|dash|sneak|map)$/.test(m[1]), m[0]).toBe(true); });
  it('everything to use, everybody and every place is below the door', () => {
    const ok = (x: number, z: number, what: string) => expect(keepBelow(x, z), what).toBeNull();
    for (const i of [...LAST_INTERACTIONS, ...LAST_TRIGGERS]) if (!i.id.startsWith('ln_h_')) ok(i.at[0], i.at[2], i.id); for (const p of [...Object.values(FOOT_AT), NAN_AT, PELL_AT, KNIGHT_AT]) ok(p[0], p[2], 'somebody'); for (const p of LAST_PATROLS) for (const [x, z] of p.route) ok(x, z, p.id);
    for (const s of [...LAMPS_AT, ...NAMELESS, ...Object.values(BEDTIME_AT), POST_FLOOR, LAST_FLOOR]) ok(s.x, s.z, 'a spot'); expect(new Set(LAST_PLACES.map((p) => p.id)).size).toBe(LAST_PLACES.length);
  });
});

describe('beginning Chapter Ten, and ending it', () => {
  const finished = () => { const d = readyMade(9); d.stats.level = 23; Object.assign(d.flags, { chapter_nine_complete: true, king_fate: 'judged', m_choice: 'accept', cat_name: 'Mr Tibbs' }); return d; };
  it('carries everything over, and leaves the old save as it was', () => { const old = finished(), before = JSON.stringify(old), d = carryOver(old); expect([d.chapter, d.stats.level, d.flags.cat_name, d.flags.king_fate]).toEqual([10, 23, 'Mr Tibbs', 'judged']); expect(d.player.z).toBe(LAST_START.z); expect(JSON.stringify(old)).toBe(before); });
  it('is the last, needs a finished Chapter Nine, or offers a ready-made Kael', () => { expect(chapterAfter(9)).toBe(10); expect(chapterAfter(10)).toBeNull(); expect(canCarryOver(readyMade(9))).toBe(false); expect(canCarryOver(finished())).toBe(true); const d = readyMade(10); for (const id of Object.values(d.equipment)) if (id) expect(d.inventory[id], id).toBeTruthy(); for (const id of Object.keys(d.inventory)) expect(ITEMS[id], id).toBeDefined(); expect(CHAPTERS[10].complete).toBe('chapter_ten_complete'); });
  it('ends in Harrowmere, and the quest knows where to go for each ending', () => {
    for (const e of ENDS) { const state = new GameState(), d = travelTo(readyMade(10), 1); Object.assign(d.flags, { ln_home: true, last_end: e, ...Object.fromEntries(LAST_QUEST.slice(0, -2).map((q) => [q.done, true])), chapter_ten_complete: true }); state.data = d; const quests = new QuestManager(state, new PlayerStats(state, new Inventory(state))); expect(quests.target).toEqual(HOME_WALK[e].target); d.flags.ln_story_over = true; expect(quests.target).toBeUndefined(); expect(quests.objective).toMatch(/end of the story/); }
  });
});
