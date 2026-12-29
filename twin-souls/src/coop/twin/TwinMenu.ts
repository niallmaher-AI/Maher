/** The pages that the story itself opens, answered by two. When the answers differ, the one that loses nothing counts. */
import type { Chapter } from '../../game/GameState';
import { PauseMenu, type AfterDefeat, type Onward } from '../../ui/PauseMenu';
import { friendName, pact } from './link';
import type { TwinGame } from './TwinGame';

export class TwinMenu extends PauseMenu {
  private get twin(): TwinGame { return this.game as TwinGame; }
  /** Both answer, and `rule` makes one answer of the two. */
  private async both<T>(what: string, mine: T, rule: (a: T, b: T) => T): Promise<T> {
    if (!pact.epoch) return mine; this.twin.waitFor(true); const { values: [a, b] } = await pact.meet('both', `page ${what}`, mine as unknown); this.twin.waitFor(false); const one = rule(a as T, b as T);
    if (one !== mine) this.twin.hud.notice(`${friendName()} chose otherwise, so you stay together`); return one;
  }
  private get inStory(): boolean { return !!this.twin.shared; }

  override main(): void { /* The first page belongs to the lobby. */ this.close(); }
  override pause(): void { this.close(); }
  override async defeat(story: boolean): Promise<AfterDefeat> {
    const page = super.defeat(story), title = this.root.querySelector('h1'); if (title) title.textContent = 'You have both fallen';
    const mine = await page; return this.inStory ? this.both('defeat', mine, (a, b) => (a === 'again' || b === 'again' ? 'again' : a)) : mine;
  }
  protected override async onward(top: HTMLElement[]): Promise<Onward> { return this.both('onward', await super.onward(top), (a, b) => (a === b ? a : 'stay')); }
  override async travel(): Promise<Chapter | null> { return this.both<Chapter | null>('travel', await super.travel(), (a, b) => (a === b ? a : null)); }
  override async lastPage(): ReturnType<PauseMenu['lastPage']> { const mine = await super.lastPage(); return this.both('last page', mine, (a, b) => (a === b ? a : 'stay' as typeof mine)); }
}
