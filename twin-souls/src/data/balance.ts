/** Tuning numbers for the whole game, kept in one place so balance changes never touch logic. */

/**
 * TIMING. When a blow is about to land, a ring closes on a target. Pressing the key as they meet makes Kael's own hits
 * stronger and softens the enemy's. The better the moment, the higher the grade.
 */
export type Grade = 'ordinary' | 'good' | 'perfect';
export const TIMING = {
  /** Kael's damage is multiplied by this. */
  strike: { ordinary: 1, good: 1.25, perfect: 1.5 } as Record<Grade, number>,
  /** This share of an enemy's blow still gets through. It combines with Defend and the Dawn Shield. */
  guard: { ordinary: 1, good: 0.65, perfect: 0.35 } as Record<Grade, number>,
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
export interface DifficultyDef { name: string; about: string; perfect: number; good: number; /** Multiplies the damage enemies do. Normal is 1, so the numbers in enemies.ts are what Normal uses. */ enemyDamage: number; /** Multiplies their health, in the same way. */ enemyHealth: number }
export const DIFFICULTY: Record<Difficulty, DifficultyDef> = {
  story: { name: 'Story', about: 'Plenty of time to press the key, and gentler enemies. You can finish without good timing.', perfect: 0.14, good: 0.3, enemyDamage: 0.5, enemyHealth: 0.6 },
  normal: { name: 'Normal', about: 'Fair timing. Enemies hit hard, so read what they are about to do. You may lose a few fights.', perfect: 0.08, good: 0.18, enemyDamage: 1, enemyHealth: 1 },
  hard: { name: 'Hard', about: 'A narrow moment and heavier blows. You will need to block well.', perfect: 0.045, good: 0.105, enemyDamage: 1.25, enemyHealth: 1.2 },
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
    hit: { ordinary: 4, good: 10, perfect: 16 },       // landing an ordinary attack
    block: { ordinary: 5, good: 10, perfect: 16 },     // blocking an attack
    counter: { ordinary: 3, good: 6, perfect: 10 },    // extra, for blocking a HEAVY attack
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
