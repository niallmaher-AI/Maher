/** Costs and strengths of every Solara and Umbra ability. The effects live in magic/Solara.ts and magic/Umbra.ts. */

export interface AbilityDef {
  id: string;
  name: string;
  sword: 'solara' | 'umbra' | 'both';
  cost: number;
  /** Damage, healing or percentage, depending on the ability. */
  power: number;
  needsTarget: boolean;
  description: string;
  /**
   * whisper: the raw, weak form the swords offer before the trial.
   * basic:   unlocked by the Trial of Two Souls.
   * ultimate: both swords at once. It is won back with the sword who left, at the end of Chapter Seven.
   */
  tier: 'whisper' | 'basic' | 'ultimate';
}

const list: AbilityDef[] = [
  { id: 'solara_whisper', name: 'Solara\'s Whisper', sword: 'solara', cost: 20, power: 12, needsTarget: true, tier: 'whisper',
    description: 'Let the pale sword speak. Sears the Forsaken a little, and may calm what is left inside them.' },
  { id: 'umbra_whisper', name: 'Umbra\'s Whisper', sword: 'umbra', cost: 25, power: 24, needsTarget: true, tier: 'whisper',
    description: 'Let the dark sword pull. Tears at flesh and curse alike.' },

  { id: 'solara_heal', name: 'Mending Light', sword: 'solara', cost: 25, power: 38, needsTarget: false, tier: 'basic',
    description: 'Restores health. Stronger with Spirit.' },
  { id: 'solara_shield', name: 'Dawn Shield', sword: 'solara', cost: 20, power: 0.75, needsTarget: false, tier: 'basic',
    description: 'Until your next turn, take 75% less damage and burn whatever strikes you.' },
  { id: 'umbra_strike', name: 'Shadow Strike', sword: 'umbra', cost: 30, power: 34, needsTarget: true, tier: 'basic',
    description: 'A devastating blow that ignores armour.' },
  { id: 'umbra_dash', name: 'Umbral Dash', sword: 'umbra', cost: 15, power: 0.5, needsTarget: false, tier: 'basic',
    description: 'Avoid the next attack entirely, and add 50% to your next strike. While exploring, press Q to dash.' },

  { id: 'eclipse', name: 'Eclipse', sword: 'both', cost: 90, power: 120, needsTarget: true, tier: 'ultimate',
    description: 'Both souls in a single blow, light and shadow together. It goes through any armour, breaks a heavy attack, and catches everybody else who is standing near.' },
];

export const ABILITIES: Record<string, AbilityDef> = Object.fromEntries(list.map((a) => [a.id, a]));
export const BASIC_ABILITIES = list.filter((a) => a.tier === 'basic').map((a) => a.id);
