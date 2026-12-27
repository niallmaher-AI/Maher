/** Saving and loading through the browser's localStorage, which survives closing the browser. */
import { climateOf } from '../data/climates';
import { readSky } from '../world/Weather';
import { newGame, type Chapter, type SaveData } from './GameState';

/** One place for each chapter, so that starting one can never overwrite another. */
const KEYS: Record<Chapter, string> = { 1: 'twin-souls.save.v1', 2: 'twin-souls.chapter-two.v1', 3: 'twin-souls.chapter-three.v1', 4: 'twin-souls.chapter-four.v1', 5: 'twin-souls.chapter-five.v1', 6: 'twin-souls.chapter-six.v1', 7: 'twin-souls.chapter-seven.v1', 8: 'twin-souls.chapter-eight.v1', 9: 'twin-souls.chapter-nine.v1', 10: 'twin-souls.chapter-ten.v1' };

/** Marks a file as one of ours. */
const BACKUP_MARK = 'the-twin-souls';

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

  /**
   * A copy of every saved chapter, as text for a file. Browsers can delete what a page has stored (Safari does after seven
   * days without a visit), and a save cannot move to another computer or web address by itself. A file solves both.
   */
  backup(): string | null {
    const saves = (Object.keys(KEYS).map(Number) as Chapter[]).map((c) => this.load(c)).filter((s) => s !== null);
    return saves.length ? JSON.stringify({ game: BACKUP_MARK, made: new Date().toISOString(), saves }) : null;
  }
  /** Puts the chapters in a backup back. Chapters that are not in it stay as they are. */
  restore(saves: SaveData[]): boolean {
    try { for (const s of saves) this.store!.setItem(KEYS[s.chapter], JSON.stringify(s)); return true; } catch { return false; }
  }

  clear(chapter: Chapter): void { this.store?.removeItem(KEYS[chapter]); }
}

/** Reads a backup file. Returns null unless every save in it is sound, so that a wrong file can never spoil a good save. */
export function parseBackup(text: string): SaveData[] | null {
  try {
    const file = JSON.parse(text) as { game?: string; saves?: unknown[] };
    if (file?.game !== BACKUP_MARK || !Array.isArray(file.saves) || !file.saves.length) return null;
    const record = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
    const saves = file.saves.map((s) => parseSave(JSON.stringify(s)));
    return saves.every((s): s is SaveData => !!s && s.chapter in KEYS && Number.isFinite(s.gold) && [s.inventory, s.flags, s.equipment].every(record) && [s.decisions, s.skills, s.discovered, s.explored].every(Array.isArray)) ? saves : null;
  } catch { return null; }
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
    const visiting = parsed.visiting && parsed.visiting in KEYS && parsed.visiting < (parsed.chapter ?? 1) ? parsed.visiting : undefined;
    return { ...fresh, ...parsed, visiting, built, gathered, sky: readSky(parsed.sky, climateOf(visiting ?? parsed.chapter)), stats: { ...fresh.stats, ...parsed.stats, attributes: { ...fresh.stats.attributes, ...parsed.stats.attributes } } };
  } catch { return null; }
}
