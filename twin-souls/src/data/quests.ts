/**
 * The main quest as an ordered list. The current objective is simply the first step whose flag
 * is not set yet, so there is no separate "quest stage" that could disagree with the save file.
 */
import type { Region } from '../world/VaultShape';

export interface QuestStep {
  id: string;
  /** Flag that marks this step as done. */
  done: string;
  objective: string;
  /** Alternative wording when another flag is set. */
  variants?: { flag: string; objective: string; target?: [number, number, number]; skip?: boolean }[];
  /** Compass marker, x y z. Left out when the player should search for themselves. */
  target?: [number, number, number];
  /** Another marker while Kael is in this part of the mountain, such as the stair that leads to the real one. */
  from?: Partial<Record<Region, [number, number, number]>>;
  xp: number;
}

/** Side stories are never required. The inventory lists the ones Kael has come across. The first matching step is shown. */
export interface SideStory { title: string; started: string[]; done: string; finished: string; steps: { flag?: string; text: string }[] }
export const SIDE_STORIES: SideStory[] = [
  { title: 'Names for the graves', started: ['names_asked'], done: 'graves_named', finished: 'Three graves by the chapel have names.',
    steps: [{ flag: 'names_known', text: 'Say the three names at the fresh graves, in the graveyard.' }, { flag: 'maren_met', text: 'Find three keepsakes in the ruined houses and show them to Maren.' }, { text: 'Find three keepsakes in the ruined houses. Somebody in the village would know whose they were.' }] },
  { title: 'The smith\'s strongbox', started: ['tam_told', 'dog_friend'], done: 'strongbox_open', finished: 'You wear, or carry, the last thing Garrick made.',
    steps: [{ flag: 'dog_friend', text: 'The key from Bramble\'s collar fits a strongbox in the smithy.' }, { text: 'Bramble is hiding in the smithy with the key on her collar. She will want food.' }] },
  { title: 'The boy in the rafters', started: ['tam_met'], done: 'tam_safe', finished: 'Tam is at the healer\'s house, complaining about soap.',
    steps: [{ flag: 'maren_met', text: 'Tell Tam, on the west street, that Maren will take him in.' }, { text: 'Find somebody who could look after Tam. There is smoke from a house on the east street.' }] },
  { title: 'Hesper\'s ewe', started: ['hesper_met'], done: 'ewe_thanked', finished: 'The ewe is home, and unrepentant.',
    steps: [{ flag: 'ewe_freed', text: 'The ewe has gone home. Hesper, at the standing stones, will want to know who found her.' }, { text: 'Hesper\'s last ewe ran east. Listen for her south of the east street.' }] },
  { title: 'A letter for Brannoc', started: ['letter_found'], done: 'letter_given', finished: 'Brannoc has his brother\'s letter.',
    steps: [{ flag: 'brannoc_helped', text: 'Give Brannoc his letter.' }, { text: 'The letter is for a Sergeant Brannoc. A wounded soldier may be sheltering on the south road.' }] },
];

export const QUEST_TITLE = 'What the Fire Uncovered';

export const MAIN_QUEST: QuestStep[] = [
  { id: 'square', done: 'reached_square', objective: 'Follow the road north into Harrowmere', target: [0, 0, -4], xp: 10 },
  { id: 'corin', done: 'corin_resolved', objective: 'The swords pull north, towards the chapel. Search the village first, or follow them', target: [0, 0, 25], xp: 0 },
  { id: 'descend', done: 'entered_underground', objective: 'Find another way beneath the village. The chapel may hide one', target: [0, 0, 44], xp: 30,
    variants: [{ flag: 'corin_saved', objective: 'Follow Corin to the tavern cellar', target: [-26, 0, 3] }] },
  { id: 'door', done: 'door_open', objective: 'Follow the pull of the swords through the tunnels', target: [-18, -7, 42], xp: 30 },
  { id: 'inscription', done: 'read_prophecy', objective: 'Descend into the ancient hall and read what is written at the altar', target: [20, -20, 42], xp: 30 },
  { id: 'light', done: 'trial_light', objective: 'Trial of Light: enter the northern chamber', target: [20, -20, 66], xp: 0 },
  { id: 'shadow', done: 'trial_shadow', objective: 'Trial of Shadow: enter the southern chamber', target: [20, -20, 20], xp: 0 },
  { id: 'unity', done: 'trial_unity', objective: 'Trial of Unity: face the Guardian in the eastern chamber', target: [50, -20, 42], xp: 0 },
  { id: 'return', done: 'chapter_complete', objective: 'Take the light at the altar back to the surface', target: [20, -20, 42], xp: 0 },
  { id: 'free', done: 'never', objective: 'The lights have gone up into the mountains. Follow the King\'s road north when you are ready', target: [15, 0, 49], xp: 0 },
];
