/**
 * A fight for two, without any 3D. Both players choose at the same time, then everything happens in order: help first, then
 * blows, then the dead. Three rules make them need each other:
 *
 *   1. If both strike the SAME foe in one round, they break its heavy attack and it loses its turn.
 *   2. The fire burns down every round, and some of the dead go for it. Feeding it, or standing in front of it, costs a turn.
 *   3. Whoever falls stays down until the other helps them up. A fire that goes out leaves embers, and one more round to save it.
 *
 * Two more reward good timing by both (Niall's combat design, 27 December 2026):
 *
 *   4. A perfect parry leaves that foe open, and the OTHER player's next blow on it does half as much again.
 *   5. If both strike the same foe and both time it well, the second blow does a quarter more.
 *
 * ECLIPSE, the keepers' old rite, is the great blow that only two can strike. Once in a fight, and it costs the fire dearly.
 *
 * And two keep both of them busy (from what is known about co-op games that teenagers enjoy):
 *
 *   6. Nobody only watches. While a blow falls on one, the other can cover them with a timed press, and both can shield the fire.
 *   7. Nobody can stand before the fire, or feed it, two rounds running. The two have to change places.
 *
 * As in CombatManager.ts, play() is a generator. It hands out one event at a time, and the answer to a timed one is how well
 * each player pressed the key. Whether those players sit at one computer or two is none of its business.
 */
import { DIFFICULTY, SPIRIT_ENERGY, TIMING, type Difficulty, type Grade } from '../../data/balance';
import { FIRE, FOES, type FoeDef, type FoeId, type Move } from './Night';
import { heroName, type Side } from './Heroes';

export type Who = 0 | 1;
export type Target = Who | 'fire';
export type ActionId = 'strike' | 'guard' | 'feed' | 'raise' | 'twin' | 'mend' | 'shield' | 'shade' | 'step';
export interface Choice { action: ActionId; /** Which of the dead, for blows. */ foe: number; /** Whom to heal. */ friend?: Who }
export type Outcome = 'ongoing' | 'won' | 'lost';

export const DUO = { health: 100, startEnergy: 25, perRound: 5, strike: 15, weak: 1.5, armourLetsThrough: 0.5, guard: 0.4, guardEnergy: 6, shield: 0.5, step: 0.45, shade: 34, twin: 24, twinFire: 14, mend: 40, raise: 45, foeOnFire: 0.55, opening: 1.5, together: 1.25, embers: 34 };
/** What a well-timed press by the friend leaves of a blow, and what the better press of the two leaves of a blow on the fire. */
export const COVER: Record<Grade, number> = { perfect: 0.75, good: 0.88, ordinary: 1 };
export const SHELTER: Record<Grade, number> = { perfect: 0.55, good: 0.75, ordinary: 1 };
const RANK: Record<Grade, number> = { ordinary: 0, good: 1, perfect: 2 };
export const COST: Record<ActionId, number> = { strike: 0, guard: 0, feed: 0, raise: 0, twin: 40, mend: 25, shield: 20, shade: 30, step: 15 };

export interface ActionDef { id: ActionId; label: string; hint: string; group: 'steel' | 'solara' | 'umbra' | 'eclipse' | 'item'; /** Needs one of the dead as its target. */ aimed?: boolean }
const BOTH: ActionDef[] = [
  { id: 'strike', label: 'Strike', group: 'steel', aimed: true, hint: 'A timed blow. If you both strike the same foe, you break its heavy attack.' },
  { id: 'guard', label: 'Stand before the fire', group: 'steel', hint: 'You take every blow meant for the fire, and all blows on you are more than halved.' },
  { id: 'feed', label: 'Feed the fire', group: 'item', hint: `Costs ${FIRE.feedCost} timber from the bag that you share.` },
];
const OWN: Record<Side, ActionDef[]> = {
  flame: [{ id: 'mend', label: 'Mending Light', group: 'solara', hint: 'Heals whichever of you is hurt the most.' }, { id: 'shield', label: 'Hearth Shield', group: 'solara', hint: 'Halves every blow this round: on you, on your friend and on the fire.' }],
  shade: [{ id: 'shade', label: 'Shadow Strike', group: 'umbra', aimed: true, hint: 'A heavy, timed blow that goes through armour.' }, { id: 'step', label: 'Draw them off', group: 'umbra', hint: 'Every blow meant for your friend falls on you instead, at less than half its strength.' }],
};
const TWIN: ActionDef = { id: 'twin', label: 'Eclipse', group: 'eclipse', hint: `Once in a fight, and only if you BOTH choose it: one covers the fire while the other holds it, and it breaks over all of them. It takes ${DUO.twinFire} from the fire.`, aimed: true };
const RAISE: ActionDef = { id: 'raise', label: 'Help your friend up', group: 'item', hint: 'Puts your friend back on their feet.' };

export interface FoeView { name: string; look: FoeDef['look']; health: number; max: number; weakness: FoeDef['weakness']; big: boolean; /** Whose blow would find it open. */ open: Who | null; intent: { heavy: boolean; at: Target; telegraph: string } }
/** Everything that a screen needs in order to show the fight. It is sent to both players at the start of every round. */
export interface FightView { wave: number; round: number; health: [number, number]; energy: [number, number]; fuel: number; timber: number; sides: [Side, Side]; foes: FoeView[]; /** What each did last round: see rule 7. */ last: [ActionId | null, ActionId | null]; /** The fire has gone out, and only embers are left. */ embers: boolean; /** Eclipse has been used in this fight. */ eclipsed: boolean }

export type FightEvent =
  | { t: 'say'; text: string }
  | { t: 'help'; who: Who; what: 'guard' | 'feed' | 'raise' | 'mend' | 'shield' | 'step'; at?: Who }
  /** Timed for `who`, or for both of them when `twin`. */
  | { t: 'strike'; who: Who; foe: number; kind: 'steel' | 'shade' }
  | { t: 'twin'; foe: number }
  | { t: 'foeHurt'; foe: number; amount: number; health: number; kind: 'light' | 'shadow'; weak: boolean }
  | { t: 'broken'; foe: number }
  /** A perfect parry has left it open to the other player, or that opening has been used. */
  | { t: 'open'; foe: number; to: Who; used: boolean }
  | { t: 'foeDown'; foe: number }
  /** Timed for both: `at` blocks and the friend covers. If it falls on the fire, both shield that. */
  | { t: 'blow'; foe: number; at: Target; heavy: boolean }
  | { t: 'hurt'; who: Who; amount: number; health: number; grade: Grade; soft: boolean; /** The friend's press helped. */ covered?: boolean }
  | { t: 'heal'; who: Who; amount: number; health: number }
  | { t: 'down'; who: Who }
  | { t: 'up'; who: Who; health: number }
  | { t: 'fire'; fuel: number; change: number }
  | { t: 'embers' }
  | { t: 'timber'; timber: number }
  | { t: 'energy'; who: Who; energy: number }
  | { t: 'end'; outcome: Outcome };
/** How well each player timed the last event. Only those who were asked have an answer. */
export type Answers = [Grade | undefined, Grade | undefined];

interface Foe { def: FoeDef; health: number; max: number; turns: number; move: Move; heavy: boolean; at: Target; broken: boolean; struckBy: Set<Who>; /** Left open by this player's perfect parry, for the other to use. */ open: Who | null; /** Somebody has already struck it well this round. */ well: boolean }
const friendOf = (w: Who): Who => (w === 0 ? 1 : 0);
export interface FightStart { wave: number; foes: FoeId[]; foeHealth: number; sides: [Side, Side]; difficulty: [Difficulty, Difficulty]; energy: [number, number]; fuel: number; timber: number; /** Somebody is minding the fire, so it burns slower. */ minded?: boolean }

export class DuoFight {
  readonly foes: Foe[];
  health: [number, number] = [DUO.health, DUO.health];
  energy: [number, number];
  fuel: number; timber: number;
  round = 1;
  outcome: Outcome = 'ongoing';
  private eclipsed = false;
  private last: [ActionId | null, ActionId | null] = [null, null];
  /** The round in which the fire went out. Null if it has not, and 'spent' once it has been saved. */
  private out: number | 'spent' | null = null;

  constructor(private readonly o: FightStart, private readonly random: () => number = Math.random) {
    // Each player chooses a difficulty of their own. The health of the dead lies between the two, and never so low that a fight is over at once.
    const scale = o.foeHealth * Math.max(0.7, (DIFFICULTY[o.difficulty[0]].enemyHealth + DIFFICULTY[o.difficulty[1]].enemyHealth) / 2);
    this.foes = o.foes.map((id, i) => { const def: FoeDef = FOES[id], max = Math.round(def.health * scale); return { def, health: max, max, turns: i, move: def.quick, heavy: false, at: 0, broken: false, struckBy: new Set(), open: null, well: false }; });
    this.energy = [...o.energy]; this.fuel = o.fuel; this.timber = o.timber; this.plan();
  }

  get view(): FightView {
    return { wave: this.o.wave, round: this.round, health: [...this.health], energy: [...this.energy], fuel: this.fuel, timber: this.timber, sides: this.o.sides, last: [...this.last], embers: this.fuel <= 0, eclipsed: this.eclipsed,
      foes: this.foes.map((f) => ({ name: f.def.name, look: f.def.look, health: f.health, max: f.max, weakness: f.def.weakness, big: f.def.id === 'captain', open: f.open === null ? null : friendOf(f.open), intent: { heavy: f.heavy, at: f.at, telegraph: f.move.telegraph } })) };
  }

  /** What each of the dead will do next. Everybody can see it, so that the two players can plan. */
  private plan(): void {
    const up = ([0, 1] as Who[]).filter((w) => this.health[w] > 0); let onFire = 0; const chosen = new Set<Foe>();
    this.foes.forEach((f) => {
      f.turns++; f.heavy = f.turns % f.def.every === 0; f.move = f.heavy ? f.def.heavy : f.def.quick; f.broken = f.well = false; f.struckBy.clear(); if (f.health <= 0) return;
      // Never more than two at the fire at once, so that one player can always hold them there.
      if (onFire < 2 && this.random() < 0.38) { f.at = 'fire'; onFire++; } else { const n = up.map((w) => this.foes.filter((x) => x !== f && x.health > 0 && chosen.has(x) && x.at === w).length), few = up.filter((_, k) => n[k] === Math.min(...n)); f.at = few[Math.floor(this.random() * few.length)] ?? 0; } chosen.add(f);
    });
  }

  private gain(who: Who, n: number): FightEvent { this.energy[who] = Math.min(SPIRIT_ENERGY.baseMax, Math.round(this.energy[who] + n)); return { t: 'energy', who, energy: this.energy[who] }; }

  /** Mends a choice that no longer makes sense, so that a late or odd message can never stop the fight. */
  private settle(who: Who, c: Choice): Choice {
    const list = actionsFor(who, this.view), ok = list.some((a) => a.id === c.action && !a.blocked), foe = this.foes[c.foe]?.health > 0 ? c.foe : this.foes.findIndex((f) => f.health > 0);
    return { ...c, action: ok ? c.action : 'strike', foe };
  }

  *play(choices: [Choice, Choice]): Generator<FightEvent, void, Answers | undefined> {
    const names = this.o.sides.map(heroName), up = (w: Who) => this.health[w] > 0, friend = (w: Who): Who => (w === 0 ? 1 : 0), who = [0, 1] as Who[];
    const c = who.map((w) => (up(w) ? this.settle(w, choices[w]) : null)) as [Choice | null, Choice | null];
    const twin = c[0]?.action === 'twin' && c[1]?.action === 'twin';
    // Choosing it alone costs nothing: it simply becomes a strike.
    if (!twin) for (const w of who) if (c[w]?.action === 'twin') { c[w] = { ...c[w]!, action: 'strike' }; yield { t: 'say', text: `${names[w]} reaches for the Eclipse, but nobody reaches back.` }; }
    for (const w of who) { const cost = c[w] ? COST[c[w]!.action] : 0; if (cost) yield this.gain(w, -cost); }

    this.last = [c[0]?.action ?? null, c[1]?.action ?? null];

    // 1. Help comes first, so that a shield is up before the blow falls.
    let shield = false; const guards = [false, false], steps = [false, false];
    for (const w of who) switch (c[w]?.action) {
      case 'guard': guards[w] = true; yield { t: 'help', who: w, what: 'guard' }; yield this.gain(w, DUO.guardEnergy); break;
      case 'shield': shield = true; yield { t: 'help', who: w, what: 'shield' }; break;
      case 'step': steps[w] = true; yield { t: 'help', who: w, what: 'step' }; break;
      case 'feed': {
        // Embers cost nothing to feed: whatever is at hand goes on.
        const saved = this.fuel <= 0; if (!saved && this.timber < FIRE.feedCost) break; const cost = Math.min(this.timber, FIRE.feedCost); this.timber -= cost; yield { t: 'help', who: w, what: 'feed' }; yield { t: 'timber', timber: this.timber }; yield this.burn(saved ? DUO.embers : FIRE.perFeed); if (saved) this.out = 'spent'; break;
      }
      case 'raise': { const f = friend(w); if (up(f)) break; yield { t: 'help', who: w, what: 'raise', at: f }; this.health[f] = DUO.raise; yield { t: 'up', who: f, health: DUO.raise }; break; }
      case 'mend': { const f = up(friend(w)) && this.health[friend(w)] < this.health[w] ? friend(w) : w, n = Math.min(DUO.mend, DUO.health - this.health[f]); yield { t: 'help', who: w, what: 'mend', at: f }; this.health[f] += n; yield { t: 'heal', who: f, amount: n, health: this.health[f] }; break; }
    }

    // 2. Blows.
    if (twin) {
      this.eclipsed = true; yield this.burn(-Math.min(DUO.twinFire, this.fuel - 1));
      const g = (yield { t: 'twin', foe: c[0]!.foe }) ?? [undefined, undefined], power = DUO.twin * (TIMING.strike[g[0] ?? 'ordinary'] + TIMING.strike[g[1] ?? 'ordinary']) / 2;
      for (let i = 0; i < this.foes.length; i++) if (this.foes[i].health > 0) { this.foes[i].struckBy.add(0).add(1); yield* this.wound(i, power, this.foes[i].def.weakness ?? 'light'); if (this.foes[i].heavy && this.foes[i].health > 0) { this.foes[i].broken = true; yield { t: 'broken', foe: i }; } }
    } else for (const w of who) {
      const a = c[w]; if (a?.action !== 'strike' && a?.action !== 'shade') continue;
      const i = this.foes[a.foe].health > 0 ? a.foe : this.foes.findIndex((f) => f.health > 0); if (i < 0) break;
      const shade = a.action === 'shade', grade = (yield { t: 'strike', who: w, foe: i, kind: shade ? 'shade' : 'steel' })?.[w] ?? 'ordinary', kind = this.o.sides[w] === 'flame' ? 'light' : 'shadow', f = this.foes[i];
      const opening = f.open !== null && f.open !== w, paired = f.struckBy.size > 0 && f.well && grade !== 'ordinary'; if (opening) { f.open = null; yield { t: 'open', foe: i, to: w, used: true }; } f.well ||= grade !== 'ordinary';
      f.struckBy.add(w); yield* this.wound(i, (shade ? DUO.shade : DUO.strike) * TIMING.strike[grade] * (opening ? DUO.opening : 1) * (paired ? DUO.together : 1), kind, shade);
      if (!shade) yield this.gain(w, SPIRIT_ENERGY.gains.hit[grade] + (f.def.weakness === kind ? 4 : 0));
      if (f.struckBy.size === 2 && f.heavy && !f.broken && f.health > 0) { f.broken = true; yield { t: 'broken', foe: i }; yield { t: 'say', text: `Together you break the ${f.def.name}'s attack.` }; }
    }
    if (this.foes.every((f) => f.health <= 0)) { this.outcome = 'won'; yield { t: 'end', outcome: 'won' }; return; }

    // 3. The dead.
    for (let i = 0; i < this.foes.length; i++) {
      const f = this.foes[i]; if (f.health <= 0 || f.broken) continue;
      let at: Target = f.at;
      if (at === 'fire') { const g = who.filter((w) => guards[w] && up(w)); if (g.length) at = g[i % g.length]; }
      else if (steps[friend(at)] && up(friend(at))) at = friend(at);
      if (at !== 'fire' && !up(at)) at = up(friend(at)) ? friend(at) : 'fire';
      const answer = yield { t: 'blow', foe: i, at, heavy: f.heavy };
      if (at === 'fire') { const best = who.map((w) => (up(w) ? answer?.[w] : undefined) ?? 'ordinary').sort((a, b) => RANK[b] - RANK[a])[0]; yield this.burn(-Math.round(f.move.power * DUO.foeOnFire * SHELTER[best] * (shield ? DUO.shield : 1))); if (yield* this.gone()) return; continue; }
      const grade = answer?.[at] ?? 'ordinary', d = DIFFICULTY[this.o.difficulty[at]], soft = shield || guards[at] || steps[at], cover = up(friend(at)) ? answer?.[friend(at)] ?? 'ordinary' : 'ordinary';
      const n = Math.max(1, Math.round(f.move.power * (0.9 + this.random() * 0.2) * d.enemyDamage * (f.heavy ? d.guardHeavy : d.guard)[grade] * (shield ? DUO.shield : 1) * (guards[at] ? DUO.guard : 1) * (steps[at] ? DUO.step : 1) * COVER[cover]));
      this.health[at] = Math.max(0, this.health[at] - n); yield { t: 'hurt', who: at, amount: n, health: this.health[at], grade, soft, covered: cover !== 'ordinary' };
      if (grade !== 'ordinary' || soft) yield this.gain(at, SPIRIT_ENERGY.gains.block[grade]);
      if (grade === 'perfect' && up(friend(at))) { f.open = at; yield { t: 'open', foe: i, to: friend(at), used: false }; }
      if (!this.health[at]) { yield { t: 'down', who: at }; if (!up(friend(at))) { yield* this.lose('You are both down, and the dead walk past you to the fire.'); return; } yield { t: 'say', text: `${names[at]} is down. ${names[friend(at)]} can help them up.` }; }
    }

    // 4. The round ends. The fire burns on.
    yield this.burn(-(this.o.minded ? FIRE.perRoundMinded : FIRE.perRound)); if (yield* this.gone()) return;
    this.round++; for (const w of who) if (up(w)) yield this.gain(w, DUO.perRound); this.plan();
  }

  /** Is the night lost with the fire? The first time, embers are left, and they last until the end of the next round. */
  private *gone(): Generator<FightEvent, boolean, Answers | undefined> {
    if (this.fuel > 0) return false;
    if (this.out === null) { this.out = this.round; yield { t: 'embers' }; yield { t: 'say', text: 'Only embers are left. Feed them now, or the light is gone.' }; return false; }
    if (this.out === this.round) return false;
    yield* this.lose('The fire is out. Nobody on the road can see you now.'); return true;
  }
  private burn(change: number): FightEvent { this.fuel = Math.max(0, Math.min(FIRE.full, this.fuel + change)); return { t: 'fire', fuel: this.fuel, change }; }
  private *wound(i: number, power: number, kind: 'light' | 'shadow', through = false): Generator<FightEvent, void, Answers | undefined> {
    const f = this.foes[i], weak = f.def.weakness === kind, raw = power * (weak ? DUO.weak : 1), n = Math.round(through ? raw : Math.max(raw - f.def.armour, raw * DUO.armourLetsThrough));
    f.health = Math.max(0, f.health - n); yield { t: 'foeHurt', foe: i, amount: n, health: f.health, kind, weak }; if (!f.health) yield { t: 'foeDown', foe: i };
  }
  private *lose(text: string): Generator<FightEvent, void, Answers | undefined> { this.outcome = 'lost'; yield { t: 'say', text }; yield { t: 'end', outcome: 'lost' }; }
}

export interface ActionView extends ActionDef { cost: number; blocked?: string }
/** What this player can choose now. Both computers work this out for themselves from the same view. */
export function actionsFor(who: Who, v: FightView): ActionView[] {
  const down = v.health[who === 0 ? 1 : 0] <= 0;
  return [...BOTH, ...(down ? [RAISE] : []), ...OWN[v.sides[who]], ...(down ? [] : [TWIN])].map((a) => {
    const cost = COST[a.id], tired = (a.id === 'guard' || a.id === 'feed') && v.last[who] === a.id && !down && !(a.id === 'feed' && v.embers);
    const blocked = tired ? `you did that last time, so it is ${heroName(v.sides[who ? 0 : 1])}'s turn` : a.id === 'twin' && v.eclipsed ? 'the fire has given all that it can in this fight' : a.id === 'twin' && v.fuel <= DUO.twinFire ? 'the fire is too low' : a.id === 'twin' && v.energy[who ? 0 : 1] < cost ? `needs ${cost} Spirit Energy from each of you` : v.energy[who] < cost ? `needs ${cost} Spirit Energy` : a.id === 'feed' && !v.embers && v.timber < FIRE.feedCost ? 'no timber left in the bag' : a.id === 'feed' && v.fuel >= FIRE.full ? 'it is burning as high as it can' : undefined;
    return { ...a, cost, blocked };
  });
}
