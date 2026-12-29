import { describe, expect, it } from 'vitest';
import type { Game } from '../../src/game/Game';
import { REMIND_AFTER, StartAgain } from '../../src/story/StartAgain';

/** A game with one puzzle beside Kael, and nothing else. */
function beside(puzzle: { changed: boolean }) {
  const notices: string[] = [];
  const game = {
    chapter: 4, player: { x: 0, z: 0 }, state: { has: () => false }, world: { mirrors: [] },
    cityLife: { restart: null }, underLife: { get restart() { return puzzle.changed ? () => { puzzle.changed = false; } : null; } }, campLife: { restart: null }, moorLife: { restart: null }, archiveLife: { restart: null }, quietLife: { restart: null }, fallenLife: { restart: null }, lastLife: { restart: null },
    hud: { think: () => {}, notice: (t: string) => { notices.push(t); } }, audio: { play: () => {} }, save: () => true,
  };
  return { again: new StartAgain(game as unknown as Game), notices };
}

describe('starting a puzzle again', () => {
  it('is offered only for a puzzle that has been changed, and puts it back', () => {
    const puzzle = { changed: false }, { again } = beside(puzzle); expect(again.possible).toBe(false);
    puzzle.changed = true; expect(again.possible).toBe(true); again.run(); expect(puzzle.changed).toBe(false); expect(again.possible).toBe(false);
  });
  it('is mentioned after many turns of one puzzle, and from then on the swords do not hold back', () => {
    const { again, notices } = beside({ changed: true });
    for (let i = 1; i < REMIND_AFTER; i++) again.turned('lamps'); expect(notices).toHaveLength(0); expect(again.isLost('lamps')).toBe(false);
    again.turned('lamps'); expect(notices).toHaveLength(1); expect(again.isLost('lamps')).toBe(true); expect(again.isLost('kings')).toBe(false);
    again.run(); expect(again.isLost('lamps')).toBe(false);
  });
  it('counts the turns of each puzzle by itself', () => {
    const { again, notices } = beside({ changed: true });
    for (let i = 1; i < REMIND_AFTER; i++) again.turned('locks'); for (let i = 1; i < REMIND_AFTER; i++) again.turned('kings'); expect(notices).toHaveLength(0);
  });
});
