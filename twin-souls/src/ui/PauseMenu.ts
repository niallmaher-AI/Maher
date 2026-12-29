/** Main menu, pause menu, settings, controls, and the defeat and chapter-end screens. */
import type { Game } from '../game/Game';
import { ALL_CHAPTERS, CHAPTERS } from '../data/chapters';
import { CITY_DECISIONS } from '../data/city';
import { ARCHIVE_DECISIONS } from '../data/archive';
import { MOOR_DECISIONS } from '../data/moor';
import { FALLEN_DECISIONS } from '../data/fallen';
import { ENDINGS, LAST_DECISIONS, type Ending } from '../data/last';
import { LAMPS_NEEDED } from '../story/LastPuzzles';
import { hopes } from '../story/Legacy';
import { QUIET_DECISIONS } from '../data/quiet';
import { CAMP_DECISIONS } from '../data/camp';
import { UNDER_DECISIONS } from '../data/under';
import { VISITS } from '../data/visits';
import { canCarryOver, chapterAfter } from '../game/Chapters';
import { SECRETS } from '../data/finds';
import { DIFFICULTY, TIMING_HELP, type Difficulty, type TimingHelp } from '../data/balance';
import { parseBackup } from '../game/SaveManager';
import { ago } from '../game/Trouble';
import { here, NOTE_KINDS, notesFile, type NoteKind } from '../game/Notes';
import type { Chapter, SaveData } from '../game/GameState';
import { storySoFar } from '../story/Recap';
import type { Quality } from '../world/Atmosphere';
import { report, type SpeedResult } from '../game/SpeedTest';
import { ACTIONS, controls, type Action } from '../game/Controls';
import { el, keyName } from './dom';

export interface Settings { sensitivity: number; invertY: boolean; volume: number; music: boolean; musicVolume: number; natureVolume: number; sprint: boolean; /** `auto` finds the best that this computer can do. */ quality: Quality | 'auto'; /** Where `auto` had got to, as a step in AutoQuality.ts. */ autoStep?: number; /** What the last speed test found. */ speed?: SpeedResult; /** Which generation of graphics these settings were saved with. */ look?: number; difficulty: Difficulty;
  timingHelp: TimingHelp; /** Ticks that count in to each blow. */ timingSound: boolean;
  textSize: number; /** An ordinary typeface instead of the medieval ones. */ plainText: boolean; /** Camera shake. */ shake: boolean; /** The objective on the compass. */ marker: boolean }
export const TEXT_SIZES: [size: number, name: string][] = [[1, 'Normal'], [1.2, 'Large'], [1.4, 'Largest']];
/** What the player wants to do after losing a fight. */
export type AfterDefeat = 'again' | 'leave';

/** Gives the player a file. It goes to their downloads folder. */
function download(text: string, type: string, name: string): void { const link = el('a'); link.href = URL.createObjectURL(new Blob([text], { type })); link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 10000); }

const minutes = (s: SaveData): string => { const n = Math.max(1, Math.round(s.playSeconds / 60)); return `${n} minute${n === 1 ? '' : 's'}`; };

/** Where the player wants to go at the end of a chapter. */
export type Onward = 'begin' | 'return' | 'stay';

export class PauseMenu {
  protected readonly root = el('div', { class: 'menu' });
  constructor(protected readonly game: Game, layer: HTMLElement) { layer.append(this.root); }
  get isOpen(): boolean { return this.root.classList.contains('on'); }
  close(): void { this.root.className = 'menu'; this.root.replaceChildren(); }
  protected show(kind: string, ...children: HTMLElement[]): void { this.root.className = `menu on ${kind}`; this.root.replaceChildren(el('div', { class: 'menu-box' }, ...children)); (this.root.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus({ preventScroll: true }); }
  protected item(text: string, action: () => void, disabled = false): HTMLElement { return el('button', { text, disabled, onclick: () => { this.game.audio.start(); this.game.audio.play('click'); action(); } }); }

  /**
   * The first page: one game for one player or for two, whose saved games are kept apart. The games for two are pages of their
   * own (twins.html and coop.html), and the buttons here are only links to them, so that nothing of them is ever loaded here.
   */
  main(): void {
    const g = this.game, latest = ALL_CHAPTERS.filter((c) => g.saves.load(c)).at(-1), first = CHAPTERS[latest ?? 1];
    const back = () => this.main(), group = (name: string, about: string, ...items: HTMLElement[]) => el('section', {}, el('h2', { text: name }), el('p', { class: 'sub about', text: about }), ...items), coop = (text: string, page: string) => this.item(text, () => { location.href = page; });
    this.show('title modes', el('h1', { text: 'The Twin Souls' }), el('p', { class: 'sub', text: latest ? `Your campaign: Chapter ${first.word}, ${first.title}` : 'Two swords, one story' }), el('div', { class: 'groups' },
      group('Single Player', 'Kael and the two swords. Played alone, without a network.', this.item('Continue campaign', () => g.continueGame(latest), !latest), this.item('Start new campaign', () => this.newGame(back)), this.item('Load saved game', () => this.chapters()), this.item('Back up my progress', () => this.backup())),
      group('Two-Player Co-op', 'All ten chapters as Kael and Umbra, on two Macs at home. Saved apart from your own game.', coop('Host game', 'twins.html'), coop('Join game', 'twins.html'), coop('The Beacon Night, for two', 'coop.html#host')),
      group('Settings', 'For one player and for two.', this.item('Graphics, audio, difficulty', () => this.settings(back)), this.item('Controls', () => this.controls(back)), this.item('Accessibility', () => this.comfort(back)), ...(g.notes.all.length ? [this.item('My notes', () => this.notes(back))] : []))),
      ...(g.saves.available ? [] : [el('p', { class: 'warn', text: 'This browser window is blocking saved games. You can play, but progress will not be kept.' })]));
  }
  private newGame(back: () => void): void { const start = () => this.chooseDifficulty(undefined, back); if (this.game.saves.load(1)) this.confirm('Start again? Your saved game of Chapter One will be replaced.', start, back); else start(); }
  /** A button with a smaller line under its name, for pages with many places to choose from. */
  private card(name: string, about: string, action: () => void): HTMLElement { const b = this.item(name, action); b.append(el('small', { text: about })); return b; }
  /** Every chapter, two to a row. Choosing one offers to go on with it or to begin it. */
  private chapters(): void {
    const g = this.game;
    this.show('pause cards', el('h1', { text: 'Chapters' }), el('p', { class: 'sub', text: 'Each chapter keeps its own saved game.' }),
      el('div', { class: 'cards' }, ...ALL_CHAPTERS.map((c) => { const s = g.saves.load(c), { word, title } = CHAPTERS[c]; return this.card(`Chapter ${word}`, s ? `${title}. Level ${s.stats.level}, ${minutes(s)}` : title, () => this.startAt(c)); })), this.item('Back', () => this.main()));
  }
  /** What the tester had begun to write when the page was closed. */
  private draft = { text: '', kind: 'bug' as NoteKind };
  /** A page for a note about a bug, an idea or something confusing. */
  writeNote(back: () => void): void {
    const g = this.game, text = el('textarea'), kind = el('select'); text.rows = 5; text.maxLength = 2000; text.value = this.draft.text; text.placeholder = 'What happened, or what would you change?'; text.setAttribute('aria-label', 'Your note');
    for (const k of NOTE_KINDS) { const o = el('option', { text: `${k.name}: ${k.about}` }); o.value = k.id; o.selected = k.id === this.draft.kind; kind.append(o); }
    text.addEventListener('input', () => { this.draft.text = text.value; }); kind.addEventListener('change', () => { this.draft.kind = kind.value as NoteKind; });
    const about = here(g, 'bug', '');
    this.show('pause note', el('h1', { text: 'Write a note' }), el('label', {}, el('span', { text: 'Kind' }), kind), text,
      el('p', { class: 'sub about', text: `It also records where you are: ${about.place}, ${about.doing.split(',')[0]}.` }),
      this.item('Keep this note', () => {
        if (!this.draft.text.trim()) { text.focus(); return; }
        const kept = g.notes.add(here(g, this.draft.kind, this.draft.text)); this.draft = { text: '', kind: 'bug' }; back();
        g.hud.notice(kept ? `Note ${g.notes.all.length} kept. Pause and choose My notes to save them to a file` : 'This browser window will not keep notes after it closes. Save them to a file first');
      }), this.item('My notes', () => this.notes(() => this.writeNote(back))), this.item('Back', back));
    text.focus();
  }
  private saveNotes(): void { download(notesFile(this.game.notes.all, navigator.userAgent), 'text/markdown', `twin-souls-notes-${new Date().toISOString().slice(0, 10)}.md`); }
  /** For the end of a chapter, when a tester is ready to pass the notes on. */
  private notesButton(): HTMLElement[] { const n = this.game.notes.all.length; return n ? [this.item(`Save my ${n === 1 ? 'note' : `${n} notes`} to a file`, () => { this.saveNotes(); this.note('The file is in your downloads folder.'); })] : []; }
  /** Every note so far, and the way to put them in one file. */
  notes(back: () => void, message = ''): void {
    const { notes } = this.game, again = (text = '') => this.notes(back, text);
    this.show('pause wide notes', el('h1', { text: 'My notes' }), el('p', { class: 'sub', text: notes.all.length ? 'They are kept only in this browser until you save them to a file.' : controls.fill('None yet. Press {note} while you play to write one.') }),
      ...(notes.all.length ? [this.item('Save all notes to a file', () => { this.saveNotes(); again('The file is in your downloads folder. Your notes are still here too.'); })] : []), ...(message ? [el('p', { class: 'sub feedback', text: message })] : []),
      el('ul', { class: 'deeds' }, ...[...notes.all].reverse().map((n) => el('li', {}, el('b', { text: `${NOTE_KINDS.find((k) => k.id === n.kind)!.name}. ` }), n.text, el('small', { text: ` Chapter ${CHAPTERS[n.chapter as Chapter]?.word ?? n.chapter}, ${n.place}. ` }), el('button', { class: 'small', text: 'Delete', onclick: () => this.confirm(`Delete this note? "${n.text.slice(0, 120)}"`, () => { notes.remove(n); again(); }, () => again(), 'Delete it', 'Keep it') })))),
      this.item('Back', back));
  }
  /** Saves to a file, and back from one. */
  private backup(message = ''): void {
    const g = this.game, text = g.saves.backup(), file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.style.display = 'none';
    const describe = (s: SaveData) => `Chapter ${CHAPTERS[s.chapter].word}, level ${s.stats.level}, ${minutes(s)}`;
    file.addEventListener('change', () => { void (async () => {
      const chosen = file.files?.[0]; if (!chosen) return;
      const saves = chosen.size < 4e6 ? parseBackup(await chosen.text()) : null;
      if (!saves) { this.backup('That is not a Twin Souls backup, or it is damaged. Nothing was changed.'); return; }
      const lost = saves.filter((s) => g.saves.load(s.chapter)), put = () => this.backup(g.saves.restore(saves) ? 'Your progress is back. Choose Continue campaign on the main menu.' : 'This browser window will not allow saving.');
      if (lost.length) this.confirm(`The file holds: ${saves.map(describe).join('; ')}. It will replace what this browser has now: ${lost.map((s) => describe(g.saves.load(s.chapter)!)).join('; ')}.`, put, () => this.backup(), 'Use the file'); else put();
    })(); });
    this.show('pause', el('h1', { text: 'Back up my progress' }), el('p', { class: 'sub', text: 'Your game is kept only in this browser. Clearing the browser\'s data deletes it, and Safari can delete it after seven days without a visit. A file is safe from both, and can be opened on another computer.' }),
      this.item('Save to a file', () => {
        download(text!, 'application/json', `twin-souls-${new Date().toISOString().slice(0, 10)}.json`);
        this.backup('The file is in your downloads folder.');
      }, !text), this.item('Load from a file', () => file.click(), !g.saves.available), file,
      ...(message ? [el('p', { class: 'sub feedback', text: message })] : text ? [] : [el('p', { class: 'sub', text: 'There is no saved game yet.' })]), this.item('Back', () => this.main()));
  }
  /** What has happened, what was chosen and what comes next. */
  storySoFar(leave: string, back: () => void): void {
    const g = this.game, { events, choices } = storySoFar(g.state.data);
    this.show('pause story', el('h1', { text: 'The story so far' }),
      ...(events.length ? events : ['Kael, once a knight of the King, is walking back to the village he refused to burn.']).map((text) => el('p', { text })),
      ...(choices.length ? [el('h2', { text: 'What you chose' }), el('ul', { class: 'deeds' }, ...choices.map((text) => el('li', { text })))] : []),
      el('h2', { text: 'Now' }), el('p', { text: `${controls.fill(g.quests.objective)}.` }), this.item(leave, back));
  }
  /** One chapter: go on where it was left, or begin it with the Kael who finished the one before, or with a ready-made one. */
  private startAt(chapter: Chapter): void {
    const g = this.game, { word, title, about, ready } = CHAPTERS[chapter], again = () => this.startAt(chapter), saved = g.saves.load(chapter);
    const older = g.saves.earlier(chapter), earlier = older && older.savedAt !== saved?.savedAt ? [this.item('Open an earlier save', () => g.loadEarlier(chapter)), el('p', { class: 'sub about', text: `Level ${older.stats.level}, ${minutes(older)}.` })] : [];
    const top = [el('h1', { text: `Chapter ${word}` }), el('p', { class: 'sub', text: about ? `${title}. ${about}` : `${title}.` }), ...(saved ? [this.item('Go on where I left off', () => g.continueGame(chapter)), el('p', { class: 'sub about', text: `Level ${saved.stats.level}, ${minutes(saved)}.` })] : []), ...earlier], back = this.item('Back', () => this.chapters());
    if (chapter === 1) { this.show('pause', ...top, this.item('Begin a new game', () => this.newGame(again)), back); return; }
    const before = CHAPTERS[(chapter - 1) as Chapter].word, old = g.saves.load((chapter - 1) as Chapter), mine = canCarryOver(old);
    const begin = (own: boolean) => { const go = () => this.chooseDifficulty(() => g.startChapter(chapter, own), again); if (saved) this.confirm(`Start again? Your saved game of Chapter ${word} will be replaced. Your other chapters are not affected.`, go, again); else go(); };
    this.show('pause', ...top,
      ...(mine ? [this.item('Bring my own Kael', () => begin(true)), el('p', { class: 'sub about', text: `Level ${old.stats.level}, with everything he owns and ${old.gold} gold. Your Chapter ${before} save stays as it is.` })] : []),
      this.item('Start with a ready-made Kael', () => begin(false)), el('p', { class: 'sub about', text: `${ready}${mine ? '' : ` To bring your own Kael, finish Chapter ${before} first.`}` }), back);
  }
  private chooseDifficulty(start: () => void = () => this.game.startNew(), back: () => void = () => this.main()): void {
    const g = this.game;
    this.show('pause', el('h1', { text: 'Choose a difficulty' }), el('p', { class: 'sub', text: 'You can change this at any time in Settings.' }),
      ...(Object.keys(DIFFICULTY) as Difficulty[]).flatMap((id) => [this.item(DIFFICULTY[id].name, () => { g.settings.difficulty = id; g.applySettings(); start(); }), el('p', { class: 'sub about', text: DIFFICULTY[id].about })]),
      this.item('Back', back));
    ([...this.root.querySelectorAll('button')].find((b) => b.textContent === DIFFICULTY.normal.name))?.focus({ preventScroll: true });
  }
  pause(): void {
    const g = this.game;
    this.show('pause', el('h1', { text: 'Paused' }), this.item('Resume', () => g.resume()),
      ...(g.canSave && g.again.possible ? [this.item('Start this puzzle again', () => { g.resume(); g.again.run(); })] : []),
      this.item('Save game', () => { const ok = g.save(); this.pause(); this.note(ok ? 'Game saved.' : 'This browser window will not allow saving.'); }, !g.canSave),
      this.item('Load last save', () => g.continueGame(), !g.saves.load(g.state.data.chapter)),
      this.item('I am stuck', () => this.stuck()),
      this.item('The story so far', () => this.storySoFar('Back', () => this.pause())),
      this.item('Write a note', () => this.writeNote(() => this.pause())), ...(g.notes.all.length ? [this.item('My notes', () => this.notes(() => this.pause()))] : []),
      this.item('Settings', () => this.settings(() => this.pause())), this.item('Controls', () => this.controls(() => this.pause())),
      this.item('Return to main menu', () => { if (g.canSave) g.save(); g.toMenu(); }), ...(g.canSave ? [] : [el('p', { class: 'sub', text: 'You cannot save in the middle of a fight or conversation.' })]));
  }
  /** Ways out for a player who cannot go on. None of them loses more than it says. */
  private stuck(): void {
    const g = this.game, { chapter } = g.state.data, last = g.saves.load(chapter), older = g.saves.earlier(chapter), about = (text: string) => el('p', { class: 'sub about', text });
    this.show('pause', el('h1', { text: 'I am stuck' }),
      ...(g.canUnstick ? [this.item('Kael cannot move', () => g.unstick()), about('Puts him back where he last walked freely. Choose it again to go further back. Nothing is lost.')] : []),
      ...(last ? [this.item('Load last save', () => g.continueGame()), about(`Made ${ago(last.savedAt)}.`)] : []),
      ...(older && older.savedAt !== last?.savedAt ? [this.item('Load an earlier save', () => g.loadEarlier(chapter)), about(`Made ${ago(older.savedAt)}.`)] : []),
      about(controls.fill('If you do not know what to do next, stand still and press {listen}: the swords pull towards the objective.')), this.item('Back', () => this.pause()));
  }
  /** The game has mended itself, and says so. */
  fault(text: string, on: () => void): void { this.show('pause', el('h1', { text: 'Something went wrong' }), el('p', { class: 'sub', text }), el('p', { class: 'sub', text: 'What happened has been added to My notes. Save them to a file from there, so that it can be put right.' }), this.item('Carry on', on)); }
  private note(text: string): void { this.root.firstElementChild!.append(el('p', { class: 'sub', text })); }
  private confirm(text: string, yes: () => void, no: () => void, go = 'Start again', stay = 'Keep my game'): void { this.show('pause', el('h1', { text: 'Are you sure?' }), el('p', { class: 'sub', text }), this.item(stay, no), this.item(go, yes)); }

  settings(back: () => void): void {
    const s = this.game.settings, apply = () => this.game.applySettings();
    const slider = (label: string, min: number, max: number, value: number, set: (v: number) => void) => { const i = el('input'); i.type = 'range'; i.min = String(min); i.max = String(max); i.step = '0.05'; i.value = String(value); i.addEventListener('input', () => { set(Number(i.value)); apply(); }); return el('label', {}, el('span', { text: label }), i); };
    const check = el('input'); check.type = 'checkbox'; check.checked = s.invertY; check.addEventListener('change', () => { s.invertY = check.checked; apply(); });
    const music = el('input'); music.type = 'checkbox'; music.checked = s.music; music.addEventListener('change', () => { s.music = music.checked; apply(); });
    const run = el('input'); run.type = 'checkbox'; run.checked = s.sprint; run.addEventListener('change', () => { s.sprint = run.checked; apply(); });
    const q = el('select'); for (const [v, t] of [['auto', 'Automatic: the best this computer can do'], ['low', 'Low: fastest, no shadows'], ['medium', 'Medium'], ['high', 'High: best shadows and edges']]) { const o = el('option', { text: t }); o.value = v; o.selected = s.quality === v; q.append(o); } q.addEventListener('change', () => { s.quality = q.value as Settings['quality']; apply(); });
    const level = el('select'), about = el('p', { class: 'sub about', text: DIFFICULTY[s.difficulty].about });
    for (const id of Object.keys(DIFFICULTY) as Difficulty[]) { const o = el('option', { text: DIFFICULTY[id].name }); o.value = id; o.selected = s.difficulty === id; level.append(o); }
    level.addEventListener('change', () => { s.difficulty = level.value as Difficulty; about.textContent = DIFFICULTY[s.difficulty].about; apply(); });
    const help = el('select'), helpAbout = el('p', { class: 'sub about', text: TIMING_HELP[s.timingHelp].about });
    for (const id of Object.keys(TIMING_HELP) as TimingHelp[]) { const o = el('option', { text: TIMING_HELP[id].name }); o.value = id; o.selected = s.timingHelp === id; help.append(o); }
    help.addEventListener('change', () => { s.timingHelp = help.value as TimingHelp; helpAbout.textContent = TIMING_HELP[s.timingHelp].about; apply(); });
    const status = el('p', { class: 'sub' });
    this.show('pause', el('h1', { text: 'Settings' }), this.item('Reading and comfort', () => this.comfort(() => this.settings(back))), el('label', {}, el('span', { text: 'Difficulty' }), level), about, el('label', {}, el('span', { text: 'Timing help' }), help), helpAbout, this.tick('Ticks that count in to each blow', s.timingSound, (v) => { s.timingSound = v; }), slider('Mouse sensitivity', 0.2, 3, s.sensitivity, (v) => { s.sensitivity = v; }), el('label', {}, el('span', { text: 'Music' }), music), slider('Music volume', 0, 1, s.musicVolume, (v) => { s.musicVolume = v; }), slider('Nature sounds volume', 0, 1, s.natureVolume, (v) => { s.natureVolume = v; }), slider('Sound effects volume', 0, 1, s.volume, (v) => { s.volume = v; }), el('label', {}, el('span', { text: 'Invert vertical look' }), check), el('label', {}, el('span', { text: 'Sprint always on' }), run), el('label', {}, el('span', { text: 'Graphics quality' }), q), ...(this.game.state.mode === 'menu' ? [this.item('Test this Mac', () => this.speedTest(back))] : [el('p', { class: 'sub about', text: 'To test how fast this computer is, open Settings from the main menu.' })]), this.item('Test sound', () => { this.game.audio.play('level'); setTimeout(() => { status.textContent = !this.game.audio.running ? 'The browser is blocking sound. Click here again, and check that the tab is not muted.' : s.volume < 0.05 ? 'The sound effects volume above is at zero.' : 'Playing now. If you hear nothing, check the sound output of this computer and that the tab is not muted.'; }, 300); }), status, this.item('Back', back));
  }
  /** About a minute with the busiest places, behind a page that hides them, because the player may not have been there yet. */
  private speedTest(back: () => void): void {
    const g = this.game, to = () => this.settings(back), about = el('p', { class: 'sub feedback', text: 'Getting ready' }); about.setAttribute('role', 'status');
    this.show('pause testing', el('h1', { text: 'Testing this computer' }), el('p', { class: 'sub', text: 'This takes about a minute. The game is drawing its busiest places behind this page. Please leave this window in front, and do not use the computer for anything else until it has finished.' }), about, this.item('Stop', () => g.speedTest.stop()));
    void g.speedTest.run((text) => { about.textContent = text; }).then((result) => { if (!result) { to(); return; } g.settings.speed = result; if (g.settings.quality === 'auto') g.settings.autoStep = result.step; g.applySettings(); this.speedResult(result, to); });
  }
  private speedResult(r: SpeedResult, back: () => void): void {
    const text = report(r), said = el('p', { class: 'sub feedback' }), box = el('pre', { class: 'report', text }); said.setAttribute('role', 'status');
    this.show('pause', el('h1', { text: 'How fast this computer is' }), el('p', { class: 'sub', text: 'Pictures in a second: 60 is perfectly smooth, and below 30 is hard to play. Automatic quality starts from what was found here.' }), box,
      this.item('Copy these results', () => { const byHand = () => { getSelection()?.selectAllChildren(box); said.textContent = 'This browser would not copy them. They are selected now: press Command and C.'; }; if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => { said.textContent = 'Copied. You can paste them into a message.'; }, byHand); else byHand(); }), said, this.item('Back', back));
  }
  private tick(label: string, on: boolean, set: (on: boolean) => void): HTMLElement { const i = el('input'); i.type = 'checkbox'; i.checked = on; i.addEventListener('change', () => { set(i.checked); this.game.applySettings(); }); return el('label', {}, el('span', { text: label }), i); }
  private comfort(back: () => void): void {
    const s = this.game.settings, size = el('select');
    for (const [v, name] of TEXT_SIZES) { const o = el('option', { text: name }); o.value = String(v); o.selected = s.textSize === v; size.append(o); }
    size.addEventListener('change', () => { s.textSize = Number(size.value); this.game.applySettings(); });
    this.show('pause', el('h1', { text: 'Reading and comfort' }), el('label', {}, el('span', { text: 'Text size' }), size), this.tick('Plain lettering', s.plainText, (v) => { s.plainText = v; }),
      this.tick('Camera shake', s.shake, (v) => { s.shake = v; }), this.tick('Show the next story place on the compass, as a yellow star', s.marker, (v) => { s.marker = v; }),
      el('p', { class: 'sub about', text: controls.fill('Without it, press {listen} and the swords will pull towards the objective.') }), this.item('Back', back));
  }
  /** Every action with its key. Choosing one waits for the next key or mouse button and gives it that job. */
  controls(back: () => void): void {
    const list = el('dl', { class: 'controls' }), status = el('p', { class: 'sub feedback', text: 'Choose a control to change it.' });
    status.setAttribute('role', 'status');
    let stop = () => {}; // Ends the wait for a key, if there is one.
    const listen = (action: Action, button: HTMLButtonElement) => {
      stop(); button.replaceChildren('Press a key...'); button.classList.add('waiting');
      status.textContent = 'Press the new key, or the right or middle mouse button. Esc cancels.';
      const finish = (message: string) => { stop(); status.textContent = message; };
      const choose = (code: string, key: string) => { const r = controls.assign(action, code, key); if (r.ok) finish(r.message); else status.textContent = r.message; };
      // These run before every other listener, so that the key does nothing else while it is being chosen.
      const onKey = (e: KeyboardEvent) => { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') finish('Nothing was changed.'); else choose(e.code, e.key); };
      const onMouse = (e: MouseEvent) => { if (e.button === 0) { if (!button.contains(e.target as Node)) finish('Nothing was changed.'); return; } if (e.button > 2) return; e.preventDefault(); e.stopImmediatePropagation(); choose(`Mouse${e.button}`, ''); };
      const noMenu = (e: Event) => e.preventDefault();
      window.addEventListener('keydown', onKey, true); window.addEventListener('mousedown', onMouse, true); window.addEventListener('contextmenu', noMenu, true);
      stop = () => {
        stop = () => {};
        window.removeEventListener('keydown', onKey, true); window.removeEventListener('mousedown', onMouse, true); setTimeout(() => window.removeEventListener('contextmenu', noMenu, true), 300);
        button.classList.remove('waiting'); button.replaceChildren(keyName(action));
      };
    };
    for (const a of ACTIONS) {
      const button = el('button', { aria: `Change the key for: ${a.name}` }, keyName(a.id)); button.dataset.bind = a.id;
      button.addEventListener('click', () => { if (!button.classList.contains('waiting')) listen(a.id, button); });
      list.append(el('dt', { text: a.name }), el('dd', {}, button));
    }
    for (const [k, t] of [['Mouse', 'Look (click the game first, or drag)'], ['Esc', 'Pause'], ['1 to 9', 'Choose in conversations and fights, or a piece to build'], ['Click', 'Building: place or take down (or use the Interact key)'], ['Wheel', 'Building: turn the piece']]) list.append(el('dt', { text: t }), el('dd', {}, el('kbd', { text: k })));
    const pad = el('dl', { class: 'controls' }), onPad: [string, string][] = [['Left stick', 'Walk, and move about in menus'], ['Right stick', 'Look, and scroll long pages'], ['Press left stick', 'Sprint on or off'], ['Press right stick', 'Sneak, or stand up again'],
      [controls.padLabel('jump'), 'Jump, choose, and time a hit or block'], [controls.padLabel('interact'), 'Interact, continue, place a piece'], [controls.padLabel('dash'), 'Dash, go back, finish building'], [controls.padLabel('listen'), 'Listen to the swords, skip in a conversation, take down'],
      [controls.padLabel('target'), 'Change target, or the next piece to build'], [controls.padLabel('buildTurn'), 'Building: turn the piece'], [controls.padLabel('buildPage'), 'Building: show other pieces'], ['Pad up', 'Inventory'], ['Pad down', 'Start or finish building'], [controls.padLabel('map'), 'Map'], [controls.padLabel('start'), 'Pause']];
    for (const [k, t] of onPad) pad.append(el('dt', { text: t }), el('dd', {}, el('kbd', { text: k })));
    this.show('pause wide', el('h1', { text: 'Controls' }), status, list, el('h2', { text: 'With a controller' }), el('p', { class: 'sub about', text: 'Connect it by cable or Bluetooth, then press any button. These buttons cannot be changed yet.' }), pad, this.item('Restore the original controls', () => { stop(); controls.reset(); status.textContent = 'The original controls are back.'; }), this.item('Back', () => { stop(); back(); }));
  }

  /** Kael has lost a fight. A story fight has to be won, so it cannot be left. */
  defeat(story: boolean): Promise<AfterDefeat> {
    const g = this.game, s = g.settings, easier: Partial<Record<TimingHelp, [TimingHelp, string]>> = { off: ['wide', 'Fight again, with more time for each press'], wide: ['auto', 'Fight again, with the timing done for me'] }, next = easier[s.timingHelp];
    return new Promise((r) => {
      const choose = (answer: AfterDefeat) => () => { this.close(); r(answer); };
      this.show('defeat', el('h1', { text: 'Kael falls' }), el('p', { class: 'sub', text: story ? 'The swords will not let him stay down.' : `The dead of ${CHAPTERS[g.chapter].place} do not rest here. Neither will he.` }),
        this.item('Fight again', choose('again')), ...(next ? [this.item(next[1], () => { s.timingHelp = next[0]; g.applySettings(); choose('again')(); })] : []),
        ...(story ? [] : [this.item('Step away', choose('leave'))]), ...(!story && g.stats.attributePoints ? [el('p', { class: 'sub', text: `Kael has ${g.stats.attributePoints} attribute ${g.stats.attributePoints === 1 ? 'point' : 'points'} to spend. Step away and press ${controls.label('inventory')}, and he will be stronger.` })] : []), el('p', { class: 'sub', text: 'Health and potions go back to what they were before the fight.' }));
    });
  }
  /** What Kael did in this chapter, by the names of the decisions. */
  private deeds(ids: string[]): HTMLElement { return el('ul', { class: 'deeds' }, ...this.game.state.data.decisions.filter((x) => ids.includes(x.id)).map((x) => el('li', { text: controls.fill(x.text) }))); }
  private tally(found: string): HTMLElement { const d = this.game.state.data; return el('p', { class: 'sub', text: `Level ${d.stats.level}. ${minutes(d)}. ${found}` }); }
  private found(what: string, chapter = this.game.chapter): string { const { finds } = CHAPTERS[chapter], { flags } = this.game.state.data; return `${finds.filter((f) => flags[f]).length} of ${finds.length} ${what} found.`; }
  /** The end of Chapter Two, which leads on into the city. */
  partEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Two' }), el('p', { class: 'sub', text: `${CHAPTERS[2].title}: what the mountain will remember` }), this.deeds(['kerrow_book', 'wick', 'towers', 'pell_page', 'ansel_letter', 'roll', 'west_watch', 'nameless', 'army', 'vanguard']), this.tally(this.found('pieces of hidden gear'))]);
  }
  /** The end of Chapter Three, which leads down the stair. */
  cityEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Three' }), el('p', { class: 'sub', text: `${CHAPTERS[3].title}: what Ostrey will remember` }), this.deeds(CITY_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  /** The end of Chapter Four. */
  underEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Four' }), el('p', { class: 'sub', text: `${CHAPTERS[4].title}: what the dark will remember` }), this.deeds(UNDER_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  /** The end of Chapter Five. */
  campEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Five' }), el('p', { class: 'sub', text: `${CHAPTERS[5].title}: what the south road will remember` }), this.deeds(CAMP_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  /** The end of Chapter Six. */
  archiveEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Six' }), el('p', { class: 'sub', text: `${CHAPTERS[6].title}: what will be written down` }), this.deeds(ARCHIVE_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  moorEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Seven' }), el('p', { class: 'sub', text: `${CHAPTERS[7].title}: what the two of them will remember` }), this.deeds(MOOR_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  /** The end of Chapter Eight. */
  /** The end of the whole story: how it went, what lit the lamps, and, for a player who missed the hopeful ending, what would have changed it. */
  lastPage(): Promise<'stay' | 'again' | 'menu'> {
    const { data } = this.game.state, f = data.flags, end = f.last_end as Ending, all = hopes(data), lit = all.filter((h) => h.met), dark = all.filter((h) => !h.met), seen = (Object.keys(ENDINGS) as Ending[]).filter((e) => f[`ln_seen_${e}`]);
    const lamps = dark.length === 0 ? 'All sixteen lamps were burning.' : `${lit.length} of the sixteen lamps ${lit.length === 1 ? 'was' : 'were'} burning.`, short = lit.length < LAMPS_NEEDED;
    return new Promise((r) => { const pick = (text: string, choice: 'stay' | 'again' | 'menu') => this.item(text, () => { this.close(); r(choice); });
      this.show('ending', el('h1', { text: 'The End' }), el('p', { class: 'sub', text: `The Twin Souls. ${ENDINGS[end]}` }), this.deeds(LAST_DECISIONS),
        el('p', { class: 'sub', text: short ? `${lamps} It takes ${LAMPS_NEEDED} before he can believe that he may go. These would have been lit, if things had gone differently:` : end === 'free' ? `${lamps} That is why he believed you.` : `${lamps} It takes ${LAMPS_NEEDED}. He would have believed you, if you had told him that he could go.` }),
        ...(short ? [el('ul', { class: 'deeds' }, ...dark.map((h) => el('li', { text: controls.fill(h.missed) })))] : []), this.tally(this.found('hidden places', 10)), el('p', { class: 'sub', text: `Endings seen: ${seen.length} of 3. ${seen.map((e) => ENDINGS[e]).join('. ')}.` }),
        ...this.notesButton(), pick('Stay in Harrowmere', 'stay'), ...(data.lastStand ? [pick('Stand before him again, and choose differently', 'again')] : []), pick('Main menu', 'menu')); });
  }
  fallenEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Nine' }), el('p', { class: 'sub', text: `${CHAPTERS[9].title}: what Ostrey will remember, this time` }), this.deeds(FALLEN_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  quietEnd(): Promise<Onward> {
    return this.onward([el('h1', { text: 'End of Chapter Eight' }), el('p', { class: 'sub', text: `${CHAPTERS[8].title}: what the dead will remember` }), this.deeds(QUIET_DECISIONS), this.tally(this.found('hidden places'))]);
  }
  /** Which place to travel to. Null for staying where he is. */
  travel(): Promise<Chapter | null> {
    const g = this.game, { chapter } = g.state.data, stirred = g.state.has('chapter_four_complete');
    // Only places where he has already been. Chapter Nine is in Ostrey too, so from then on there is only the later Ostrey to go back to.
    const places = ALL_CHAPTERS.filter((c) => c !== g.chapter && (c === chapter || (c < chapter && VISITS[c] && !(c === 3 && chapter >= 9)))).reverse();
    return new Promise((r) => { const go = (to: Chapter | null) => () => { this.close(); r(to); };
      this.show('pause cards travel', el('h1', { text: 'Where to?' }), el('p', { class: 'sub', text: 'Kael takes everything he carries, and can come back the same way. The story waits for him.' }),
        el('div', { class: 'cards' }, ...places.map((c) => { const v = VISITS[c]; return this.card(c === chapter ? `Back to ${CHAPTERS[c].land}` : v!.name, c === chapter ? 'Where the story is.' : stirred ? v!.after : v!.before, go(c)); })), this.item('Stay here', go(null))); });
  }
  /** The end of Chapter One, which leads straight on. Returns what the player chose to do. */
  ending(): Promise<Onward> {
    const d = this.game.state.data;
    return this.onward([el('h1', { text: 'End of Chapter One' }), el('p', { class: 'sub', text: 'What Harrowmere will remember' }), el('ul', { class: 'deeds' }, ...d.decisions.map((x) => el('li', { text: x.text }))),
      this.tally(`${d.discovered.length} places discovered. ${SECRETS.filter((id) => d.flags[`used_${id}`]).length} of ${SECRETS.length} secrets found.`)]);
  }
  /** Asked again on the road, for players who stayed to explore. */
  setOut(): Promise<Onward> {
    const now = this.game.state.data.chapter, next = CHAPTERS[chapterAfter(now)!], { road, land } = CHAPTERS[now];
    return this.onward([el('h1', { text: road }), el('p', { class: 'sub', text: `Chapter ${next.word}: ${next.title}. Kael keeps his level, his gold and everything he carries. You can come back to ${land} from the main menu.` })]);
  }
  protected onward(top: HTMLElement[]): Promise<Onward> {
    const now = this.game.state.data.chapter, next = chapterAfter(now), begun = next && this.game.saves.load(next), stay = `Keep exploring ${now === 8 ? 'the moor' : CHAPTERS[now].land}`;
    return new Promise((r) => { const pick = (text: string, choice: Onward) => this.item(text, () => { this.close(); r(choice); });
      this.show('ending', ...top, ...this.notesButton(), ...(!next ? [] : [...(begun ? [pick(`Return to ${CHAPTERS[next].land} where you left it`, 'return')] : []), pick(begun ? `Begin Chapter ${CHAPTERS[next].word} again with this Kael` : CHAPTERS[next].follow, 'begin')]), pick(stay, 'stay')); });
  }
}
