import { describe, expect, it } from 'vitest';
import { MOMENTS } from '../../src/audio/scores/moments';
import { behind, both, creep, face, settle, type Move, type Point, type Sight, type Subject } from '../../src/cinema/Shots';
import { DIALOGUE } from '../../src/data/dialogue';
import { ARRIVALS, SCENES } from '../../src/data/scenes';
import { DialogueManager } from '../../src/story/DialogueManager';
import { MOODS } from '../../src/world/Mood';

const open: Sight = () => 1, person = (x: number, z: number, yaw = 0, more: Partial<Subject> = {}): Subject => ({ x, y: 0, z, yaw, height: 1.8, eyes: 1.67, ...more });
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('what is filmed', () => {
  it('names only conversations, lines and people that exist', () => {
    for (const [id, plan] of Object.entries(SCENES)) {
      const talk = DIALOGUE[id]; expect(talk, id).toBeDefined();
      for (const line of Object.keys(plan.lines ?? {})) expect(talk.nodes[line], `${id} ${line}`).toBeDefined();
      for (const who of Object.keys(plan.cast ?? {})) expect(Object.values(talk.nodes).some((n) => n.who === who), `${id} ${who}`).toBe(true);
      if (plan.music) expect(MOMENTS[plan.music]).toBeDefined(); if (plan.mood) expect(MOODS[plan.mood]).toBeDefined();
    }
  });
  it('has two directed scenes or more in every chapter, and one first picture for each', () => {
    const chapters = [['corin_meet', 'prophecy', 'ending'], ['thrale', 'march_ansel'], ['cat_meet', 'city_call'], ['the_king', 'graves_stir'], ['camp_army', 'marshal'], ['gw_archivist', 'gw_quarrel'], ['mq_meet', 'mq_last'], ['rd_gate', 'rd_wakes'], ['fk_king', 'fk_rises'], ['ln_king', 'ln_close_free', 'ln_close_hold', 'ln_close_crown']];
    chapters.flat().forEach((id) => expect(SCENES[id], id).toBeDefined());
    const first = [...Object.values(ARRIVALS), ...Object.values(SCENES).flatMap((s) => (s.title ? [s.title] : []))]; expect(first.map((o) => o.chapter).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const o of first) expect(o.seconds).toBeLessThanOrEqual(10);
  });
  it('never makes a picture so dark or so pale that something could be missed', () => { for (const m of Object.values(MOODS)) { expect(m.light).toBeGreaterThanOrEqual(0.9); expect(m.light).toBeLessThanOrEqual(1.1); expect(m.contrast).toBeLessThanOrEqual(1.15); } });
});

describe('where the camera stands', () => {
  it('keeps two people on their own sides of the picture', () => {
    // Kael in the south and somebody in the north, looking at each other: both cameras must be on the same side of the line between them.
    const kael = person(0, 0, 0), other = person(0, 2.4, Math.PI);
    for (const side of [1, -1]) { const a = face(kael, other, side, 0, open), b = face(other, kael, -side, 0, open), c = both(kael, other, side, open)!; expect(Math.sign(a.eye.x)).toBe(Math.sign(b.eye.x)); expect(Math.sign(c.eye.x)).toBe(Math.sign(a.eye.x)); }
  });
  it('comes nearer each time that it goes back to a face, but not too near', () => {
    const d = [0, 1, 2, 9].map((n) => far(face(person(0, 0), null, 1, n, open).eye, { x: 0, y: 1.67, z: 0 })); expect(d[1]).toBeLessThan(d[0]); expect(d[2]).toBeLessThan(d[1]); expect(d[3]).toBeGreaterThan(1.1);
  });
  it('turns aside for a bystander, and stands closer when there are walls all round', () => {
    const plain = face(person(0, 0), null, 1, 0, open), stood = { x: plain.eye.x / 2, y: 0, z: plain.eye.z / 2 }, moved = face(person(0, 0), null, 1, 0, open, [stood]); expect(far(moved.eye, plain.eye)).toBeGreaterThan(0.3);
    const tight = face(person(0, 0), null, 1, 0, () => 0.5); expect(far(tight.eye, { x: 0, y: 1.67, z: 0 })).toBeLessThan(0.5 * 1.8);
    expect(both(person(0, 0), person(0, 2), 1, () => 0.5)).toBeNull();
  });
  it('looks up at a giant, and up at somebody whose head is bowed', () => {
    const giant = face(person(0, 0, 0, { height: 7.9, eyes: 7.3 }), null, 1, 0, open); expect(giant.eye.y).toBeLessThan(giant.look.y);
    const kneeling = face(person(0, 0, 0, { eyes: 1.1 }), null, 1, 0, open); expect(kneeling.eye.y).toBeLessThan(kneeling.look.y);
  });
  it('goes round to the face of somebody who has turned away', () => { const v = face(person(0, 0, 0), person(0, -2), 1, 0, open); expect(v.eye.z).toBeGreaterThan(0.5); });
  it('sees past his shoulder what he is looking at', () => { const v = behind(person(5, 5, Math.PI / 2), 1, open); expect(v.eye.x).toBeLessThan(5); expect(v.look.x).toBeGreaterThan(5); });
  it('creeps slowly, comes to rest, and never goes through a wall', () => {
    const v = { eye: { x: 0, y: 2, z: -4 }, look: { x: 0, y: 1, z: 2 }, lens: 0.8 };
    for (const move of ['in', 'out', 'left', 'right', 'rise', 'still'] as Move[]) { expect(far(creep(v, move, 0, open).eye, v.eye)).toBe(0); const end = far(creep(v, move, 1, open).eye, v.eye); expect(end).toBeLessThan(1.8); if (move !== 'still') { expect(end).toBeGreaterThan(0.3); expect(far(creep(v, move, 1, () => 0.25).eye, v.eye)).toBeLessThan(end * 0.25); } }
    expect(settle(0, 14)).toBe(0); expect(settle(99, 14)).toBe(1);
  });
});

describe('a scene that is filmed', () => {
  const play = async (id: string, skip: boolean, filmed: boolean) => {
    // Each time that a question comes back, the next answer is given, so that every conversation ends.
    const done: unknown[] = [], told: string[] = [], asked = new Map<unknown, number>(), ui = { show: async (node: unknown, choices: unknown[]) => { if (!choices.length) return skip ? 'skip' : null; const n = asked.get(node) ?? 0; asked.set(node, n + 1); return choices[n % choices.length]; }, remember() {}, hide() {} }, film = { begin: async (s: string) => { told.push(`begin ${s}`); }, line: (n: string) => { told.push(n); }, end: () => { told.push('end'); } };
    await new DialogueManager(ui as never, { allowed: (c: unknown) => !c, apply: (e: unknown) => { if (e) done.push(e); } } as never, filmed ? film : undefined).run(id); return { done, told };
  };
  it('leaves the story the same, watched or skipped, with a camera or without', async () => {
    for (const id of Object.keys(SCENES)) { const plain = (await play(id, false, false)).done; for (const [skip, filmed] of [[false, true], [true, true], [true, false]]) expect((await play(id, skip, filmed)).done, id).toEqual(plain); }
  });
  it('is always told when the conversation is over', async () => { for (const skip of [true, false]) { const { told } = await play('corin_saved', skip, true); if (told.length) { expect(told[0]).toBe('begin corin_saved'); expect(told.at(-1)).toBe('end'); } } });
});

