/**
 * Everything that is said in Chapter Ten. The rules for conversations are in dialogue.ts.
 *
 * `{leader}` is whoever leads the dead who stood with Kael, General Thrale or Sergeant Kerrow, and `{lamps}` is how many of the sixteen
 * lamps are burning. See LastLife.reset().
 */
import { NAMES, type Name } from '../story/LastPuzzles';
import type { Condition } from '../story/Script';
import type { Conversation } from './dialogue';
import { LAST_NAME } from './last';

const FIGHT = 'Draw your swords.';
const after = (flag: string): Condition => ({ flag }), not = (flag: string): Condition => ({ notFlag: flag }), was = (flag: string, is: string): Condition => ({ flag, is });
const FIRST = 'The First King', LEADER = '{leader}', IDONY = 'Dame Idony', BAKER = 'The baker', KNIGHT = 'Sir Emeric', CAT = after('cat_with');
/** The First King, once somebody has said it. */
const WILF = LAST_NAME;
const line = (who: string, text: string): Conversation => ({ start: [{ node: 'a' }], nodes: { a: { ...(who ? { who } : {}), text } } });

// --- Talking past the patrols -----------------------------------------------------------------

export const LAST_PARLEY: Record<string, Conversation> = {
  parley_ln_hearthfolk: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two very old women, with iron pokers. They are walking up and down a hall as big as a field, and each of them is carrying a dish with one red coal in it.', to: 'hub' },
    hub: { who: 'Keeper of the Fire', text: 'It must not go out. He said so. If it goes out then everybody will wake up, and it will be dark, and they will be frightened.', choices: [
      { text: '"They are standing up asleep. Let me stay with them for a while. You sit down."', to: 'mercy' }, { text: '"It is morning up there. You can let it go out. That is what mornings are for."', to: 'deceit' },
      { text: 'Bring Solara up until the coal looks grey beside her.', to: 'fear' }, { text: '"How long have you been carrying that?"', to: 'long' }, { text: FIGHT }] },
    long: { who: 'Keeper of the Fire', text: 'I had it from my mother. We take turns. She has not had her turn for a good while now, and I have not liked to say anything.', to: 'hub' },
    mercy: { text: 'They think about it. "Only for a minute," says the first. They sit down against the wall, side by side, with the two coals in one dish between them, and put their feet out.', do: [{ set: 'talked_ln_hearthfolk' }, { set: 'hearthfolk_mercy' }, { decision: 'hearthfolk', text: 'You took a turn at minding the fire, so that two old women could sit down.' }] },
    deceit: { who: 'Keeper of the Fire', text: 'Morning! Is it? And us with nothing on the table. Come along, Mother.', do: [{ set: 'talked_ln_hearthfolk' }, { set: 'hearthfolk_deceit' }, { decision: 'hearthfolk', text: 'You told the keepers of the fire that it was morning.' }] },
    fear: { text: 'They put their hands over the dishes, as you would over a candle, and go away along the wall with their backs to you. It is a long time before you stop seeing the two red spots.', do: [{ set: 'talked_ln_hearthfolk' }, { set: 'hearthfolk_fear' }, { decision: 'hearthfolk', text: 'You frightened two old women with a light that was brighter than theirs.' }] },
  } },
  parley_ln_called: { start: [{ node: 'a' }], nodes: {
    a: { text: 'A knight, in armour from three different centuries, and an old woman with a poker. He has his hand up beside his ear.', to: 'hub' },
    hub: { who: 'A Knight Who Was Called', text: 'He said "Hugh". There were four of us called Hugh, and we all got up. I do not think that it was me whom he wanted. I have not liked to go back to bed in case it was.', choices: [
      { text: '"It was one of the others. He found him. You were very good to come."', to: 'deceit' }, { text: '"It does not matter whom he wanted. What do YOU want, Hugh?"', to: 'mercy' },
      { text: '"I am calling you now. Stand aside, Hugh."', to: 'fear' }, { text: FIGHT }] },
    mercy: { text: 'Nobody has put it to him in quite that way. "I had a garden," he says, slowly. He looks at his gauntlets, and takes them off, and goes away to look for some earth. The old woman goes with him. She says that there is some by the water.', do: [{ set: 'talked_ln_called' }, { set: 'called_mercy' }, { decision: 'called', text: 'You asked a knight called Hugh what he wanted.' }] },
    deceit: { who: 'A Knight Who Was Called', text: 'Oh, well DONE, that other Hugh. Then I may lie down? I am so very glad that I asked.', do: [{ set: 'talked_ln_called' }, { set: 'called_deceit' }, { decision: 'called', text: 'You told a knight called Hugh that it was another Hugh who was wanted.' }] },
    fear: { text: 'He is out of the way before you have finished saying it. It is a horrible thing to see how fast it works. "You will not do that again," says Umbra. It is not a question.', do: [{ set: 'talked_ln_called' }, { set: 'called_fear' }, { decision: 'called', text: 'You called one of the dead by his name, and he did what you said.' }] },
  } },
  parley_ln_fordfolk: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two men in skins, up to their knees in the stream. They are not from any time that you have heard of. They have a net between them, and there has never been a fish in it.', to: 'hub' },
    hub: { text: 'One of them points at the water, and then at you, and shakes his head. The other holds up three fingers.', choices: [
      { text: 'Take off your boots, and take one end of the net.', to: 'mercy' }, { text: 'Point behind them, as though you had seen a very big fish.', to: 'deceit' },
      { text: 'Walk straight at them, with a sword in each hand.', to: 'fear' }, { text: '"Three what?"', to: 'three' }, { text: FIGHT }] },
    three: { text: 'He stamps. A stone rocks under his foot, and he puts out his arms, and very nearly goes in. Then he points at it again. He is only trying to be helpful.', to: 'hub' },
    mercy: { text: 'You go down to the bend with them, and up again. It is very cold. There is nothing in the net. They look at it with great satisfaction, and one of them pats you on the head. When you have got your boots on again there is nobody there.', do: [{ set: 'talked_ln_fordfolk' }, { set: 'fordfolk_mercy' }, { decision: 'fordfolk', text: 'You took off your boots, and fished for a while with two men from before there was a city.' }] },
    deceit: { text: 'They both turn round at once. You have never seen two people so happy. They are still running along the bank when the dark closes over them.', do: [{ set: 'talked_ln_fordfolk' }, { set: 'fordfolk_deceit' }, { decision: 'fordfolk', text: 'You showed two fishermen a fish that was not there.' }] },
    fear: { text: 'They have not seen steel before. They lay the net down on the bank, carefully, as though you had asked for it, and go backwards into the hedge.', do: [{ set: 'talked_ln_fordfolk' }, { set: 'fordfolk_fear' }, { decision: 'fordfolk', text: 'You walked at two fishermen with swords in your hands, and they gave you their net.' }] },
  } },
  parley_ln_masons: { start: [{ node: 'a' }], nodes: {
    a: { text: 'A mason, white with dust, and a knight who is holding the other end of his string for him. They are measuring the wall. There are a great many pencil marks on it already.', to: 'hub' },
    hub: { who: 'Builder of the Wall', text: 'It wants to be longer. There is another lot coming. There is always another lot coming. Do you know how many people get born?', choices: [
      { text: '"There is not going to be another lot. You can put down the string."', to: 'mercy' }, { text: '"You have measured it from the wrong end."', to: 'deceit' },
      { text: 'Put Umbra through the wall, up to the hilt.', to: 'fear' }, { text: FIGHT }] },
    mercy: { who: 'Builder of the Wall', text: 'Not another lot. You are sure? You would not say it to be kind? Well. Well, then it is FINISHED. Come and look at it, sir. I have never seen it finished.', do: [{ set: 'talked_ln_masons' }, { set: 'masons_mercy' }, { decision: 'masons', text: 'You told a mason that his wall was finished, and he went to look at it.' }] },
    deceit: { text: 'There is a dreadful silence. "I TOLD you," says the knight. They go off to the other end, winding up the string, and you can hear them having it out for a long time.', do: [{ set: 'talked_ln_masons' }, { set: 'masons_deceit' }, { decision: 'masons', text: 'You told a mason that he had measured his wall from the wrong end.' }] },
    fear: { text: 'She goes in as if it were butter. You take her out again, and there is a small neat hole, and a draught. The mason looks at the hole. He looks at you. He takes off his cap, and goes.', do: [{ set: 'talked_ln_masons' }, { set: 'masons_fear' }, { decision: 'masons', text: 'You put a hole in a wall that somebody had spent three hundred years on.' }] },
  } },
};
export const LAST_AT_REST: Record<string, string> = { ln_hearthfolk: 'hearthfolk_mercy' };

// --- Four people without names ---------------------------------------------------------------------

const TITLES: Record<Name, string> = { osric: 'Osric', elfled: 'Elfled', godwin: 'Godwin', bertha: 'Bertha' };
/** What is seen, what is said, and what is said when it was right. */
const STRANGERS: [seen: string, who: string, says: string, thanks: string][] = [
  ['An old man is sitting with his chin on his chest and a spade across his knees. There is a blister on each of his hands. As you come near he opens one eye.', 'An old man', 'I was not asleep. I was only... What was I saying? They had a word for me. It was when the light was going, and they wanted to stop work, and nobody liked to be the first. They would shout it across the field.', 'GODWIN. That is what they shouted! "Godwin has sat down, so we can ALL sit down!" I was never tired. I did it for the others.'],
  ['A small round woman is walking backwards and forwards with her finger out in front of her, moving her lips. There is down all over her sleeves, and more of it in her hair.', 'A small round woman', 'Nineteen, twenty. Do not talk to me, I shall have to begin again. Nineteen, TWENTY. There. Now I will just make sure. I know that there is something that I have left out, and I think that it is me.', 'Bertha! Well, there you are. That makes twenty-one.'],
  ['A thin man is sitting on the floor, in a draught, with his back against a pillar. He has pulled up a loose flagstone and has wedged it open with his foot. There is nothing underneath it.', 'A thin man', 'Somebody might want to come out. One never knows. They told me not to, at home. They said, "In or out, for pity\'s sake," and then they said what I was called. They said it every day. You would think that it would have stuck.', 'Osric. Yes. "OSRIC, WERE YOU BORN IN A BARN?" I was, as it happens. It was a very nice barn.'],
  ['A tall woman is standing quite straight, with her hands folded. She has on a summer dress. She has given her shawl to one of the others, and her coat to another, and her lips are blue.', 'A tall woman', 'I am perfectly all right, thank you. Do see to the rest of them first. No, there is nothing that I want. I did wonder whether you might know what I am called. But it is no trouble if you do not.', 'Elfled. Thank you. That was my grandmother\'s, too. I will tell you something, since you have been so kind. I am FROZEN.'],
];
const stranger = (i: number): Conversation => {
  const [seen, who, says] = STRANGERS[i];
  return { start: [{ if: [after('ln_names_done')], node: 'done' }, ...NAMES.map((n) => ({ if: [was(`ln_called_${i}`, n)], node: `is_${n}` })), { node: 'a' }], nodes: {
    a: { text: seen, to: 'b' }, b: { who, text: says, to: 'hub', do: [{ set: 'ln_names_met' }] },
    ...Object.fromEntries(NAMES.map((n) => [`is_${n}`, { who, text: `${TITLES[n]}? You said that I was ${TITLES[n]}. I have been trying it on.`, to: 'hub' }])),
    hub: { text: 'What do you call them?', choices: [...NAMES.map((n) => ({ text: `"You are ${TITLES[n]}."`, to: 'said', if: [after('ln_wall_read')], do: [{ set: `ln_called_${i}`, to: n }] })), { text: 'Look at them again.', to: 'again' }, { text: '"I will come back."' }] },
    again: { text: seen, to: 'again2' }, again2: { who, text: says, to: 'hub' },
    said: { text: 'They say it over to themselves, without any noise, to see whether it fits.', do: [{ run: 'ln_called' }] },
    done: { who: TITLES[(['godwin', 'bertha', 'osric', 'elfled'] as Name[])[i]], text: STRANGERS[i][3] },
  } };
};

export const LAST_DIALOGUE: Record<string, Conversation> = {
  // --- The foot of the stair --------------------------------------------------------------------------
  ln_open: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is four hundred and twelve steps. You know, because Umbra has counted them. At the bottom there is a floor, and it is swept.', to: 'b' },
    b: { who: 'Umbra', text: 'It goes on. I can feel how big it is. Kael, there are people all the way to the end.', to: 'c' },
    c: { who: 'Solara', text: 'And there are people on the stair behind us. I did not like to mention it before. They have been trying to be quiet.', to: 'd' },
    d: { text: 'You turn round. There is a lantern up there, and a second one, and somebody says a word that she would not say in front of Tam.', to: 'e', do: [{ run: 'ln_turn' }] },
    e: { who: BAKER, text: 'Well, we weren\'t going to let you go by YOURSELF. Mind that basket, it\'s got the spoons in.', to: 'f' },
    f: { who: 'Wren', text: 'He was in the middle of a sentence, Kael. I\'m not having it. I\'ve come to hear the rest.', to: 'g' },
    g: { who: 'Kael', text: 'He asked for me. He did not ask for any of you.', to: 'h' },
    h: { who: 'Maren', text: 'No. I dare say it\'s never happened to him before. People turning up that he didn\'t send for. I should think that it\'ll do him good.', to: 'i' },
    i: { who: 'Brannoc', text: 'We\'ll hold the stair. You find the way, and shout when you want us.', do: [{ set: 'ln_arrived' }, { run: 'ln_late' }] },
  } },
  ln_wren: { start: [{ if: [after('ln_names_done')], node: 'b' }, { node: 'a' }], nodes: {
    a: { who: 'Wren', text: 'I\'ve found him. Perrin. He\'s in the third row on the right with his mouth open. I said, "Go on, then," and he didn\'t even blink. So I\'ve put his cap straight.', to: 'a2' },
    a2: { who: 'Wren', text: 'It was vinegar. You soak it in vinegar. And then he said, "But the real trick of it is," and that is when he was called.' },
    b: { who: 'Wren', text: 'They\'re moving. Did you see? Not much. When you gave those four their names back, the whole front row breathed in.' },
  } },
  ln_brannoc: line('Brannoc', 'It\'s good work, this. Whoever did it never cut a corner. That\'s what bothers me. You\'d have to be very frightened of something, to build a wall as well as that.'),
  ln_maren: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Maren', text: 'Come here and let me look at you. Are you hurt, or are you just thinking?', choices: [{ text: '"I am hurt."', to: 'heal', do: [{ heal: 999 }] }, { text: '"I am thinking."', to: 'think' }] },
    heal: { who: 'Maren', text: 'There. That\'ll hold. I\'ve another roll of it in the basket, so don\'t be brave.' },
    think: { who: 'Maren', text: 'I\'ve sat with a lot of people at the end. It\'s hardly ever the one in the bed who can\'t let go. It\'s the one who\'s holding their hand. You can\'t pull it off them. You have to sit there, and tell them that they did it all right.' },
  } },
  ln_hesper: line('Hesper', 'It\'s got an echo that comes back a bit kinder than you sent it. I don\'t like to sing in here. I hummed, and about forty of them turned their heads, and then they remembered that they weren\'t to.'),
  ln_baker: { start: [{ if: [after('fk_after_loaf')], node: 'b' }, { node: 'a' }], nodes: {
    a: { who: BAKER, text: 'I\'ve brought their loaf. The black one, with the notches. I told you that it was getting stale, and you had that look on, so I thought that I had better see to it myself.', to: 'c', do: [{ set: 'fk_after_loaf' }] },
    b: { who: BAKER, text: 'Still warm in the middle. I don\'t ask how.', to: 'c' },
    c: { who: BAKER, text: 'He has got four hundred years of people down here, and I have been all along that wall, and do you know what he hasn\'t got? A kitchen.' },
  } },
  ln_hal: { start: [{ if: [was('king_fate', 'spared')], node: 'a' }, { node: 'b' }], nodes: {
    a: { who: 'Hal', text: 'I carried the soup. I asked if I might. I kept my hand in that door for eleven years, you know, to stop it from shutting. I thought that I would like to see what I had been holding it open FOR.', to: 'c' },
    b: { who: 'Hal', text: 'She went to sleep by herself. I did not look. I have been thinking that if I can do it, then anybody can, and that somebody ought to tell him so. I carried the soup.', to: 'c' },
    c: { who: 'Hal', text: 'He is only frightened. I am sorry. That sounds like an excuse. I meant it as a direction.' },
  } },
  ln_keeper: line('Constance Vellacott', 'I have brought a clean book. When this is over I shall want everybody\'s name, and the correct spelling, and where they would like to go. I shall not be keeping any of it. It is only so that nobody is missed.'),
  ln_corin: { start: [{ node: 'a' }], nodes: { a: { who: 'Corin', text: 'You said three things to me in the square at Harrowmere, while I was trying to take your head off. I can give them to you word for word. That\'s all it was. Somebody went on talking to me as if I was there.' } } },
  ln_idony: { start: [{ if: [was('idony_told', 'forgiven')], node: 'a' }, { if: [after('ln_idony_told')], node: 'a' }, { node: 'ask' }], nodes: {
    a: { who: IDONY, text: 'I read a charge in the wrong voice, once, because I had been told to. I shall be reading nothing out today. I am going to stand behind you, and glare.' },
    ask: { who: IDONY, text: 'I am going to say it properly, since we may none of us come up again. I read out a lie, and you lost your name by it, and I have never asked you to forgive me. I am asking.', choices: [
      { text: '"I forgive you, Idony."', to: 'yes', do: [{ set: 'ln_idony_told' }, { xp: 40 }, { decision: 'late_idony', text: 'At the foot of the last stair, Dame Idony asked to be forgiven, and you forgave her.' }, { run: 'ln_late' }] },
      { text: '"Not yet."', to: 'no' }] },
    yes: { text: 'She nods, twice. She takes a long time to put her gloves on. Somewhere ahead of you, a long way off in the dark, there is a small yellow light that was not there before.' },
    no: { who: IDONY, text: 'No. Well. I would sooner have that than a kind lie. Go on. I am behind you either way.' },
  } },
  ln_ally_corin: line('Corin', 'I\'ve got the left. I\'ve always got the left, haven\'t I? You drop your shoulder.'),
  // --- The Long Room -----------------------------------------------------------------------------------------
  ln_pell: { start: [{ if: [after('ln_form')], node: 'done' }, { if: [after('gw_form_done')], node: 'signed' }, { node: 'a' }], nodes: {
    a: { who: 'Quartermaster Pell', text: 'Ah. Sir. I was called, sir, with the rest, but I have asked to be excused from standing in line until the paperwork is complete. Form eleven. Four hundred and twelve men. Nobody has ever signed for them.', choices: [
      { text: 'Sign it. "Received, Quartermaster. All of them. With thanks."', to: 'sign', do: [{ set: 'ln_form' }, { xp: 40 }, { decision: 'late_pell', text: 'You signed Quartermaster Pell\'s form, at the last possible moment.' }, { run: 'ln_late' }] },
      { text: '"Not now, Quartermaster."', to: 'later' }] },
    sign: { text: 'He blots it. He looks at it for some time. "Then I can account for everybody," he says, and his voice goes. Up ahead in the dark, a long way off, somebody has lit another lamp.' },
    later: { who: 'Quartermaster Pell', text: 'Quite so, sir. I shall be here. I should think that I shall ALWAYS be here.' },
    signed: { who: 'Quartermaster Pell', text: 'I have my receipt, sir, in a dry place. I showed it to him. I said, "These men have been signed for. You cannot have them twice." He said that he would think about it. He has gone very quiet since.' },
    done: { who: 'Quartermaster Pell', text: 'Received. With THANKS. It is a very handsome signature, sir, if I may say so.' },
  } },
  ln_who_0: stranger(0), ln_who_1: stranger(1), ln_who_2: stranger(2), ln_who_3: stranger(3),
  ln_names_right: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Four people look up at the same moment, as you do when you hear your own name in a crowd.', to: 'b' },
    b: { who: 'Godwin', text: 'I can go and sit down, then. PROPERLY.', to: 'c' },
    c: { who: 'Bertha', text: 'Twenty-one. That is all of us. Come along, before he counts again.', to: 'd' },
    d: { who: 'Osric', text: 'You will leave it open behind us? Only, somebody might want to come out.', to: 'e' },
    e: { text: 'They do not go up the stair. They only go a little way off, where it is darker, and sit down in a row, and lean on each other. One of the bolts on the gate slides back.', to: 'f' },
    f: { who: 'Umbra', text: 'He did not notice. He has lost four, and he has NOT NOTICED. He knows their names, but he has got nobody to tell him when they are right.', to: 'g' },
    g: { who: 'Solara', text: 'There is a name gone from the top of that wall. I wonder who it was who did not want to be called.', do: [{ set: 'ln_names_done' }, { run: 'ln_bolt' }] },
  } },
  // --- The room with two beds ----------------------------------------------------------------------------------
  ln_nan: { start: [{ if: [after('ln_bed_done')], node: 'end' }, { if: [after('nan_settled')], node: 'known' }, { if: [after('ln_nan_told')], node: 'told' }, { node: 'ask' }], nodes: {
    known: { who: 'Nan', text: 'He called me down. I came because I wanted to give him a piece of my mind, and he looked so pleased that I ended up making his bed. Hello, my ducks. Mind your blades on the paintwork.', to: 'hub' },
    told: { who: 'Nan', text: 'It\'s a good likeness of a room. He\'s even done the damp. But there\'s nobody ever been naughty in it.', to: 'hub' },
    ask: { who: 'Nan', text: 'You again, my duck. I asked you something, and you never told me, and I\'ve been sat here wondering whether you forgot, or whether you were being kind. Are they coming home?', choices: [
      { text: 'Lay the two swords across her knees.', to: 'home', do: [{ set: 'ln_nan_told' }, { xp: 40 }, { decision: 'late_nan', text: 'You gave Nan her answer in the end, in a room that was only a copy.' }, { run: 'ln_late' }] },
      { text: '"No, Nan. But they are together."', to: 'home', do: [{ set: 'ln_nan_told' }, { xp: 40 }, { decision: 'late_nan', text: 'You gave Nan her answer in the end, in a room that was only a copy.' }, { run: 'ln_late' }] },
      { text: '"I do not know yet."', to: 'hub' }] },
    home: { text: 'She does not say anything. She looks down at the two hilts. Then she licks her thumb, and rubs a smudge off one of them, and Solara says "NAN," in a voice of such outrage that all three of them laugh. A long way off, in the dark, somebody has lit a lamp.', to: 'hub' },
    hub: { who: 'Nan', text: 'I\'m not to touch anything. He wants it as it was. But it isn\'t as it was, is it? It\'s as it was on a TUESDAY.', choices: [
      { text: '"What did they do on the last evening?"', to: 'last' }, { text: '"What was he called, before he was King?"', to: 'name' }, { text: '"Good night, Nan."' }] },
    last: { who: 'Nan', text: 'I thought they went off like lambs. The candle was out by eight! I stood on the landing and I thought, "Well, that\'s a mercy." I didn\'t look under the bed till the morning. That\'s where they put anything that they\'d been told not to write on the walls.', to: 'hub' },
    name: { who: 'Nan', text: 'He wouldn\'t have it said. He was ashamed of it. He said nobody would follow a man with a name like that. His mother kept house just past the old post there, one room and a goat. If it\'s written down anywhere, then she\'s the one who\'ll have done it.', to: 'hub', do: [{ set: 'ln_nan_name' }] },
    end: { who: 'Nan', text: 'Boots LAST. The little madams. I ought to have known it when I found the milk drunk.' },
  } },
  ln_bed_right: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You sit down on the end of a bed that is much too small for you, and hold a pair of boots, and do not put them on.', to: 'b' },
    b: { who: 'Solara', text: 'And then we held hands, because it was dark on the stairs.', to: 'c' },
    c: { who: 'Umbra', text: 'You held mine. I was carrying the lantern.', to: 'd' },
    d: { text: 'There is a small click from out in the Long Room, at about the height of a child. Somebody over there has slid back a bolt. You think that you can hear feet, running away, and trying not to giggle.', to: 'e' },
    e: { who: 'Umbra', text: 'That was not us. We are here. So what was it that let us in?', to: 'f' },
    f: { who: 'Solara', text: 'He remembers us so hard that it leaves marks. Oh, Papa.', do: [{ set: 'ln_bed_done' }, { run: 'ln_bolt' }] },
  } },
  ln_gate: line('', 'That was the second of the two bolts. The gate at the north end of the Long Room swings open by itself, and lets out a breath of cold air that smells of lamp oil.'),
  // --- The last post -----------------------------------------------------------------------------------------------
  ln_knight: { start: [{ node: 'a' }], nodes: {
    a: { text: 'For a moment you think that there is a looking-glass at the end of the hall. He has your height, and your way of standing, and there is a sword in each of his hands. He is only much more tired than you are.', to: 'b' },
    b: { who: KNIGHT, text: 'Are you the ninth? I had heard that there was to be a ninth. My name is Emeric. I was the first.', to: 'c' },
    c: { who: 'Kael', text: 'The first what?', to: 'd' },
    d: { who: KNIGHT, text: 'It wants a third soul. You will have been told. Two will shut that door, and three will HOLD it, and so every king has picked out some decent lad, and taken away everything that he had, and sent him down to see whether he would fit. I did not fit. I was still the King\'s man. It has to be somebody who belongs to himself.', to: 'e' },
    e: { who: 'Umbra', text: 'He did it on purpose. The present one. He burned Harrowmere so that you would have nobody left to belong to.', to: 'f' },
    f: { who: 'Kael', text: 'It did not work. There are eleven of them sitting on the stairs with a basket.', to: 'g' },
    g: { who: KNIGHT, text: 'Are there? How splendid. I am afraid that I still have to stop you. I was told to keep this post until I was relieved, and he calls me every morning, by name. You will have to do it properly. Beat me, and I can say that I yielded. I have been wanting to say it for three hundred years.' },
  } },
  ln_knight_yields: { start: [{ node: 'a' }], nodes: {
    a: { who: KNIGHT, text: 'I yield. Oh, that is good. I yield, I yield. You do not know what a fine word it is until you have had it in your mouth for three hundred years.', to: 'b' },
    b: { who: 'Kael', text: 'What is it like? To hold the door?', to: 'c' },
    c: { who: KNIGHT, text: 'I only had one hand on it, for an afternoon. It does not hurt. You are not unhappy. You can hear everybody up there getting on with it, like people talking in the next room, and you know that they are all right because of you. And nobody comes in.', to: 'd' },
    d: { who: KNIGHT, text: 'It would work, with you. I can see that it would. It would hold him in for good and all, and everybody here with him. But I would sooner that somebody told him that he could go. We have all tried. He does not hear it from us. We are his.', to: 'e' },
    e: { who: 'Solara', text: 'And we are his daughters. He would only say, "Yes, darling, in a minute."', to: 'f' },
    f: { who: KNIGHT, text: 'It will have to be somebody whom he did not call. And you will want his name. Not "sire". Not "Your Majesty". You cannot let a man go by his job.', to: 'g' },
    g: { who: 'Kael', text: 'You are relieved, Emeric.', to: 'h' },
    h: { text: 'He salutes you with both hands, as though there were still something in them, and he comes apart, quite slowly, like breath on a cold morning. He is smiling, and then there is only the smile, and then it is only cold.', do: [{ set: 'ln_knight_down' }] },
  } },
  ln_mug: { start: [{ if: [after('ln_name_known')], node: 'again' }, { node: 'a' }], nodes: {
    a: { text: 'One room, and a hearth, and a hook for a cloak. It would all go into a corner of the throne hall. On the shelf there is a wooden mug, the size for a child, that somebody has cut a name on with a hot nail.', to: 'b' },
    b: { text: 'It is a very short one. The last two letters have been squashed up, because she had not left enough room.', to: 'c' },
    c: { text: 'W I L F', to: 'd' },
    d: { who: 'Umbra', text: 'WILF?', to: 'e' },
    e: { who: 'Solara', text: 'We never knew. He told us that he had forgotten it. He said that it was not important.', to: 'f' },
    f: { who: 'Kael', text: 'He has the name of everybody who ever lived here, and he has cut his own off the wall. He knows what happens to you when somebody has your name.', to: 'g' },
    g: { who: 'Umbra', text: 'Or he thought that somebody might use it to call him in.', do: [{ set: 'ln_name_known' }] },
    again: { text: 'W I L F. She had not left enough room.' },
  } },
  // --- Sixteen lamps --------------------------------------------------------------------------------------------------
  ln_lamps: { start: [{ if: [after('ln_hopeful')], node: 'many' }, { node: 'few' }], nodes: {
    many: { text: 'A long passage, and a lamp on either side of it, every few steps. There are sixteen of them. {lamps} of them are burning.', to: 'b' },
    few: { text: 'A long passage, and a lamp on either side of it, every few steps. There are sixteen of them. {lamps} of them are burning, and the dark comes a long way in between them.', to: 'b' },
    b: { text: 'There is a card on every lamp. It is not the same hand as the wall. It is a great many hands. You read the nearest, and it is about something that you did.', to: 'c' },
    c: { who: 'Solara', text: 'It is what people remember about you. One for every time that somebody was in your hands, and it was up to you.', to: 'd', fork: [{ if: [after('ln_hopeful')], to: 'yes' }] },
    d: { who: 'Umbra', text: 'He will look down here. When you tell him that people can manage without being held on to, he will look at this, and count. It takes ten. I do not think that there are enough of them, Kael.', to: 'd2' },
    d2: { who: 'Umbra', text: 'The cards on the dark ones say what they would have been. You can read them. Some of it can still be done. There are people behind us whom you could go back and see.', to: 'z' },
    yes: { who: 'Umbra', text: 'He will look down here. When you tell him that people can manage without being held on to, he will look at this, and count. It takes ten. You have got ten.', to: 'z' },
    z: { who: 'Kael', text: 'I was not doing it to be counted.', to: 'zz' },
    zz: { who: 'Umbra', text: 'No. That is why it counts.', do: [{ set: 'ln_lamps_seen' }] },
  } },
  // --- The First King --------------------------------------------------------------------------------------------------------
  ln_king: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The hall is so big that it has weather. They are standing in it in rows, right up to the walls, everybody who has ever been buried in the kingdom, and he is walking along the front with a lamp, like somebody going round a house at night. He is counting under his breath.', to: 'b' },
    b: { who: FIRST, text: 'AND ONE. AND ONE. AND ONE. THERE YOU ARE, KAEL. MIND THE STEP. I AM NEARLY DONE.', to: 'c' },
    c: { text: 'In the front row there is a space, as wide as you are. Beside it stands {leader}, with eyes to the front, and tears running down.', to: 'd' },
    d: { who: FIRST, text: 'I SAID THAT I WOULD KEEP YOU A PLACE. IT IS WARM, AND IT IS DRY, AND NOBODY WILL EVER GO OUT AND NOT COME BACK. I DO NOT KNOW WHY YOU ARE ALL SO CROSS WITH ME.', to: 'e' },
    e: { who: 'Umbra', text: 'You shut us IN, Papa.', to: 'f' },
    f: { who: FIRST, text: 'YES, MOTH. SO THAT I SHOULD KNOW WHERE YOU WERE.', to: 'g' },
    g: { who: 'Kael', text: 'There is a rule. You made it yourself, or whatever it was that you made it with. If one of the dead is beaten fairly, and yields, he can go. And whoever he is holding goes with him.', to: 'h' },
    h: { who: FIRST, text: 'I HAVE NEVER YIELDED ANYTHING. BUT I WILL TELL YOU WHAT WE WILL DO. IF YOU ARE TIRED OUT FIRST, YOU WILL PUT DOWN THOSE SWORDS, AND YOU WILL ALL COME IN, AND SHUT THE DOOR.', to: 'i' },
    i: { who: 'Kael', text: 'One against one, then.', to: 'j' },
    j: { who: FIRST, text: 'BUT I AM NOT ONE. I AM EVERYBODY.', to: 'k' },
    k: { text: 'And they all turn round. It makes a noise like a page being turned. There is somebody\'s hand on your arm already, very cold, and quite kind, trying to take the sword away from you.', to: 'l' },
    l: { who: BAKER, text: 'OI.', to: 'm', do: [{ run: 'ln_come' }] },
    m: { text: 'They have come down the stairs. They have come all the way through with their lanterns and their ridiculous basket, and nobody sent for them. Wren goes straight up to old Perrin, and takes hold of him by both hands. "Now, THEN," says Wren.', to: 'n' },
    n: { who: 'Maren', text: 'We\'ll see to this lot. One each, and hold on tight. You see to HIM. And be civil.', to: 'o' },
    o: { text: 'The First King puts his lamp down on the floor. He bends, and goes on bending, until he is not so very much bigger than you are. "I DO NOT WANT TO HURT YOU," he says. He draws his sword.' },
  } },
  ln_yields: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He goes down on one knee, and the lamp goes out. Without it he is not so very big. He puts out a hand behind him to feel for somebody, and everybody whom he has got is busy, talking to somebody else.', to: 'b' },
    b: { who: FIRST, text: 'WAIT. I HAVE LOST COUNT. NOBODY MOVE. I SHALL HAVE TO BEGIN AGAIN.', to: 'c' },
    c: { who: 'Kael', text: 'Wilf.', to: 'd' },
    d: { text: 'Nobody has called him that for so long that he looks round to see who is meant.', to: 'e' },
    e: { who: WILF, text: 'She used to shout that. Down by the water. When it was getting dark.', to: 'f' },
    f: { who: 'Kael', text: 'Do you yield?', to: 'g' },
    g: { who: WILF, text: 'I think that I must have. I cannot find the sword. But I do not know how it is DONE. You will have to tell me what to do. If I open my hand, then who is going to look after everybody?', to: 'hub' },
    hub: { text: 'He is looking at you as though you would know. Behind him is the door that his daughters shut. On the floor between you there is a crown, which was made for a much smaller head.', choices: [
      { text: '"They will look after each other. You can go now, Wilf."', to: 'go', if: [after('ln_hopeful')], tag: 'Let them go' },
      { text: '"They will look after each other. You can go now, Wilf."', to: 'dark', if: [not('ln_hopeful'), not('ln_refused')], tag: 'Let them go' },
      { text: '"I will hold the door. Then nobody will need to be counted."', to: 'hold', tag: 'Hold the door' },
      { text: '"I will." And you pick up the crown.', to: 'crown', tag: 'Take the crown' }] },
    dark: { text: 'He wants to believe you. You can see how much. He looks past you, down the long passage, and he counts the lamps. {lamps}. He counts the dark ones. It takes him longer.', to: 'dark2' },
    dark2: { who: WILF, text: 'There are not enough. I am sorry. You are a good boy. But I looked away once before, and somebody died. Somebody has got to KEEP them.', to: 'hub', do: [{ set: 'ln_refused' }] },
    go: { text: 'He looks past you, down the long passage, at the lamps. He counts them. You can see his lips move. {lamps}. And then he looks at the hall, where a baker is telling off a man who has been dead for two hundred years for not eating his crusts.', to: 'go2' },
    go2: { who: WILF, text: 'I never sent for those people.', to: 'go3' },
    go3: { who: 'Kael', text: 'No. They came by themselves. That is what people do, if you leave the door open.', to: 'go4' },
    go4: { who: WILF, text: 'Oh. OH. All this time. I thought that it was me who was holding them up.', to: 'go5', fork: [{ if: [was('fk_promise', 'ask')], to: 'ask' }, { if: [was('fk_promise', 'keep')], to: 'keep' }] },
    go5: { who: 'Umbra', text: 'Kael. This is the bit where you do not stop. You said.', to: 'last' },
    ask: { who: 'Solara', text: 'Kael. This is the bit that we told you about. You asked us what we wanted, and it is this. And then the sea.', to: 'last' },
    keep: { who: 'Umbra', text: 'Kael. You said that you would find some other way. I know that you looked. It is all right. You have to open your hand as well.', to: 'last' },
    last: { text: 'Your hands do not want to. They have been holding on since Harrowmere. You open one finger, and then another.', do: [{ set: 'last_end', to: 'free' }, { decision: 'last_end', text: 'You told the First King that he could go. He believed you, and he opened his hand.' }] },
    hold: { text: 'It is quite simple, once it has been said. You are a knight who belongs to no king. There is a place in the middle of that door, between a sun and a moon, and it is the size of a man.', to: 'hold2' },
    hold2: { who: 'Solara', text: 'You do not have to. Kael, they have got a BASKET.', to: 'hold3' },
    hold3: { who: 'Kael', text: 'That is why. Take them home, Wren. All eleven. Do not look back until you have got to the top.', to: 'hold4' },
    hold4: { who: 'Umbra', text: 'He is not going to be talked out of it. Move up, Sunny. We can both of us hold on to him.', do: [{ set: 'last_end', to: 'hold' }, { decision: 'last_end', text: 'You put your back against the door, between the two of them, and held it.' }] },
    crown: { text: 'It is lighter than it looks. It is too small for you as well, and then it is not.', to: 'crown2' },
    crown2: { who: 'Kael', text: 'They need somebody. He did it badly, because he was afraid. I shall not be afraid. I shall only ask them for what they would want to give.', to: 'crown3' },
    crown3: { who: 'Umbra', text: 'Kael. Put it down.', to: 'crown4' },
    crown4: { text: 'You can hear them. All of them. You know what every one of them is called. It is the most wonderful thing that has ever happened to you, and you can hardly hear her at all.', do: [{ set: 'last_end', to: 'crown' }, { decision: 'last_end', text: 'You picked up the First King\'s crown, and meant well by it.' }] },
  } },
  ln_after_free: { start: [{ node: 'a' }], nodes: {
    a: { text: 'All over the hall people are putting things down. A drum. A shovel. A dish with a coal in it. It is like the end of a day\'s work. They shake hands with one another. Some of them come and shake hands with you.', to: 'b' },
    b: { who: LEADER, text: 'Permission to fall out, sir?', to: 'c' },
    c: { who: 'Kael', text: 'You do not need my permission.', to: 'd' },
    d: { who: LEADER, text: 'No, sir. I thought that you might like to be asked.', to: 'e' },
    e: { text: 'Old Perrin bends down, and says something into Wren\'s ear. It is quite short. She laughs until she has to hold on to him, and then there is nobody to hold on to, and she goes on standing there with her arms out.', to: 'f' },
    f: { text: 'And then it is only a cave, and rather a cold one, with eleven people in it, and some spoons. You have a sword in either hand. You say something to them. You wait.', to: 'g' },
    g: { text: 'They are very good swords. They are quite well made. That is all that they are.' },
  } },
  ln_after_hold: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It does not hurt. He was right about that. It is like leaning on a door to keep the wind out, when the wind has nearly dropped.', to: 'b' },
    b: { text: 'You can hear them going up the stair. Somebody is crying, and somebody is being cross with her about it, and somebody has stopped to go back for the basket. Four hundred and ten. Four hundred and eleven.', to: 'c' },
    c: { who: 'Umbra', text: 'Four hundred and twelve. They are out.', to: 'd' },
    d: { who: 'Solara', text: 'We could tell stories. I know a great many. I can do all of the voices.' },
  } },
  ln_after_crown: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Nobody is turned away. That is the first thing that you decide. The doors are all to be left open, and nobody has to stay who does not want to.', to: 'b' },
    b: { text: 'You ask them, one at a time, by name, what it is that they want. And every one of them looks up at you, and smiles, and says that they want whatever you want.', to: 'c' },
    c: { who: 'Kael', text: 'There. You see? It only needed somebody to be kind to them.', to: 'd' },
    d: { text: 'The swords say nothing. You suppose that they must be tired.' },
  } },
  // --- Harrowmere, at dawn -----------------------------------------------------------------------------------------------------
  ln_home_free: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You had forgotten that it would be morning. You come out through the chapel, because Wren says that it is quicker, and there is a sky.', to: 'b' },
    b: { text: 'Harrowmere is not mended. But there are ladders against things. There is smoke coming out of eleven chimneys, on purpose. It is so quiet that you can hear somebody\'s kettle.', to: 'c' },
    c: { who: 'Kael', text: 'Well. Here we are.', to: 'd' },
    d: { text: 'Nobody answers. You will be doing that for a while, you expect. It does not matter. You tell them about it anyway: what the light is like, and who is up.' },
  } },
  ln_home_hold: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He is not there to see this. It is a pity. He would have liked it.', to: 'b' },
    b: { text: 'It is a year later, or nearly. There are ladders against things. There is smoke coming out of eleven chimneys, on purpose. The dead lie where they are put, and the graves have daisies on them.', to: 'c' },
    c: { text: 'Wren has the lantern. They take it in turns, and today is hers. She has walked up through the village with it every ninth morning since they came home.', do: [{ say: 'This part is Wren\'s' }] },
  } },
  ln_home_crown: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You have brought them all home. It was the first thing that you wanted to do. The ladders are gone, because it is all finished. They worked straight through the night. Nobody was tired.', to: 'b' },
    b: { text: 'There is smoke coming out of every chimney, all exactly the same. They are standing at their doors, the living ones and the others. When you come round the corner they all look up at once.', to: 'c' },
    c: { who: 'Everybody', text: 'GOOD MORNING, KAEL.' },
  } },
  // Nobody has gone, nobody is afraid, and nobody is late. These are for the ending in which Kael goes home.
  ln_f_maren: line('Maren', 'Put those down and eat something. No, not on the TABLE, Kael, they\'ve been down a hole. Lean them by the door. There. They look well, there. They look as if they\'d just come in.'),
  ln_f_tam: line('Tam', 'Is it true that they were GIRLS? Did they mind being swords? If I was a sword I\'d want to be told. I\'m going to be a baker. Or a sentry. You can be both, I asked her.'),
  ln_f_wren: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Wren', text: 'I got the end of it. "The real trick," he said, "is that you go away and have your dinner, and when you come back it\'s let go by itself."', to: 'b' },
    b: { who: 'Wren', text: 'I\'ve had a rusted bolt on that forge door since I was nine. I put vinegar on it last night. I\'m just off to have my dinner.' } } },
  ln_f_brannoc: line('Brannoc', 'I\'ve been round the churchyard. They\'re all in, and the lids are shut. I put my ear down on Col\'s. Nothing. It\'s the best nothing that I ever heard.'),
  ln_f_hesper: line('Hesper', 'I sang them the second verse. I went up on the hill, and I sang it straight through, and nobody joined in. I had a bit of a cry, and then I thought, "Well, that\'s how a song\'s SUPPOSED to go. It\'s supposed to stop."'),
  ln_f_baker: line(BAKER, 'Sixty for breakfast. I\'m only here till Thursday. I said that I\'d show the lad how to do a plait, and then somebody asked me about the oven, and it turns out that there\'s a house going with a very good one. I\'m only LOOKING at it.'),
  ln_f_hal: line('Hal', 'I am building this wall. It is one of those that I had burned. Brannoc says that it is not straight. He says that he will give me another stone when I have worked out why.'),
  ln_f_idony: line(IDONY, 'I have a sister in the churchyard here who made lace, and a drawer of hers that I have not yet dared to open. I thought that I would stay until I had. It may take some time. I have asked about a cottage.'),
  ln_f_corin: line('Corin', 'I\'ve mended your water barrel. Again. No, put it away, you daft lump. I told you the first time.'),
  ln_f_boy: line('The boy', 'I had a dream, and it was only a dream. I woke up, and it was morning, and it was STILL only a dream! Did you do that?'),
  ln_f_keeper: line('Constance Vellacott', 'I have written it up. It is quite short. "On this day everybody went home." I had a good deal more, and then I found that I had crossed it out.'),
  // Kael is not there. Wren goes up to say good morning to him.
  ln_o_maren: line('Maren', 'Is it your turn? Take him this. I know that he can\'t. I\'ve made one every day, and I\'m not going to stop now because of a thing like THAT. Leave it on the step. The cat has it.'),
  ln_o_tam: line('Tam', 'Tell him that I\'ve got two teeth out. And tell him that I can do the whole of the wall in four minutes. And tell him that nobody\'s been in his house, only me, and I only sat in the chair.'),
  ln_o_brannoc: line('Brannoc', 'They\'ve asked me for a statue. In Ostrey. I said that he\'d hate it. I\'ve made them a bench. It has got his name underneath, where you\'d only find it if you were mending it.'),
  ln_o_hesper: line('Hesper', 'I do him the second verse on a Sunday, down the stair. You\'ll say I\'m fancying it, but there\'s a bit in the third line where somebody always comes in late.'),
  ln_o_baker: line(BAKER, 'Fifty-nine for breakfast, and I lay for sixty. Don\'t look at me like that. It\'s only a plate.'),
  ln_o_hal: line('Hal', 'It ought to have been me. I was the one who opened it. I said so to him, at the time. He said that it had to be somebody whom people would miss.'),
  ln_o_idony: line(IDONY, 'I had it read out in every town in the kingdom, with the right voice this time. "Sir Kael of Harrowmere, who belonged to nobody." I got as far as the seventh town before I could do it without stopping.'),
  ln_o_corin: line('Corin', 'I keep his water barrel full. It\'s no trouble. You never know.'),
  ln_o_boy: line('The boy', 'I don\'t dream about the door any more. I dreamed about HIM, though. He was leaning on it. He put his finger on his lips, and he winked.'),
  ln_o_keeper: line('Constance Vellacott', 'It is the only page in the whole of the archive that I have left open. I should not like to write "The End" on it. One of them might want to come in.'),
  // Everybody is here, and nobody minds anything.
  ln_c_maren: line('Maren', 'I am very well, thank you, Kael. No, I was not doing anything. I was waiting for you to come. Is this where you would like me to stand?'),
  ln_c_tam: line('Tam', 'I am not climbing on anything. I do not want to any more. Is that good?'),
  ln_c_wren: line('Wren', 'He told me the end of it. I have forgotten what it was. I was so pleased that you had come.'),
  ln_c_brannoc: line('Brannoc', 'It is all finished. There is nothing left that wants mending. I have been looking for something since four o\'clock.'),
  ln_c_hesper: line('Hesper', 'I can sing whatever you would like. No, I have not got a favourite. Which is yours?'),
  ln_c_baker: line(BAKER, 'It is whatever sort of loaf you like best, Kael. They are all that sort.'),
  ln_c_leader: line(LEADER, 'All present, sir. All present. There is nobody missing, and nobody ever will be. We are very grateful. Would you like us to say so again?'),
  ln_c_idony: line(IDONY, 'I had something to say to you. I had it quite ready. I looked up, and there you were, and it went out of my head. I am sure that you are right.'),
  ln_c_corin: line('Corin', 'I could hear you calling, right across the fields. "Corin Hale." You say it ever so kindly. I just put down what I was doing.'),
  ln_c_boy: line('The boy', 'I had a dream that you were the man in the hole. It is all right. I am not frightened of him now.'),
  // --- And the last of it ---------------------------------------------------------------------------------------------------------
  ln_close_free: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is three days to the sea. You walk it. You could have had a cart, but she had said, "with my own feet".', to: 'b', fork: [{ if: [CAT], to: 'cat' }] },
    cat: { text: '{cat} comes too, for reasons of its own, and rides most of the way on your shoulder.', to: 'b' },
    b: { text: 'It is much bigger than you had expected. You take off your boots. You carry one of them in each hand, down over the stones, until it comes up to your knees, and it is so cold that you shout.', to: 'c' },
    c: { text: 'You put the ends of them in. You stand there like that until the light has begun to go. There is nobody else on the whole of the shore.', to: 'd' },
    d: { text: 'But there are footprints. You see them when you turn round. Two sets, quite small, going in and out along the edge of the water, a long way ahead of you, and then up towards the dunes, as though it had got to be somebody\'s bedtime.', to: 'e' },
    e: { text: 'You hang the swords over your own hearth. In the morning it is the next day.' },
  } },
  ln_close_hold: { start: [{ node: 'a' }], nodes: {
    a: { text: 'There is a stair in the chapel at Harrowmere, and if you go down it, and along, and down again, then you come to the back of a door. Nobody goes as far as that. They stand at the top, and say it down the stair.', to: 'b' },
    b: { who: 'Wren', text: 'Morning, Kael. It\'s Wren. It\'s a nice one, there\'s a bit of mist. Nobody has died, and Hesper\'s cow has calved. We\'re calling it after you. It\'s a girl.', to: 'c' },
    c: { text: 'It was Maren who began it. She said that he had held on to all of their names for them, and that the least that they could do was to hold on to his. So somebody comes and says it to him, every morning, so that he will not forget which one he is.', to: 'd', fork: [{ if: [after('rd_minnow')], to: 'minnow' }] },
    d: { text: 'She waits for a while. There is never any answer. But the stone of the top step is always warm, however early you come.', to: 'e' },
    minnow: { text: 'A very long way down there is a man with his back to a door. "They have got your name right," says somebody beside him. "I know," he says. "I have another one, too." And he tells it to them, since they can keep a secret.', to: 'd' },
    e: { who: 'Wren', text: 'Same time tomorrow, then. It\'s Brannoc. He\'ll tell you about his wall.' },
  } },
  ln_close_crown: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Old Perrin', text: 'It\'s only a small thing. It has been lovely, seeing everybody. Only I\'m tired, you see. I thought that I might lie down again. If it\'s all the same to you.', to: 'b' },
    b: { text: 'You had said that nobody had to stay who did not want to. You meant it. You mean it now.', to: 'c' },
    c: { who: 'Kael', text: 'Of course. But not today. They would be so sad, Perrin. Look at them. Stay until tomorrow, and see how you feel.', to: 'd' },
    d: { who: 'Old Perrin', text: 'Tomorrow. Yes. You said that yesterday. I don\'t like to be a trouble. I\'ll just sit down here on the edge, and...', to: 'e' },
    e: { text: 'He is a good old man, and you cannot bear it. It is only one word. It does not hurt him. You say it very gently, and quite quietly, and you can see him forget what it was that he had wanted.', to: 'f' },
    f: { who: 'Kael', text: 'PERRIN.', to: 'g' },
    g: { text: 'He gets up, and goes back to his place. There. Everybody is in. You pick up the lamp, and go along the row, to make sure. And one. And one. And one.' },
  } },
};
