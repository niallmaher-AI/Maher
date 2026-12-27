/**
 * Chapter Five: the camp on the south road. Places, quest, things to use, patrols and hints. The conversations are in
 * campTalk.ts, the ground in world/CampShape.ts, the rules of the defence in story/CampDefence.ts, and the scenes in
 * story/CampLife.ts and CampFinale.ts.
 */
import { CHILD_BOOTS, SUPPER, TOY_ARMY, WALL_TOOLS } from './dressing';
import type { LookId } from '../player/PersonModel';
import type { Condition } from '../story/Script';
import { BARN, BOARD, CAMP, CART, FIRE, GAPS, HEALER, INN, IRON, KX, STAND_Z, STONE, TOLL, WALL_Z, WELL, type GapId } from '../world/CampShape';
import type { Circle, PileDef } from './buildAreas';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';
import type { Night } from '../story/CampDefence';

export const CAMP_TITLE = 'The Long Camp';
export const CAMP_START = { x: KX, y: 0, z: 59, yaw: Math.PI };
export const CAMP_FINDS = ['used_c_toll_chest', 'used_c_inn_chest', 'used_c_barn_chest', 'used_c_stone_chest', 'used_c_cairn', 'used_c_scarecrow', 'used_c_well', 'used_c_grave'];
export const CAMP_DECISIONS = ['wren', 'riders', 'orchard', 'settled', 'dead', 'nights', 'marshal'];

/** Who is in the camp, and where: x, y, z and the way they face. The great bell of Ostrey decides who came here, and who did not. */
export interface Camper { id: string; name: string; look: LookId; talk: string; at: readonly [number, number, number, number]; if?: Condition[] }
export const CAMPERS: Camper[] = [
  { id: 'maren', name: 'Maren', look: 'maren', talk: 'camp_maren', at: [HEALER.x + 5.4, 0, HEALER.z + 1.6, 1.4] },
  { id: 'hesper', name: 'Hesper', look: 'hesper', talk: 'camp_hesper', at: [KX - 9, 0, -11, 0.4] },
  { id: 'tam', name: 'Tam', look: 'tam', talk: 'camp_tam', at: [KX + 7.6, 0, -13.4, Math.PI] },
  { id: 'brannoc', name: 'Brannoc', look: 'brannoc', talk: 'camp_brannoc', at: [FIRE.x + 4.6, 0, FIRE.z + 4.4, -2.4] },
  { id: 'wren', name: 'Wren', look: 'wren', talk: 'camp_wren', at: [WELL.x + 1.9, 0, WELL.z + 0.6, -1.4] },
  { id: 'corin', name: 'Corin', look: 'corinSaved', talk: 'camp_corin', at: [BARN.x + 7, 0, BARN.z - 1, 1.4], if: [{ flag: 'corin_saved' }] },
  { id: 'baker', name: 'The baker', look: 'baker', talk: 'camp_baker', at: [INN.x - 5.6, 0, INN.z + 2, -1.6], if: [{ flag: 'ch3_bell', is: 'silent' }] },
  { id: 'townswoman', name: 'A woman with a cart', look: 'townswoman', talk: 'camp_townswoman', at: [INN.x - 6.4, 0, INN.z - 4.6, -1.2], if: [{ flag: 'ch3_bell', is: 'rung' }] },
  { id: 'boy', name: 'The boy', look: 'boy', talk: 'camp_boy', at: [INN.x - 7.4, 0, INN.z - 1.4, -1.8], if: [{ flag: 'boy_home' }] },
];
/** Some of the four thousand: look, x, z, the way they face, and whether they are down beside a fire or a tent. They do not talk. */
export const FOLK: readonly (readonly [LookId, number, number, number, boolean])[] = [
  ['camperOld', FIRE.x - 2.9, FIRE.z + 1, 1.9, true], ['camperMan', FIRE.x - 1.2, FIRE.z + 3, 2.8, true], ['camperChild', FIRE.x + 2.2, FIRE.z + 1.9, -2.3, true], ['camperWoman', FIRE.x + 1.1, FIRE.z - 3, -0.35, false],
  ['camperWoman', KX - 16.2, 20.4, 0.9, false], ['camperChild', KX - 15.2, 21.2, -2.2, false], ['camperMan', KX + 17.6, 27, -1.2, false], ['camperOld', KX + 18.4, 22, -0.6, true], ['camperMan', KX - 22, 33.4, 2.2, false],
  ['camperWoman', INN.x - 7.6, INN.z + 6.4, -1.9, false], ['camperMan', INN.x - 8.8, INN.z + 6, 1.3, false], ['camperChild', KX + 6.4, 39.4, -2.6, false],
];
/** Where Idony waits when she is neither beside Kael nor at a gap. */
export const IDONY_AT = [FIRE.x - 4.4, 0, FIRE.z - 3.6, 0.6] as const;
/** Where whoever leads the dead stands, once they have been let in or sent out to the field. */
export const LEADER_AT = { in: [KX + 4.6, 0, -9.6, 2.6], out: [KX + 3.4, 0, -26, 0] } as const;
/** Where somebody stands who has been asked to hold a gap. */
export const postAt = (gap: GapId, n: number): readonly [number, number, number, number] => { const g = GAPS.find((q) => q.id === gap)!; return [g.x - 5 + (n % 2) * 10 + Math.floor(n / 2) * (n % 2 ? -1.3 : 1.3), 0, -12.4, Math.PI]; };

export const CAMP_PLACES = [
  { id: 'lc_north', name: 'The North Road', x: KX, z: 56, radius: 9 }, { id: 'lc_toll', name: 'The Toll House', x: TOLL.x, z: TOLL.z, radius: 6 }, { id: 'lc_fire', name: 'The Long Fire', x: FIRE.x, z: FIRE.z, radius: 9 },
  { id: 'lc_healer', name: 'The Healer\'s House', x: HEALER.x, z: HEALER.z, radius: 7 }, { id: 'lc_barn', name: 'The Barn', x: BARN.x, z: BARN.z, radius: 7 }, { id: 'lc_inn', name: 'The Half Loaf', x: INN.x, z: INN.z, radius: 8 },
  { id: 'lc_west', name: 'The Mill Gap', x: KX - 26, z: WALL_Z, radius: 7 }, { id: 'lc_road', name: 'The Road Gap', x: KX, z: WALL_Z, radius: 7 }, { id: 'lc_east', name: 'The Orchard Gap', x: KX + 26, z: WALL_Z, radius: 7 },
  { id: 'lc_stone', name: 'The Shepherd\'s Stone', x: (STONE.minX + STONE.maxX) / 2, z: (STONE.minZ + STONE.maxZ) / 2, radius: 7 }, { id: 'lc_graves', name: 'The Empty Graves', x: KX + 36, z: -34, radius: 7 },
];

const wall: [number, number, number] = [KX, 0, WALL_Z + 4], fire: [number, number, number] = [IRON.x, 0, IRON.z];
export const CAMP_QUEST: QuestStep[] = [
  { id: 'c_in', done: 'c_arrived', objective: 'Go down the road into the camp', target: [KX, 0, 48], xp: 10 },
  { id: 'c_maren', done: 'c_maren_met', objective: 'Maren is here. Ask her what has happened, outside the healer\'s house', target: [HEALER.x + 5.4, 0, HEALER.z], xp: 20 },
  { id: 'c_hesper', done: 'c_hesper_met', objective: 'Hesper is looking at the old wall, south of the fire', target: [KX - 9, 0, -11], xp: 20 },
  { id: 'c_night_1', done: 'c_wave1', objective: 'Build across the three gaps in the wall ({build}). When you are ready, strike the iron beside the fire', target: wall, xp: 60 },
  { id: 'c_wren', done: 'c_wren_told', objective: 'Wren has been waiting to speak to you, beside the well', target: [WELL.x, 0, WELL.z], xp: 20 },
  { id: 'c_settle', done: 'camp_settled', objective: 'Nobody has slept. Read the board, take the bundles from the cart, and find each household the right pitch', target: [CART.x, 0, CART.z], xp: 40 },
  { id: 'c_night_2', done: 'c_wave2', objective: 'Mend the wall and make it stronger. Then strike the iron', target: wall, xp: 80 },
  { id: 'c_army', done: 'camp_dead', objective: 'There is a drum on the south road. Go to the road gap', target: [KX, 0, -13], xp: 40 },
  { id: 'c_night_3', done: 'c_wave3', objective: 'The last night. Make ready, and strike the iron', target: fire, xp: 100 },
  { id: 'c_dawn', done: 'marshal_fate', objective: 'There are torches on the north road. They are not the dead', target: [KX, 0, 50], xp: 0 },
  { id: 'c_end', done: 'chapter_five_complete', objective: 'Read the Marshal\'s orders', target: [KX, 0, 50], xp: 30 },
  { id: 'camp_free', done: 'never', objective: 'The camp has held. It is yours to walk about in, and the north road will take you back to the places you know', xp: 0 },
];
export const CAMP_STORIES: SideStory[] = [
  { title: 'The Shepherd\'s Stone', started: ['c_stone_seen'], done: 'used_c_stone_chest', finished: 'You stood where the shepherds stood, and wear what the last of them left.', steps: [{ text: 'There is a chest on the flat top of the Shepherd\'s Stone, in the west of the field. Nothing leads up to it, but ladders could.' }] },
  { title: 'Men who count tents', started: ['c_riders_seen'], done: 'c_riders_gone', finished: 'Nobody is counting the tents any more.', steps: [{ text: 'Two of the King\'s men are walking about in the field, east of the road, counting. Find out why, or stop them.' }] },
];

export const CAMP_PATROLS: PatrolDef[] = [
  { id: 'c_orchard', level: 'surface', y: 0, members: ['risen_walker', 'half_woken'], route: [[KX + 38, 5], [KX + 40, -8]], speed: 0.6, bark: '"I only want to sit down. Is this where we sit down?"', loot: [['potion', 1]] },
  { id: 'c_riders', level: 'surface', y: 0, members: ['marshals_man', 'marshals_man'], route: [[KX + 16, -30], [KX + 27, -34]], speed: 0.9, bark: '"He has seen us. Put the book away. Put it away!"', loot: [['potion', 2]], skipIf: 'c_wave3', beaten: 'c_riders_gone' },
];

export const CAMP_INTERACTIONS: InteractionDef[] = [
  { id: 'c_road_north', at: [KX, 0, CAMP.maxZ - 1], radius: 2.6, prompt: 'Take the north road, and travel', repeat: true, if: [{ flag: 'c_arrived' }], do: [{ run: 'travel' }] },
  { id: 'c_board', at: [BOARD.x, 0, BOARD.z - 0.9], radius: 1.9, prompt: 'Read the board', glint: true, repeat: true, do: [{ set: 'c_board_read' }], read: { title: 'WHO WANTS TO BE WHERE', body: 'There are five dry pitches in the row behind the fire. From the healer\'s house to the inn they are: BESIDE THE HEALER. BY THE WOOD-STACK. BESIDE THE FIRE. BY THE WELL. UNDER THE INN WALL.\n\nOAKES: beside the healer or beside the fire. The twins are three weeks old.\n\nPARDOE: anywhere. But he snores, and nobody with a baby will go next to him.\n\nLISLE: one end or the other. The goat wants a wall.\n\nGANNET: not next to the Lisles. We are not discussing it.\n\nWIDOW TUNNY: next to her sister Gannet, and beside the fire, for her legs.\n\nUnderneath, in another hand: "And then perhaps SOMEBODY will get some SLEEP."' } },
  // --- Houses ---------------------------------------------------------------------------------------------
  { id: 'c_toll_book', at: [TOLL.x + 1.6, 0, TOLL.z - 1.6], radius: 1.8, prompt: 'Read the toll book', glint: true, repeat: true, do: [{ set: 'clue_toll' }], read: { title: 'The toll book, south road', body: '"One cart, turnips, tuppence. One drover, forty sheep, fourpence. One bishop, nothing, he said."\n\nIt goes on like that for eleven years. Then, in the spring, in the same careful hand:\n\n"King\'s surveyors, six, with poles. Measuring the flat ground behind the wall. Asked what for. Said, four thousand. Asked, four thousand what. Did not say."\n\nThat was seven weeks before Harrowmere burned.' } },
  { id: 'c_toll_chest', at: [TOLL.x + 2, 0, TOLL.z + 2.4], radius: 1.8, prompt: 'Open the toll chest', secret: true, do: [{ give: 'beacon_pommel' }, { gold: 45 }, { xp: 30 }], read: { title: 'The toll chest', body: 'A great deal of tuppence. Under it, wrapped in a sock, is the little lamp that used to hang on the bar at night, so that nobody walked into it. It is burning.\n\nThe label says: LIT BY MY GRANDMOTHER. DO NOT ASK ME HOW IT WORKS.' } },
  { id: 'c_inn_bar', at: [INN.x + 1.2, 0, INN.z - 3], radius: 2, prompt: 'Read the slate behind the bar', glint: true, repeat: true, read: { title: 'The slate', body: 'THE HALF LOAF. Half way to Ostrey, and half the price.\n\nUnder that, a long list of names, each with a sum beside it. Every sum has been rubbed out.\n\nAt the bottom: "All square. Take what you need. Shut the door after you, it sticks. M. Garland, prop."' } },
  { id: 'c_inn_chest', at: [INN.x + 2.4, 0, INN.z + 4.9], radius: 1.9, prompt: 'Open the landlord\'s chest', secret: true, do: [{ give: 'potion', count: 2 }, { give: 'landlord_flask' }, { xp: 25 }], read: { title: 'The landlord\'s chest', body: 'Two bottles, a clean apron, and a silver flask. There is a card tied round its neck with string.\n\n"For whoever stays to the end. Every road has one. They never say so, and they never have a drink bought for them, so here it is."' } },
  { id: 'c_barn_chest', at: [BARN.x + 1.6, 0, BARN.z - 3.9], radius: 1.9, prompt: 'Look in the corn chest', secret: true, do: [{ give: 'timber', count: 12 }, { give: 'stone', count: 8 }, { xp: 20 }], read: { title: 'The corn chest', body: 'No corn. Somebody has been putting by good timber, sawn to length, and dressed stone, and has written on the lid in chalk:\n\nFOR THE WALL. ONE DAY.' } },
  { id: 'c_healer_shelf', at: [HEALER.x - 1.6, 0, HEALER.z - 1.8], radius: 1.8, prompt: 'Look at the bottles', repeat: true, thought: 'Maren has brought the whole shelf from Harrowmere, in order. There is a gap for the one that broke on the way, with a label on it, and nothing in it.' },
  // --- The camp and the field --------------------------------------------------------------------------------
  { id: 'c_well', at: [WELL.x - 1.5, 0, WELL.z], radius: 1.6, prompt: 'Pull up the bucket', secret: true, do: [{ gold: 38 }, { give: 'ration', count: 2 }, { xp: 15 }], read: { title: 'The bucket', body: 'It is heavier than water. Somebody has let down a purse and a parcel of bread, on a second rope, where the King\'s collectors would not think of looking.\n\nThere is a note. "If you are reading this, I hope that you are not a collector. If you are, I hope that you are hungry."' } },
  { id: 'c_stone_look', at: [KX - 39, 0, STONE.maxZ + 1.3], radius: 2.6, prompt: 'Look up at the stone', repeat: true, if: [{ notFlag: 'used_c_stone_chest' }], do: [{ set: 'c_stone_seen' }], thought: 'Twice my height and half as much again, and as sheer as a wall. There is a red rag on a stick up there, and the corner of a chest. Two ladders, one on top of the other, would do it ({build}).' },
  { id: 'c_stone_chest', at: [KX - 40.6, STONE.top, -38.4], radius: 1.9, prompt: 'Open the chest on the stone', secret: true, do: [{ give: 'wallwarden_harness' }, { xp: 40 }], read: { title: 'On the Shepherd\'s Stone', body: 'A harness, mail with iron plates over the shoulders, oiled and wrapped against the rain. With it is a sheep bell, and a letter that is mostly about sheep.\n\n"There was a warden of this wall once, and the harness went with the job. When they stopped paying for a warden I went on doing it, because the wall was still there. You can see all three gaps from up here. I have always thought that it wanted somebody."' } },
  { id: 'c_cairn', at: [KX + 9, 0, -34.2], radius: 1.8, prompt: 'Look behind the cairn', secret: true, do: [{ give: 'thorn_guard' }, { xp: 30 }], read: { title: 'Behind the cairn', body: 'A crossguard, in black iron, made like a twist of bramble. It has been pushed in between two stones, a long time ago, with some force.\n\nUmbra: "Somebody threw that away because it cut them. I like it very much."' } },
  { id: 'c_scarecrow', at: [KX + 21, 0, -27], radius: 1.8, prompt: 'Look in the scarecrow\'s pockets', secret: true, do: [{ gold: 22 }, { give: 'potion' }, { xp: 15 }], read: { title: 'The scarecrow\'s pockets', body: 'A bottle, some coins, and a list in a child\'s writing.\n\n"THINGS HE IS NOT SCARED OF: crows. rain. the dark. THINGS HE IS SCARED OF: nothing but he would like a friend."' } },
  { id: 'c_grave', at: [KX + 36.8, 0, -33.8], radius: 1.9, prompt: 'Read the smallest stone', secret: true, do: [{ xp: 25 }, { gold: 30 }], read: { title: 'The burying ground', body: 'Every one of these graves is open, and empty, and tidy. They have got up and put the turf back.\n\nThe smallest stone says: ANNIE GARLAND, AGED SIX. SHE LIKED TO BE UP EARLY.\n\nSomebody has left thirty coins on it, in three neat piles, and gone.' } },
  // --- Small things to look at. None of them is needed for anything ---------------------------------------
  { id: 'c_look_army', at: [TOY_ARMY.x, 0, TOY_ARMY.z], radius: 1.7, prompt: 'Look at the battle', repeat: true, thought: 'Sticks on one side, with red rags on them. Fir cones on the other. In the middle, one stick and one fir cone have been stood side by side, looking the same way.' },
  { id: 'c_look_supper', at: [SUPPER.x + 1.4, 0, SUPPER.z - 1.4], radius: 1.8, prompt: 'Look at the long table', repeat: true, thought: 'Nine people sleep in the tents behind it, and ten places have been laid. The tenth has clover in the bowl. Nobody has mentioned it, and nobody has sat there.' },
  { id: 'c_look_boots', at: [CHILD_BOOTS.x, 0, CHILD_BOOTS.z], radius: 1.6, prompt: 'Look at the boots', repeat: true, thought: 'Four pairs in a row, from the largest to the smallest. The smallest pair has been stuffed with straw at the toes, by somebody who expects her to grow.' },
  { id: 'c_look_tools', at: [WALL_TOOLS.x, 0, WALL_TOOLS.z + 1.3], radius: 1.8, prompt: 'Look at the tools', repeat: true, glint: true, read: { title: 'Chalked on the handles', body: 'BORROWED FROM T. GARLAND.\nBORROWED FROM T. GARLAND.\nBORROWED FROM T. GARLAND.\n\nAnd on the last spade, in another hand: "Keep them. I would sooner have the wall. T.G."' } },
  { id: 'c_orders_again', at: [KX + 2.6, 0, 49], radius: 2, prompt: 'Read the Marshal\'s orders again', repeat: true, if: [{ flag: 'chapter_five_complete' }], read: { title: 'The Marshal\'s orders', body: '@marshal_orders' } },
];

export const CAMP_TRIGGERS: TriggerDef[] = [
  { id: 'camp_intro', at: [KX, 0, 54], radius: 6, if: [{ notFlag: 'c_arrived' }], do: [{ run: 'camp_opening' }] },
  { id: 'c_smoke', at: [KX, 0, 30], radius: 7, if: [{ flag: 'c_arrived' }], thought: 'Four thousand people, and it is nearly quiet. They have been told that noise brings them. I do not think that it is the noise.' },
  { id: 'c_stone_near', at: [KX - 39, 0, -30], radius: 7, do: [{ set: 'c_stone_seen' }], thought: 'Solara: "Shepherds used to stand up there and count." Umbra: "Somebody has left something. There is a rag, and a corner of a box."' },
  { id: 'c_riders_near', at: [KX + 20, 0, -22], radius: 8, if: [{ notFlag: 'c_riders_gone' }, { notFlag: 'c_wave3' }], do: [{ set: 'c_riders_seen' }], thought: 'Two men in the King\'s red, walking up and down in a stubble field, and one of them is writing something down.' },
  { id: 'c_drum', at: [KX, 0, -12], radius: 6, if: [{ flag: 'c_wave2' }, { notFlag: 'camp_dead' }], do: [{ run: 'camp_army' }] },
  { id: 'c_marshal', at: [KX, 0, 45], radius: 8, if: [{ flag: 'c_wave3' }, { notFlag: 'chapter_five_complete' }], do: [{ run: 'camp_marshal' }] },
];

export const CAMP_HINTS = {
  pitches: { small: 'Solara: "Begin with whoever can only go in one place. Somebody has asked for the fire, and will not be asked twice."', plain: 'Umbra: "Widow Tunny has the fire. So the Oakes cannot, and they said that the healer would do. Then ask where a goat can go, and where a man can snore."' },
};

/** Who comes to a gap, from the fewest to the most, on each of the three nights. */
export const FOES: Record<Night, [string[], string[], string[]]> = {
  1: [['risen_walker'], ['risen_walker', 'half_woken'], ['risen_walker', 'risen_walker']],
  2: [['risen_levy'], ['risen_levy', 'half_woken'], ['risen_levy', 'risen_walker']],
  3: [['risen_levy', 'half_woken'], ['risen_levy', 'risen_walker'], ['risen_levy', 'risen_levy']],
};

// --- Building -----------------------------------------------------------------------------------------------

/** Heaps of timber and stone. People bring more after every night (see CampLife.refill). */
export const CAMP_PILES: PileDef[] = ([[-20, -3, 't'], [-16, -9, 's'], [-31, -9, 't'], [-34, -11, 's'], [-10, -4, 't'], [10, -4, 't'], [12, -8, 's'], [15, -9, 't'], [34, -11, 't'], [32, 0, 's'], [-7, 2, 's'], [8, 3, 't'], [-24, 6, 't'], [22, 8, 't'], [-11, 10, 's'], [14, 13, 's'], [-30, -26, 't'], [-12, -25, 's'], [6, -27, 't'], [33, -24, 't']] as const)
  .map(([x, z, m]) => ({ id: `camp:${x}:${z}`, x: KX + x, z, material: m === 't' ? 'timber' : 'stone' }));
/** What has to stay clear: where Kael makes his stand, where people are, and what can be used. The foot of the Shepherd's Stone is for ladders. */
export const CAMP_CLEAR: Circle[] = [
  ...GAPS.map((g): Circle => [g.x, STAND_Z, 4.2]), ...GAPS.flatMap((g) => [0, 1, 2, 3].map((n): Circle => { const p = postAt(g.id, n); return [p[0], p[2], 0.8]; })),
  ...[...CAMPERS.map((c) => c.at), IDONY_AT, LEADER_AT.in, LEADER_AT.out].map((p): Circle => [p[0], p[2], 1.1]), ...CAMP_INTERACTIONS.filter((i) => i.at[1] < 1 && i.id !== 'c_stone_look').map((i): Circle => [i.at[0], i.at[2], 1.1]),
  [IRON.x, IRON.z, 1.6], [FIRE.x, FIRE.z, 3], [CART.x, CART.z, 2.4], [KX, 47, 6],
];
