/**
 * Plays every fight thousands of times with pretend players, to measure how hard it is. Run it after changing any number in
 * data/balance.ts or data/enemies.ts:
 *
 *   npm run fights
 *
 * The pretend players plan sensibly and differ in how well they time the key. Real people also make poor choices, so take
 * the figures as a way to compare fights, not as a promise.
 */
import { CombatManager, type CombatPlayer } from '../../src/combat/CombatManager';
import { archivistRule, sisterRule, captainRule, firstRankRule, guardRule, heraldRule, marshalRule, thraleRule, wardensRule, waveRule, gatekeeperRule, watchRule, fallenKingRule, oldKingRule, firstKingRule, knightRule } from '../../src/combat/BossRules';
import { guardianRule, lostVillagerRule, vigilRule, wrathRule, type EncounterRule } from '../../src/combat/EncounterRules';
import type { Difficulty, Grade } from '../../src/data/balance';
import { ALLIES, type Ally } from '../../src/data/allies';
import { ARCHIVE_PATROLS } from '../../src/data/archive';
import { MOOR_PATROLS } from '../../src/data/moor';
import { FALLEN_PATROLS } from '../../src/data/fallen';
import { LAST_PATROLS } from '../../src/data/last';
import { QUIET_PATROLS, VOUCHERS } from '../../src/data/quiet';
import { CAMP_PATROLS, FOES } from '../../src/data/camp';
import { CITY_PATROLS } from '../../src/data/city';
import { UNDER_PATROLS } from '../../src/data/under';
import { VISITS } from '../../src/data/visits';
import { PATROLS } from '../../src/data/enemies';
import { MOUNTAIN_PATROLS } from '../../src/data/mountain';
import { GameState, newGame } from '../../src/game/GameState';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { BASIC_ABILITIES } from '../../src/data/abilities';
import { PlayerStats } from '../../src/player/PlayerStats';

/** Chance of a perfect and of a good press. */
export const PLAYERS = { beginner: [0.03, 0.27], ordinary: [0.12, 0.48], good: [0.4, 0.5], skilled: [0.65, 0.32] } as const;
export type Player = keyof typeof PLAYERS;
export interface Kael { level: number; might: number; vigour: number; spirit: number; guard: number; gear: Record<string, string>; potions: number; powers: boolean; flags?: string[]; /** The sword that has gone. */ left?: 'solara' | 'umbra'; /** Both are back, and Eclipse with them. */ eclipse?: boolean }
const steel = { mainHand: 'steel_sword', offHand: 'steel_sword', armour: 'leather_armour' }, twins = { mainHand: 'umbra', offHand: 'solara', armour: 'brigandine' };
/** Kael as he usually is at each point: with the gear lying near the path, and points spread between attack and health. */
export const KAELS = {
  first: { level: 1, might: 3, vigour: 3, spirit: 3, guard: 1, gear: steel, potions: 2, powers: false },
  village: { level: 2, might: 4, vigour: 4, spirit: 3, guard: 1, gear: steel, potions: 2, powers: false },
  tunnels: { level: 3, might: 5, vigour: 5, spirit: 3, guard: 1, gear: { ...steel, armour: 'brigandine' }, potions: 2, powers: false, flags: ['blades_sharpened'] },
  trials: { level: 4, might: 6, vigour: 5, spirit: 4, guard: 1, gear: { ...steel, armour: 'brigandine' }, potions: 2, powers: true, flags: ['blades_sharpened'] },
  readyMade: { level: 4, might: 5, vigour: 5, spirit: 4, guard: 2, gear: twins, potions: 3, powers: true },
  mountain: { level: 5, might: 7, vigour: 6, spirit: 4, guard: 1, gear: { ...twins, trinket: 'banner_ring', cloak: 'ranger_cloak' }, potions: 3, powers: true, flags: ['blades_sharpened'] },
  thorough: { level: 6, might: 8, vigour: 7, spirit: 4, guard: 1, gear: { ...twins, armour: 'hauberk', trinket: 'healers_charm', cloak: 'white_cloak' }, potions: 4, powers: true, flags: ['blades_sharpened', 'shrine_blessed'] },
  vault: { level: 7, might: 9, vigour: 8, spirit: 4, guard: 1, gear: { ...twins, armour: 'garrison_mail', trinket: 'banner_ring', cloak: 'white_cloak' }, potions: 4, powers: true, flags: ['blades_sharpened'] },
  ending: { level: 8, might: 10, vigour: 9, spirit: 4, guard: 1, gear: { ...twins, armour: 'garrison_mail', trinket: 'banner_ring', cloak: 'white_cloak' }, potions: 3, powers: true, flags: ['blades_sharpened'] },
  city: { level: 8, might: 9, vigour: 8, spirit: 5, guard: 2, gear: { ...twins, armour: 'garrison_mail', trinket: 'banner_ring', cloak: 'white_cloak' }, potions: 4, powers: true },
  cityEnd: { level: 9, might: 10, vigour: 9, spirit: 5, guard: 2, gear: { ...twins, armour: 'garrison_mail', trinket: 'banner_ring', cloak: 'white_cloak' }, potions: 4, powers: true },
  under: { level: 10, might: 10, vigour: 9, spirit: 6, guard: 3, gear: { ...twins, armour: 'watch_cuirass', trinket: 'almoner_ring', cloak: 'white_cloak', umbraFitting: 'nightiron_guard' }, potions: 4, powers: true },
  underEnd: { level: 11, might: 11, vigour: 10, spirit: 6, guard: 3, gear: { ...twins, armour: 'watch_cuirass', trinket: 'tally_cord', cloak: 'white_cloak', umbraFitting: 'nightiron_guard' }, potions: 4, powers: true },
  camp: { level: 12, might: 12, vigour: 11, spirit: 6, guard: 3, gear: { ...twins, armour: 'bronze_harness', trinket: 'tally_cord', cloak: 'white_cloak', umbraFitting: 'dusk_guard', solaraFitting: 'noon_pommel' }, potions: 4, powers: true },
  campEnd: { level: 14, might: 14, vigour: 13, spirit: 6, guard: 3, gear: { ...twins, armour: 'bronze_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'dusk_guard', solaraFitting: 'beacon_pommel' }, potions: 4, powers: true },
  archive: { level: 14, might: 14, vigour: 13, spirit: 6, guard: 3, gear: { ...twins, armour: 'wallwarden_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'thorn_guard', solaraFitting: 'beacon_pommel' }, potions: 4, powers: true },
  archiveEnd: { level: 15, might: 15, vigour: 14, spirit: 6, guard: 3, gear: { ...twins, armour: 'sealbearer_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'thorn_guard', solaraFitting: 'lens_pommel' }, potions: 4, powers: true },
  moorNoSolara: { level: 16, might: 16, vigour: 15, spirit: 6, guard: 3, left: 'solara', gear: { mainHand: 'umbra', offHand: 'still_sword', armour: 'sealbearer_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'quill_guard', solaraFitting: 'lens_pommel' }, potions: 4, powers: true },
  moorNoUmbra: { level: 16, might: 16, vigour: 15, spirit: 6, guard: 3, left: 'umbra', gear: { mainHand: 'still_sword', offHand: 'solara', armour: 'sealbearer_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'quill_guard', solaraFitting: 'lens_pommel' }, potions: 4, powers: true },
  cutNoSolara: { level: 17, might: 17, vigour: 16, spirit: 6, guard: 3, left: 'solara', gear: { mainHand: 'umbra', offHand: 'still_sword', armour: 'sealbearer_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'whinstone_guard', solaraFitting: 'gorse_pommel' }, potions: 4, powers: true },
  cutNoUmbra: { level: 17, might: 17, vigour: 16, spirit: 6, guard: 3, left: 'umbra', gear: { mainHand: 'still_sword', offHand: 'solara', armour: 'sealbearer_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'whinstone_guard', solaraFitting: 'gorse_pommel' }, potions: 4, powers: true },
  together: { level: 18, might: 18, vigour: 17, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'sealbearer_harness', trinket: 'landlord_flask', cloak: 'white_cloak', umbraFitting: 'whinstone_guard', solaraFitting: 'gorse_pommel' }, potions: 4, powers: true },
  quiet: { level: 18, might: 18, vigour: 17, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'quarry_harness', trinket: 'masons_ring', cloak: 'white_cloak', umbraFitting: 'whinstone_guard', solaraFitting: 'gorse_pommel' }, potions: 4, powers: true },
  gate: { level: 19, might: 19, vigour: 18, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'front_rank_plate', trinket: 'masons_ring', cloak: 'white_cloak', umbraFitting: 'whinstone_guard', solaraFitting: 'lamp_pommel' }, potions: 4, powers: true },
  /** Chapter Nine: on the way in with what Chapter Eight gave him, and before the King with what he has found since. */
  fallen: { level: 20, might: 20, vigour: 19, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'front_rank_plate', trinket: 'no_refunds_ring', cloak: 'white_cloak', umbraFitting: 'two_keys_guard', solaraFitting: 'lamp_pommel' }, potions: 4, powers: true },
  fallenEnd: { level: 21, might: 21, vigour: 20, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'ninth_harness', trinket: 'wish_penny', cloak: 'white_cloak', umbraFitting: 'bell_guard', solaraFitting: 'lamp_pommel' }, potions: 4, powers: true },
  /** Chapter Ten: at the foot of the stair, and before the First King. */
  last: { level: 22, might: 22, vigour: 21, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'ninth_harness', trinket: 'wish_penny', cloak: 'white_cloak', umbraFitting: 'bell_guard', solaraFitting: 'nightlight_pommel' }, potions: 4, powers: true },
  lastEnd: { level: 23, might: 23, vigour: 22, spirit: 6, guard: 3, eclipse: true, gear: { ...twins, armour: 'ninth_harness', trinket: 'sea_shell', cloak: 'white_cloak', umbraFitting: 'bell_guard', solaraFitting: 'candle_pommel' }, potions: 4, powers: true },
} satisfies Record<string, Kael>;

export function make(k: Kael): CombatPlayer & { state: GameState } {
  const state = new GameState(); state.data = newGame(); const d = state.data, inventory = new Inventory(state); state.set('swords_stirred'); k.flags?.forEach((f) => state.set(f));
  d.stats.level = k.level; d.stats.attributes = { might: k.might, vigour: k.vigour, spirit: k.spirit, guard: k.guard }; d.stats.energy = 60; d.inventory = { potion: k.potions }; for (const id of Object.values(k.gear)) d.inventory[id] = 2;
  d.equipment = { ...k.gear } as typeof d.equipment; if (k.powers) d.skills = [...BASIC_ABILITIES]; if (k.left) state.set('sword_left', k.left); if (k.eclipse) d.skills.push('eclipse');
  const stats = new PlayerStats(state, inventory); stats.restore(); if (k.eclipse) d.stats.energy = 150; return { state, stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) };
}
export type Plan = (c: CombatManager, can: (id: string) => boolean) => string;
const low = (c: CombatManager, share = 0.35) => c.player.stats.health < c.player.stats.maxHealth * share;
/** Breaks a heavy attack if possible, heals when low, and otherwise hits the weakest enemy as hard as it can. */
export const sensible: Plan = (c, can) => {
  const heavy = c.enemies.some((e) => e.health > 0 && e.intent.heavy), big = can('umbra_strike') ? 'umbra_strike' : can('umbra_whisper') ? 'umbra_whisper' : '';
  if (low(c) && can('potion')) return 'potion'; if (low(c, 0.5) && can('solara_heal')) return 'solara_heal';
  if (heavy) return c.enemies.some((_, i) => c.canBreak(i)) && big ? big : can('solara_shield') ? 'solara_shield' : 'defend';
  return big && c.player.energy.current >= 50 ? big : 'attack';
};
/** Never uses the swords' powers: attacks, and defends against heavy blows. */
export const plain: Plan = (c, can) => (low(c) && can('potion') ? 'potion' : c.enemies.some((e) => e.health > 0 && e.intent.heavy) ? 'defend' : 'attack');
/** Never makes the same attack twice running, because General Thrale remembers. */
const varied: Plan = (c, can) => { const id = sensible(c, can); return id !== c.lastAction || !['attack', 'umbra_strike'].includes(id) ? id : id === 'attack' && can('umbra_strike') ? 'umbra_strike' : id === 'umbra_strike' && !c.enemies[0].intent.heavy ? 'attack' : can('solara_shield') ? 'solara_shield' : 'defend'; };
/** Saves Umbra for the rounds in which the Herald has called Solara. */
const deaf: Plan = (c, can) => { const id = sensible(c, can); if (c.round % 2 === 0 || id !== 'umbra_strike') return id; return c.enemies[0].intent.heavy ? (can('solara_shield') ? 'solara_shield' : 'defend') : 'attack'; };
export const plans: Record<string, Plan> = {
  deaf,
  sensible, varied,
  corin: (c, can) => (low(c) && can('potion') ? 'potion' : ['keepsake', 'umbra_whisper', 'solara_whisper', 'appeal'].find((id) => can(id) && !(id === 'umbra_whisper' && c.enemies[0].health < 40)) ?? 'defend'),
  vigil: (c, can) => (c.enemies[0].intent.heavy && can('solara_shield') ? 'solara_shield' : low(c, 0.6) && can('solara_heal') ? 'solara_heal' : low(c) && can('potion') ? 'potion' : 'defend'),
  wrath: (c, can) => (c.enemies[0].intent.heavy ? (can('umbra_dash') ? 'umbra_dash' : 'defend') : low(c) && can('potion') ? 'potion' : can('umbra_strike') ? 'umbra_strike' : low(c, 0.5) ? 'defend' : 'attack'),
  unity: (c, can) => { const s = c.rule.status!(c), heavy = c.enemies[0].intent.heavy, open = s.startsWith('Exposed'); if (heavy && !open && can('solara_shield')) return 'solara_shield'; if (low(c, 0.4)) return can('potion') ? 'potion' : can('solara_heal') ? 'solara_heal' : 'defend'; if (s.startsWith('The Sun') || open) return can('umbra_strike') ? 'umbra_strike' : open ? 'attack' : 'defend'; return 'defend'; },
};

/** Beats out the fire whenever it is close to burning him, unless the Marshal is about to add to it. */
const firefighter: Plan = (c, can) => { const id = sensible(c, can); return id === 'potion' || c.enemies[0].intent.heavy && c.canBreak(0) && id === 'umbra_strike' ? id : c.rule.meter!.value >= 48 && can('beat') ? 'beat' : id; };

/** Never does the kind of thing that the Archivist has just read about, and tells her something when she has a heavy blow ready that cannot be broken. */
const unread: Plan = (c, can) => {
  const id = sensible(c, can), open = c.rule.status!(c), shut = (what: string) => !open.includes(what), heavy = !!c.enemies[0].intent.heavy && !c.enemies[0].interrupted, hurt = low(c, 0.5);
  if (id === 'potion') return id; const tell = can('tell');
  if (heavy) { if (c.canBreak(0) && can('umbra_strike') && !c.enemies[0].braced) return 'umbra_strike'; if (tell) return 'tell'; if (can('solara_shield') && shut('Solara')) return 'solara_shield'; if (shut('how you defend')) return 'defend'; }
  if (hurt && can('solara_heal') && shut('Solara')) return 'solara_heal';
  if (can('umbra_strike') && shut('Umbra')) return 'umbra_strike'; if (shut('plain steel')) return 'attack'; if (tell) return 'tell';
  return can('solara_shield') && shut('Solara') ? 'solara_shield' : shut('how you defend') ? 'defend' : id;
};

/** With one sword: answers her when a heavy blow is coming that he cannot break, and brings her guard down before he strikes at it. */
const gently: Plan = (c, can) => {
  const id = sensible(c, can), up = c.rule.status!(c).includes('break it'), heavy = !!c.enemies[0].intent.heavy && !c.enemies[0].interrupted; if (id === 'potion') return id;
  if (heavy) { if (can('answer')) return 'answer'; if (can('umbra_strike') && !c.enemies[0].braced) return 'umbra_strike'; if (can('umbra_dash')) return 'umbra_dash'; return can('solara_shield') ? 'solara_shield' : 'defend'; }
  if (low(c, 0.5) && can('solara_heal')) return 'solara_heal'; if (up) return can('umbra_strike') ? 'umbra_strike' : can('solara_shield') ? 'solara_shield' : 'attack';
  return can('umbra_strike') && c.player.energy.current >= 60 ? 'umbra_strike' : can('solara_shield') && c.player.energy.current >= 70 ? 'solara_shield' : 'attack';
};
/** Eclipse whenever there is enough for it, and otherwise as usual. */
const eclipsing: Plan = (c, can) => (low(c) && can('potion') ? 'potion' : can('eclipse') ? 'eclipse' : sensible(c, can));

/** On the stone he only has to last: he defends when a heavy blow is coming, and otherwise thins them out. */
const standing: Plan = (c, can) => { const up = c.enemies.filter((e) => e.health > 0).length, id = eclipsing(c, can); return id === 'attack' && up > 1 && can('solara_shield') ? 'solara_shield' : id; };
/** Lets somebody answer for him when a letter has been written, or when a stroke is coming that he cannot break. */
/** Goes for the leader, and only stops to break a great blow. */
const forward: Plan = (c, can) => (low(c) && can('potion') ? 'potion' : low(c) && can('solara_heal') ? 'solara_heal' : c.enemies.some((_, i) => c.canBreak(i)) && can('umbra_strike') ? 'umbra_strike' : 'attack');
const answered: Plan = (c, can) => { const speak = can('tell') ? 'tell' : 'vouch'; const id = sensible(c, can), stroke = !!c.enemies[0].intent.heavy && !c.enemies[0].interrupted; if (id === 'potion') return id; return can(speak) && c.rule.meter!.value > 0 && (stroke && !(c.canBreak(0) && can('umbra_strike')) || c.rule.meter!.value > 1) ? speak : id; };

/** Before the First King: says a name when a great blow is coming that he cannot break, or when a crowd has gathered. */
const naming: Plan = (c, can) => { const id = sensible(c, can), great = !!c.enemies[0].intent.heavy && !c.enemies[0].interrupted; if (id === 'potion') return id; return can('name') && (great && !(c.canBreak(0) && can('umbra_strike')) || c.rule.meter!.value > 7) ? 'name' : great ? id : eclipsing(c, can); };

/** Whom to hit because of what the enemies are doing together: somebody who can be stopped, or somebody who is not covered. */
const answerTo = (c: CombatManager, id: string): number | undefined => {
  const doing = c.enemies.findIndex((e) => e.health > 0 && e.tactic && !e.tactic.spoiled), t = c.enemies[doing]?.tactic; if (!t) return undefined;
  // Nobody lets go of an enemy who is almost beaten in order to turn another back.
  if (t.kind === 'flank' && c.enemies.some((e, i) => i !== doing && e.health > 0 && e.health < e.maxHealth * 0.5)) return undefined;
  if (t.kind === 'flank' || t.kind === 'withdraw' && id !== 'attack') return doing;
  if (t.kind === 'guard' && id === 'attack') { const open = c.enemies.findIndex((e, i) => e.health > 0 && i !== doing && i !== t.partner); return open < 0 ? undefined : open; }
  return undefined;
};

export interface Result { won: number; cost: number; rounds: number }
/** `cost` is the damage taken as a share of full health, counting only fights that were won. */
export function measure(enemies: string[], kael: Kael, player: Player, difficulty: Difficulty, o: { plan?: Plan; rule?: () => EncounterRule; ally?: Ally; times?: number; /** Hits the healthiest enemy instead of the weakest, to wear them down together. */ even?: boolean; first?: boolean; /** Never strikes the same enemy twice running. */ turns?: boolean; /** Pays no attention to what the enemies do together. */ heedless?: boolean } = {}): Result {
  const [perfect, good] = PLAYERS[player], times = o.times ?? 1500; let won = 0, cost = 0, rounds = 0, seed = 7;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let n = 0; n < times; n++) {
    const p = make(kael), c = new CombatManager(enemies, p, o.rule?.() ?? {}, random, o.ally, () => difficulty); let hurt = 0, last = -1;
    while (c.outcome === 'ongoing' && c.round < 60) {
      const can = (id: string) => c.actions().some((a) => a.id === id && !a.blocked), id = (o.plan ?? sensible)(c, can), heavy = c.enemies.findIndex((_, i) => c.canBreak(i)), weakest = c.enemies.map((e, i) => ({ h: e.health, i })).filter((e) => e.h > 0).sort((a, b) => (o.even ? b.h - a.h : (o.turns ? Number(a.i === last) - Number(b.i === last) : 0) || a.h - b.h))[0].i; const target = heavy >= 0 ? heavy : o.first && c.enemies[0].health > 0 ? 0 : (o.heedless ? undefined : answerTo(c, id)) ?? weakest; if (id === 'attack' || id === 'umbra_strike') last = target;
      const before = c.player.stats.health; let healed = 0;
      for (const e of c.act(id, target, () => { const r = random(); return (r < perfect ? 'perfect' : r < perfect + good ? 'good' : 'ordinary') as Grade; })) if (e.t === 'playerHeal') healed += e.amount;
      hurt += before + healed - c.player.stats.health;
    }
    if (c.outcome === 'victory' || c.outcome === 'saved') { won++; cost += hurt / p.stats.maxHealth; rounds += c.round; }
  }
  return { won: won / times, cost: won ? cost / won : 0, rounds: won ? rounds / won : 0 };
}

const IDONY = ALLIES[0], GUARD = ['guard_crewe', 'guard_stane', 'guard_holt'];
const at: Record<string, keyof typeof KAELS> = { lone_soldier: 'village', field_forsaken: 'village', kings_patrol: 'village', tunnel_dead: 'tunnels' };
export const FIGHTS: { name: string; enemies: string[]; kael: keyof typeof KAELS; plan?: Plan; rule?: () => EncounterRule; ally?: Ally; even?: boolean; first?: boolean; turns?: boolean }[] = [
  { name: 'Corin, saving him', enemies: ['corin'], kael: 'village', plan: plans.corin, rule: () => lostVillagerRule({ startingGrip: 100, hasKeepsake: true }) },
  ...PATROLS.map((p) => ({ name: p.id, enemies: p.members, kael: at[p.id] ?? 'village' as const })),
  { name: 'kings_patrol, level 1', enemies: ['kingsman', 'kingsman'], kael: 'first' }, { name: 'lone_soldier, level 1', enemies: ['forsaken_soldier'], kael: 'first' },
  { name: 'kings_patrol, level 1, no powers', enemies: ['kingsman', 'kingsman'], kael: 'first', plan: plain }, { name: 'tunnel_dead, no powers', enemies: ['forsaken_soldier', 'forsaken_villager'], kael: 'tunnels', plan: plain },
  { name: 'Trial of Light', enemies: ['echo_light'], kael: 'trials', plan: plans.vigil, rule: vigilRule }, { name: 'Trial of Shadow', enemies: ['shade_wrath'], kael: 'trials', plan: plans.wrath, rule: wrathRule }, { name: 'Trial of Unity', enemies: ['guardian'], kael: 'trials', plan: plans.unity, rule: guardianRule },
  ...MOUNTAIN_PATROLS.map((p) => ({ name: p.id, enemies: p.members, kael: p.id.startsWith('vault') ? 'vault' as const : 'mountain' as const })), { name: 'pass_nameless, no powers', enemies: MOUNTAIN_PATROLS[0].members, kael: 'mountain', plan: plain }, { name: 'pass_nameless, ready-made Kael', enemies: MOUNTAIN_PATROLS[0].members, kael: 'readyMade' }, { name: 'pass_nameless, all the gear', enemies: MOUNTAIN_PATROLS[0].members, kael: 'thorough' },
  { name: 'The First Rank', enemies: ['nameless_shieldbearer', 'first_rank', 'nameless_shieldbearer'], kael: 'vault', rule: () => firstRankRule() },
  { name: 'General Thrale', enemies: ['thrale'], kael: 'ending', rule: thraleRule, plan: varied }, { name: 'General Thrale, repeating', enemies: ['thrale'], kael: 'ending', rule: thraleRule },
  { name: 'The vanguard', enemies: ['kings_guard', 'kings_guard', 'kings_guard'], kael: 'ending', ally: { name: 'Jem', power: 10 } },
  { name: 'The King\'s captain', enemies: ['kings_guard', 'kings_captain', 'kings_guard'], kael: 'ending', rule: () => captainRule(), ally: { name: 'Jem', power: 10 } },
  ...CITY_PATROLS.map((p) => ({ name: p.id, enemies: p.members, kael: 'city' as const })),
  { name: 'The wardens, evenly', enemies: ['bell_warden', 'bell_warden'], kael: 'city', rule: wardensRule, even: true }, { name: 'The wardens, one at a time', enemies: ['bell_warden', 'bell_warden'], kael: 'city', rule: wardensRule },
  { name: 'The Herald', enemies: ['herald'], kael: 'cityEnd', rule: heraldRule, plan: deaf }, { name: 'The Herald, not listening', enemies: ['herald'], kael: 'cityEnd', rule: heraldRule },
  ...[...UNDER_PATROLS, ...Object.values(VISITS).flatMap((v) => v.patrols)].flatMap((p) => [undefined, IDONY].map((ally) => ({ name: `${p.id}${ally ? ', with Idony' : ''}`, enemies: p.members, kael: 'under' as const, ally }))),
  ...[false, true].flatMap((told) => [undefined, IDONY].map((ally) => ({ name: `King's guard, ${told ? 'told' : 'kept'}${ally ? ', with Idony' : ''}`, enemies: GUARD, kael: 'underEnd' as const, rule: () => guardRule(told), turns: true, ally }))),
  { name: 'King\'s guard, one at a time', enemies: GUARD, kael: 'underEnd', rule: () => guardRule() },
  ...CAMP_PATROLS.flatMap((p) => [undefined, IDONY].map((ally) => ({ name: `${p.id}${ally ? ', with Idony' : ''}`, enemies: p.members, kael: 'camp' as const, ally }))),
  ...([1, 2, 3] as const).flatMap((night) => FOES[night].flatMap((enemies, i) => [undefined, IDONY].map((ally) => ({ name: `Night ${night}, ${['held well', 'held badly', 'hardly held'][i]}${ally ? ', with Idony' : ''}`, enemies, kael: night < 3 ? 'camp' as const : 'campEnd' as const, rule: () => waveRule(i ? 0.06 : 0.18), ally })))),
  ...[0, 2].flatMap((hands) => [undefined, IDONY, ALLIES[1]].map((ally) => ({ name: `The Marshal, ${hands ? 'with help' : 'without help'}${ally ? `, with ${ally.name}` : ''}`, enemies: ['marshal'], kael: 'campEnd' as const, rule: () => marshalRule(hands), plan: firefighter, ally }))),
  { name: 'The Marshal, ignoring the fire', enemies: ['marshal'], kael: 'campEnd', rule: () => marshalRule(2) },
  ...ARCHIVE_PATROLS.flatMap((p) => [undefined, IDONY].map((ally) => ({ name: `${p.id}${ally ? ', with Idony' : ''}`, enemies: p.members, kael: 'archive' as const, ally }))),
  ...[0, 3].flatMap((tales) => [undefined, IDONY, ALLIES[1]].map((ally) => ({ name: `The Archivist, ${tales ? 'much to tell' : 'little to tell'}${ally ? `, with ${ally.name}` : ''}`, enemies: ['archivist'], kael: 'archiveEnd' as const, rule: () => archivistRule(tales), plan: unread, ally }))),
  { name: 'The Archivist, not listening', enemies: ['archivist'], kael: 'archiveEnd', rule: () => archivistRule(1) },
  ...(['Solara', 'Umbra'] as const).flatMap((gone) => MOOR_PATROLS.flatMap((p) => [undefined, IDONY, ALLIES[1]].map((ally) => ({ name: `${p.id}, without ${gone}${ally ? `, with ${ally.name}` : ''}`, enemies: p.members, kael: `moorNo${gone}` as const, ally })))),
  ...(['Solara', 'Umbra'] as const).flatMap((gone) => [0, 2, 5].map((reasons) => ({ name: `Her sister, ${gone}, ${reasons} reasons`, enemies: [`lost_${gone.toLowerCase()}`], kael: `cutNo${gone}` as const, rule: () => sisterRule(gone.toLowerCase() as 'solara' | 'umbra', reasons), plan: gently }))),
  ...(['Solara', 'Umbra'] as const).map((gone) => ({ name: `Her sister, ${gone}, only hitting her`, enemies: [`lost_${gone.toLowerCase()}`], kael: `cutNo${gone}` as const, rule: () => sisterRule(gone.toLowerCase() as 'solara' | 'umbra', 2), plan: plain })),
  ...[undefined, IDONY].map((ally) => ({ name: `The half-made, with Eclipse${ally ? ', with Idony' : ''}`, enemies: ['half_hewn', 'unfinished', 'half_hewn'], kael: 'together' as const, plan: eclipsing, ally })),
  ...QUIET_PATROLS.flatMap((p) => [undefined, ALLIES.find((a) => a.id === 'edda')!].map((ally) => ({ name: `${p.id}${ally ? ', with Edda' : ''}`, enemies: p.members, kael: 'quiet' as const, plan: eclipsing, ally }))),
  { name: 'The watch on the stone', enemies: ['gate_usher', 'name_taker', 'gate_usher'], kael: 'quiet', rule: () => watchRule(), plan: standing }, { name: 'The watch on the stone, only hitting', enemies: ['gate_usher', 'name_taker', 'gate_usher'], kael: 'quiet', rule: () => watchRule(), plan: plain },
  { name: 'General Thrale again', enemies: ['thrale_again'], kael: 'quiet', rule: thraleRule, plan: varied }, { name: 'General Thrale again, repeating', enemies: ['thrale_again'], kael: 'quiet', rule: thraleRule },
  ...[0, 2, 4].flatMap((n) => [undefined, ALLIES.find((a) => a.id === 'edda')!].map((ally) => ({ name: `The Gatekeeper, ${n} answer for him${ally ? ', with Edda' : ''}`, enemies: ['gatekeeper'], kael: n ? 'gate' as const : 'quiet' as const, rule: () => gatekeeperRule(VOUCHERS.slice(0, n)), plan: answered, ally }))),
  { name: 'The Gatekeeper, saying nothing', enemies: ['gatekeeper'], kael: 'gate', rule: () => gatekeeperRule(VOUCHERS), plan: sensible },
  ...LAST_PATROLS.flatMap((p) => [undefined, IDONY, ALLIES[1]].map((ally) => ({ name: `${p.id}${ally ? `, with ${ally.name}` : ''}`, enemies: p.members, kael: 'last' as const, plan: eclipsing, ally }))),
  ...[undefined, IDONY].map((ally) => ({ name: `Sir Emeric${ally ? ', with Idony' : ''}`, enemies: ['knight_before'], kael: 'last' as const, rule: knightRule, ally })), { name: 'Sir Emeric, only hitting', enemies: ['knight_before'], kael: 'last', rule: knightRule, plan: forward },
  ...[3, 5, 7].flatMap((n) => [false, true].map((minnow) => ({ name: `The First King, ${n} friends${minnow ? ', another name' : ''}`, enemies: ['first_king'], kael: 'lastEnd' as const, rule: () => firstKingRule(n, minnow), plan: naming }))), { name: 'The First King, saying nothing', enemies: ['first_king'], kael: 'lastEnd', rule: () => firstKingRule(5), plan: sensible },
  ...FALLEN_PATROLS.flatMap((p) => [undefined, IDONY, ALLIES[1]].map((ally) => ({ name: `${p.id}${ally ? `, with ${ally.name}` : ''}`, enemies: p.members, kael: 'fallen' as const, plan: eclipsing, ally }))),
  ...[['long_dead', 'bell_watchman'], ['household_guard', 'long_dead']].flatMap((enemies) => [undefined, IDONY].map((ally) => ({ name: `fk_dawn, ${enemies.join(' and ')}${ally ? ', with Idony' : ''}`, enemies, kael: 'fallen' as const, plan: eclipsing, ally }))),
  ...[undefined, IDONY].map((ally) => ({ name: `Halvard and his guards${ally ? ', with Idony' : ''}`, enemies: ['old_king', 'household_guard', 'household_guard'], kael: 'fallen' as const, rule: oldKingRule, plan: eclipsing, ally })),
  { name: 'Halvard and his guards, without Eclipse', enemies: ['old_king', 'household_guard', 'household_guard'], kael: 'fallen', rule: oldKingRule, plan: forward, first: true },
  ...[2, 4, 7].flatMap((n) => [undefined, IDONY, ALLIES[1]].map((ally) => ({ name: `The Fallen King, ${n} things to tell him${ally ? `, with ${ally.name}` : ''}`, enemies: ['fallen_king'], kael: n > 2 ? 'fallenEnd' as const : 'fallen' as const, rule: () => fallenKingRule(['lamp', 'nursery', 'collar', 'truth', 'annis', 'guard', 'hand'].slice(0, n)), plan: answered, ally }))),
  { name: 'The Fallen King, saying nothing', enemies: ['fallen_king'], kael: 'fallenEnd', rule: () => fallenKingRule(), plan: sensible },
];
