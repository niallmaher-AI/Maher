/**
 * Special rules for story fights. An ordinary fight uses an empty rule. A rule can add actions, change damage and
 * decide the outcome, so CombatManager itself never needs to know who Corin or the Guardian are.
 */
import { TIMING } from '../data/balance';
import type { ActionView, Meter, Outcome } from './CombatTurn';
import type { CombatManager } from './CombatManager';

export interface EncounterRule {
  meter?: Meter;
  /** False if heavy attacks must always land, because the fight is about surviving or using them. Otherwise Kael can break them. */
  breakable?: false;
  /** False if the rest should not fight harder when one falls, because the fight has its own answer to that. */
  fury?: false;
  /** True if the group may flank, guard and so on as well. Without it, only fights that have no rule of their own do. */
  tactics?: boolean;
  /** Once, before anybody has moved. */
  begin?(c: CombatManager): void;
  /** One line of guidance shown above the actions. */
  status?(c: CombatManager): string;
  actions?(c: CombatManager): ActionView[];
  /** Handle an action itself. Return true if it did. */
  perform?(c: CombatManager, action: string, target: number): boolean;
  modifyDamage?(c: CombatManager, target: number, damage: number, kind: string): number;
  afterStrike?(c: CombatManager, target: number, kind: string, action: string): void;
  afterAbility?(c: CombatManager, action: string): void;
  afterBlock?(c: CombatManager, enemy: number, heavy: boolean): void;
  afterShield?(c: CombatManager, enemy: number, heavy: boolean): void;
  endOfRound?(c: CombatManager): void;
  outcome?(c: CombatManager): Outcome | null;
}

/**
 * THE LOST VILLAGER. Corin has two bars: his health, and the curse's grip on him.
 * Break the grip while he still stands and he is saved. Empty his health first and he is lost.
 * The grip tightens every round, so attacking carelessly, or doing nothing, both lose him.
 */
export function lostVillagerRule(options: { startingGrip: number; hasKeepsake: boolean }): EncounterRule {
  const meter: Meter = { label: 'The curse\'s grip', value: options.startingGrip, max: 100 };
  const appeals = [
    '"I refused the order, Corin. I got forty of you out through the mill race."',
    '"You mended my water barrel. You would not take a coin for it."',
    '"I came back. I know it was too late. I came back."',
  ];
  let appealsMade = 0;
  let keepsakeShown = false;
  const loosen = (c: CombatManager, amount: number) => {
    meter.value = Math.max(0, Math.min(meter.max, meter.value - amount));
    c.push({ t: 'meter', value: meter.value });
  };
  return {
    meter, breakable: false,
    status: () => meter.value > 60 ? 'Corin is barely there. Break the curse\'s grip before his body fails.'
      : meter.value > 25 ? 'His blows are losing their aim. He is listening.' : 'His eyes are almost his own again.',
    actions: () => {
      const list: ActionView[] = [{ id: 'appeal', label: 'Speak to Him', group: 'speak', cost: 0, needsTarget: false,
        hint: 'Reach the man inside. Loosens the curse, but each appeal carries less weight than the last.',
        blocked: appealsMade >= appeals.length ? 'You have said everything you can' : undefined }];
      if (options.hasKeepsake) list.push({ id: 'keepsake', label: 'Show the Wooden Horse', group: 'speak', cost: 0, needsTarget: false,
        hint: 'He carved this for his daughter.', blocked: keepsakeShown ? 'He has seen it' : undefined });
      return list;
    },
    perform: (c, action) => {
      if (action === 'appeal') {
        c.push({ t: 'player', anim: 'speak' });
        c.say(appeals[appealsMade]);
        loosen(c, [16, 11, 7][appealsMade]);
        appealsMade += 1;
        return true;
      }
      if (action === 'keepsake') {
        c.push({ t: 'player', anim: 'speak' });
        c.say('Kael holds out the little horse. The hammer stops in the air. "...Wren?"');
        keepsakeShown = true;
        loosen(c, 38);
        return true;
      }
      return false;
    },
    // The swords bite at the curse more than at the man. Good timing with Umbra harms the curse, never Corin.
    modifyDamage: (c, _t, damage, kind) => kind === 'light' ? damage * 0.35 : kind === 'shadow' ? damage * 0.75 / TIMING.strike[c.strikeGrade] : damage,
    afterStrike: (c, _target, _kind, action) => {
      if (action === 'attack') { c.say('Pain is something the curse can use. Its grip tightens.'); loosen(c, -8); }
    },
    afterAbility: (c, action) => {
      if (action === 'solara_whisper') loosen(c, 24);
      if (action === 'umbra_whisper') loosen(c, { ordinary: 34, good: 38, perfect: 42 }[c.strikeGrade]);
    },
    afterBlock: (c) => { c.say('Kael holds him off without striking back.'); loosen(c, 5); },
    endOfRound: (c) => loosen(c, -5),
    outcome: (c) => c.enemies[0].health <= 0 ? 'victory' : meter.value <= 0 ? 'saved' : null,
  };
}

/** TRIAL OF LIGHT. The Echo cannot be harmed. Survive five rounds, having both healed and shielded. */
export function vigilRule(): EncounterRule {
  const meter: Meter = { label: 'Until dawn', value: 5, max: 5 };
  let healed = false; let shielded = false;
  return {
    meter, breakable: false,
    status: () => meter.value > 0 ? 'It cannot be cut. Endure until dawn: shield against heavy blows, heal the rest.'
      : !healed ? 'Dawn is here, but Solara waits. Use Mending Light.' : 'Dawn is here, but Solara waits. Raise the Dawn Shield.',
    modifyDamage: () => 0,
    afterAbility: (_c, action) => { if (action === 'solara_heal') healed = true; if (action === 'solara_shield') shielded = true; },
    endOfRound: (c) => { meter.value = Math.max(0, meter.value - 1); c.push({ t: 'meter', value: meter.value }); },
    outcome: () => meter.value <= 0 && healed && shielded ? 'victory' : null,
  };
}

/** TRIAL OF SHADOW. Ordinary steel barely marks the Shade. Dash through its heavy blow, then strike with Umbra. */
export function wrathRule(): EncounterRule {
  return {
    breakable: false,
    status: (c) => c.enemies[0].intent.heavy ? 'A killing blow is coming. Dash through it, then answer with Shadow Strike.'
      : 'Steel barely marks it. Only Shadow Strike cuts deep.',
    modifyDamage: (_c, _t, damage, kind) => kind === 'steel' ? damage * 0.35 : damage,
  };
}

/** TRIAL OF UNITY. Two wards, and each sword can break only one of them. */
export function guardianRule(): EncounterRule {
  const wards = { sun: true, moon: true };
  let exposed = 0;
  const lower = (c: CombatManager, ward: 'sun' | 'moon', text: string) => {
    if (!wards[ward]) return;
    wards[ward] = false;
    c.push({ t: 'ward', ward, up: false });
    c.say(text);
    if (!wards.sun && !wards.moon) { exposed = 4; c.say('Both wards are down. The Guardian is exposed!'); }
  };
  return {
    breakable: false,
    status: (c) => !wards.sun && !wards.moon ? `Exposed! Strike now. The wards return in ${exposed} ${exposed === 1 ? 'round' : 'rounds'}.`
      : wards.sun ? 'The Sun Ward burns. Only Umbra\'s Shadow Strike can break it.'
        : c.enemies[0].intent.heavy ? 'Judgement is coming. Let it fall on Solara\'s Dawn Shield to break the Moon Ward.'
          : 'The Moon Ward holds. Only Judgement, turned back by the Dawn Shield, will break it.',
    modifyDamage: (_c, _t, damage) => wards.sun || wards.moon ? damage * 0.15 : damage,
    afterStrike: (c, _t, _k, action) => { if (action === 'umbra_strike') lower(c, 'sun', 'Shadow swallows the Sun Ward.'); },
    afterShield: (c, _e, heavy) => { if (heavy) lower(c, 'moon', 'Judgement breaks against the dawn, and the Moon Ward shatters with it.'); },
    endOfRound: (c) => {
      if (exposed > 0 && --exposed === 0) {
        wards.sun = wards.moon = true;
        c.push({ t: 'ward', ward: 'sun', up: true }); c.push({ t: 'ward', ward: 'moon', up: true });
        c.say('Light and shadow close around the Guardian once more.');
      }
    },
  };
}
