/**
 * The second hero's numbers. She shares the level, the attributes, the bag and the equipment with Kael, and has her own health
 * and her own Spirit Energy. The classes of the one-player game do all the work: they are only given a saved game in which
 * those two numbers are hers.
 */
import type { CombatPlayer } from '../../combat/CombatManager';
import { ABILITIES } from '../../data/abilities';
import type { GameState, SaveData } from '../../game/GameState';
import type { Inventory } from '../../inventory/Inventory';
import { SpiritEnergy } from '../../magic/SpiritEnergy';
import { TwinSouls } from '../../magic/TwinSouls';
import { PlayerStats } from '../../player/PlayerStats';
import type { TwinSave } from './Messages';

/** The powers of one hero: those of their own sword, lent or learned like Kael's. */
class OneSword extends TwinSouls {
  constructor(state: GameState, private readonly all: TwinSouls, private readonly sword: 'solara' | 'umbra') { super(state); }
  override canUse(id: string): boolean { return ABILITIES[id]?.sword === this.sword && this.all.canUse(id); }
  override lend(ids: string[]): void { this.all.lend(ids); }
  override endLoan(): void { this.all.endLoan(); }
}

/** The state as the second hero sees it: everything is Kael's, except health and energy. */
function through(state: GameState): GameState {
  const hers = () => (state.data as TwinSave).second!, stats = Object.defineProperties({}, Object.fromEntries(['level', 'xp', 'attributePoints', 'attributes', 'health', 'energy'].map((key) => [key, key === 'health' || key === 'energy'
    ? { get: () => hers()[key], set: (v: number) => { hers()[key] = v; } }
    : { get: () => state.data.stats[key as 'level'], set: (v: number) => { state.data.stats[key as 'level'] = v; } }]))) as SaveData['stats'];
  const data = new Proxy({} as SaveData, { get: (_t, key) => (key === 'stats' ? stats : state.data[key as keyof SaveData]), set: (_t, key, v) => { (state.data as unknown as Record<PropertyKey, unknown>)[key] = v; return true; } });
  return new Proxy(state, { get: (t, key) => { if (key === 'data') return data; const v = Reflect.get(t, key, t) as unknown; return typeof v === 'function' ? (v as () => unknown).bind(t) : v; } });
}

/** Full health and a little energy, for a story that begins. */
export function newSecond(state: GameState, inventory: Inventory): void {
  const d = state.data as TwinSave, { x, y, z, yaw } = d.player; d.second = { health: new PlayerStats(state, inventory).maxHealth, energy: d.stats.energy, x: x + Math.cos(yaw) * 1.4, y, z: z - Math.sin(yaw) * 1.4, yaw };
}
/** Umbra is a player here, so she is never the sword that goes away. Turns a saved game round in which she was. */
export function umbraStays(d: SaveData): void {
  d.flags.umbra_walks = true; if (d.flags.sword_was === 'umbra') d.flags.sword_was = 'solara'; if (d.flags.sword_left !== 'umbra') return;
  d.flags.sword_left = 'solara'; delete d.inventory.solara; Object.assign(d.inventory, { umbra: 1, still_sword: 1 }); Object.assign(d.equipment, { mainHand: 'umbra', offHand: 'still_sword' });
}
/** Both heroes, ready for the rules. `all` has every power, whoever may use it. */
export function twoHeroes(state: GameState, inventory: Inventory, all: TwinSouls, kael: Pick<CombatPlayer, 'stats' | 'energy'>): [CombatPlayer, CombatPlayer] {
  const hers = through(state);
  return [{ ...kael, inventory, souls: new OneSword(state, all, 'solara') }, { stats: new PlayerStats(hers, inventory), energy: new SpiritEnergy(hers, inventory), inventory, souls: new OneSword(state, all, 'umbra') }];
}
