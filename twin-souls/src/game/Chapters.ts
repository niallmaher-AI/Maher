/** Where each chapter begins, and what Kael brings with him from one to the next. */
import { PLAYER } from '../data/balance';
import { BASIC_ABILITIES } from '../data/abilities';
import { CHAPTERS } from '../data/chapters';
import { CITY_START } from '../data/city';
import { climateOf } from '../data/climates';
import { MOUNTAIN_START } from '../data/mountain';
import { newSky } from '../world/Weather';
import { newGame, START_POSITION, type Chapter, type SaveData } from './GameState';

const STARTS: Record<Chapter, { x: number; y: number; z: number; yaw: number }> = { 1: START_POSITION, 2: MOUNTAIN_START, 3: CITY_START };

/** A chapter can be carried forward once its ending has been seen. */
export const canCarryOver = (save: SaveData | null): save is SaveData => !!save?.flags[CHAPTERS[save.chapter].complete];

/** A copy of a finished chapter, standing at the start of the next one. The original save is not touched. */
export function carryOver(from: SaveData): SaveData {
  const old = structuredClone(from), f = old.flags, next = Math.min(3, old.chapter + 1) as Chapter;
  return arriveIn(next, next === 2 ? { ...old, flags: { ...f, corin_fate: f.corin_saved ? 'saved' : f.corin_lost ? 'lost' : 'unknown' } } : old);
}

/** A ready-made Kael, for players who start here. He matches the shortest route through the chapters before. */
export function readyMade(chapter: Chapter = 2): SaveData {
  const d = newGame(), { might, vigour, spirit, guard } = PLAYER.startingAttributes, late = chapter === 3;
  // Each level brings two attribute points. They are spent for him, so that nobody has to choose before the first fight.
  d.stats.level = late ? 8 : 4; d.stats.attributes = late ? { might: might + 6, vigour: vigour + 5, spirit: spirit + 2, guard: guard + 1 } : { might: might + 2, vigour: vigour + 2, spirit: spirit + 1, guard: guard + 1 };
  d.gold = late ? 120 : 60; d.skills = [...BASIC_ABILITIES];
  d.inventory = { umbra: 1, solara: 1, potion: late ? 4 : 3, ration: 2, rope: 1, tools: 1, ...(late ? { garrison_mail: 1, banner_ring: 1, white_cloak: 1 } : { brigandine: 1 }) };
  d.equipment = { mainHand: 'umbra', offHand: 'solara', ...(late ? { armour: 'garrison_mail', trinket: 'banner_ring', cloak: 'white_cloak' } : { armour: 'brigandine' }) };
  d.flags = { swords_stirred: true, corin_fate: 'unknown', ready_made: true, ...(late ? { m_choice: 'refuse', chapter_complete: true, chapter_two_complete: true } : {}) };
  return arriveIn(chapter, d);
}

function arriveIn(chapter: Chapter, d: SaveData): SaveData {
  // More than Kael can have. Game.begin() lowers it to his maximum.
  d.stats.health = 9999;
  return { ...d, chapter, savedAt: 0, playSeconds: 0, player: { ...STARTS[chapter] }, discovered: [], explored: [], built: [], gathered: [], sky: newSky(climateOf(chapter)) };
}
