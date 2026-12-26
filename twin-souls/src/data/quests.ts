/**
 * The main quest as an ordered list. The current objective is simply the first step whose flag
 * is not set yet, so there is no separate "quest stage" that could disagree with the save file.
 */
export interface QuestStep {
  id: string;
  /** Flag that marks this step as done. */
  done: string;
  objective: string;
  /** Alternative wording when another flag is set. */
  variants?: { flag: string; objective: string; target?: [number, number, number]; skip?: boolean }[];
  /** Compass marker, x y z. Left out when the player should search for themselves. */
  target?: [number, number, number];
  xp: number;
}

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
  { id: 'free', done: 'never', objective: 'The first chapter is complete. Harrowmere is yours to explore', xp: 0 },
];
