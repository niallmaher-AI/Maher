/** Walks through a conversation: finds the opening line, shows only allowed answers, and applies their effects. */
import { DIALOGUE } from '../data/dialogue';
import type { DialogueUI } from '../ui/DialogueUI';
import type { ConsequenceManager } from './ConsequenceManager';

export class DialogueManager {
  constructor(private readonly ui: DialogueUI, private readonly consequences: ConsequenceManager) {}
  async run(id: string): Promise<void> {
    const talk = DIALOGUE[id];
    let next: string | undefined = talk.start.find((s) => this.consequences.allowed(s.if))?.node;
    while (next) {
      const node = talk.nodes[next];
      this.consequences.apply(node.do);
      const answer = await this.ui.show(node, (node.choices ?? []).filter((c) => this.consequences.allowed(c.if)));
      this.consequences.apply(answer?.do);
      next = answer ? answer.to : node.to;
    }
    this.ui.hide();
  }
}
