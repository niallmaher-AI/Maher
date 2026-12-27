/**
 * What each chapter is made of. The rest of the game asks this table instead of asking which chapter it is, so that a new
 * chapter needs one entry here, a save slot (SaveManager.ts), a way to begin (Chapters.ts) and a score (audio/scores).
 */
import type { Chapter } from '../game/GameState';
import { CITY_FINDS, CITY_INTERACTIONS, CITY_PATROLS, CITY_QUEST, CITY_STORIES, CITY_TITLE, CITY_TRIGGERS } from './city';
import { PATROLS, type PatrolDef } from './enemies';
import { INTERACTIONS, TRIGGERS, type InteractionDef, type TriggerDef } from './interactions';
import { CAMP_FINDS, CAMP_INTERACTIONS, CAMP_PATROLS, CAMP_QUEST, CAMP_STORIES, CAMP_TITLE, CAMP_TRIGGERS } from './camp';
import { ARCHIVE_FINDS, ARCHIVE_INTERACTIONS, ARCHIVE_PATROLS, ARCHIVE_QUEST, ARCHIVE_STORIES, ARCHIVE_TITLE, ARCHIVE_TRIGGERS } from './archive';
import { MOOR_FINDS, MOOR_INTERACTIONS, MOOR_PATROLS, MOOR_QUEST, MOOR_STORIES, MOOR_TITLE, MOOR_TRIGGERS } from './moor';
import { FALLEN_FINDS, FALLEN_INTERACTIONS, FALLEN_PATROLS, FALLEN_QUEST, FALLEN_STORIES, FALLEN_TITLE, FALLEN_TRIGGERS } from './fallen';
import { LAST_FINDS, LAST_INTERACTIONS, LAST_PATROLS, LAST_QUEST, LAST_STORIES, LAST_TITLE, LAST_TRIGGERS } from './last';
import { QUIET_FINDS, QUIET_INTERACTIONS, QUIET_PATROLS, QUIET_QUEST, QUIET_STORIES, QUIET_TITLE, QUIET_TRIGGERS } from './quiet';
import { MOUNTAIN_FINDS, MOUNTAIN_INTERACTIONS, MOUNTAIN_PATROLS, MOUNTAIN_QUEST, MOUNTAIN_STORIES, MOUNTAIN_TITLE, MOUNTAIN_TRIGGERS } from './mountain';
import { UNDER_FINDS, UNDER_INTERACTIONS, UNDER_PATROLS, UNDER_QUEST, UNDER_STORIES, UNDER_TITLE, UNDER_TRIGGERS } from './under';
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
  /** How the menus speak of it: where it is, the ready-made Kael who can begin it, and the words for setting out to it and for its land. */
  about: string; ready: string; follow: string; land: string; road: string;
}
export const CHAPTERS: Record<Chapter, ChapterDef> = {
  1: { word: 'One', title: QUEST_TITLE, place: 'Harrowmere', interactions: INTERACTIONS, triggers: TRIGGERS, patrols: PATROLS, quest: MAIN_QUEST, stories: SIDE_STORIES, finds: [], building: false, complete: 'chapter_complete',
    about: '', ready: '', follow: '', land: 'Harrowmere', road: 'The road north' },
  2: { word: 'Two', title: MOUNTAIN_TITLE, place: 'this mountain', interactions: MOUNTAIN_INTERACTIONS, triggers: MOUNTAIN_TRIGGERS, patrols: MOUNTAIN_PATROLS, quest: MOUNTAIN_QUEST, stories: MOUNTAIN_STORIES, finds: MOUNTAIN_FINDS, building: true, complete: 'chapter_two_complete',
    about: 'Cairn Pass, and the fortress of Cairnhold.', ready: 'Level 4, with both swords, their four powers and a good coat.', follow: 'Follow the lights into Chapter Two', land: 'the mountain', road: 'The King\'s road' },
  3: { word: 'Three', title: CITY_TITLE, place: 'this city', interactions: CITY_INTERACTIONS, triggers: CITY_TRIGGERS, patrols: CITY_PATROLS, quest: CITY_QUEST, stories: CITY_STORIES, finds: CITY_FINDS, building: true, complete: 'chapter_three_complete',
    about: 'The King\'s own city, after everybody has gone.', ready: 'Level 8, in garrison mail, with both swords and their four powers. He refused the army on the mountain.', follow: 'Follow the King\'s road into Chapter Three', land: 'the city', road: 'The stair behind the throne' },
  4: { word: 'Four', title: UNDER_TITLE, place: 'the older city', interactions: UNDER_INTERACTIONS, triggers: UNDER_TRIGGERS, patrols: UNDER_PATROLS, quest: UNDER_QUEST, stories: UNDER_STORIES, finds: UNDER_FINDS, building: false, complete: 'chapter_four_complete',
    about: 'The older city that lies beneath the King\'s.', ready: 'Level 10, in a watch captain\'s breastplate, with both swords and their four powers. He refused the army, and rang the great bell.', follow: 'Go down the stair into Chapter Four', land: 'the older city', road: 'The stair' },
  5: { word: 'Five', title: CAMP_TITLE, place: 'the south road', interactions: CAMP_INTERACTIONS, triggers: CAMP_TRIGGERS, patrols: CAMP_PATROLS, quest: CAMP_QUEST, stories: CAMP_STORIES, finds: CAMP_FINDS, building: true, complete: 'chapter_five_complete',
    about: 'The camp on the south road, where everybody was sent.', ready: 'Level 12, in the harness of the older city, with both swords and their four powers. He told them who they were, and Dame Idony is with him.', follow: 'Go up to the living, and into Chapter Five', land: 'the camp', road: 'The road north' },
  6: { word: 'Six', title: ARCHIVE_TITLE, place: 'this island', interactions: ARCHIVE_INTERACTIONS, triggers: ARCHIVE_TRIGGERS, patrols: ARCHIVE_PATROLS, quest: ARCHIVE_QUEST, stories: ARCHIVE_STORIES, finds: ARCHIVE_FINDS, building: false, complete: 'chapter_six_complete',
    about: 'Greywater, an island where everything is written down.', ready: 'Level 14, in the wallwarden\'s harness, with both swords and their four powers. The camp was held, the dead were let in, and Dame Idony is with him.', follow: 'Take Hesper\'s boat into Chapter Six', land: 'the island', road: 'Hesper\'s boat' },
  7: { word: 'Seven', title: MOOR_TITLE, place: 'this moor', interactions: MOOR_INTERACTIONS, triggers: MOOR_TRIGGERS, patrols: MOOR_PATROLS, quest: MOOR_QUEST, stories: MOOR_STORIES, finds: MOOR_FINDS, building: false, complete: 'chapter_seven_complete',
    about: 'The high moor, and the quarry where the swords were made.', ready: 'Level 16, in the harness of the Keeper of Names, with one sword and half his powers. The kingdom has been told the truth, and Dame Idony is with him.', follow: 'Follow her up on to the moor, into Chapter Seven', land: 'the moor', road: 'The First Cut' },
  8: { word: 'Eight', title: QUIET_TITLE, place: 'this country', interactions: QUIET_INTERACTIONS, triggers: QUIET_TRIGGERS, patrols: QUIET_PATROLS, quest: QUIET_QUEST, stories: QUIET_STORIES, finds: QUIET_FINDS, building: false, complete: 'chapter_eight_complete',
    about: 'A very quiet country, on the other side of a doorstep.', ready: 'Level 18, in the quarrymen\'s harness, with both swords again and all of their powers. He refused the army on the mountain, and Dame Idony is with him.', follow: 'Go back to the First Cut, and into Chapter Eight', land: 'the quiet country', road: 'The road to Ostrey' },
  9: { word: 'Nine', title: FALLEN_TITLE, place: 'Ostrey', interactions: FALLEN_INTERACTIONS, triggers: FALLEN_TRIGGERS, patrols: FALLEN_PATROLS, quest: FALLEN_QUEST, stories: FALLEN_STORIES, finds: FALLEN_FINDS, building: false, complete: 'chapter_nine_complete',
    about: 'Ostrey again, and this time there are people in it.', ready: 'Level 20, in the white steel of the front rank, with both swords. He refused the army on the mountain and owes the dead nothing, and Dame Idony is with him.', follow: 'Go to Ostrey, and into Chapter Nine', land: 'Ostrey', road: 'The palace doors' },
  10: { word: 'Ten', title: LAST_TITLE, place: 'this kingdom', interactions: LAST_INTERACTIONS, triggers: LAST_TRIGGERS, patrols: LAST_PATROLS, quest: LAST_QUEST, stories: LAST_STORIES, finds: LAST_FINDS, building: false, complete: 'chapter_ten_complete',
    about: 'What is below the door. The last chapter.', ready: 'Level 22, in his own harness, with both swords. He let the King live and owes the dead nothing, and Dame Idony is with him.', follow: 'Go down, into Chapter Ten', land: 'the last stair', road: 'Harrowmere' },
};
export const ALL_CHAPTERS = Object.keys(CHAPTERS).map(Number) as Chapter[];
