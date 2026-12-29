/**
 * Chapter Two, "What the Mountain Kept": the first part. The pass, as far as the inner door, is here; the fortress is in cairnhold.ts,
 * in the same small language as Chapter One (see story/Script.ts). Positions are x, y, z in metres; see world/MountainShape.ts.
 */
import type { MaterialId } from './buildables';
import type { Conversation } from './dialogue';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';
import { CAIRNHOLD_DIALOGUE, CAIRNHOLD_INTERACTIONS, CAIRNHOLD_PATROLS, CAIRNHOLD_PLACES, CAIRNHOLD_QUEST, CAIRNHOLD_STORIES, CAIRNHOLD_TRIGGERS } from './cairnhold';
import { FINALE_DIALOGUE, FINALE_INTERACTIONS, FINALE_PATROLS, FINALE_PLACES, FINALE_QUEST, FINALE_STORIES, FINALE_TRIGGERS } from './finale';
import { LEDGE, roadHeight, roadX } from '../world/MountainShape';

export const MOUNTAIN_TITLE = 'What the Mountain Kept';
/** The flags set by finding each piece of gear on the mountain. */
export const MOUNTAIN_FINDS = ['scout_found', 'mail_found', 'dawnglass_found', 'roll_ring_found', 'old_plate_found', 'nightiron_found'];
export const MOUNTAIN_START = { x: roadX(-84), y: roadHeight(-84), z: -84, yaw: 0 };

/** Where Sergeant Kerrow keeps the gate, and the way she faces. */
export const KERROW = [1004.6, 54, 59.2, Math.PI + 0.35] as const;

export interface MountainPlace { id: string; name: string; x: number; z: number; radius: number }
export const MOUNTAIN_PLACES: MountainPlace[] = [
  { id: 'cairn_pass', name: 'Cairn Pass', x: roadX(-50), z: -50, radius: 16 },
  { id: 'fallen_bridge', name: 'The Fallen Bridge', x: 1001, z: 0, radius: 9 },
  { id: 'scouts_ledge', name: 'The Scout\'s Ledge', x: 985, z: 32, radius: 3.4 },
  { id: 'cairnhold_gate', name: 'Cairnhold, Outer Gate', x: 1001, z: 62, radius: 9 },
  ...CAIRNHOLD_PLACES,
  ...FINALE_PLACES,
];

export const MOUNTAIN_QUEST: QuestStep[] = [
  { id: 'm_climb', done: 'm_ravine', objective: 'Follow the lights up the King\'s road', target: [1001, 50, -2], xp: 10 },
  { id: 'm_gather', done: 'm_timber', objective: 'The bridge is down. Gather 12 timber from the heaps on this side ({interact})', target: [1001, 50, -8], xp: 10 },
  { id: 'm_bridge', done: 'm_crossed', objective: 'Stand at the edge of the ravine and build a bridge across it ({build})', target: [1001, 50, 12], xp: 20 },
  { id: 'm_gate', done: 'm_challenged', objective: 'Follow the lights to the fortress gate', target: [1001, 54, 58], xp: 10 },
  { id: 'm_name', done: 'm_admitted', objective: 'Give the sentry your name', target: [1004.6, 54, 59.2], xp: 20 },
  { id: 'm_yard', done: 'm_arrived', objective: 'Go in through the gate', target: [1001, 54, 74], xp: 0 },
  ...CAIRNHOLD_QUEST,
  ...FINALE_QUEST,
  { id: 'm_free', done: 'never', objective: 'The army has gone down the mountain. Follow it down the King\'s road when you are ready', target: [roadX(-83), roadHeight(-83), -83], xp: 0 },
];

export const MOUNTAIN_STORIES: SideStory[] = [
  { title: 'Absent from the roll', started: ['scout_found', 'scout_asked'], done: 'scout_named', finished: 'Wick has been read into the roll again, as still at his post.',
    steps: [{ flag: 'scout_found', text: 'Take the scout\'s last report to Sergeant Kerrow at the gate.' }, { text: 'Kerrow\'s scout never came down from his ledge above the pass. It is a sheer face: two ladders, one on top of the other, would reach it.' }] },
  ...CAIRNHOLD_STORIES,
  ...FINALE_STORIES,
];

export const MOUNTAIN_PATROLS: PatrolDef[] = [
  { id: 'pass_nameless', level: 'surface', y: 50, members: ['nameless_spearman', 'forsaken_soldier'], route: [[995, 28], [1007, 33], [1004, 25]], speed: 0.8,
    bark: 'They turn their heads together. One has no face left to turn. Neither of them says my name.', loot: [['potion', 1]] },
  ...CAIRNHOLD_PATROLS,
  ...FINALE_PATROLS,
];

/** Heaps of timber and stone. A bridge needs 12 timber and the ladders 4. Heaps never grow back, so there is more than twice that. */
export const MOUNTAIN_PILES: { id: string; x: number; z: number; material: MaterialId }[] = [
  ...([[993, -6], [995, -10.5], [1008.5, -5], [1011, -9.5], [1007, -13], [990.5, -11.5], [1013.5, -4], [987.5, -5.5]] as const).map(([x, z], i) => ({ id: `timber:pass-${i}`, x, z, material: 'timber' as const })),
  ...([[1012, 15], [1014.5, 22], [991.5, 16], [1015, 37]] as const).map(([x, z], i) => ({ id: `timber:gate-${i}`, x, z, material: 'timber' as const })),
  { id: 'stone:pass-0', x: 989, z: -2.5, material: 'stone' }, { id: 'stone:gate-0', x: 993.5, z: 41, material: 'stone' },
];

export const MOUNTAIN_INTERACTIONS: InteractionDef[] = [
  { id: 'set_out_city', at: [roadX(-83), roadHeight(-83), -83], radius: 2.6, prompt: 'Set out for the King\'s city', repeat: true, if: [{ flag: 'chapter_two_complete' }], do: [{ run: 'set_out' }] },
  { id: 'milestone', at: [roadX(-46) + 3.4, roadHeight(-46), -46], radius: 2.2, prompt: 'Read the milestone', repeat: true,
    read: { title: 'A royal milestone', body: 'CAIRNHOLD, ONE LEAGUE\nHELD FOR THE KING BY THRALE\n\nThe last word has been chiselled away, and then, by a different and much less steady hand, scratched back in.' } },
  { id: 'bridge_end', at: [996.4, 50, 0.4], radius: 2, prompt: 'Look at the fallen bridge', repeat: true,
    read: { title: 'The fallen bridge', body: 'It did not rot, and it was not the snow. The great timbers have been sawn through from the southern side, neatly, by people who had all day.\n\nWhoever did it was not trying to keep anybody out.' } },
  { id: 'scout_ladder', at: [LEDGE.maxX + 1.4, LEDGE.foot, 34.3], radius: 2, prompt: 'Look at the broken ladder', repeat: true, if: [{ notFlag: 'scout_found' }], thought: 'The scout\'s own way up. Five metres of sheer rock: two ladders. I should face the rock, open the pieces ({build}), turn to the ladders ({buildPage}), and stand one on the other.' },
  { id: 'scout_camp', at: [984.4, LEDGE.top, 33.6], radius: 2, prompt: 'Search the scout\'s camp', secret: true, do: [{ give: 'white_cloak' }, { give: 'scout_report' }, { gold: 9 }, { set: 'scout_found' }, { xp: 25 }],
    read: { title: 'The scout\'s last report', body: '@scout_report' } },
  { id: 'boot_mat', at: [1001, 54, 60.8], radius: 1.5, prompt: 'Wipe your boots', if: [{ flag: 'm_admitted' }], do: [{ set: 'boots_wiped' }, { xp: 5 }, { say: 'Sergeant Kerrow makes a small tick in the margin.' }] },
  { id: 'inner_door', at: [1001, 54, 80.6], radius: 2.4, prompt: 'Listen at the inner door', repeat: true, if: [{ notFlag: 'm_arrived' }],
    read: { title: 'The inner door', body: 'It is barred from inside until the roll is done.\n\nBehind it, one after another, a great many people are saying "here".' } },
  ...CAIRNHOLD_INTERACTIONS,
  ...FINALE_INTERACTIONS,
];

export const MOUNTAIN_TRIGGERS: TriggerDef[] = [
  { id: 'm_smoke', at: [roadX(-84), 40.3, -84], radius: 5, thought: 'Harrowmere is only smoke behind me now. Ahead, the lights are climbing.' },
  { id: 'm_lights', at: [1001, 49.6, -24], radius: 9, thought: 'They are walking straight on, over the gorge. As if the bridge were still there.' },
  { id: 'm_edge', at: [1001, 50, -5], radius: 14, do: [{ set: 'm_ravine' }], thought: 'Eight metres. Too far to jump. There is good timber lying about, and I have my tools.' },
  { id: 'm_white', at: [992, 50, 32], radius: 5.5, if: [{ notFlag: 'scout_found' }], thought: 'A cloak, on a stick, on that ledge. The rock is sheer, and his ladder is in pieces. I could build another: two lengths, one on top of the other ({build}).' },
  { id: 'm_challenge', at: [1001, 54, 56], radius: 5, if: [{ notFlag: 'm_challenged' }], do: [{ run: 'kerrow_challenge' }] },
  { id: 'm_yard', at: [1001, 54, 73], radius: 5, if: [{ flag: 'm_admitted' }, { notFlag: 'm_arrived' }], do: [{ run: 'mountain_arrival' }] },
  ...CAIRNHOLD_TRIGGERS,
  ...FINALE_TRIGGERS,
];

export const MOUNTAIN_DIALOGUE: Record<string, Conversation> = {
  ...CAIRNHOLD_DIALOGUE,
  ...FINALE_DIALOGUE,
  kerrow: {
    start: [{ if: [{ notFlag: 'm_challenged' }], node: 'a' }, { if: [{ notFlag: 'm_named' }], node: 'name' }, { if: [{ flag: 'boots_wiped' }, { notFlag: 'boots_thanked' }], node: 'boots' }, { if: [{ flag: 'm_watch_found' }, { notFlag: 'm_reported' }], node: 'watch' }, { node: 'hub' }],
    nodes: {
      a: { who: 'A voice at the gate', text: 'Stand. Hands where I can count them.', do: [{ set: 'm_challenged' }], to: 'b' },
      b: { text: 'A woman in old, well-kept mail is standing at a writing desk in the snow. There is frost on her eyelashes, and it does not melt when she blinks.', to: 'c' },
      c: { who: 'Sergeant Kerrow', text: 'Two hands. Good. You would be amazed. Sergeant Kerrow, outer gate, and this is the book. Name, please. Everybody who comes through gets written down.', to: 'name' },
      name: { who: 'Sergeant Kerrow', text: 'Name?',
        choices: [
          { text: '"Sir Kael, of the Ninth Banner."', to: 'ninth', do: [{ set: 'm_named', to: 'ninth' }] },
          { text: '"Kael. I have no rank now."', to: 'plain', do: [{ set: 'm_named', to: 'plain' }] },
          { text: '"Nobody you would know."', to: 'nobody' },
        ] },
      nobody: { who: 'Sergeant Kerrow', text: 'I dare say. I still can\'t write that. We had a man answer to "nobody" for a week as a joke, and by the Friday he wasn\'t joking.', to: 'name' },
      ninth: { who: 'Sergeant Kerrow', text: 'The Ninth! We had a corporal over from the Ninth once. Beautiful marcher. Always in the wrong direction.', to: 'write' },
      plain: { who: 'Sergeant Kerrow', text: '"Formerly", then. I\'ve a column for formerly. It\'s the longest one.', to: 'write' },
      write: { text: 'She writes it slowly, with her tongue between her teeth. Then she turns the book round so that you can check the spelling, reads your name aloud, and waits.', to: 'answer' },
      answer: { who: 'Sergeant Kerrow', text: 'Now you say "here".',
        choices: [
          { text: '"Here."', to: 'here' },
          { text: '"Why?"', to: 'why' },
        ] },
      why: { who: 'Sergeant Kerrow', text: 'Because I asked, and you are. That\'s all it is. I read them out every night and they say "here", and so they are. You miss a night, you go a bit soft at the edges. You miss a year, and you\'re one of those poor souls down the road.', do: [{ set: 'roll_told' }], to: 'answer2' },
      answer2: { who: 'Sergeant Kerrow', text: 'So. Kael?', choices: [{ text: '"Here."', to: 'here' }] },
      here: { who: 'Sergeant Kerrow', text: 'There. That wasn\'t so bad.', do: [{ xp: 15 }, { decision: 'kerrow_book', text: 'You gave your name at the gate of Cairnhold, and Sergeant Kerrow wrote it in her book.' }], to: 'hub' },
      watch: { who: 'Sergeant Kerrow', text: 'You\'ve been up on the west wall. Pell told me. He\'s been telling everybody. Well? Where are my two?',
        choices: [
          { text: '"They took off their helmets and went down the old stair."', to: 'watch2' },
          { text: '"Something came up from below. I put it down again."', to: 'watch3' },
        ] },
      watch2: { who: 'Sergeant Kerrow', text: 'Took off... No. Dunn sleeps in his. Nobody made them do that. Somebody asked them.', to: 'watch4' },
      watch3: { who: 'Sergeant Kerrow', text: 'From under us. They\'ve scratched about down there as long as I\'ve been dead, and they never once came up. What do they want to come up for now?', to: 'watch4' },
      watch4: { who: 'Sergeant Kerrow', text: 'I\'ll read them out all the same. I read everybody. Sit down at the fire, Sir Kael. You\'re in the book, so you\'ll answer with the rest of us.', do: [{ set: 'm_reported' }] },
      boots: { who: 'Sergeant Kerrow', text: 'You did the boots. I saw. The living never do the boots.', do: [{ set: 'boots_thanked' }], to: 'hub' },
      hub: { who: 'Sergeant Kerrow', text: 'Anything else? I\'ve the roll to call.',
        choices: [
          { text: '"May I come in?"', if: [{ notFlag: 'm_admitted' }], to: 'enter' },
          { text: 'Give her the scout\'s report.', if: [{ item: 'scout_report' }, { notFlag: 'scout_named' }], to: 'scout', tag: 'The Scout\'s Last Report' },
          { text: '"Is anyone missing from your book?"', if: [{ notFlag: 'scout_found' }], to: 'missing' },
          { text: '"There were two of the dead on the road. They would not speak."', if: [{ flag: 'paid_pass_nameless' }], to: 'road' },
          { text: '"Two of the Ninth were on the road. They have stood down."', if: [{ flag: 'road_mercy' }, { notFlag: 'told_road' }], to: 'stood' },
          { text: '"What are the lights?"', to: 'lights' },
          { text: '"How long have you been here?"', to: 'long' },
          { text: '"Who commands this fortress?"', to: 'general' },
          { text: '"Nothing else."' },
        ] },
      enter: { who: 'Sergeant Kerrow', text: 'You may. Boots first. There\'s a mat. We\'re dead, Sir Kael, we\'re not savages.', do: [{ set: 'm_admitted' }], to: 'open' },
      open: { text: 'She knocks twice on the stone without looking round. Somewhere above, a chain takes the strain, and the gate begins to rise.' },
      scout: { who: 'Sergeant Kerrow', text: 'That\'s Wick\'s writing. Look at it, like a spider fell in the ink. I\'ve had him down as absent.', to: 'scout2' },
      scout2: { text: 'She reads it to the end. She reads the part about the masons twice. Then she turns back a great many pages, finds a line, and scratches one word out.', to: 'scout3' },
      scout3: { who: 'Sergeant Kerrow', text: '"At his post." There. I\'ll read him tonight, last of all, and nice and loud. He\'s a way to come.', do: [{ take: 'scout_report' }, { set: 'scout_named' }, { xp: 30 }, { decision: 'wick', text: 'You carried the scout Wick\'s last report to the gate, and his name went back on the roll.' }], to: 'hub' },
      missing: { who: 'Sergeant Kerrow', text: 'One. Wick, a scout. He had a perch up on the west side of the pass, above where the road opens out. Had a ladder, too. He\'d be up there yet if he\'d lost it. He\'s that sort.', do: [{ set: 'scout_asked' }], to: 'hub' },
      road: { who: 'Sergeant Kerrow', text: 'They\'re not ours. They were here before the walls were. No book, you see, and nobody who knows what to call them. I tried a few names. They just looked at me.', to: 'hub' },
      stood: { who: 'Sergeant Kerrow', text: 'And you told them so? Out loud, in as many words? Good. You would not believe how many people forget to say it. I\'d a sentry once who stood eleven years, because an officer had gone in to his supper.', do: [{ set: 'told_road' }, { xp: 10 }], to: 'hub' },
      lights: { who: 'Sergeant Kerrow', text: 'Evening patrol, coming home. Every one of them answered tonight. I was enjoying that when you turned up.', to: 'hub' },
      long: { who: 'Sergeant Kerrow', text: 'I stopped writing the number. It was upsetting the young ones.', to: 'hub' },
      general: { who: 'Sergeant Kerrow', text: 'General Thrale. You\'ll have been told a story about him, down there. He\'ll see you when he\'s ready, and he\'ll be very polite.', to: 'hub' },
    },
  },
  mountain_arrival: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The last of the lights go in ahead of you, two by two, and a door closes behind them. Then Sergeant Kerrow\'s voice comes over the wall, reading. After each name there is a pause, and out of the dark somebody answers.', to: 'b' },
      b: { who: 'Solara', text: 'I have not heard the dead answer to anything in longer than this fortress has stood.', to: 'c' },
      c: { who: 'Umbra', text: 'Listen underneath it. Under the floor. There are more of them than she has names for.', to: 'd' },
      d: { text: 'The last name is read. A bar is drawn back, and the inner door of Cairnhold goes up into the wall.', do: [{ set: 'm_arrived' }] },
    },
  },
};
