/**
 * Going back to places from earlier chapters: who is there now, and what they say.
 *
 * A place has a BEFORE and an AFTER, and what divides them is one moment of the story. For now there is one such moment: the
 * end of Chapter Four, when every grave in the kingdom stirs. Later chapters add one or two more, with the same kind of
 * condition on a person or a line. The travelling itself is in game/Travel.ts.
 *
 * To add somebody: a line in `people`, and a conversation in VISIT_DIALOGUE with the same name as `talk`.
 */
import type { Chapter } from '../game/GameState';
import type { LookId } from '../player/PersonModel';
import type { Condition } from '../story/Script';
import { KEEPER_AT, PELL_IN } from './archive';
import { FOLK } from './camp';
import { GRAN_AT, SMITH_AT } from './moor';
import type { Conversation } from './dialogue';
import type { PatrolDef } from './enemies';

/** The moment when the graves stirred. */
export const STIRRED = 'chapter_four_complete';
export interface Visitor { id: string; name: string; look: LookId; talk: string; /** x, y, z and the way they face. */ at: readonly [number, number, number, number]; if?: Condition[] }
export interface Visit {
  name: string;
  /** What the travel menu says of it, before the graves stirred and after. */
  before: string; after: string;
  objective: string;
  /** Where the way back is, and where Kael arrives. */
  road: [number, number, number]; arrive: { x: number; y: number; z: number; yaw: number };
  people: Visitor[]; patrols: PatrolDef[];
}

/** From here on, people whom Kael knows are in the camp on the south road, and not in the places that they left. */
const stayed: Condition = { notFlag: 'c_arrived' };
const after: Condition = { flag: STIRRED }, before: Condition = { notFlag: STIRRED };
/** And in Chapter Nine a great many of them went to Ostrey with Kael. */
const marched: Condition = { notFlag: 'fk_arrived' };
/** The middle of Ostrey, and the height of the ward at Cairnhold. Plain numbers, so that this file needs nothing of the 3D world. */
const CX = 2000, WARD = 54, KX = 4000, AX = 5000, MX = 6000;

export const VISITS: Partial<Record<Chapter, Visit>> = {
  1: {
    name: 'Harrowmere', before: 'The burned village. There are people in it again.', after: 'The burned village, and six graves that would not lie still.',
    objective: 'You have come back to Harrowmere. The road by the chapel will take you on again', road: [15, 0, 49], arrive: { x: 12.6, y: 0, z: 45.4, yaw: Math.PI },
    people: [
      { id: 'maren', name: 'Maren', look: 'maren', talk: 'visit_maren', at: [-0.4, 0, 6.4, 2.9], if: [stayed] }, { id: 'tam', name: 'Tam', look: 'tam', talk: 'visit_tam', at: [-3.4, 0, 5.4, 2.4], if: [stayed] },
      { id: 'hesper', name: 'Hesper', look: 'hesper', talk: 'visit_hesper', at: [-56, 0.02, 45.6, 2.4], if: [before] }, { id: 'hesper', name: 'Hesper', look: 'hesper', talk: 'visit_hesper', at: [1.9, 0, 6.6, 3.4], if: [after, stayed] },
      { id: 'brannoc', name: 'Brannoc', look: 'brannoc', talk: 'visit_brannoc', at: [20.4, 0, 49.6, -2.4], if: [{ flag: 'brannoc_helped' }, stayed] },
      { id: 'wren', name: 'Wren', look: 'wren', talk: 'visit_wren', at: [4.4, 0, 3.4, -2.2], if: [{ flag: 'wren_freed' }, stayed] }, { id: 'corin', name: 'Corin', look: 'corinSaved', talk: 'visit_corin', at: [5.6, 0, 2.2, -1.9], if: [{ flag: 'corin_saved' }, stayed] },
    ],
    patrols: [{ id: 'v_graves', level: 'surface', y: 0, members: ['risen_neighbour', 'risen_neighbour'], route: [[-0.6, -32], [0.6, -50]], speed: 0.7, bark: '"Is that you? Is it morning? Where has everybody got to?"', loot: [['potion', 1]] }],
  },
  2: {
    name: 'Cairnhold', before: 'The fortress in the snow. The army has marched, and somebody is still counting the blankets.', after: 'The fortress in the snow, where nobody got up.',
    objective: 'You have come back to Cairnhold. The inner door will take you on again', road: [1001, WARD, 88.4], arrive: { x: 1001, y: WARD, z: 92.6, yaw: 0 },
    people: [{ id: 'pell', name: 'Quartermaster Pell', look: 'pell', talk: 'visit_pell', at: [1012.6, WARD, 89.6, 0.1], if: [{ notFlag: 'gw_pell_met' }] }, { id: 'lowrie', name: 'Lowrie', look: 'lowrie', talk: 'visit_lowrie', at: [1002.6, WARD, 104.2, -0.8] }],
    patrols: [],
  },
  3: {
    name: 'Ostrey', before: 'The King\'s city. Thirty-odd people are awake in it, and cross.', after: 'The King\'s city, with the dead of its own churchyards in the streets.',
    objective: 'You have come back to Ostrey. The stair behind the throne will take you down again', road: [CX - 2.8, 0, 103.4], arrive: { x: CX, y: 0, z: 92, yaw: Math.PI },
    people: [
      { id: 'baker', name: 'The baker', look: 'baker', talk: 'visit_baker', at: [CX + 9, 0, 21.4, -1.7], if: [stayed] }, { id: 'baker', name: 'The baker', look: 'baker', talk: 'visit_baker_alone', at: [CX + 9, 0, 21.4, -1.7], if: [{ flag: 'c_arrived' }, { flag: 'ch3_bell', is: 'rung' }] },
      { id: 'boy', name: 'The boy', look: 'boy', talk: 'visit_boy', at: [CX + 7.6, 0, 19.6, -1.2], if: [{ flag: 'boy_home' }, stayed] },
      { id: 'townswoman', name: 'A woman with a cart', look: 'townswoman', talk: 'visit_townswoman', at: [CX - 2.4, 0, 14, 0.9], if: [{ flag: 'ch3_bell', is: 'rung' }, stayed] },
      { id: 'kerrow', name: 'Sergeant Kerrow', look: 'kerrow', talk: 'visit_kerrow', at: [CX + 1, 0, -84, 0], if: [{ flag: 'm_choice', is: 'refuse' }, { notFlag: 'c_wave2' }] },
      { id: 'thrale', name: 'General Thrale', look: 'thrale', talk: 'visit_thrale', at: [CX + 1, 0, -84, 0], if: [{ flag: 'm_choice', is: 'accept' }, { notFlag: 'c_wave2' }] },
    ],
    patrols: [{ id: 'v_market', level: 'surface', y: 0, members: ['half_woken', 'tally_guard', 'half_woken'], route: [[CX - 1.2, -34], [CX + 1, -60]], speed: 0.7, bark: '"Everybody up. Everybody up. He is asking for us."', loot: [['potion', 1]] }],
  },
  5: {
    name: 'The Long Camp', before: 'Four thousand people, behind an old sheep wall.', after: 'Four thousand people, behind an old sheep wall that held.',
    objective: 'You have come back to the camp. The north road will take you on again', road: [KX, 0, 61], arrive: { x: KX, y: 0, z: 55, yaw: Math.PI },
    people: [
      { id: 'maren', name: 'Maren', look: 'maren', talk: 'visit_camp_maren', at: [KX + 1.8, 0, 45.6, 0], if: [{ notFlag: 'ln_arrived' }] }, { id: 'tam', name: 'Tam', look: 'tam', talk: 'visit_camp_tam', at: [KX + 7.6, 0, -13.4, Math.PI] },
      { id: 'brannoc', name: 'Brannoc', look: 'brannoc', talk: 'visit_camp_brannoc', at: [KX - 3.4, 0, -10.6, Math.PI], if: [marched] }, { id: 'wren', name: 'Wren', look: 'wren', talk: 'visit_camp_wren', at: [KX + 3.6, 0, 40.4, -0.6], if: [marched] },
      { id: 'kerrow', name: 'Sergeant Kerrow', look: 'kerrow', talk: 'camp_leader', at: [KX + 4.6, 0, -9.6, 2.6], if: [{ flag: 'm_choice', is: 'refuse' }, marched] }, { id: 'thrale', name: 'General Thrale', look: 'thrale', talk: 'camp_leader', at: [KX + 4.6, 0, -9.6, 2.6], if: [{ flag: 'm_choice', is: 'accept' }, marched] },
      { id: 'coyle', name: 'Everard Coyle', look: 'marshalAfter', talk: 'camp_marshal', at: [KX - 3, 0, 42.4, 1.2], if: [{ flag: 'marshal_fate', is: 'spared' }, marched] },
      // The rest of the four thousand. They do not talk.
      ...FOLK.map(([look, x, z, yaw], i): Visitor => ({ id: `folk${i}`, name: '', look, talk: '', at: [x, 0, z, yaw] })),
    ],
    patrols: [],
  },
  6: {
    name: 'Greywater', before: 'The island where everything is written down.', after: 'The island where everything is written down, and open to everybody.',
    objective: 'You have come back to Greywater. The boat at the landing stage will take you on again', road: [AX + 1.2, 0.1, -46], arrive: { x: AX, y: 0.1, z: -40, yaw: 0 },
    people: [
      { id: 'pell', name: 'Quartermaster Pell', look: 'pell', talk: 'visit_grey_pell', at: PELL_IN, if: [{ notFlag: 'ln_arrived' }] }, { id: 'keeper', name: 'Constance Vellacott', look: 'archivistAfter', talk: 'visit_grey_keeper', at: KEEPER_AT, if: [{ flag: 'archivist_fate', is: 'spared' }, marched] },
    ],
    patrols: [],
  },
  7: {
    name: 'The High Moor', before: 'The moor, and the quarry where the swords were made.', after: 'The moor, and the quarry where Kael woke up again.',
    objective: 'You have come back to the high moor. Hesper\'s cart, at the south end of the drove road, will take you on again', road: [MX + 3.6, 0, -46.5], arrive: { x: MX, y: 0, z: 89, yaw: Math.PI },
    people: [
      { id: 'hesper', name: 'Hesper', look: 'hesper', talk: 'visit_moor_hesper', at: [MX - 3.4, 0, 86, 1.2], if: [marched] }, { id: 'smith', name: 'the smith', look: 'smith', talk: 'visit_moor_smith', at: SMITH_AT }, { id: 'gran', name: 'Gran', look: 'gran', talk: 'visit_moor_gran', at: GRAN_AT },
    ],
    patrols: [],
  },
  9: {
    name: 'Ostrey', before: 'The King\'s city, with its people in it.', after: 'The King\'s city, with its people in it, and all of its lamps lit.',
    objective: 'You have come back to Ostrey. The palace doors will take you down again', road: [CX, 0, 62.4], arrive: { x: CX, y: 0, z: 34, yaw: Math.PI },
    people: [
      { id: 'lamplighter', name: 'the lamplighter', look: 'camperOld', talk: 'visit_late_lamplighter', at: [CX - 15.4, 0, 4, 1] }, { id: 'townswoman', name: 'A woman with a cart', look: 'townswoman', talk: 'visit_late_townswoman', at: [CX - 2.4, 0, 14, 0.9] },
      { id: 'boy', name: 'The boy', look: 'boy', talk: 'visit_late_boy', at: [CX + 9.4, 0, 20.6, -1.5], if: [{ flag: 'boy_home' }] }, { id: 'folk0', name: '', look: 'camperWoman', talk: '', at: [CX + 7.6, 0, 22.4, -2.2] }, { id: 'folk1', name: '', look: 'camperMan', talk: '', at: [CX - 4.6, 0, 24.8, 0.4] },
    ],
    patrols: [],
  },
};

// --- What is said -----------------------------------------------------------------------------

const FIGHT = 'Draw both swords.';
export const VISIT_PARLEY: Record<string, Conversation> = {
  parley_v_graves: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'A risen neighbour', text: 'I heard him say it was time to get up. So I got up. But there\'s no smoke from anybody\'s chimney, and I can\'t find my door.', to: 'hub' },
      hub: { text: 'Two of the six from the graveyard. There is grass on their shoulders. One of them has a thimble on her finger.', choices: [
        { text: '"It is not morning yet. He was mistaken. You may go back to bed."', to: 'mercy' }, { text: '"They have all gone to market. If you hurry, you will catch them."', to: 'deceit' },
        { text: 'Bring Solara up until they have to cover their eyes. "Go back."', to: 'fear' }, { text: FIGHT }] },
      mercy: { who: 'A risen neighbour', text: 'There. I said that it was dark. Come along, Col. We\'ll have our sleep out.', do: [{ set: 'talked_v_graves' }, { set: 'graves_mercy' }, { decision: 'graves', text: 'You told two of the dead of Harrowmere that it was not morning yet, and they went back to bed.' }] },
      deceit: { who: 'A risen neighbour', text: 'Market! And me in my stockings. Come on, Col. Which way\'s the road?', do: [{ set: 'talked_v_graves' }, { set: 'graves_deceit' }, { decision: 'graves', text: 'You sent two of the dead of Harrowmere to a market that is not there.' }] },
      fear: { text: 'They back away from it with their arms up. They knew you when you were a boy who had come for eggs. You can see them trying to remember what you were called.', do: [{ set: 'talked_v_graves' }, { set: 'graves_fear' }, { decision: 'graves', text: 'You drove two of the dead of Harrowmere back to their graves with Solara\'s light.' }] },
    },
  },
  parley_v_market: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'A risen neighbour', text: 'He has asked for us all by name. I was so pleased. Nobody\'s used it since they buried me.', to: 'hub' },
      hub: { text: 'Three of them, going from door to door down the King\'s Way and knocking very politely. One has a knotted cord, and has come a long way up in the world.', choices: [
        { text: '"You have done your street. There is nobody else to wake. You may stop."', to: 'mercy' }, { text: '"He meant the other gate. The north one."', to: 'deceit' },
        { text: 'Strike the paving with Umbra, so that the whole street goes dark.', to: 'fear' }, { text: FIGHT }] },
      mercy: { text: 'The one with the cord counts the doors, and then counts them again. "That is the street done," he says, with great relief, and they sit down in a row on somebody\'s step, like people who are waiting for a lift home.', do: [{ set: 'talked_v_market' }, { set: 'market_mercy' }, { decision: 'market', text: 'You told the dead on the King\'s Way that the street was finished, and they sat down.' }] },
      deceit: { who: 'A risen neighbour', text: 'The north gate! Did you hear? We shall be the last. We shall be the very last.', do: [{ set: 'talked_v_market' }, { set: 'market_deceit' }, { decision: 'market', text: 'You sent the dead on the King\'s Way to a gate that Ostrey has not got.' }] },
      fear: { text: 'When the lamps come up again there is nobody in the street. A long way off somebody is still knocking, but faster, and at any door that will have them.', do: [{ set: 'talked_v_market' }, { set: 'market_fear' }, { decision: 'market', text: 'You frightened the dead off the King\'s Way.' }] },
    },
  },
};
export const VISIT_AT_REST: Record<string, string> = {};

export const VISIT_DIALOGUE: Record<string, Conversation> = {
  // --- Harrowmere ---------------------------------------------------------------------------------
  visit_maren: {
    start: [{ if: [after], node: 'after' }, { node: 'a' }],
    nodes: {
      a: { who: 'Maren', text: 'Look at you. You\'ve been somewhere with no weather. We\'ve four chimneys going, and I\'ve delivered a goat. Sit down before you fall down.', to: 'hub' },
      hub: { who: 'Maren', text: 'Well? Is it a wound, or is it a question?', choices: [
        { text: '"A wound."', to: 'heal', do: [{ heal: 999 }] }, { text: '"Dame Idony Marsh is alive. She asked after her sister."', if: [{ flag: 'edda_told' }, { notFlag: 'maren_marsh' }], to: 'marsh' }, { text: '"Only passing."' }] },
      heal: { who: 'Maren', text: 'What did this? No, don\'t tell me, I\'ll only want to go and look at it. Hold still.', to: 'hub' },
      marsh: { who: 'Maren', text: 'Little Idony? That used to come back in the summers and fall out of my pear tree? Well. Tell her that Edda\'s things are in a box under my bed, with lavender. The bobbins and all. Tell her that there\'s no hurry. And tell her that Edda had the tin badge framed.', do: [{ set: 'maren_marsh' }, { xp: 30 }], to: 'hub' },
      after: { who: 'Maren', text: 'They knocked. That\'s what I can\'t get over. Six of them, up out of the ground in the middle of the night, and they went round and knocked. I had my hand on the latch, Kael. She said, "It\'s only me."', to: 'after2' },
      after2: { who: 'Maren', text: 'We\'re all in the one house now, and nobody opens a door by himself. I\'ve told them that you\'ll see to it. So you\'d better.', to: 'hub' },
    },
  },
  visit_tam: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Tam', text: 'You came back! Nobody ever comes back. Did you see the King? Did you see a dungeon? I\'m allowed to be up till the fire goes down, and I\'m in charge of the fire.' },
    after: { who: 'Tam', text: 'I saw them get up. I was in the rafters. They weren\'t scary, they were just looking for their shoes. Then one of them looked up and said "Tam, you\'ll fall," and she was right, she always said that. I didn\'t answer. Should I have answered?', choices: [
      { text: '"No. But you may be sorry about it. Both of those are right."', to: 'both' }, { text: '"You did exactly what a sentry should."', to: 'sentry' }] },
    both: { who: 'Tam', text: 'That\'s what Maren said. I thought she was just saying it.' }, sentry: { who: 'Tam', text: 'I know. I\'m the best at it. Can I have a whistle?' } } },
  visit_hesper: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Hesper', text: 'It\'s gone very quiet out here. They used to hum along. I find I don\'t know what to do with the second verse.' },
    after: { who: 'Hesper', text: 'Every one of them on the hill stood up at once. I sang to them. They were very civil, they waited for the end of the song, and then they went. All the one way. East. I\'ve never been out-sung before.' } } },
  visit_brannoc: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Brannoc', text: 'I\'ve put boards up. With names on, now that we know them. I dug these in a hurry the first time. I thought I might do it again at a walk.' },
    after: { who: 'Brannoc', text: 'I dug those six. I dug them deep, I know how deep I dug them. They came up as if it was a blanket. I\'m filling them in again, and I\'m leaving the lids loose. In case they want to come home.' } } },
  visit_wren: { start: [{ if: [after], node: 'after' }, { if: [{ flag: 'corin_saved' }], node: 'both' }, { node: 'a' }], nodes: {
    a: { who: 'Wren', text: 'I\'ve got the forge lit. I can\'t do much. I can do nails. You\'d be amazed how much of a village is nails.' },
    both: { who: 'Wren', text: 'He\'s teaching me barrels. He gets as far as the third hoop and then he forgets that he has started, so I do the third hoop, and he says "Look at that, it\'s done," every single time.' },
    after: { who: 'Wren', text: 'I\'ve been making bars for the doors. They go on the inside. I keep thinking about how I was shut in, and how pleased I was when somebody knocked.' } } },
  visit_corin: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Corin', text: 'Good to see you, sir. Do I call you sir? I know that I tried to kill you. I\'ve remembered that one. I should like to swap it for something nicer.' },
    after: { who: 'Corin', text: 'It called me as well. I was sat at the table. It said "Corin", ever so kind, and I got half way up. And Wren put her hand on my sleeve, and I thought, no. No, I\'ve been. I didn\'t care for it.', do: [{ set: 'corin_held' }] } } },

  // --- The camp, after Greywater. What was done with the truth has got here first. ----------------------
  visit_camp_maren: { start: [{ if: [{ flag: 'truth_out', is: 'published' }], node: 'told' }, { if: [{ flag: 'truth_out', is: 'held' }], node: 'held' }, { node: 'a' }], nodes: {
    a: { who: 'Maren', text: 'Back already? You were going to an island. Did you forget something, or did you miss the soup?', to: 'hub' },
    told: { who: 'Maren', text: 'They read it out from the well. All of it. There was a man who took off his badge and dropped it in the fire, and there was a man who fished it out and gave it back to him. A good few went home that night, Kael. I am not going to tell you that they did not.', to: 'told2' },
    told2: { who: 'Maren', text: 'The ones who are left know what they are here for. I would not say that there are enough of them. I would say that I have never seen a wall held better.', to: 'hub' },
    held: { who: 'Maren', text: 'What is it? You have got a face like a shut door. No, do not tell me that it is nothing. I have been told that it was nothing by people with an arrow in them.', to: 'held2' },
    held2: { who: 'Maren', text: 'All right. When you can, then. But I will want to know how long you knew, and I will be cross.', to: 'hub' },
    hub: { who: 'Maren', text: 'Well? Is it a wound?', choices: [{ text: '"It is a wound."', to: 'heal', do: [{ heal: 999 }] }, { text: '"One of the swords has gone."', if: [{ flag: 'chapter_six_complete' }, { notFlag: 'sister_home' }], to: 'gone' }, { text: '"She came home. They both did."', if: [{ flag: 'sister_home' }], to: 'home' }, { text: '"Only passing."' }] },
    heal: { who: 'Maren', text: 'Sit. There. Salt water in it, too. Honestly.', to: 'hub' },
    gone: { who: 'Maren', text: 'I thought that you were walking a bit to one side. Edda and I did not speak for a whole year, once. I could not tell you now what it was about. I could tell you every single day of it.', to: 'hub' },
    home: { who: 'Maren', text: 'I can see that. You are standing up straight. Who said sorry first? No, do not tell me. It never matters, and everybody always remembers.', to: 'hub' },
  } },
  visit_camp_tam: { start: [{ if: [{ flag: 'sister_home' }], node: 'two' }, { if: [{ flag: 'chapter_six_complete' }], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Tam', text: 'Nothing to report. That is a proper thing that sentries say. I have reported it eleven times.' },
    after: { who: 'Tam', text: 'Something went over last night. It was all in one piece, like a flock, only it was one. I waved. I think that it slowed down.' },
    two: { who: 'Tam', text: 'I saw a light over the moor, and it was a black light and a white light at the same time. Everybody else was asleep. I wrote it down, and Maren says that it counts as a report.' },
  } },
  visit_camp_brannoc: { start: [{ if: [{ flag: 'truth_out', is: 'published' }], node: 'told' }, { node: 'a' }], nodes: {
    a: { who: 'Brannoc', text: 'I am putting a proper gate in the road gap. It opens. That is the thing about a gate. A wall has only got the one idea.' },
    told: { who: 'Brannoc', text: 'So it was done to see what you would do. I dug six graves for that. I have been out here since with a hammer, because if I stop then I shall have to think about it. Pass me that nail.' },
  } },
  visit_camp_wren: { start: [{ if: [{ flag: 'truth_out', is: 'published' }], node: 'told' }, { node: 'a' }], nodes: {
    a: { who: 'Wren', text: 'I have learned hinges. Hinges are just nails that have thought about it.' },
    told: { who: 'Wren', text: 'I read it twice. I kept thinking that there would be a reason, further down. And you did say no. I wanted to tell you that. Whatever he wanted you to say, it was you that said it, and there were forty of us who went out by the mill race.' },
  } },

  // --- Greywater, once Kael has gone on to the moor. ------------------------------------------------------
  visit_grey_pell: { start: [{ if: [{ flag: 'sister_home' }], node: 'home' }, { if: [{ flag: 'truth_out', is: 'published' }], node: 'told' }, { node: 'a' }], nodes: {
    a: { who: 'Quartermaster Pell', text: 'They have given me a desk. It is a very small desk. I have been going through the blankets of other fortresses, and I may tell you, in confidence, that some of them were a disgrace.', to: 'hub' },
    told: { who: 'Quartermaster Pell', text: 'There has been a queue. Eleven living persons, sir, on a Tuesday, who wished to look something up. I gave each of them a ticket. One of them asked me what the ticket was for. I said, "So that there is a ticket."', to: 'hub' },
    home: { who: 'Quartermaster Pell', text: 'Swords, two. I had you down as one, sir, with a note. I have crossed out the note. I do not often get to cross out a note, and I took my time over it.', to: 'hub' },
    hub: { who: 'Quartermaster Pell', text: 'Was there anything that you wished to look up?', choices: [{ text: '"The blankets."', to: 'blankets' }, { text: '"Not today."' }] },
    blankets: { who: 'Quartermaster Pell', text: 'Oh, sir. Would you care to sit down?', to: 'hub' },
  } },
  visit_grey_keeper: { start: [{ if: [{ flag: 'truth_out', is: 'published' }], node: 'told' }, { node: 'a' }], nodes: {
    a: { who: 'Constance Vellacott', text: 'I have unlocked the red room, and I have left it unlocked. Nobody has come. I sit where I can see the door. It is surprising how long a day is, when you are not writing it down.', to: 'b' },
    told: { who: 'Constance Vellacott', text: 'A woman came in to see what I had written about her brother. It was one line. It was perfectly correct. She read it, and she looked at me, and then she told me about him for an hour and a half. I had no idea.', to: 'b' },
    b: { who: 'Constance Vellacott', text: 'I have begun again, on the backs of the pages. I ask people. It is slower, and they contradict one another, and I shall not finish. I find that I do not mind it.' },
  } },

  // --- The high moor, after Kael has been away for a quarter of an hour. ------------------------------------
  visit_moor_hesper: { start: [{ if: [{ flag: 'with_idony' }], node: 'idony' }, { node: 'a' }], nodes: {
    idony: { who: 'Hesper', text: 'Dame Idony did up your top button. You were stone cold, and she did up your button, and told you to stop it. That\'s when I had to go and look at the cart.', to: 'a' },
    a: { who: 'Hesper', text: 'I am not talking to you. I got as far as the second verse. Do you know what the second verse is? It\'s the one where they shut the lid.', to: 'b' },
    b: { who: 'Hesper', text: 'You were smiling. That\'s what I couldn\'t stand. You had gone somewhere, and you were lying there on that floor smiling like a boy with a secret.', choices: [
      { text: '"I met somebody whom I knew."', to: 'met' }, { text: '"I am sorry, Hesper."', to: 'sorry' }] },
    met: { who: 'Hesper', text: 'Did you? Were they well? What a thing to ask. But were they?' }, sorry: { who: 'Hesper', text: 'So you should be. There\'s tea.' } } },
  visit_moor_smith: { start: [{ if: [{ flag: 'smith_fate', is: 'forgiven' }], node: 'lit' }, { node: 'a' }], nodes: {
    lit: { who: 'The smith', text: 'I had my hand on your chest the whole time. It did not move. I have made a great many things that did not move, and I have never minded it before.', to: 'b' },
    a: { who: 'The smith', text: 'I kept a hand on your chest. I thought, "If he goes as well, then that is three." And then it went up and down.', to: 'b' },
    b: { who: 'The smith', text: 'I have looked at that doorstep. I could brick it up. I do not think that it would make any difference. He knows where you live now, and he knows what you are called.' } } },
  visit_moor_gran: { start: [{ if: [{ flag: 'gate_fate', is: 'named' }], node: 'tobit' }, { node: 'a' }], nodes: {
    tobit: { who: 'Gran', text: 'You were talking in your sleep, that girl says. "Tobit," you said. I knew a Tobit. Well, my gran\'s gran did. He held doors.', to: 'a' },
    a: { who: 'Gran', text: 'I hear that you went over, and came back. Showing off. I have been putting it off for eleven years, and I have not even got my hat on.', to: 'b' },
    b: { who: 'Gran', text: 'Is it damp? You can tell me. Nobody will ever say whether it is damp.', choices: [{ text: '"It is quite dry. And there is somebody there with a lamp lit."', to: 'c' }, { text: '"It is very quiet."', to: 'd' }] },
    c: { who: 'Gran', text: 'Is there? Well, then. I might finish this row, and see.' }, d: { who: 'Gran', text: 'I shall soon put a stop to that.' } } },

  // --- Cairnhold ---------------------------------------------------------------------------------------
  visit_pell: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Quartermaster Pell', text: 'Four hundred and twelve blankets, returned. Four hundred and nine, clean. I have had to read them out to an empty yard. It is not the same without somebody to say that it was like that when he got it.', to: 'hub' },
    hub: { who: 'Quartermaster Pell', text: 'The stores are open. They are always open. It is the only thing I am completely certain of.', choices: [{ text: '"A potion, if you have one."', if: [{ gold: 12 }], to: 'sold', tag: '12 gold', do: [{ gold: -12 }, { give: 'potion' }] }, { text: '"Good evening, Pell."' }] },
    sold: { who: 'Quartermaster Pell', text: 'Sign there. And there. And initial where you signed.', to: 'hub' },
    after: { who: 'Quartermaster Pell', text: 'I heard it. "It is time to get up." I looked at the clock. I said, "The garrison was told to stand down on the fourteenth, in writing, and I have the copy." It did not seem to have an answer to that.', to: 'after2' },
    after2: { text: 'You look round the yard. The snow is quite smooth. There are three hundred people lying under this fortress, and somebody whom they trusted once told them that they could sit down. Not one of them has moved.', to: 'after3', do: [{ set: 'cairn_still' }] },
    after3: { who: 'Umbra', text: 'So it is only an order, like any other. And they had already had a better one. Remember that, Kael.', to: 'hub' } } },
  visit_lowrie: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Lowrie', text: 'They\'ve left me the pot. Soup for four hundred, and there\'s two of us, and neither of us eats. I still make it. You can\'t leave a hearth cold, that\'s how you get mice.', choices: [{ text: 'Have some soup.', to: 'soup', do: [{ heal: 999 }] }, { text: '"Another time."' }] },
    soup: { who: 'Lowrie', text: 'There! You\'ve no idea what it is to see somebody blow on it.' },
    after: { who: 'Lowrie', text: 'It called me "cook". Not Lowrie. Cook. I thought, you don\'t know me from a hole in the ground, do you? You\'ve got it off a list. I went on stirring.', choices: [{ text: 'Have some soup.', to: 'soup', do: [{ heal: 999 }] }, { text: '"Keep stirring."' }] } } },

  // --- Ostrey --------------------------------------------------------------------------------------------
  visit_baker: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'The baker', text: 'Eleven days! I lay down for an hour, and I have lost eleven days, and a batch of forty. I have got them all walking. Round and round. Anybody who sits down gets a bucket.', choices: [{ text: '"Is there any bread?"', if: [{ notFlag: 'baker_bread' }], to: 'bread', do: [{ set: 'baker_bread' }, { give: 'ration', count: 3 }] }, { text: '"Keep them walking."' }] },
    bread: { who: 'The baker', text: 'Is there any bread, he says. Is there any bread. Here. It is the first out of the oven, and it is a disgrace, and I have never been so happy in my life.' },
    after: { who: 'The baker', text: 'They\'ve come up out of the churchyard. My own mother has been to the shop door. She wanted to know why the oven wasn\'t lit. I have lit the oven. I didn\'t know what else to do.' } } },
  visit_baker_alone: { start: [{ if: [{ flag: 'chapter_five_complete' }], node: 'end' }, { node: 'a' }], nodes: {
    a: { who: 'The baker', text: 'They went. I told them to go. I have got forty of them out there, walking round the square, and not one of them has touched me. I think that it is the smell. They stop at the door, and breathe in, and go round again.', to: 'b' },
    b: { who: 'The baker', text: 'Is there a place by the fire for me, down there? Is there really? Well. Tell them to sit in it. No, do not. Tell them that I said to leave it.', do: [{ set: 'baker_heard' }] },
    end: { who: 'The baker', text: 'Somebody has eaten the loaf? Which one, the little one? Ha! Then it was not so stale as all that.' } } },
  visit_boy: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'The boy', text: 'Three hundred and eleven! I reported to the baker, and he said "At ease," and gave me a bun. I\'m on duty now. I\'m guarding the bun.' },
    after: { who: 'The boy', text: 'It tried it on again. It did my mum. But my mum\'s over there, by the cart, and I could see her. So I said "No, thank you."' } } },
  visit_townswoman: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'A woman with a cart', text: 'We heard the bell, and we came straight home. We were nearly the first. Is it true that it was you who rang it? I\'ve got the children in the cart. I should like them to see you.' },
    after: { who: 'A woman with a cart', text: 'You rang it. You said that it was safe. I don\'t say that you meant any harm. But I\'ve got three children in a cart in the middle of a street full of dead people, and I should like you to look at them.', to: 'after2' },
    after2: { text: 'You look at them. The smallest one waves.' } } },
  visit_kerrow: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'Sergeant Kerrow', text: 'We\'re keeping the gate, sir. Nobody asked us to. It\'s what we know how to do. I\'ve started on the names: sixty thousand and four. The four are cats.' },
    after: { who: 'Sergeant Kerrow', text: 'It called the roll, sir. The whole four hundred and twelve. It had them in the right order and everything. And they all looked at me. I said, "Has that voice got the book?" And they said, "No, Sarge." I said, "Well, then."', to: 'after2' },
    after2: { who: 'Sergeant Kerrow', text: 'I don\'t know how often I can say it, though. Be quick, if you can.' } } },
  visit_thrale: { start: [{ if: [after], node: 'after' }, { node: 'a' }], nodes: {
    a: { who: 'General Thrale', text: 'An empty city, Sir Kael. I have marched four hundred people for nine days to knock on a door, and there is nobody in. We are waiting. It is the thing that we are best at.' },
    after: { who: 'General Thrale', text: 'You heard it. It asked them to rise, and they were already standing. It was quite put out. Then it asked them whose they were. I did not like how long it took them to answer.' } } },
  visit_late_lamplighter: { start: [{ if: [{ flag: 'ln_lamps_seen' }], node: 'b' }, { node: 'a' }], nodes: { b: { who: 'the lamplighter', text: 'Sixteen of them? In a row? And nobody to trim the wicks? Well, that is a disgrace. You tell whoever it is that I know a lad.' }, a: { who: 'the lamplighter', text: 'I lit every one of them again last night. All the way up to the doors. I thought that you might like to be able to see where you had come from.' } } },
  visit_late_townswoman: { start: [{ if: [{ flag: 'ln_knight_down' }], node: 'b' }, { node: 'a' }], nodes: { b: { who: 'A woman with a cart', text: 'You have got stone dust all over you. Is it true that there is a hall down there with everybody in it? If you should see a man with a limp, who whistles, then tell him that I found the other shoe.' }, a: { who: 'A woman with a cart', text: 'They went by here at first light, eleven of them, with a basket. I said, "Where are you off to?" and the baker said, "Down." I gave them some spoons.' } } },
  visit_late_boy: { start: [{ node: 'a' }], nodes: { a: { who: 'The boy', text: 'I wanted to go down with them, and they said NO, and I said that I had been there BEFORE. They said that that was why. Is he still counting?' } } },
};
