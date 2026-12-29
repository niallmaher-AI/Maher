/** What Kael carries and wears. Item definitions live in data/items.ts; this only tracks quantities. */
import type { GameState } from '../game/GameState';
import { ITEMS, type EquipSlot, type ItemDef } from '../data/items';

export class Inventory {
  constructor(private readonly state: GameState) {}

  private get bag() { return this.state.data.inventory; }
  get equipment() { return this.state.data.equipment; }
  get gold(): number { return this.state.data.gold; }

  count(id: string): number { return this.bag[id] ?? 0; }
  has(id: string, quantity = 1): boolean { return this.count(id) >= quantity; }
  entries(): { item: ItemDef; quantity: number }[] {
    return Object.entries(this.bag).filter(([id, n]) => n > 0 && ITEMS[id]).map(([id, quantity]) => ({ item: ITEMS[id], quantity }));
  }

  add(id: string, quantity = 1): void {
    if (!ITEMS[id]) throw new Error(`Unknown item "${id}"`);
    this.bag[id] = this.count(id) + quantity;
  }
  addGold(amount: number): void { this.state.data.gold += amount; }

  remove(id: string, quantity = 1): boolean {
    if (!this.has(id, quantity)) return false;
    this.bag[id] -= quantity;
    if (this.bag[id] === 0) delete this.bag[id];
    // An item that is no longer carried cannot stay equipped.
    for (const slot of Object.keys(this.equipment) as EquipSlot[]) {
      if (this.equipment[slot] === id && this.equippedCount(id) > this.count(id)) delete this.equipment[slot];
    }
    return true;
  }

  equippedCount(id: string): number { return Object.values(this.equipment).filter((e) => e === id).length; }

  equip(id: string): boolean {
    const item = ITEMS[id];
    if (!item?.slots || !this.has(id)) return false;
    // Prefer an empty suitable slot, otherwise swap out the first one.
    const slot = item.slots.find((s) => !this.equipment[s]) ?? item.slots[0];
    if (this.equipment[slot] !== id && this.equippedCount(id) >= this.count(id)) return false;
    this.equipment[slot] = id;
    return true;
  }

  unequip(slot: EquipSlot): void { delete this.equipment[slot]; }

  /** Sum of one bonus over everything worn, for example bonus('armour'). */
  bonus(stat: 'attack' | 'armour' | 'maxHealth' | 'maxEnergy'): number {
    return Object.values(this.equipment).reduce((sum, id) => sum + (id ? ITEMS[id]?.[stat] ?? 0 : 0), 0);
  }
}
