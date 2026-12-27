/** The conversation box, and the parchment used for documents. */
import type { Choice, Node as TalkNode } from '../data/dialogue';
import { controls } from '../game/Controls';
import { el, fixedKey, keycap } from './dom';

interface Line { who?: string; text: string }

export class DialogueUI {
  protected readonly root = el('div', { class: 'dialogue' });
  private readonly paper = el('div', { class: 'paper-wrap' });
  protected options: (() => void)[] = [];
  /** Lines already seen in this conversation, oldest first. */
  private history: Line[] = [];
  private goBack: (() => void) | null = null;
  private skip: (() => void) | null = null;
  /** False while the game is paused. */
  listening: () => boolean = () => true;
  /** Called with each new line as it appears, and with an empty text when the conversation ends. */
  heard: (who: string | undefined, text: string) => void = () => {};
  constructor(layer: HTMLElement) {
    layer.append(this.root, this.paper);
    window.addEventListener('keydown', (e) => {
      if (!this.options.length || e.repeat || !this.listening()) return;
      const n = Number(e.key);
      if (controls.matches('talkBack', e.code)) this.goBack?.();
      else if (controls.matches('talkSkip', e.code)) this.skip?.();
      else if (n >= 1 && n <= this.options.length) this.options[n - 1]();
      else if (this.options.length === 1 && (['Space', 'Enter'].includes(e.code) || controls.matches('interact', e.code))) { e.preventDefault(); this.options[0](); }
    });
  }
  get open(): boolean { return this.options.length > 0; }
  /** Is there anything on the screen to read or to answer, even if it cannot be answered yet? */
  get busy(): boolean { return this.root.classList.contains('on') || this.paper.classList.contains('on'); }

  /** The line on the screen, or an empty text outside conversations. */
  get saying(): string { return this.root.classList.contains('on') ? this.history.at(-1)?.text ?? '' : ''; }
  /** Records a line that was skipped, so that Back can still show it. */
  remember(line: Line): void { this.history.push(line); }

  /**
   * What happens to an answer, given as its place in the list, 'next' or 'skip'. One player's answer counts at once. With two
   * players it is only a vote, and `done` is called when they agree.
   */
  protected decide(_node: TalkNode, _choices: Choice[], done: (answer: number | 'next' | 'skip') => void): (answer: number | 'next' | 'skip') => void { return done; }

  /** Shows one line. Resolves with the chosen answer, null for "continue", or 'skip'. */
  show(node: TalkNode, choices: Choice[]): Promise<Choice | null | 'skip'> {
    return new Promise((resolve) => {
      const here = this.history.length;
      this.remember({ who: node.who, text: node.text }); this.heard(node.who, controls.fill(node.text));
      const finish = (answer: Choice | null | 'skip') => { this.options = []; this.goBack = this.skip = null; if (answer && answer !== 'skip') this.remember({ who: 'Your answer', text: answer.text }); resolve(answer); };
      const pick = this.decide(node, choices, (a) => finish(typeof a === 'number' ? choices[a] : a === 'skip' ? 'skip' : null));
      const current = () => this.draw(node, choices.length ? choices.map((c, i) => ({ key: fixedKey(String(i + 1)), text: c.text, tag: c.tag, act: () => pick(i) })) : [{ key: keycap('interact'), text: 'Continue', act: () => pick('next') }],
        here > 0 ? () => review(here - 1) : null, choices.length ? null : () => pick('skip'));
      // Looking back only shows old lines again. It never changes what was said or chosen.
      const review = (i: number): void => this.draw(this.history[i], [{ key: keycap('interact'), text: i + 1 < here ? 'Next line' : 'Return to the conversation', act: () => (i + 1 < here ? review(i + 1) : current()) }], i > 0 ? () => review(i - 1) : null, i + 1 < here ? current : null, true);
      current();
    });
  }

  private draw(line: Line, answers: { key: HTMLElement; text: string; tag?: string; act: () => void }[], back: (() => void) | null, skip: (() => void) | null, old = false): void {
    const voice = { Solara: 'solara', Umbra: 'umbra', 'The Guardian': 'guardian', Inscription: 'guardian' }[line.who ?? ''] ?? (line.who ? '' : 'narration');
    this.root.className = `dialogue on ${voice}${old ? ' old' : ''}`;
    const small = (action: 'talkBack' | 'talkSkip', text: string, act: () => void) => el('button', { onclick: act }, keycap(action), text);
    this.root.replaceChildren(el('div', { class: 'box' }, ...(line.who ? [el('h2', { text: controls.fill(line.who) })] : []), el('p', { text: controls.fill(line.text) }),
      el('div', { class: 'choices' }, ...answers.map((a) => el('button', { class: answers.length === 1 ? 'next' : '', onclick: a.act }, a.key, el('span', { text: a.text }), ...(a.tag ? [el('em', { text: a.tag })] : [])))),
      el('div', { class: 'talk-nav' }, ...(back ? [small('talkBack', 'Back', back)] : []), ...(skip ? [small('talkSkip', 'Skip', skip)] : []))));
    // A short pause stops the key that opened this line from also answering it.
    this.options = []; this.goBack = this.skip = null;
    const shown = this.root.firstChild;
    setTimeout(() => { if (this.root.firstChild === shown) { this.options = answers.map((a) => a.act); this.goBack = back; this.skip = skip; } }, 120);
  }

  /**
   * Asks the player to type a short answer, such as a name. `suggestions` are for anyone who would sooner not type, or who
   * is playing with a controller. While the box is in use, no key reaches the game except Escape.
   */
  ask(question: string, already: string, suggestions: string[], tidy: (typed: string) => string, longest: number): Promise<string> {
    return new Promise((resolve) => {
      const box = el('input', { class: 'name-box' }), send = el('button', { class: 'next' }, el('span', { text: 'That is the name' }));
      box.type = 'text'; box.maxLength = longest; box.value = already; box.autocomplete = 'off'; box.spellcheck = false; box.setAttribute('aria-label', question);
      const finish = (typed: string) => { const name = tidy(typed); if (!name) { box.focus(); return; } this.options = []; this.root.className = 'dialogue'; this.root.replaceChildren(); resolve(name); };
      const check = () => { send.disabled = !tidy(box.value); };
      for (const type of ['keydown', 'keyup'] as const) box.addEventListener(type, (e) => { if (e.code === 'Escape') return; e.stopPropagation(); if (type === 'keydown' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(box.value); } });
      box.addEventListener('input', check); send.onclick = () => finish(box.value); check();
      this.root.className = 'dialogue on narration';
      this.root.replaceChildren(el('div', { class: 'box' }, el('p', { text: question }), el('div', { class: 'name-row' }, box, send),
        el('div', { class: 'choices' }, ...suggestions.map((s, i) => el('button', { onclick: () => finish(s) }, fixedKey(String(i + 1)), el('span', { text: s }))))));
      this.options = []; this.goBack = this.skip = null; const shown = this.root.firstChild;
      setTimeout(() => { if (this.root.firstChild !== shown) return; this.options = suggestions.map((s) => () => finish(s)); box.focus(); }, 120);
    });
  }

  hide(): void { this.heard(undefined, ''); this.options = []; this.goBack = this.skip = null; this.history = []; this.root.className = 'dialogue'; this.root.replaceChildren(); this.paper.classList.remove('on'); }

  read(title: string, body: string): Promise<void> {
    return new Promise((resolve) => {
      const done = () => { this.options = []; this.paper.classList.remove('on'); resolve(); };
      this.paper.replaceChildren(el('div', { class: 'paper' }, el('h2', { text: title }), el('p', { text: controls.fill(body) }), el('button', { onclick: done }, keycap('interact'), el('span', { text: 'Close' }))));
      this.paper.classList.add('on'); setTimeout(() => { if (this.paper.classList.contains('on')) this.options = [done]; }, 120);
    });
  }
}
