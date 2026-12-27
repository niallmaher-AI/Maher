/** The saved games of the ten chapters for two, on the host's disk, beside those of The Broken Oath and just as far from the one-player saves. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseSave } from '../../game/SaveManager';
import type { Chapter } from '../../game/GameState';
import type { TwinSave } from '../twin/Messages';
import type { Book } from './TwinSession';

const NAME = 'the-ten-chapters.json';
/** Reads a file of saved games. Null if it is damaged. */
function readBook(text: string): Book | null {
  try {
    const b = JSON.parse(text) as Book, saves: Book['saves'] = {}; if (!b || typeof b !== 'object' || !b.saves) return null;
    for (const s of Object.values(b.saves)) { const one = parseSave(JSON.stringify(s)) as TwinSave | null; if (one) saves[one.chapter] = one; }
    const current = b.current && saves[b.current] ? b.current : (Object.keys(saves).map(Number).at(-1) as Chapter | undefined) ?? null; return { current, saves };
  } catch { return null; }
}
export class BookFile {
  private waiting: Book | null = null;
  private timer: NodeJS.Timeout | null = null;
  constructor(readonly folder = process.env.TWIN_SOULS_SAVES || join(homedir(), 'Twin Souls Saves')) {}
  get path(): string { return join(this.folder, NAME); }
  private get before(): string { return join(this.folder, `previous-${NAME}`); }
  read(): Book {
    for (const path of [this.path, this.before]) try { const b = readBook(readFileSync(path, 'utf8')); if (b) return b; } catch { /* not there */ }
    return { current: null, saves: {} };
  }
  write(book: Book): void { this.waiting = book; this.timer ??= setTimeout(() => this.flush(), 300); }
  flush(): void {
    if (this.timer) clearTimeout(this.timer); this.timer = null; const book = this.waiting; this.waiting = null; if (!book) return;
    try {
      mkdirSync(this.folder, { recursive: true }); if (existsSync(this.path) && readBook(readFileSync(this.path, 'utf8'))) copyFileSync(this.path, this.before);
      writeFileSync(`${this.path}.new`, JSON.stringify(book)); renameSync(`${this.path}.new`, this.path); // Never half a file, even in a power cut.
    } catch (e) { console.error(`  The shared game could not be saved: ${(e as Error).message}`); }
  }
}
