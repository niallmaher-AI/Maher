/** Every item in the game. To add an item, add one entry here: no other code needs to change. */

export type EquipSlot = 'mainHand' | 'offHand' | 'armour' | 'cloak' | 'trinket' | 'solaraFitting' | 'umbraFitting';

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  kind: 'weapon' | 'armour' | 'consumable' | 'tool' | 'document' | 'treasure' | 'keepsake' | 'material';
  /** Where it can be worn. A weapon listed for both hands can fill either. */
  slots?: EquipSlot[];
  /** Bonuses that apply while equipped. */
  attack?: number;
  armour?: number;
  maxHealth?: number;
  maxEnergy?: number;
  /** Health restored when used. */
  heal?: number;
  /** Consumables that may be used during a fight. */
  usableInCombat?: boolean;
  /** Full text, for documents the player can re-read from the inventory. */
  body?: string;
}

const list: ItemDef[] = [
  // --- Starting equipment -------------------------------------------------
  { id: 'steel_sword', name: 'Steel Sword', kind: 'weapon', slots: ['mainHand', 'offHand'], attack: 2,
    description: 'One of a pair. Ordinary steel, by any smith\'s judgement. Since the hills above Harrowmere they have begun to hum against each other in the scabbard.' },
  { id: 'leather_armour', name: 'Worn Leather Armour', kind: 'armour', slots: ['armour'], armour: 2,
    description: 'Boiled leather, scarred and re-stitched. The royal crest has been cut away with a knife.' },
  { id: 'potion', name: 'Healing Potion', kind: 'consumable', heal: 45, usableInCombat: true,
    description: 'Bitter feverwort in spirits. Restores 45 health.' },
  { id: 'ration', name: 'Food Ration', kind: 'consumable', heal: 15,
    description: 'Hard bread and salt pork. Restores 15 health. There is no time to eat in a fight.' },
  { id: 'rope', name: 'Rope', kind: 'tool', description: 'Fifteen metres of tarred hemp. Enough to reach the bottom of a well.' },
  { id: 'tools', name: 'Basic Tools', kind: 'tool', description: 'A hatchet, a pry bar, a hammer, a whetstone and a handful of nails.' },

  // --- Building materials (see data/buildables.ts) --------------------------
  { id: 'timber', name: 'Timber', kind: 'material', description: 'Sound wood, sawn and split by somebody with better plans for it. Used for building ({build}).' },
  { id: 'stone', name: 'Stone', kind: 'material', description: 'Squared blocks from fallen walls. Used for building ({build}).' },

  // --- The Twin Souls -----------------------------------------------------
  { id: 'umbra', name: 'Umbra, the Sword of Shadow', kind: 'weapon', slots: ['mainHand'], attack: 5,
    description: 'The steel has gone the colour of a moonless sky. She does not speak so much as lean.' },
  { id: 'solara', name: 'Solara, the Sword of Light', kind: 'weapon', slots: ['offHand'], attack: 3, armour: 1,
    description: 'Warm to the hand in any weather. She remembers every person she has failed to protect.' },

  // --- Found equipment ----------------------------------------------------
  { id: 'brigandine', name: 'Guardsman\'s Brigandine', kind: 'armour', slots: ['armour'], armour: 4,
    description: 'Steel plates riveted inside canvas. It belonged to a man who refused the same order Kael did.' },
  { id: 'ranger_cloak', name: 'Forester\'s Cloak', kind: 'armour', slots: ['cloak'], maxHealth: 12,
    description: 'Thick grey wool that sheds rain. Adds 12 maximum health.' },
  { id: 'dusk_amulet', name: 'Amulet of the First Dusk', kind: 'treasure', slots: ['trinket'], maxEnergy: 20,
    description: 'Half gold, half black glass, and far older than the village. Adds 20 maximum Spirit Energy.' },
  { id: 'hauberk', name: 'Garrick\'s Hauberk', kind: 'armour', slots: ['armour'], armour: 5, maxHealth: 8,
    description: 'Mail so fine that it pours. The best thing Harrowmere\'s smith ever made, and the last. Adds 8 maximum health.' },
  { id: 'shepherd_cloak', name: 'Shepherd\'s Cloak', kind: 'armour', slots: ['cloak'], maxHealth: 8, maxEnergy: 10,
    description: 'Greasy with lanolin and older than the King. Adds 8 maximum health and 10 maximum Spirit Energy.' },
  { id: 'healers_charm', name: 'Healer\'s Charm', kind: 'treasure', slots: ['trinket'], maxHealth: 20,
    description: 'A knot of red thread that Maren has tied at every birth for thirty years. Adds 20 maximum health.' },
  { id: 'banner_ring', name: 'Ring of the Ninth', kind: 'treasure', slots: ['trinket'], attack: 3,
    description: 'Given to sergeants who had earned it. Brannoc says he is not sure that he had. Adds 3 attack.' },
  { id: 'white_cloak', name: 'Scout\'s White Cloak', kind: 'armour', slots: ['cloak'], armour: 1, maxHealth: 16,
    description: 'White wool over goatskin, made for lying still in snow. It has been brushed. Adds 16 maximum health.' },
  { id: 'garrison_mail', name: 'Garrison Mail', kind: 'armour', slots: ['armour'], armour: 5,
    description: 'Riveted mail from the armoury of Cairnhold, oiled this week by somebody who has been dead for a generation.' },
  { id: 'thrale_plate', name: 'Thrale\'s Old Plate', kind: 'armour', slots: ['armour'], armour: 8, maxHealth: 10,
    description: 'A general\'s armour, without a general\'s star. He left it where only the wind would see it. Adds 10 maximum health.' },
  { id: 'nightiron_guard', name: 'Nightiron Guard', kind: 'treasure', slots: ['umbraFitting'], attack: 3, maxHealth: 8,
    description: 'A cross-guard of black iron that takes no light at all. It closed on Umbra\'s hilt by itself, like a hand.' },
  { id: 'dawnglass_pommel', name: 'Dawnglass Pommel', kind: 'treasure', slots: ['solaraFitting'], attack: 2, maxEnergy: 10,
    description: 'A drop of glass with a sunrise in it. It fits the end of Solara\'s hilt as if it had been made for her. Adds 2 attack and 10 maximum Spirit Energy.' },
  { id: 'roll_ring', name: 'Roll-Keeper\'s Ring', kind: 'treasure', slots: ['trinket'], maxHealth: 14, maxEnergy: 12,
    description: 'Plain gold, worn thin. Inside it is the word HERE. Adds 14 maximum health and 12 maximum Spirit Energy.' },
  { id: 'watch_cuirass', name: 'Captain Sorrel\'s Cuirass', kind: 'armour', slots: ['armour'], armour: 7,
    description: 'A breastplate of the Ostrey watch, let out at the sides. The captain never came back for it, and the bill is still attached.' },
  { id: 'lamplighter_glove', name: 'Lamplighter\'s Glove', kind: 'treasure', slots: ['trinket'], maxEnergy: 24,
    description: 'Fine kid leather, scorched at one fingertip. It is always slightly warm. Adds 24 maximum Spirit Energy.' },
  { id: 'almoner_ring', name: 'Almoner\'s Ring', kind: 'treasure', slots: ['trinket'], maxHealth: 26,
    description: 'Inside the band it says TAKE IT, THEN. Adds 26 maximum health.' },
  { id: 'ringer_band', name: 'Ringer\'s Wrist-Band', kind: 'treasure', slots: ['trinket'], attack: 5,
    description: 'Plaited rope, worn smooth by three generations of pulling. Adds 5 attack.' },
  { id: 'bronze_harness', name: 'Harness of the Older City', kind: 'armour', slots: ['armour'], armour: 9, maxHealth: 14,
    description: 'Bronze scales over oxhide, eight hundred years old and as bright as a new pan. Its owner left it behind on purpose. Adds 14 maximum health.' },
  { id: 'noon_pommel', name: 'Noonstone Pommel', kind: 'treasure', slots: ['solaraFitting'], attack: 4, maxEnergy: 14,
    description: 'A yellow stone out of a child\'s wooden sword. Solara will not say why she likes it. Adds 4 attack and 14 maximum Spirit Energy.' },
  { id: 'dusk_guard', name: 'Mothwing Guard', kind: 'treasure', slots: ['umbraFitting'], attack: 5, maxHealth: 12,
    description: 'Black silver, in the shape of a moth. The label said MAKE IT PRETTY. Umbra has made no remark. Adds 5 attack and 12 maximum health.' },
  { id: 'tally_cord', name: 'Lamplighter\'s Tally', kind: 'treasure', slots: ['trinket'], attack: 3, maxEnergy: 22,
    description: 'Nine thousand knots, one for each night that he went round. Adds 3 attack and 22 maximum Spirit Energy.' },
  { id: 'nurse_ribbon', name: 'Ribbon from an Empty Bed', kind: 'treasure', slots: ['trinket'], maxHealth: 36,
    description: 'She would rather have gone somewhere. Adds 36 maximum health.' },
  { id: 'wallwarden_harness', name: 'Wallwarden\'s Harness', kind: 'armour', slots: ['armour'], armour: 10, maxHealth: 18,
    description: 'Mail, with iron plates over the shoulders, oiled against the rain for thirty years by a man with nobody left to guard but sheep. Adds 18 maximum health.' },
  { id: 'beacon_pommel', name: 'Toll-Lamp Pommel', kind: 'treasure', slots: ['solaraFitting'], attack: 5, maxEnergy: 18,
    description: 'A little lamp in a gold cage, that has never been seen to go out. Solara says that it is company. Adds 5 attack and 18 maximum Spirit Energy.' },
  { id: 'thorn_guard', name: 'Bramble Guard', kind: 'treasure', slots: ['umbraFitting'], attack: 7, maxHealth: 12,
    description: 'Black iron, twisted into thorns. Whoever made it was thinking of somebody. Adds 7 attack and 12 maximum health.' },
  { id: 'landlord_flask', name: 'Landlord\'s Flask', kind: 'treasure', slots: ['trinket'], maxHealth: 24, maxEnergy: 16,
    description: 'Silver, and still half full. FOR WHOEVER STAYS TO THE END. Adds 24 maximum health and 16 maximum Spirit Energy.' },
  { id: 'lookout_whistle', name: 'Lookout\'s Whistle', kind: 'treasure', slots: ['trinket'], attack: 4, maxEnergy: 24,
    description: 'Tam has lent it to you. He was very clear about the word "lent". Adds 4 attack and 24 maximum Spirit Energy.' },
  { id: 'sealbearer_harness', name: 'Harness of the Keeper of Names', kind: 'armour', slots: ['armour'], armour: 11, maxHealth: 24,
    description: 'Black plate, with a red seal over the heart. It was made to stop somebody from taking a name out, and it has never had to. Adds 24 maximum health.' },
  { id: 'lens_pommel', name: 'Lighthouse Pommel', kind: 'treasure', slots: ['solaraFitting'], attack: 6, maxEnergy: 22,
    description: 'A lens cut in rings, so that a small light goes a long way. Solara has asked whether she may keep it. Adds 6 attack and 22 maximum Spirit Energy.' },
  { id: 'quill_guard', name: 'Copyist\'s Guard', kind: 'treasure', slots: ['umbraFitting'], attack: 8, maxHealth: 16,
    description: 'Feathers of steel, with an edge on every barb. Forty years of argument went into it. Adds 8 attack and 16 maximum health.' },
  { id: 'drowned_compass', name: 'Ferryman\'s Compass', kind: 'treasure', slots: ['trinket'], maxHealth: 30, maxEnergy: 18,
    description: 'It points to the last person who was glad to see you. Adds 30 maximum health and 18 maximum Spirit Energy.' },
  { id: 'readers_ring', name: 'Ring Left for a Book', kind: 'treasure', slots: ['trinket'], attack: 6, maxEnergy: 18,
    description: 'He said that it was worth more to him than the book was. She let him keep the book. Adds 6 attack and 18 maximum Spirit Energy.' },
  { id: 'still_sword', name: 'A Sword That Is Only a Sword', kind: 'weapon', slots: ['mainHand', 'offHand'], attack: 2,
    description: 'Good steel, and quite cold. You keep it in the scabbard where she used to be. You keep listening to it.' },
  // --- The high moor and the quarry ---------------------------------------
  { id: 'quarry_harness', name: 'Quarrymen\'s Harness', kind: 'armour', slots: ['armour'], armour: 12, maxHealth: 28,
    description: 'Plates of slate-coloured steel, laid like a roof. It was made to turn a falling stone, and it does not care who has thrown it. Adds 28 maximum health.' },
  { id: 'gorse_pommel', name: 'Amber with a Flower in It', kind: 'treasure', slots: ['solaraFitting'], attack: 7, maxEnergy: 24,
    description: 'A sprig of gorse, from before there were people. It is still in flower. Adds 7 attack and 24 maximum Spirit Energy.' },
  { id: 'whinstone_guard', name: 'Wing and Hand', kind: 'treasure', slots: ['umbraFitting'], attack: 9, maxHealth: 18,
    description: 'A crossguard of black stone. One arm of it is a wing and the other is a hand, and they do not match, and it balances. Adds 9 attack and 18 maximum health.' },
  { id: 'drovers_bell', name: 'Old Margery\'s Bell', kind: 'treasure', slots: ['trinket'], maxHealth: 32, maxEnergy: 20,
    description: 'She always came home by herself. Adds 32 maximum health and 20 maximum Spirit Energy.' },
  { id: 'masons_ring', name: 'Mason\'s Ring', kind: 'treasure', slots: ['trinket'], attack: 7, maxHealth: 18,
    description: 'A square and a line, worn nearly smooth by a very large finger. Adds 7 attack and 18 maximum health.' },
  // --- Ostrey again ------------------------------------------------------------
  { id: 'ninth_harness', name: 'Harness of the Ninth', kind: 'armour', slots: ['armour'], armour: 14, maxHealth: 38,
    description: 'Your own armour, from before the charge. It was to have been melted down, and a smith told a lie about it. It still fits. Adds 38 maximum health.' },
  { id: 'nightlight_pommel', name: 'The Knight\'s Night-light', kind: 'treasure', slots: ['solaraFitting'], attack: 10, maxEnergy: 28,
    description: 'So that a knight could sit up beside somebody who was afraid of the dark, and still be on duty. Solara would like it to be left on. Adds 10 attack and 28 maximum Spirit Energy.' },
  { id: 'bell_guard', name: 'Bell-metal Guard', kind: 'treasure', slots: ['umbraFitting'], attack: 11, maxHealth: 24,
    description: 'Cast from the shavings of the great bell. Umbra says that it hums, and that she does not mind. Adds 11 attack and 24 maximum health.' },
  { id: 'wish_penny', name: 'The King\'s Last Wish', kind: 'treasure', slots: ['trinket'], attack: 9, maxHealth: 24,
    description: 'One silver penny, which never went into the water. Adds 9 attack and 24 maximum health.' },
  { id: 'ringers_knot', name: 'The Ostrey Knot', kind: 'treasure', slots: ['trinket'], maxHealth: 40, maxEnergy: 24,
    description: 'It holds as long as somebody is pulling on the other end. Adds 40 maximum health and 24 maximum Spirit Energy.' },
  // --- Below the door ------------------------------------------------------------
  { id: 'last_harness', name: 'Harness Without a Badge', kind: 'armour', slots: ['armour'], armour: 15, maxHealth: 44,
    description: 'Steel that is nearly black, with a thread of gold round every plate. The smith left off the badge, so that you might belong to yourself. Adds 44 maximum health.' },
  { id: 'candle_pommel', name: 'The Last Candle', kind: 'treasure', slots: ['solaraFitting'], attack: 12, maxEnergy: 30,
    description: 'The stub of a candle that two children blew out before they went to shut a door. It is lit again. Adds 12 attack and 30 maximum Spirit Energy.' },
  { id: 'latch_guard', name: 'The First Latch', kind: 'treasure', slots: ['umbraFitting'], attack: 13, maxHealth: 26,
    description: 'Iron, off a very small house. Anybody could open it, from either side. Umbra has asked to keep it. Adds 13 attack and 26 maximum health.' },
  { id: 'goose_feather', name: 'The Twenty-first Goose', kind: 'treasure', slots: ['trinket'], attack: 10, maxHealth: 30,
    description: 'One white feather. She did always say that there was one missing. Adds 10 attack and 30 maximum health.' },
  { id: 'sea_shell', name: 'IOU One Sea', kind: 'treasure', slots: ['trinket'], maxHealth: 44, maxEnergy: 28,
    description: 'If you hold it to your ear you can hear it. They used to take turns. Adds 44 maximum health and 28 maximum Spirit Energy.' },
  { id: 'button_collar', name: 'Button\'s Collar', kind: 'keepsake', description: 'Red leather, and very small, with a brass button where the buckle should be.' },
  // --- The quiet country -----------------------------------------------------
  { id: 'front_rank_plate', name: 'Front Rank, Spare', kind: 'armour', slots: ['armour'], armour: 13, maxHealth: 32,
    description: 'White steel, polished every day for thirty years. There is a line inside for the name of whoever wears it, and it has been left empty. Adds 32 maximum health.' },
  { id: 'lamp_pommel', name: 'The Lamp in the Window', kind: 'treasure', slots: ['solaraFitting'], attack: 8, maxEnergy: 26,
    description: 'The one that would not go out. Solara says that it is the warmest thing she has ever been near. Adds 8 attack and 26 maximum Spirit Energy.' },
  { id: 'two_keys_guard', name: 'Two Keys', kind: 'treasure', slots: ['umbraFitting'], attack: 10, maxHealth: 20,
    description: 'One is for the gate and one is for the doorstep. Umbra likes a thing that opens. Adds 10 attack and 20 maximum health.' },
  { id: 'no_refunds_ring', name: 'The Pair of Hers', kind: 'treasure', slots: ['trinket'], attack: 8, maxHealth: 22,
    description: 'Brass, on a piece of string. A. TO J., AND THAT GOES FOR BOTH OF US. Adds 8 attack and 22 maximum health.' },
  { id: 'ferry_bell', name: 'Bell for the Boat', kind: 'treasure', slots: ['trinket'], maxHealth: 36, maxEnergy: 22,
    description: 'Ring it, and something will come. Adds 36 maximum health and 22 maximum Spirit Energy.' },
  { id: 'edda_lace', name: 'A Badge in Lace', kind: 'keepsake', description: 'A crown on a shield, in white thread. "For the front of her coat, when she is a captain."' },
  { id: 'gran_shawl', name: 'Gran\'s Second-best Shawl', kind: 'keepsake', description: 'Brown wool, with a burn in one corner. "You bring it back or she does. I am not particular."' },
  { id: 'gran_lantern', name: 'Gran\'s Lantern', kind: 'keepsake', description: 'Horn and tin, and a stub of candle. "She will say that she does not need it. Take it anyway."' },
  { id: 'moth_boots', name: 'A Pair of Small Black Boots', kind: 'keepsake', description: 'They have been polished every year for a very long time, and have never been worn. FOR MOTH.' },
  { id: 'sunny_ribbon', name: 'A Yellow Ribbon', kind: 'keepsake', description: 'It was taken off so that it should not get burned. The knot has not been undone. SUNNY\'S.' },
  { id: 'memory_beads', name: 'A Bead of Stone', kind: 'keepsake', description: 'It is what ran out of the rock on the day that the swords were made, and it is the size of a tear. It is warm on one side.' },
  { id: 'smith_key', name: 'Iron Key', kind: 'tool', description: 'It was hanging from Bramble\'s collar, and has been chewed. It fits a strongbox.' },
  { id: 'token_bobbin', name: 'Lace Bobbin', kind: 'keepsake', description: 'Bone, scratched with the letters E.M. Somebody would know whose it was.' },
  { id: 'token_whistle', name: 'Bone Whistle', kind: 'keepsake', description: 'A shepherd\'s whistle with one note left. Somebody would know whose it was.' },
  { id: 'token_band', name: 'Brass Wedding Band', kind: 'keepsake', description: '"J. to A., and no refunds." Somebody would know whose it was.' },
  { id: 'squire_badge', name: 'Squire\'s Badge', kind: 'keepsake', description: 'Tin, with a pin. There were two, and each of you swore that the other had the better one.' },
  { id: 'ferry_token', name: 'Ferryman\'s Token', kind: 'keepsake', description: 'ONE CROSSING, PAID. It is always wet, however often you dry it.' },
  { id: 'button_143', name: 'A Bone Button', kind: 'keepsake', description: 'Off a nurse\'s apron. One hundred and forty-three.' },
  { id: 'wooden_horse', name: 'Carved Wooden Horse', kind: 'keepsake',
    description: 'A child\'s toy, one ear worn smooth. Burned into its belly: "For Wren, from Da."' },

  // --- Documents ----------------------------------------------------------
  { id: 'decree', name: 'Royal Decree', kind: 'document', description: 'Nailed to the board in the square.',
    body: 'BY ORDER OF THE KING\n\nThe settlement of Harrowmere is found guilty of sheltering that which belongs to the Crown. Let it be emptied, and let the ground beneath it be opened.\n\nSir Kael of the Ninth Banner, having refused this order, is declared traitor. Two hundred gold to whoever brings his swords. The man himself is not required.' },
  { id: 'priest_journal', name: 'Father Aldous\'s Journal', kind: 'document', description: 'The chapel priest\'s private journal.',
    body: 'My predecessor told me the altar was not built for our prayers. It was built to hold something shut.\n\nFour stones stand about it. Their order is in the old rhyme the shepherds sing:\n\n"First the sun, that all may wake.\nThen the moon, for shadow\'s sake.\nLast the blades, where both are one.\nTouch the crown, and all\'s undone."\n\nI have never dared to try it. The stones are cold to me. I think they are waiting for someone else.' },
  { id: 'smuggler_ledger', name: 'Smugglers\' Ledger', kind: 'document', description: 'Hidden behind the tavern bar.',
    body: '...eleven casks by the cellar way, hatch under the barrels, barred from below as always. Corin has the knack of the catch and nobody else.\n\nJory broke through a wall in the store and found old stonework. Black, smooth, not ours. He heard two women talking behind it. We bricked up his little treasure room and nobody goes past the great door now.\n\nMind the pitch vents in the north passage. Wait for the flame to drop, then go.' },
  { id: 'bee_letter', name: 'Letter to a Sergeant', kind: 'document', description: 'Addressed to "Sgt. Brannoc, wherever they have put him".',
    body: 'Dear Bran,\n\nThe bees have settled. Four hives now. I have named the queens after the aunts and it is uncanny.\n\nMother asks if you are eating. I ask if you are sleeping. You never say.\n\nThere is a room here with a window. It is yours whenever you like, and nobody will ask you anything.\n\nYour brother,\nEwan\n\nP.S. Aunt Hild stung me. The bee. Well, both, in their time.' },
  { id: 'keepers_roll', name: 'The Keepers\' Roll', kind: 'document', description: 'A strip of vellum, hidden behind a tomb.',
    body: 'ALDRIC, first keeper. Heard nothing.\nSUNNIVA. Heard nothing.\nPERRIN. Heard knocking, three and a pause. Did not answer.\nODA. Heard knocking. Did not answer.\nTHE BROTHERS LISK. Heard it say please. Did not answer.\n\nThe last line is in fresher ink.\n\nALDOUS. It has stopped knocking. I do not think that is because it has given up. I think somebody has answered.' },
  { id: 'scout_report', name: 'The Scout\'s Last Report', kind: 'document', description: 'Folded small, and addressed to the outer gate.',
    body: 'To Sgt Kerrow, outer gate.\n\nDay nine. From up here I can see the King\'s men at the foot of the pass. They have not brought bread. They have brought masons.\n\nI would come down and say so, but they took my ladder first, and I have not the legs for the drop any more.\n\nPlease do not put me down as absent. I can see the gate from here. I can hear you calling it every night. I do answer.\n\nWick' },
  { id: 'ledger_page', name: 'A Page from a Ledger', kind: 'document', description: 'Torn out neatly, along a ruler.',
    body: 'CAIRNHOLD. WINTER ISSUE.\n\nThe flour, oats and salt meat for this garrison are stopped at the foot of the pass, and the carts turned back. Thirty days\' stores already delivered are to be drawn off by night.\n\nThe Quartermaster is not to be told. He is a careful man, and while he believes that he has miscounted, he will ration, and they will be quiet.\n\nBy command.\n\nThe seal is red, and it is the King\'s.' },
  { id: 'ansel_letter', name: 'A Sealed Letter', kind: 'keepsake', description: 'Addressed in large, careful letters to "Mam". The seal is a thumbprint in candle wax, and has never been broken.' },
  { id: 'leave_order', name: 'The Order to Leave', kind: 'document', description: 'Nailed to the south gate of Ostrey.',
    body: 'BY ORDER OF THE KING\n\nEvery living soul is to be out of Ostrey by nightfall. Take what you can carry. Do not lie down to sleep inside the walls, not for an hour, not if you are ill.\n\nIf you hear your name spoken, and cannot see who has said it, do not answer.\n\nThe great bell will be rung when it is safe to come home. Until you hear it, stay away.\n\nI am sorry. I had thought that there would be more time.' },
  { id: 'charge_sheet', name: 'The Charge against Sir Kael', kind: 'document', description: 'A fair copy. You kept it, and have never been sure why.',
    body: 'THE CROWN AGAINST SIR KAEL OF THE NINTH BANNER\n\nThat he was given a lawful order to empty the village of Harrowmere, and refused it. That he was asked three times, and refused it three times.\n\nRead to the court by Dame Idony Marsh, of the same Banner.\n\nIn the margin, in pencil, in a hand you know as well as your own: "Look at me when I read it. If you look at me I shall be able to get to the end."' },
  { id: 'first_roll', name: 'The Last Roll', kind: 'document', description: 'From the bottom of a clerk\'s chest in the older city.',
    body: 'THE COUNT OF THE CITY, on the night after the door was shut.\n\nAll present.\nAll present.\nAll present.\n\nHis Majesty is not here to be told, and we do not know whom to tell. We have counted again in case that was the mistake.\n\nI have two names on my list with nothing beside them. I was not told that they were gone. I was told that they were "in the smith\'s care". I have asked the smith. He has shut up his shop.\n\nIt comes out two short. It will come out two short tomorrow. I think it is the only true thing that we have written down in years.' },
  { id: 'twins_letter', name: 'The Letter under the Beds', kind: 'document', description: 'TO WHOEVER IS CARRYING US. It is in two hands, and they take turns.',
    body: 'To whoever is carrying us,\n\nWe hope that you are nice. We are going down tonight to shut the door on Papa. He asked something to help him keep everybody, and it has, and he is not Papa now, except when he calls us. Then he sounds just like him.\n\nThe smith says that a door like that wants a soul to hold it, and that two might do, for a while, if they were made into something that does not get tired. So we are going to be swords. Mine is the yellow one.\n\nWE HAVE ASKED HIM TO TAKE OUT WHAT WE REMEMBER. If we knew who we were, Papa could call us by name, and we have always come when he called. So please do not tell us. It is the only thing that we are asking.\n\n(In the other hand, smaller, and very neat:)\n\nShe wrote that. I said that we ought to be asked, when the time came. I should want to know. I should be furious. But I should want to know.\n\nPlease tell Nan that we shall be late for breakfast.' },
  { id: 'marshal_orders', name: 'The Marshal\'s Orders', kind: 'document', description: 'Folded and unfolded until it is coming apart. The seal is red.',
    body: 'To Everard Coyle, Marshal of the Kingdom.\n\nThe people of the eastern villages, and afterwards those of Ostrey, are to be gathered at one place on the south road. The ground has been chosen, and the wells are dug. Allow for four thousand.\n\nWhen the dead come up from the south they will pass through it. Should the living hold, well and good. Should they fail, you are to burn the camp, with all that is in it, before any can rise.\n\nYou need not be told what the camp is for. You will be told when.\n\nGiven under my hand on the second day of spring, three weeks before Harrowmere.\n\nThe last two words have been added afterwards, in the margin, in another ink, by somebody who was putting papers in order.\n\nThe seal is red wax. Below it, very small: "Fair copy to the Archivist, on Greywater, where the red wax is kept."' },
  { id: 'kael_file', name: 'The File on Sir Kael', kind: 'document', description: 'As thick as your fist, and all in one clear hand. It begins when you were nine.',
    body: 'KAEL, of Low Ferry. CLOSED SHELF.\n\nChosen by His Majesty from eleven children. Son of a net-maker. Asked on the ferry whether he always did as he was told, he said that it depended who was telling.\n\nTo be made a squire. To be told that he has earned it.\n\nTo be given friends, and moved away from them. The girl Marsh is fond of him. This may be useful.\n\nHis mother has died. He is to be told by letter, late, and to be refused leave. He went without it. HIS MAJESTY IS VERY PLEASED.\n\nTo be made a captain, and loved by his men, and then to be given an order that a good man cannot obey. If he obeys it, he is mine, and he is no use. If he refuses, he is nobody\'s, and he is what was asked for.\n\nThe voice has said that if I bring it such a man it will give her back.\n\nHARROWMERE. The third week of spring.\n\nThe last line is in another hand. It is shaking, and it is the King\'s.\n\n"I find that I have been hoping he will do as he is told. I have grown used to reading about him."' },
  { id: 'dispatch', name: 'King\'s Dispatch', kind: 'document', description: 'Sealed with black wax.',
    body: 'Captain,\n\nThe dead beneath the hill answer to whoever holds the blades. His Majesty has heard them answering already. He says they use his childhood name.\n\nDig faster. Do not let the men listen at the ground.' },
];

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(list.map((i) => [i.id, i]));

export const STARTING_INVENTORY: Record<string, number> = {
  steel_sword: 2, leather_armour: 1, potion: 2, ration: 3, rope: 1, tools: 1,
};
export const STARTING_EQUIPMENT: Partial<Record<EquipSlot, string>> = {
  mainHand: 'steel_sword', offHand: 'steel_sword', armour: 'leather_armour',
};
export const STARTING_GOLD = 20;
