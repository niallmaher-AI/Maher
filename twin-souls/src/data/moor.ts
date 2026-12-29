/**
 * Chapter Seven: the high moor, and the quarry where the swords were made. Places, quest, things to use, patrols and hints. The
 * conversations are in moorTalk.ts, the plan of the ground in world/MoorShape.ts, the rules of the puzzles in
 * story/MoorPuzzles.ts, and the scenes in story/MoorLife.ts and MoorFinale.ts.
 *
 * Everything here has to work whichever sword has gone. Where the two differ, `sword_left` says which one it was.
 */
import { CROOK, DINNERS, LAST_SAW, SIGN } from './dressing';
import { BALANCE, BOTHY, CAIRN, FIRST_CUT, FOLD, GATE_Z, HOOTER, LODGE, MOSS, MX, PEAT, RING, SISTERS, SMITHY, TUSSOCKS, WAYHOUSE } from '../world/MoorShape';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';

export const MOOR_TITLE = 'One Sword';
export const MOOR_START = { x: MX, y: 0, z: -48.5, yaw: 0 };
/** Hidden things, for the count at the end of the chapter. */
export const MOOR_FINDS = ['used_mq_bothy_chest', 'used_mq_peat_chest', 'used_mq_fold', 'used_mq_sisters', 'used_mq_way_chest', 'used_mq_smith_chest', 'used_mq_lodge_chest', 'used_mq_sledge'];
export const MOOR_DECISIONS = ['seekers', 'drovers', 'serjeant', 'quarrymen', 'mq_owned', 'mq_together', 'smith'];

/**
 * What Kael can find out here that might matter to her. In the last fight each of them stops one of her blows, and takes some of the
 * weight out of the rest. She is angry with him, so having thought about it on the way counts for a good deal.
 */
export const REASONS = ['mq_gift_warm', 'mq_gift_made', 'mq_gift_word', 'mq_gift_mate', 'mq_owned'];

/** Where people stand: x, y, z and the way they face. */
export const HESPER_ON_MOOR = [MX + 2, 0, -44, 3.5] as const, GRAN_AT = [BOTHY.x + 1.2, 0.06, BOTHY.z + 1.2, 1.2] as const, SMITH_AT = [SMITHY.x - 1.7, 0.06, SMITHY.z - 0.4, 1.7] as const, SMITH_AFTER = [MX - 4, 0, 76, 2.2] as const;
export const IDLE_ON_MOOR = { idony: [MX - 3.4, 0, -41, 0.5], corin: [MX + 4.4, 0, -40, -0.5] } as const;

export const MOOR_PLACES = [
  { id: 'mq_l_road', name: 'The Drove Road', x: MX, z: -44, radius: 9 }, { id: 'mq_l_bothy', name: 'The Bothy', x: BOTHY.x, z: BOTHY.z, radius: 7 }, { id: 'mq_l_fold', name: 'The Fold', x: FOLD.x, z: FOLD.z, radius: 6 },
  { id: 'mq_l_peat', name: 'The Peat House', x: PEAT.x, z: PEAT.z, radius: 7 }, { id: 'mq_l_moss', name: 'The Moss', x: MX, z: -2, radius: 8 }, { id: 'mq_l_sisters', name: 'The Sisters', x: SISTERS.x, z: SISTERS.z, radius: 7 },
  { id: 'mq_l_way', name: 'The Wayhouse', x: WAYHOUSE.x, z: WAYHOUSE.z, radius: 7 }, { id: 'mq_l_gate', name: 'The Quarry Gate', x: MX, z: 44, radius: 6 }, { id: 'mq_l_smithy', name: 'The Smith\'s House', x: SMITHY.x, z: SMITHY.z, radius: 7 },
  { id: 'mq_l_lodge', name: 'The Lodge', x: LODGE.x, z: LODGE.z, radius: 7 }, { id: 'mq_l_cut', name: 'The First Cut', x: MX, z: 92, radius: 9 },
];

export const MOOR_QUEST: QuestStep[] = [
  { id: 'mq_walk', done: 'mq_arrived', objective: 'Walk up on to the moor', target: [MX, 0, -44], xp: 10 },
  { id: 'mq_ask', done: 'mq_gran_met', objective: 'There is smoke from the bothy, on the west side of the road. Ask whether anybody has gone by', target: [GRAN_AT[0], 0, GRAN_AT[2]], xp: 25 },
  { id: 'mq_over', done: 'mq_crossed', objective: 'She went north, over the Moss. Gold, and then purple, and then white, and then gold again: find the tussocks that will hold', target: [MX - 3.6, 0, MOSS.minZ - 1.4], xp: 50 },
  { id: 'mq_pans', done: 'mq_gate_open', objective: 'The quarry gate is held shut by a balance. Make the two pans hang level', target: [BALANCE.x, 0, BALANCE.z - 1], xp: 50 },
  { id: 'mq_ask_smith', done: 'mq_bead', objective: 'Somebody is sitting beside a cold forge, on the west side of the quarry', target: [SMITH_AT[0], 0, SMITH_AT[2]], xp: 30 },
  { id: 'mq_call', done: 'sister_home', objective: 'Take the bead of stone to the First Cut, at the north end of the quarry. You will have only what you have found for her, and what you have to say', target: [MX, 0, 92], xp: 0 },
  { id: 'mq_last', done: 'chapter_seven_complete', objective: 'The smith has come out of his house. Speak to him', target: [SMITH_AFTER[0], 0, SMITH_AFTER[2]], xp: 40 },
  { id: 'mq_free', done: 'never', objective: 'There are two of them again. The moor is yours to walk about on, and Hesper\'s cart will take you back to the places you know', xp: 0 },
];
export const MOOR_STORIES: SideStory[] = [
  { title: 'One hundred and one', started: ['mq_drovers_seen'], done: 'mq_counted', finished: 'The drovers have the right number. It was the dog.', steps: [{ flag: 'mq_stick', text: 'You have the drovers\' own counting stick. Speak to the two on the high moor, and tell them what it says.' }, { text: 'Two dead drovers on the high moor are one sheep short, and have been for a long time. Somebody may have kept their tally, in the wayhouse on the east side.' }] },
  { title: 'The end of the shift', started: ['mq_quarrymen_seen'], done: 'mq_shift_over', finished: 'The quarrymen have knocked off. They had been waiting for somebody to say so.', steps: [{ flag: 'mq_rope', text: 'You have a rope for the quarry bell. It hangs from a post beside the lodge.' }, { text: 'The dead in the quarry are still at work, because the bell has never been rung. It has no rope. Quarrymen keep things in their lodge, on the east side.' }] },
];

export const MOOR_PATROLS: PatrolDef[] = [
  { id: 'mq_seekers', level: 'surface', y: 0, members: ['kings_seeker', 'kings_seeker'], route: [[MX + 6, -34], [MX + 20, -33]], speed: 0.8, bark: '"It came down round here. It was as bright as a house on fire."', loot: [['potion', 1]] },
  { id: 'mq_drovers', level: 'surface', y: 0, members: ['lost_drover', 'lost_drover'], route: [[MX - 23, 14], [MX - 6, 16]], speed: 0.7, bark: '"Ninety-nine. A hundred. No. No, begin again."', loot: [['potion', 1]], skipIf: 'mq_counted' },
  { id: 'mq_serjeant', level: 'surface', y: 0, members: ['seeker_serjeant', 'kings_seeker'], route: [[MX + 9, 33], [MX + 20, 38]], speed: 0.8, bark: '"Nobody goes up to that gate. Not even us, and I have asked."', loot: [['potion', 2]] },
  { id: 'mq_quarrymen', level: 'surface', y: 0, members: ['dead_quarryman', 'dead_quarryman'], route: [[MX + 2, 63], [MX + 7, 75]], speed: 0.6, bark: '"Is that the bell? It was not the bell. Carry on."', loot: [['potion', 1]], skipIf: 'mq_shift_over' },
];

const gone = (is: 'solara' | 'umbra') => ({ flag: 'sword_left', is });
export const MOOR_INTERACTIONS: InteractionDef[] = [
  { id: 'mq_cart', at: [CAIRN.x, 0, CAIRN.z], radius: 2.8, prompt: 'Get up on Hesper\'s cart, and travel', repeat: true, if: [{ flag: 'mq_arrived' }], do: [{ run: 'travel' }] },
  // --- South of the Moss --------------------------------------------------------------
  { id: 'mq_stone', at: [MX - 2.6, 0, MOSS.minZ - 2.6], radius: 2, prompt: 'Read the stone at the edge of the Moss', glint: true, repeat: true, do: [{ set: 'mq_rhyme' }], read: { title: 'A stone, leaning', body: 'GOLD for the morning,\nPURPLE for noon,\nWHITE for the evening,\nand gold again soon.\n\nOne at a time, and never aslant.\nThe Moss will bear those that it likes.\nThe others it can\'t.\n\n(Gold is gorse. Purple is heather. White is bog-cotton. Start from this side on a gold one.)' } },
  { id: 'mq_bothy_chest', at: [BOTHY.x - 1.6, 0, BOTHY.z + 2.6], radius: 1.8, prompt: 'Open the blanket chest', secret: true, do: [{ give: 'drovers_bell' }, { gold: 24 }, { xp: 35 }], read: { title: 'Gran\'s blanket chest', body: 'Blankets, and under the blankets a sheep bell, with the tongue tied up in a rag so that it will not ring by mistake.\n\n"Old Margery\'s. She always came home by herself. If you are holding this, I expect that you are a long way from yours."' } },
  { id: 'mq_bothy_wall', at: [BOTHY.x - 2.6, 0, BOTHY.z - 1.8], radius: 1.6, prompt: 'Look at the marks on the wall', glint: true, repeat: true, read: { title: 'Marks on the bothy wall', body: 'A child\'s height, in chalk, once a year. HESPER, five. HESPER, six. HESPER, seven, WITH HER BOOTS ON, WHICH IS CHEATING.\n\nThe last is at your shoulder, and says: HESPER, TOO BIG. COME ANYWAY.' } },
  { id: 'mq_fold', at: [FOLD.x - 2.2, 0, FOLD.z + 1.4], radius: 1.8, prompt: 'Feel along the top of the wall', secret: true, do: [{ gold: 55 }, { give: 'potion' }, { xp: 25 }], read: { title: 'Behind a loose stone', body: 'A purse, and a scrap of slate.\n\n"For whoever mends this wall. It has wanted doing since my father\'s day. If you have only found the money, and not mended the wall, then I hope that you feel it."\n\nYou put the stone back. It seems to be the least that you can do. It does look better.' } },
  { id: 'mq_peat_chest', at: [PEAT.x + 1.2, 0, PEAT.z + 2.8], radius: 1.8, prompt: 'Open the cutter\'s box', secret: true, do: [{ give: 'gorse_pommel' }, { xp: 40 }], read: { title: 'The peat-cutter\'s box', body: 'Amber, the size of an egg, with a sprig of gorse inside it in full flower.\n\n"Nine feet down. It must have been there since before there were people. It was still yellow. I sat and looked at it until it was too dark to dig, and I have not told the others, because they would only want to know what it is for."' } },
  { id: 'mq_peat_wall', at: [PEAT.x - 2.4, 0, PEAT.z - 1.6], radius: 1.7, prompt: 'Read the slate by the door', glint: true, repeat: true, read: { title: 'Peat-cutters\' rules', body: 'ONE. Nobody cuts alone.\nTWO. If you find a person, stop, and take off your hat, and fetch the others. Do it whether they have been there for a week or for a thousand years.\nTHREE. If you hear somebody calling you from the Moss, it is a snipe.\nFOUR. It is NEARLY always a snipe.' } },
  // Small things to look at. None of them is needed for anything.
  { id: 'mq_look_crook', at: [CROOK.x + 0.7, 0, CROOK.z], radius: 1.6, prompt: 'Look at the crook', repeat: true, thought: 'It has been mended four times, in four kinds of wood. By now there cannot be much left of the first one. She still calls it her mother\'s.' },
  { id: 'mq_look_sign', at: [SIGN.x - 0.8, 0, SIGN.z - 0.8], radius: 1.8, prompt: 'Read the signpost', glint: true, repeat: true, read: { title: 'A signpost', body: 'One arm says QUARRY, and points north.\n\nThe other says HOME, and points south. Under it, small, and cut a good deal later: "If you still have one. If not, the bothy. Knock."' } },
  // --- The high moor --------------------------------------------------------------------
  { id: 'mq_sisters', at: [SISTERS.x + 0.4, 0, SISTERS.z + 2.4], radius: 1.9, prompt: 'Look behind the two stones', secret: true, do: [{ give: 'potion', count: 2 }, { gold: 40 }, { xp: 25 }], read: { title: 'Behind the Sisters', body: 'There is a hollow where the two stones lean together, and people have been leaving things in it. Pennies. A thimble. A pair of eyeglasses. Half a biscuit, quite recent.\n\nOne has a label on it. "We have not spoken since Easter. I do not know how to begin. I thought that perhaps you two did."' } },
  { id: 'mq_mate', at: [SISTERS.x + 1, 0, SISTERS.z - 2], radius: 2.2, prompt: 'Sit down between the Sisters, and listen', repeat: true, if: [{ notFlag: 'sister_home' }, { notFlag: 'mq_gift_mate' }], do: [{ run: 'mq_mate' }] },
  { id: 'mq_way_chest', at: [WAYHOUSE.x + 2.6, 0, WAYHOUSE.z + 2.4], radius: 1.8, prompt: 'Open the box under the bench', secret: true, do: [{ give: 'whinstone_guard' }, { xp: 40 }], read: { title: 'Left at the wayhouse', body: 'A crossguard, chipped out of black stone by somebody with a great deal of patience. The two arms do not match. One of them is a wing, and the other is a hand.\n\n"I found the stone below the quarry. It does not get warm. I made it to keep, and then I found that I did not like to be in a room with it by myself. It is good work, though. It ought to have somebody."' } },
  { id: 'mq_tally', at: [WAYHOUSE.x - 1.4, 0, WAYHOUSE.z - 2.4], radius: 1.8, prompt: 'Take the counting stick', glint: true, if: [{ notFlag: 'mq_stick' }], do: [{ set: 'mq_stick' }, { xp: 15 }], read: { title: 'A counting stick', body: 'A hazel rod with a hundred notches in it, in fives. Beside the last one, somebody has cut a very small dog.\n\n"ONE HUNDRED, AND TIP. Will is not to count Tip. He always counts Tip."' } },
  { id: 'mq_way_book', at: [WAYHOUSE.x - 2.6, 0, WAYHOUSE.z + 1.4], radius: 1.7, prompt: 'Read the wayhouse book', glint: true, repeat: true, read: { title: 'The wayhouse book', body: 'WHO CAME BY, AND WHAT THEY LEFT.\n\nTwo drovers. Left a stick.\nA priest. Left a sermon. It is propping up the bench.\nA man with two long bundles, before my grandfather\'s time, and his before him. It has always been the first line in the book. He would not sit down. He asked for some water, and he gave some to the bundles.\n\nUnder that nobody has ever put what he left.' } },
  { id: 'mq_plate', at: [BALANCE.x, 0, BALANCE.z - 1.6], radius: 2, prompt: 'Read the plate on the balance', glint: true, repeat: true, if: [{ notFlag: 'mq_gate_open' }], do: [{ set: 'mq_plate_read' }], read: { title: 'THE GATE HANGS ON THIS', body: 'The block in the near pan weighs ELEVEN.\nThe three on the grass weigh NINE, and THREE, and ONE.\n\nMAKE THEM LEVEL. Either pan will do for any of them. A thing can be put on the same side as the block, too, if it helps. People forget that.\n\nI made this so that nobody should come in here who was only strong.' } },
  // --- The quarry --------------------------------------------------------------------------
  { id: 'mq_look_dinners', at: [DINNERS.x - 0.9, 0, DINNERS.z], radius: 1.7, prompt: 'Look at the dinners', repeat: true, thought: 'Five cloths, knotted at the top, and five tin mugs, in a row in the sun. They were put down here so as to be warm by noon. It has been noon a great many times.' },
  { id: 'mq_look_saw', at: [LAST_SAW.x + 1.2, 0, LAST_SAW.z - 1], radius: 1.8, prompt: 'Look at the saw', repeat: true, thought: 'The cut stops a hand\'s breadth from the end. It would have been five more minutes. Somebody has left his mittens on the block, folded, the way you do when you are coming back.' },
  { id: 'mq_boots', at: [SMITHY.x + 1.4, 0, SMITHY.z - 2.7], radius: 1.8, prompt: 'Look at what is on the shelf', glint: true, if: [gone('umbra')], do: [{ give: 'moth_boots' }, { set: 'mq_gift_made' }, { xp: 25 }], read: { title: 'A pair of boots', body: 'They are small, and black, and beautifully made, and they have never been worn. There is a label tied to the laces.\n\n"FOR MOTH. She came up here barefoot. She said that she would not need any, where she was going. I made them all the same, that night, after they had both gone to sleep, and in the morning I had not got the face to give them to her."' } },
  { id: 'mq_ribbon', at: [SMITHY.x + 1.4, 0, SMITHY.z - 2.7], radius: 1.8, prompt: 'Look at what is on the shelf', glint: true, if: [gone('solara')], do: [{ give: 'sunny_ribbon' }, { set: 'mq_gift_made' }, { xp: 25 }], read: { title: 'A yellow ribbon', body: 'It is folded in paper. There are some long fair hairs still in the knot.\n\n"SUNNY\'S. She took it off so that it should not get burned. She asked me to look after it, and said that she would be back for it. She winked at me. She was being brave for the other one, and she had nobody to be brave for her, and I ought to have said so."' } },
  { id: 'mq_smith_chest', at: [SMITHY.x - 3, 0, SMITHY.z + 2.2], radius: 1.8, prompt: 'Open the smith\'s chest', secret: true, do: [{ give: 'masons_ring' }, { gold: 45 }, { xp: 35 }], read: { title: 'The smith\'s chest', body: 'An apron. A ring with a square and a line on it. Forty-five gold in very old money, in a bag marked FOR THE SWORDS, FROM THE CITY.\n\nIt has never been opened. Beside it lies a note that he must have written to send back with it, and then not sent.\n\n"I can not take this. Please ask somebody else to take this."' } },
  { id: 'mq_lodge_chest', at: [LODGE.x + 1.6, 0, LODGE.z - 2.8], radius: 1.9, prompt: 'Open the foreman\'s locker', secret: true, do: [{ give: 'quarry_harness' }, { xp: 50 }], read: { title: 'The foreman\'s locker', body: 'Plates of slate-coloured steel, laid over one another like a roof, with a hammer cut in the breast. It weighs less than it ought to.\n\n"For the face, in winter, when it sheds. It will turn a stone the size of a sheep. I would rather that it did not have to. Sign for it.\n\nPS. Whoever keeps signing for it as THE KING, I will find you."\n\nEquip it from the inventory ({inventory}).' } },
  { id: 'mq_rope_take', at: [LODGE.x - 1.6, 0, LODGE.z + 2.6], radius: 1.8, prompt: 'Take the bell-rope', glint: true, if: [{ notFlag: 'mq_rope' }], do: [{ set: 'mq_rope' }, { xp: 15 }], read: { title: 'A rope, on a hook', body: 'It is new. That is to say that it was new once. There is a card on it.\n\n"For the bell, when somebody has the time. The old one went on the day that the King\'s children came up. The foreman says that we are to stop when it rings, as usual."' } },
  { id: 'mq_hooter', at: [HOOTER.x, 0, HOOTER.z - 0.8], radius: 2, prompt: 'Hang the rope, and ring the bell', if: [{ flag: 'mq_rope' }, { notFlag: 'mq_shift_over' }], do: [{ run: 'mq_bell' }] },
  { id: 'mq_hooter_look', at: [HOOTER.x, 0, HOOTER.z - 0.8], radius: 2, prompt: 'Look at the bell', repeat: true, if: [{ notFlag: 'mq_rope' }], thought: 'A good bell, green all over, on a post twice my height. There is a ring for a rope to go through, and no rope.' },
  { id: 'mq_sledge', at: [MX + 19.4, 0, 84], radius: 1.9, prompt: 'Look under the stone-sledge', secret: true, do: [{ gold: 70 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'Under the sledge', body: 'Dinner money, in a tin. Forty men put a coin in it every week, for somebody who had been hurt. The name on the lid has been changed eleven times.\n\nThe last one says: "FOR THE SMITH. He has gone and shut himself up. Leave it on his step. Do not knock."' } },
  { id: 'mq_cut_look', at: [MX, 0, FIRST_CUT.z - 3], radius: 2.4, prompt: 'Look into the First Cut', repeat: true, if: [{ notFlag: 'mq_bead' }], thought: 'Two long gaps in the rock, side by side, each about the height of a girl. It is very black in there. Somebody has been here lately, and has sat down for a while, and has gone further in.' },
  { id: 'mq_call_her', at: [MX, 0, FIRST_CUT.z - 3], radius: 2.6, prompt: 'Hold out the bead, and call her', repeat: true, if: [{ flag: 'mq_bead' }, { notFlag: 'sister_home' }], do: [{ run: 'mq_duel' }] },
  // After Chapter Eight he is back on the moor, as a visitor, and this is where he goes on from there.
  { id: 'set_out_ostrey', at: [MX - 3.4, 0, -46.5], radius: 2.2, prompt: 'Set out for Ostrey', repeat: true, if: [{ flag: 'chapter_eight_complete' }, { notFlag: 'fk_arrived' }], do: [{ run: 'set_out' }] },
  { id: 'mq_cut_after', at: [MX, 0, FIRST_CUT.z - 3], radius: 2.4, prompt: 'Look into the First Cut', repeat: true, if: [{ flag: 'chapter_seven_complete' }], do: [{ run: 'set_out' }] },
];

export const MOOR_TRIGGERS: TriggerDef[] = [
  { id: 'mq_intro', at: [MX, 0, -48], radius: 5, if: [{ notFlag: 'mq_arrived' }], do: [{ run: 'mq_opening' }] },
  { id: 'mq_out', at: [MX, 0, -32], radius: 6, if: [{ flag: 'mq_arrived' }], thought: 'Heather to the edge of the sky, and nothing on it taller than I am. I keep starting to say something, and then remembering that one of them is not there to disagree.' },
  { id: 'mq_moss_near', at: [MX, 0, MOSS.minZ - 3], radius: 5, if: [{ notFlag: 'mq_crossed' }], thought: 'It is as flat as a table, and it moves when I put my foot on it. There are tussocks right the way across: gorse, and heather, and white bog-cotton. There is a stone with writing on it.' },
  { id: 'mq_see_drovers', at: [MX - 14, 0, 16], radius: 12, if: [{ notFlag: 'mq_counted' }], do: [{ set: 'mq_drovers_seen' }] },
  { id: 'mq_see_sisters', at: [SISTERS.x, 0, SISTERS.z], radius: 7, thought: 'Two stones, leaning on one another. You could not take one away. I expect that somebody has tried.' },
  { id: 'mq_see_gate', at: [MX, 0, 41], radius: 5, if: [{ notFlag: 'mq_gate_open' }], thought: 'A gate made out of one slab. It hangs by a chain from a balance, on the left: a block of stone in one pan, and nothing in the other. Three loose weights are lying in the grass, on the right.' },
  { id: 'mq_see_quarry', at: [MX, 0, 58], radius: 5, if: [{ flag: 'mq_gate_open' }], do: [{ set: 'mq_quarrymen_seen' }], thought: 'It is a hole with straight sides, and it is colder than it was on the other side of the gate. There are half-made people standing all along the walls. No. They are only stone. They are only half made.' },
];

/** What the sword that has stayed says when Kael listens beside a puzzle: a small hint, a plainer one, and then the next step. {mate} is her name. */
export const MOOR_HINTS = {
  moss: { small: '{mate}: "There is a rhyme on that stone. People do not put a rhyme on a stone for no reason, right beside a bog."', plain: '{mate}: "Gold, purple, white, and gold again. Straight on, or to one side, and never from corner to corner. Begin on the first gold one from the left, or you will get nowhere."' },
  pans: { small: '{mate}: "Nine and three is twelve. That is one too many. What have you got that weighs one?"', plain: '{mate}: "Put the nine and the three in the far pan, against the block. Then make the block\'s side heavier by one."' },
};
export { GATE_Z, RING, TUSSOCKS };
