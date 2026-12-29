/** Works out the current objective from the story flags, and rewards finished steps. */
import type { GameState } from '../game/GameState';
import type { PlayerStats } from '../player/PlayerStats';
import { CHAPTERS } from '../data/chapters';
import { HOME_WALK, type Ending } from '../data/last';
import { VISITS } from '../data/visits';
import type { Region } from '../world/VaultShape';
import type { QuestStep, SideStory } from '../data/quests';

export class QuestManager {
  /** A side story has just begun or ended. */
  onSideStory: (title: string, finished: boolean) => void = () => {};
  /** Which part of the mountain Kael is in, so that the marker can point to the right stair. */
  region: () => Region = () => 'above';
  constructor(private readonly state: GameState, private readonly stats: PlayerStats) {}
  private get main(): QuestStep[] { return CHAPTERS[this.state.data.chapter].quest; }
  private get side(): SideStory[] { return CHAPTERS[this.state.data.chapter].stories; }
  /** After the end, Harrowmere is not a visit. It is where the story is. */
  private get walk() { const { visiting, flags } = this.state.data; return visiting === 1 && flags.ln_home ? (flags.ln_story_over ? { objective: this.step.objective, target: undefined } : HOME_WALK[flags.last_end as Ending]) : undefined; }
  get step(): QuestStep { return this.main.find((s) => !this.state.has(s.done)) ?? this.main[this.main.length - 1]; }
  /** Kael is somewhere he has been before, and the story is waiting for him elsewhere. */
  private get visit() { const { visiting } = this.state.data; return visiting ? VISITS[visiting] : undefined; }
  get objective(): string { if (this.walk) return this.walk.objective; if (this.visit) return this.visit.objective; return this.variant()?.objective ?? this.step.objective; }
  get target(): [number, number, number] | undefined { if (this.walk) return this.walk.target; if (this.visit) return this.visit.road; return this.variant()?.target ?? this.step.from?.[this.region()] ?? this.step.target; }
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
