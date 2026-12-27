/** Where each chapter begins, and what Kael brings with him from one to the next. */
import { PLAYER } from '../data/balance';
import { BASIC_ABILITIES } from '../data/abilities';
import { MOUNTAIN_START } from '../data/mountain';
import { newSky } from '../world/Weather';
import { newGame, type SaveData } from './GameState';

/** Chapter One can be carried forward once its ending has been seen. */
export const canCarryOver = (save: SaveData | null): save is SaveData => !!save?.flags.chapter_complete;

/** A copy of a finished Chapter One, standing at the foot of the pass. The original save is not touched. */
export function carryOver(from: SaveData): SaveData {
  const old = structuredClone(from), f = old.flags;
  return onTheMountain({ ...old, flags: { ...f, corin_fate: f.corin_saved ? 'saved' : f.corin_lost ? 'lost' : 'unknown' } });
}

/** A ready-made Kael, for players who start here. He matches the shortest route through Chapter One. */
export function readyMade(): SaveData {
  const d = newGame(), { might, vigour, spirit, guard } = PLAYER.startingAttributes;
  // Level 4 brings six attribute points. They are spent evenly, so that nobody has to choose before the first fight.
  d.stats.level = 4; d.stats.attributes = { might: might + 2, vigour: vigour + 2, spirit: spirit + 1, guard: guard + 1 };
  d.gold = 60; d.skills = [...BASIC_ABILITIES];
  d.inventory = { umbra: 1, solara: 1, brigandine: 1, potion: 3, ration: 2, rope: 1, tools: 1 };
  d.equipment = { mainHand: 'umbra', offHand: 'solara', armour: 'brigandine' };
  d.flags = { swords_stirred: true, corin_fate: 'unknown', ready_made: true };
  return onTheMountain(d);
}

function onTheMountain(d: SaveData): SaveData {
  // More than Kael can have. Game.begin() lowers it to his maximum.
  d.stats.health = 9999;
  return { ...d, chapter: 2, savedAt: 0, playSeconds: 0, player: { ...MOUNTAIN_START }, discovered: [], explored: [], built: [], gathered: [], sky: newSky('mountain') };
}
