/**
 * The single reserve of Spirit Energy shared by Solara and Umbra.
 *
 * It rewards good timing: every rule is in this class and every number is in data/balance.ts (SPIRIT_ENERGY). Combat only
 * says what happened and how well it was timed, such as gain('hit', 'perfect'); it never decides amounts.
 */
import type { GameState } from '../game/GameState';
import type { Inventory } from '../inventory/Inventory';
import { PLAYER, SPIRIT_ENERGY, type EnergySource, type Grade } from '../data/balance';

export class SpiritEnergy {
  constructor(private readonly state: GameState, private readonly inventory: Inventory, private readonly config = SPIRIT_ENERGY) {}

  get current(): number { return this.state.data.stats.energy; }
  get max(): number {
    return this.config.baseMax + this.state.data.stats.attributes.spirit * PLAYER.energyPerSpirit + this.inventory.bonus('maxEnergy');
  }

  canAfford(cost: number): boolean { return this.current >= cost; }
  spend(cost: number): boolean {
    if (!this.canAfford(cost)) return false;
    this.set(this.current - cost);
    return true;
  }

  /** Returns how much was really gained, which is less than the rule's amount when nearly full. */
  gain(source: EnergySource, grade: Grade = 'ordinary'): number { return this.add(this.config.gains[source][grade]); }
  startOfTurn(): number { return this.add(this.config.perTurn); }
  whileExploring(seconds: number): void {
    const cap = this.max * this.config.exploreCap;
    if (this.current < cap) this.set(Math.min(cap, this.current + this.config.exploringPerSecond * seconds));
  }
  fill(): void { this.set(this.max); }

  private add(amount: number): number {
    const before = this.current;
    this.set(before + amount);
    return this.current - before;
  }
  private set(value: number): void { this.state.data.stats.energy = Math.max(0, Math.min(this.max, value)); }
}
