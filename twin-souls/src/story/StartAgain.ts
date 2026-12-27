/**
 * Putting a puzzle back as Kael first found it. The pause menu offers "Start this puzzle again" while he stands beside a
 * puzzle that he has changed and not solved. After many turns without an answer, the game mentions it once in a while.
 *
 * To add a puzzle of a later chapter: give the class that runs it a `restart` like the ones in CityLife.ts and UnderLife.ts,
 * add it to `restart` below, and call `turned()` whenever the player changes the puzzle without solving it.
 */
import type { Game } from '../game/Game';
import { MIRROR_START } from '../world/World';

/** Turns between two reminders. The longest answer, that of the four statues, takes seven. */
export const REMIND_AFTER = 12;
/** The chamber of the mirrors, in Chapter One's vault. */
const MIRRORS = { minX: 12, maxX: 28, minZ: 60, maxZ: 76 };

/** Puts the puzzle beside Kael back to its start. Null if there is none, or if it is still as he found it. */
export type Restart = (() => void) | null;

export class StartAgain {
  private turns = 0;
  private at = '';
  private lost = '';
  constructor(private readonly game: Game) {}

  private get restart(): Restart { return this.mirrors ?? this.game.cityLife.restart ?? this.game.underLife.restart ?? this.game.campLife.restart ?? this.game.archiveLife.restart ?? this.game.moorLife.restart ?? this.game.quietLife.restart ?? this.game.fallenLife.restart ?? this.game.lastLife.restart; }
  private get mirrors(): Restart {
    const { player: p, state: s, world, chapter } = this.game;
    if (chapter !== 1 || !s.has('read_prophecy') || s.has('light_solved') || p.x < MIRRORS.minX || p.x > MIRRORS.maxX || p.z < MIRRORS.minZ || p.z > MIRRORS.maxZ) return null;
    return world.mirrors.join() === MIRROR_START.join() ? null : () => world.sync(true);
  }

  /** Is there anything to start again here? */
  get possible(): boolean { return !!this.restart; }

  run(): void {
    const g = this.game, restart = this.restart; if (!restart) return;
    restart(); this.reset(); g.audio.play('stone'); g.hud.think('There. Everything is back as I found it.'); g.save();
  }

  /** The player has changed a puzzle, and it is not solved. */
  turned(puzzle: string): void {
    if (puzzle !== this.at) { this.at = puzzle; this.turns = 0; }
    if (++this.turns < REMIND_AFTER) return;
    this.turns = 0; this.lost = puzzle; this.game.hud.notice('Lost? {listen}: the swords name the next step. Esc: start this puzzle again.');
  }
  /** Has the player been told so? Then the swords pass over the small hints and name the next step at once. */
  isLost(puzzle: string): boolean { return this.lost === puzzle; }
  reset(): void { this.turns = 0; this.lost = ''; }
}
