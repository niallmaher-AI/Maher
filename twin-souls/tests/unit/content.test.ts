import { describe, expect, it } from 'vitest';
import { DIALOGUE } from '../../src/data/dialogue';
import { INTERACTIONS, TRIGGERS } from '../../src/data/interactions';
import { ITEMS } from '../../src/data/items';
import type { Condition, Effect } from '../../src/story/Script';

/** Typing mistakes in story data would otherwise only show up when a player reaches them. */
const checkEffects = (list: Effect[] | undefined) => list?.forEach((e) => { if ('give' in e) expect(ITEMS[e.give], e.give).toBeDefined(); if ('take' in e) expect(ITEMS[e.take], e.take).toBeDefined(); });
const checkConditions = (list: Condition[] | undefined) => list?.forEach((c) => { if ('item' in c) expect(ITEMS[c.item], c.item).toBeDefined(); });

describe('story data', () => {
  for (const [id, talk] of Object.entries(DIALOGUE)) it(`conversation ${id} has no broken links or unreachable lines`, () => {
    const reached = new Set<string>(), queue = talk.start.map((s) => s.node);
    while (queue.length) {
      const n = queue.pop()!; if (reached.has(n)) continue; reached.add(n);
      const node = talk.nodes[n]; expect(node, `${id}.${n}`).toBeDefined();
      checkEffects(node.do); if (node.to) queue.push(node.to); node.fork?.forEach((f) => { checkConditions(f.if); queue.push(f.to); });
      node.choices?.forEach((c) => { checkEffects(c.do); checkConditions(c.if); if (c.to) queue.push(c.to); });
      if (node.choices) expect(node.choices.some((c) => !c.if), `${id}.${n} can trap the player`).toBe(true);
    }
    expect([...reached].sort()).toEqual(Object.keys(talk.nodes).sort());
  });
  it('interactions point at real items and conversations', () => {
    for (const i of INTERACTIONS) { checkEffects(i.do); checkConditions(i.if); checkConditions(i.needs); if (i.talk) expect(DIALOGUE[i.talk]).toBeDefined(); if (i.read?.body.startsWith('@')) expect(ITEMS[i.read.body.slice(1)].body).toBeTruthy(); }
    expect(new Set([...INTERACTIONS, ...TRIGGERS].map((i) => i.id)).size).toBe(INTERACTIONS.length + TRIGGERS.length);
  });
});
