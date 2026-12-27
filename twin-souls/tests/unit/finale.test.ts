import { describe, expect, it } from 'vitest';
import { firstRankRule } from '../../src/combat/BossRules';
import type { CombatManager } from '../../src/combat/CombatManager';
import { buildAreaAt } from '../../src/data/buildAreas';
import { FINALE_DIALOGUE, FINALE_INTERACTIONS, FINALE_PATROLS, FINALE_QUEST, FINALE_TRIGGERS, THRALE_AT } from '../../src/data/finale';
import { MOUNTAIN_QUEST } from '../../src/data/mountain';
import { readyMade } from '../../src/game/Chapters';
import { GameState } from '../../src/game/GameState';
import { Inventory } from '../../src/inventory/Inventory';
import { PlayerStats } from '../../src/player/PlayerStats';
import { ConsequenceManager } from '../../src/story/ConsequenceManager';
import { QuestManager } from '../../src/story/QuestManager';
import { GALLERY, HALL, VAULT, VAULT_Y } from '../../src/world/VaultShape';
import { FIGHTS, KAELS, measure } from '../tools/fights';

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

describe('how hard the great fights are, on Normal', () => {
  const won = (name: string, player: 'beginner' | 'ordinary' | 'good' | 'skilled', difficulty: 'story' | 'normal' = 'normal') => { const f = FIGHTS.find((x) => x.name === name)!; return measure(f.enemies, KAELS[f.kael], player, difficulty, { ...f, times: 300 }).won; };
  for (const name of ['The First Rank', 'General Thrale']) it(`${name}: skilled players usually win, others may need several tries, and Story lets everyone through`, () => {
    expect(won(name, 'skilled')).toBeGreaterThan(0.85); expect(won(name, 'good')).toBeGreaterThan(0.5); const o = won(name, 'ordinary'); expect(o).toBeGreaterThan(0.08); expect(o).toBeLessThan(0.75); expect(won(name, 'beginner', 'story')).toBeGreaterThan(0.9);
  });
  it('the captain is as hard, even with a friend beside Kael', () => { expect(won('The King\'s captain', 'skilled')).toBeGreaterThan(0.85); expect(won('The King\'s captain', 'good')).toBeGreaterThan(0.5); expect(won('The King\'s captain', 'ordinary')).toBeLessThan(0.75); });
  it('General Thrale punishes the same attack made twice', () => { expect(won('General Thrale, repeating', 'ordinary')).toBeLessThan(won('General Thrale', 'ordinary')); });
  it('the ensign can hardly be touched while a shieldbearer stands', () => { const rule = firstRankRule(), c = { enemies: [{ health: 5 }, { health: 9 }, { health: 0 }], alive: (i: number) => [true, true, false][i] } as unknown as CombatManager; expect(rule.modifyDamage!(c, 1, 100, 'steel')).toBeLessThan(50); expect(rule.modifyDamage!(c, 0, 100, 'steel')).toBe(100); });
});
