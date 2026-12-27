/** Everything that travels between the two browsers and the server on the host Mac. Types only, except for the few names. */
import type { Grade } from '../data/balance';
import type { Choice, FightEvent, FightView, Outcome, Who } from './rules/DuoFight';
import type { Rec, Request } from './rules/Record';
import type { Side } from './rules/Heroes';

/** The name of the one session, and the port that the game is served from. The port is the one that the game has always had, so that old saves are found. */
export const SESSION = 'broken-oath', PORT = 5173;

/** Where somebody is and what they are doing. Sent about twenty times a second. */
export interface Pose { x: number; y: number; z: number; yaw: number; speed: number; climbing?: boolean; sneaking?: boolean }
export type Act = 'jump' | 'dash' | 'reach' | 'attack';
/** A saved campaign, on the host's disk or in a browser. */
export interface Saved { at: number; rec: Rec }

/** From a browser. */
export type Ask =
  /** Which hero this player wants, before the game begins. */
  | { t: 'side'; side: Side }
  | { t: 'ready' }
  /** The pause menu is open here. The game stands still on both screens. */
  | { t: 'pause'; on: boolean }
  /** Only from the host Mac, and only before the game begins. */
  | { t: 'create' }
  /** This browser has a copy of the campaign that is newer than the server's. */
  | { t: 'offer'; saved: Saved }
  | { t: 'pose'; p: Pose }
  /** A one-off movement, such as a jump. */
  | { t: 'act'; a: Act }
  /** "Look there": a light that both can see. */
  | { t: 'point'; x: number; y: number; z: number }
  /** Numbered, so that the same request can never be carried out twice. */
  | { t: 'ask'; id: number; r: Request }
  | { t: 'choice'; round: number; c: Choice }
  | { t: 'done'; n: number; grade?: Grade };

/** From the server. */
export type Tell =
  | { t: 'tell'; text: string }
  | { t: 'act'; who: Who; a: Act }
  | { t: 'point'; who: Who; x: number; y: number; z: number }
  /** A fight begins, or `again` for somebody who has come back in the middle of one. */
  | { t: 'fight'; view: FightView; words: string; again: boolean }
  | { t: 'choose'; view: FightView; /** What the friend has chosen already. */ friend: Choice | null }
  | { t: 'chose'; round: number; c: Choice }
  | { t: 'play'; n: number; e: FightEvent }
  | { t: 'fightEnd'; outcome: Outcome }
  /** Sent every second, so that a browser notices a line that has gone dead. */
  | { t: 'beat' };

/** The first message to somebody who has joined. */
export interface Welcome { slot: Who; /** This is the host Mac itself. */ host: boolean; /** Addresses for the other Mac. */ addresses: string[]; /** When the server's campaign was last saved. 0 if it has none. */ savedAt: number }
/** Why the server closed the line, as WebSocket close codes. */
export const CLOSED = { full: 4101, elsewhere: 4102 } as const;
