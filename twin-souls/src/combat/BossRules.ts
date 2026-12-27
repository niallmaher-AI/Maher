/**
 * The special rules of Chapter Two's great fights. Like EncounterRules.ts, this file contains rules only: nothing here knows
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
