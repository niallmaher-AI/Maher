/**
 * Chapter Eight: the quiet country. Places, quest, things to use, patrols and hints. The conversations are in quietTalk.ts, the
 * plan of the ground in world/QuietShape.ts, the rules of the puzzles in story/QuietPuzzles.ts, and the scenes in
 * story/QuietLife.ts and QuietFinale.ts.
 *
 * Kael is dead for the length of this chapter. It is part of the story and never the result of a lost fight, and he comes back.
 * What was agreed in Chapter Two (`m_choice`) decides what the middle of the chapter is about, and `debt` says how it was met:
 *   served, won, stood   when he had accepted the army, and his place among the dead fell due
 *   guest, paid_other    when he had refused it, and owed nothing
 */
import { ANNIS, DOORSTEP, EDDA, FERRY, FLOOR, GATE, LINE, LODGE, MUSTER, NORTH_LANDING, QX, RIVER, SOUTH_LANDING, SPACE, VOSS } from '../world/QuietShape';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';

export const QUIET_TITLE = 'The Roll of the Dead';
export const QUIET_START = { x: QX, y: 0, z: -57.5, yaw: 0 };
/** Hidden things, for the count at the end of the chapter. */
export const QUIET_FINDS = ['used_rd_edda_chest', 'used_rd_voss_chest', 'used_rd_annis_chest', 'used_rd_tree', 'used_rd_ferry_chest', 'used_rd_muster_chest', 'used_rd_satchel', 'used_rd_lodge_chest'];
export const QUIET_DECISIONS = ['ushers', 'collectors', 'unrelieved', 'wardens', 'rd_annis', 'debt', 'gatekeeper'];
/** Those who can say who he is when the Gatekeeper asks. Each of them takes one letter of his name out of the book again. */
export const VOUCHERS = ['rd_vouch_edda', 'rd_vouch_voss', 'rd_vouch_col', 'rd_vouch_annis'];

type Spot = readonly [number, number, number, number];
/** Where people stand: x, y, z and the way they face. */
export const EDDA_AT: Spot = [EDDA.x + 0.9, 0.06, EDDA.z - 0.4, 1.5], VOSS_AT: Spot = [VOSS.x - 0.8, 0.06, VOSS.z - 1.2, -1.5], ANNIS_AT: Spot = [ANNIS.x - 1.1, 0.06, ANNIS.z + 0.2, 1.5], COL_AT: Spot = [QX - 5, 0, 13.4, 2.6];
export const KERROW_AT: Spot = [QX - 7.6, 0, 27.4, 2.8], THRALE_AT: Spot = [QX + 11, 0, 27.6, 3.6], CORIN_AT: Spot = [QX + 6.5, 0, -25, -2], GATEKEEPER_AT: Spot = [QX, 0, 74.4, Math.PI];

export const QUIET_PLACES = [
  { id: 'rd_l_step', name: 'The Doorstep', x: QX, z: -56, radius: 8 }, { id: 'rd_l_village', name: 'The Quiet Village', x: QX, z: -30, radius: 9 }, { id: 'rd_l_edda', name: 'The End of the Lane', x: EDDA.x, z: EDDA.z, radius: 6.5 },
  { id: 'rd_l_voss', name: 'The Voss House', x: VOSS.x, z: VOSS.z, radius: 6.5 }, { id: 'rd_l_annis', name: 'The House with the Lamp', x: ANNIS.x, z: ANNIS.z, radius: 6.5 }, { id: 'rd_l_ferry', name: 'The Ferry Hut', x: FERRY.x, z: FERRY.z, radius: 6 },
  { id: 'rd_l_field', name: 'The Muster Field', x: QX, z: 24, radius: 9 }, { id: 'rd_l_muster', name: 'The Muster House', x: MUSTER.x, z: MUSTER.z, radius: 6.5 }, { id: 'rd_l_lodge', name: 'The Porter\'s Lodge', x: LODGE.x, z: LODGE.z, radius: 5.5 }, { id: 'rd_l_gate', name: 'The Gate', x: QX, z: 71, radius: 8 },
];

export const QUIET_QUEST: QuestStep[] = [
  { id: 'rd_wake', done: 'rd_arrived', objective: 'Get up', target: [QX, 0, -57], xp: 10 },
  { id: 'rd_ask', done: 'rd_edda_met', objective: 'Somebody is at home in the first house on the west side, at the end of the lane. Ask where this is', target: [EDDA_AT[0], 0, EDDA_AT[2]], xp: 30 },
  { id: 'rd_over', done: 'rd_crossed', objective: 'The gate is on the other side of the river. The boat takes you and one more, and three are waiting: see all of them over', target: [SOUTH_LANDING.x, 0, SOUTH_LANDING.z - 1.6], xp: 60 },
  { id: 'rd_report', done: 'rd_kerrow_met', objective: 'Sergeant Kerrow is on the muster field, with her book. She has been expecting you', target: [KERROW_AT[0], 0, KERROW_AT[2]], xp: 20 },
  { id: 'rd_rank', done: 'rd_line_done', objective: 'The front rank is in the wrong order, and she cannot call the roll until it is right. Her book in the muster house says who stands where', target: [LINE[2].x, 0, LINE[2].z - 2], xp: 60 },
  { id: 'rd_place', done: 'debt', objective: 'There is a space at the end of the rank, the width of one man. Speak to Sergeant Kerrow about it', target: [KERROW_AT[0], 0, KERROW_AT[2]], xp: 0 },
  { id: 'rd_gate', done: 'gate_fate', objective: 'The Gatekeeper has the roll, and your name must not be on it. Go to the gate, when you are ready', target: [FLOOR.x, 0, FLOOR.z], xp: 0 },
  { id: 'rd_home', done: 'chapter_eight_complete', objective: 'Follow {guide} back through the village, to the doorstep', target: [DOORSTEP.x, 0, DOORSTEP.z + 3], xp: 40 },
  { id: 'rd_free', done: 'never', objective: 'Nobody here will stop you now, whichever way you are going. The doorstep leads back to the quarry, and to everywhere else', xp: 0 },
];
export const QUIET_STORIES: SideStory[] = [
  { title: 'And no refunds', started: ['rd_voss_met'], done: 'rd_vouch_voss', finished: 'Anneke Voss knows what it said inside the ring.', steps: [{ text: 'Anneke Voss left her ring behind, and cannot remember what was written inside it. You may have read it. If not, she kept the receipt.' }] },
  { title: 'The lamp in the window', started: ['rd_lamp_seen'], done: 'rd_vouch_annis', finished: 'She knew you by your ears.', steps: [{ text: 'There is a lamp in one window, on the west side near the river, and it is the only thing in this country that is burning. Somebody in there is mending a net.' }] },
  { title: 'The first on the roll', started: ['rd_porter_heard'], done: 'rd_porter_name', finished: 'You know what the Gatekeeper was called.', steps: [{ text: 'The Gatekeeper has forgotten his own name. He wrote it down once, before anybody else\'s. Porters keep their old books in the lodge.' }] },
];

export const QUIET_PATROLS: PatrolDef[] = [
  { id: 'rd_ushers', level: 'surface', y: 0, members: ['gate_usher', 'gate_usher'], route: [[QX + 6, -37], [QX + 8, -29]], speed: 0.7, bark: '"This one is warm. Is it supposed to be warm?"', loot: [['potion', 1]], skipIf: 'gate_fate' },
  { id: 'rd_collectors', level: 'surface', y: 0, members: ['name_taker', 'gate_usher'], route: [[QX + 21, 14], [QX + 26, 26]], speed: 0.7, bark: '"Name? Name? Has anybody taken this one\'s name?"', loot: [['potion', 1]], skipIf: 'gate_fate' },
  { id: 'rd_unrelieved', level: 'surface', y: 0, members: ['unrelieved', 'unrelieved'], route: [[QX - 28, 30], [QX - 21, 42]], speed: 0.6, bark: '"Is that the relief? It is early. It is late. Which is it?"', loot: [['potion', 2]], skipIf: 'gate_fate' },
  { id: 'rd_wardens', level: 'surface', y: 0, members: ['gate_warden', 'name_taker'], route: [[QX - 11, 56], [QX - 3, 62]], speed: 0.6, bark: '"Nobody goes up to the gate unless he has been sent for."', loot: [['potion', 1]], skipIf: 'gate_fate' },
];

const accepted = { flag: 'm_choice', is: 'accept' };
export const QUIET_INTERACTIONS: InteractionDef[] = [
  { id: 'rd_step_look', at: [QX, 0, DOORSTEP.z + 1.8], radius: 2.2, prompt: 'Look back through the gap', repeat: true, if: [{ notFlag: 'gate_fate' }], thought: 'Daylight, and it does not come any further in than the step. There is a man lying on the floor of a quarry with people kneeling round him. He has my boots on.' },
  { id: 'rd_step_home', at: [QX, 0, DOORSTEP.z + 2], radius: 2.8, prompt: 'Go home', repeat: true, if: [{ flag: 'gate_fate' }, { notFlag: 'chapter_eight_complete' }], do: [{ run: 'rd_awake' }] },
  { id: 'rd_step_travel', at: [QX, 0, DOORSTEP.z + 2], radius: 2.6, prompt: 'Step over, and travel', repeat: true, if: [{ flag: 'chapter_eight_complete' }], do: [{ run: 'travel' }] },
  // --- The village ----------------------------------------------------------------------
  { id: 'rd_edda_chest', at: [EDDA.x + 1.6, 0, EDDA.z + 2.7], radius: 1.8, prompt: 'Open the linen chest', secret: true, do: [{ give: 'edda_lace' }, { gold: 60 }, { xp: 35 }], read: { title: 'Edda\'s linen chest', body: 'Lace, folded in blue paper. All of it is the same pattern: a badge with a crown on it, over and over again, in thread.\n\nOn the last sheet somebody has written: "For the front of her coat, when she is a captain. She will say that it is not regulation."' } },
  { id: 'rd_badge', at: [EDDA.x - 2.8, 0, EDDA.z - 0.6], radius: 1.7, prompt: 'Look at the frame on the wall', glint: true, repeat: true, read: { title: 'A tin badge, in a frame', body: 'It has been cut out of the lid of a box with a pair of scissors. IDONY MARSH, KNIGHT, AGED SIX.\n\nUnderneath, in better writing: "She has the other one. I am to salute when I come in."' } },
  { id: 'rd_voss_receipt', at: [VOSS.x + 0.1, 0, VOSS.z + 0.7], radius: 1.7, prompt: 'Look at the papers on the table', glint: true, repeat: true, do: [{ set: 'rd_receipt' }], read: { title: 'A receipt', body: 'ONE RING, BRASS, PLAIN.\nTo cutting words inside, by request of the groom:\n\n"J. TO A., AND NO REFUNDS."\n\nThe engraver would like it to be known that he asked twice.' } },
  { id: 'rd_voss_chest', at: [VOSS.x + 1.9, 0, VOSS.z + 2.6], radius: 1.8, prompt: 'Open the box at the foot of the beds', secret: true, do: [{ give: 'no_refunds_ring' }, { xp: 35 }], read: { title: 'His side', body: 'One of everything that you would need for a long journey, folded by a man who does not know how to fold.\n\nAnd a ring, the pair of hers, on a piece of string. "In case she comes without. She will. She takes it off to do the washing."' } },
  { id: 'rd_tree', at: [QX - 26.9, 0, -26], radius: 1.8, prompt: 'Feel inside the hollow tree', secret: true, do: [{ gold: 80 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'In the hollow of a white tree', body: 'In Harrowmere there is a tree with a hollow in it just here. You remember it. The children used to leave things.\n\nThey still do.' } },
  { id: 'rd_annis_chest', at: [ANNIS.x - 1.9, 0, ANNIS.z + 2.6], radius: 1.8, prompt: 'Open the sea-chest', secret: true, do: [{ give: 'lamp_pommel' }, { xp: 40 }], read: { title: 'A sea-chest', body: 'A lamp-glass, no bigger than a hen\'s egg, with a light in it that nobody has lit.\n\n"I put one in the window every night after they took him. I got through a good many. This is the one that would not go out. I do not know who it is burning for now, but he is welcome to it."' } },
  { id: 'rd_cradle', at: [ANNIS.x - 2, 0, ANNIS.z - 1.8], radius: 1.6, prompt: 'Look at the cradle', glint: true, repeat: true, do: [{ set: 'rd_lamp_seen' }], read: { title: 'A cradle, made out of a boat', body: 'It is the front end of a very small boat, sawn off and turned round. There is a hole in the side that has been mended with a cork.\n\nCut into the wood where only the baby could have read it: MINNOW.' } },
  { id: 'rd_fares', at: [FERRY.x + 0.9, 0, FERRY.z - 1.5], radius: 1.7, prompt: 'Read the book of fares', glint: true, repeat: true, do: [{ set: 'rd_boat_read' }], read: { title: 'Fares, and rules for the boat', body: 'Everybody goes over once. Nobody is charged.\n\nTHE BOAT WILL TAKE THE ONE WHO ROWS, AND ONE OTHER.\nDo not leave the dog with the sheep. It cannot help itself.\nDo not leave the sheep with the barley. It cannot help itself either.\nThings may be brought BACK. People forget that.' } },
  { id: 'rd_ferry_chest', at: [FERRY.x - 1.3, 0, FERRY.z + 2.2], radius: 1.8, prompt: 'Open the box behind the door', secret: true, do: [{ give: 'ferry_bell' }, { gold: 40 }, { xp: 35 }], read: { title: 'Behind the door', body: 'Lost property. One left shoe. Eleven hats. A small brass bell, with a card tied to it.\n\n"Ring for the boat. It will come. It has always come. It is only that nobody on this side has ever wanted to go back."' } },
  // --- The field --------------------------------------------------------------------------
  { id: 'rd_book', at: [MUSTER.x - 0.6, 0, MUSTER.z], radius: 1.9, prompt: 'Read the Sergeant\'s book', glint: true, repeat: true, do: [{ set: 'rd_rules_read' }], read: { title: 'THE FRONT RANK, and how they stand', body: 'From the left, as you face them.\n\nANSEL stands at one end of the rank. He needs the room for his drum.\nFERRIS is deaf, and so it is Ferris who stands next to Ansel.\nDUNN stands on the left of Ferris, touching, or neither of them will settle.\nHOBB is never put at an end. He wanders off.\nNELL will stand wherever she is put, and will tell you what she thinks of it.\n\nThere is a place after the end that I do not call. M.K.' } },
  { id: 'rd_muster_chest', at: [MUSTER.x - 1.9, 0, MUSTER.z + 3.6], radius: 1.9, prompt: 'Open the box marked FRONT RANK, SPARE', secret: true, do: [{ give: 'front_rank_plate' }, { xp: 50 }], read: { title: 'FRONT RANK, SPARE', body: 'A breastplate and shoulders in white steel. It has been polished every day for thirty years by people with nothing else to do.\n\n"To be issued to the next man in. Do not let him sign for it until he has been told what he is signing."\n\nEquip it from the inventory ({inventory}).' } },
  { id: 'rd_satchel', at: [QX + 28.6, 0, 41], radius: 1.8, prompt: 'Look in the satchel under the tree', secret: true, do: [{ gold: 90 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'A messenger\'s satchel', body: 'One letter, never opened, for the officer commanding at Cairnhold. It is dated the third of November.\n\n"DO NOT CUT THE BRIDGE. Relief is one day behind me. Ride to meet them if you can."\n\nHe very nearly got there. You put it back where he can find it.' } },
  { id: 'rd_space', at: [SPACE.x, 0, SPACE.z - 1.2], radius: 1.7, prompt: 'Look at the empty place', repeat: true, if: [{ notFlag: 'debt' }], thought: 'A round white stone, let into the grass, and worn in the middle. Nobody is standing on it. Everybody else in the field is standing as though somebody were.' },
  // --- The gate --------------------------------------------------------------------------------
  { id: 'rd_lodge_books', at: [LODGE.x + 0.9, 0, LODGE.z - 2.5], radius: 1.8, prompt: 'Look through the old books', glint: true, repeat: true, do: [{ set: 'rd_porter_name' }], read: { title: 'The first book', body: 'You go down through the pile, and the writing gets larger and rounder, until there is only one book left, and only one line on the first page.\n\n"1. TOBIT. Porter. There was nobody to let him in, so he held the door for the next one, and then there was another behind her."\n\nThe second line says: "2. A lady with a baby. I did not like to ask."' } },
  { id: 'rd_lodge_chest', at: [LODGE.x + 1.8, 0, LODGE.z + 2.2], radius: 1.8, prompt: 'Open the porter\'s box', secret: true, do: [{ give: 'two_keys_guard' }, { xp: 45 }], read: { title: 'The porter\'s box', body: 'Two long black keys, crossed, and welded where they meet to make a guard for a sword.\n\n"One is for the gate and one is for the doorstep. I have not needed either. Nobody has asked to go out."' } },
  { id: 'rd_challenge', at: [QX, 0, 72.6], radius: 2.8, prompt: 'Speak to the Gatekeeper', repeat: true, if: [{ notFlag: 'gate_fate' }], needs: [{ flag: 'debt' }], refuse: '"You are wanted on the field," says the Gatekeeper, without looking up. "Settle with them, and then come and see me."', do: [{ run: 'rd_gate' }] },
  { id: 'rd_gate_look', at: [QX, 0, GATE.z - 1.8], radius: 2.2, prompt: 'Look at the gate', repeat: true, if: [{ flag: 'gate_fate' }], thought: 'There is no handle on this side. There is no keyhole. There is a very small worn place, at about the height of my shoulder, where people have knocked.' },
];

export const QUIET_TRIGGERS: TriggerDef[] = [
  { id: 'rd_intro', at: [QX, 0, -57.5], radius: 6, if: [{ notFlag: 'rd_arrived' }], do: [{ run: 'rd_opening' }] },
  { id: 'rd_see_village', at: [QX, 0, -43], radius: 5, if: [{ notFlag: 'gate_fate' }], thought: 'It is Harrowmere. It is Harrowmere with all of its roofs on. There is no wind, and no birds, and nothing smells of anything.' },
  { id: 'rd_see_lamp', at: [ANNIS.x + 7, 0, ANNIS.z], radius: 7, if: [{ notFlag: 'gate_fate' }], do: [{ set: 'rd_lamp_seen' }], thought: 'There is a lamp lit in that window. That house does not belong in this village. I know whose it is. I have not been inside it since I was nine.' },
  { id: 'rd_see_river', at: [QX, 0, RIVER.south - 3], radius: 5, if: [{ notFlag: 'rd_crossed' }], thought: 'A river, and it makes no noise at all. There is a boat, and a dog, and a sheep, and two sacks of barley. They all look at me as if I were late.' },
  { id: 'rd_see_field', at: [QX, 0, 19], radius: 6, if: [{ notFlag: 'gate_fate' }], thought: 'The whole garrison of Cairnhold, in ranks. I saw them march out of the mountain. This is where they are standing while they do it.' },
  { id: 'rd_see_space', at: [SPACE.x, 0, SPACE.z - 3], radius: 4, if: [accepted, { notFlag: 'debt' }], thought: 'There is a place at the end of the front rank, the width of one man. I have seen it before. It was beside me, on the road out of Cairnhold.' },
  { id: 'rd_see_gate', at: [QX, 0, 54], radius: 5, if: [{ notFlag: 'gate_fate' }], do: [{ set: 'rd_porter_heard' }], thought: 'There is a very tall man in front of the gate, writing. He writes a name, and says it over, and writes the next. Every so often he goes back to the top of the page, and looks for something, and does not find it.' },
];

/** What the swords say when Kael listens beside a puzzle: a small hint, a plainer one, and then the next step. */
export const QUIET_HINTS = {
  boat: { small: 'Solara: "Which of the three could you leave with either of the others? None of them? Then which one could you take first?"', plain: 'Umbra: "The sheep is the trouble, so the sheep goes over first. And you may bring somebody back again. That is what everybody forgets."' },
  rank: { small: 'Umbra: "She has written down where they belong. It is in the long house, on the west side of the field. Read it before you begin pushing people about."', plain: 'Solara: "Begin at the end, with the drum. Ansel, and then Ferris beside him, and Dunn on the other side of Ferris. That only leaves two."' },
};
export { NORTH_LANDING };
