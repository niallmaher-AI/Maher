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
  // In the middle of their hall. Which one is played depends on what Kael said when they yielded.
  guard_relieved: { film: FILMS.guardFreed, mark: { x: 3000, z: 146, yaw: Math.PI } }, guard_slain: { film: FILMS.guardSlain, mark: { x: 3000, z: 146, yaw: Math.PI } },
  // On the north road, in front of the tents that he came to burn. Which one is played depends on what Kael said when he yielded.
  marshal_spared: { film: FILMS.marshalSpared, mark: { x: 4000, z: 50, yaw: Math.PI } }, marshal_slain: { film: FILMS.marshalSlain, mark: { x: 4000, z: 50, yaw: Math.PI } },
  // On the round floor of the Red Room. Which one is played depends on what Kael said when she yielded.
  archivist_spared: { film: FILMS.archivistSpared, mark: { x: 5000, z: 168, yaw: Math.PI } }, archivist_slain: { film: FILMS.archivistSlain, mark: { x: 5000, z: 168, yaw: Math.PI } },
  // On the level floor before the First Cut, with the sister who stayed beside the one who left. Nobody dies.
  sisters_solara: { film: FILMS.sistersSolara, mark: { x: 6000, z: 86.4, yaw: Math.PI } }, sisters_umbra: { film: FILMS.sistersUmbra, mark: { x: 6000, z: 86.4, yaw: Math.PI } },
  // On the grass before the front rank, when Kael wins his release: he dies as he does at Cairnhold. And before the gate, as Kael chose.
  fallen_king_judged: { film: FILMS.kingJudged, mark: { x: 2000, z: 90.6, yaw: Math.PI } }, fallen_king_spared: { film: FILMS.kingSpared, mark: { x: 2000, z: 90.6, yaw: Math.PI } }, fallen_king_daughter: { film: FILMS.kingDaughter, mark: { x: 2000, z: 90.6, yaw: Math.PI } },
  thrale_again: { film: FILMS.thrale, mark: { x: 7000, z: 24.8, yaw: Math.PI } },
  gatekeeper_named: { film: FILMS.gateNamed, mark: { x: 7000, z: 70, yaw: Math.PI } }, gatekeeper_slain: { film: FILMS.gateSlain, mark: { x: 7000, z: 70, yaw: Math.PI } },
  // In the hall of the roll. When Kael holds the door he has his back to it, so they stand at the north end, facing it.
  first_king_free: { film: FILMS.firstFree, mark: { x: 8000, z: 166, yaw: Math.PI } }, first_king_hold: { film: FILMS.firstHold, mark: { x: 8000, z: 185, yaw: 0 } }, first_king_crown: { film: FILMS.firstCrown, mark: { x: 8000, z: 166, yaw: Math.PI } },
  // In the middle of the round floor where he drilled them.
  first_rank: { film: FILMS.firstRank, mark: { x: 1100, z: 79.6, yaw: Math.PI } },
  // On the road, with his men behind him and the gate behind Kael.
  kings_captain: { film: FILMS.captain, mark: { x: 1001, z: 39.6, yaw: 0 } },
};

/**
 * Plays the film for this boss, if there is one, inside a scene that is already running. Returns true if a film was played:
 * the figure is then hidden, and the caller should remove it. Returns false if the boss has no film, and changes nothing.
 * `others` are the ones who fought beside the boss. The film moves them, but their owner still removes them.
 */
export async function playBossDeath(game: Game, id: string, boss: Actor, others: Actor[] = []): Promise<boolean> {
  const entry = BOSS_FILMS[id]; if (!entry) return false;
  await game.cinema.play({ ...entry, boss, others }); return true;
}
