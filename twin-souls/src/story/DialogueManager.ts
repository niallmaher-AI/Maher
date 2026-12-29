/** Walks through a conversation: finds the opening line, shows only allowed answers, and applies their effects. */
import { DIALOGUE } from '../data/dialogue';
import type { DialogueUI } from '../ui/DialogueUI';
import type { ConsequenceManager } from './ConsequenceManager';

/** Whoever films a conversation. It is told about every line, but it cannot change one. See cinema/Director.ts. */
export interface Camerawork { begin(id: string): Promise<void>; line(node: string, who: string | undefined): void; end(): void }

export class DialogueManager {
  constructor(private readonly ui: DialogueUI, private readonly consequences: ConsequenceManager, private readonly film?: Camerawork) {}
  /**
   * Skip runs ahead to the next choice, or to the end. Skipped lines still take effect (a door they open still opens),
   * and a choice is never skipped or made for the player.
   */
  async run(id: string): Promise<void> {
    const talk = DIALOGUE[id];
    let next: string | undefined = talk.start.find((s) => this.consequences.allowed(s.if))?.node;
    let skipping = false;
    if (next) await this.film?.begin(id);
    while (next) {
      const node = talk.nodes[next];
      this.consequences.apply(node.do);
      const onward = (): string | undefined => node.fork?.find((f) => this.consequences.allowed(f.if))?.to ?? node.to;
      const choices = (node.choices ?? []).filter((c) => this.consequences.allowed(c.if));
      if (skipping && !choices.length) { this.ui.remember({ who: node.who, text: node.text }); next = onward(); continue; }
      this.film?.line(next, node.who);
      const answer = await this.ui.show(node, choices);
      skipping = answer === 'skip';
      if (answer === 'skip') { next = onward(); continue; }
      this.consequences.apply(answer?.do);
      next = answer ? answer.to : onward();
    }
    this.ui.hide(); this.film?.end();
  }
}
