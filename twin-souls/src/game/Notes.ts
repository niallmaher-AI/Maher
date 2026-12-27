/**
 * Notes that a tester writes while playing. Each one remembers where Kael was and what was going on, so that whoever reads
 * it can go to the same spot. They are kept in the browser, apart from the saved game, until they are saved to one file.
 */
import { CHAPTERS } from '../data/chapters';
import type { Chapter } from './GameState';
import type { Game } from './Game';

export type NoteKind = 'bug' | 'idea' | 'confusing';
export const NOTE_KINDS: { id: NoteKind; name: string; about: string }[] = [
  { id: 'bug', name: 'Bug', about: 'something is broken' }, { id: 'idea', name: 'Idea', about: 'something could be better' }, { id: 'confusing', name: 'Confusing', about: 'I did not know what to do' },
];
export interface Note { kind: NoteKind; text: string; /** When it was written, as a date in the standard computer form. */ at: string; chapter: number; place: string; spot: [number, number, number]; doing: string; objective: string; level: number; minutes: number; difficulty: string; graphics: string }

const STORAGE = 'twin-souls.notes', LONGEST = 2000;

export class Notes {
  private list: Note[] = [];
  constructor() {
    try { const old: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? '[]'); if (Array.isArray(old)) this.list = old.filter(sound); } catch { /* none yet, or storage is blocked */ }
  }
  get all(): readonly Note[] { return this.list; }
  /** False if the browser will not keep it. The note is then still here until the page closes. */
  add(note: Note): boolean { this.list.push({ ...note, text: note.text.trim().slice(0, LONGEST) }); return this.store(); }
  remove(note: Note): void { this.list = this.list.filter((n) => n !== note); this.store(); }
  private store(): boolean { try { localStorage.setItem(STORAGE, JSON.stringify(this.list)); return true; } catch { return false; } }
}
/** Is this really a note? Something else may have written over the record. */
const sound = (n: Partial<Note> | null): n is Note => !!n && typeof n.text === 'string' && typeof n.at === 'string' && typeof n.place === 'string' && typeof n.objective === 'string' && typeof n.doing === 'string' && NOTE_KINDS.some((k) => k.id === n.kind) && Array.isArray(n.spot) && n.spot.length === 3;

/** What is happening now, to go with the words. */
export function here(game: Game, kind: NoteKind, text: string): Note {
  const { player: p, state, settings } = game, fight = game.stage.current?.enemies.map((e) => e.def.name).join(' and '), said = game.dialogueUI.saying;
  return { kind, text, at: new Date().toISOString(), chapter: game.chapter, place: game.mapUI.placeName(), spot: [p.x, p.y, p.z].map((v) => Math.round(v * 10) / 10) as Note['spot'],
    doing: fight ? `fighting ${fight}` : said ? `in a conversation, at "${said.slice(0, 90)}${said.length > 90 ? '...' : ''}"` : game.pausedInPanel ? 'looking at the inventory or map' : 'exploring',
    objective: game.quests.objective, level: game.stats.level, minutes: Math.round(state.data.playSeconds / 60), difficulty: settings.difficulty, graphics: settings.quality };
}

/** Everything in one file that a person can read. Bugs come first. `browser` is what the browser calls itself. */
export function notesFile(notes: readonly Note[], browser: string): string {
  const lines = ['# The Twin Souls: tester\'s notes', '', `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}. Browser: ${browser}`];
  for (const kind of NOTE_KINDS) {
    const some = notes.filter((n) => n.kind === kind.id); if (!some.length) continue;
    lines.push('', `## ${kind.name} (${some.length})`);
    some.forEach((n, i) => lines.push('', `${i + 1}. ${n.text.replace(/\s*\n\s*/g, '\n   ')}`, `   - Where: Chapter ${CHAPTERS[n.chapter as Chapter]?.word ?? n.chapter}, ${n.place} (${n.spot.join(', ')}), ${n.doing}`, `   - Objective: ${n.objective}`, `   - Level ${n.level}, ${n.minutes} minutes played, ${n.difficulty} difficulty, ${n.graphics} graphics, written ${n.at.slice(0, 16).replace('T', ' ')} UTC`));
  }
  return `${lines.join('\n')}\n`;
}
