/**
 * Fights for two. All the rules of the one-player game stay as they are (CombatManager, the rules of the bosses, the powers of
 * the swords). This file only decides WHOSE turn it is: before anybody acts or is struck, that hero steps into the place
 * that the rules call `player`, and brings their own guard, shield and energy along.
 *
 *   Both choose, then both act, then the enemies answer. Each enemy shows whom it is after.
 *   Whoever falls can be helped up. The fight is lost when both are down.
 */
import type { Ally } from '../../data/allies';
import { DIFFICULTY, WEAKENED, type Difficulty, type Grade } from '../../data/balance';
import { ABILITIES } from '../../data/abilities';
import { CombatManager, type CombatPlayer } from '../../combat/CombatManager';
import type { ActionView, CombatEvent } from '../../combat/CombatTurn';
import { chooseMove } from '../../combat/EnemyAI';
import type { EncounterRule } from '../../combat/EncounterRules';
import type { Who } from './Messages';

/** Numbers that only fights for two have. */
export const DUO = {
  /** Enemies have this much more health, because two are striking them, and strike this much harder, because the blows are shared out. */
  health: 1.9, power: 1.25,
  /** A great enemy who stands alone: both strike the same body, and only one of the two is struck at a time. */
  boss: { from: 200, health: 2.3, power: 1.9 },
  /** The second to strike the same enemy in a round does this much more. */
  together: 1.15,
  /** After a perfect block of a heavy blow, the partner's next strike on that enemy does this much more. */
  opening: 1.5,
  /** Shares of full health: after being helped up, and after a fight that was won while down. */
  helpedUp: 0.45, afterwards: 0.25,
  /** The shared bar, out of 100. */
  bond: { good: 5, perfect: 10, opening: 12, helpedUp: 8, full: 100 },
  /** Twin Strike: each blow, as a multiple of an ordinary attack. */
  twinStrike: 2.4,
  /** Each pays this share of what the Eclipse costs one hero alone. */
  eclipseShare: 0.5,
} as const;

/** The usual events, and who they are about. */
export type TwinEvent = (CombatEvent | { t: 'down' } | { t: 'up'; health: number } | { t: 'opening'; enemy: number } | { t: 'bond'; value: number }) & { who?: Who };
export interface Choice { action: string; target: number }
export interface TwinHero { name: string; sword: 'solara' | 'umbra'; player: CombatPlayer }
interface Stance { defending: boolean; shield: number; evading: boolean; strikeBonus: number }
const steady = (): Stance => ({ defending: false, shield: 0, evading: false, strikeBonus: 0 });

export class TwinCombat extends CombatManager {
  readonly heroes: [TwinHero, TwinHero];
  readonly down: [boolean, boolean] = [false, false];
  /** Whom each enemy is after. */
  readonly targets: Who[];
  /** For each enemy, who has made an opening in its guard. */
  readonly openings: (Who | null)[];
  bond = 0;
  /** Whoever stands in the player's place at this moment. */
  worn: Who = 0;
  private readonly kept: [Stance, Stance] = [steady(), steady()];
  /** Who has struck each enemy in this round. */
  private struck: (Who | null)[];
  /** The one who stands in front this round. */
  private front: Who | null = null;
  private healsBoth = false;
  private readonly boss: boolean;

  constructor(enemies: string[], heroes: [TwinHero, TwinHero], rule: EncounterRule = {}, random: () => number = Math.random, ally?: Ally, difficulty: () => Difficulty = () => 'normal') {
    super(enemies, heroes[0].player, rule, random, ally, difficulty); this.heroes = heroes;
    this.boss = this.enemies.length === 1 && this.enemies[0].maxHealth >= DUO.boss.from; const more = (this.boss ? DUO.boss : DUO).health;
    for (const e of this.enemies) if (e.maxHealth <= 900) { e.health = Math.round(e.health * more); e.maxHealth = Math.round(e.maxHealth * more); }
    this.targets = this.enemies.map((_, i) => (i % 2 ? 1 : 0)); this.openings = this.enemies.map(() => null); this.struck = this.enemies.map(() => null);
    if (this.enemies.length === 1) this.targets[0] = random() < 0.5 ? 0 : 1;
  }

  /** Puts one of the two in the place that the rules call `player`. */
  wear(who: Who): void {
    if (who === this.worn) return; const { kept, worn } = this;
    kept[worn] = { defending: this.defending, shield: this.shield, evading: this.evading, strikeBonus: this.strikeBonus };
    this.worn = who; (this as { player: CombatPlayer }).player = this.heroes[who].player; const s = kept[who]; this.defending = s.defending; this.shield = s.shield; this.evading = s.evading; this.strikeBonus = s.strikeBonus;
  }
  private other(who: Who = this.worn): Who { return who ? 0 : 1; }
  private healthOf(who: Who): number { return this.heroes[who].player.stats.health; }
  up(who: Who): boolean { return !this.down[who] && this.healthOf(who) > 0; }

  // --- Choosing --------------------------------------------------------------

  /** What this hero could do now. */
  choices(who: Who): ActionView[] {
    this.wear(who); if (!this.up(who)) return []; const { sword } = this.heroes[who], friend = this.heroes[this.other(who)].name, list: ActionView[] = [];
    for (const a of this.actions()) {
      if (a.group === 'eclipse' || a.group === 'locked') continue;
      if ((a.group === 'solara' || a.group === 'umbra') && ABILITIES[a.id] && ABILITIES[a.id].sword !== sword) continue;
      if (a.group === 'speak' && who === 1) continue; // People listen to Kael.
      if (a.id === 'solara_shield') { list.push({ ...a, hint: 'A disc of light in front of you both. Until your next turn you both take 75% less damage, and burn whatever strikes you.' }); continue; }
      if (a.id === 'solara_heal') { list.push({ ...a, hint: 'Restores health to both of you. Stronger with Spirit.' }); continue; }
      list.push(a);
      if (a.id === 'defend' && this.up(this.other(who))) list.push({ id: 'front', label: 'Stand in Front', group: 'steel', cost: 0, needsTarget: false, hint: `Every blow this round falls on you instead of ${friend}, and you take 65% less damage. Time the key ({jump}) to block even more.` });
    }
    if (this.down[this.other(who)]) list.unshift({ id: 'help', label: `Help ${friend} Up`, group: 'item', cost: 0, needsTarget: false, hint: `${friend} is back on their feet with about half their health, and can act next round.` });
    if (this.up(this.other(who))) {
      list.push({ id: 'twin', label: 'Twin Strike', group: 'eclipse', cost: 0, needsTarget: true, hint: `Both of you at once, on one enemy, through any armour. ${friend} has to choose it too.`, blocked: this.bond < DUO.bond.full ? `The shared bar is at ${Math.floor(this.bond)} of ${DUO.bond.full}. Good timing by either of you fills it` : undefined });
      const e = ABILITIES.eclipse, cost = Math.round(e.cost * DUO.eclipseShare);
      if (this.player.souls.together) list.push({ id: 'eclipse', label: e.name, group: 'eclipse', cost, needsTarget: true, hint: `${e.description} ${friend} has to choose it too.`, blocked: this.player.energy.canAfford(cost) ? undefined : 'Not enough Spirit Energy' });
    }
    return list;
  }

  // --- One round --------------------------------------------------------------

  /** Plays a round. `order` says who chose first, and so acts first. Null for a hero who is down. */
  *playRound(chosen: [Choice | null, Choice | null], first: Who = 0): Generator<TwinEvent, void, Grade | undefined> {
    if (this.outcome !== 'ongoing') return;
    this.events = []; this.cover = 0; this.front = null; this.struck = this.enemies.map(() => null);
    for (const who of [0, 1] as Who[]) { this.wear(who); this.defending = false; this.shield = 0; this.evading = false; }
    const order: Who[] = [first, first ? 0 : 1], both = (id: string) => ([0, 1] as Who[]).every((w) => this.up(w) && chosen[w]?.action === id && !this.choices(w).find((a) => a.id === id)?.blocked);
    const joint = both('twin') ? 'twin' : both('eclipse') ? 'eclipse' : null;
    if (joint) yield* this.strikeAsOne(joint, order, chosen[first]!.target);
    else for (const who of order) { if (this.outcome !== 'ongoing') break; if (this.up(who)) yield* this.actAs(who, chosen[who]); this.checkEnd(); }
    if (this.outcome === 'ongoing') { this.wear(this.neediest()); this.allyTurn(); }
    if (this.outcome === 'ongoing') yield* this.enemyTurns();
    if (this.outcome === 'ongoing') { this.wear(this.standing()); this.rule.endOfRound?.(this); this.checkEnd(); }
    if (this.outcome === 'ongoing') {
      this.round += 1; for (const who of [0, 1] as Who[]) if (this.up(who)) { this.wear(who); if (this.player.energy.startOfTurn()) this.emitEnergy(); }
      this.aimAll(); this.push({ t: 'intents' });
    } else this.push({ t: 'end', outcome: this.outcome });
    yield* this.flush();
  }

  private *actAs(who: Who, chosen: Choice | null): Generator<CombatEvent, void, Grade | undefined> {
    const list = this.choices(who); let { action, target } = chosen ?? { action: 'defend', target: 0 }; this.wear(who); this.strikeGrade = 'ordinary';
    if (action === 'twin' || action === 'eclipse') { this.say(`${this.heroes[this.other()].name} had something else in mind.`); action = 'attack'; } // It takes two.
    const wanted = list.find((a) => a.id === action); let view = wanted && !wanted.blocked ? wanted : list.find((a) => a.id === 'attack')!;
    if (action === 'help' && !this.down[this.other()]) view = list.find((a) => a.id === 'attack')!; // They have been helped already.
    if (!this.alive(target)) target = this.enemies.findIndex((e) => e.health > 0);
    this.currentAction = view.id;
    if (view.id === 'help') { this.help(); return; }
    if (view.id === 'front') { this.front = who; this.push({ t: 'player', anim: 'defend' }); this.say(`${this.heroes[who].name} steps in front.`); this.defending = true; return; }
    this.healsBoth = view.id === 'solara_heal'; this.kaelActs = true; yield* this.playerTurn(view, target); this.kaelActs = this.healsBoth = false;
    if (view.id === 'solara_shield') this.kept[this.other()].shield = this.shield;
  }
  private help(): void {
    const who = this.other(); this.push({ t: 'player', anim: 'item' }); this.down[who] = false; const { stats } = this.heroes[who].player; stats.heal(Math.max(1, Math.round(stats.maxHealth * DUO.helpedUp)) - stats.health);
    this.wear(who); this.tell({ t: 'up', health: stats.health }); this.say(`${this.heroes[who].name} is up again.`); this.grow(DUO.bond.helpedUp);
  }
  /** Twin Strike and the Eclipse: one after the other, on the same enemy, each with a moment of their own to press. */
  private *strikeAsOne(what: 'twin' | 'eclipse', order: Who[], wanted: number): Generator<CombatEvent, void, Grade | undefined> {
    let target = this.alive(wanted) ? wanted : this.enemies.findIndex((e) => e.health > 0); this.currentAction = what; this.kaelActs = true;
    if (what === 'twin') {
      this.bond = 0; this.tell({ t: 'bond', value: 0 }); this.say('Two swords, and one blow.');
      for (const who of order) {
        if (this.outcome !== 'ongoing') break; if (!this.alive(target)) target = this.enemies.findIndex((e) => e.health > 0); this.wear(who);
        this.currentAction = who ? 'umbra_strike' : 'attack'; this.strikeGrade = yield* this.ask({ t: 'player', anim: who ? 'umbra' : 'attack', target, timed: true });
        this.strike(target, this.player.stats.attack * DUO.twinStrike, who ? 'shadow' : 'light', true); this.checkEnd();
      }
    } else {
      const { eclipse } = ABILITIES, cost = Math.round(eclipse.cost * DUO.eclipseShare), grades: Grade[] = [];
      for (const who of [0, 1] as Who[]) { this.wear(who); this.player.energy.spend(cost); this.emitEnergy(); }
      this.wear(order[0]); grades.push(yield* this.ask({ t: 'player', anim: 'solara' as const, target, timed: true })); this.wear(order[1]); grades.push(yield* this.ask({ t: 'player', anim: 'eclipse', target, timed: true }));
      // The blow is as good as the two of them together.
      const worth = { ordinary: 0, good: 1, perfect: 2 }, sum = worth[grades[0]] + worth[grades[1]]; this.strikeGrade = sum >= 4 ? 'perfect' : sum >= 2 ? 'good' : 'ordinary';
      const { souls, stats } = this.player; souls.perform('eclipse', { target, spiritPower: stats.spiritPower, others: () => this.enemies.flatMap((e, i) => (e.health > 0 && i !== target ? [i] : [])), strike: (t, power, kind, ignore) => { this.strike(t, power, kind, ignore); }, heal: () => {}, raiseShield: () => {}, prepareDash: () => {}, say: (text) => this.say(text) });
      this.rule.afterAbility?.(this, 'eclipse'); this.checkEnd();
    }
    this.kaelActs = false;
  }

  // --- The enemies ------------------------------------------------------------

  /** Whom they go for next. They like whoever has just hurt them, but never forget the other. */
  private aimAll(): void { this.enemies.forEach((e, i) => { if (e.health <= 0) return; const { struck } = this, angry = struck[i], roll = this.random(); const to: Who = angry === null ? (roll < 0.5 ? 0 : 1) : roll < 0.6 ? angry : angry ? 0 : 1; this.targets[i] = this.up(to) ? to : this.other(to); }); }
  /** Who will really be struck by this enemy now. */
  private struckBy(enemy: number): Who { const t = this.front !== null && this.up(this.front) ? this.front : this.targets[enemy]; return this.up(t) ? t : this.other(t); }

  protected override *enemyTurns(): Generator<CombatEvent, void, Grade | undefined> {
    for (const [index, enemy] of this.enemies.entries()) {
      if (enemy.health <= 0 || this.outcome !== 'ongoing') continue;
      const move = enemy.intent, { interrupted } = enemy; this.wear(this.struckBy(index));
      this.say(interrupted === 'broken' ? `${enemy.def.name} staggers. The blow never comes.` : `${enemy.def.name}: ${move.name}.`);
      const of = interrupted === 'broken' ? 0 : move.blows ?? 1, power = move.power * (this.boss ? DUO.boss : DUO).power * (interrupted === 'weakened' ? WEAKENED : 1) * (this.power[index] ?? 1) * (this.furious ? this.rules.fury : 1);
      for (let blow = 1; blow <= of && enemy.health > 0 && this.up(this.worn); blow++) {
        const grade = yield* this.ask({ t: 'enemy', enemy: index, heavy: !!move.heavy, timed: !this.evading, blow, of }); this.receive(index, power, !!move.heavy, grade);
      }
      enemy.turnsTaken += 1; enemy.interrupted = undefined; enemy.intent = chooseMove(enemy.def, enemy.turnsTaken, move, this.random); this.checkEnd();
    }
  }
  protected override receive(enemy: number, power: number, heavy: boolean, grade: Grade): void {
    const who = this.worn, blocks = !this.evading && grade !== 'ordinary'; super.receive(enemy, power, heavy, grade);
    if (blocks) this.grow(DUO.bond[grade as 'good' | 'perfect']);
    if (blocks && heavy && grade === 'perfect' && this.alive(enemy) && this.up(this.other(who))) { this.openings[enemy] = who; this.tell({ t: 'opening', enemy }); this.say(`An opening. ${this.heroes[this.other(who)].name}, now!`); this.grow(DUO.bond.opening); }
    if (this.healthOf(who) <= 0 && !this.down[who]) { this.down[who] = true; this.tell({ t: 'down' }); this.say(`${this.heroes[who].name} is down.`); }
  }

  override strike(target: number, power: number, kind: 'steel' | 'light' | 'shadow', ignoresArmour = false, fromAlly = false): number {
    const mine = this.kaelActs && !fromAlly, me = this.worn; let bonus = 1;
    if (mine) {
      const { openings, struck } = this; if (struck[target] !== null && struck[target] !== me) bonus *= DUO.together;
      if (openings[target] !== null && openings[target] !== me) { bonus *= DUO.opening; openings[target] = null; this.say('Straight through the opening.'); }
    }
    const dealt = super.strike(target, power * bonus, kind, ignoresArmour, fromAlly);
    if (mine) { this.struck[target] = me; if (kind !== 'light' && this.strikeGrade !== 'ordinary') this.grow(DUO.bond[this.strikeGrade]); }
    return dealt;
  }
  private grow(by: number): void { if (!this.player.souls.awakened) return; const was = this.bond; this.bond = Math.min(DUO.bond.full, was + by); if (this.bond !== was) this.tell({ t: 'bond', value: this.bond }); }

  override heal(amount: number): void {
    const who = this.worn; super.heal(amount); if (!this.healsBoth) return;
    const friend = this.other(who); if (!this.up(friend)) return; this.healsBoth = false; this.wear(friend); super.heal(amount); this.wear(who);
  }

  // --- Small things -------------------------------------------------------------

  private standing(): Who { return this.up(0) ? 0 : 1; }
  /** Whoever an ally should look after: the one with less health, of those who stand. */
  private neediest(): Who { const share = (w: Who) => (this.up(w) ? this.healthOf(w) / this.heroes[w].player.stats.maxHealth : 9); return share(1) < share(0) ? 1 : 0; }
  protected override checkEnd(): void {
    if (this.outcome !== 'ongoing') return; const special = this.rule.outcome?.(this);
    if (this.down[0] && this.down[1]) this.outcome = 'defeat'; else if (special) this.outcome = special; else if (this.enemies.every((e) => e.health <= 0)) this.outcome = 'victory';
  }
  private tell(e: TwinEvent): void { this.push(e as CombatEvent); }
  override push(e: CombatEvent): void { super.push(Object.assign({ who: this.worn ?? 0 }, e)); }
  protected override *ask(e: CombatEvent): Generator<CombatEvent, Grade, Grade | undefined> { return yield* super.ask(Object.assign({ who: this.worn }, e)); }

  /** The rules were written about Kael. */
  override say(text: string): void { super.say(this.worn === 1 && this.kaelActs ? text.replace(/\bKael\b/g, this.heroes[1].name).replace(/\bhis\b/g, 'her') : text); }

  /** For the tests: a whole round at once. */
  actBoth(chosen: [Choice | null, Choice | null], timing: Grade | ((e: TwinEvent) => Grade) = 'ordinary', first: Who = 0): TwinEvent[] {
    const list: TwinEvent[] = [], turn = this.playRound(chosen, first);
    for (let step = turn.next(); !step.done;) { const e = step.value; list.push(e); step = turn.next('timed' in e && e.timed ? (typeof timing === 'string' ? timing : timing(e)) : undefined); }
    return list;
  }
  get hardness(): string { return DIFFICULTY[this.difficulty()].name; }
}
