/**
 * Every page that covers the ten chapters for two: joining, who plays whom, where to begin, waiting, and pausing. It is
 * written for two people who want to start without anybody's help, so each page says what to do next.
 */
import { DIFFICULTY, type Difficulty } from '../../data/balance';
import { ALL_CHAPTERS, CHAPTERS } from '../../data/chapters';
import type { Chapter } from '../../game/GameState';
import { el } from '../../ui/dom';
import { PauseMenu } from '../../ui/PauseMenu';
import { PORT } from '../Messages';
import { friendName, NAMES, wire } from './link';
import type { Plan } from './Messages';
import type { TwinGame } from './TwinGame';

const HEROES = [
  ['The knight, and Solara, the sword of light. He heals you both, shields you both, and burns the dead.', 'You carry the story: people speak to him.'],
  ['The sister of Solara, who can take a shape of her own while Kael carries her sword. She dashes, and strikes hard out of the shadow.', 'She goes where he cannot.'],
];
const word = (c: Chapter) => `Chapter ${CHAPTERS[c].word}: ${CHAPTERS[c].title}`;

export class TwinLobby {
  private readonly root = el('div', { class: 'menu' });
  private readonly pages: PauseMenu;
  private shown = '';
  /** The settings or the controls are open on top of this. */
  private aside = false;
  private view: 'main' | 'chapters' | 'restart' = 'main';
  private wanted: Plan = { kind: 'new' };
  constructor(private readonly g: TwinGame, layer: HTMLElement) {
    layer.append(this.root); this.pages = new PauseMenu(g, layer);
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat && !this.aside && wire.mine.paused) wire.say({ t: 'pause', on: false }); });
  }
  get open(): boolean { return this.root.classList.contains('on') || this.aside; }

  private item(text: string, act: () => void, about?: string): HTMLButtonElement { const b = el('button', { text, onclick: () => { this.g.audio.start(); this.g.audio.play('click'); act(); } }); if (about) b.append(el('small', { text: about })); return b; }
  private first(text: string, act: () => void, about?: string): HTMLButtonElement { const b = this.item(text, act, about); b.classList.add('first'); return b; }
  private words(text: string, kind = 'sub'): HTMLElement { return el('p', { class: kind, text }); }
  private page(key: string, kind: string, ...parts: (HTMLElement | null)[]): void {
    this.g.input.unlock(); if (key === this.shown) return; const same = this.shown.split('|')[0] === key.split('|')[0]; this.shown = key; const top = this.root.firstElementChild?.scrollTop ?? 0;
    this.root.className = `menu on coop ${kind}`; const box = el('div', { class: 'menu-box' }, ...parts.filter((p) => p !== null)); this.root.replaceChildren(box); if (same) box.scrollTop = top; else box.querySelector<HTMLElement>('button.first')?.focus({ preventScroll: true });
  }
  private put(): void { this.root.className = 'menu'; this.root.replaceChildren(); this.shown = ''; }
  private extra(which: 'settings' | 'controls'): HTMLButtonElement { return this.item(which === 'settings' ? 'Settings' : 'Controls', () => { this.aside = true; this.root.classList.remove('on'); this.pages[which](() => { this.aside = false; this.pages.close(); this.shown = ''; this.show(); }); }); }
  private leave(text = 'Back to the main menu'): HTMLButtonElement { return this.item(text, () => { this.g.save(); location.href = 'index.html'; }); }
  private see(view: TwinLobby['view']): void { this.view = view; this.show(); }

  /** Shows whatever fits the moment. Called whenever anything has changed. */
  show(): void {
    if (this.aside) return; const { room } = wire, title = el('h1', { text: 'The Twin Souls, together' });
    switch (wire.status) {
      case 'none': return this.lonely();
      case 'joining': return this.page('joining', 'pause', title, this.words('Looking for the game...'));
      case 'lost': return this.page('lost', 'pause', el('h1', { text: 'Connection lost' }), this.words('Your place is kept, and so is your story up to the last save, a few moments ago. The game goes on by itself as soon as the connection is back.'), this.words('If this lasts, look at the host Mac. Its Terminal window has to stay open, and both Macs must be on the same home network.'), this.leave());
      case 'full': return this.page('full', 'pause', el('h1', { text: 'Two are playing already' }), this.words('This story is for two, and both places are taken. This page joins by itself if one becomes free.'), this.leave());
      case 'elsewhere': return this.page('elsewhere', 'pause', el('h1', { text: 'Opened in another tab' }), this.words('This hero is being played in another tab or window. You can close this one.'), this.item('Play here instead', () => wire.join()));
    }
    if (!wire.welcome) return; const { mine, friend } = wire;
    if (!room.epoch || !mine.ready) return this.setup();
    if (!friend.here) return this.page('away', 'pause', el('h1', { text: `Waiting for ${friendName()}` }), this.words('The other player is not connected. Their place is kept, and the game goes on by itself when they are back.'), ...this.addresses(), this.extra('settings'), this.leave('Leave the game'));
    if (!friend.ready) return this.setup();
    if (mine.paused) return this.page(`paused|${JSON.stringify([mine.back, friend.back])}`, 'pause', el('h1', { text: 'Paused' }), this.words(`The game stands still for ${friendName()} too.`), friend.back && !mine.back ? this.words(`${friendName()} would like to go back to the last saved game.`, 'sub coop-here') : null,
      this.first('Resume', () => wire.say({ t: 'pause', on: false })), this.g.canJoinFriend ? this.item(`Go to ${friendName()}`, () => { this.g.goToFriend(); wire.say({ t: 'pause', on: false }); }, 'If you are lost, or stuck.') : null,
      this.g.canStartAgain ? this.item('Start this puzzle again', () => { this.g.propose('again'); wire.say({ t: 'pause', on: false }); }) : null,
      this.item('The story so far', () => { this.aside = true; this.root.classList.remove('on'); this.pages.storySoFar('Back', () => { this.aside = false; this.pages.close(); this.shown = ''; this.show(); }); }),
      this.item(mine.back ? `Waiting for ${friendName()} to agree...` : 'Go back to the last saved game', () => wire.say({ t: 'back', on: !mine.back }), 'Both of you have to choose this.'), this.extra('settings'), this.extra('controls'), this.leave('Leave the game'));
    if (friend.paused) return this.page(`friend-paused|${friend.back}`, 'pause', el('h1', { text: `${friendName()} has paused the game` }), this.words('It goes on as soon as they come back.'), friend.back ? this.words(`${friendName()} would like to go back to the last saved game.`, 'sub coop-here') : null, this.item('Open the pause page', () => wire.say({ t: 'pause', on: true })), this.extra('settings'));
    this.put();
  }

  private addresses(): HTMLElement[] {
    const w = wire.welcome; if (!w?.host) return []; const [first, ...rest] = w.addresses; if (!first) return [this.words('This Mac is not on a network. Turn on Wi-Fi, or connect the cable.', 'warn')];
    return [this.words('On the other Mac, open Chrome and type this address:'), el('p', { class: 'coop-address', text: first.replace('http://', '') }), ...(rest.length ? [this.words(`If that does not work, try ${rest.map((r) => r.replace('http://', '')).join(' or ')}`, 'sub about')] : []), this.words('Then choose Join game, under Two players. If either Mac asks whether to allow connections on the local network, choose Allow.', 'sub about')];
  }
  private lonely(): void {
    const box = el('input'); box.type = 'text'; box.placeholder = `192.168.1.20:${PORT}`; box.setAttribute('aria-label', 'Address of the host Mac'); box.spellcheck = false;
    const go = () => { const host = box.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''); if (/^[a-z0-9.-]+(:\d+)?$/i.test(host)) location.href = `http://${host.includes(':') ? host : `${host}:${PORT}`}/twins.html`; else box.focus(); };
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    this.page('none', 'pause', el('h1', { text: 'Playing together' }), this.words('One Mac hosts the game, and the other joins it.'), el('h2', { text: 'On the host Mac' }), this.words('Start the game from Terminal with npm start, and leave that window open. Then open the address that it shows, and choose Host game.'), el('h2', { text: 'On the other Mac' }), this.words('Type the address that the host Mac shows:'), box, this.item('Join', go), this.leave());
  }

  /** Before the game: who plays whom, and where to begin. */
  private setup(): void {
    const { room } = wire, { mine, friend } = wire, me = wire.slot, host = wire.welcome!.host, saved = room.kept.find((k) => k.chapter === room.current), choose = (plan: Plan) => { wire.say({ t: 'plan', plan }); this.see('main'); };
    const replaces = (c: Chapter) => room.kept.some((k) => k.chapter === c), begin = (plan: Plan, c: Chapter) => { if (replaces(c)) { this.wanted = plan; this.see('restart'); } else choose(plan); };
    if (this.view === 'restart') { const c = this.wanted.kind === 'chapter' ? this.wanted.chapter : 1; return this.page('restart', 'pause', el('h1', { text: `Begin ${word(c)} again?` }), this.words('Your shared saved game of this chapter will be replaced. Your other chapters stay as they are, and so do the saved games of the one-player story.'), this.first('Keep it', () => this.see('main')), this.item('Begin again', () => choose(this.wanted))); }
    if (this.view === 'chapters') return this.page(`chapters|${JSON.stringify(room.kept)}`, 'pause cards', el('h1', { text: 'Chapters' }), this.words('A later chapter begins with the heroes who finished the one before, or with heroes who are ready for it.'),
      el('div', { class: 'cards' }, ...ALL_CHAPTERS.map((c) => { const k = room.kept.find((x) => x.chapter === c); return this.item(word(c), () => begin(c === 1 ? { kind: 'new' } : { kind: 'chapter', chapter: c }, c), k ? `Played to level ${k.level}, ${k.minutes} minutes` : 'Begin here'); })), this.first('Back', () => this.see('main')));
    const { plan } = room, where = plan.kind === 'continue' && saved ? `Go on with ${word(saved.chapter)}. Level ${saved.level}, ${saved.minutes} minutes played.` : plan.kind === 'chapter' ? `Begin ${word(plan.chapter)}.` : `Begin ${word(1)}.`;
    const card = (w: 0 | 1) => { const b = this.item(NAMES[w], () => { if (w !== me) wire.say({ t: 'swap' }); }, HEROES[w][0]); b.dataset.hero = NAMES[w]; b.classList.toggle('sel', w === me); b.append(el('small', { class: 'who', text: w === me ? 'You' : friend.here ? 'The other player' : 'Free' })); return b; };
    const level = el('select'); for (const id of Object.keys(DIFFICULTY) as Difficulty[]) { const o = el('option', { text: DIFFICULTY[id].name }); o.value = id; o.selected = room.difficulty === id; level.append(o); } level.addEventListener('change', () => wire.say({ t: 'difficulty', difficulty: level.value as Difficulty }));
    this.page(`setup|${JSON.stringify([room.seats, plan, room.kept, room.difficulty, me, host])}`, 'cards', el('h1', { text: 'The Twin Souls, together' }), this.words('The whole story, from the first chapter to the last, for two.'),
      ...(friend.here ? [this.words(friend.ready ? 'The other player is ready and waiting for you.' : 'The other player has joined.', 'sub coop-here')] : host ? this.addresses() : [this.words('You have joined. The player on the host Mac is not here yet.')]),
      el('h2', { text: 'Choose your hero' }), el('div', { class: 'cards' }, card(0), card(1)), this.words('If you choose the hero that the other player has, the two of you exchange.', 'sub about'),
      el('h2', { text: 'Where to begin' }), this.words(where), el('div', { class: 'row' }, ...(saved && plan.kind !== 'continue' ? [this.item('Go on where we left off', () => choose({ kind: 'continue' }))] : []), ...(plan.kind !== 'new' ? [this.item('Begin a new story', () => begin({ kind: 'new' }, 1))] : []), this.item('Choose a chapter', () => this.see('chapters'))),
      el('label', {}, el('span', { text: 'Difficulty, for both of you' }), level),
      mine.ready ? this.item('Waiting for the other player... (press to change something)', () => wire.say({ t: 'ready', on: false })) : this.first(plan.kind === 'continue' ? 'Continue' : 'Begin', () => { this.g.audio.start(); wire.say({ t: 'ready', on: true }); }),
      el('div', { class: 'row' }, this.extra('settings'), this.extra('controls'), this.leave()));
  }
}
