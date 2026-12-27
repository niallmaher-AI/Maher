/** Things in the world that Kael can use with E. Positions are x, y, z in metres. */
import type { Condition, Effect } from '../story/Script';
import { FINDS, SIDE_TRIGGERS } from './finds';

export interface InteractionDef {
  id: string;
  at: [number, number, number];
  radius?: number;
  prompt: string;
  /** Only offered while all of these are true. */
  if?: Condition[];
  /** Needed to succeed. Otherwise `refuse` is shown. */
  needs?: Condition[];
  refuse?: string;
  /** Text shown on use. */
  read?: { title: string; body: string };
  talk?: string;
  /** What Kael thinks on use. */
  thought?: string;
  do?: Effect[];
  /** Can be used again and again. Everything else is used once and remembered. */
  repeat?: boolean;
  /** Shows a faint glimmer so that small finds are not missed. */
  glint?: boolean;
  /** Hidden on purpose: no glimmer, and the dog can sniff it out. */
  secret?: boolean;
}

const U = -7, H = -20;
/** Chapter One. The mountain and the city have lists of their own, in mountain.ts and city.ts. */
export const INTERACTIONS: InteractionDef[] = [
  { id: 'set_out', at: [15, 0, 49], radius: 2.4, prompt: 'Set out for the mountain', repeat: true, if: [{ flag: 'chapter_complete' }], do: [{ run: 'set_out' }] },
  // --- The square and the streets ------------------------------------------
  { id: 'decree', at: [5.5, 0, -10.1], prompt: 'Read the notice', glint: true, read: { title: 'Royal Decree', body: '@decree' }, do: [{ give: 'decree' }, { xp: 5 }] },
  { id: 'statue', at: [-4.8, 0, -8.4], radius: 2.1, prompt: 'Look at the plinth', repeat: true, read: { title: 'A broken plinth', body: 'Only a pair of stone boots is left. The name has been struck out, but not very well.\n\n"...KAEL OF THE NINTH, who held the ford at Harrowmere."' } },
  { id: 'well', at: [0, 0, 2], radius: 2.2, prompt: 'Climb down the well', needs: [{ item: 'rope' }], refuse: 'The bucket rope has burned away. You would need a rope of your own.', do: [{ gold: 30 }, { give: 'potion' }, { xp: 15 }],
    read: { title: 'At the bottom of the well', body: 'Somebody hid their savings on a ledge here, and never came back for them.\n\nBelow the waterline the stonework changes. The village bricks stop and the blocks beneath are black, fitted without mortar, and warm. When your scabbards touch the wall it hums back at them.' } },
  { id: 'anvil', at: [23.8, 0, -4.2], radius: 1.7, prompt: 'Sharpen your blades at the anvil', needs: [{ item: 'tools' }], refuse: 'You would need tools.', do: [{ set: 'blades_sharpened' }, { xp: 10 }],
    read: { title: 'The smith\'s anvil', body: 'The forge is still hot, though nobody has fed it for months. You work the edges until they catch the light.\n\nThe swords have gone very quiet, like cats being brushed.\n\nYour attacks now deal 3 more damage.' } },
  { id: 'dispatch', at: [54.6, 0, 3.9], radius: 1.8, prompt: 'Search the soldiers\' table', glint: true, do: [{ give: 'dispatch' }, { gold: 12 }, { xp: 10 }], read: { title: 'King\'s Dispatch', body: '@dispatch' } },
  { id: 'farm_chest', at: [38, 0, 41.2], radius: 2, prompt: 'Pry up the loose floorboards', glint: true, needs: [{ item: 'tools' }], refuse: 'The boards are nailed down. You would need tools.', do: [{ give: 'brigandine' }, { xp: 10 }], read: { title: 'Under the floor', body: 'A soldier\'s coat of plates, folded round a Ninth Banner badge.\n\nSo you were not the only one who refused.\n\nEquip it from the inventory ({inventory}).' } },
  { id: 'barn_sacks', at: [-42, 0, 30], radius: 2, prompt: 'Search the grain sacks', glint: true, do: [{ gold: 18 }, { give: 'potion' }, { give: 'ration', count: 2 }] },
  { id: 'camp', at: [68.4, 0, -36.4], radius: 2.4, prompt: 'Search the abandoned camp', glint: true, do: [{ give: 'ranger_cloak' }, { gold: 8 }, { xp: 10 }], read: { title: 'The foresters\' camp', body: 'Two bedrolls, one of them never slept in. They left their good cloak, so they left in a hurry.\n\nEquip it from the inventory ({inventory}).' } },
  { id: 'stones', at: [-58, 0, 48], radius: 2.6, prompt: 'Touch the flat stone', repeat: true, do: [{ set: 'saw_stones' }], read: { title: 'The standing stones', body: 'Three symbols are cut into the stone, one after another, in a line worn smooth by hands:\n\na SUN, then a MOON, then TWO BLADES CROSSED.\n\nThere was once a fourth, a crown. Somebody has scratched it out. This was not done recently. It was done by the people who carved it.' } },
  { id: 'graves', at: [24.2, 0, 53.8], radius: 2.6, prompt: 'Look at the fresh graves', repeat: true, read: { title: 'Fresh graves', body: 'Six of them, dug by someone who knew how. No names, but each has a small thing laid on it: a thimble, a spoon, a child\'s shoe.\n\nThe seventh is open, and empty.' } },

  // --- Survivors -----------------------------------------------------------
  { id: 'cellar', at: [-40.9, 0, -21.4], radius: 2.4, prompt: 'Listen at the trapdoor', if: [{ notFlag: 'wren_freed' }], talk: 'wren_trapped', repeat: true },

  // --- The tavern ----------------------------------------------------------
  { id: 'ledger', at: [-31.7, 0, -0.6], radius: 1.7, prompt: 'Search behind the bar', glint: true, do: [{ give: 'smuggler_ledger' }, { gold: 6 }, { xp: 10 }], read: { title: 'Smugglers\' Ledger', body: '@smuggler_ledger' } },
  { id: 'hatch_above', at: [-29, 0, 2.4], radius: 2.6, prompt: 'Try the floor beneath the casks', if: [{ notFlag: 'hatch_open' }], repeat: true, read: { title: 'A hatch', body: 'The casks are empty, and the boards under them ring hollow. There is a hatch here, but it is barred from below, and the catch is cleverer than you are.' } },
  { id: 'hatch_below', at: [-29, -2.6, 3.8], radius: 2.6, prompt: 'Draw back the bar', if: [{ notFlag: 'hatch_open' }], do: [{ set: 'hatch_open' }, { say: 'The tavern hatch is open' }] },

  // --- The chapel ----------------------------------------------------------
  { id: 'journal', at: [-3.4, 0.24, 57.1], radius: 1.8, prompt: 'Read the priest\'s journal', glint: true, do: [{ give: 'priest_journal' }, { xp: 10 }], read: { title: 'Father Aldous\'s Journal', body: '@priest_journal' } },
  ...(['sun', 'moon', 'crown', 'blades'] as const).map((g): InteractionDef => ({
    id: `rune_${g}`, at: { sun: [-3.4, 0, 53.2], moon: [3.4, 0, 48.2], crown: [-3.4, 0, 48.2], blades: [3.4, 0, 53.2] }[g] as [number, number, number], radius: 1.6,
    prompt: `Touch the ${{ sun: 'sun', moon: 'moon', crown: 'crown', blades: 'crossed blades' }[g]}`, if: [{ notFlag: 'altar_open' }], repeat: true, do: [{ run: `rune_${g}` }] })),

  // --- The tunnels ---------------------------------------------------------
  { id: 'false_wall', at: [-34.4, U, 20], radius: 1.9, prompt: 'Pry out the loose bricks', if: [{ notFlag: 'hoard_open' }], needs: [{ item: 'tools' }], refuse: 'The mortar is fresh and badly mixed. With a tool you could have this down.', do: [{ set: 'hoard_open' }, { xp: 15 }] },
  { id: 'hoard', at: [-41.2, U, 20], radius: 1.9, prompt: 'Open Jory\'s chest', do: [{ gold: 60 }, { give: 'dusk_amulet' }, { xp: 20 }], read: { title: 'Jory\'s hoard', body: 'Coin, mostly clipped. And beneath it, wrapped in a shirt, an amulet that no smuggler ever made: half gold, half black glass.\n\nBoth swords say the same word at the same moment. You do not know the language.\n\nEquip it from the inventory ({inventory}) for more Spirit Energy.' } },
  { id: 'store_crate', at: [-24.4, U, 24.4], radius: 1.8, prompt: 'Search the crates', glint: true, do: [{ give: 'potion' }, { give: 'ration' }] },
  { id: 'tomb', at: [2.6, U, 62], radius: 1.9, prompt: 'Read the tomb', repeat: true, read: { title: 'A priest\'s tomb', body: '"ALDRIC, FIRST KEEPER OF THE CHAPEL.\nHe was asked what lay below.\nHe said: a promise."' } },
  { id: 'great_door', at: [-17.4, U, 42], radius: 2.3, prompt: 'Examine the great door', if: [{ notFlag: 'door_open' }], talk: 'great_door', repeat: true },

  // --- The sanctuary -------------------------------------------------------
  { id: 'mural_a', at: [16, H, 55], radius: 2.6, prompt: 'Study the carving', repeat: true, read: { title: 'The first carving', body: 'Figures with long hands stand round a forge. Two of them have lain down on it. Nobody is holding them there.\n\nIn the next panel there are two swords, and two empty places in the circle.' } },
  { id: 'mural_b', at: [25, H, 29], radius: 2.6, prompt: 'Study the carving', repeat: true, read: { title: 'The second carving', body: 'An army stands in rows beneath a hill, eyes closed. Above them, on the grass, children are flying a kite.\n\nA single figure in the front row has its eyes open. It is wearing a crown.' } },
  { id: 'altar', at: [18.6, H + 0.66, 42], radius: 2.3, prompt: 'Read the inscription', if: [{ notFlag: 'read_prophecy' }], talk: 'prophecy', repeat: true },
  { id: 'altar_again', at: [21.8, H + 0.66, 42], radius: 1.9, prompt: 'Read the inscription again', if: [{ flag: 'read_prophecy' }], talk: 'prophecy_again', repeat: true },
  { id: 'portal', at: [17.6, H + 0.4, 42], radius: 1.9, prompt: 'Step into the light', if: [{ flag: 'trial_unity' }], do: [{ run: 'return_to_surface' }], repeat: true },
  ...[[15, 73], [25, 73], [25, 66.5]].map(([x, z], i): InteractionDef => ({ id: `mirror_${i}`, at: [x, H, z], radius: 1.9, prompt: 'Turn the mirror', if: [{ flag: 'read_prophecy' }, { notFlag: 'light_solved' }], repeat: true, do: [{ run: `mirror_${i}` }] })),
  { id: 'light_retry', at: [20, H, 70.6], radius: 2.4, prompt: 'Face the Echo', if: [{ flag: 'light_solved' }, { notFlag: 'trial_light' }], repeat: true, do: [{ run: 'fight_light' }] },
  ...[[14.6, 21], [25.4, 18], [20, 6.2]].map(([x, z], i): InteractionDef => ({ id: `obelisk_${i}`, at: [x, H, z], radius: 2.2, prompt: 'Shatter the obelisk', if: [{ flag: 'trial_light' }, { notFlag: 'shadow_solved' }], repeat: true, do: [{ run: `obelisk_${i}` }] })),
  { id: 'shadow_retry', at: [20, H, 19.6], radius: 2.4, prompt: 'Face the Shade', if: [{ flag: 'shadow_solved' }, { notFlag: 'trial_shadow' }], repeat: true, do: [{ run: 'fight_shadow' }] },

  ...FINDS,
];

/** Places that trigger something when Kael walks into them. */
export interface TriggerDef { id: string; at: [number, number, number]; radius: number; if?: Condition[]; /** Kael's thoughts, shown without stopping the game. */ thought?: string; do?: Effect[] }
export const TRIGGERS: TriggerDef[] = [
  { id: 'intro', at: [0, 0, -76], radius: 8, thought: 'Harrowmere. Five months, and it is still smoking. No fire lasts that long.' },
  { id: 'gate', at: [1.4, 0, -67], radius: 5, thought: 'The gate was forced from the outside. I remember who gave the order. I remember who I told to run.' },
  { id: 'reached_square', at: [0, 0, -7], radius: 9, thought: 'The swords are humming. Not at me. At something under my feet.', do: [{ set: 'reached_square' }] },
  { id: 'near_chapel', at: [0, 0, 38], radius: 5, if: [{ flag: 'corin_lost' }, { notFlag: 'altar_open' }], thought: 'Father Aldous kept a journal. If anyone knew what is under this place, he did.' },
  { id: 'corin_road', at: [0, 0, 25], radius: 6.5, if: [{ notFlag: 'corin_resolved' }], do: [{ run: 'meet_corin' }] },
  { id: 'corin_chapel', at: [0, 0, 42], radius: 5, if: [{ notFlag: 'corin_resolved' }], do: [{ run: 'meet_corin' }] },
  { id: 'underground', at: [-29, U, 12], radius: 3.5, do: [{ set: 'entered_underground' }], thought: 'Brandy, pitch, and something older under both.' },
  { id: 'underground_crypt', at: [0, U, 60], radius: 4, do: [{ set: 'entered_underground' }], thought: 'The chapel is young. This is not.' },
  { id: 'vents_warning', at: [-29, U, 25], radius: 3, if: [{ notFlag: 'vents_off' }, { notFlag: 'corin_saved' }], thought: 'Pitch vents. Wait for the flame to drop, then move.' },
  { id: 'vents_corin', at: [-29, U, 23.4], radius: 3.4, if: [{ flag: 'corin_saved' }, { notFlag: 'corin_left' }, { notFlag: 'vents_off' }], do: [{ run: 'corin_vents' }] },
  { id: 'corin_leaves', at: [-21.5, U, 42], radius: 2.6, if: [{ flag: 'corin_saved' }, { notFlag: 'corin_left' }], do: [{ run: 'corin_farewell' }] },
  { id: 'hall', at: [9, H, 42], radius: 4, thought: 'Nobody built this for a village. The village was built to forget it.' },
  { id: 'light_chamber', at: [20, H, 61.5], radius: 2.6, if: [{ notFlag: 'light_solved' }], thought: 'Mirrors, a flame, and a seal in the shape of a sun. The light has to be carried there.' },
  { id: 'shadow_chamber', at: [20, H, 22.6], radius: 2.6, if: [{ flag: 'trial_light' }, { notFlag: 'shadow_solved' }], do: [{ run: 'shadow_intro' }] },
  { id: 'unity', at: [45.5, H, 42], radius: 3.4, if: [{ flag: 'trial_shadow' }, { notFlag: 'trial_unity' }], do: [{ run: 'fight_unity' }] },
  ...SIDE_TRIGGERS,
];
