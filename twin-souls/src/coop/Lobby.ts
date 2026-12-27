/**
 * Every page that covers the game for two: joining, choosing a hero, waiting for the friend, pausing, and the end of the
 * night. It is written for two people who want to start without anybody's help, so each page says what to do next.
 */
import type { Difficulty } from '../data/balance';
import { DIFFICULTY } from '../data/balance';
import type { Game } from '../game/Game';
import { el } from '../ui/dom';
import { PauseMenu } from '../ui/PauseMenu';
import type { CoopGame } from './CoopGame';
import { CLOAKS } from './Look';
import { PORT } from './Messages';
import { HEROES, type Side } from './rules/Heroes';
import { WAVES } from './rules/Night';
import type { Rec } from './rules/Record';

/** What the main menu asked for, as the part of the address after #. */
type Wish = 'host' | 'join' | 'continue' | 'new' | '';
const describe = (r: Rec): string => (r.phase === 'dawn' ? 'The Beacon Night is finished' : r.phase === 'prepare' || r.phase === 'fight' ? `Saved before wave ${r.wave + 1} of ${WAVES}` : r.phase === 'open' ? 'Saved with the stones solved' : r.gathered.length || r.decided.timber ? 'Saved on the first evening' : 'A new campaign');
const fresh = (r: Rec): boolean => describe(r) === 'A new campaign';

export class Lobby {
  private readonly root = el('div', { class: 'menu' });
  private readonly pages: PauseMenu;
  private shown = '';
  private wish = location.hash.slice(1) as Wish;
  /** The settings or the controls are open on top of this. */
  private aside = false;
  /** The page at the end of the night has been put away. */
  private closed = -1;
  constructor(private readonly g: CoopGame, layer: HTMLElement) { layer.append(this.root); this.pages = new PauseMenu(g as unknown as Game, layer); }
  get open(): boolean { return this.root.classList.contains('on') || this.aside; }

  private item(text: string, act: () => void, about?: string): HTMLButtonElement { const b = el('button', { text, onclick: () => { this.g.audio.start(); this.g.audio.play('click'); act(); } }); if (about) b.append(el('small', { text: about })); return b; }
  private page(key: string, kind: string, ...parts: (HTMLElement | null)[]): void {
    this.g.input.unlock(); // Or there would be no pointer to click with.
    if (key === this.shown) return; const same = this.shown.split('|')[0] === key.split('|')[0]; this.shown = key; const top = this.root.firstElementChild?.scrollTop ?? 0;
    this.root.className = `menu on coop ${kind}`; const box = el('div', { class: 'menu-box' }, ...parts.filter((p) => p !== null)); this.root.replaceChildren(box); if (same) box.scrollTop = top; else box.querySelector<HTMLElement>('button.first')?.focus({ preventScroll: true });
  }
  private put(): void { this.root.className = 'menu'; this.root.replaceChildren(); this.shown = ''; }
  private words(text: string, kind = 'sub'): HTMLElement { return el('p', { class: kind, text }); }
  private open2(which: 'settings' | 'controls'): HTMLButtonElement { return this.item(which === 'settings' ? 'Settings' : 'Controls', () => { this.aside = true; this.root.classList.remove('on'); this.pages[which](() => { this.aside = false; this.pages.close(); this.shown = ''; this.show(); }); }); }
  private leave(text = 'Back to the main menu'): HTMLButtonElement { return this.item(text, () => { location.href = 'index.html'; }); }

  /** Shows whatever fits the moment. Called whenever anything has changed. */
  show(): void {
    if (this.aside) return; const { g } = this, { line } = g, inside = g.inside;
    switch (line.status) {
      case 'none': return this.lonely();
      case 'joining': return this.page('joining', 'pause', el('h1', { text: 'The Broken Oath' }), this.words('Looking for the game...'));
      case 'lost': return this.page('lost', 'pause', el('h1', { text: 'Connection lost' }), this.words('Your place and everything you have done are kept. The game goes on by itself as soon as the connection is back.'), this.words('If this lasts, look at the host Mac. Its Terminal window has to stay open, and both Macs must be on the same home network.'), this.leave());
      case 'full': return this.page('full', 'pause', el('h1', { text: 'Two are playing already' }), this.words('This campaign is for two, and both places are taken. This page joins by itself if one becomes free.'), this.leave());
      case 'elsewhere': return this.page('elsewhere', 'pause', el('h1', { text: 'Opened in another tab' }), this.words('This hero is being played in another tab or window. You can close this one.'), this.item('Play here instead', () => line.join()));
    }
    if (!line.rec || !line.welcome) return; if (!inside) return this.wish === 'join' && line.welcome.host ? this.joinFrom() : this.setup();
    const { mine, friend } = line, name = g.names[g.slot ? 0 : 1];
    if (!friend.here) return this.page('away', 'pause', el('h1', { text: `Waiting for ${name}` }), this.words('The other player is not connected. Their place is kept, and the game goes on by itself when they are back.'), ...this.addresses(), this.open2('settings'), this.leave('Leave the game'));
    if (!friend.ready) return this.page('choosing', 'pause', el('h1', { text: 'Nearly there' }), this.words('The other player has joined and is still choosing.'), this.leave('Leave the game'));
    if (mine.paused) return this.page(`paused|${g.rec.phase}`, 'pause', el('h1', { text: 'Paused' }), this.words(`The game stands still for ${name} too. Everything is saved.`), this.first('Resume', () => g.pause(false)), g.rec.phase === 'dawn' ? this.item('How the night ended', () => { this.closed = -1; g.pause(false); }) : null, this.open2('settings'), this.open2('controls'), this.leave('Leave the game'));
    if (friend.paused) return this.page('friend-paused', 'pause', el('h1', { text: `${name} has paused the game` }), this.words('It goes on as soon as they come back.'), this.open2('settings'));
    if (g.ended && this.closed !== g.rec.seed) return this.dawn(); this.put();
  }
  private first(text: string, act: () => void, about?: string): HTMLButtonElement { const b = this.item(text, act, about); b.classList.add('first'); return b; }

  private addresses(): HTMLElement[] {
    const w = this.g.line.welcome; if (!w?.host) return []; const [first, ...rest] = w.addresses; if (!first) return [this.words('This Mac is not on a network. Turn on Wi-Fi, or connect the cable.', 'warn')];
    return [this.words('On the other Mac, open Chrome and type this address:'), el('p', { class: 'coop-address', text: first.replace('http://', '') }), ...(rest.length ? [this.words(`If that does not work, try ${rest.map((r) => r.replace('http://', '')).join(' or ')}`, 'sub about')] : []), this.words('Then choose Join game. If either Mac asks whether to allow connections on the local network, choose Allow.', 'sub about')];
  }
  /** The other Mac's address, typed in by hand. */
  private address(): HTMLElement[] {
    const box = el('input'); box.type = 'text'; box.placeholder = `192.168.1.20:${PORT}`; box.setAttribute('aria-label', 'Address of the host Mac'); box.spellcheck = false;
    const go = () => { const host = box.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''); if (/^[a-z0-9.-]+(:\d+)?$/i.test(host)) location.href = `http://${host.includes(':') ? host : `${host}:${PORT}`}/coop.html#join`; else box.focus(); };
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); return [this.words('Type the address that the host Mac shows:'), box, this.item('Join', go)];
  }
  private lonely(): void {
    this.page('none', 'pause', el('h1', { text: 'Playing together' }), this.words('One Mac hosts the game, and the other joins it.'), el('h2', { text: 'On the host Mac' }), this.words('Start the game from Terminal with npm start, and leave that window open. Then open the address that it shows, and choose Host game.'), el('h2', { text: 'On the other Mac' }), ...this.address(), this.leave());
  }
  private joinFrom(): void {
    this.page('join', 'pause', el('h1', { text: 'Join game' }), this.words('This is the host Mac, so it has no need to join. The other player joins from the other Mac.'), ...this.addresses(), this.first('Host the game here', () => { this.wish = 'host'; this.show(); }), el('h2', { text: 'To join a game on another Mac instead' }), ...this.address(), this.leave());
  }
  /** Before the game: who plays whom. */
  private setup(): void {
    const { g } = this, { line, rec, slot } = g, { host } = line.welcome!, other = slot ? 0 : 1, friend = line.seats[other], me = rec.sides[slot], locked = friend.ready;
    if (this.wish === 'new' && host && !fresh(rec)) return this.page('new', 'pause', el('h1', { text: 'Start a new campaign?' }), this.words(`${describe(rec)}. The old campaign is kept in the save folder under its date, but the game will go on with the new one. Nothing in the one-player game is changed.`), this.first('Keep the campaign', () => { this.wish = 'continue'; this.show(); }), this.item('Start a new campaign', () => { this.wish = 'host'; line.say({ t: 'create' }); }));
    const colour = el('select'); CLOAKS[me].forEach((c, i) => { const o = el('option', { text: c.name }); o.value = String(i); o.selected = rec.cloaks[me] === i; colour.append(o); }); colour.addEventListener('change', () => g.ask({ t: 'me', difficulty: rec.difficulty[slot], cloak: Number(colour.value) }));
    const level = el('select'); for (const id of Object.keys(DIFFICULTY) as Difficulty[]) { const o = el('option', { text: DIFFICULTY[id].name }); o.value = id; o.selected = rec.difficulty[slot] === id; level.append(o); } level.addEventListener('change', () => { g.settings.difficulty = level.value as Difficulty; g.applySettings(); });
    const card = (s: Side) => { const b = this.item(HEROES[s].full, () => line.say({ t: 'side', side: s }), `${HEROES[s].about} ${HEROES[s].does}.`); b.classList.toggle('sel', s === me); b.dataset.side = s; b.disabled = locked && s !== me; b.append(el('small', { class: 'who', text: s === me ? 'You' : friend.here ? 'The other player' : 'Free' })); return b; };
    this.page(`setup|${JSON.stringify([rec.sides, rec.cloaks, rec.difficulty, line.seats, describe(rec), host])}`, 'cards', el('h1', { text: 'The Broken Oath' }), this.words(`Chapter One: The Beacon Night. ${describe(rec)}.`),
      ...(friend.here ? [this.words(friend.ready ? 'The other player is ready and waiting for you.' : 'The other player has joined.', 'sub coop-here')] : host ? this.addresses() : [this.words('You have joined. The player on the host Mac is not here yet.')]),
      el('h2', { text: 'Choose your hero' }), el('div', { class: 'cards' }, card('flame'), card('shade')), locked ? null : this.words('If you choose the hero that the other player has, the two of you exchange.', 'sub about'),
      el('label', {}, el('span', { text: 'Colour of your cloak' }), colour), el('label', {}, el('span', { text: 'Difficulty, for you alone' }), level),
      this.first(fresh(rec) ? 'Begin' : 'Continue shared campaign', () => g.enter()), host && !fresh(rec) ? this.item('Create new cooperative campaign', () => { this.wish = 'new'; this.show(); }) : null, el('div', { class: 'row' }, this.open2('settings'), this.open2('controls'), this.leave()));
  }
  /** The end of the prototype. */
  private dawn(): void {
    const { g } = this, { rec } = g, [a, b] = g.names;
    const told = [rec.decided.timber === 'cover' ? 'Merrin lied for Rook, and Rook has not forgotten it.' : 'Merrin told Hollin the truth, and Rook knows where they stand.', rec.decided.wounded === 'stay' ? 'The wounded stayed, and minded the fire until morning.' : 'The wounded went down the road, and the first riders came early.', rec.falls ? `The dead reached the fire ${rec.falls === 1 ? 'once' : `${rec.falls} times`}, and you lit it again.` : 'The fire never went out.'];
    this.page(`dawn|${rec.hands?.who}`, 'story', el('h1', { text: 'Dawn' }), this.words('The garrison comes up the road with the sun behind it. Beacon Hill has held.'), el('ul', { class: 'deeds' }, ...told.map((text) => el('li', { text }))), this.words(`${a} and ${b} have three more chapters to come. What you decided tonight is kept for them.`),
      this.item(rec.hands?.what === 'again' ? rec.hands.who === g.slot ? 'Waiting for the other player...' : 'Yes, play it again' : 'Play the night again', () => g.ask({ t: 'together', what: 'again' }), 'Both of you have to choose this.'), this.first('Stay on the hill', () => { this.closed = rec.seed; this.show(); g.input.lock(); }), this.leave());
  }
}
