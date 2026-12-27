/** Applies story effects and remembers the decisions the player has made. */
import type { GameState } from '../game/GameState';
import type { Inventory } from '../inventory/Inventory';
import type { PlayerStats } from '../player/PlayerStats';
import { ITEMS } from '../data/items';
import { countDeeds, knownFor } from './Reputation';
import type { Manner } from '../data/reputation';
import type { Condition, Effect } from './Script';

export class ConsequenceManager {
  /** Short message at the side of the screen. */
  onNotice: (text: string, kind: 'item' | 'story' | 'level') => void = () => {};
  onRun: (action: string) => void = () => {};
  constructor(private readonly state: GameState, private readonly inventory: Inventory, private readonly stats: PlayerStats) {}

  allowed(conditions: Condition[] | undefined): boolean {
    return (conditions ?? []).every((c) => 'flag' in c ? this.state.has(c.flag) && (!c.is || this.state.data.flags[c.flag] === c.is) : 'notFlag' in c ? !this.state.has(c.notFlag) : 'gold' in c ? this.inventory.gold >= c.gold : 'known' in c ? knownFor(this.deeds) === c.known : 'notKnown' in c ? knownFor(this.deeds) !== c.notKnown : this.inventory.has(c.item, c.count));
  }
  /** How often Kael has shown mercy, spread fear or lied. */
  get deeds(): Record<Manner, number> { return countDeeds((c) => this.allowed(c)); }

  apply(effects: Effect[] | undefined): void {
    for (const e of effects ?? []) {
      if ('set' in e) this.state.set(e.set, e.to ?? true);
      else if ('add' in e) this.state.set(e.add, this.state.num(e.add) + e.by);
      else if ('give' in e) { this.inventory.add(e.give, e.count); this.onNotice(`${ITEMS[e.give].name}${(e.count ?? 1) > 1 ? ` ×${e.count}` : ''}`, 'item'); }
      else if ('take' in e) { this.inventory.remove(e.take, e.count); this.onNotice(`Gave ${ITEMS[e.take].name}`, 'item'); }
      else if ('gold' in e) { this.inventory.addGold(e.gold); this.onNotice(e.gold < 0 ? `Spent ${-e.gold} gold` : `${e.gold} gold`, 'item'); }
      else if ('heal' in e) this.stats.heal(e.heal);
      else if ('xp' in e) { this.stats.addXp(e.xp); this.onNotice(`+${e.xp} experience`, 'story'); }
      else if ('decision' in e) this.record(e.decision, e.text);
      else if ('say' in e) this.onNotice(e.say, 'story');
      else this.onRun(e.run);
    }
  }

  record(id: string, text: string): void {
    const list = this.state.data.decisions, old = list.find((d) => d.id === id);
    if (old) old.text = text; else list.push({ id, text });
  }
}
