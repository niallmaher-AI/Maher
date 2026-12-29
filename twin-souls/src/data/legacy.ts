/**
 * What earlier choices mean for the end of the story. Like reputation.ts this is worked out from the story flags whenever it
 * is needed, so nothing extra is saved and old saves count too. Every chapter adds its own lines here.
 *
 *  HOPES    decide whether the hopeful ending of Chapter Ten opens. A player who misses it is told what would have changed
 *           it (Niall's decision), and `missed` is that sentence.
 *  LEANINGS say which sword Kael has listened to, which decides who stays with him in Chapter Seven.
 */
import type { Condition } from '../story/Script';
import type { Chapter } from '../game/GameState';

export interface Hope { id: string; chapter: Chapter; about: string; if: Condition[]; /** Or this instead. */ or?: Condition[]; missed: string }
export const HOPES: Hope[] = [
  { id: 'corin', chapter: 1, about: 'Corin was reached, and not cut down', if: [{ flag: 'corin_saved' }], missed: 'In Harrowmere, Corin could have been reached with words before his body failed.' },
  { id: 'watch', chapter: 2, about: 'Dunn and Ferris were called by their names', if: [{ flag: 'watch_called' }], missed: 'Beneath Cairnhold, two men of the west watch were waiting for somebody to say their names.' },
  { id: 'army', chapter: 2, about: 'The army of the dead was refused', if: [{ flag: 'm_choice', is: 'refuse' }], missed: 'On the mountain, General Thrale\'s army could have been refused. An army is one more thing that holds the dead.' },
  { id: 'idony', chapter: 3, about: 'Idony was forgiven', if: [{ flag: 'idony_told', is: 'forgiven' }], or: [{ flag: 'ln_idony_told' }], missed: 'In Ostrey, Idony asked for forgiveness without saying so. At the foot of the last stair she asked again.' },
  { id: 'boy', chapter: 4, about: 'Nobody was left below: the boy went home, or never had to come', if: [{ flag: 'boy_home' }], or: [{ notFlag: 'boy_below' }], missed: 'A boy with a wooden sword was sitting by a fire beneath Ostrey, waiting to be sent home.' },
  { id: 'truth', chapter: 4, about: 'The swords were told who they had been', if: [{ flag: 'u_choice', is: 'told' }], missed: 'In the children\'s house, the swords could have been told who they were. He can only be answered by somebody who knows what he is to them.' },
  { id: 'nan', chapter: 4, about: 'Nan had her answer', if: [{ flag: 'nan_settled' }], or: [{ flag: 'ln_nan_told' }], missed: 'Nan asked whether the children were coming home, and nobody told her.' },
  { id: 'guard', chapter: 4, about: 'The King\'s guard yielded, and were let go', if: [{ flag: 'guard_fate', is: 'relieved' }], missed: 'The King\'s guard yielded in a fair fight, and could have been let go. It was the first proof that he can be made to open his hand.' },
  { id: 'camp', chapter: 5, about: 'The dead were let in among the living', if: [{ flag: 'camp_dead', is: 'in' }], missed: 'On the south road, the dead asked to stand inside the wall with the living, and could have been let in.' },
  { id: 'marshal', chapter: 5, about: 'The King\'s Marshal was allowed to live', if: [{ flag: 'marshal_fate', is: 'spared' }], missed: 'The King\'s Marshal yielded, and could have been made to live with what he had come to do.' },
  { id: 'archivist', chapter: 6, about: 'The Archivist lived to write down what had really happened', if: [{ flag: 'archivist_fate', is: 'spared' }], missed: 'On Greywater, the Archivist yielded, and could have been told to write down what had really happened.' },
  { id: 'pell', chapter: 6, about: 'Somebody signed for the garrison of Cairnhold', if: [{ flag: 'gw_form_done' }], or: [{ flag: 'ln_form' }], missed: 'Quartermaster Pell walked along the bottom of the sea for a signature, and nobody signed.' },
  { id: 'smith', chapter: 7, about: 'The man who made the swords was forgiven for it', if: [{ flag: 'smith_fate', is: 'forgiven' }], missed: 'On the high moor, the man who made the swords asked whether he had done wrong, and could have been told to light his fire again.' },
  { id: 'debt', chapter: 8, about: 'Nobody was left standing in Kael\'s place among the dead', if: [{ flag: 'debt_met' }], missed: 'Sergeant Kerrow offered to stand in Kael\'s place among the dead, and could have been told no.' },
  { id: 'king', chapter: 9, about: 'The King was allowed to put down his crown', if: [{ flag: 'king_fate', is: 'spared' }], or: [{ flag: 'king_fate', is: 'daughter' }], missed: 'The King yielded, and Kael carried out the sentence himself. He might have been let live, or his daughter might have been asked.' },
  { id: 'gatekeeper', chapter: 8, about: 'The Gatekeeper of the dead was given back his own name', if: [{ flag: 'gate_fate', is: 'named' }], missed: 'The Gatekeeper had forgotten what he was called. It was written on the first page of the oldest book in his lodge.' },
];

export type Sword = 'solara' | 'umbra';
export interface Leaning { to: Sword; chapter: Chapter; about: string; if: Condition[] }
export const LEANINGS: Leaning[] = [
  { to: 'solara', chapter: 3, about: 'You chose the ones that you could see', if: [{ flag: 'ch3_bell', is: 'rung' }] },
  { to: 'umbra', chapter: 3, about: 'You counted the ones that you could not see', if: [{ flag: 'ch3_bell', is: 'silent' }] },
  { to: 'umbra', chapter: 4, about: 'You told them the truth, as Umbra would have wished', if: [{ flag: 'u_choice', is: 'told' }] },
  { to: 'solara', chapter: 4, about: 'You kept the truth from them, as Solara had asked', if: [{ flag: 'u_choice', is: 'kept' }] },
  { to: 'solara', chapter: 4, about: 'You let the King\'s guard go', if: [{ flag: 'guard_fate', is: 'relieved' }] },
  { to: 'umbra', chapter: 4, about: 'You did what the King\'s guard had coming to them', if: [{ flag: 'guard_fate', is: 'slain' }] },
  { to: 'solara', chapter: 5, about: 'You opened the wall to the dead', if: [{ flag: 'camp_dead', is: 'in' }] },
  { to: 'umbra', chapter: 5, about: 'You would not let anything in that might turn', if: [{ flag: 'camp_dead', is: 'out' }] },
  { to: 'solara', chapter: 5, about: 'You let the Marshal live', if: [{ flag: 'marshal_fate', is: 'spared' }] },
  { to: 'umbra', chapter: 5, about: 'You finished the Marshal', if: [{ flag: 'marshal_fate', is: 'slain' }] },
  { to: 'umbra', chapter: 6, about: 'You told the kingdom the truth at once, as Umbra had asked', if: [{ flag: 'truth_out', is: 'published' }] },
  { to: 'solara', chapter: 6, about: 'You kept the truth until it could be borne, as Solara had asked', if: [{ flag: 'truth_out', is: 'held' }] },
  { to: 'solara', chapter: 6, about: 'You let the Archivist live', if: [{ flag: 'archivist_fate', is: 'spared' }] },
  { to: 'umbra', chapter: 6, about: 'You finished the Archivist', if: [{ flag: 'archivist_fate', is: 'slain' }] },
];
