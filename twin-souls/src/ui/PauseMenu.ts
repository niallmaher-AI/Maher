/** Main menu, pause menu, settings, controls, and the defeat and chapter-end screens. */
import type { Game } from '../game/Game';
import { MOUNTAIN_FINDS, MOUNTAIN_TITLE } from '../data/mountain';
import { canCarryOver } from '../game/Chapters';
import { SECRETS } from '../data/finds';
import { DIFFICULTY, type Difficulty } from '../data/balance';
import type { Quality } from '../world/Atmosphere';
import { ACTIONS, controls, type Action } from '../game/Controls';
import { el, keycap } from './dom';

export interface Settings { sensitivity: number; invertY: boolean; volume: number; music: boolean; musicVolume: number; sprint: boolean; quality: Quality; /** Which generation of graphics these settings were saved with. */ look?: number; difficulty: Difficulty }

/** Where the player wants to go after Chapter One. */
export type Onward = 'begin' | 'return' | 'stay';

export class PauseMenu {
  private readonly root = el('div', { class: 'menu' });
  constructor(private readonly game: Game, layer: HTMLElement) { layer.append(this.root); }
  get isOpen(): boolean { return this.root.classList.contains('on'); }
  close(): void { this.root.className = 'menu'; this.root.replaceChildren(); }
  private show(kind: string, ...children: HTMLElement[]): void { this.root.className = `menu on ${kind}`; this.root.replaceChildren(el('div', { class: 'menu-box' }, ...children)); (this.root.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus({ preventScroll: true }); }
  private item(text: string, action: () => void, disabled = false): HTMLElement { return el('button', { text, disabled, onclick: () => { this.game.audio.start(); this.game.audio.play('click'); action(); } }); }

  main(): void {
    const g = this.game, save = g.saves.load(1), second = g.saves.load(2);
    this.show('title', el('h1', { text: 'The Twin Souls' }), el('p', { class: 'sub', text: second ? `Chapter Two: ${MOUNTAIN_TITLE}` : 'Chapter One: What the Fire Uncovered' }),
      // It is one story, so the furthest chapter comes first. The earlier one stays open to go back to.
      ...(second ? [this.item('Continue Chapter Two', () => g.continueGame(2))] : []),
      ...(save ? [this.item(second ? 'Return to Chapter One' : 'Continue', () => g.continueGame(1))] : []),
      this.item('New Game', () => save ? this.confirm('Start again? Your saved game of Chapter One will be replaced.', () => this.chooseDifficulty(), () => this.main()) : this.chooseDifficulty()),
      this.item('Start at Chapter Two', () => this.chapterTwo()),
      this.item('Settings', () => this.settings(() => this.main())), this.item('Controls', () => this.controls(() => this.main())),
      ...(g.saves.available ? [] : [el('p', { class: 'warn', text: 'This browser window is blocking saved games. You can play, but progress will not be kept.' })]));
  }
  /** Who climbs the mountain: the Kael who finished Chapter One, or a ready-made one. */
  private chapterTwo(): void {
    const g = this.game, old = g.saves.load(1), mine = canCarryOver(old);
    const begin = (own: boolean) => { const go = () => this.chooseDifficulty(() => g.startChapterTwo(own), () => this.chapterTwo()); if (g.saves.load(2)) this.confirm('Start again? Your saved game of Chapter Two will be replaced. Chapter One is not affected.', go, () => this.chapterTwo()); else go(); };
    this.show('pause', el('h1', { text: 'Chapter Two' }), el('p', { class: 'sub', text: `${MOUNTAIN_TITLE}. Cairn Pass, and the fortress of Cairnhold.` }),
      ...(mine ? [this.item('Bring my own Kael', () => begin(true)), el('p', { class: 'sub about', text: `Level ${old.stats.level}, with everything he owns and ${old.gold} gold. Your Chapter One save stays as it is.` })] : []),
      this.item('Start with a ready-made Kael', () => begin(false)), el('p', { class: 'sub about', text: `Level 4, with both swords, their four powers and a good coat.${mine ? '' : ' To bring your own Kael, finish Chapter One first.'}` }),
      this.item('Back', () => this.main()));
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
      this.item('Save game', () => { const ok = g.save(); this.pause(); this.note(ok ? 'Game saved.' : 'This browser window will not allow saving.'); }, !g.canSave),
      this.item('Load last save', () => g.continueGame(), !g.saves.load(g.chapter)),
      this.item('Settings', () => this.settings(() => this.pause())), this.item('Controls', () => this.controls(() => this.pause())),
      this.item('Return to main menu', () => { if (g.canSave) g.save(); g.toMenu(); }), ...(g.canSave ? [] : [el('p', { class: 'sub', text: 'You cannot save in the middle of a fight or conversation.' })]));
  }
  private note(text: string): void { this.root.firstElementChild!.append(el('p', { class: 'sub', text })); }
  private confirm(text: string, yes: () => void, no: () => void): void { this.show('pause', el('h1', { text: 'Are you sure?' }), el('p', { class: 'sub', text }), this.item('Keep my game', no), this.item('Start again', yes)); }

  settings(back: () => void): void {
    const s = this.game.settings, apply = () => this.game.applySettings();
    const slider = (label: string, min: number, max: number, value: number, set: (v: number) => void) => { const i = el('input'); i.type = 'range'; i.min = String(min); i.max = String(max); i.step = '0.05'; i.value = String(value); i.addEventListener('input', () => { set(Number(i.value)); apply(); }); return el('label', {}, el('span', { text: label }), i); };
    const check = el('input'); check.type = 'checkbox'; check.checked = s.invertY; check.addEventListener('change', () => { s.invertY = check.checked; apply(); });
    const music = el('input'); music.type = 'checkbox'; music.checked = s.music; music.addEventListener('change', () => { s.music = music.checked; apply(); });
    const run = el('input'); run.type = 'checkbox'; run.checked = s.sprint; run.addEventListener('change', () => { s.sprint = run.checked; apply(); });
    const q = el('select'); for (const [v, t] of [['low', 'Low: fastest, no shadows'], ['medium', 'Medium'], ['high', 'High: best shadows and edges']]) { const o = el('option', { text: t }); o.value = v; o.selected = s.quality === v; q.append(o); } q.addEventListener('change', () => { s.quality = q.value as Quality; apply(); });
    const level = el('select'), about = el('p', { class: 'sub about', text: DIFFICULTY[s.difficulty].about });
    for (const id of Object.keys(DIFFICULTY) as Difficulty[]) { const o = el('option', { text: DIFFICULTY[id].name }); o.value = id; o.selected = s.difficulty === id; level.append(o); }
    level.addEventListener('change', () => { s.difficulty = level.value as Difficulty; about.textContent = DIFFICULTY[s.difficulty].about; apply(); });
    const status = el('p', { class: 'sub' });
    this.show('pause', el('h1', { text: 'Settings' }), el('label', {}, el('span', { text: 'Difficulty' }), level), about, slider('Mouse sensitivity', 0.2, 3, s.sensitivity, (v) => { s.sensitivity = v; }), el('label', {}, el('span', { text: 'Music' }), music), slider('Music volume', 0, 1, s.musicVolume, (v) => { s.musicVolume = v; }), slider('Sound effects volume', 0, 1, s.volume, (v) => { s.volume = v; }), el('label', {}, el('span', { text: 'Invert vertical look' }), check), el('label', {}, el('span', { text: 'Sprint always on' }), run), el('label', {}, el('span', { text: 'Graphics quality' }), q), this.item('Test sound', () => { this.game.audio.play('level'); setTimeout(() => { status.textContent = !this.game.audio.running ? 'The browser is blocking sound. Click here again, and check that the tab is not muted.' : s.volume < 0.05 ? 'The sound effects volume above is at zero.' : 'Playing now. If you hear nothing, check the sound output of this computer and that the tab is not muted.'; }, 300); }), status, this.item('Back', back));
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
        button.classList.remove('waiting'); button.replaceChildren(keycap(action));
      };
    };
    for (const a of ACTIONS) {
      const button = el('button', { aria: `Change the key for: ${a.name}` }, keycap(a.id)); button.dataset.bind = a.id;
      button.addEventListener('click', () => { if (!button.classList.contains('waiting')) listen(a.id, button); });
      list.append(el('dt', { text: a.name }), el('dd', {}, button));
    }
    for (const [k, t] of [['Mouse', 'Look (click the game first, or drag)'], ['Esc', 'Pause'], ['1 to 9', 'Choose in conversations and fights, or a piece to build'], ['Click', 'Building: place or take down (or use the Interact key)'], ['Wheel', 'Building: turn the piece']]) list.append(el('dt', { text: t }), el('dd', {}, el('kbd', { text: k })));
    this.show('pause wide', el('h1', { text: 'Controls' }), status, list, this.item('Restore the original controls', () => { stop(); controls.reset(); status.textContent = 'The original controls are back.'; }), this.item('Back', () => { stop(); back(); }));
  }

  defeat(story: boolean): Promise<void> { return new Promise((r) => this.show('defeat', el('h1', { text: 'Kael falls' }), el('p', { class: 'sub', text: story ? 'The swords will not let him stay down.' : `The dead of ${this.game.chapter === 2 ? 'this mountain' : 'Harrowmere'} do not rest here. Neither will he.` }), this.item(story ? 'Stand up and try again' : 'Stand up', () => { this.close(); r(); }))); }
  /** Shown where the unfinished chapter stops. */
  partEnd(): Promise<void> {
    const d = this.game.state.data, here = d.decisions.filter((x) => ['kerrow_book', 'wick', 'towers', 'pell_page', 'ansel_letter', 'roll'].includes(x.id));
    const hidden = MOUNTAIN_FINDS.filter((f) => d.flags[f]).length;
    return new Promise((r) => this.show('ending', el('h1', { text: 'To be continued' }), el('p', { class: 'sub', text: `Chapter Two: ${MOUNTAIN_TITLE}. This part ends at the calling of the roll. What lies beneath Cairnhold comes next.` }), el('ul', { class: 'deeds' }, ...here.map((x) => el('li', { text: x.text }))),
      el('p', { class: 'sub', text: `Level ${d.stats.level}. ${Math.max(1, Math.round(d.playSeconds / 60))} minutes. ${hidden} of ${MOUNTAIN_FINDS.length} pieces of hidden gear found.` }), this.item('Keep exploring', () => { this.close(); r(); })));
  }
  /** The end of Chapter One, which leads straight on. Returns what the player chose to do. */
  ending(): Promise<Onward> {
    const d = this.game.state.data;
    return this.onward([el('h1', { text: 'End of Chapter One' }), el('p', { class: 'sub', text: 'What Harrowmere will remember' }), el('ul', { class: 'deeds' }, ...d.decisions.map((x) => el('li', { text: x.text }))),
      el('p', { class: 'sub', text: `Level ${d.stats.level}. ${Math.max(1, Math.round(d.playSeconds / 60))} minutes. ${d.discovered.length} places discovered. ${SECRETS.filter((id) => d.flags[`used_${id}`]).length} of ${SECRETS.length} secrets found.` })]);
  }
  /** Asked again on the north road, for players who stayed to explore. */
  setOut(): Promise<Onward> { return this.onward([el('h1', { text: 'The road north' }), el('p', { class: 'sub', text: `Chapter Two: ${MOUNTAIN_TITLE}. Kael keeps his level, his gold and everything he carries. You can come back to Harrowmere from the main menu.` })]); }
  private onward(top: HTMLElement[]): Promise<Onward> {
    const begun = this.game.saves.load(2);
    return new Promise((r) => { const pick = (text: string, choice: Onward) => this.item(text, () => { this.close(); r(choice); });
      this.show('ending', ...top, ...(begun ? [pick('Return to the mountain where you left it', 'return')] : []), pick(begun ? 'Begin Chapter Two again with this Kael' : 'Follow the lights into Chapter Two', 'begin'), pick('Keep exploring Harrowmere', 'stay')); });
  }
}
