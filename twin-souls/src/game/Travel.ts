/**
 * Going back to earlier places. The story keeps its own chapter; only the place around Kael changes. What he has built,
 * gathered and seen belongs to a place, so it is put away when he leaves and brought out again when he returns.
 */
import { VISITS } from '../data/visits';
import { startOf } from './Chapters';
import type { Chapter, PlaceMemory, SaveData } from './GameState';

const memory = (d: PlaceMemory): PlaceMemory => ({ built: d.built, gathered: d.gathered, explored: d.explored, discovered: d.discovered });

/**
 * The saved game as it is once Kael has arrived. `earlier` is the save of the chapter that was set there, for players who
 * finished it before places were remembered. It is not used for a ready-made Kael, because he never was that Kael.
 */
export function travelTo(from: SaveData, to: Chapter, earlier: SaveData | null = null): SaveData {
  const d = structuredClone(from), here = d.visiting ?? d.chapter, visit = to === d.chapter ? undefined : to;
  if (to === here || (visit && !VISITS[visit])) return d;
  const places = { ...d.places, [here]: memory(d) }, there = places[to] ?? (earlier && !d.flags.ready_made ? memory(structuredClone(earlier)) : { built: [], gathered: [], explored: [], discovered: [] });
  delete places[to];
  return { ...d, ...there, places, visiting: visit, player: { ...(visit ? VISITS[visit]!.arrive : startOf(to)) } };
}
export const placeOf = (d: SaveData): Chapter => d.visiting ?? d.chapter;
