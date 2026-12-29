/**
 * Chapter Two inside the fortress: its people, their stories, what is hidden there and what the Quartermaster sells.
 * mountain.ts joins these lists to those of the pass. The plan of the place is in world/CairnholdShape.ts.
 */
import type { MaterialId } from './buildables';
import type { Conversation } from './dialogue';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';
import type { LookId } from '../player/PersonModel';
import { WARD } from '../world/CairnholdShape';

const Y = WARD.y, WALK = WARD.walk;

/** Everyone who lives in the ward, with where they stand and which way they face. */
export interface Resident { id: string; name: string; look: LookId; at: readonly [number, number, number, number]; /** Where they are once this flag is set. */ later?: { flag: string; at: readonly [number, number, number, number] } }
export const RESIDENTS: Resident[] = [
  { id: 'pell', name: 'Quartermaster Pell', look: 'pell', at: [1012.6, Y, 89.6, 0.1] },
  { id: 'ansel', name: 'Ansel', look: 'ansel', at: [993.2, Y, 110.9, 1.9] },
  { id: 'lowrie', name: 'Lowrie', look: 'lowrie', at: [1002.6, Y, 104.2, -0.8] },
  { id: 'jem', name: 'Jem', look: 'garrison', at: [992, 64, 132.6, 1.57] },
  { id: 'piers', name: 'Piers', look: 'garrison', at: [1008, 64, 132.6, -1.57], later: { flag: 'towers_met', at: [993.9, 64, 132.4, -1.4] } },
];
/** Sergeant Kerrow comes down to the fire once the watch is known to be missing. */
export const KERROW_FIRE = [1003.4, Y, 110.4, -2.6] as const;

export const CAIRNHOLD_PLACES = [
  { id: 'lower_ward', name: 'The Lower Ward', x: 1001, z: 104, radius: 12 },
  { id: 'west_wall', name: 'The West Wall', x: 978, z: 114, radius: 5 },
  { id: 'west_bastion', name: 'The West Bastion', x: 980, z: 129, radius: 6 },
  { id: 'east_tower', name: 'The East Tower', x: 1026, z: 114, radius: 4 },
  { id: 'high_tower', name: 'The General\'s Tower', x: 1026, z: 130, radius: 4 },
];

export const CAIRNHOLD_QUEST: QuestStep[] = [
  { id: 'm_ward', done: 'm_ward_seen', objective: 'Go through the inner door into Cairnhold', target: [1001, Y, 92], xp: 10 },
  { id: 'm_pell', done: 'm_pell_met', objective: 'Speak to the Quartermaster at his stores', target: [1012.6, Y, 91.6], xp: 10 },
  { id: 'm_watch', done: 'm_watch_found', objective: 'Climb the stair to the west wall and find out why the watch has not answered', target: [980, WALK, 129], xp: 30 },
  { id: 'm_report', done: 'm_reported', objective: 'Tell Sergeant Kerrow about the west watch. She has come down to the fire in the ward', target: [1003.4, Y, 110.4], xp: 15 },
  { id: 'm_roll', done: 'm_roll_called', objective: 'Sit down at the fire for the calling of the roll', target: [1001, Y, 108.6], xp: 30 },
];

export const CAIRNHOLD_STORIES: SideStory[] = [
  { title: 'The two towers', started: ['jem_met', 'piers_met', 'towers_asked'], done: 'towers_met', finished: 'Jem and Piers keep one watch now, and one fire.',
    steps: [{ flag: 'towers_bridged', text: 'The bridge between the hall towers is whole. Go up to one of the watchmen.' }, { flag: 'jem_met', text: 'Jem believes that Piers, in the tower opposite, died on the first night. Build a bridge from one tower to the other.' }, { flag: 'piers_met', text: 'Piers believes that Jem, in the tower opposite, died on the first night. Build a bridge from one tower to the other.' }, { text: 'Two watchmen keep the towers beside the hall. The stairs are gone, but ladders from the north end of the west wall would reach one of them.' }] },
  { title: 'The missing page', started: ['pell_asked', 'page_found'], done: 'pell_settled', finished: 'Quartermaster Pell has stopped recounting that winter.',
    steps: [{ flag: 'page_found', text: 'The page from Pell\'s ledger shows who stopped the food. Decide whether Pell should see it.' }, { text: 'Pell\'s ledger is missing the page for the last winter. The granary was bricked up with its loft still open to the sky.' }] },
  { title: 'The unsent letter', started: ['ansel_asked', 'letter_found'], done: 'ansel_settled', finished: 'Ansel has his letter back.',
    steps: [{ flag: 'letter_found', text: 'Take the letter to Ansel, the drummer. It is still sealed.' }, { text: 'Ansel the drummer wrote a letter home and cannot find it. He slept in the bunks by the east wall.' }] },
];

export const CAIRNHOLD_PATROLS: PatrolDef[] = [
  { id: 'bastion_nameless', level: 'surface', y: WALK, members: ['nameless_spearman', 'nameless_spearman'], route: [[974.6, 134], [986, 134]], speed: 0.8, loot: [['potion', 1]],
    bark: 'Those are not the watch. They came up out of the floor.', ambush: { hide: [[974.4, 133.8], [986.4, 134.2]], area: { minX: 974, maxX: 986, minZ: 125.5, maxZ: 131.5 } } },
];

/** Heaps in the ward. With what Pell sells, there is always enough for every climb. */
export const CAIRNHOLD_PILES: { id: string; x: number; z: number; material: MaterialId }[] = [
  ...([[984.5, 118], [987, 121.5], [1012.5, 104], [1010, 119], [1013, 126.5], [1018, 111], [992, 90], [986.5, 92.5]] as const).map(([x, z], i) => ({ id: `timber:ward-${i}`, x, z, material: 'timber' as const })),
  { id: 'stone:ward-0', x: 1019.5, z: 107.5, material: 'stone' }, { id: 'stone:ward-1', x: 1015, z: 112.5, material: 'stone' },
];

export const CAIRNHOLD_INTERACTIONS: InteractionDef[] = [
  { id: 'mail_stand', at: [978, WALK, 111], radius: 1.8, prompt: 'Take the mail from its stand', do: [{ give: 'garrison_mail' }, { set: 'mail_found' }, { xp: 10 }],
    read: { title: 'An armourer\'s stand', body: 'The mail has been oiled this week. A tag hangs from the collar.\n\n"Spare. Sign for it. Pell will know if you do not."\n\n(Open your inventory ({inventory}) to put it on.)' } },
  { id: 'broken_stair', at: [979.6, WALK, 131.4], radius: 2.2, prompt: 'Look down the broken stair', if: [{ flag: 'beat_bastion_nameless' }], do: [{ set: 'm_watch_found' }, { xp: 20 }],
    read: { title: 'The west watch', body: 'The iron grating over the old stair has been bent upwards. From beneath.\n\nTwo helmets have been set down side by side on the top step, straps tucked in, as men leave them when they mean to come back. The lantern beside them is still burning.\n\nThere is no sign of a fight. They took off their helmets and went down.' } },
  { id: 'hall_door', at: [1000, Y, 131.8], radius: 2.2, prompt: 'Knock at the hall door', repeat: true, if: [{ notFlag: 'm_rank_stilled' }],
    read: { title: 'The Hall of the Banner', body: 'A courteous voice answers from the other side of the door.\n\n"The General knows that you are here, sir. He asks you to make yourself at home. He will send for you, and he says that you are not to think of it as waiting."' } },
  { id: 'dawnglass', at: [1026, 60, 113], radius: 1.8, prompt: 'Take the glass from the broken lantern', secret: true, do: [{ give: 'dawnglass_pommel' }, { set: 'dawnglass_found' }, { xp: 30 }],
    read: { title: 'The dawn lantern', body: 'The mirrors are gone and the frame has rusted, but the glass in the middle is warm, and there is a little of some long-ago sunrise still in it.\n\nSolara makes a small sound, like somebody recognising a tune.' } },
  { id: 'roll_ring', at: [1000, 64, 132.3], radius: 2, prompt: 'Take the ring from its nail', secret: true, do: [{ give: 'roll_ring' }, { set: 'roll_ring_found' }, { xp: 25 }],
    read: { title: 'A stone between the towers', body: 'You could not have read this from anywhere else.\n\nHERE THE FIRST ROLL-KEEPER HUNG UP HIS RING,\nHAVING LOST NOBODY.\n\nUnderneath, in chalk, in a hand like Sergeant Kerrow\'s: "Show-off."' } },
  { id: 'old_plate', at: [1026, 70, 129.8], radius: 2, prompt: 'Lift the armour down', secret: true, do: [{ give: 'thrale_plate' }, { set: 'old_plate_found' }, { xp: 60 }],
    read: { title: 'The General\'s old plate', body: 'It has been polished once, and then left here for the wind. A general\'s gold star has been unpicked from the shoulder and laid on the breastplate, quite straight.\n\nBeneath it is a card, in a very even hand.\n\n"I was proud of this. O.T."' } },
  { id: 'ledger_page', at: [1017.4, 56.5, 119], radius: 1.8, prompt: 'Pick up the page', secret: true, do: [{ give: 'ledger_page' }, { set: 'page_found' }, { xp: 20 }], read: { title: 'A page from a ledger', body: '@ledger_page' } },
  { id: 'ansel_letter', at: [1018.6, Y, 98.9], radius: 1.7, prompt: 'Pick up the letter under the bunk', glint: true, do: [{ give: 'ansel_letter' }, { set: 'letter_found' }, { xp: 10 }] },
  { id: 'roll_fire', at: [1001, Y, 108.6], radius: 2.4, prompt: 'Sit down for the roll', if: [{ flag: 'm_reported' }, { notFlag: 'm_roll_called' }], repeat: true, do: [{ run: 'roll_call' }] },
  { id: 'bunks', at: [1018, Y, 100.8], radius: 1.4, prompt: 'Look at the bunks', repeat: true, read: { title: 'The bunks', body: 'Every blanket has been folded to the same width. None of them has been slept in for longer than you have been alive.\n\nOn one pillow somebody has left a sprig of dry heather, and on the next a note: "Stop leaving me heather."' } },
];

export const CAIRNHOLD_TRIGGERS: TriggerDef[] = [
  { id: 'c_ward', at: [1001, Y, 91], radius: 5, if: [{ flag: 'm_arrived' }], do: [{ set: 'm_ward_seen' }], thought: 'A cooking fire with nothing in the pot. Bunks, all made. They have kept everything except their lives.' },
  { id: 'c_wall', at: [981.5, WALK, 101], radius: 3, thought: 'Nobody at the head of the stair. Kerrow would have words about that.' },
  { id: 'c_east', at: [1024, WALK, 101], radius: 3.5, if: [{ notFlag: 'dawnglass_found' }], thought: 'The wall has fallen away here. There is a light in that tower, and it is a little higher than I am. A ramp first, then a bridge.' },
  { id: 'c_high', at: [1026, 60, 116], radius: 3, if: [{ notFlag: 'old_plate_found' }], thought: 'The last tower. Four ladders, one above the other. Somebody carried something heavy up there once.' },
  { id: 'c_twins', at: [986, WALK, 130], radius: 4, if: [{ flag: 'beat_bastion_nameless' }, { notFlag: 'towers_met' }], thought: 'There is a lamp on the tower above me, and another across the gap. Two ladders would take me up.' },
];

const RUMOUR = 12;
/** What Pell charges. He has heard how Kael treats the dead (see data/reputation.ts), and it is noted against his name. */
const PRICES = { usual: { potion: 14, ration: 4, timber: 6, stone: 5 }, kind: { potion: 11, ration: 3, timber: 5, stone: 4 }, wary: { potion: 18, ration: 6, timber: 8, stone: 7 } };
/** Two lines of conversation: his list, and the same list again after something has been sold. */
function stall(who: keyof typeof PRICES, opening: string, after: string): Conversation['nodes'] {
  const p = PRICES[who], buy = (text: string, price: number, item: string, count = 1) => ({ text, tag: `${price} gold`, if: [{ gold: price }], do: [{ gold: -price }, { give: item, count }], to: `sold_${who}` });
  const choices = [buy('Healing Potion', p.potion, 'potion'), buy('Food Ration', p.ration, 'ration'), buy('Five timber', p.timber, 'timber', 5), buy('Five stone', p.stone, 'stone', 5), { text: '"That is all."', to: 'hub' }];
  return { [`shop_${who}`]: { who: 'Quartermaster Pell', text: opening, choices }, [`sold_${who}`]: { who: 'Quartermaster Pell', text: after, choices } };
}
const rumour = (text: string, id: string) => ({ text, tag: `${RUMOUR} gold`, if: [{ gold: RUMOUR }, { notFlag: `rumour_${id}` }], do: [{ gold: -RUMOUR }, { set: `rumour_${id}` }], to: `r_${id}` });

export const CAIRNHOLD_DIALOGUE: Record<string, Conversation> = {
  // =========================================================================
  // QUARTERMASTER PELL
  // =========================================================================
  pell: {
    start: [{ if: [{ notFlag: 'm_pell_met' }], node: 'a' }, { node: 'hub' }],
    nodes: {
      a: { text: 'A thin man in a leather apron is counting pegs into a tin. He holds up one finger until he has finished, writes the number down, and only then looks at you.', to: 'b' },
      b: { who: 'Quartermaster Pell', text: 'Forty. There were forty yesterday, but one likes to be sure. You are the living gentleman. Kael, two swords, boots wiped. It is all in the Sergeant\'s chit.', to: 'c' },
      c: { who: 'Quartermaster Pell', text: 'The General will see you when he sends for you. In the meantime you may be able to do us a kindness. The west watch did not send down for their lamp oil.', to: 'd' },
      d: { who: 'Quartermaster Pell', text: 'Two men. Dunn and Ferris. They cannot use the oil, you understand. But they send down for it every evening, and I enter it, and this evening they did not. I do not like a blank line.',
        do: [{ set: 'm_pell_met' }], choices: [
          { text: '"I will go up and look."', to: 'go' },
          { text: '"Why not send one of your own?"', to: 'own' },
        ] },
      own: { who: 'Quartermaster Pell', text: 'I did. He came back and said that he had not cared for it. That is all I could get out of him, and he was at the siege of Carrow.', to: 'go' },
      go: { who: 'Quartermaster Pell', text: 'The stair is by the west wall. All my other business is here, if you need anything. I take the King\'s coin. We have no quarrel with the coin.', to: 'hub' },
      hub: { who: 'Quartermaster Pell', text: 'What may I enter you for?',
        choices: [
          { text: '"Show me what you sell."', if: [{ known: 'mercy' }], to: 'shop_kind' },
          { text: '"Show me what you sell."', if: [{ known: 'deceit' }], to: 'shop_wary' },
          { text: '"Show me what you sell."', if: [{ notKnown: 'mercy' }, { notKnown: 'deceit' }], to: 'shop_usual' },
          { text: '"What do people talk about here?"', to: 'rumours' },
          { text: '"What are you counting?"', if: [{ notFlag: 'pell_asked' }, { notFlag: 'pell_settled' }], to: 'count' },
          { text: 'Tell him about the page from his ledger.', if: [{ item: 'ledger_page' }, { notFlag: 'pell_settled' }], to: 'page', tag: 'A page from a ledger' },
          { text: '"How are the stores?"', if: [{ flag: 'pell_settled' }], to: 'after' },
          { text: '"Nothing today."' },
        ] },
      ...stall('usual', 'No arms and no armour. Those are signed for, not sold. Everything else has a price, and the price is what it was.', 'Entered. Anything further?'),
      ...stall('kind', 'No arms and no armour. Those are signed for, not sold. For the rest, there is a garrison rate. It is for those who are good to the men. I have been told that you are, and I have made a note of it.', 'Entered, at the garrison rate. Anything further?'),
      ...stall('wary', 'No arms and no armour. For the rest, I have added a deposit. I am told that you say things to people that turn out not to be so. I do not judge, sir. I only enter it.', 'Entered, with the deposit. Anything further?'),
      rumours: { who: 'Quartermaster Pell', text: 'I do not gossip. I do, however, keep a note of what is said, and a note is an item like any other.', choices: [
        rumour('"Tell me about the east wall."', 'east'), rumour('"Tell me about the towers by the hall."', 'hall'), rumour('"Tell me about the General."', 'high'), { text: '"I will keep my money."', to: 'hub' },
      ] },
      r_east: { who: 'Quartermaster Pell', text: 'The east tower had a dawn lantern. It lit itself at sunrise, or so the men said. The wall fell and the frame broke, and I wrote the glass off as lost. I have never been satisfied that it was.', to: 'rumours' },
      r_hall: { who: 'Quartermaster Pell', text: 'The first roll-keeper left his ring somewhere about the hall towers. It is on my list as "displayed". Nobody has been able to tell me where one stands to see it.', to: 'rumours' },
      r_high: { who: 'Quartermaster Pell', text: 'On the night the King\'s letter came, the General went up to the highest tower in full plate. He came down in his shirt. It was eleven degrees below freezing. He has not mentioned it, and so neither have I.', to: 'rumours' },
      count: { who: 'Quartermaster Pell', text: 'The last winter. I had flour for ninety days, and it lasted sixty-one. So I made a mistake. I have been through the ledger every night to find where, but there is a page gone.', do: [{ set: 'pell_asked' }], to: 'count2' },
      count2: { who: 'Quartermaster Pell', text: 'Four hundred and twelve people. I should just like to know where I went wrong.', to: 'hub' },
      page: { text: 'The page is in the King\'s own clerk\'s writing, not Pell\'s. The food did not run out because of any mistake. Pell sets down his pen, and waits.',
        choices: [
          { text: 'Give him the page. He should know who did this.', to: 'show', do: [{ take: 'ledger_page' }, { set: 'pell_settled', to: 'shown' }, { xp: 30 }, { decision: 'pell_page', text: 'You showed Quartermaster Pell the missing page. He knows now that the King stopped the food.' }] },
          { text: 'Keep the page. "I found your sum. Your count was right."', to: 'keep', do: [{ set: 'pell_settled', to: 'kept' }, { xp: 30 }, { decision: 'pell_page', text: 'You told Quartermaster Pell that his count was right, and kept the rest of the page to yourself.' }] },
          { text: 'Say nothing yet.', to: 'hub' },
        ] },
      show: { text: 'He reads it as he would read any invoice, with one finger under the line. When he gets to the seal he reads it again. Then he opens the ledger, and rules a neat double line beneath that winter.', to: 'show2' },
      show2: { who: 'Quartermaster Pell', text: 'So it was theft. I shall have to re-enter it. One does not write off a theft, Sir Kael. One presents the bill.', to: 'hub' },
      keep: { who: 'Quartermaster Pell', text: 'Right? The whole column?', to: 'keep2' },
      keep2: { text: 'He looks down at the tin of pegs for some time. Then he puts the lid on it, and puts it away on the shelf behind him, where there is a clean square in the dust.', to: 'keep3' },
      keep3: { who: 'Quartermaster Pell', text: 'You are not telling me all of it. I know what a short delivery looks like. But thank you. I believe I shall sit down.', to: 'hub' },
      after: { who: 'Quartermaster Pell', text: 'Rotted, every scrap, the winter after we did. I still turn the sacks. But I only count them once.', to: 'hub' },
    },
  },

  // =========================================================================
  // ANSEL, THE DRUMMER
  // =========================================================================
  ansel: {
    start: [{ if: [{ notFlag: 'ansel_met' }], node: 'a' }, { node: 'hub' }],
    nodes: {
      a: { text: 'A boy of perhaps sixteen is sitting very upright beside a drum that is nearly as big as he is. He stands up when he sees the swords, and then looks as if he wishes he had not.', do: [{ set: 'ansel_met' }], to: 'b' },
      b: { who: 'Ansel', text: 'Ansel, sir, drummer. Are you really warm? Lowrie said you would be warm. I am not being rude, sir. I only forget what it was like.', to: 'hub' },
      hub: { who: 'Ansel', text: 'Did you want something played, sir?',
        choices: [
          { text: 'Take out his letter.', if: [{ item: 'ansel_letter' }, { notFlag: 'ansel_settled' }], to: 'letter', tag: 'A sealed letter' },
          { text: '"Have you family?"', if: [{ notFlag: 'ansel_asked' }, { notFlag: 'ansel_settled' }], to: 'family' },
          { text: '"When do you play?"', to: 'play' },
          { text: '"Do you hear anything at night?"', if: [{ flag: 'm_watch_found' }], to: 'under' },
          { text: '"Not now, Ansel."' },
        ] },
      family: { who: 'Ansel', text: 'I had a mam. I wrote to her, the week they shut the pass, and I put it somewhere safe. I put it somewhere so safe that I have never found it. It was when I had the bunk by the east wall.', do: [{ set: 'ansel_asked' }], to: 'family2' },
      family2: { who: 'Ansel', text: 'It is silly. She will be dead now too. But I should like to know what I said.', to: 'hub' },
      play: { who: 'Ansel', text: 'Dawn, dusk, and the roll. The Sergeant reads and I keep it steady underneath, so that nobody comes in early. They used to come in early. They were so keen to be there.', to: 'hub' },
      under: { who: 'Ansel', text: 'There is somebody else keeping time, sir. Under the floor. It is very good. I have been trying not to join in.', to: 'hub' },
      letter: { text: 'He knows the seal at once: a thumbprint, small, in candle wax. He does not reach for it. "Would you read it to me, sir? Or, no. I do not know. You choose."',
        choices: [
          { text: 'Break the seal, and read it to him.', to: 'read', do: [{ take: 'ansel_letter' }, { set: 'ansel_settled', to: 'read' }, { xp: 25 }, { decision: 'ansel_letter', text: 'You broke the seal on Ansel\'s letter, and read him what he had written home.' }] },
          { text: 'Put it in his hand, still sealed.', to: 'sealed', do: [{ take: 'ansel_letter' }, { set: 'ansel_settled', to: 'sealed' }, { xp: 25 }, { decision: 'ansel_letter', text: 'You gave Ansel his letter with the seal unbroken.' }] },
          { text: 'Put it away again for now.', to: 'hub' },
        ] },
      read: { who: 'Kael, reading', text: '"Dear Mam. It is cold, but they let me keep the drum indoors, so I sleep beside it. The Sergeant says that I have the best hands in the company. Do not tell Da, he will only say it is noise. They say the pass will open in spring. Do not let Nan give away my bed."', to: 'read2' },
      read2: { text: 'He is quiet for the length of a slow march. Then he laughs, once, and puts both hands over his mouth as if to keep it in.', to: 'read3' },
      read3: { who: 'Ansel', text: 'My bed! I had a bed, sir. It was under the stairs. I had forgotten there were stairs.', to: 'hub' },
      sealed: { text: 'He holds it in both hands. After a while he tucks it inside his coat, on the left, and squares his shoulders over it.', to: 'sealed2' },
      sealed2: { who: 'Ansel', text: 'I will open it when we are relieved. It is something to have, is it not? A thing you have not read yet.', to: 'hub' },
    },
  },

  // =========================================================================
  // THE COOK
  // =========================================================================
  lowrie: {
    start: [{ node: 'hub' }],
    nodes: {
      hub: { who: 'Lowrie', text: 'Mind the pot. It\'s hot. Well, it\'s near a fire.',
        choices: [
          { text: '"What are you cooking?"', to: 'stew' },
          { text: '"The pot is empty."', to: 'empty' },
          { text: '"Who are the lamps in the hall towers for?"', if: [{ notFlag: 'towers_met' }, { notKnown: 'fear' }], to: 'towers' },
          { text: '"Who are the lamps in the hall towers for?"', if: [{ notFlag: 'towers_met' }, { known: 'fear' }], to: 'shut' },
          { text: '"How are the two in the towers?"', if: [{ flag: 'towers_met' }], to: 'met' },
          { text: '"I will leave you to it."' },
        ] },
      stew: { who: 'Lowrie', text: 'Mutton and barley. It\'s Thursday. It\'s been Thursday a good while, but nobody has complained about the mutton, so I\'ve not moved on.', to: 'hub' },
      empty: { who: 'Lowrie', text: 'There\'s everything in that pot, lad. There\'s stirring it, and being asked is it ready, and telling them no. The only thing not in it is the food.', to: 'hub' },
      towers: { who: 'Lowrie', text: 'Jem in the one and Piers in the other. Thick as thieves, those two. The stairs came down the first night, and they\'ve neither of them been down since. I shout up. They shout down. They never say a word about each other, and I never liked to ask why.', do: [{ set: 'towers_asked' }], to: 'hub' },
      shut: { who: 'Lowrie', text: 'For themselves. Two lads who\'ve had enough frights for one lifetime, and a bit over. I\'ve heard what you\'re like on the road. I\'ll not send you up there.', to: 'hub' },
      met: { who: 'Lowrie', text: 'Arguing. I can hear them from here. About whose fire it is. It\'s the best noise there\'s been in this ward since we lost the cat.', to: 'hub' },
    },
  },

  // =========================================================================
  // THE TWO TOWERS
  // =========================================================================
  jem: {
    start: [{ if: [{ flag: 'towers_met' }], node: 'after' }, { if: [{ flag: 'jem_met' }], node: 'again' }, { node: 'a' }],
    nodes: {
      a: { text: 'The soldier does not turn round. He has a small fire in an iron dish, and he is feeding it a splinter at a time, with his eyes on the tower across the gap.', do: [{ set: 'jem_met' }], to: 'b' },
      b: { who: 'Jem', text: 'Shh. That\'s Piers\'s lamp, over there. He went the first night. I saw him sit down in the snow and not get up. It still lights, though. Every evening. So I light mine back.',
        choices: [
          { text: '"Have you called across to him?"', to: 'call' },
          { text: '"Perhaps he is as dead as you are."', to: 'dead' },
        ] },
      call: { who: 'Jem', text: 'What if nobody answers? As it is, there\'s a light.', to: 'c' },
      dead: { who: 'Jem', text: 'Me? No, I just got cold. He\'s the one that died. I was watching him.', to: 'c' },
      c: { who: 'Jem', text: 'If there was a way over, I\'d go. I\'d want somebody to go first, mind. Eight metres. It used to be a plank.', to: 'end' },
      end: { text: 'He puts another splinter on the fire. Across the gap, a moment later, the other flame gets a little brighter.' },
      again: { who: 'Jem', text: 'He\'s lit it again. Regular as anything. You\'d never know.' },
      after: { who: 'Jem', text: 'He says it was me. He says I sat down first! I ask you. Look at him. Does that look like a man who can count?' },
    },
  },
  piers: {
    start: [{ if: [{ flag: 'towers_met' }], node: 'after' }, { if: [{ flag: 'piers_met' }], node: 'again' }, { node: 'a' }],
    nodes: {
      a: { who: 'Piers', text: 'Keep your voice down, would you? My friend\'s asleep over there. Well. Not asleep.', do: [{ set: 'piers_met' }], to: 'b' },
      b: { who: 'Piers', text: 'Jem. He sat down in the snow the first night, and I thought, I\'ll sit down as well, just until he gets up. Somebody ought to keep a lamp going for him. He was afraid of the dark. He\'d kill me for telling you.' },
      again: { who: 'Piers', text: 'There. That\'s his fire. I don\'t know who lights it for him.' },
      after: { who: 'Piers', text: 'I\'m not afraid of the dark, whatever he has told you. That was him. Thank you for the bridge. Mind the third board.' },
    },
  },
  towers_meet: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The boards creak. On the far tower a man has stood up. He puts one foot on the bridge, takes it off, and puts it on again.', to: 'b' },
      b: { who: 'Piers', text: 'Jem?', to: 'c' },
      c: { who: 'Jem', text: 'You\'re dead. You sat down.', to: 'd' },
      d: { who: 'Piers', text: 'You sat down! I only sat down because you sat down!', to: 'e' },
      e: { text: 'It takes a moment to reach them both. All that time, each of them had been keeping a light for the other.', to: 'f' },
      f: { text: 'Piers crosses in five steps, and does not look at the drop once. Neither of them says anything else for a while. Then Jem moves along, so that there is room at the fire.', do: [{ set: 'towers_met' }, { xp: 45 }, { decision: 'towers', text: 'You built a bridge between two watchmen, who had each been keeping a light for the other.' }] },
    },
  },

  // =========================================================================
  // THE ROLL
  // =========================================================================
  roll_call: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'They come down from the walls and out of the stores, and stand in ranks around a fire that does not warm them. Ansel gives a slow beat. Sergeant Kerrow opens the book.', to: 'b' },
      b: { who: 'Sergeant Kerrow', text: 'Abbot. Adler. Ansel.', to: 'c' },
      c: { text: '"Here," they say. "Here." "Here, Sergeant." It goes on for a long time, and nobody shifts their feet. With each answer the speaker seems to stand a little more solidly in the firelight.', to: 'd' },
      d: { who: 'Sergeant Kerrow', text: 'Dunn.', to: 'e' },
      e: { text: 'Nobody answers. She waits, as she must have waited every night, with her pen above the line. Then, from under the flagstones, muffled, a man\'s voice says, "Here."', to: 'f' },
      f: { who: 'Sergeant Kerrow', text: 'Ferris.', to: 'g' },
      g: { text: '"Here." That is under the floor as well, and further down. And after it, before she can turn the page, another voice says "here", though she has read no name. Then another. Then so many, all together, that the pot begins to ring on its chains.', to: 'h' },
      h: { who: 'Sergeant Kerrow', text: 'I haven\'t called you. I don\'t know who you are. I don\'t know who any of you are.', to: 'i' },
      i: { who: 'Umbra', text: 'They heard somebody counting. They have waited such a long time to be counted.', to: 'j' },
      j: { who: 'Solara', text: 'Then somebody must go down and tell them that they were heard.', do: [{ set: 'm_roll_called' }, { decision: 'roll', text: 'You sat with the garrison of Cairnhold while the roll was called, and heard the dead below them answer.' }] },
    },
  },
};
