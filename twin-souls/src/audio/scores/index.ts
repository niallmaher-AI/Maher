/**
 * Every chapter's music and background sound. To add a chapter: copy one of the files here, write its tunes, and add it to
 * SCORES. A chapter with no entry borrows the last one, so that a new chapter is never silent.
 */
import { CHAPTER_ONE } from './chapterOne';
import { CHAPTER_TWO } from './chapterTwo';
import { CHAPTER_THREE } from './chapterThree';
import { CHAPTER_FOUR } from './chapterFour';
import { CHAPTER_FIVE } from './chapterFive';
import { CHAPTER_SIX } from './chapterSix';
import { CHAPTER_SEVEN } from './chapterSeven';
import { CHAPTER_EIGHT } from './chapterEight';
import { CHAPTER_NINE } from './chapterNine';
import { CHAPTER_TEN } from './chapterTen';
import type { Piece, Place, Scene, Score } from './types';

export const SCORES: Score[] = [CHAPTER_ONE, CHAPTER_TWO, CHAPTER_THREE, CHAPTER_FOUR, CHAPTER_FIVE, CHAPTER_SIX, CHAPTER_SEVEN, CHAPTER_EIGHT, CHAPTER_NINE, CHAPTER_TEN];
export const scoreFor = (chapter: number): Score => SCORES[chapter - 1] ?? SCORES[SCORES.length - 1];

const own = <T>(map: Partial<Record<Place, T>>, place: Place): T => map[place] ?? map[place === 'peace' ? 'surface' : place] ?? Object.values(map)[0]!;
export const pieceFor = (chapter: number, place: Place, fighting: boolean): Piece => { const s = scoreFor(chapter); return fighting ? s.combat : own(s.music, place); };
export const sceneFor = (chapter: number, place: Place): Scene => own(scoreFor(chapter).scenes, place);
