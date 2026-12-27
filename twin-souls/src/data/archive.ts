/**
 * Chapter Six: the archive on Greywater. Places, quest, things to use, patrols and hints. The conversations are in
 * archiveTalk.ts, the plan of the island and the archive in world/ArchiveShape.ts, the rules of the puzzles in
 * story/ArchivePuzzles.ts, and the scenes in story/ArchiveLife.ts and ArchiveFinale.ts.
 */
import { ARCHIVE_Y, AX, BOATHOUSE, CLIPS, DESK, FOOT, GATEHOUSE, KEEPER, LIGHT, WAXHOUSE, WHEELS, WRECK } from '../world/ArchiveShape';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';

const Y = ARCHIVE_Y;
export const ARCHIVE_TITLE = 'The Red Wax';
export const ARCHIVE_START = { x: AX, y: 0.1, z: -43, yaw: 0 };
/** Hidden things, for the count at the end of the chapter. */
export const ARCHIVE_FINDS = ['used_gw_boat_chest', 'used_gw_keeper_chest', 'used_gw_light_chest', 'used_gw_wreck', 'used_gw_lodge_chest', 'used_gw_names_chest', 'used_gw_copy_chest', 'used_gw_orders_chest', 'used_gw_closed_chest'];
export const ARCHIVE_DECISIONS = ['shingle', 'porters', 'copyists', 'sealers', 'form', 'archivist', 'truth_out', 'sword'];

/** Where people stand: x, y, z and the way they face. */
export const HESPER_AT = [AX + 1, 0.1, -41.6, 3.4] as const, PELL_AT = [AX + 3.4, 0, 28.4, 3.6] as const, PELL_IN = [DESK.x - 1.6, Y, DESK.z - 1.7, 0.4] as const;
export const KEEPER_AT = [DESK.x, Y, DESK.z + 1.4, Math.PI] as const, IDLE_ALLY = { idony: [AX - 2.6, 0, -27.4, 0.5], corin: [AX + 4.6, 0, -28.4, -0.5] } as const;

export const ARCHIVE_PLACES = [
  { id: 'gw_l_jetty', name: 'The Landing Stage', x: AX, z: -40, radius: 9 }, { id: 'gw_l_boat', name: 'The Boathouse', x: BOATHOUSE.x, z: BOATHOUSE.z, radius: 7 }, { id: 'gw_l_wreck', name: 'The Wreck', x: WRECK.x, z: WRECK.z, radius: 7 },
  { id: 'gw_l_light', name: 'The Old Light', x: LIGHT.x, z: LIGHT.z, radius: 7 }, { id: 'gw_l_keeper', name: 'The Archivist\'s House', x: KEEPER.x, z: KEEPER.z, radius: 7 }, { id: 'gw_l_wax', name: 'The Wax House', x: WAXHOUSE.x, z: WAXHOUSE.z, radius: 7 },
  { id: 'gw_l_gate', name: 'The Gatehouse', x: GATEHOUSE.x, z: GATEHOUSE.z, radius: 7 }, { id: 'gw_l_desk', name: 'The Long Desk', x: AX, z: 108, radius: 8 }, { id: 'gw_l_lodge', name: 'The Porters\' Lodge', x: AX - 14, z: 107.5, radius: 5 },
  { id: 'gw_l_reading', name: 'The Reading Room', x: AX, z: 134, radius: 15 }, { id: 'gw_l_names', name: 'The Room of Names', x: AX - 30, z: 127, radius: 11 }, { id: 'gw_l_orders', name: 'The Room of Orders', x: AX + 30, z: 127, radius: 11 },
  { id: 'gw_l_copy', name: 'The Copyists', x: AX - 28, z: 146, radius: 9 }, { id: 'gw_l_cut', name: 'Corrections', x: AX + 26, z: 144.5, radius: 8 }, { id: 'gw_l_red', name: 'The Red Room', x: AX, z: 166, radius: 14 }, { id: 'gw_l_closed', name: 'The Closed Shelf', x: AX, z: 189, radius: 6 },
];

export const ARCHIVE_QUEST: QuestStep[] = [
  { id: 'gw_land', done: 'gw_arrived', objective: 'Go ashore', target: [AX, 0, -36], xp: 10 },
  { id: 'gw_gate', done: 'gw_pell_met', objective: 'The archive is inside the rock. Somebody is standing at the gatehouse, on the north side of the island', target: [AX + 3.4, 0, 28.4], xp: 20 },
  { id: 'gw_wax', done: 'gw_sealed', objective: 'A request has to be sealed in red. In the wax house, pour exactly four measures into the mould', target: [WAXHOUSE.x - 0.6, 0, WAXHOUSE.z], xp: 40 },
  { id: 'gw_down', done: 'gw_in', objective: 'Put the request through the slot in the gatehouse door', target: [AX, 0, 37.6], xp: 10 },
  { id: 'gw_bell', done: 'gw_met', objective: 'Ring the bell on the long desk', target: [DESK.x, Y, DESK.z - 1], xp: 20 },
  { id: 'gw_orders', done: 'gw_orders_done', objective: 'You may read whatever you like. In the room of orders, on the east side, five of the King\'s letters hang by dates that cannot all be true. Hang them in the order in which they were really sealed', target: [AX + 30, Y, 133], xp: 50 },
  { id: 'gw_cut', done: 'gw_strip', objective: 'So the prophecy was cut in our own time. Things are cut in the room of corrections, in the north-east', target: [AX + 27, Y, 145], xp: 30 },
  { id: 'gw_wheels', done: 'gw_red_open', objective: 'The strip is filed on the closed shelf, behind the red door, under your own name. Set the three wheels: where you were born, which Banner, and what you did', target: [AX - 5.6, Y, 148.8], xp: 50 },
  { id: 'gw_red', done: 'archivist_fate', objective: 'The red door is open', target: [AX, Y, 158], xp: 0 },
  { id: 'gw_shelf', done: 'chapter_six_complete', objective: 'Read what is in the box on the closed shelf', target: [AX, Y, 191], xp: 40 },
  { id: 'gw_free', done: 'never', objective: 'You have read what there was to read. The archive is yours to walk about in, and Hesper\'s boat will take you back to the places you know', xp: 0 },
];
export const ARCHIVE_STORIES: SideStory[] = [
  { title: 'Form eleven', started: ['gw_pell_met'], done: 'gw_form_done', finished: 'Quartermaster Pell has a receipt.', steps: [{ flag: 'gw_in', text: 'Somebody at the long desk ought to sign for Pell\'s ledger. The stamps are kept in the porters\' lodge, on the west side.' }, { text: 'Pell has walked along the bottom of the sea to hand in a ledger, and the gate will not open for him. If you get in, he will come in behind you.' }] },
  { title: 'A light for the drowned', started: ['gw_drowned_seen'], done: 'gw_light_lit', finished: 'The old light burns again. The men on the shingle have stopped looking for it.', steps: [{ text: 'Drowned sailors walk up and down the west shore, looking for a light that went out. The old lighthouse stands on the south-east point.' }] },
];

export const ARCHIVE_PATROLS: PatrolDef[] = [
  { id: 'gw_shingle', level: 'surface', y: 0, members: ['drowned_hand', 'drowned_hand'], route: [[AX - 29, -10], [AX - 30, 8]], speed: 0.7, bark: '"Is that a light? Hoy! Is that a light?"', loot: [['potion', 1]], skipIf: 'gw_light_lit' },
  { id: 'gw_porters', level: 'surface', y: Y, members: ['archive_porter', 'archive_porter'], route: [[AX - 24, 127], [AX - 38, 127]], speed: 0.8, bark: '"You! Have you got a number? He has not got a number."', loot: [['potion', 1]] },
  { id: 'gw_copyists', level: 'surface', y: Y, members: ['copyist', 'copyist'], route: [[AX - 25.6, 146], [AX - 32, 146]], speed: 0.5, bark: '"Mind the ink. Mind the ink!"', loot: [['potion', 1]] },
  { id: 'gw_sealers', level: 'surface', y: Y, members: ['sealbearer', 'copyist'], route: [[AX + 22.4, 142.4], [AX + 30, 142.4]], speed: 0.7, bark: '"This room is closed. This room has always been closed."', loot: [['potion', 2]] },
];

export const ARCHIVE_INTERACTIONS: InteractionDef[] = [
  { id: 'gw_boat', at: [AX + 1.2, 0.1, -46], radius: 2.4, prompt: 'Get into Hesper\'s boat, and travel', repeat: true, if: [{ flag: 'gw_arrived' }], do: [{ run: 'travel' }] },
  // --- The island ------------------------------------------------------------------
  { id: 'gw_boat_chest', at: [BOATHOUSE.x - 1.3, 0, BOATHOUSE.z - 3], radius: 1.9, prompt: 'Open the ferryman\'s chest', secret: true, do: [{ give: 'drowned_compass' }, { gold: 30 }, { xp: 30 }], read: { title: 'The ferryman\'s chest', body: 'Oilskins, a tin mug, and a brass compass that does not point north.\n\nThere is a label on it. "It points to the last person who was glad to see you. Do not ask me how. I have been rowing in circles round the island since Tuesday, and she has come down to the beach to wave twice."' } },
  { id: 'gw_boat_slate', at: [BOATHOUSE.x + 2.4, 0, BOATHOUSE.z + 2.6], radius: 1.8, prompt: 'Read the slate', glint: true, repeat: true, read: { title: 'Fares to Greywater', body: 'LETTERS: free, by order.\nPERSONS, there: tuppence.\nPERSONS, back:\n\nNothing has been written after that. There is a good deal of dust on it.' } },
  { id: 'gw_keeper_table', at: [KEEPER.x + 2.4, 0, KEEPER.z + 1.4], radius: 1.9, prompt: 'Look at the table', repeat: true, thought: 'Two cups. One has been used every day for years, and there is a ring on the wood under it. The other has never been used at all. It has been dusted.' },
  { id: 'gw_keeper_chest', at: [KEEPER.x - 0.4, 0, KEEPER.z - 3.2], radius: 1.8, prompt: 'Open the chest', secret: true, do: [{ give: 'potion', count: 2 }, { gold: 26 }, { set: 'clue_constance' }, { xp: 25 }], read: { title: 'Miss Vellacott\'s chest', body: 'Two bottles, a purse, and thirty-one birthday cards, tied up with tape. All of them are to herself. They are perfectly cheerful.\n\nThe last one says: "Fifty-four. You have still never told anybody anything that was not true. It has got a good deal harder. Many happy returns, C."' } },
  { id: 'gw_keeper_shelf', at: [KEEPER.x + 2, 0, KEEPER.z + 2.7], radius: 1.6, prompt: 'Read the garden book', glint: true, repeat: true, read: { title: 'The garden book', body: '"Cabbages, twenty. Labelled.\n\nThey asked in the letter whether I would be lonely. I said that I would have eleven miles of shelves.\n\nThat was not an answer. I notice that nobody has written back to say so."' } },
  { id: 'gw_wax_wall', at: [WAXHOUSE.x + 0.4, 0, WAXHOUSE.z - 2.6], radius: 1.9, prompt: 'Read the notice on the wall', glint: true, repeat: true, do: [{ set: 'gw_recipe' }], read: { title: 'TO MAKE A SEAL', body: 'FOUR MEASURES OF THE RED, IN THE LARGE LADLE. Not three, or it cracks. Not five, or it runs.\n\nThere are two ladles. The large one holds FIVE. The small one holds THREE. There used to be one that held four.\n\nIf you are the person who borrowed it: we know that it was you, Humphrey.' } },
  { id: 'gw_vat', at: [WAXHOUSE.x - 0.5, 0, WAXHOUSE.z], radius: 1.9, prompt: 'Work with the ladles', repeat: true, if: [{ flag: 'gw_pell_met' }, { notFlag: 'gw_sealed' }], do: [{ run: 'gw_wax' }] },
  { id: 'gw_vat_look', at: [WAXHOUSE.x - 0.5, 0, WAXHOUSE.z], radius: 1.9, prompt: 'Look into the vat', repeat: true, if: [{ notFlag: 'gw_pell_met' }], thought: 'Red wax, just on the melt. Everything that the King has ever sealed came out of this pot. It smells of bees.' },
  { id: 'gw_light_door', at: [LIGHT.x - 2.7, 0, LIGHT.z - 0.4], radius: 1.8, prompt: 'Light the old lamp', if: [{ flag: 'gw_drowned_seen' }, { notFlag: 'gw_light_lit' }], do: [{ run: 'gw_light' }] },
  { id: 'gw_light_chest', at: [LIGHT.x - 3.9, 0, LIGHT.z + 1.8], radius: 1.7, prompt: 'Open the box at the foot of the light', secret: true, do: [{ give: 'lens_pommel' }, { xp: 35 }], read: { title: 'The spare lens', body: 'It is packed in straw: a ball of glass the size of a plum, cut in rings, so that a very small light goes a very long way.\n\n"Spare. For when the other one breaks. Let us hope that somebody notices."\n\nSolara: "Oh," she says. "May I?"' } },
  { id: 'gw_wreck', at: [WRECK.x + 1.1, 0, WRECK.z + 6.4], radius: 1.8, prompt: 'Look in the bow of the wreck', secret: true, do: [{ gold: 60 }, { give: 'potion' }, { xp: 25 }], read: { title: 'The bow of the wreck', body: 'A sealed jar, with coins in it, and a page.\n\n"We could see the light until about ten. Then we could not. The mate says that they put it out on purpose, because somebody was coming to the island who was not supposed to be seen arriving. I do not believe that. Nobody would do that."' } },
  { id: 'gw_door', at: [AX, 0, GATEHOUSE.z + 2.3], radius: 2, prompt: 'Read the plate on the door', repeat: true, if: [{ notFlag: 'gw_sealed' }], do: [{ set: 'gw_plate' }], read: { title: 'THE ARCHIVE OF THE KINGDOM', body: 'OPEN TO EVERYBODY.\n\nRequests to be made in writing, and SEALED IN RED. Place the request in the slot.\n\nThe wax house is on the west side of the island. Please wipe the ladles.' } },
  { id: 'gw_enter', at: [AX, 0, GATEHOUSE.z + 2.3], radius: 2.1, prompt: 'Put the sealed request through the slot', repeat: true, if: [{ flag: 'gw_sealed' }, { notFlag: 'gw_in' }], do: [{ run: 'gw_descend' }] },
  { id: 'gw_enter_again', at: [AX, 0, GATEHOUSE.z + 2.3], radius: 2.1, prompt: 'Go down to the archive', repeat: true, if: [{ flag: 'gw_in' }], do: [{ run: 'gw_descend' }] },
  // --- The long desk --------------------------------------------------------------------
  { id: 'gw_leave', at: [FOOT.x, Y, FOOT.z + 0.4], radius: 1.7, prompt: 'Climb the stair to the island', repeat: true, do: [{ run: 'gw_ascend' }] },
  { id: 'gw_ring', at: [DESK.x - 0.6, Y, DESK.z - 1.1], radius: 1.8, prompt: 'Ring the bell', if: [{ notFlag: 'gw_met' }], repeat: true, do: [{ run: 'gw_ring' }] },
  { id: 'gw_visitors', at: [DESK.x + 1.8, Y, DESK.z - 1.1], radius: 1.6, prompt: 'Read the visitors\' book', glint: true, repeat: true, read: { title: 'The visitors\' book', body: 'It is eight hundred years old, and two pages long.\n\nThe last visitor but one is an Everard Coyle, who wanted to know the way out.\n\nThe last visitor has not been yet. Somebody has filled in the line all the same, in a clear, round hand: "Sir Kael. To see his file." There is a small pencil tick beside it, waiting.' } },
  { id: 'gw_lodge_chest', at: [AX - 17, Y, 111.4], radius: 1.8, prompt: 'Open the lost-property box', secret: true, do: [{ give: 'ration', count: 3 }, { gold: 34 }, { give: 'potion' }, { xp: 20 }], read: { title: 'Lost property', body: 'One glove. One glove. One glove. They are none of them a pair.\n\nAt the bottom is a list of what has been lost, and in the last line somebody has put, "My sense of humour, about the year of the big storm. No reward."' } },
  { id: 'gw_stamps', at: [AX - 11.8, Y, 105.8], radius: 1.7, prompt: 'Take the stamp marked RECEIVED', if: [{ flag: 'gw_pell_met' }], glint: true, do: [{ set: 'gw_stamp' }, { xp: 10 }], read: { title: 'A tray of rubber stamps', body: 'REFUSED. REFUSED. NOT HERE. REFUSED. ASK AT THE DESK. REFUSED.\n\nAt the back, still in its paper, is one that nobody has ever used: RECEIVED, WITH THANKS.' } },
  // --- The reading room and the rooms off it ------------------------------------------------
  { id: 'gw_book_left', at: [AX - 5.2, Y, 135.4], radius: 1.7, prompt: 'Read the book that was left out', glint: true, repeat: true, do: [{ set: 'clue_seal' }], read: { title: 'On the King\'s seal, by an earlier Keeper', body: '"There is only one. It is a ring, with a crown of five points in it, and it has never been cut again, because that would be to admit that it had been dropped.\n\nIt is dropped a good deal. First there was a nick in the ring. After that the points began to go, one at a time. NOTHING THAT IS BROKEN OFF A SEAL EVER GROWS BACK.\n\nSo a date can say whatever it likes. Look at the wax."' } },
  { id: 'gw_names_book', at: [AX - 21.4, Y, 122.2], radius: 1.8, prompt: 'Look yourself up', glint: true, repeat: true, do: [{ set: 'clue_born' }], read: { title: 'Born in the kingdom, by the year', body: 'You find the year, and then the page.\n\n"KAEL. To Annis, a net-maker, and the ferryman, at LOW FERRY. In the night, in a flood. Mother and child both cross."\n\nSomebody has written underneath, a long time afterwards, in red: "See closed shelf."' } },
  { id: 'gw_names_chest', at: [AX - 39.4, Y, 134], radius: 1.9, prompt: 'Open the box behind the shelves', secret: true, do: [{ give: 'sealbearer_harness' }, { xp: 45 }], read: { title: 'For whoever keeps the names', body: 'Plate, dark as a stove, with a round red seal set over the heart. It has never been worn. The card says:\n\n"Made for the Keeper of Names, in case anybody should ever come to take one out. Nobody has come. We are not sure what we would have done. Dora in Copying says that it would fit her, but she is five foot nothing."\n\nEquip it from the inventory ({inventory}).' } },
  { id: 'gw_orders_note', at: [AX + 38.6, Y, 128], radius: 1.8, prompt: 'Read the clerk\'s note', glint: true, repeat: true, do: [{ set: 'clue_dates' }], read: { title: 'A note, pinned under the rail', body: '"These five are together because they are all about one matter, and I am not allowed to say what it is.\n\nI have hung them by the DATES THAT ARE WRITTEN ON THEM, as instructed. I should like it known that I think that two of the dates are lies.\n\nThe one about the chisel says that it is eight hundred years old. It is on our paper. I ordered that paper.\n\nHumphrey."' } },
  { id: 'gw_orders_chest', at: [AX + 39.4, Y, 120.4], radius: 1.8, prompt: 'Open the deed box', secret: true, do: [{ gold: 80 }, { give: 'readers_ring' }, { xp: 30 }], read: { title: 'A deed box', body: 'Fines, for books brought back late. There are eighty gold pieces, and one ring.\n\n"In lieu of payment. He said that it was worth more to him than the book. I gave him the book to keep, and entered it as lost, and that is the only wrong thing that I ever wrote down before the ones that I was told to."\n\nThere is no name. It is a clear, round hand.' } },
  { id: 'gw_copy_desk', at: [AX - 28.5, Y, 142.7], radius: 1.8, prompt: 'Look at the page on the desk', glint: true, repeat: true, read: { title: 'A fair copy', body: 'It is the same page on every desk, copied out again and again, by people who had been told to go on until somebody said stop.\n\n"THE NINTH BANNER did its duty at Harrowmere. THE NINTH BANNER did its duty at Harrowmere. THE NINTH BANNER did its duty"\n\nOn one desk, in one line, half way down, somebody has written: "Did it? I heard that the captain said no."' } },
  { id: 'gw_copy_chest', at: [AX - 36, Y, 146], radius: 1.8, prompt: 'Open the pen-box', secret: true, do: [{ give: 'quill_guard' }, { xp: 35 }], read: { title: 'The pen-box', body: 'Two hundred pens, worn down to nothing. Under them lies a crossguard, made of steel feathers, each as fine as a real one.\n\n"For Dora, from all of us. Because you said that a pen was no use against a sword, and we have been arguing about it for forty years."\n\nUmbra: "It has an edge on every barb," she says. "I should like to have met Dora."' } },
  { id: 'gw_knives', at: [AX + 26.4, Y, 145], radius: 1.9, prompt: 'Search the table of strips', glint: true, repeat: true, if: [{ notFlag: 'gw_strip' }], needs: [{ flag: 'gw_orders_done' }], refuse: 'Hundreds of strips of paper, and one or two of stone. Each has been cut out of something. I would have to know what I was looking for, and from when.', do: [{ run: 'gw_strip' }] },
  { id: 'gw_drawers', at: [AX + 32, Y, 144.4], radius: 1.7, prompt: 'Open a drawer', repeat: true, thought: 'The ends of sentences. "...but he was sorry afterwards." "...and it was not her fault." "...as he had promised." Somebody has cut them out so neatly that you would never know. Somebody has also kept every one.' },
  { id: 'gw_red_shut', at: [AX, Y, 149], radius: 1.8, prompt: 'Try the red door', repeat: true, if: [{ notFlag: 'gw_red_open' }], thought: 'It is not locked. It is filed. There are three wooden wheels beside it on the wall, with words on them, and three brass plates: WHERE BORN. WHICH BANNER. WHAT HE DID.' },
  // --- Behind the red door ----------------------------------------------------------------------
  { id: 'gw_box', at: [AX, Y, 190.4], radius: 2, prompt: 'Open the box', repeat: true, if: [{ flag: 'archivist_fate' }, { notFlag: 'chapter_six_complete' }], do: [{ run: 'gw_truth' }] },
  { id: 'gw_box_again', at: [AX, Y, 190.4], radius: 2, prompt: 'Read the file again', repeat: true, if: [{ flag: 'chapter_six_complete' }], read: { title: 'The closed shelf', body: '@kael_file' } },
  { id: 'gw_closed_chest', at: [AX + 4.6, Y, 192.8], radius: 1.8, prompt: 'Open the box in the corner', secret: true, do: [{ gold: 50 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'A box of small things', body: 'A tin whistle. A child\'s left shoe. A drawing of a boat with a man in it, and the man has eleven fingers. Coins, in twists of paper, with dates on.\n\nThey are yours. They went missing, one at a time, from the bottom of your bed, all the way through your boyhood. You were beaten for the shoe.' } },
];

export const ARCHIVE_TRIGGERS: TriggerDef[] = [
  { id: 'gw_intro', at: [AX, 0.1, -42], radius: 5, if: [{ notFlag: 'gw_arrived' }], do: [{ run: 'gw_opening' }] },
  { id: 'gw_ashore', at: [AX, 0, -24], radius: 6, if: [{ flag: 'gw_arrived' }], thought: 'Four houses, some cabbages, and a door in a cliff. Everything that anybody ever wrote down is under that. You would think that it would be louder.' },
  { id: 'gw_see_drowned', at: [AX - 24, 0, -4], radius: 9, if: [{ notFlag: 'gw_light_lit' }], do: [{ set: 'gw_drowned_seen' }], thought: 'Two men, soaked through, walking up and down the shingle with their hands over their eyes. There is an old light on the other side of the island. It is not lit.' },
  { id: 'gw_reading', at: [AX, Y, 122], radius: 5, thought: 'Shelves to the roof, and lamps with green shades, and nobody. Solara: "It smells of rain on a warm road." Umbra: "It smells of people being careful."' },
  { id: 'gw_names', at: [AX - 22, Y, 127], radius: 3.4, thought: 'Everybody who was ever born. There is a ladder on wheels, and somebody has tied a cushion to it.' },
  { id: 'gw_orders_in', at: [AX + 21, Y, 127], radius: 3.4, thought: 'Orders. Every one has a little red eye at the bottom of it.' },
  { id: 'gw_red', at: [AX, Y, 156.4], radius: 3.4, if: [{ flag: 'gw_red_open' }, { notFlag: 'archivist_fate' }], do: [{ run: 'gw_archivist' }] },
];

/** What the swords say when Kael listens beside a puzzle: a small hint, a plainer one, and then the next step. */
export const ARCHIVE_HINTS = {
  wax: { small: 'Solara: "Nobody can measure four with a five and a three. But you can measure what is left over."', plain: 'Umbra: "Fill the large one, and pour it into the small one. Two stay behind. Now make room for those two."' },
  letters: { small: 'Solara: "It is the same seal every time. It cannot be younger than its own scratches."', plain: 'Umbra: "Forget the dates. The least broken seal is the oldest letter, and that hangs on the left. After that, count the points on the crown: five, five with a nick, four, three, two."' },
  wheels: { small: 'Solara: "Your mother would have told somebody where you were born. There is a whole room here for that."', plain: 'Umbra: "The room of names, on the west side, for the first. The second is on your own belt. And the third is the only thing that you have ever done that was read out in court."' },
};
export { CLIPS, WHEELS };
