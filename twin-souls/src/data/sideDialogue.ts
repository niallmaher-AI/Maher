/** Conversations for the side stories. They follow the same rules as dialogue.ts and are added to it there. */
import type { Conversation } from './dialogue';

export const SIDE_DIALOGUE: Record<string, Conversation> = {
  tam: {
    start: [{ if: [{ flag: 'chapter_complete' }], node: 'end' }, { if: [{ flag: 'tam_safe' }], node: 'safe' }, { if: [{ flag: 'tam_met' }], node: 'hub' }, { node: 'a' }],
    nodes: {
      a: { text: 'A boy of about ten is wedged between the wall and an upturned bed. He is holding a soup ladle the way you would hold a sword.', do: [{ set: 'tam_met' }], to: 'b' },
      b: { who: 'Tam', text: 'I\'ve got a ladle and I\'ve hit two of them with it. You\'re Kael. You\'re taller in the story.', to: 'hub' },
      hub: { who: 'Tam', text: 'You didn\'t see anyone else, did you? Alive, I mean.',
        choices: [
          { text: '"There is a healer on the east street. She has a fire and a spare chair."', if: [{ flag: 'maren_met' }], to: 'go', tag: 'You met Maren' },
          { text: 'Give him a food ration.', if: [{ item: 'ration' }, { notFlag: 'tam_fed' }], to: 'fed', do: [{ take: 'ration' }, { set: 'tam_fed' }, { xp: 10 }], tag: 'Food Ration' },
          { text: '"What is in the smithy?"', if: [{ notFlag: 'dog_friend' }], to: 'dog', do: [{ set: 'tam_told' }] },
          { text: '"Stay hidden. I will find somewhere safe."', to: 'stay' },
        ] },
      fed: { who: 'Tam', text: 'I wasn\'t hungry. I was saving being hungry for later. Is there any more?', to: 'hub' },
      dog: { who: 'Tam', text: 'That\'s only Bramble! She was Garrick\'s. She won\'t come out for me because I haven\'t got any food. He hung the strongbox key on her collar, because he said nobody robs a smith with a dog like that. She\'s a big baby, really.', to: 'hub' },
      stay: { who: 'Tam', text: 'I\'m very good at hidden. You only found me because I let you.' },
      go: { who: 'Tam', text: 'Maren? Maren\'s alive? She pulled my tooth out! All right. I know the way, there\'s a gap behind the fences they\'re all too stupid for. Don\'t follow me, you clank.', do: [{ set: 'tam_safe' }, { xp: 25 }, { decision: 'tam', text: 'You sent Tam, the boy in the rafters, safely to the healer\'s house.' }] },
      safe: { who: 'Tam', text: 'She makes me wash. There\'s an army of dead people and she makes me wash my neck.',
        choices: [
          { text: '"What is in the smithy?"', if: [{ notFlag: 'dog_friend' }], to: 'dog2', do: [{ set: 'tam_told' }] },
          { text: '"Know any good hiding places?"', to: 'places' },
          { text: '"Listen to her."' },
        ] },
      dog2: { who: 'Tam', text: 'That\'s Bramble, Garrick\'s dog. Take her some food. And look at her collar, he hung the strongbox key on it.' },
      places: { who: 'Tam', text: 'Loads. There\'s a hollow tree south of the east street. There\'s a stone lady out past the west fields. And there\'s one in the end house on the west street, but that one\'s private.' },
      end: { who: 'Tam', text: 'Did you fight something enormous? You did. You\'ve got enormous-thing dust on you. Was it bigger than the chapel? Start from the beginning.' },
    },
  },
  hesper: {
    start: [{ if: [{ flag: 'chapter_complete' }], node: 'end' }, { if: [{ flag: 'ewe_freed' }, { notFlag: 'ewe_thanked' }], node: 'thanks' }, { if: [{ flag: 'hesper_met' }, { flag: 'field_mercy' }, { notFlag: 'hesper_heard' }], node: 'rested' }, { if: [{ flag: 'hesper_met' }, { flag: 'field_deceit' }, { notFlag: 'hesper_heard' }], node: 'coats' }, { if: [{ flag: 'hesper_met' }, { flag: 'field_fear' }, { notFlag: 'hesper_heard' }], node: 'driven' }, { if: [{ flag: 'hesper_met' }], node: 'hub' }, { node: 'a' }],
    nodes: {
      rested: { who: 'Hesper', text: 'The two from the bottom field lay down. I watched them do it. You told them something, and I shan\'t ask what. Here, that\'s cheese in there, and there\'s a stone lady out past the west fields who likes a bit of bread. Tell her I sent you.', do: [{ set: 'hesper_heard' }, { give: 'ration', count: 2 }], to: 'hub' },
      coats: { who: 'Hesper', text: 'The two from the bottom field came by. They asked me if I\'d seen any little coats. I\'d a fair idea who had sent them, and I said no, and off they went to look again. They\'ll be looking a good while.', do: [{ set: 'hesper_heard' }], to: 'hub' },
      driven: { who: 'Hesper', text: 'They came up as far as the stones with their aprons over their heads. I\'ve known them all my life. I sang to them until they put them down again. You sit over there, if you\'re sitting.', do: [{ set: 'hesper_heard' }], to: 'hub' },
      a: { text: 'An old woman sits among the standing stones with a crook across her knees, singing to a field with no sheep in it.', do: [{ set: 'hesper_met' }], to: 'b' },
      b: { who: 'Hesper', text: 'Forty years I\'ve grazed this hill. Fire goes round the stones, you know. It went round me with them. I had thirty ewes that night and I\'ve one now, and I\'ve lost her.', to: 'hub' },
      hub: { who: 'Hesper', text: 'Sit, if you\'re sitting.',
        choices: [
          { text: '"Where did you last see her?"', if: [{ notFlag: 'ewe_freed' }], to: 'where' },
          { text: '"What was that song?"', to: 'song' },
          { text: '"Do the dead come up here?"', to: 'dead' },
          { text: '"Keep warm, Hesper."' },
        ] },
      where: { who: 'Hesper', text: 'She bolted east, right across the village, the great fool. There\'s foresters\' snares over beyond the east street. If she\'s shouting, that\'s her. If she\'s quiet, don\'t tell me.', to: 'hub' },
      song: { who: 'Hesper', text: '"First the sun, that all may wake. Then the moon, for shadow\'s sake. Last the blades, where both are one." There\'s a bit about a crown at the end. My gran would clip your ear if you sang that bit.', do: [{ set: 'saw_stones' }], to: 'hub' },
      dead: { who: 'Hesper', text: 'They come as far as the grass and stop. Then they stand there and hum along. I knew most of them. I\'ve started doing the old requests.', to: 'hub' },
      thanks: { who: 'Hesper', text: 'She walked in an hour ago as if I was the one who\'d been missing. Here. It was my husband\'s, and it\'s seen worse winters than you have.', do: [{ give: 'shepherd_cloak' }, { set: 'ewe_thanked' }, { xp: 20 }, { decision: 'ewe', text: 'You found Hesper\'s last ewe and sent her home.' }], to: 'hub' },
      end: { who: 'Hesper', text: 'They\'ve stopped humming. I came down to see who was left. More than I thought. Fewer than I\'d like.' },
    },
  },
};
