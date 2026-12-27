/**
 * How the great moments of the story are filmed. Each entry has the name of a conversation (see dialogue.ts and the talk files).
 * A conversation with an entry is DIRECTED: the camera cuts between the people as they speak, and creeps closer while the player
 * reads. It can have its own light and music. Conversations without an entry keep the ordinary camera over Kael's shoulder.
 *
 * Without any more instructions, the camera (cinema/Director.ts) does this:
 *   - somebody whom one can see speaks: their face;
 *   - Kael speaks, or somebody speaks whom nobody can see, such as a sword: Kael's face, because he is listening;
 *   - nobody speaks: the picture that the story itself has set up, or the two people from the side.
 * `lines` changes that for one line, by its letter. A place is written as metres in the world.
 *
 * Nothing here can change the story. Take an entry away, and the same words are said with the ordinary camera.
 */
import type { MomentId } from '../audio/scores/moments';
import type { Move } from '../cinema/Shots';
import type { Mood } from '../world/Mood';
import { AX, ISLAND } from '../world/ArchiveShape';
import { CX } from '../world/CityShape';
import { NX, UPPER_Y as UPPER } from '../world/LastShape';
import { MX } from '../world/MoorShape';
import { STREET_Y as UY, UX } from '../world/UnderShape';
import { KX } from '../world/CampShape';
import type { Chapter } from '../game/GameState';

type Spot = readonly [x: number, y: number, z: number];
/** A picture from a fixed place. With `to`, the camera travels there while the player reads. */
export interface PlaceShot { eye: Spot; look: Spot; to?: Spot; toLook?: Spot; lens?: number }
/** `set` is the picture that the story has set up, `them` whoever Kael is with, and `both` the two of them. */
export type LineShot = 'set' | 'speaker' | 'kael' | 'them' | 'both' | PlaceShot;

export interface Direction {
  music?: MomentId;
  mood?: Mood;
  /** Whoever the scene is about, if the game does not know it, such as somebody whom Kael has not walked up to. */
  with?: string;
  /** How the picture that the story has set up moves. It creeps in if nothing is said. */
  move?: Move;
  /** People in the scene whose names the game does not know: the name in the text, and the id that the story gave them. If several share an id, `guard#1` is the second of them. */
  cast?: Record<string, string>;
  lines?: Record<string, LineShot>;
  /** A slow first picture with the name of the chapter, before anybody speaks. */
  title?: Opening;
}
/** A journey of the camera through some places, a few seconds long. */
export interface Opening { chapter: Chapter; seconds: number; eye: Spot; look: Spot; to: Spot; toLook: Spot; lens?: number }

/** The King's last three, with their captain first: Kael faces him. */
const GUARD = { 'Sir Godfrey Stane': 'guard#1', 'Dame Linnet Crewe': 'guard#0', 'Sir Wystan Holt': 'guard#2' };

const at = (x: number, y: number, z: number): Spot => [x, y, z];

/**
 * Chapters One to Three begin with the player already free to walk, so their first picture is only shown until a key is
 * touched. The others begin with a conversation, and have theirs in `title`.
 */
export const ARRIVALS: Partial<Record<Chapter, Opening>> = {
  1: { chapter: 1, seconds: 9, eye: at(-7, 7.5, -47), look: at(4, 3, 10), to: at(-2.5, 3.2, -36), toLook: at(1, 3.4, 10) },
  2: { chapter: 2, seconds: 9, eye: at(1004, 30, -30), look: at(1001, 44, 70), to: at(1002, 21, -14), toLook: at(1001, 40, 70) },
  3: { chapter: 3, seconds: 9, eye: at(CX + 9, 15, -112), look: at(CX - 4, 6, -60), to: at(CX + 1.6, 4.4, -98), toLook: at(CX, 6.4, -70) },
};

export const SCENES: Record<string, Direction> = {
  // --- Chapter One -----------------------------------------------------------------------------------------------------
  corin_meet: { music: 'grief', mood: 'grief' },
  corin_saved: { music: 'mercy', mood: 'warm' },
  prophecy: { music: 'wonder', mood: 'wonder' },
  trial_unity: { music: 'dread', mood: 'dread' },
  trial_unity_done: { music: 'wonder', mood: 'wonder' },
  ending: { music: 'farewell', mood: 'warm' },

  // --- Chapter Two -----------------------------------------------------------------------------------------------------
  mountain_arrival: { music: 'wonder', mood: 'cold' },
  roll_call: { music: 'grief', mood: 'cold' },
  first_rank_meet: { music: 'dread', mood: 'dread', cast: { 'The Ensign': 'extra' } },
  thrale: { music: 'dread', mood: 'candle' },
  vanguard: { music: 'dread', mood: 'cold' },
  vanguard_captain: { music: 'grief', mood: 'cold' },
  duel: { music: 'dread', mood: 'cold' },
  march_lead: { music: 'farewell', mood: 'cold' },
  march_pell: { music: 'farewell', mood: 'cold', move: 'rise' },
  march_towers: { music: 'farewell', mood: 'cold', move: 'left' },
  march_ansel: { music: 'farewell', mood: 'cold' },

  // --- Chapter Three ---------------------------------------------------------------------------------------------------
  cat_meet: { music: 'dread', mood: 'cold', lines: { c: 'set', d: 'set' } }, // The wheel stands in front of his face.
  cat_keep: { music: 'mercy', mood: 'warm' },
  bell_choice: { music: 'wonder', mood: 'cold', move: 'right' },
  herald: { music: 'dread', mood: 'candle' },
  city_slab: { music: 'grief', mood: 'dread' },
  city_army: { music: 'farewell', mood: 'cold', move: 'out', cast: { 'General Thrale': 'column#18', 'Sergeant Kerrow': 'column#18' } },
  city_call: { music: 'dread', mood: 'dread' },

  // --- Chapter Four ----------------------------------------------------------------------------------------------------
  under_opening: { music: 'wonder', mood: 'wonder', title: { chapter: 4, seconds: 7, eye: at(UX + 3, UY + 5.4, 34), look: at(UX - 1, UY + 2, 60), to: at(UX - 1, UY + 3, 12), toLook: at(UX + 0.8, UY + 1.8, 34) } },
  kings_guard: { music: 'dread', mood: 'dread', cast: GUARD },
  guard_yield: { music: 'grief', mood: 'grief', cast: { 'Sir Godfrey Stane': 'guard#1' } },
  the_king: { music: 'dread', mood: 'candle', cast: { 'The King': 'u_king' } },
  door_call: { music: 'dread', mood: 'dread', cast: { 'The King': 'u_king' } },
  graves_stir: { music: 'grief', mood: 'cold' },
  under_end: { music: 'grief', mood: 'grief' },

  // --- Chapter Five ----------------------------------------------------------------------------------------------------
  camp_opening: { music: 'mercy', mood: 'warm', title: { chapter: 5, seconds: 7, eye: at(KX + 12, 11, 70), look: at(KX - 4, 0, 8), to: at(KX + 4.2, 4.2, 62), toLook: at(KX - 1.2, 1.4, 36) } },
  camp_army: { music: 'farewell', mood: 'cold', cast: { 'Sergeant Kerrow': 'host', 'General Thrale': 'host' } },
  marshal: { music: 'dread', mood: 'dread', cast: { 'The Marshal': 'marshal' } },
  marshal_yields: { music: 'grief', mood: 'grief', cast: { 'The Marshal': 'marshal' } },
  camp_end: { music: 'dread', mood: 'grief' },

  // --- Chapter Six -----------------------------------------------------------------------------------------------------
  gw_opening: { music: 'wonder', mood: 'cold', title: { chapter: 6, seconds: 7, eye: at(AX - 21, 5.2, ISLAND.minZ - 26), look: at(AX + 6, 5, 0), to: at(AX - 8.4, 3.6, -58), toLook: at(AX + 2, 3.4, -14) } },
  gw_archivist: { music: 'dread', mood: 'candle', cast: { 'The Archivist': 'archivist' } },
  gw_yields: { music: 'grief', mood: 'grief', cast: { 'The Archivist': 'archivist' } },
  gw_file: { music: 'grief', mood: 'candle' },
  gw_lines: { music: 'grief', mood: 'candle' },
  gw_quarrel: { music: 'dread', mood: 'dread' },
  gw_leaves: { music: 'farewell', mood: 'grief' },
  gw_end: { music: 'farewell', mood: 'grief', cast: { 'The Archivist': 'gw_keeper' } },

  // --- Chapter Seven ---------------------------------------------------------------------------------------------------
  mq_opening: { music: 'wonder', mood: 'wonder', title: { chapter: 7, seconds: 7, eye: at(MX - 22, 9, -66), look: at(MX + 12, 3, 0), to: at(MX - 7, 4.2, -60), toLook: at(MX + 2, 2.2, -24) } },
  mq_meet: { music: 'grief', mood: 'grief', with: 'mq_sister' },
  mq_yields: { music: 'mercy', mood: 'warm', with: 'mq_sister' },
  mq_home: { music: 'dread', mood: 'dread' },
  mq_after: { music: 'wonder', mood: 'wonder', move: 'rise' },
  mq_last: { music: 'farewell', mood: 'warm' },

  // --- Chapter Eight ---------------------------------------------------------------------------------------------------
  rd_fetch: { music: 'dread', mood: 'cold', title: { chapter: 8, seconds: 7, eye: at(MX + 12, 9, 72), look: at(MX - 2, 1, 98), to: at(MX + 5, 2.8, 84), toLook: at(MX - 0.3, 1.5, 97) } },
  rd_held: { music: 'dread', mood: 'dread', lines: { d: 'set' } },
  rd_over: { music: 'wonder', mood: 'cold' },
  rd_kerrow: { music: 'grief', mood: 'cold' },
  rd_gate: { music: 'dread', mood: 'dread', cast: { 'The Gatekeeper': 'rd_porter' } },
  rd_gate_yields: { music: 'mercy', mood: 'warm', cast: { 'The Gatekeeper': 'rd_porter' } },
  rd_out: { music: 'dread', mood: 'cold' },
  rd_wakes: { music: 'mercy', mood: 'warm', move: 'out', cast: { Hesper: 'rd_hesper' } },
  rd_last: { music: 'farewell', mood: 'warm' },

  // --- Chapter Nine ----------------------------------------------------------------------------------------------------
  fk_open: { music: 'mercy', mood: 'warm', cast: { '{leader}': 'fk_leader' }, title: { chapter: 9, seconds: 7, eye: at(CX + 0.8, 12.5, -80), look: at(CX, 9, -10), to: at(CX + 0.3, 5.6, -78), toLook: at(CX, 3.6, -40) } },
  fk_idony_says: { music: 'mercy', mood: 'warm' },
  fk_night: { music: 'farewell', mood: 'candle' },
  fk_voice: { music: 'dread', mood: 'dread' },
  fk_wake: { music: 'mercy', mood: 'warm' },
  fk_dawn: { music: 'dread', mood: 'cold', move: 'rise' },
  fk_father: { music: 'dread', mood: 'cold', cast: { Halvard: 'fk_foe0' } },
  fk_king: { music: 'grief', mood: 'candle', cast: { 'The King': 'fk_king' } },
  fk_king_yields: { music: 'grief', mood: 'grief', cast: { 'The King': 'fk_king', Ismay: 'fk_ismay' } },
  fk_after: { music: 'grief', mood: 'candle' },
  fk_rises: { music: 'dread', mood: 'dread', move: 'still', cast: { 'The First King': 'fk_first', '{leader}': 'fk_w_dead' } },
  fk_gone: { music: 'grief', mood: 'dread' },

  // --- Chapter Ten -----------------------------------------------------------------------------------------------------
  ln_open: { music: 'mercy', mood: 'warm', cast: { 'The baker': 'ln_down_baker', Wren: 'ln_down_wren', Maren: 'ln_down_maren', Brannoc: 'ln_down_brannoc' }, title: { chapter: 10, seconds: 7, eye: at(NX + 1, UPPER + 3.4, 24), look: at(NX - 2, UPPER + 1.4, 60), to: at(NX - 1.6, UPPER + 2.4, 5.4), toLook: at(NX + 0.5, UPPER + 1.6, 26) } },
  ln_knight: { music: 'dread', mood: 'dread', cast: { 'Sir Emeric': 'ln_emeric' } },
  ln_knight_yields: { music: 'mercy', mood: 'warm', cast: { 'Sir Emeric': 'ln_emeric' } },
  ln_lamps: { music: 'wonder', mood: 'candle' },
  ln_king: { music: 'dread', mood: 'dread', cast: { 'The First King': 'ln_first' } },
  ln_yields: { music: 'mercy', mood: 'grief', cast: { 'The First King': 'ln_first', Wilf: 'ln_first' } },
  ln_after_free: { music: 'farewell', mood: 'warm', cast: { '{leader}': 'ln_leader' } },
  ln_after_hold: { music: 'farewell', mood: 'candle' },
  ln_after_crown: { music: 'dread', mood: 'dread' },
  ln_home_free: { music: 'mercy', mood: 'warm', move: 'rise' },
  ln_home_hold: { music: 'mercy', mood: 'warm', move: 'rise' },
  ln_home_crown: { music: 'dread', mood: 'cold', move: 'out', lines: { c: 'set' } },
  ln_close_free: { music: 'farewell', mood: 'warm', move: 'out' },
  ln_close_hold: { music: 'farewell', mood: 'warm' },
  ln_close_crown: { music: 'dread', mood: 'cold', cast: { 'Old Perrin': 'ln_perrin' } },
};
