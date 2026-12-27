/** Which film belongs to which boss. Fights call playBossDeath() once they are won, and need to know nothing about films. */
import type { Game } from '../game/Game';
import type { Actor } from '../world/Actor';
import type { Film } from './Film';
import { FILMS } from './films';

/** By enemy id (see data/enemies.ts). */
export const BOSS_FILMS: Partial<Record<string, { film: Film; mark?: { x: number; z: number; yaw: number } }>> = {
  // In the middle of the floor, between the gold light and the violet one.
  guardian: { film: FILMS.guardian, mark: { x: 51, z: 42, yaw: -Math.PI / 2 } },
  thrale: { film: FILMS.thrale },
  herald: { film: FILMS.herald },
};

/**
 * Plays the film for this boss, if there is one, inside a scene that is already running. Returns true if a film was played:
 * the figure is then hidden, and the caller should remove it. Returns false if the boss has no film, and changes nothing.
 */
export async function playBossDeath(game: Game, id: string, boss: Actor): Promise<boolean> {
  const entry = BOSS_FILMS[id]; if (!entry) return false;
  await game.cinema.play({ ...entry, boss }); return true;
}
