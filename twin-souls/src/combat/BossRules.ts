/**
 * The special rules of the great fights in Chapters Two to Four. Like EncounterRules.ts, this file contains rules only: nothing here knows
 * about 3D or the story. The numbers are together at the top so that they can be tuned.
 */
import type { CombatManager } from './CombatManager';
import type { EncounterRule } from './EncounterRules';

export const BOSS = {
  /** How much of a blow reaches the ensign while either of his shieldbearers stands. */
  rankCover: 0.45,
  /** When his health falls to this share, he calls the fallen back, once, with this share of theirs. */
  recallAt: 0.5, recallWith: 0.2,
  /** What is left of an attack that General Thrale has just seen, and the share of health at which he stops being polite. */
  seenBefore: 0.35, inEarnest: 0.5, earnestPower: 1.2,
  /** A fallen warden is rung up again after this many rounds, with this share of its health, and no more than this many times in all. */
  tollAfter: 2, tollWith: 0.5, tolls: 2,
  /** What is left of the power of a sword that the Herald has just called by name, and how much the other one gains. */
  called: 0.2, uncalled: 1.35,
  /** Below this share of his health the Herald uses every voice at once. */
  chorusAt: 0.45, chorusPower: 1.2,
  /** What reaches a guard who has seen Kael's last blow coming, and how much harder the others fight when one of them falls. */
  watched: 0.4, gap: 1.12,
  /** If Kael has brought somebody, they close up: less gets through to them, and they strike harder. */
  company: { through: 0.84, power: 1.27 },
  /** Swords that know who they are strike this much harder. But once, when the three have this share of their health left, they are called for a round. */
  known: 1.13, calledAt: 0.5,
};

/**
 * THE FIRST RANK. Three dead who strike as one. The two shieldbearers cover their ensign. When half his strength is gone he
 * raises the standard, and whoever has fallen gets up again, once.
 */
export function firstRankRule(ensign = 1): EncounterRule {
  let recalled = false;
  const others = (c: CombatManager) => c.enemies.map((_, i) => i).filter((i) => i !== ensign), covered = (c: CombatManager) => others(c).some((i) => c.alive(i));
  return {
    fury: false, // They get up again instead.
    status: (c) => covered(c) ? 'While a shield stands beside him, the ensign can hardly be touched. Break the shields first.' : recalled ? 'He has nobody left to call. Finish it.' : 'The rank is broken. Strike the ensign now, and be ready: he still has the standard.',
    modifyDamage: (c, target, damage) => (target === ensign && covered(c) ? damage * BOSS.rankCover : damage),
    endOfRound: (c) => {
      const e = c.enemies[ensign]; if (recalled || e.health <= 0 || e.health > e.maxHealth * BOSS.recallAt) return;
      recalled = true; c.say('The ensign strikes the floor with his standard. "Rank! Stand to!"');
      for (const i of others(c)) if (!c.alive(i)) { const o = c.enemies[i]; o.health = Math.round(o.maxHealth * BOSS.recallWith); o.interrupted = undefined; c.push({ t: 'enemyRises', enemy: i, health: o.health }); }
    },
  };
}

/** GENERAL THRALE. He learns: the same attack twice running hardly touches him. At half strength he stops holding back. */
export function thraleRule(): EncounterRule {
  let last = '', earnest = false;
  return {
    status: (c) => earnest ? 'He has stopped holding back. Vary your attacks, and block well.' : last ? 'He is watching how you strike. The same attack twice running will not work.' : c.round === 1 ? 'He salutes, and waits for you to begin.' : 'He has set his feet.',
    modifyDamage: (c, _t, damage, kind) => {
      // Light thrown back by the Dawn Shield is not an attack that he can study.
      const action = kind === 'light' && !c.striking ? 'burn' : c.lastAction; if (action === 'burn' || action !== last) return damage;
      c.say('"You have shown me that one."'); return damage * BOSS.seenBefore;
    },
    endOfRound: (c) => {
      const attacks = ['attack', 'umbra_strike', 'solara_whisper', 'umbra_whisper']; last = attacks.includes(c.lastAction) ? c.lastAction : '';
      const e = c.enemies[0]; if (!earnest && e.health > 0 && e.health <= e.maxHealth * BOSS.inEarnest) { earnest = true; c.power[0] = BOSS.earnestPower; c.say('Thrale unclasps his cloak and lets it fall. "Forgive me, Sir Kael. I have been treating you as a guest."'); }
    },
  };
}

/** THE KING'S CAPTAIN. His men are paid to be here and he is not worth dying for: when he falls, they put down their swords. */
export function captainRule(captain = 1): EncounterRule {
  return {
    status: (c) => c.enemies.some((e, i) => i !== captain && e.health > 0) ? 'His men fight because he is watching. If the captain falls, they will stop.' : 'He is alone now, and he will not run.',
    outcome: (c) => (c.enemies[captain].health <= 0 ? 'victory' : null),
  };
}

/** THE WARDENS OF THE ROPES. One thing in two halves: if one stands two rounds longer than the other, it rings its partner up again. */
export function wardensRule(): EncounterRule {
  const down = [0, 0]; let tolls = 0;
  return {
    fury: false, // It rings the other one up instead.
    status: (c) => {
      const i = c.enemies.findIndex((e) => e.health <= 0); if (i < 0) return 'They are one thing in two halves. Wear them down together, so that they fall close to one another.';
      return tolls >= BOSS.tolls ? 'The rope has frayed through. It cannot be rung up again.' : down[i] + 1 >= BOSS.tollAfter ? 'It is reaching for the rope. Finish it now, or the other will rise.' : 'One is down. The other will ring it up again if you give it time.';
    },
    endOfRound: (c) => {
      c.enemies.forEach((e, i) => {
        if (e.health > 0) { down[i] = 0; return; }
        if (!c.alive(1 - i) || tolls >= BOSS.tolls || ++down[i] < BOSS.tollAfter) return;
        down[i] = 0; tolls++; e.health = Math.round(e.maxHealth * BOSS.tollWith); e.interrupted = undefined;
        c.say('The one still standing hauls on the rope. Far above, something swings, and makes no sound.'); c.push({ t: 'enemyRises', enemy: i, health: e.health });
      });
    },
  };
}

/** THE KING'S HERALD. Every round he calls one of the swords by name, and she has to listen: only the other one works as she should. */
export function heraldRule(): EncounterRule {
  let chorus = false;
  /** Umbra is called in odd rounds and Solara in even ones. */
  const umbra = (c: CombatManager) => c.round % 2 === 1;
  return {
    status: (c) => (umbra(c) ? 'He has called Umbra by name. Shadow hardly answers you this round. Trust Solara, and plain steel.' : 'He has called Solara by name. Her light hardly burns this round. Umbra is angry, and strikes harder.'),
    modifyDamage: (c, _t, damage, kind) => (kind !== 'light' && kind !== 'shadow' ? damage : damage * ((kind === 'shadow') === umbra(c) ? BOSS.called : BOSS.uncalled)),
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return;
      if (!chorus && e.health <= e.maxHealth * BOSS.chorusAt) { chorus = true; c.power[0] = BOSS.chorusPower; c.say('"Stand easy." "Is it time to come in?" "Kael." Every voice he has ever taken comes out of him together.'); }
      else c.say(umbra(c) ? '"Solara," he says, very gently, in the voice of somebody she once failed to save.' : '"Umbra," he says, in the voice of the man who made her.');
    },
  };
}

/**
 * THE KING'S GUARD. Three friends who watch one another's backs. Whoever Kael struck last is ready for him, so he has to move
 * from one to another. Every third round they raise their swords together, and breaking one of them makes the others miss
 * the step. If the swords know who they are (`told`), they strike harder, and once the voice below calls them away.
 */
export function guardRule(told = false): EncounterRule {
  let watched = -1, struck = -1, called = 0, down = 0; const standing = (c: CombatManager) => c.enemies.filter((e) => e.health > 0);
  return {
    fury: false, // They close the gap instead.
    status: (c) => {
      const up = standing(c); if (called === c.round) return 'He is calling them by their names, very gently, and they cannot help but listen. Trust plain steel this round.';
      if (up.length > 1 && up.some((e) => e.intent.heavy && !e.interrupted)) return 'All together now. Break one of them with a sword\'s power, and the others will miss the step.';
      return watched >= 0 && c.alive(watched) && up.length > 1 ? `${c.enemies[watched].def.name.split(',')[0]} is ready for you. Strike somebody else.` : up.length === 1 ? 'There is nobody left to stand beside. It is only a fight, now.' : 'They are watching one another\'s backs.';
    },
    modifyDamage: (c, target, damage, kind) => {
      const power = kind === 'light' || kind === 'shadow'; if (c.ally) damage *= BOSS.company.through; if (told && power) damage *= called === c.round ? BOSS.called : BOSS.known;
      if (c.allyActs || !c.striking || target !== watched || standing(c).length < 2) return damage;
      c.say('He is ready for it, and so is whoever is behind you.'.replace('He is', `${c.enemies[target].def.name.split(',')[0]} is`)); return damage * BOSS.watched;
    },
    afterStrike: (c, target) => { if (c.striking && !c.allyActs) struck = target; },
    afterAbility: (c) => { if (c.enemies.some((e) => e.interrupted === 'broken')) c.enemies.forEach((_, i) => c.throwOff(i)); },
    endOfRound: (c) => {
      watched = struck; struck = -1; const up = standing(c), fallen = c.enemies.length - up.length;
      c.enemies.forEach((_, i) => { c.power[i] = BOSS.gap ** fallen * (c.ally ? BOSS.company.power : 1); });
      if (fallen > down && up.length) { down = fallen; c.say(up.length > 1 ? 'The two who are left step together, and close the gap.' : 'The last of them looks to the left, and to the right, and lifts the sword in both hands.'); }
      if (told && !called && up.reduce((n, e) => n + e.health, 0) < c.enemies.reduce((n, e) => n + e.maxHealth, 0) * BOSS.calledAt) { called = c.round + 1; c.say('From beyond the hall somebody calls two names, the way that one calls children in to supper. Both swords turn in your hands.'); }
    },
  };
}
