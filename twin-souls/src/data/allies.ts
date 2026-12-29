/**
 * Who can fight beside Kael, and how. One at a time, and they act by themselves after his turn (Niall's decision). An ally
 * cannot be hurt, so nobody has to be looked after in a fight.
 *
 * To add one: write an entry here, set the flag when they join, and clear it when they leave.
 */
import type { LookId } from '../player/PersonModel';

/** What an ally does in a fight. Each turn it does the first of these that is needed, and otherwise strikes. */
export interface Ally {
  name: string;
  /** Damage of an ordinary strike, before armour. */
  power: number;
  /** Said as they strike. {foe} is who they strike. */
  strikes?: string;
  /** Binds Kael's wounds when his health is below this share. Then not again for so many rounds. */
  tends?: { below: number; heals: number; every: number; says: string };
  /** Steps in front of a heavy blow that Kael has not broken, and takes this share of it. */
  covers?: { share: number; every: number; says: string };
}
export interface AllyDef extends Ally {
  id: string;
  /** They are with Kael while this flag is set. */
  flag: string; look: LookId; talk: string;
  /** What they say in the chapters where they have something else to say. */
  talks?: Partial<Record<number, string>>;
  /** One of the dead, who can only be with him in their own country. The living wait for him outside it. */
  quiet?: true;
}

export const ALLIES: AllyDef[] = [
  { id: 'idony', name: 'Dame Idony', flag: 'with_idony', look: 'idonyArmed', talk: 'idony_under', talks: { 5: 'idony_camp', 6: 'gw_idony', 7: 'mq_idony', 9: 'fk_idony', 10: 'ln_idony' }, power: 12, strikes: 'Idony steps in under {foe}\'s guard.',
    tends: { below: 0.45, heals: 28, every: 4, says: '"Hold still." Idony has a bandage round your arm before you have noticed that it is bleeding.' },
    covers: { share: 0.45, every: 3, says: 'Idony has seen it coming. Her shield is already up in front of you both.' } },
  // He hits harder than Idony, and covers less often. He does not know how to bandage anybody.
  { id: 'corin', name: 'Corin', flag: 'with_corin', look: 'corinSaved', talk: 'camp_corin', talks: { 6: 'gw_corin', 7: 'mq_corin', 9: 'fk_corin', 10: 'ln_ally_corin' }, power: 17, strikes: 'Corin brings the hammer down on {foe}, as if it were a hoop.',
    covers: { share: 0.4, every: 4, says: '"Not him," says Corin, and puts a shoulder in the way of it.' } },
  // Idony's elder sister, who has been bandaging people for longer. The boathook is for keeping things off.
  { id: 'edda', name: 'Edda Marsh', flag: 'with_edda', look: 'edda', talk: 'rd_edda', quiet: true, power: 15, strikes: 'Edda gets the boathook round {foe}\'s ankle, and pulls.',
    tends: { below: 0.45, heals: 34, every: 4, says: '"Sit up." Edda has torn a strip off a hundred hours of lace, and it is round your ribs.' },
    covers: { share: 0.42, every: 4, says: '"Oh no you do not," says Edda, and the boathook is in the way.' } },
];
export const allyWith = (flags: Record<string, unknown>, chapter = 0): AllyDef | undefined => ALLIES.find((a) => flags[a.flag] && !!a.quiet === (chapter === 8));
