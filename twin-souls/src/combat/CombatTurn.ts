/**
 * The vocabulary shared by the combat RULES (CombatManager) and the combat PRESENTATION (CombatStage, CombatUI).
 * The rules produce a list of CombatEvents; the presentation plays them back one at a time. Because the rules never
 * touch 3D code, whole fights can be simulated in a unit test.
 */
import type { Grade } from '../data/balance';
import type { EnemyDef, EnemyMove, TacticId } from '../data/enemies';
import type { Tactic } from './Tactics';

export type Outcome = 'ongoing' | 'victory' | 'defeat' | 'saved';

export interface Fighter {
  def: EnemyDef;
  health: number;
  maxHealth: number;
  /** What it will do on its next turn. The player can see this. */
  intent: EnemyMove;
  turnsTaken: number;
  /** What Kael has done to the heavy attack it is preparing: 'broken' costs it the turn, 'weakened' halves the blow. */
  interrupted?: 'broken' | 'weakened';
  /** It has had a heavy attack broken, and will not be caught like that again (see `learns` in balance.ts). */
  braced?: boolean;
  /** Its part in something that the group is doing together. */
  tactic?: Tactic;
  /** Has stepped back once already, and will not again. */
  withdrew?: boolean;
  /** Which hero it is going for. Always 0 in the one-player game. */
  target: number;
}

export interface ActionView {
  id: string;
  label: string;
  hint: string;
  cost: number;
  group: 'steel' | 'solara' | 'umbra' | 'eclipse' | 'item' | 'speak' | 'locked';
  needsTarget: boolean;
  /** Reason the action cannot be used right now, or undefined if it can. */
  blocked?: string;
}

export type CombatEvent =
  | { t: 'text'; text: string }
  /** `timed` events are questions as well: the presentation answers with how well the player timed the key. */
  | { t: 'player'; anim: 'attack' | 'solara' | 'umbra' | 'eclipse' | 'dash' | 'defend' | 'item' | 'speak'; target?: number; timed?: boolean }
  /** Someone fighting beside Kael: strikes, sees to his wounds, or steps in front of a heavy blow. */
  | { t: 'ally'; anim: 'strike' | 'tend' | 'cover'; target?: number }
  | { t: 'enemy'; enemy: number; heavy: boolean; timed?: boolean; /** Which blow of the move this is, from 1, and how many there are. */ blow: number; of: number }
  | { t: 'enemyHurt'; enemy: number; amount: number; health: number; kind: 'steel' | 'light' | 'shadow'; weak: boolean; /** Somebody took part of the blow for it. */ covered?: boolean }
  | { t: 'playerHurt'; amount: number; health: number; result: 'hit' | 'blocked' | 'shielded' | 'evaded'; grade: Grade }
  | { t: 'playerHeal'; amount: number; health: number }
  | { t: 'energy'; energy: number }
  | { t: 'meter'; value: number }
  | { t: 'ward'; ward: 'sun' | 'moon'; up: boolean }
  | { t: 'interrupted'; enemy: number; how: 'broken' | 'weakened' }
  /** Kael has found the answer to what the group was doing. */
  | { t: 'spoiled'; enemy: number; what: TacticId }
  | { t: 'enemyHeals'; enemy: number; amount: number; health: number }
  | { t: 'enemyDown'; enemy: number }
  /** Someone who had fallen gets up again. */
  | { t: 'enemyRises'; enemy: number; health: number }
  | { t: 'intents' }
  | { t: 'end'; outcome: Outcome };

/** A second bar shown in special fights, such as the curse's grip on Corin. */
export interface Meter { label: string; value: number; max: number }

/** What an ability can do to a fight. Implemented by CombatManager, used by Solara.ts and Umbra.ts. */
export interface AbilityContext {
  readonly target: number;
  readonly spiritPower: number;
  /** Everybody still standing, except the target. */
  others(): number[];
  strike(target: number, power: number, kind: 'steel' | 'light' | 'shadow', ignoresArmour?: boolean): void;
  heal(amount: number): void;
  raiseShield(reduction: number): void;
  prepareDash(bonus: number): void;
  say(text: string): void;
}
