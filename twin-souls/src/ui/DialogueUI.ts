/** The conversation box, and the parchment used for documents. */
import type { Choice, Node as TalkNode } from '../data/dialogue';
import { el } from './dom';

export class DialogueUI {
  private readonly root = el('div', { class: 'dialogue' });
  private readonly paper = el('div', { class: 'paper-wrap' });
  private options: (() => void)[] = [];
  /** False while the game is paused. */
  listening: () => boolean = () => true;
  constructor(layer: HTMLElement) {
    layer.append(this.root, this.paper);
    window.addEventListener('keydown', (e) => {
      if (!this.options.length || e.repeat || !this.listening()) return;
      const n = Number(e.key);
      if (n >= 1 && n <= this.options.length) this.options[n - 1]();
      else if (this.options.length === 1 && ['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); this.options[0](); }
    });
  }
  get open(): boolean { return this.options.length > 0; }

  /** Shows one line. Resolves with the chosen answer, or null for "continue". */
  show(node: TalkNode, choices: Choice[]): Promise<Choice | null> {
    return new Promise((resolve) => {
      const pick = (c: Choice | null) => () => { this.options = []; resolve(c); };
      const voice = { Solara: 'solara', Umbra: 'umbra', 'The Guardian': 'guardian', Inscription: 'guardian' }[node.who ?? ''] ?? (node.who ? '' : 'narration');
      this.root.className = `dialogue on ${voice}`;
      const buttons = choices.length ? choices.map((c, i) => el('button', { onclick: pick(c) }, el('kbd', { text: String(i + 1) }), el('span', { text: c.text }), ...(c.tag ? [el('em', { text: c.tag })] : []))) : [el('button', { class: 'next', onclick: pick(null) }, el('kbd', { text: 'E' }), el('span', { text: 'Continue' }))];
      this.root.replaceChildren(el('div', { class: 'box' }, ...(node.who ? [el('h2', { text: node.who })] : []), el('p', { text: node.text }), el('div', { class: 'choices' }, ...buttons)));
      // A short pause stops the key that opened the conversation from also answering it.
      const list = choices.length ? choices.map(pick) : [pick(null)]; setTimeout(() => { if (this.root.classList.contains('on')) this.options = list; }, 120);
    });
  }
  hide(): void { this.options = []; this.root.className = 'dialogue'; this.root.replaceChildren(); this.paper.classList.remove('on'); }

  read(title: string, body: string): Promise<void> {
    return new Promise((resolve) => {
      const done = () => { this.options = []; this.paper.classList.remove('on'); resolve(); };
      this.paper.replaceChildren(el('div', { class: 'paper' }, el('h2', { text: title }), el('p', { text: body }), el('button', { onclick: done }, el('kbd', { text: 'E' }), el('span', { text: 'Close' }))));
      this.paper.classList.add('on'); setTimeout(() => { if (this.paper.classList.contains('on')) this.options = [done]; }, 120);
    });
  }
}
