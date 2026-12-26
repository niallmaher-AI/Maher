/** Works out the current objective from the story flags, and rewards finished steps. */
import type { GameState } from '../game/GameState';
import type { PlayerStats } from '../player/PlayerStats';
import { MAIN_QUEST, SIDE_STORIES, type QuestStep } from '../data/quests';

export class QuestManager {
  /** A side story has just begun or ended. */
  onSideStory: (title: string, finished: boolean) => void = () => {};
  constructor(private readonly state: GameState, private readonly stats: PlayerStats) {}
  get step(): QuestStep { return MAIN_QUEST.find((s) => !this.state.has(s.done)) ?? MAIN_QUEST[MAIN_QUEST.length - 1]; }
  get objective(): string { return this.variant()?.objective ?? this.step.objective; }
  get target(): [number, number, number] | undefined { return this.variant()?.target ?? this.step.target; }
  private variant() { return this.step.variants?.find((v) => this.state.has(v.flag)); }
  /** Side stories Kael has come across, unfinished ones first. */
  sideStories(): { title: string; text: string; done: boolean }[] {
    const has = (f: string) => this.state.has(f);
    return SIDE_STORIES.filter((s) => has(s.done) || s.started.some(has)).map((s) => ({ title: s.title, done: has(s.done), text: has(s.done) ? s.finished : s.steps.find((x) => !x.flag || has(x.flag))!.text })).sort((a, b) => Number(a.done) - Number(b.done));
  }
  /** Call when a flag changes. */
  flagSet(flag: string): void {
    const step = MAIN_QUEST.find((s) => s.done === flag);
    if (step?.xp) this.stats.addXp(step.xp);
    for (const s of SIDE_STORIES) {
      if (s.done === flag) this.onSideStory(s.title, true);
      else if (s.started.includes(flag) && !this.state.has(s.done) && s.started.filter((f) => this.state.has(f)).length === 1) this.onSideStory(s.title, false);
    }
  }
}
