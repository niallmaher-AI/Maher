/**
 * Conversations for two. A line waits until both have read it. An answer that changes the story needs both, and each can see
 * what the other would say and change their own mind. After the third disagreement a coin decides, so nobody can be stuck.
 */
import { DIALOGUE, type Choice, type Node as TalkNode } from '../../data/dialogue';
import { DialogueUI } from '../../ui/DialogueUI';
import { el } from '../../ui/dom';
import type { Ballot } from './Agreement';
import { friendName, pact } from './link';
import type { TwinGame } from './TwinGame';

type Answer = number | 'next' | 'skip';
const home = new Map<TalkNode, Record<string, TalkNode>>();
/** Does this answer do anything, now or on the next line? Questions that only ask for more are free. */
function matters(node: TalkNode, c: Choice): boolean {
  if (!home.size) for (const t of Object.values(DIALOGUE)) for (const n of Object.values(t.nodes)) home.set(n, t.nodes);
  return !!c.do?.length || !!(c.to && home.get(node)?.[c.to]?.do?.length);
}

export class TwinDialogueUI extends DialogueUI {
  /** Set by TwinGame, once it exists. */
  twin: TwinGame | null = null;
  /** This player wants to run ahead to the next choice. The other has to want it too. */
  private hurrying = false;
  private readonly note = el('p', { class: 'coop-note' });

  protected override decide(node: TalkNode, choices: Choice[], done: (answer: Answer) => void): (answer: Answer) => void {
    if (!this.twin?.shared) return done;
    const plain = !choices.length, grave = choices.some((c) => matters(node, c)), ballot = pact.ask(plain ? 'next' : grave ? 'same' : 'any', `say ${node.text}`); if (!plain) this.hurrying = false; let quarrels = 0;
    const said = (v: unknown) => (typeof v === 'number' ? choices[v]?.text : undefined);
    ballot.onVote = () => {
      const [mine, theirs] = this.sides(ballot); this.tell(plain ? (mine !== undefined ? `Waiting for ${friendName()}...` : `${friendName()} is ready to go on.`) : theirs === undefined ? (mine !== undefined ? `Waiting for ${friendName()}. You can still change your answer.` : '')
        : mine === undefined ? `${friendName()} would say: "${said(theirs)}"` : mine === theirs ? '' : `${friendName()} would say: "${said(theirs)}" You have to agree. After three tries, a coin decides${++quarrels > 1 ? '. This is the last one' : ''}.`);
      [...this.root.querySelectorAll('.choices button')].forEach((b, i) => { b.classList.toggle('mine', !plain && mine === i); b.classList.toggle('theirs', !plain && theirs === i); });
    };
    void ballot.done.then((r) => { if (r.coin) this.twin!.hud.notice(`You could not agree, and the coin says: "${said(r.values[0])}"`, 'story'); done(r.values[0] as Answer); });
    setTimeout(() => { if (grave && !this.note.isConnected) this.tell('Both of you have to choose the same answer.'); if (ballot.votes.some((v) => v !== undefined)) ballot.onVote(); if (plain && this.hurrying) ballot.vote('skip'); }, 30);
    return (a) => { if (a === 'skip') this.hurrying = true; ballot.vote(a); };
  }
  private sides(b: Ballot): [unknown, unknown] { return this.twin!.slot ? [b.votes[1], b.votes[0]] : [b.votes[0], b.votes[1]]; }
  private tell(text: string): void { const box = this.root.querySelector('.box'); if (!box) return; if (this.note.parentElement !== box) box.append(this.note); this.note.textContent = text; }

  /** One of the two types, and the first name counts. */
  override ask(...a: Parameters<DialogueUI['ask']>): Promise<string> {
    if (!this.twin?.shared) return super.ask(...a); const ballot = pact.ask('any', 'name');
    void super.ask(...a).then((name) => ballot.vote(name)); this.tell('Whoever answers first gives the name. Talk about it.');
    return ballot.done.then((r) => { this.options = []; this.root.className = 'dialogue'; this.root.replaceChildren(); return String(r.values[0]); });
  }
  /** In a scene both read the same page, and both have to close it. From the inventory everybody reads alone. */
  override async read(title: string, body: string): Promise<void> {
    if (!this.twin?.shared) return super.read(title, body); const ballot = pact.ask('next', `read ${title}`);
    ballot.onVote = () => { const paper = document.querySelector('.paper-wrap .paper'); if (!paper) return; let n = paper.querySelector('.coop-note'); if (!n) { n = el('p', { class: 'coop-note' }); paper.append(n); } n.textContent = this.sides(ballot)[0] !== undefined ? `Waiting for ${friendName()}...` : `${friendName()} has finished reading.`; };
    let open = true; void super.read(title, body).then(() => { if (!open) return; ballot.vote('next'); this.twin!.waitFor(true); }); setTimeout(() => { if (ballot.votes.some((v) => v !== undefined)) ballot.onVote(); }, 30);
    await ballot.done; open = false; this.twin.waitFor(false); this.options = []; document.querySelector('.paper-wrap')?.classList.remove('on');
  }
  override hide(): void { this.hurrying = false; super.hide(); }
}
