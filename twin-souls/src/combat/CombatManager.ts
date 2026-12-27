/**
 * The rules of turn-based combat. turn() plays Kael's action and then every enemy's reply, one event at a time. There is
 * no 3D or UI in this file.
 *
 * turn() is a GENERATOR: a function that can stop half way, hand something out with `yield`, and carry on when it gets an
 * answer. When a blow is about to land it hands out a `timed` event and waits to be told how well the player timed the
 * key. The rules never ask where the answer came from, so a test can answer at once and the game can wait for a person.
 */
import { ABILITIES } from '../data/abilities';
import { DIFFICULTY, PLAYER, TIMING, WEAKENED, type Difficulty, type DifficultyDef, type Grade } from '../data/balance';
import type { Ally } from '../data/allies';
import { ENEMIES, type TacticId } from '../data/enemies';
import { ITEMS } from '../data/items';
import type { Inventory } from '../inventory/Inventory';
import { SHIELD_BURN } from '../magic/Solara';
import type { SpiritEnergy } from '../magic/SpiritEnergy';
import type { TwinSouls } from '../magic/TwinSouls';
import type { PlayerStats } from '../player/PlayerStats';
import type { AbilityContext, ActionView, CombatEvent, Fighter, Outcome } from './CombatTurn';
import { chooseMove } from './EnemyAI';
import type { EncounterRule } from './EncounterRules';
import { planRound, TACTICS, type Target } from './Tactics';

export interface CombatPlayer { stats: PlayerStats; energy: SpiritEnergy; inventory: Inventory; souls: TwinSouls }

/** One line of guidance when the group is up to something. */
const ADVICE: Record<TacticId, string> = {
  flank: 'One of them is working round to your side. Hit it, or time your block.', guard: 'One is covering another. Use a sword\'s power, or fight somebody else.',
  withdraw: 'One has stepped back to recover. A sword\'s power, or a perfect strike, will stop it.', together: 'Two of them will strike as a pair. Block the first blow well.',
};

export class CombatManager {
  readonly enemies: Fighter[];
  outcome: Outcome = 'ongoing';
  round = 1;

  // Temporary effects on Kael. Each lasts until his next turn, except the strike bonus.
  protected defending = false;
  protected shield = 0;
  protected evading = false;
  protected strikeBonus = 0;
  /** True while Kael is acting. Light thrown back by the Dawn Shield comes too late to break the blow that struck it. */
  protected kaelActs = false;

  protected events: CombatEvent[] = [];
  protected currentAction = '';
  /** What Kael chose this turn, for rules that remember it. */
  get lastAction(): string { return this.currentAction; }
  /** True while Kael himself is striking, and false when light is thrown back at an attacker. */
  get striking(): boolean { return this.kaelActs; }
  /** True while an ally is striking, for rules about how Kael himself fights. */
  allyActs = false;
  /** The share of the next heavy blow that an ally will take, and the rounds from which each of their two helps is ready again. */
  protected cover = 0; protected tendFrom = 1; protected coverFrom = 1;
  /** Multiplies what an enemy's blows do. A rule may change it during a fight. */
  readonly power: number[] = [];
  /** How well Kael's current blow was timed. */
  strikeGrade: Grade = 'ordinary';

  constructor(enemyIds: string[], public player: CombatPlayer, readonly rule: EncounterRule = {}, protected readonly random: () => number = Math.random,
    /** A companion fighting beside Kael. */ readonly ally?: Ally,
    /** Asked for each blow, so that a change in Settings counts at once. */ protected readonly difficulty: () => Difficulty = () => 'normal') {
    this.enemies = enemyIds.map((id) => {
      const def = ENEMIES[id];
      if (!def) throw new Error(`Unknown enemy "${id}"`);
      const health = Math.round(def.health * DIFFICULTY[difficulty()].enemyHealth);
      return { def, health, maxHealth: health, turnsTaken: 0, intent: chooseMove(def, 0, null, random), target: 0 };
    });
    rule.begin?.(this);
  }

  alive(index: number): boolean { return !!this.enemies[index] && this.enemies[index].health > 0; }

  /** Everything the player could choose this turn, including why something is unavailable. */
  actions(): ActionView[] {
    const { inventory, energy, souls, stats } = this.player;
    const list: ActionView[] = [
      { id: 'attack', label: 'Sword Attack', hint: `Strike for about ${stats.attack} damage. Time the key ({jump}) for up to 40% more, and more Spirit Energy.`, cost: 0, group: 'steel', needsTarget: true },
      { id: 'defend', label: 'Defend', hint: 'Take 65% less damage and build Spirit Energy. Time the key ({jump}) as each blow lands to block even more.', cost: 0, group: 'steel', needsTarget: false },
    ];
    for (const a of souls.forCombat()) {
      list.push({ id: a.id, label: a.name, hint: a.description, cost: a.cost, group: a.sword === 'umbra' ? 'umbra' : 'solara', needsTarget: a.needsTarget,
        blocked: energy.canAfford(a.cost) ? undefined : 'Not enough Spirit Energy' });
    }
    list.push(...(this.rule.actions?.(this) ?? []));
    const potions = inventory.count('potion');
    list.push({ id: 'potion', label: `Healing Potion (${potions})`, hint: ITEMS.potion.description, cost: 0, group: 'item', needsTarget: false,
      blocked: potions === 0 ? 'No potions left' : stats.health >= stats.maxHealth ? 'Already at full health' : undefined });
    if (souls.awakened) {
      const e = ABILITIES.eclipse, ready = souls.together;
      list.push({ id: e.id, label: e.name, hint: ready ? e.description : 'Both souls in a single blow. They do not trust one another enough yet.', cost: e.cost, group: ready ? 'eclipse' : 'locked', needsTarget: ready,
        blocked: !ready ? 'Locked until a later chapter' : energy.canAfford(e.cost) ? undefined : 'Not enough Spirit Energy' });
    }
    return list;
  }

  /** Plays a whole turn at once, answering every timed blow with `timing`. For tests, which have no player to wait for. */
  act(actionId: string, target = 0, timing: Grade | ((e: CombatEvent) => Grade) = 'ordinary'): CombatEvent[] {
    const list: CombatEvent[] = [], turn = this.turn(actionId, target);
    for (let step = turn.next(); !step.done;) {
      const e = step.value; list.push(e);
      step = turn.next('timed' in e && e.timed ? typeof timing === 'string' ? timing : timing(e) : undefined);
    }
    return list;
  }

  /** Hands out everything that has happened since the last time. */
  protected *flush(): Generator<CombatEvent, void, Grade | undefined> { const list = this.events; this.events = []; for (const e of list) yield e; }
  /** Hands out a blow that is about to land, and returns how well the player timed the key. */
  protected *ask(event: CombatEvent): Generator<CombatEvent, Grade, Grade | undefined> { yield* this.flush(); return (yield event) ?? 'ordinary'; }

  *turn(actionId: string, target = 0): Generator<CombatEvent, void, Grade | undefined> {
    if (this.outcome !== 'ongoing') return;
    const action = this.actions().find((a) => a.id === actionId);
    if (!action || action.blocked) return;
    if (!this.alive(target)) target = this.enemies.findIndex((e) => e.health > 0);

    this.events = [];
    this.currentAction = actionId;
    this.defending = false; this.shield = 0; this.evading = false; this.strikeGrade = 'ordinary'; this.cover = 0;

    this.kaelActs = true; yield* this.playerTurn(action, target); this.kaelActs = false;
    this.checkEnd();
    if (this.outcome === 'ongoing') this.allyTurn();
    if (this.outcome === 'ongoing') yield* this.enemyTurns();
    if (this.outcome === 'ongoing') {
      this.rule.endOfRound?.(this);
      this.checkEnd();
    }
    if (this.outcome === 'ongoing') {
      this.round += 1;
      if (this.player.energy.startOfTurn()) this.emitEnergy();
      this.push({ t: 'intents' });
    } else {
      this.push({ t: 'end', outcome: this.outcome });
    }
    yield* this.flush();
  }

  protected *playerTurn(action: ActionView, target: number): Generator<CombatEvent, void, Grade | undefined> {
    const { stats, energy, inventory, souls } = this.player;
    if (this.rule.perform?.(this, action.id, target)) return;

    if (action.id === 'attack') {
      this.strikeGrade = yield* this.ask({ t: 'player', anim: 'attack', target, timed: true });
      const dealt = this.strike(target, stats.attack, 'steel');
      if (dealt > 0) { energy.gain('hit', this.strikeGrade); this.emitEnergy(); }
    } else if (action.id === 'defend') {
      this.push({ t: 'player', anim: 'defend' });
      this.say('Kael crosses his blades and waits.');
      this.defending = true;
    } else if (action.id === 'potion') {
      inventory.remove('potion');
      this.push({ t: 'player', anim: 'item' });
      this.heal(ITEMS.potion.heal ?? 0);
    } else {
      const ability = ABILITIES[action.id];
      energy.spend(ability.cost);
      this.emitEnergy();
      const anim = action.id === 'umbra_dash' ? 'dash' as const : ability.sword === 'both' ? 'eclipse' as const : ability.sword === 'umbra' ? 'umbra' as const : 'solara' as const;
      // Only a blow with a sword can be timed. Light and footwork are not swung at anyone.
      if (anim === 'umbra' || anim === 'eclipse') this.strikeGrade = yield* this.ask({ t: 'player', anim, target, timed: true });
      else this.push({ t: 'player', anim, target: ability.needsTarget ? target : undefined });
      const context: AbilityContext = {
        target, spiritPower: stats.spiritPower, others: () => this.enemies.flatMap((e, i) => (e.health > 0 && i !== target ? [i] : [])),
        strike: (t, power, kind, ignore) => { this.strike(t, power, kind, ignore); },
        heal: (amount) => this.heal(amount),
        raiseShield: (reduction) => { this.shield = reduction; },
        prepareDash: (bonus) => { this.evading = true; this.strikeBonus = bonus; },
        say: (text) => this.say(text),
      };
      souls.perform(action.id, context);
      this.rule.afterAbility?.(this, action.id);
    }
  }

  /** Can the heavy attack this enemy is preparing be broken? */
  canBreak(index: number): boolean { const e = this.enemies[index]; return this.rule.breakable !== false && !!e && e.health > 0 && !!e.intent.heavy && !e.interrupted; }
  /** One line of guidance for an ordinary fight. */
  advice(): string {
    const coming = this.enemies.filter((_, i) => this.canBreak(i)), busy = this.enemies.find((e) => e.health > 0 && e.tactic && !e.tactic.spoiled)?.tactic;
    if (!coming.length && busy) return ADVICE[busy.kind];
    if (!coming.length) return this.furious ? 'One has fallen, and whoever is left fights harder.' : '';
    if (coming.every((e) => e.braced)) return 'It has learned, and braced itself. A sword\'s power will only weaken this. Defend, or avoid it.';
    return this.player.souls.forCombat().some((a) => a.needsTarget) ? 'A heavy attack is coming. A sword\'s power breaks it, and a perfect strike weakens it.' : 'A heavy attack is coming. A perfectly timed strike will weaken it.';
  }
  /**
   * BREAKING A HEAVY ATTACK. Kael sees it coming, so he can plan: striking with either sword's power costs energy and stops
   * it, a perfect plain strike costs nothing and halves it, and blocking it instead earns energy. Where enemies learn, each
   * can be broken only once. After that it is braced: a power halves the blow, and plain steel does nothing to it.
   */
  /** For a rule in which breaking one spoils it for the others. */
  throwOff(index: number): void { const e = this.enemies[index]; if (e.health <= 0 || !e.intent.heavy || e.interrupted) return; e.interrupted = 'weakened'; this.push({ t: 'interrupted', enemy: index, how: 'weakened' }); }
  protected interrupt(target: number, kind: 'steel' | 'light' | 'shadow'): void {
    if (!this.kaelActs || !this.canBreak(target) || (kind === 'steel' && this.strikeGrade !== 'perfect')) return;
    const enemy = this.enemies[target]; if (enemy.braced && kind === 'steel') return;
    const how = kind === 'steel' || enemy.braced ? 'weakened' : 'broken';
    enemy.interrupted = how; if (how === 'broken' && this.rules.learns) enemy.braced = true;
    this.push({ t: 'interrupted', enemy: target, how });
    if (how === 'broken' && enemy.braced) this.say(`${enemy.def.name} will not be caught like that again.`);
  }

  protected get rules(): DifficultyDef { return DIFFICULTY[this.difficulty()]; }
  /** One of a group has fallen, and the rest are fighting harder for it. */
  get furious(): boolean { return this.rule.fury !== false && this.rules.fury > 1 && this.enemies.some((e) => e.health <= 0) && this.enemies.some((e) => e.health > 0); }

  protected allyTurn(): void {
    const { ally, player: { stats } } = this; if (!ally) return;
    const { tends, covers } = ally;
    if (tends && this.round >= this.tendFrom && stats.health < stats.maxHealth * tends.below) {
      this.tendFrom = this.round + tends.every; this.push({ t: 'ally', anim: 'tend' }); this.say(tends.says); this.heal(tends.heals); return;
    }
    if (covers && this.round >= this.coverFrom && this.enemies.some((e) => e.health > 0 && e.intent.heavy && !e.interrupted)) {
      this.coverFrom = this.round + covers.every; this.cover = covers.share; this.push({ t: 'ally', anim: 'cover' }); this.say(covers.says); return;
    }
    // Whoever is closest to falling. The first of them, if they are equal.
    const target = this.enemies.reduce((best, e, i) => (e.health > 0 && (best < 0 || (ally.strikes && e.health < this.enemies[best].health)) ? i : best), -1); if (target < 0) return;
    const { name } = this.enemies[target].def; this.push({ t: 'ally', anim: 'strike', target }); this.say(ally.strikes?.replace('{foe}', name) ?? `${ally.name} drives a shoulder into ${name}.`);
    this.allyActs = true; this.strike(target, ally.power, 'steel', false, true); this.allyActs = false;
    this.checkEnd();
  }

  // --- Working together (Tactics.ts) ---------------------------------------

  protected lastTactic: TacticId | undefined;
  /** Everybody whom the enemies can attack. One here; the game for two returns both heroes. */
  protected targets(): Target[] { const { stats } = this.player; return [{ health: stats.health / stats.maxHealth, defending: this.defending || this.shield > 0 }]; }
  /** Called before an enemy does anything to a hero, with that hero's number. The game for two uses it to change over. */
  protected aim(_target: number): void {}
  /** Once everybody has moved: what the group will do next round. Each has already chosen a move of its own. */
  protected plan(): void {
    if (!(this.rule.tactics ?? !Object.keys(this.rule).length)) return;
    const orders = planRound(this.enemies.map((e) => ({ def: e.def, health: e.health / e.maxHealth, intent: e.intent, withdrew: !!e.withdrew })), this.targets(), this.round + 1, this.random, this.lastTactic, this.rules.drill);
    this.lastTactic = undefined;
    orders.forEach((o, i) => { const e = this.enemies[i]; e.intent = o.move; e.target = o.target; e.tactic = o.tactic; if (o.tactic) { this.lastTactic = o.tactic.kind; if (o.tactic.kind === 'withdraw') e.withdrew = true; } });
  }
  /** What the group's tactics leave of Kael's plain steel. */
  protected covered(index: number, kind: string): number {
    if (kind !== 'steel') return 1; const own = this.enemies[index].tactic; if (own?.kind === 'withdraw' && !own.spoiled) return TACTICS.withdraw.steel;
    return this.enemies.some((e, i) => e.health > 0 && e.tactic?.kind === 'guard' && !e.tactic.spoiled && (i === index || e.tactic.partner === index)) ? TACTICS.guard.steel : 1;
  }
  /** Kael has hit somebody. Is that the answer to what they were doing? */
  protected answer(index: number, kind: string): void {
    this.enemies.forEach((e, i) => {
      const t = e.tactic; if (!t || t.spoiled || e.health <= 0) return; const power = kind !== 'steel', hit = i === index;
      if (t.kind === 'flank' && hit || t.kind === 'withdraw' && hit && (power || this.strikeGrade === 'perfect') || t.kind === 'guard' && (hit || t.partner === index) && power) { t.spoiled = true; this.push({ t: 'spoiled', enemy: i, what: t.kind }); }
    });
  }
  /** What a tactic does to a blow, before it lands. */
  protected tacticPower(index: number): number {
    const t = this.enemies[index].tactic; if (!t) return 1;
    if (t.kind === 'flank') return t.spoiled ? TACTICS.flank.turned : this.rules.drill;
    return t.kind === 'together' && t.second ? (t.spoiled || !this.alive(t.partner!) ? TACTICS.together.spoiled : TACTICS.together.second * this.rules.drill) : 1;
  }

  protected *enemyTurns(): Generator<CombatEvent, void, Grade | undefined> {
    for (const [index, enemy] of this.enemies.entries()) {
      if (enemy.health <= 0 || this.outcome !== 'ongoing') continue;
      const move = enemy.intent, { interrupted } = enemy;
      this.say(interrupted === 'broken' ? `${enemy.def.name} staggers. The blow never comes.` : `${enemy.def.name}: ${move.name}.`);
      this.aim(enemy.target); const tactic = enemy.tactic; let opened = true;
      const of = interrupted === 'broken' ? 0 : move.blows ?? 1, power = move.power * (interrupted === 'weakened' ? WEAKENED : 1) * (this.power[index] ?? 1) * this.tacticPower(index) * (this.furious ? this.rules.fury : 1);
      for (let blow = 1; blow <= of && enemy.health > 0 && this.player.stats.health > 0; blow++) {
        // Someone who is about to step into shadow has nothing to block.
        const grade = yield* this.ask({ t: 'enemy', enemy: index, heavy: !!move.heavy, timed: !this.evading, blow, of });
        if (this.evading || this.shield > 0 || grade !== 'ordinary') opened = false;
        this.receive(index, power, !!move.heavy, grade);
      }
      // The first of a pair was well met, so the second has nothing to use.
      if (tactic?.kind === 'together' && !tactic.second && (!opened || interrupted === 'broken') && this.alive(tactic.partner!)) { this.enemies[tactic.partner!].tactic!.spoiled = true; this.push({ t: 'spoiled', enemy: tactic.partner!, what: 'together' }); }
      if (tactic?.kind === 'withdraw' && !tactic.spoiled && enemy.health > 0) { const amount = Math.min(enemy.maxHealth - enemy.health, Math.round(enemy.maxHealth * TACTICS.withdraw.heals)); enemy.health += amount; this.push({ t: 'enemyHeals', enemy: index, amount, health: enemy.health }); }
      enemy.turnsTaken += 1; enemy.interrupted = undefined;
      enemy.intent = chooseMove(enemy.def, enemy.turnsTaken, move, this.random);
      this.checkEnd();
    }
    if (this.outcome === 'ongoing') this.plan();
  }

  /** An enemy attack lands on Kael (or does not). */
  protected receive(enemy: number, power: number, heavy: boolean, grade: Grade): void {
    const { stats, energy } = this.player;
    if (this.evading) {
      this.evading = false;
      this.push({ t: 'playerHurt', amount: 0, health: stats.health, result: 'evaded', grade });
      return;
    }
    const force = this.vary(power) * this.rules.enemyDamage; let damage = Math.max(1, force * PLAYER.armourLetsThrough, force - stats.armour);
    let result: 'hit' | 'blocked' | 'shielded' = 'hit'; if (heavy && this.cover) { damage *= 1 - this.cover; this.cover = 0; }
    if (this.shield > 0) { damage *= 1 - this.shield; result = 'shielded'; }
    else if (this.defending) { const side = this.enemies[enemy].tactic; damage *= 1 - (side?.kind === 'flank' && !side.spoiled ? TACTICS.flank.defend : PLAYER.defendReduction); result = 'blocked'; }
    else if (grade !== 'ordinary') result = 'blocked'; // The right moment is a block, even without choosing Defend.
    // Timing alone does little against a heavy blow. With Defend or the shield behind it, it counts in full.
    damage = Math.max(1, Math.round(damage * (heavy && result === 'blocked' && !this.defending ? this.rules.guardHeavy : this.rules.guard)[grade]));
    stats.damage(damage);
    this.push({ t: 'playerHurt', amount: damage, health: stats.health, result, grade });

    if (result === 'blocked' || (result === 'shielded' && grade !== 'ordinary')) {
      energy.gain('block', grade);
      if (heavy) { energy.gain('counter', grade); if (grade !== 'ordinary') this.say('A clean parry. The swords drink in the force of it.'); }
      this.emitEnergy();
    }
    if (this.defending) this.rule.afterBlock?.(this, enemy, heavy);
    if (result === 'shielded') {
      this.rule.afterShield?.(this, enemy, heavy);
      this.strike(enemy, SHIELD_BURN + stats.spiritPower / 2, 'light', true);
    }
  }

  /** Damage from Kael or an ally to an enemy. Returns the amount dealt. */
  strike(target: number, power: number, kind: 'steel' | 'light' | 'shadow', ignoresArmour = false, fromAlly = false): number {
    const enemy = this.enemies[target];
    if (!enemy || enemy.health <= 0) return 0;
    let damage = this.vary(power);
    if (!fromAlly && kind !== 'light') damage *= TIMING.strike[this.strikeGrade];
    if (this.strikeBonus && !fromAlly && kind !== 'light') { damage *= 1 + this.strikeBonus; this.strikeBonus = 0; }
    const weak = enemy.def.weakness === kind;
    if (weak) damage *= 1.25;
    damage *= this.covered(target, kind);
    if (!ignoresArmour) damage -= enemy.def.armour;
    damage = this.rule.modifyDamage?.(this, target, Math.max(1, damage), kind) ?? Math.max(1, damage);
    damage = Math.round(damage);
    enemy.health = Math.max(0, enemy.health - damage);
    this.push({ t: 'enemyHurt', enemy: target, amount: damage, health: enemy.health, kind, weak, covered: this.covered(target, kind) === TACTICS.guard.steel || undefined });
    if (weak && !fromAlly) { this.player.energy.gain('weakness'); this.emitEnergy(); }
    this.rule.afterStrike?.(this, target, kind, this.currentAction);
    if (enemy.health <= 0) this.push({ t: 'enemyDown', enemy: target }); else if (!fromAlly) this.interrupt(target, kind);
    if (this.kaelActs && !fromAlly) this.answer(target, kind);
    return damage;
  }

  heal(amount: number): void {
    const healed = this.player.stats.heal(amount);
    this.push({ t: 'playerHeal', amount: healed, health: this.player.stats.health });
  }
  say(text: string): void { this.push({ t: 'text', text }); }
  push(event: CombatEvent): void { this.events.push(event); }
  emitEnergy(): void { this.push({ t: 'energy', energy: this.player.energy.current }); }

  protected vary(power: number): number { return power * (0.9 + this.random() * 0.2); }

  protected checkEnd(): void {
    if (this.outcome !== 'ongoing') return;
    const special = this.rule.outcome?.(this);
    if (this.player.stats.health <= 0) this.outcome = 'defeat';
    else if (special) this.outcome = special;
    else if (this.enemies.every((e) => e.health <= 0)) this.outcome = 'victory';
  }
}
