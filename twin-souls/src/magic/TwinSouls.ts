/** Decides which sword abilities Kael can use, and runs them. */
import type { GameState } from '../game/GameState';
import type { AbilityContext } from '../combat/CombatTurn';
import { ABILITIES, BASIC_ABILITIES, type AbilityDef } from '../data/abilities';
import { eclipse } from './Eclipse';
import { SOLARA_EFFECTS } from './Solara';
import { UMBRA_EFFECTS } from './Umbra';

export class TwinSouls {
  /** Abilities on loan for the current trial stage. Not saved: the trial lends them again on a retry. */
  private lent = new Set<string>();
  constructor(private readonly state: GameState) {}

  get awakened(): boolean { return this.state.has('swords_stirred'); }
  isUnlocked(id: string): boolean { return this.state.data.skills.includes(id); }
  /** From the end of Chapter Six one of the swords is only a sword, and her powers have gone with her. */
  private gone(id: string): boolean { return ABILITIES[id]?.sword === this.state.data.flags.sword_left; }
  canUse(id: string): boolean { return !this.gone(id) && (this.isUnlocked(id) || this.lent.has(id)); }

  lend(ids: string[]): void { this.lent = new Set(ids); }
  endLoan(): void { this.lent.clear(); }

  /** Both swords at once: only when there are two of them, and they have made it up. */
  get together(): boolean { return this.isUnlocked('eclipse') && !this.state.has('sword_left'); }

  /** The trial's reward. The Eclipse is deliberately not in this list: see story/MoorFinale.ts. */
  unlockBasics(): void {
    for (const id of BASIC_ABILITIES) if (!this.isUnlocked(id)) this.state.data.skills.push(id);
  }

  /** Abilities to offer in a fight: the basic ones once available, otherwise the weak early whispers. */
  forCombat(): AbilityDef[] {
    const basics = BASIC_ABILITIES.filter((id) => this.canUse(id)).map((id) => ABILITIES[id]);
    if (basics.length) return basics;
    return this.awakened ? [ABILITIES.solara_whisper, ABILITIES.umbra_whisper] : [];
  }

  perform(id: string, context: AbilityContext): void {
    const effect = id === 'eclipse' ? eclipse : SOLARA_EFFECTS[id] ?? UMBRA_EFFECTS[id];
    if (!effect) throw new Error(`Ability "${id}" has no effect. Is it still locked?`);
    effect(context);
  }
}
