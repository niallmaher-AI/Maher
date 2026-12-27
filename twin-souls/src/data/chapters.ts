/**
 * What each chapter is made of. The rest of the game asks this table instead of asking which chapter it is, so that a new
 * chapter needs one entry here, a save slot (SaveManager.ts), a way to begin (Chapters.ts) and a score (audio/scores).
 */
import type { Chapter } from '../game/GameState';
import { CITY_FINDS, CITY_INTERACTIONS, CITY_PATROLS, CITY_QUEST, CITY_STORIES, CITY_TITLE, CITY_TRIGGERS } from './city';
import { PATROLS, type PatrolDef } from './enemies';
import { INTERACTIONS, TRIGGERS, type InteractionDef, type TriggerDef } from './interactions';
import { MOUNTAIN_FINDS, MOUNTAIN_INTERACTIONS, MOUNTAIN_PATROLS, MOUNTAIN_QUEST, MOUNTAIN_STORIES, MOUNTAIN_TITLE, MOUNTAIN_TRIGGERS } from './mountain';
import { MAIN_QUEST, QUEST_TITLE, SIDE_STORIES, type QuestStep, type SideStory } from './quests';

export interface ChapterDef {
  word: string; title: string;
  /** Said when Kael falls: "The dead of ... do not rest here." */
  place: string;
  interactions: InteractionDef[]; triggers: TriggerDef[]; patrols: PatrolDef[];
  quest: QuestStep[]; stories: SideStory[];
  /** Flags of the hidden things that the end of the chapter counts. */
  finds: string[];
  /** May Kael gather and build? */
  building: boolean;
  /** The flag that ends the chapter, and lets its Kael be carried into the next. */
  complete: string;
}
export const CHAPTERS: Record<Chapter, ChapterDef> = {
  1: { word: 'One', title: QUEST_TITLE, place: 'Harrowmere', interactions: INTERACTIONS, triggers: TRIGGERS, patrols: PATROLS, quest: MAIN_QUEST, stories: SIDE_STORIES, finds: [], building: false, complete: 'chapter_complete' },
  2: { word: 'Two', title: MOUNTAIN_TITLE, place: 'this mountain', interactions: MOUNTAIN_INTERACTIONS, triggers: MOUNTAIN_TRIGGERS, patrols: MOUNTAIN_PATROLS, quest: MOUNTAIN_QUEST, stories: MOUNTAIN_STORIES, finds: MOUNTAIN_FINDS, building: true, complete: 'chapter_two_complete' },
  3: { word: 'Three', title: CITY_TITLE, place: 'this city', interactions: CITY_INTERACTIONS, triggers: CITY_TRIGGERS, patrols: CITY_PATROLS, quest: CITY_QUEST, stories: CITY_STORIES, finds: CITY_FINDS, building: true, complete: 'chapter_three_complete' },
};
export const ALL_CHAPTERS = Object.keys(CHAPTERS).map(Number) as Chapter[];
