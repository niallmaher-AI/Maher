/**
 * What "The story so far" can say, in story order. A line is told once its flag is set. `chapter` is only needed to tell a
 * line in another chapter than the one being played; left out, it belongs to whichever chapter has the flag.
 */
import type { Chapter } from '../game/GameState';

export interface RecapLine { flag: string; chapter?: Chapter; text: string }
export const RECAP: RecapLine[] = [
  { chapter: 1, flag: 'reached_square', text: 'Kael came back to Harrowmere, the village he once refused to burn. Somebody else had burned it.' },
  { chapter: 1, flag: 'wren_freed', text: 'He dug Wren Hale out from beneath her father\'s workshop.' },
  { chapter: 1, flag: 'corin_saved', text: 'Her father Corin rose against him as one of the Forsaken. Kael reached the man inside, and Corin showed him the tavern hatch.' },
  { chapter: 1, flag: 'corin_lost', text: 'Her father Corin rose against him as one of the Forsaken, and fell by his hand.' },
  { chapter: 1, flag: 'entered_underground', text: 'Following the pull of his swords, he found a way beneath the village.' },
  { chapter: 1, flag: 'door_open', text: 'A great stone door opened for the two swords, and for nothing else.' },
  { chapter: 1, flag: 'read_prophecy', text: 'In the Sanctuary of Two Souls he read of a darkness to come, and of a betrayed knight who would carry both blades.' },
  { chapter: 1, flag: 'trial_light', text: 'He stood until dawn in the Trial of Light.' },
  { chapter: 1, flag: 'trial_shadow', text: 'He faced his own likeness in the Trial of Shadow.' },
  { chapter: 1, flag: 'trial_unity', text: 'He overcame the Guardian, and Solara and Umbra woke in his hands.' },
  { chapter: 1, flag: 'chapter_complete', text: 'He carried their light back up to the village.' },

  { chapter: 2, flag: 'm_ravine', text: 'Marching lights led Kael up Cairn Pass, to a gorge with no bridge.' },
  { chapter: 2, flag: 'm_crossed', text: 'He built his own way across.' },
  { chapter: 2, flag: 'scout_found', text: 'On a high ledge he found the last camp of a scout called Wick.' },
  { chapter: 2, flag: 'm_challenged', text: 'At the gate of Cairnhold a dead sergeant, Maud Kerrow, asked for his name.' },
  { chapter: 2, flag: 'm_admitted', text: 'She let him in, once he had wiped his boots.' },
  { chapter: 2, flag: 'm_watch_found', text: 'Two men of the west watch had taken off their helmets and gone down into the dark.' },
  { chapter: 2, flag: 'towers_met', text: 'He built a bridge between two watchmen who each believed the other dead.' },
  { chapter: 2, flag: 'm_roll_called', text: 'When the roll was called, voices answered from beneath the floor, and a black door opened.' },
  { chapter: 2, flag: 'watch_called', text: 'In the vault he called Dunn and Ferris back by their names.' },
  { chapter: 2, flag: 'm_rank_stilled', text: 'He broke the First Rank, and the nameless dead beneath Cairnhold sat down to rest.' },
  { chapter: 2, flag: 'thrale_met', text: 'General Thrale told him who had sealed the pass, with four hundred and twelve people inside it.' },

  { chapter: 3, flag: 'ch3_canal', text: 'Kael came to Ostrey, the King\'s city, and found it empty. The King had sent everybody away.' },
  { chapter: 3, flag: 'ch3_crossed', text: 'He read the lock-keeper\'s board, set the water to rights, and crossed the canal on a grain barge.' },
  { chapter: 3, flag: 'idony_met', text: 'In the almshouse he found Dame Idony Marsh, who once read the charge at his trial, watching over forty people who cannot be woken.' },
  { chapter: 3, flag: 'ch3_wardens', text: 'He laid the two wardens of the bell tower to rest.' },
  { chapter: 3, flag: 'ch3_bell', text: 'He stood before the great bell of Ostrey, and made his choice.' },
  { chapter: 3, flag: 'ch3_kings', text: 'He set four stone kings looking the right way, and the palace opened.' },
  { chapter: 3, flag: 'ch3_herald', text: 'The King\'s Herald, who had been the first to answer the voice beneath the throne, was given his silence back.' },
];
