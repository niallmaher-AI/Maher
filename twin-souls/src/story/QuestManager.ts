/** Works out the current objective from the story flags, and rewards finished steps. */
import type { GameState } from '../game/GameState';
import type { PlayerStats } from '../player/PlayerStats';
import { MAIN_QUEST, type QuestStep } from '../data/quests';

export class QuestManager {
  constructor(private readonly state: GameState, private readonly stats: PlayerStats) {}
  get step(): QuestStep { return MAIN_QUEST.find((s) => !this.state.has(s.done)) ?? MAIN_QUEST[MAIN_QUEST.length - 1]; }
  get objective(): string { return this.variant()?.objective ?? this.step.objective; }
  get target(): [number, number, number] | undefined { return this.variant()?.target ?? this.step.target; }
  private variant() { return this.step.variants?.find((v) => this.state.has(v.flag)); }
  /** Call when a flag changes. */
  flagSet(flag: string): void {
    const step = MAIN_QUEST.find((s) => s.done === flag);
    if (step?.xp) this.stats.addXp(step.xp);
  }
}
