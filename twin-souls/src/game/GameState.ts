/**
 * GameState holds everything that must survive a save, plus the current "mode".
 *
 * Two ideas keep the rest of the code simple:
 *  1. Story progress is a set of named FLAGS ("door_open", "corin_saved"). The world, quests, dialogue and
 *     map all read the same flags, so loading a save is just "restore the flags and redraw".
 *  2. Only one MODE is active at a time. Movement only runs in 'explore', turns only in 'combat', and so on,
 *     so the systems cannot fight each other for the player's input.
 */
import { STARTING_EQUIPMENT, STARTING_GOLD, STARTING_INVENTORY, type EquipSlot } from '../data/items';
import type { SavedPiece } from '../building/BuildPlan';
import { newSky, type SkySave } from '../world/Weather';
import { PLAYER, SPIRIT_ENERGY } from '../data/balance';

export type GameMode = 'menu' | 'explore' | 'dialogue' | 'combat' | 'panel' | 'paused' | 'scripted';

export type Attribute = 'might' | 'vigour' | 'spirit' | 'guard';
export type FlagValue = boolean | number | string;

/** A choice the player made, kept in words so that it can be shown back to them. */
export interface Decision { id: string; text: string }

export type Chapter = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** What Kael has changed and seen in a place, kept while he is somewhere else. */
export interface PlaceMemory { built: SavedPiece[]; gathered: string[]; explored: string[]; discovered: string[] }

export interface SaveData {
  version: 1;
  /** Each chapter is saved separately. Saves from before Chapter Two do not have this, and are Chapter One. */
  chapter: Chapter;
  savedAt: number;
  playSeconds: number;
  player: { x: number; y: number; z: number; yaw: number };
  stats: {
    level: number; xp: number; attributePoints: number;
    attributes: Record<Attribute, number>;
    health: number; energy: number;
  };
  gold: number;
  inventory: Record<string, number>;
  equipment: Partial<Record<EquipSlot, string>>;
  /** Unlocked ability ids. A future skill tree would add to this list. */
  skills: string[];
  flags: Record<string, FlagValue>;
  decisions: Decision[];
  discovered: string[];
  /** Map squares Kael has walked near, as "level:x:z". */
  explored: string[];
  /** What Kael has built (see building/BuildPlan.ts). */
  built: SavedPiece[];
  /** Trees felled and heaps picked up. */
  gathered: string[];
  /** The time of day and the weather. */
  sky: SkySave;
  /** The earlier place that Kael has travelled back to. Left out while he is where the chapter happens. See game/Travel.ts. */
  visiting?: Chapter;
  /** The places he is not in at the moment. */
  places?: Partial<Record<Chapter, PlaceMemory>>;
  /** The moment before the last fight, so that players can go back and see how else the story might end. */
  lastStand?: SaveData;
}

export const START_POSITION = { x: 0, y: 0, z: -78, yaw: 0 };

export function newGame(): SaveData {
  return {
    version: 1, chapter: 1, savedAt: 0, playSeconds: 0,
    player: { ...START_POSITION },
    stats: {
      level: 1, xp: 0, attributePoints: 0,
      attributes: { ...PLAYER.startingAttributes },
      health: PLAYER.baseHealth + PLAYER.startingAttributes.vigour * PLAYER.healthPerVigour,
      energy: SPIRIT_ENERGY.startingEnergy,
    },
    gold: STARTING_GOLD,
    inventory: { ...STARTING_INVENTORY },
    equipment: { ...STARTING_EQUIPMENT },
    skills: [], flags: {}, decisions: [], discovered: [], explored: [], built: [], gathered: [], sky: newSky('village'),
  };
}

export class GameState {
  data: SaveData = newGame();
  private _mode: GameMode = 'menu';
  onModeChange: (mode: GameMode, previous: GameMode) => void = () => {};
  /** Called whenever a flag changes, so that the world can react (doors open, barriers fall). */
  onFlag: (flag: string, value: FlagValue) => void = () => {};

  get mode(): GameMode { return this._mode; }
  set mode(next: GameMode) {
    if (next === this._mode) return;
    const previous = this._mode;
    this._mode = next;
    this.onModeChange(next, previous);
  }

  has(flag: string): boolean { return !!this.data.flags[flag]; }
  num(flag: string): number { return Number(this.data.flags[flag] ?? 0); }
  set(flag: string, value: FlagValue = true): void {
    if (this.data.flags[flag] === value) return;
    this.data.flags[flag] = value;
    this.onFlag(flag, value);
  }
}
