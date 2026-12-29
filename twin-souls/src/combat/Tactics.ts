/**
 * How a group of enemies works together. EnemyAI.ts chooses what each one does by itself. This file then looks at the whole
 * group, once a round, and may give one or two of them a better idea:
 *
 *   flank     one goes round to the side. Defending does less against its blow. Hit it, and it is turned back.
 *   guard     one holds its ground and covers a companion. Plain steel does half to both. A sword's power goes through.
 *   withdraw  one who is badly hurt steps back to bind its wounds. A sword's power, or a perfect strike, stops that.
 *   together  two strike as a pair. If the first blow is well blocked, or avoided, the second loses its force.
 *
 * Three promises to the player: every tactic is shown before it happens, every one has an answer, and there is never more
 * than one at a time. Whoever is guarding or withdrawing does not attack, so a clever group is not simply a stronger one.
 *
 * Like the other rules, this knows nothing of 3D or of who is playing. `targets` has one entry in the one-player game, and one
 * for each hero in the two-player game. All chance comes from `random`, because two computers may replay the same fight.
 */
import type { EnemyDef, EnemyMove, TacticId } from '../data/enemies';

export const TACTICS = {
  /** The first round in which a group may do any of this. Before that, the player only has to look. */
  from: 2,
  /** The chance in each round, when something fits. */
  chance: 0.6,
  /** A blow from the side is multiplied by `power`, and Defend stops only this share of it. After being turned back it is multiplied by `turned`. */
  flank: { power: 1.05, defend: 0.4, turned: 0.35 },
  /** What is left of plain steel against somebody who is covered. It takes an attacker away, so a chance to do it is often let go by. */
  guard: { steel: 0.5, seldom: 0.5 },
  /** Below `below` of its health one may withdraw, once in a fight. It gets back `heals` of its full health. */
  withdraw: { below: 0.4, steel: 0.7, heals: 0.18 },
  /** The second blow of a pair is multiplied by one of these. */
  together: { second: 1.35, spoiled: 0.6 },
};

/** A tactic in progress. `partner` is the companion who is covered, or the other one of a pair. */
export interface Tactic { kind: TacticId; partner?: number; /** The second of a pair, whose blow depends on the first. */ second?: boolean; /** The player has found the answer to it. */ spoiled?: boolean }
export interface Member { def: EnemyDef; /** From 0 to 1. */ health: number; /** What it would do by itself. */ intent: EnemyMove; /** Has withdrawn before. */ withdrew: boolean }
/** Somebody they can attack. `health` is from 0 to 1. */
export interface Target { health: number; defending: boolean }
export interface Order { move: EnemyMove; tactic?: Tactic; target: number }

const STILL = { power: 0, blows: 0 };
const knows = (m: Member, kind: TacticId): boolean => m.health > 0 && !!m.def.tactics?.includes(kind);

/** What everybody does next round. `last` is the tactic they used in the round before, which they do not use twice running. The better their `drill`, the more seldom one of them only stands guard. */
export function planRound(group: Member[], targets: Target[], round: number, random: () => number, last?: TacticId, drill = 1): Order[] {
  const orders = group.map((m): Order => ({ move: m.intent, target: m.health > 0 ? chooseTarget(targets, random) : 0 })), up = group.flatMap((m, i) => (m.health > 0 ? [i] : []));
  if (up.length < 2 || round < TACTICS.from) return orders;
  const light = (i: number) => !group[i].intent.heavy, options: (() => void)[] = [], first = <T>(list: T[]): T => list[Math.floor(random() * list.length) % list.length];
  const add = (kind: TacticId, who: number[], act: (i: number) => void) => { if (kind !== last && who.length) options.push(() => act(first(who))); };

  add('withdraw', up.filter((i) => knows(group[i], 'withdraw') && !group[i].withdrew && group[i].health < TACTICS.withdraw.below), (i) => {
    orders[i] = { ...orders[i], tactic: { kind: 'withdraw' }, move: { ...STILL, name: 'Steps back', telegraph: 'will bind its wounds, unless a sword\'s power or a perfect strike stops it' } };
  });
  // Someone is worth covering when it is hurt, or has a heavy blow ready.
  const worth = (i: number) => up.filter((k) => k !== i && (group[k].health < 0.6 || !light(k)));
  if (random() < TACTICS.guard.seldom / drill ** 2) add('guard', up.filter((i) => knows(group[i], 'guard') && light(i) && worth(i).length), (i) => {
    const partner = worth(i).sort((a, b) => Number(light(a)) - Number(light(b)) || group[a].health - group[b].health)[0];
    orders[i] = { ...orders[i], tactic: { kind: 'guard', partner }, move: { ...STILL, name: 'Covers its companion', telegraph: 'covers its companion. Plain steel does half to both. A sword\'s power goes through' } };
  });
  add('flank', up.filter((i) => knows(group[i], 'flank') && light(i)), (i) => {
    // Beside two heroes it goes for the one who is busy with somebody else.
    const target = targets.length > 1 ? targets.reduce((best, t, k) => (score(t) < score(targets[best]) ? k : best), 0) : 0;
    orders[i] = { target, tactic: { kind: 'flank' }, move: { ...group[i].intent, power: group[i].intent.power * TACTICS.flank.power, telegraph: 'Defend will do less against it. Hit it to turn it back' } };
  });
  const pairs = up.flatMap((i, n) => up.slice(n + 1).map((k) => [i, k])).filter(([i, k]) => knows(group[i], 'together') && knows(group[k], 'together') && light(i) && light(k));
  if (pairs.length && last !== 'together') options.push(() => {
    const [i, k] = first(pairs), target = orders[i].target;
    orders[i] = { target, tactic: { kind: 'together', partner: k }, move: { ...group[i].intent, telegraph: 'strikes first. Block it well, and the second blow loses its force' } };
    orders[k] = { target, tactic: { kind: 'together', partner: i, second: true }, move: { ...group[k].intent, telegraph: 'strikes second, and harder if its companion has opened your guard' } };
  });
  if (options.length && random() < TACTICS.chance) first(options)();
  return orders;
}

const score = (t: Target): number => (t.health <= 0 ? 9 : t.health + (t.defending ? 0.5 : 0));
/** Which hero an enemy goes for. Each has a fair share, but one who is behind his guard is a little less tempting. */
function chooseTarget(targets: Target[], random: () => number): number {
  if (targets.length < 2) return 0; // No chance is used up, so a one-player fight stays as it was.
  const weight: number[] = targets.map((t) => (t.health <= 0 ? 0 : t.defending ? 0.7 : 1)); let roll = random() * weight.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weight.length; i++) { roll -= weight[i]; if (weight[i] && roll <= 0) return i; }
  return Math.max(0, weight.findIndex((w) => w > 0));
}
