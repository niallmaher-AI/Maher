/** A conversation on both screens. Each player sees what the other has answered, so that a disagreement is never a surprise. */
import { controls } from '../game/Controls';
import { el, fixedKey, keycap } from '../ui/dom';
import type { Who } from './rules/DuoFight';
import { PATIENCE, TALK, type TalkState } from './rules/Talk';

export class TalkUI {
  pick: (pick: number) => void = () => {};
  listening: () => boolean = () => true;
  private readonly root = el('div', { class: 'dialogue coop-talk' });
  private acts: (() => void)[] = [];
  private shown = '';
  private single = false;
  constructor(layer: HTMLElement) {
    layer.append(this.root);
    window.addEventListener('keydown', (e) => {
      if (e.repeat || !this.acts.length || !this.listening()) return; const n = Number(e.key);
      if (!this.single && n >= 1 && n <= this.acts.length) this.acts[n - 1](); else if (this.single && (['Space', 'Enter'].includes(e.code) || controls.matches('interact', e.code))) { e.preventDefault(); this.acts[0](); }
    });
  }
  hide(): void { this.root.classList.remove('on'); this.acts = []; this.shown = ''; }
  show(s: TalkState, me: Who, names: [string, string], word: Who | null): void {
    const now = JSON.stringify([s, word]); if (now === this.shown) return; this.shown = now;
    const node = TALK[s.at], other = me ? 0 : 1, friend = names[other], mine = s.votes[me], theirs = s.votes[other], choices = node.choices; this.single = !choices;
    const press = (i: number) => () => { this.acts = []; this.pick(i); };
    const buttons = (choices ?? [{ text: mine === null ? 'Continue' : `Waiting for ${friend}` }]).map((c, i) => {
      const b = el('button', { class: `${choices ? '' : 'next'}${mine === i ? ' mine' : ''}`, onclick: () => { if (this.listening() && mine !== i) press(i)(); } }, choices ? fixedKey(String(i + 1)) : keycap('interact'), el('span', { text: c.text }));
      if (choices && mine === i) b.append(el('em', { text: 'Your answer' })); if (choices && theirs === i) b.append(el('em', { class: 'theirs', text: friend })); return b;
    });
    const last = s.differed === PATIENCE - 1, note = !choices ? theirs !== null && mine === null ? `${friend} is ready.` : ''
      : mine !== null ? `Waiting for ${friend}. You can still change your answer.` : s.differed === 0 ? 'You both have to agree. Talk about it.'
        : `You chose differently. Talk it over, and choose again.${last ? ` If you still differ, ${word === null ? 'a coin decides, and whoever loses it has the last word next time' : word === me ? 'your answer counts this time' : `${friend}'s answer counts this time`}.` : ''}`;
    this.root.className = 'dialogue on coop-talk'; this.root.replaceChildren(el('div', { class: 'box' }, el('h2', { text: node.who }), el('p', { text: last && node.argue ? node.argue : node.text }), el('div', { class: 'choices' }, ...buttons), el('p', { class: 'coop-note', text: note })));
    // A short pause stops the key that answered the last line from also answering this one.
    this.acts = []; const kept = this.shown; setTimeout(() => { if (this.shown === kept) this.acts = choices ? choices.map((_, i) => press(i)) : mine === null ? [press(0)] : []; }, 180);
  }
}
