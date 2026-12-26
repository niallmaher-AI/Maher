/** Every item in the game. To add an item, add one entry here: no other code needs to change. */

export type EquipSlot = 'mainHand' | 'offHand' | 'armour' | 'cloak' | 'trinket';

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
  { id: 'timber', name: 'Timber', kind: 'material', description: 'Sound wood, from felled trees and what the fire left behind. Used for building ({build}).' },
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
  { id: 'wooden_horse', name: 'Carved Wooden Horse', kind: 'keepsake',
    description: 'A child\'s toy, one ear worn smooth. Burned into its belly: "For Wren, from Da."' },

  // --- Documents ----------------------------------------------------------
  { id: 'decree', name: 'Royal Decree', kind: 'document', description: 'Nailed to the board in the square.',
    body: 'BY ORDER OF THE KING\n\nThe settlement of Harrowmere is found guilty of sheltering that which belongs to the Crown. Let it be emptied, and let the ground beneath it be opened.\n\nSir Kael of the Ninth Banner, having refused this order, is declared traitor. Two hundred gold to whoever brings his swords. The man himself is not required.' },
  { id: 'priest_journal', name: 'Father Aldous\'s Journal', kind: 'document', description: 'The chapel priest\'s private journal.',
    body: 'My predecessor told me the altar was not built for our prayers. It was built to hold something shut.\n\nFour stones stand about it. Their order is in the old rhyme the shepherds sing:\n\n"First the sun, that all may wake.\nThen the moon, for shadow\'s sake.\nLast the blades, where both are one.\nTouch the crown, and all\'s undone."\n\nI have never dared to try it. The stones are cold to me. I think they are waiting for someone else.' },
  { id: 'smuggler_ledger', name: 'Smugglers\' Ledger', kind: 'document', description: 'Hidden behind the tavern bar.',
    body: '...eleven casks by the cellar way, hatch under the barrels, barred from below as always. Corin has the knack of the catch and nobody else.\n\nJory broke through a wall in the store and found old stonework. Black, smooth, not ours. He heard two women talking behind it. We bricked up his little treasure room and nobody goes past the great door now.\n\nMind the pitch vents in the north passage. Wait for the flame to drop, then go.' },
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
