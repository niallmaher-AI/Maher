/** Tuning numbers for the whole game, kept in one place so balance changes never touch logic. */

/**
 * TIMING. When a blow is about to land, a ring closes on a target. Pressing the key as they meet makes Kael's own hits
 * stronger and softens the enemy's. The better the moment, the higher the grade.
 */
export type Grade = 'ordinary' | 'good' | 'perfect';
export const TIMING = {
  /** Kael's damage is multiplied by this. */
  strike: { ordinary: 1, good: 1.2, perfect: 1.4 } as Record<Grade, number>,
  /** Seconds between the ring appearing and the blow landing. Heavy blows take longer. */
  lead: 0.95,
  heavyLead: 1.25,
  /** The second blow of a quick pair. */
  quickLead: 0.62,
  /** Enemies vary their speed by up to this many seconds, so that the rhythm cannot simply be learned. */
  vary: 0.18,
};

/** DIFFICULTY. `perfect` and `good` are seconds allowed either side of the exact moment. */
export type Difficulty = 'story' | 'normal' | 'hard';
export interface DifficultyDef { name: string; about: string; perfect: number; good: number; /** Multiplies the damage enemies do. Normal is 1, so the numbers in enemies.ts are what Normal uses. */ enemyDamage: number; /** Multiplies their health, in the same way. */ enemyHealth: number;
  /** The share of a blow that still gets through a well-timed key. It combines with Defend and the Dawn Shield. */ guard: Record<Grade, number>;
  /** The same for a HEAVY blow, when timing is all that Kael is relying on. He should defend, shield, dash or break it. */ guardHeavy: Record<Grade, number>;
  /** An enemy whose heavy attack has been broken braces its next ones, and they can only be weakened. */ learns: boolean;
  /** Once one of a group has fallen, the blows of those still standing are multiplied by this. */ fury: number;
  /** How well groups work together: it multiplies the blows of a flank and of a pair, and makes them stand on guard more seldom. */ drill: number }
export const DIFFICULTY: Record<Difficulty, DifficultyDef> = {
  story: { name: 'Story', about: 'Plenty of time to press the key, and gentler enemies. You can finish without good timing.', perfect: 0.14, good: 0.3, enemyDamage: 0.5, enemyHealth: 0.6,
    guard: { ordinary: 1, good: 0.65, perfect: 0.35 }, guardHeavy: { ordinary: 1, good: 0.65, perfect: 0.35 }, learns: false, fury: 1, drill: 1 },
  normal: { name: 'Normal', about: 'Enemies hit hard and learn from you. Timing alone will not stop a heavy attack. Expect to lose some fights.', perfect: 0.06, good: 0.145, enemyDamage: 1, enemyHealth: 1,
    guard: { ordinary: 1, good: 0.7, perfect: 0.45 }, guardHeavy: { ordinary: 1, good: 0.9, perfect: 0.7 }, learns: true, fury: 1.25, drill: 1 },
  hard: { name: 'Hard', about: 'All that Normal does, with a narrower moment and heavier blows. For players who want to be beaten.', perfect: 0.04, good: 0.095, enemyDamage: 1.15, enemyHealth: 1.1,
    guard: { ordinary: 1, good: 0.7, perfect: 0.45 }, guardHeavy: { ordinary: 1, good: 0.9, perfect: 0.7 }, learns: true, fury: 1.3, drill: 1.15 },
};

/**
 * TIMING HELP is separate from difficulty, so that someone can have hard fights without needing quick hands. Automatic never
 * gives a perfect result: pressing the key well is still worth more.
 */
export type TimingHelp = 'off' | 'wide' | 'auto';
export const TIMING_HELP: Record<TimingHelp, { name: string; about: string; /** Multiplies the time allowed. */ window: number }> = {
  off: { name: 'Off', about: 'The difficulty alone decides how exact you must be.', window: 1 },
  wide: { name: 'More time', about: 'Two thirds more time for every press, on any difficulty.', window: 5 / 3 },
  auto: { name: 'Automatic', about: 'No key needed. Every blow and block counts as Good, but never as Perfect.', window: 1 },
};
/** Seconds before a blow lands at which a soft tick sounds. Always the same, so that it can be learned: tick, tick, now. */
export const TIMING_TICKS = [0.6, 0.3];
/** What is left of a heavy attack after a perfect strike has weakened it. */
export const WEAKENED = 0.5;

/**
 * SPIRIT ENERGY rewards good timing (Niall's decision, 26 December 2026). Well-timed hits and blocks give the most, and
 * ordinary ones still give a little. Every number is here and is read only by magic/SpiritEnergy.ts. Set a value to 0 to
 * switch that source off.
 */
export const SPIRIT_ENERGY = {
  baseMax: 100,
  startingEnergy: 40,
  /** Passive gain at the start of each of Kael's turns. */
  perTurn: 4,
  /** Slow recovery while exploring, in points per second, up to `exploreCap` of the maximum. */
  exploringPerSecond: 0.8,
  exploreCap: 0.6,
  gains: {
    hit: { ordinary: 5, good: 9, perfect: 13 },       // landing an ordinary attack
    block: { ordinary: 5, good: 7, perfect: 10 },     // blocking an attack
    counter: { ordinary: 3, good: 5, perfect: 7 },    // extra, for blocking a HEAVY attack
    weakness: { ordinary: 12, good: 12, perfect: 12 }, // damaging an enemy with something it is weak to
  } satisfies Record<string, Record<Grade, number>>,
};
export type EnergySource = keyof typeof SPIRIT_ENERGY.gains;

export const PLAYER = {
  baseHealth: 80,
  healthPerVigour: 6,
  healthPerLevel: 10,
  energyPerSpirit: 0,
  baseAttack: 6,
  attackPerMight: 2,
  startingAttributes: { might: 3, vigour: 3, spirit: 3, guard: 1 },
  attributePointsPerLevel: 2,
  /** XP needed to go from level n to n + 1. */
  xpForLevel: (level: number) => 60 + (level - 1) * 50,
  defendReduction: 0.65,
  /** Armour takes its number off every blow, but at least this share always gets through. Otherwise good armour made weak enemies harmless. */
  armourLetsThrough: 0.5,
};

/** SNEAKING. Distances are in metres and times in seconds. The rules that use them are in story/Watch.ts. */
export const SNEAK = {
  /** On foot, Kael is noticed at once within this distance, from any side. */
  walking: 9,
  /** Once they have seen him, they follow until he is this far away. */
  chase: 17,
  /** Sneaking, he can be noticed only in front of them, within this distance and this angle to either side. */
  view: 7,
  viewHalfAngle: 0.95,
  /** Closer than this, from any side, he is felt rather than seen. */
  touching: 1.6,
  /** How long it takes them to be sure: right in front of them, and at the edge of their sight. */
  quickest: 0.5,
  slowest: 2.4,
  /** How much of their suspicion fades each second. */
  forget: 0.35,
  /** Above this they stop and look, which is the player's warning. */
  halt: 0.25,
  /** He is past them when he leaves on a side at least this far round from where he came, in radians. */
  pastAngle: 1.6,
  /** Further away than this, the attempt is forgotten. */
  lost: 24,
};

export const MOVEMENT = {
  walkSpeed: 3.4,
  sneakSpeed: 1.9,
  climbSpeed: 2.2,
  sprintSpeed: 7,
  acceleration: 22,
  deceleration: 28,
  airControl: 0.35,
  jumpVelocity: 5.6,
  gravity: 15,
  dashSpeed: 17,
  dashSeconds: 0.32,
  dashCooldown: 1.1,
  radius: 0.36,
  height: 1.8,
  stepHeight: 0.45,
};
