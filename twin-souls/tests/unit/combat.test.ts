import { FIGHTS, KAELS, measure } from '../tools/fights';
import { PATROLS } from '../../src/data/enemies';
import { describe, expect, it } from 'vitest';
import { CombatManager, type CombatPlayer } from '../../src/combat/CombatManager';
import { guardianRule, lostVillagerRule, vigilRule, wrathRule, type EncounterRule } from '../../src/combat/EncounterRules';
import type { Difficulty, Grade } from '../../src/data/balance';
import { GameState } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';

/** Repeatable random numbers, so a failing fight can be reproduced. */
function seeded(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}
function kael() {
  const state = new GameState();
  const inventory = new Inventory(state);
  const player: CombatPlayer = { stats: new PlayerStats(state, inventory), energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) };
  return { state, player };
}
type Policy = (c: CombatManager) => string;
function fight(ids: string[], rule: EncounterRule, setup: (k: ReturnType<typeof kael>) => void, policy: Policy, seed: number, timing: Grade | Record<Grade, number> = 'good', difficulty: Difficulty = 'normal') {
  const k = kael(); setup(k);
  const c = new CombatManager(ids, k.player, rule, seeded(seed), undefined, () => difficulty), chance = seeded(seed + 1);
  // Either always the same grade, or a mixture, as a real player would manage.
  const press = () => { if (typeof timing === 'string') return timing; const r = chance(); return r < timing.perfect ? 'perfect' : r < timing.perfect + timing.good ? 'good' : 'ordinary'; };
  for (let i = 0; i < 80 && c.outcome === 'ongoing'; i++) if (!c.act(policy(c), 0, press).length) c.act('defend', 0, press);
  return { ...k, c };
}
const can = (c: CombatManager, id: string) => { const a = c.actions().find((x) => x.id === id); return !!a && !a.blocked; };
const winRate = (run: (seed: number) => boolean) => { let n = 0; for (let s = 1; s <= 200; s++) if (run(s * 7919)) n++; return n / 200; };

describe('ordinary combat', () => {
  it('on Normal, every patrol costs a fair part of Kael\'s health, and planning wins it', () => {
    for (const f of FIGHTS.filter((x) => PATROLS.some((p) => p.id === x.name && p.members.length > 1))) {
      const r = measure(f.enemies, KAELS[f.kael], 'ordinary', 'normal', { times: 200 }); expect(r.won, f.name).toBeGreaterThan(0.95); expect(r.cost, f.name).toBeGreaterThan(0.35); expect(r.cost, f.name).toBeLessThan(0.85);
      expect(measure(f.enemies, KAELS[f.kael], 'skilled', 'normal', { times: 200 }).cost, f.name).toBeGreaterThan(0.25); // Quick hands alone must not make it easy.
    }
  });
  it('Story stays gentle, and Hard is harder than Normal', () => {
    for (const f of FIGHTS.filter((x) => ['kings_patrol', 'tunnel_dead', 'Trial of Unity'].includes(x.name))) {
      const r = (d: Difficulty) => measure(f.enemies, KAELS[f.kael], 'beginner', d, { ...f, times: 200 }), story = r('story'); expect(story.won, f.name).toBeGreaterThan(0.95); expect(story.cost, f.name).toBeLessThan(0.35); expect(r('hard').won, f.name).toBeLessThanOrEqual(r('normal').won);
    }
  });
  it('armour never makes an enemy harmless', () => {
    const r = fight(['forsaken_villager'], {}, (k) => { k.state.data.stats.attributes.guard = 50; }, () => 'defend', 5, 'ordinary'); expect(r.player.stats.health).toBeLessThan(r.player.stats.maxHealth);
  });
  it('can be lost', () => {
    const r = fight(['kingsman', 'kingsman'], {}, (k) => k.player.stats.damage(85), () => 'attack', 3, 'ordinary');
    expect(r.c.outcome).toBe('defeat');
  });
  it('blocking builds energy and reduces damage', () => {
    const k = kael(); const c = new CombatManager(['kingsman'], k.player, {}, seeded(1));
    const e = k.player.energy.current;
    const events = c.act('defend');
    expect(k.player.energy.current).toBeGreaterThan(e + 5);
    expect(events.some((x) => x.t === 'playerHurt' && x.result === 'blocked')).toBe(true);
  });
});

describe('the Lost Villager', () => {
  const stir = (k: ReturnType<typeof kael>) => k.state.set('swords_stirred');
  const merciful: Policy = (c) => {
    for (const id of ['keepsake', 'umbra_whisper', 'solara_whisper', 'appeal']) {
      if (id === 'umbra_whisper' && c.enemies[0].health < 36) continue;
      if (can(c, id)) return id;
    }
    return c.player.stats.health < 35 && can(c, 'potion') ? 'potion' : 'defend';
  };
  it('is lost if the player only attacks', () => {
    expect(winRate((s) => fight(['corin'], lostVillagerRule({ startingGrip: 100, hasKeepsake: false }), stir, () => 'attack', s).c.outcome === 'victory')).toBe(1);
  });
  it('is not saved by only defending', () => {
    expect(winRate((s) => fight(['corin'], lostVillagerRule({ startingGrip: 100, hasKeepsake: false }), stir, () => 'defend', s).c.outcome === 'saved')).toBe(0);
  });
  it('can be saved, with or without the keepsake', () => {
    expect(winRate((s) => fight(['corin'], lostVillagerRule({ startingGrip: 100, hasKeepsake: false }), stir, merciful, s).c.outcome === 'saved')).toBeGreaterThan(0.9);
    const withHorse = fight(['corin'], lostVillagerRule({ startingGrip: 80, hasKeepsake: true }), stir, merciful, 5);
    expect(withHorse.c.outcome).toBe('saved');
    expect(withHorse.c.round).toBeLessThan(5);
  });
});

describe('the Trial of Two Souls', () => {
  const lend = (ids: string[]) => (k: ReturnType<typeof kael>) => { k.state.set('swords_stirred'); k.player.souls.lend(ids); k.player.energy.fill(); };
  const light = lend(['solara_heal', 'solara_shield']);
  const both = lend(['solara_heal', 'solara_shield', 'umbra_strike', 'umbra_dash']);
  const vigil: Policy = (c) => c.enemies[0].intent.heavy && can(c, 'solara_shield') ? 'solara_shield' : c.player.stats.health < 65 && can(c, 'solara_heal') ? 'solara_heal' : 'defend';
  it('Light: heal and shield survive, attacking does not', () => {
    expect(winRate((s) => fight(['echo_light'], vigilRule(), light, vigil, s).c.outcome === 'victory')).toBeGreaterThan(0.95);
    expect(winRate((s) => fight(['echo_light'], vigilRule(), light, () => 'attack', s).c.outcome === 'victory')).toBe(0);
  });
  it('Shadow: dash and strike win, plain steel does not', () => {
    const p: Policy = (c) => c.enemies[0].intent.heavy ? (can(c, 'umbra_dash') ? 'umbra_dash' : 'defend') : can(c, 'umbra_strike') ? 'umbra_strike' : 'attack';
    const s0 = lend(['umbra_strike', 'umbra_dash']);
    expect(winRate((s) => fight(['shade_wrath'], wrathRule(), s0, p, s).c.outcome === 'victory')).toBeGreaterThan(0.95);
    expect(winRate((s) => fight(['shade_wrath'], wrathRule(), s0, () => 'attack', s).c.outcome === 'victory')).toBeLessThan(0.05);
  });
  const unity: Policy = (c) => {
    const status = c.rule.status!(c); const heavy = c.enemies[0].intent.heavy;
    if (heavy && !status.startsWith('Exposed') && can(c, 'solara_shield')) return 'solara_shield';
    if (c.player.stats.health < 45) return can(c, 'solara_heal') ? 'solara_heal' : can(c, 'potion') ? 'potion' : 'defend';
    if (status.startsWith('The Sun') || status.startsWith('Exposed')) return can(c, 'umbra_strike') ? 'umbra_strike' : status.startsWith('The Sun') ? 'defend' : 'attack';
    return heavy ? 'defend' : c.player.energy.current < 45 ? 'defend' : 'attack';
  };
  it('Unity: needs both swords', () => {
    expect(winRate((s) => fight(['guardian'], guardianRule(), both, unity, s).c.outcome === 'victory')).toBeGreaterThan(0.9);
    const without = (ban: string): Policy => (c) => { const a = unity(c); return a === ban ? 'defend' : a; };
    expect(winRate((s) => fight(['guardian'], guardianRule(), both, without('umbra_strike'), s).c.outcome === 'victory')).toBe(0);
    expect(winRate((s) => fight(['guardian'], guardianRule(), both, without('solara_shield'), s).c.outcome === 'victory')).toBe(0);
  });
  it('unlocks four abilities and never the Eclipse', () => {
    const k = kael(); k.state.set('swords_stirred'); k.player.souls.unlockBasics(); k.player.energy.fill();
    expect(k.state.data.skills).toHaveLength(4);
    const c = new CombatManager(['kingsman'], k.player);
    expect(c.actions().find((a) => a.id === 'eclipse')?.blocked).toBeTruthy();
    expect(c.act('eclipse')).toEqual([]);
  });
});

describe('progression, inventory and saves', () => {
  it('starts with the agreed equipment', () => {
    const { state } = kael();
    expect(state.data.inventory).toEqual({ steel_sword: 2, leather_armour: 1, potion: 2, ration: 3, rope: 1, tools: 1 });
    expect(state.data.gold).toBe(20);
  });
  it('levels up and spends points', () => {
    const { player } = kael(); const before = player.stats.attack;
    player.stats.addXp(200);
    expect(player.stats.level).toBe(3);
    player.stats.spendPoint('might');
    expect(player.stats.attack).toBe(before + 2);
  });
  it('survives a round trip and rejects damaged saves', () => {
    const { state } = kael(); state.set('corin_saved');
    expect(parseSave(JSON.stringify(state.data))?.flags.corin_saved).toBe(true);
    expect(parseSave('{"version":1')).toBeNull();
    expect(parseSave('{"version":99}')).toBeNull();
  });
  it('unequips an item that is given away', () => {
    const { player } = kael(); player.inventory.remove('steel_sword');
    expect(player.inventory.equippedCount('steel_sword')).toBe(1);
  });
});
