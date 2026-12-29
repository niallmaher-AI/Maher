/**
 * What travels between the two browsers and the host while two people play the ten chapters.
 *
 * Both browsers run the same story. The server knows nothing about it: it puts what the two do into ONE ORDER, collects
 * their answers, hands out the dice and keeps the saved games. See docs/HOW-IT-WORKS.md, "The ten chapters for two".
 */
import type { Difficulty } from '../../data/balance';
import type { Chapter, SaveData } from '../../game/GameState';
import type { Who } from '../rules/DuoFight';

export type { Who };
/** The name of the session. */
export const TWIN = 'twin-souls-together';

/** What the second hero has of her own. Everything else in a saved game belongs to both. */
export interface Second { health: number; energy: number; x: number; y: number; z: number; yaw: number }
export type TwinSave = SaveData & { second?: Second };

/** Where a hero is, sent about twenty times a second, with what only their own player's browser can know. */
export interface Pose { x: number; y: number; z: number; yaw: number; speed: number; climbing?: boolean; sneaking?: boolean; /** Not standing on anything. */ air?: boolean; health: number; energy: number; /** How many deeds this browser had finished. A position from before a scene means nothing after it. */ n: number }

/** How to begin: where the shared story was left, at the very start, or at the beginning of a chapter. */
export type Plan = { kind: 'continue' } | { kind: 'new' } | { kind: 'chapter'; chapter: Chapter };

/**
 * How two answers become one.
 *  both: each gives their own, and everybody learns both.
 *  same: the two have to agree. After the third disagreement the server throws a coin.
 *  next: only "go on". If one is ready and the other says nothing for a while, it goes on by itself.
 *  any:  the first answer counts.
 */
export type Kind = 'both' | 'same' | 'next' | 'any';
export interface Vote { step: number; kind: Kind; /** What is being asked, in short, so that the server can tell when the two have come apart. */ label: string; value: unknown }
export interface Result { step: number; /** The answer of each. With `same`, `next` and `any` the two are equal. */ values: [unknown, unknown]; /** Whose came first. */ first: Who; /** Decided by the coin. */ coin?: boolean; /** A number for both to throw dice with. */ seed: number }

/** Something that one of the two has set going, such as opening a chest. */
export interface Deed { key: string; /** The number of the last deed that this browser had finished when it was asked for. */ after: number }
export interface Act extends Deed { n: number; who: Who }

export type Ask =
  /** Before the game: exchange heroes, choose where to begin, choose how hard it is, and be ready. */
  | { t: 'swap' } | { t: 'plan'; plan: Plan } | { t: 'difficulty'; difficulty: Difficulty } | { t: 'ready'; on: boolean }
  | { t: 'pause'; on: boolean }
  /** Go back to the last saved game. Both have to want it. */
  | { t: 'back'; on: boolean }
  | { t: 'pose'; p: Pose }
  | { t: 'deed'; epoch: number; d: Deed }
  | { t: 'vote'; epoch: number; v: Vote }
  /** Straight to the other browser, without any order: movements, the positions of the people, a light to look at. */
  | { t: 'peer'; epoch: number; m: unknown }
  | { t: 'save'; epoch: number; data: TwinSave }
  /** The two stories have come apart. Begin again from the last saved game. */
  | { t: 'fault'; epoch: number; why: string };

export interface Seat { here: boolean; ready: boolean; paused: boolean; back: boolean }
/** A chapter that has been saved, in a few words. */
export interface Kept { chapter: Chapter; level: number; minutes: number; at: number }
/** What both browsers always know about the session. */
export interface Room2 { seats: [Seat, Seat]; plan: Plan; difficulty: Difficulty; kept: Kept[]; /** The chapter that the story is in. */ current: Chapter | null; /** Rises whenever both begin again. 0 before the game. */ epoch: number }

export type Tell =
  | { t: 'room'; room: Room2 }
  /** Begin from here. Without a saved game, `plan` says what to make. */
  | { t: 'load'; epoch: number; plan: Plan; saves: Partial<Record<Chapter, TwinSave>>; data: TwinSave | null; why?: string }
  | { t: 'act'; epoch: number; a: Act }
  /** The other has answered. */
  | { t: 'vote'; epoch: number; v: Vote }
  | { t: 'done'; epoch: number; r: Result }
  | { t: 'pose'; p: Pose }
  | { t: 'peer'; epoch: number; m: unknown }
  | { t: 'beat' };
export interface Welcome { slot: Who; host: boolean; addresses: string[] }
