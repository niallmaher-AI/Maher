import { describe, expect, it } from 'vitest';
import { captainRule, firstRankRule, thraleRule } from '../../src/combat/BossRules';
import { CombatManager } from '../../src/combat/CombatManager';
import type { EncounterRule } from '../../src/combat/EncounterRules';
import { BASIC_ABILITIES } from '../../src/data/abilities';
import type { Difficulty, Grade } from '../../src/data/balance';
import { buildAreaAt } from '../../src/data/buildAreas';
import { FINALE_DIALOGUE, FINALE_INTERACTIONS, FINALE_PATROLS, FINALE_QUEST, FINALE_TRIGGERS, THRALE_AT } from '../../src/data/finale';
import { MOUNTAIN_QUEST } from '../../src/data/mountain';
import { readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { ConsequenceManager } from '../../src/story/ConsequenceManager';
import { QuestManager } from '../../src/story/QuestManager';
import { GALLERY, HALL, VAULT, VAULT_Y } from '../../src/world/VaultShape';

const inRoom = (x: number, z: number, margin = 0) => VAULT.find((r) => x >= r.x0 + margin && x <= r.x1 - margin && z >= r.z0 + margin && z <= r.z1 - margin);

describe('the vault', () => {
  it('is one row of rooms, each joined to the next', () => { for (let i = 1; i < VAULT.length; i++) expect(VAULT[i].z0).toBe(VAULT[i - 1].z1); });
  it('has a gallery two ladders high, with its face on a building line', () => {
    expect(GALLERY.top - VAULT_Y).toBe(5); expect(GALLERY.maxX % 2).toBe(0);
    expect(buildAreaAt(GALLERY.maxX + 1, 49, VAULT_Y)?.id).toBe('vault'); expect(buildAreaAt(1100, 78, VAULT_Y)).toBeUndefined(); expect(buildAreaAt(HALL.x0 + 5, 5, HALL.y)).toBeUndefined();
  });
  it('keeps everything that can be used or set off inside a room', () => {
    for (const i of [...FINALE_INTERACTIONS, ...FINALE_TRIGGERS]) if (i.at[1] < 0 && i.at[0] < 1130) expect(inRoom(i.at[0], i.at[2]), i.id).toBeDefined();
    for (const p of FINALE_PATROLS) if (p.y < 0) for (const [x, z] of p.route) expect(inRoom(x, z, 1.5), p.id).toBeDefined();
  });
  it('never springs its ambush near a doorway', () => { const { area } = FINALE_PATROLS.find((p) => p.id === 'vault_muster')!.ambush!, room = VAULT.find((r) => r.id === 'muster')!; expect(area.minZ - room.z0).toBeGreaterThanOrEqual(5); });
});

describe('the offer', () => {
  it('has no conversation that leads nowhere', () => {
    for (const [name, c] of Object.entries(FINALE_DIALOGUE)) { for (const s of c.start) expect(c.nodes[s.node], `${name}: ${s.node}`).toBeDefined(); for (const [id, n] of Object.entries(c.nodes)) for (const to of [n.to, ...(n.choices ?? []).map((x) => x.to)]) if (to) expect(c.nodes[to], `${name}/${id} -> ${to}`).toBeDefined(); }
  });
  it('says that the ending begins here, and gives no hint of a price', () => {
    const said = Object.values(FINALE_DIALOGUE.thrale.nodes).flatMap((n) => [n.text, ...(n.choices ?? []).flatMap((c) => [c.text, c.tag ?? ''])]).join(' ');
    expect(said).toContain('The end of this chapter begins here'); expect(said).not.toMatch(/\b(debts?|owe[sd]?|owing|repay|price|cost|for free|nothing in return|bargain|contract)\b/i);
  });
  it('gives both answers the same rewards, and always leaves a way to wait', () => {
    const { choices } = FINALE_DIALOGUE.thrale.nodes.l; expect(choices!.length).toBe(3);
    for (const c of choices!) for (const e of c.do ?? []) expect('give' in e || 'xp' in e || 'gold' in e).toBe(false);
  });
  it('tells the march by who leads it', () => {
    const state = new GameState(); state.data = readyMade(); const inventory = new Inventory(state), rules = new ConsequenceManager(state, inventory, new PlayerStats(state, inventory));
    const opens = () => FINALE_DIALOGUE.march_lead.start.find((s) => rules.allowed(s.if))!.node;
    state.set('m_choice', 'refuse'); expect(opens()).toBe('kerrow'); state.set('m_choice', 'accept'); expect(opens()).toBe('thrale');
  });
});

describe('the way through the finale', () => {
  it('points to the right stair from wherever Kael is', () => {
    const state = new GameState(); state.data = readyMade(); const quests = new QuestManager(state, new PlayerStats(state, new Inventory(state)));
    for (const q of MOUNTAIN_QUEST.slice(0, MOUNTAIN_QUEST.findIndex((s) => s.id === 'm_offer'))) state.set(q.done);
    expect(quests.step.id).toBe('m_offer'); expect(quests.target![1]).toBeGreaterThan(50);
    quests.region = () => 'vault'; expect(quests.target![1]).toBe(VAULT_Y); quests.region = () => 'hall'; expect(quests.target![2]).toBe(THRALE_AT[2]);
  });
  it('ends with the chapter complete', () => { expect(FINALE_QUEST[FINALE_QUEST.length - 1].done).toBe('chapter_two_complete'); });
});

// ---------------------------------------------------------------------------
// How hard the fights are. Each is played many times by a simple player who breaks or blocks what he sees coming.
// ---------------------------------------------------------------------------
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** How often each kind of player times a key perfectly, and well. */
const HANDS = { good: [0.3, 0.8], ordinary: [0.08, 0.4], none: [0, 0] } as const;
interface Fight { enemies: string[]; rule: () => EncounterRule; level: number; first?: number; ally?: { name: string; power: number } }
const RANK: Fight = { enemies: ['nameless_shieldbearer', 'first_rank', 'nameless_shieldbearer'], rule: () => firstRankRule(), level: 6 };
const THRALE: Fight = { enemies: ['thrale'], rule: thraleRule, level: 7 };
const CAPTAIN: Fight = { enemies: ['kings_guard', 'kings_captain', 'kings_guard'], rule: () => captainRule(), level: 7, ally: { name: 'A soldier', power: 10 } };
const FRONT: Fight = { enemies: ['kings_guard', 'kings_guard', 'kings_guard'], rule: () => ({}), level: 7, ally: CAPTAIN.ally };
const patrol = (id: string): Fight => ({ enemies: FINALE_PATROLS.find((p) => p.id === id)!.members, rule: () => ({}), level: 5 });

function play(f: Fight, hands: keyof typeof HANDS, seed: number, repeat = false, difficulty: Difficulty = 'normal') {
  const random = seeded(seed), state = new GameState(); state.data = readyMade(); const inventory = new Inventory(state), stats = new PlayerStats(state, inventory);
  // What somebody who follows the story will be wearing, with every point spent evenly.
  for (const id of ['garrison_mail', 'white_cloak']) { inventory.add(id); inventory.equip(id); }
  state.data.stats.level = f.level; state.data.stats.attributePoints = (f.level - 4) * 2; (['might', 'vigour', 'guard', 'might', 'spirit', 'vigour'] as const).slice(0, (f.level - 4) * 2).forEach((a) => stats.spendPoint(a)); stats.restore();
  const energy = new SpiritEnergy(state, inventory); energy.fill(); const c = new CombatManager(f.enemies, { stats, energy, inventory, souls: new TwinSouls(state) }, f.rule(), random, f.ally, () => difficulty);
  const grade = (): Grade => { const r = random(), [p, g] = HANDS[hands]; return r < p ? 'perfect' : r < g ? 'good' : 'ordinary'; };
  for (let i = 0; i < 90 && c.outcome === 'ongoing'; i++) {
    const can = (id: string) => c.actions().some((a) => a.id === id && !a.blocked), heavy = c.enemies.findIndex((_, n) => c.canBreak(n)), weakest = c.enemies.map((e, n) => ({ e, n })).filter(({ e }) => e.health > 0).sort((a, b) => a.e.health - b.e.health)[0].n;
    const last = c.lastAction, hurt = stats.health < stats.maxHealth * 0.42;
    let act = 'attack', at = weakest;
    if (hurt && can('potion')) act = 'potion'; else if (hurt && can('solara_heal')) act = 'solara_heal';
    else if (heavy >= 0 && can('umbra_strike') && (repeat || last !== 'umbra_strike')) { act = 'umbra_strike'; at = heavy; }
    else if (heavy >= 0) act = can('solara_shield') ? 'solara_shield' : 'defend';
    else if (!repeat && f.enemies[0] === 'thrale' && last === 'attack') act = energy.current >= 60 ? 'umbra_strike' : can('solara_shield') && stats.health < stats.maxHealth * 0.7 ? 'solara_shield' : 'defend';
    c.act(act, at, grade);
  }
  return { won: c.outcome === 'victory', lost: 1 - stats.health / stats.maxHealth, rounds: c.round, potions: 3 - inventory.count('potion') };
}
const many = (f: Fight, hands: keyof typeof HANDS, repeat = false, difficulty: Difficulty = 'normal') => { const r = Array.from({ length: 300 }, (_, i) => play(f, hands, (i + 1) * 7919, repeat, difficulty)), mean = (k: 'lost' | 'rounds' | 'potions') => r.reduce((n, x) => n + x[k], 0) / 300; return { won: r.filter((x) => x.won).length / 300, lost: mean('lost'), rounds: mean('rounds'), potions: mean('potions') }; };

describe('how hard it is', () => {
  it.runIf(process.env.SHOW)('prints the table', () => {
    for (const [n, f] of Object.entries({ RANK, THRALE, CAPTAIN, FRONT, road: patrol('road_soldiers'), field: patrol('field_nameless'), muster: { ...patrol('vault_muster'), level: 6 }, niches: { ...patrol('vault_niches'), level: 6 } })) for (const h of ['good', 'ordinary', 'none'] as const) console.log(n, h, JSON.stringify(many(f, h), (_, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v), n === 'THRALE' ? `repeating ${many(f, h, true).won}` : '', 'hard', many(f, h, false, 'hard').won.toFixed(2), 'story', many(f, h, false, 'story').won.toFixed(2));
  });
  void BASIC_ABILITIES;
});
