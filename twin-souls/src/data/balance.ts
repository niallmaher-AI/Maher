/** Tuning numbers for the whole game, kept in one place so balance changes never touch logic. */

/**
 * SPIRIT ENERGY: PROVISIONAL DESIGN.
 * How energy is replenished has not been finally decided. All of the current rules are the numbers
 * below, read only by magic/SpiritEnergy.ts. Set a value to 0 to switch that source off.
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
    hit: 10,       // landing an ordinary attack
    block: 14,     // defending against any attack
    counter: 10,   // extra, for defending against a HEAVY attack
    weakness: 12,  // damaging an enemy with something it is weak to
  },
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
};

export const MOVEMENT = {
  walkSpeed: 3.4,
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
