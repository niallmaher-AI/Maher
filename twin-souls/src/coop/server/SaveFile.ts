/**
 * The co-op campaign on the host's disk. It lies in the home folder and not in the game's folder, so that downloading a new
 * version of the game does not lose it. It never touches the saves of the one-player game, which live in the browser.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Saved } from '../Messages';
import { readRecord } from '../rules/Record';

const NAME = 'the-broken-oath.json';
export class SaveFile {
  private waiting: Saved | null = null;
  private timer: NodeJS.Timeout | null = null;
  constructor(readonly folder = process.env.TWIN_SOULS_SAVES || join(homedir(), 'Twin Souls Saves')) { this.seed = this.read()?.rec.seed ?? null; }
  get path(): string { return join(this.folder, NAME); }
  private get before(): string { return join(this.folder, `previous-${NAME}`); }

  /** The saved campaign. If the file is damaged, the copy from the milestone before it is used instead. */
  read(): Saved | null {
    for (const path of [this.path, this.before]) try { const s = JSON.parse(readFileSync(path, 'utf8')) as Saved, rec = readRecord(s.rec); if (rec) return { at: Number(s.at) || 1, rec }; } catch { /* not there, or damaged */ }
    return null;
  }
  /** A new campaign is about to take the place of this one. The old one is kept under the date. */
  private retire(): void { if (existsSync(this.path)) copyFileSync(this.path, join(this.folder, `${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}-${NAME}`)); }

  /** Small changes are gathered for a moment. A milestone is written at once, and keeps the file from before it. */
  write(saved: Saved, milestone: boolean): void {
    const fresh = this.seed !== null && this.seed !== saved.rec.seed; this.waiting = saved;
    if (milestone || fresh) this.flush(true, fresh); else this.timer ??= setTimeout(() => this.flush(), 400); this.seed = saved.rec.seed;
  }
  private seed: number | null;
  flush(milestone = false, fresh = false): void {
    if (this.timer) clearTimeout(this.timer); this.timer = null; const saved = this.waiting; this.waiting = null; if (!saved) return;
    try {
      mkdirSync(this.folder, { recursive: true }); if (fresh) this.retire(); if (milestone && existsSync(this.path)) copyFileSync(this.path, this.before);
      // Written to a second file first and then renamed, so that a power cut can never leave half a saved game.
      writeFileSync(`${this.path}.new`, JSON.stringify(saved)); renameSync(`${this.path}.new`, this.path);
    } catch (e) { console.error(`  The campaign could not be saved: ${(e as Error).message}`); }
  }
}
