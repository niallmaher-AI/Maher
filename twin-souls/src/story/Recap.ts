/**
 * "The story so far", worked out from the same flags as everything else, so it can never disagree with the saved game.
 * To cover a new part of the story, add a line for its flag to data/recap.ts.
 */
import type { SaveData } from '../game/GameState';
import { RECAP } from '../data/recap';

export interface Recap { events: string[]; choices: string[] }
/** The latest few events and choices, oldest first. */
export function storySoFar(save: SaveData, events = 4, choices = 3): Recap {
  return {
    events: RECAP.filter((r) => (r.chapter ?? save.chapter) === save.chapter && save.flags[r.flag] && (!r.is || save.flags[r.flag] === r.is)).map((r) => r.text).slice(-events),
    choices: save.decisions.map((d) => d.text).slice(-choices),
  };
}
