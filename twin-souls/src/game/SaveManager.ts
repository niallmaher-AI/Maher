/** Saving and loading through the browser's localStorage, which survives closing the browser. */
import { readSky } from '../world/Weather';
import { newGame, type Chapter, type SaveData } from './GameState';

/** One place for each chapter, so that starting the second can never overwrite the first. */
const KEYS: Record<Chapter, string> = { 1: 'twin-souls.save.v1', 2: 'twin-souls.chapter-two.v1' };

/** localStorage can be blocked (private windows, embedded pages). The game must still run without it. */
function storage(): Storage | null {
  try {
    const s = window.localStorage;
    s.setItem('twin-souls.probe', '1');
    s.removeItem('twin-souls.probe');
    return s;
  } catch { return null; }
}

export class SaveManager {
  private readonly store = storage();
  get available(): boolean { return this.store !== null; }

  save(data: SaveData): boolean {
    if (!this.store) return false;
    try {
      data.savedAt = Date.now();
      this.store.setItem(KEYS[data.chapter], JSON.stringify(data));
      return true;
    } catch { return false; }
  }

  load(chapter: Chapter): SaveData | null {
    const raw = this.store?.getItem(KEYS[chapter]), data = raw ? parseSave(raw) : null;
    return data?.chapter === chapter ? data : null;
  }

  clear(chapter: Chapter): void { this.store?.removeItem(KEYS[chapter]); }
}

/** Reads a save, rejecting anything damaged. Missing fields are filled in from a fresh game. */
export function parseSave(raw: string): SaveData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed?.version !== 1 || !parsed.player || !parsed.stats) return null;
    if (![parsed.player.x, parsed.player.y, parsed.player.z, parsed.stats.health].every(Number.isFinite)) return null;
    const fresh = newGame();
    // Saves from before building was added have neither list.
    const built = Array.isArray(parsed.built) ? parsed.built.filter(Array.isArray) : [], gathered = Array.isArray(parsed.gathered) ? parsed.gathered : [];
    return { ...fresh, ...parsed, built, gathered, sky: readSky(parsed.sky, parsed.chapter === 2 ? 'mountain' : 'village'), stats: { ...fresh.stats, ...parsed.stats, attributes: { ...fresh.stats.attributes, ...parsed.stats.attributes } } };
  } catch { return null; }
}
