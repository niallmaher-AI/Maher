/** Works out the current objective from the story flags, and rewards finished steps. */
import type { GameState } from '../game/GameState';
import type { PlayerStats } from '../player/PlayerStats';
import { MOUNTAIN_QUEST, MOUNTAIN_STORIES } from '../data/mountain';
import type { Region } from '../world/VaultShape';
import { MAIN_QUEST, SIDE_STORIES, type QuestStep, type SideStory } from '../data/quests';

export class QuestManager {
  /** A side story has just begun or ended. */
  onSideStory: (title: string, finished: boolean) => void = () => {};
  /** Which part of the mountain Kael is in, so that the marker can point to the right stair. */
  region: () => Region = () => 'above';
  constructor(private readonly state: GameState, private readonly stats: PlayerStats) {}
  private get main(): QuestStep[] { return this.state.data.chapter === 2 ? MOUNTAIN_QUEST : MAIN_QUEST; }
  private get side(): SideStory[] { return this.state.data.chapter === 2 ? MOUNTAIN_STORIES : SIDE_STORIES; }
  get step(): QuestStep { return this.main.find((s) => !this.state.has(s.done)) ?? this.main[this.main.length - 1]; }
  get objective(): string { return this.variant()?.objective ?? this.step.objective; }
  get target(): [number, number, number] | undefined { return this.variant()?.target ?? this.step.from?.[this.region()] ?? this.step.target; }
  private variant() { return this.step.variants?.find((v) => this.state.has(v.flag)); }
  /** Side stories Kael has come across, unfinished ones first. */
  sideStories(): { title: string; text: string; done: boolean }[] {
    const has = (f: string) => this.state.has(f);
    return this.side.filter((s) => has(s.done) || s.started.some(has)).map((s) => ({ title: s.title, done: has(s.done), text: has(s.done) ? s.finished : s.steps.find((x) => !x.flag || has(x.flag))!.text })).sort((a, b) => Number(a.done) - Number(b.done));
  }
  /** Call when a flag changes. */
  flagSet(flag: string): void {
    const step = this.main.find((s) => s.done === flag);
    if (step?.xp) this.stats.addXp(step.xp);
    for (const s of this.side) {
      if (s.done === flag) this.onSideStory(s.title, true);
      else if (s.started.includes(flag) && !this.state.has(s.done) && s.started.filter((f) => this.state.has(f)).length === 1) this.onSideStory(s.title, false);
    }
  }
}
