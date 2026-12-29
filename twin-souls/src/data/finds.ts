/**
 * Hidden places and side stories: more things to find, using the same small language as interactions.ts.
 * `secret` finds have no glimmer. Kael has to look for them, or have a dog with a good nose.
 */
import type { InteractionDef, TriggerDef } from './interactions';

const U = -7;
export const FINDS: InteractionDef[] = [
  // --- Names for the graves -------------------------------------------------
  { id: 'token_bobbin', at: [11, 0, -26], radius: 1.8, prompt: 'Pick up the lace bobbin', glint: true, do: [{ give: 'token_bobbin' }, { set: 'names_asked' }, { xp: 5 }], read: { title: 'A lace bobbin', body: 'Bone, worn thin in the middle. Two letters are scratched into the end: E.M.\n\nSomebody would know whose this was.' } },
  { id: 'token_whistle', at: [-12.2, 0, 27], radius: 1.8, prompt: 'Pick up the whistle', glint: true, do: [{ give: 'token_whistle' }, { set: 'names_asked' }, { xp: 5 }], read: { title: 'A bone whistle', body: 'A shepherd\'s whistle, bitten at the mouthpiece. It still has a note in it, but only one.\n\nSomebody would know whose this was.' } },
  { id: 'token_band', at: [-55, 0, -20], radius: 1.8, prompt: 'Pick up the ring', glint: true, do: [{ give: 'token_band' }, { set: 'names_asked' }, { xp: 5 }], read: { title: 'A brass wedding band', body: 'Too cheap to steal. Inside, in tiny careful letters: "J. to A., and no refunds."\n\nSomebody would know whose this was.' } },
  { id: 'graves_named', at: [23.4, 0, 51.4], radius: 2.4, prompt: 'Say the names', if: [{ flag: 'names_known' }, { notFlag: 'graves_named' }],
    do: [{ set: 'graves_named' }, { xp: 40 }, { decision: 'names', text: 'You gave three of Harrowmere\'s dead their names back.' }],
    read: { title: 'Three names', body: 'You say them aloud, one at each marker, and cut the letters with the point of a knife.\n\nEDDA MARSH, who made lace.\nCOL REEVE, who minded sheep.\nANNEKE VOSS, who kept a cheap ring all her life.\n\nThe wind drops. Neither sword says anything, and for once it feels like courtesy.' } },

  // --- The smith's last work --------------------------------------------------
  { id: 'strongbox', at: [26.6, 0, -3.4], radius: 2, prompt: 'Open the smith\'s strongbox', needs: [{ item: 'smith_key' }], refuse: 'Good iron, and a better lock. The smith would have kept the key close. Very close.',
    do: [{ take: 'smith_key' }, { give: 'hauberk' }, { set: 'strongbox_open' }, { xp: 25 }], read: { title: 'The smith\'s last work', body: 'Rings of steel, each one closed by hand. A tag is tied to the collar.\n\n"For Sir K., who will argue about the price. There is no price. Garrick."\n\nIt was finished the day before the soldiers came.\n\nEquip it from the inventory ({inventory}).' } },

  // --- Hesper's ewe -----------------------------------------------------------
  { id: 'ewe', at: [58, 0, -28], radius: 2.4, prompt: 'Cut the ewe free', if: [{ notFlag: 'ewe_freed' }], needs: [{ item: 'tools' }], refuse: 'The wire is twisted tight. You would need tools.', do: [{ set: 'ewe_freed' }, { xp: 15 }],
    read: { title: 'A snare', body: 'Poacher\'s wire, meant for a hare. The ewe has worn a circle in the ash going round it.\n\nShe stands quite still while you cut. Then she looks at you as if you had been late, and sets off west without a backward glance.' } },

  // --- A letter for Brannoc ---------------------------------------------------
  { id: 'bee_letter', at: [55.6, 0, 20], radius: 1.9, prompt: 'Search the soldier\'s satchel', glint: true, do: [{ give: 'bee_letter' }, { set: 'letter_found' }, { gold: 5 }, { xp: 10 }], read: { title: 'An undelivered letter', body: '@bee_letter' } },

  // --- Secrets on the surface ---------------------------------------------------
  { id: 'secret_tree', at: [48, 0, -8], radius: 1.9, secret: true, prompt: 'Reach into the hollow trunk', do: [{ gold: 14 }, { give: 'potion' }, { xp: 10 }], read: { title: 'The hollow tree', body: 'A purse, a bottle, and a scrap of paper: "If you are reading this, Marn, it was a good hiding place and I was right."' } },
  { id: 'secret_hearth', at: [-11, 0, -58], radius: 1.8, secret: true, prompt: 'Lift the loose hearthstone', needs: [{ item: 'tools' }], refuse: 'One stone rocks underfoot. You would need tools to lift it.', do: [{ gold: 22 }, { give: 'ration' }, { xp: 10 }], read: { title: 'Under the hearth', body: 'Coins sewn into a sock, and bread wrapped in waxed cloth, still good.\n\nThey had packed to leave. They had been going to leave in the morning.' } },
  { id: 'secret_box', at: [-57.4, 0, -3], radius: 1.8, secret: true, prompt: 'Open the little tin box', do: [{ gold: 3 }, { give: 'potion' }, { xp: 10 }], read: { title: 'Property of Wren and Tam', body: 'KEEP OUT, says the lid. THIS MEANS YOU, DA.\n\nInside: three coins, a blue feather, a medicine bottle "for emergencys", and a drawing of a knight with two swords. He is smiling. He has been given very large ears.' } },
  { id: 'secret_mill', at: [61, 0, -13.6], radius: 2.4, secret: true, prompt: 'Look at the sluice gate', do: [{ set: 'saw_mill' }, { xp: 25 }], read: { title: 'The mill race', body: 'You held this gate open with your back for an hour while they crawled through beneath it. The channel is dry now.\n\nAll along the stones, at the height of a person on hands and knees, are the prints of sooty hands. You count them. You had always said forty.\n\nIt was sixty-one.' } },
  { id: 'secret_shrine', at: [-65, 0, 13], radius: 2.2, secret: true, prompt: 'Leave food at the shrine', needs: [{ item: 'ration' }], refuse: 'A shepherd\'s shrine. People used to leave bread here. You have none.', do: [{ take: 'ration' }, { set: 'shrine_blessed' }, { xp: 15 }], read: { title: 'The shepherds\' shrine', body: 'A worn stone woman, holding either a lamb or a loaf. There are crumbs at her feet, and they are not old.\n\nYou set the bread down. The ache you have carried in your shoulder since the ford is gone.\n\nYour maximum health is 10 higher.' } },
  { id: 'secret_yard', at: [30.4, 0, 65], radius: 2, secret: true, prompt: 'Dig where the earth is soft', needs: [{ item: 'tools' }], refuse: 'The earth here has been turned. You would need something to dig with.', do: [{ give: 'potion', count: 2 }, { xp: 15 }], read: { title: 'Outside the wall', body: 'A box, buried just beyond holy ground, with a priest\'s neat label: "For whoever comes back. I knew that somebody would. A."\n\nTwo bottles, packed in straw.' } },

  // --- Secrets below -------------------------------------------------------------
  { id: 'secret_niche', at: [-34.3, U, 44.7], radius: 1.9, secret: true, prompt: 'Feel behind the loose stone', do: [{ gold: 25 }, { give: 'potion' }, { xp: 10 }], read: { title: 'Jory\'s other hiding place', body: 'A purse and a bottle, and a note: "This is NOT the real hoard so stop looking. J."' } },
  { id: 'secret_roll', at: [-2.6, U, 64], radius: 1.9, secret: true, prompt: 'Look behind the tomb', do: [{ give: 'keepers_roll' }, { xp: 20 }], read: { title: 'The Keepers\' Roll', body: '@keepers_roll' } },
];
export const SECRETS = FINDS.filter((f) => f.secret).map((f) => f.id);

export const SIDE_TRIGGERS: TriggerDef[] = [
  { id: 'near_smithy', at: [21, 0, -2], radius: 6, if: [{ notFlag: 'dog_friend' }], thought: 'Something is breathing in there. Too fast for a man.' },
  { id: 'near_tam', at: [-46, 0, -9.5], radius: 4.5, if: [{ notFlag: 'tam_met' }], thought: 'A floorboard. Somebody is trying very hard to be quiet.' },
  { id: 'near_stones', at: [-50, 0, 40], radius: 6, if: [{ notFlag: 'hesper_met' }], thought: 'Somebody is singing. An old tune, and not a sad one.' },
  { id: 'near_ewe', at: [56, 0, -20], radius: 7, if: [{ notFlag: 'ewe_freed' }], thought: 'A sheep, and an angry one. It sounds caught.' },
];
