/** Kael's numbers: health, level, attributes, and the values worked out from them. */
import type { Attribute, GameState } from '../game/GameState';
import type { Inventory } from '../inventory/Inventory';
import { PLAYER } from '../data/balance';
import { ITEMS } from '../data/items';

export const ATTRIBUTE_INFO: Record<Attribute, { name: string; effect: string }> = {
  might: { name: 'Might', effect: `+${PLAYER.attackPerMight} attack` },
  vigour: { name: 'Vigour', effect: `+${PLAYER.healthPerVigour} maximum health` },
  spirit: { name: 'Spirit', effect: 'stronger Solara and Umbra abilities' },
  guard: { name: 'Guard', effect: '-1 damage from every hit' },
};

export class PlayerStats {
  onLevelUp: (level: number) => void = () => {};
  constructor(private readonly state: GameState, private readonly inventory: Inventory) {}

  private get s() { return this.state.data.stats; }
  get level(): number { return this.s.level; }
  get xp(): number { return this.s.xp; }
  get xpNeeded(): number { return PLAYER.xpForLevel(this.s.level); }
  /** Never more than he can have, for instance after he takes off a harness that gave him some. */
  get health(): number { return Math.min(this.s.health, this.maxHealth); }
  get attributes() { return this.s.attributes; }
  get attributePoints(): number { return this.s.attributePoints; }

  get maxHealth(): number {
    return PLAYER.baseHealth + this.s.attributes.vigour * PLAYER.healthPerVigour
      + (this.s.level - 1) * PLAYER.healthPerLevel + this.inventory.bonus('maxHealth') + (this.state.has('shrine_blessed') ? 10 : 0);
  }
  get attack(): number {
    return PLAYER.baseAttack + this.s.attributes.might * PLAYER.attackPerMight + this.inventory.bonus('attack')
      + (this.state.has('blades_sharpened') ? 3 : 0);
  }
  get armour(): number { return this.s.attributes.guard + this.inventory.bonus('armour'); }
  /** Extra strength for magical abilities. */
  get spiritPower(): number { return this.s.attributes.spirit * 2; }

  heal(amount: number): number {
    const before = this.s.health;
    this.s.health = Math.min(this.maxHealth, before + Math.round(amount));
    return this.s.health - before;
  }
  damage(amount: number): void { this.s.health = Math.max(0, this.s.health - Math.round(amount)); }
  restore(): void { this.s.health = this.maxHealth; }
  /** Call after changing equipment, because maximum health may have dropped. */
  clampHealth(): void { this.s.health = Math.min(this.s.health, this.maxHealth); }

  addXp(amount: number): void {
    this.s.xp += amount;
    while (this.s.xp >= this.xpNeeded) {
      this.s.xp -= this.xpNeeded;
      this.s.level += 1;
      this.s.attributePoints += PLAYER.attributePointsPerLevel;
      this.s.health = this.maxHealth;
      this.onLevelUp(this.s.level);
    }
  }

  spendPoint(attribute: Attribute): boolean {
    if (this.s.attributePoints <= 0) return false;
    this.s.attributePoints -= 1;
    this.s.attributes[attribute] += 1;
    if (attribute === 'vigour') this.s.health += PLAYER.healthPerVigour;
    return true;
  }

  /** Uses a healing item. Returns the health restored, or null when it cannot be used. */
  consume(itemId: string): number | null {
    const heal = ITEMS[itemId]?.heal;
    if (!heal || this.health >= this.maxHealth || !this.inventory.remove(itemId)) return null;
    return this.heal(heal);
  }
}
