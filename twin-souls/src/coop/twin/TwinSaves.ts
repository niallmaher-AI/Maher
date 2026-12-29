/**
 * Saved games for two. They live on the host's disk, never in the browser, so they cannot touch the one-player saves. Both
 * browsers keep a copy of every chapter while they play, because the story sometimes looks into an earlier one.
 */
import type { Chapter, SaveData } from '../../game/GameState';
import { parseSave, SaveManager } from '../../game/SaveManager';
import { pact, wire } from './link';
import type { TwinSave } from './Messages';

export class TwinSaves extends SaveManager {
  private kept: Partial<Record<Chapter, string>> | undefined;
  fill(saves: Partial<Record<Chapter, TwinSave>>): void { this.kept = {}; for (const s of Object.values(saves)) this.kept[s.chapter] = JSON.stringify(s); }
  override get available(): boolean { return true; }
  override save(data: SaveData): boolean {
    if (!this.kept || !pact.epoch) return true; data.savedAt = Date.now(); const text = JSON.stringify(data); this.kept[data.chapter] = text;
    // Kael's browser saves for both. If he has gone, the other does.
    if (wire.slot === 0 || !wire.friend.here) wire.say({ t: 'save', epoch: pact.epoch, data: JSON.parse(text) as TwinSave });
    return true;
  }
  override load(chapter: Chapter): SaveData | null { const text = this.kept?.[chapter]; return text ? parseSave(text) : null; }
  override backup(): string | null { return null; }
  override restore(): boolean { return false; }
  override clear(): void { /* Beginning again replaces a chapter when it is next saved. */ }
}
