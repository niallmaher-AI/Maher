/**
 * Everything that is said in Chapter Nine. The rules for conversations are in dialogue.ts.
 *
 * This is the chapter in which earlier choices come back, so a good many lines begin by asking what Kael did. Two people can lead the
 * dead, and two can lead the sixty soldiers: `{leader}` and `{sixty}` stand for whichever it is. See FallenLife.reset().
 */
import type { Condition } from '../story/Script';
import type { Conversation } from './dialogue';
import { DAUGHTER } from './fallen';

const FIGHT = 'Draw your swords.';
const after = (flag: string): Condition => ({ flag }), not = (flag: string): Condition => ({ notFlag: flag }), was = (flag: string, is: string): Condition => ({ flag, is });
const CAT = after('cat_with'), LEADER = '{leader}', SIXTY = '{sixty}', KING = 'The King', HAL = 'The King', FIRST = 'The First King', IDONY = 'Dame Idony', BAKER = 'The baker';
const THRALE_LEADS: Condition[] = [was('m_choice', 'accept'), not('thrale_freed')];

// --- Talking past the patrols -------------------------------------------------------

export const FALLEN_PARLEY: Record<string, Conversation> = {
  parley_fk_courtiers: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two of the dead, in court dress a hundred years out of date. Their shoes have been worn through, and they are holding gloves that they no longer have the hands for. They are standing one behind the other.', to: 'hub' },
    hub: { who: 'Late courtier', text: 'Is this the way to the levee? We were told eight o\'clock. We were told that he would see us directly.', choices: [
      { text: '"He has seen you. He was very pleased. You may both go home."', to: 'deceit' },
      { text: '"You have waited long enough. Nobody ought to have kept you standing."', to: 'mercy' },
      { text: '"I am next. Do you want to argue about it?"', to: 'fear' },
      { text: '"What did you want to see him about?"', to: 'what' },
      { text: FIGHT }] },
    what: { who: 'Late courtier', text: 'A drain. It was backing up into the scullery. I dare say that it has been seen to, by now. One does not like to leave without asking.', to: 'hub' },
    mercy: { text: 'They look at one another. "He is quite right, you know," says the one behind. "My feet do hurt." They bow to you, and to one another, and there is some difficulty over who is to go first.', do: [{ set: 'talked_fk_courtiers' }, { set: 'courtiers_mercy' }, { decision: 'courtiers', text: 'You told two late courtiers that they had been kept standing for long enough.' }] },
    fear: { text: '"Oh," says the one in front. "No. No, after you." They have gone back round the corner before you have moved. You can hear them starting a new queue there.', do: [{ set: 'talked_fk_courtiers' }, { set: 'courtiers_fear' }, { decision: 'courtiers', text: 'You pushed in front of two people who had been waiting for a hundred years.' }] },
    deceit: { who: 'Late courtier', text: 'Pleased? Was he? Did you hear, Aubrey? PLEASED.', do: [{ set: 'talked_fk_courtiers' }, { set: 'courtiers_deceit' }, { decision: 'courtiers', text: 'You told two late courtiers that the King had been pleased with them.' }] },
  } },
  parley_fk_stewards: { start: [{ node: 'a' }], nodes: {
    a: { text: 'A guard of the royal household, in black, and beside him a very old steward with a staff. Neither of them has been alive for some time. The steward knocks on the ground three times, and waits for it to open.', to: 'hub' },
    hub: { who: 'Household guard', text: 'The old King is getting up. The streets are to be cleared. He never liked to see people in them.', choices: [
      { text: '"Which old King?"', to: 'which' },
      { text: '"You served him all his life. You need not do it after that."', to: 'mercy' },
      { text: '"I have been sent to clear them. You are in the way of it."', to: 'deceit' },
      { text: '"Then he will want guards tomorrow. How many has he got to spare?"', to: 'fear' },
      { text: FIGHT }] },
    which: { who: 'Household guard', text: 'Halvard. His father. The one who shut the nursery door. He said that a king\'s son who cried in the night should be let alone until he had stopped. I stood outside it. I had my orders.', do: [{ set: 'clue_nursery' }], to: 'hub' },
    mercy: { text: 'It is a long time since anybody asked him to think about it. He undoes the clasp of the black cloak, folds it in four, and gives it to the steward, who has been waiting to be given something. They go off down Rope Walk, not quite in step.', do: [{ set: 'talked_fk_stewards' }, { set: 'stewards_mercy' }, { decision: 'stewards', text: 'You told a dead guard of the household that he was off duty.' }] },
    fear: { text: 'He counts. You can see him do it. He gets to one, and the steward clears his throat. "We shall mention that you called," says the guard.', do: [{ set: 'talked_fk_stewards' }, { set: 'stewards_fear' }, { decision: 'stewards', text: 'You asked a household guard how many of him there were.' }] },
    deceit: { text: '"Oh, good," says the steward, and hands you his staff. It is a very fine one. You stand it against the wall, once they have gone, for somebody to find.', do: [{ set: 'talked_fk_stewards' }, { set: 'stewards_deceit' }, { decision: 'stewards', text: 'You let a dead steward believe that you had been sent to do his work.' }] },
  } },
  parley_fk_curfew: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two of the old night watch, green with it, with a lantern that has no candle in. They went off duty for good in the year of the flood. They have come back to find sixty thousand people up after bedtime.', to: 'hub' },
    hub: { who: 'Old watchman', text: 'You! What time do you call this?', choices: [
      { text: '"It is four in the afternoon."', to: 'time' },
      { text: '"I will see them all to bed. You have my word. You have done your round."', to: 'mercy' },
      { text: '"I am the new sergeant. Hand in the lantern."', to: 'deceit' },
      { text: '"I call it time that you went to bed yourselves."', to: 'fear' },
      { text: FIGHT }] },
    time: { who: 'Old watchman', text: 'It never is. Is it? Then what are we doing up?', to: 'hub' },
    mercy: { text: 'He holds up the lantern to see your face by, though there is no light in it, and seems to find what he wanted. "Mind you do the shutters on Lantern Street," he says. "They rattle."', do: [{ set: 'talked_fk_curfew' }, { set: 'curfew_mercy' }, { decision: 'curfew', text: 'You promised two of the old watch that you would see Ostrey to bed.' }] },
    fear: { text: 'They think about it, and about the swords. "He might have a point, Wat," says the second. They go home by way of the river, which is to say, into it.', do: [{ set: 'talked_fk_curfew' }, { set: 'curfew_fear' }, { decision: 'curfew', text: 'You sent the old night watch to bed.' }] },
    deceit: { text: 'He salutes, and hands it over. "It wants a candle, Sergeant," he says. "It\'s wanted one since the flood. I put it in the book every night."', do: [{ set: 'talked_fk_curfew' }, { set: 'curfew_deceit' }, { decision: 'curfew', text: 'You took the lantern of the old night watch, as their new sergeant.' }] },
  } },
  parley_fk_longdead: { start: [{ node: 'a' }], nodes: {
    a: { text: 'There was no city when these two were buried. There was a hill, and a hedge, and a ford. They have antler in their hair, and bronze in their hands. They are looking at a drainpipe.', to: 'hub' },
    hub: { text: 'One of them says something. It might be a question. It is made up mostly of the sort of noise that people make to cattle.', choices: [
      { text: 'Sit down on the kerb, and hold out some bread.', to: 'mercy' },
      { text: 'Point at the sun, and then to the west, and look as though you know.', to: 'deceit' },
      { text: 'Draw one sword, a hand\'s breadth, and shake your head.', to: 'fear' },
      { text: 'Ask Solara what they are saying.', to: 'ask' },
      { text: FIGHT }] },
    ask: { who: 'Solara', text: 'That is how our nurse used to talk! They say that somebody called their names, and that it is not where they left it. They want to know who has moved the hill.', to: 'hub' },
    mercy: { text: 'They look at the bread, and they look at one another, and they sit. Nobody says anything for the time that it takes to eat a slice. Then the older of them pats the kerb twice, as you would pat an ox, and they lie down there with their heads on the stone.', do: [{ set: 'talked_fk_longdead' }, { set: 'longdead_mercy' }, { decision: 'longdead', text: 'You had your dinner on a kerb with two people from before there was a city.' }] },
    fear: { text: 'There are things that do not have to be translated. They go back the way that they came, walking round something in the middle of the road which is not there any more.', do: [{ set: 'talked_fk_longdead' }, { set: 'longdead_fear' }, { decision: 'longdead', text: 'You warned off two people who were older than the street.' }] },
    deceit: { text: 'They thank you, you think. They set off after the sun, very much relieved. You hope that there is somebody at the end of it who can tell them where they are.', do: [{ set: 'talked_fk_longdead' }, { set: 'longdead_deceit' }, { decision: 'longdead', text: 'You gave directions to two people who were looking for a hill.' }] },
  } },
};
/** Patrols who lie down where they are, instead of walking off, when this flag is set. */
export const FALLEN_AT_REST: Record<string, string> = { fk_longdead: 'longdead_mercy' };

export const FALLEN_DIALOGUE: Record<string, Conversation> = {
  // --- Coming in ----------------------------------------------------------------------------------
  fk_open: { start: [{ if: [CAT], node: 'cat' }, { node: 'a' }], nodes: {
    cat: { text: 'The last time that you stood at this gate you could hear your own boots. {cat} was in a cistern, and had not been introduced. {cat} goes in ahead of you now, with a tail straight up, as if it were the owner.', to: 'b' },
    a: { text: 'The last time that you stood at this gate you could hear your own boots. You cannot hear them now. There is a man selling onions.', to: 'b' },
    b: { text: 'They have come back. It is not all of them, and they did not ask anybody. When the camp heard where you were going, somebody took down a tent, and by the end of the morning there were no tents. And among them, on the shady side of the street, walk the others: grey, and quiet, and carrying the heavy end of things.', to: 'c' },
    c: { text: 'Somebody is waiting for you under the arch.', fork: [{ if: THRALE_LEADS, to: 'thrale' }], to: 'kerrow' },
    thrale: { who: LEADER, text: 'Sir Kael. I once offered you an army, and told you a lie about the price. I have it with me. There is no price. I asked them, and I said that they could say no, and it took some of them a moment to understand the word.', to: 'plan' },
    kerrow: { who: LEADER, text: 'Garrison of Cairnhold, all present, sir, and one drummer. We heard that you were calling on the King. We have been meaning to for thirty years. We thought that we might walk up with you.', to: 'plan' },
    plan: { who: LEADER, text: 'He has called up everybody who was ever buried under this city. All of them, right down to the bottom. They will be here at first light. He does not want the streets. He wants you kept busy in them until you have gone to sleep.', to: 'sleep' },
    sleep: { who: 'Umbra', text: 'You have not slept for two days, Kael. I have been counting that, too.', to: 'who' },
    who: { who: LEADER, text: 'So the streets want holding, and there are five of them. The baker has a list. I should go and see the baker. I have commanded a fortress, and I am frightened of her.', do: [{ set: 'fk_arrived' }] },
  } },

  // --- The baker, and the five loaves ------------------------------------------------------------------
  fk_bakers: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_evening')], node: 'eve' }, { if: [after('fk_posted')], node: 'posted' }, { if: [after('fk_map_seen')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: BAKER, text: 'You\'re the one who came in on the barge. You left my shop door on the latch. I noticed that. Most people don\'t.', to: 'b' },
    b: { who: BAKER, text: 'Now. Five streets, and five lots of people, and every one of them has got something to say about where they\'ll go. I\'ve had generals at me since breakfast. So I baked it.', to: 'c' },
    c: { text: 'There are five tables, in a row, and each one has the name of a street on a slate, from the South Gate up to Almshouse Lane. There is a loaf on every table. No two are alike. The black one with the notches is the dead. The square one is the soldiers. The cottage loaf is Harrowmere, the four buns are the camp, and the plait is herself.', to: 'd' },
    d: { who: BAKER, text: 'Ask them what they want. Then shift the loaves about until it\'s right. Pick one up, and put it down on another, and they change places. I write down what I\'m told on the big slate. And nobody eats the map.', do: [{ set: 'fk_map_seen' }, { set: 'fk_heard_bakers' }], to: 'mine' },
    mine: { who: BAKER, text: 'As for us, we\'re bakers. We\'re up at three in any case. Put us where people are asleep, that\'s Lantern Street or the lane, so that there\'s somebody to knock on the doors.' },
    hub: { who: BAKER, text: 'Lantern Street or Almshouse Lane, that\'s us. Where people are asleep. How are you getting on?', choices: [{ text: '"What is this for, all of it?"', to: 'why' }, { text: '"I am still asking."', to: 'go' }] },
    why: { who: BAKER, text: 'I went, you know. When they said go, I went. I left forty loaves in the oven. I\'ve thought about those forty loaves every night since, and I\'m not going to do it twice.', to: 'go' },
    go: { who: BAKER, text: 'Off you go, then. Listen to the swords, {listen}, if you get in a muddle.' },
    posted: { who: BAKER, text: 'There. That\'s a morning\'s work, and nobody has been shouted at but the General. You can have the end of the dead\'s one. They only like to look at it.' },
    eve: { who: BAKER, text: 'It\'s gone eight. What are you doing up? Go HOME.' },
    held: { who: BAKER, text: 'Rolling pin. You\'d be surprised. They stop, and they look at it, and you can see them thinking, "I know what that is."' },
  } },
  fk_dead: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_posted')], node: 'posted' }, { if: THRALE_LEADS, node: 'thrale' }, { node: 'a' }], nodes: {
    thrale: { who: LEADER, text: 'I should like to be of use, and I am not used to being asked where. So I shall say what the others said, and I shall stand where they do.', to: 'want' },
    a: { who: LEADER, text: 'It is very good of her to have baked us one, sir. Dunn has been carrying it about to show people.', to: 'want' },
    want: { who: LEADER, text: 'We will not go over water. It is an old thing, and I cannot give you a reason for it. And do not put us where people are sleeping. They would open the shutters in the morning, and there we should be. It is not fair on the children. So not the bridge, and not Lantern Street, and not the lane.', do: [{ set: 'fk_heard_dead' }], to: 'more' },
    more: { who: LEADER, text: 'Was there anything else?', choices: [{ text: '"When this is over, you can all go."', to: 'go' }, { text: '"No. Thank you."', to: 'end' }] },
    go: { who: LEADER, text: 'If he yields. That is how it is done, is it not? If the one at the bottom yields, to one man, fairly, then he lets go of the rope, and there is nobody holding the other end of us. I have not told them. I did not want them to be looking at the door.', to: 'end' },
    end: { who: LEADER, text: 'Mind yourself, Sir Kael. You are the only one of us who can be killed.' },
    posted: { who: LEADER, text: 'We have the gate. It is the first thing that they will come to, and it ought to be us. We know what it is like to hold a gate, and to have nobody come. It is a great improvement, having people come.', fork: [{ if: [was('debt', 'stood')], to: 'bound' }] },
    bound: { who: LEADER, text: 'You should know that we are one short. Sergeant Kerrow is standing on a stone, in another place, instead of you. She would not have it spoken of. But she was the best that we had, and I shall feel it in the morning, on the left.' },
    held: { who: LEADER, text: 'Nobody got past. I should like you to write that down somewhere. The last time that we said so, it was not true for long enough.' },
  } },
  fk_sixty: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_posted')], node: 'posted' }, { if: [was('marshal_fate', 'spared')], node: 'coyle' }, { node: 'a' }], nodes: {
    coyle: { who: SIXTY, text: 'I have been carrying water. You said that I should be, and I found that I minded it a good deal less than the other thing. They have made me a bucket with my name on. Sixty of my old men have asked whether they may follow it.', to: 'want' },
    a: { who: SIXTY, text: 'We were the Marshal\'s, sir. There\'s sixty of us. We haven\'t got a Marshal now. I\'m a corporal. I\'ve never been in charge of anything but a mule.', to: 'want' },
    want: { who: SIXTY, text: 'We burned them out of the ground at Cairnhold road, and they never said a word to us about it. We should like to stand NEXT to the dead. Next street along. So that if they are in trouble we can get there. It is not much. It is what we would like.', do: [{ set: 'fk_heard_sixty' }] },
    posted: { who: SIXTY, text: 'Lantern Street. We have been told that we are to wipe our boots.', fork: [{ if: [was('marshal_fate', 'spared')], to: 'orders' }] },
    orders: { who: SIXTY, text: 'I have written myself an order. It says, "Hold, and use your own judgement." I read it over several times. I have never had one like it.' },
    held: { who: SIXTY, text: 'There was an old woman who gave us soup. During. She came round with a ladle, during it.' },
  } },
  fk_harrowmere: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_posted')], node: 'posted' }, { node: 'a' }], nodes: {
    a: { who: 'Wren', text: 'Everybody who is left in Harrowmere is here. Maren only told them where you were going. She didn\'t ask. By the time that she came out of the house, they had their boots on.', do: [{ set: 'fk_heard_harrowmere' }], fork: [{ if: [after('corin_saved')], to: 'alive' }], to: 'dad' },
    dad: { who: 'Wren', text: 'I\'ve brought Dad\'s mallet. It\'s too heavy for me. I thought that it ought to come.', to: 'want' },
    alive: { who: 'Wren', text: 'And Dad. He\'s gone to look at the barrels. He made half of the barrels in this town, and he\'d never seen it. He says that they\'ve been stacked wrong.', to: 'want' },
    want: { who: 'Wren', text: 'We\'re coopers and carters. Put us at a narrow place, with something to pull across it. Rope Walk or the bridge, I don\'t mind which. There\'s good chain at both.' },
    posted: { who: 'Wren', text: 'Rope Walk. Two hundred yards of cable, and nobody has ever told me that I may use all of it before.' },
    held: { who: 'Wren', text: 'They got as far as the third rope. Then they got as far as it again. You could see them trying to work it out.' },
  } },
  fk_camp: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_posted')], node: 'posted' }, { node: 'a' }], nodes: {
    a: { who: 'Brannoc', text: 'We\'ve built one wall together, you and I. I brought the shovels.', to: 'dead', do: [{ set: 'fk_heard_camp' }] },
    dead: { text: 'There are a great many people sitting round him, on barrows.', fork: [{ if: [was('camp_dead', 'in')], to: 'in' }, { if: [was('camp_dead', 'out')], to: 'out' }], to: 'want' },
    in: { who: 'Brannoc', text: 'Half of these are dead, did you notice? I\'d stopped noticing. You let them in through the gate that night, and nobody has ever sorted them out again. That\'s old Perrin. He digs like a badger.', to: 'want' },
    out: { who: 'Brannoc', text: 'We\'re not as many as we might be. The dead ones that you sent out to hold the field that night, not many of those came back in. I don\'t say that you were wrong. But they could dig.', to: 'want' },
    want: { who: 'Brannoc', text: 'I\'ll tell you what they want. They want to be next door to the bakers. I put it to a vote. I\'ve never seen so many hands.' },
    posted: { who: 'Brannoc', text: 'The bridge. We\'ve got a barrow-load of stone at each end of it. And the lane is just behind us, and I can smell it from here.' },
    held: { who: 'Brannoc', text: 'It\'s still up. That\'s two walls.' },
  } },
  fk_right: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Nobody says anything for a moment. They have all come over to look: the dead, and the soldiers, and the smiths, and the people from the camp. It is only five loaves on five tables. It looks like a town.', to: 'b' },
    b: { who: BAKER, text: 'The dead on the gate. The sixty beside them, in Lantern Street. Harrowmere on Rope Walk, the camp on the bridge, and us in the lane. Well, that\'s what I would have said in the first place.', to: 'c' },
    c: { who: LEADER, text: 'Madam, why did you not?', to: 'd' },
    d: { who: BAKER, text: 'You wouldn\'t have gone.', do: [{ set: 'fk_posted' }] },
  } },

  // --- In front of everybody -----------------------------------------------------------------------------------
  fk_idony_says: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Dame Idony is standing on the rim of the fountain. She has got her good coat on, and it is done up right to the top. It is some time before people notice her, because she has not asked them to.', to: 'b' },
    b: { who: IDONY, text: 'I have something to read. I was the last person to read anything out in this square, and it was this.', to: 'c' },
    c: { text: 'You know the paper. You have the copy. "That Sir Kael of the Ninth did refuse the King\'s order at Harrowmere, and so by his refusal did let in the dead."', to: 'd' },
    d: { who: IDONY, text: 'It was false. The order had been carried out by somebody else eleven days before I stood here. He refused to burn a village, and they burned it, and then they charged him with it. It was in a drawer the whole time. I did not know that. I did not ask, either. I thought, "This does not sound like Kael," and I read it out in a good clear voice.', to: 'e' },
    e: { who: IDONY, text: 'I lost a sister at Harrowmere. I let everyone be sorry for me. So I am saying it now, in the same place, in the same voice. The charge was false. He is the only one of us who did his duty, and I would like it to be written down that I said so.', to: 'f' },
    f: { text: 'She tears it across, and then across again. She does not seem to know what to do with the pieces, and in the end she puts them tidily into her pocket. Everybody is looking at you.', choices: [
      { text: 'Get up on the rim beside her, and shake her hand.', to: 'hand', do: [{ set: 'idony_public', to: 'hand' }, { decision: 'idony_public', text: 'Idony Marsh said before the whole of Ostrey that the charge was false, and you got up beside her.' }] },
      { text: '"You came back. That is the part that I should write down."', to: 'back', do: [{ set: 'idony_public', to: 'back' }, { decision: 'idony_public', text: 'Idony Marsh said before the whole of Ostrey that the charge was false. You told them that she had come back.' }] },
      { text: 'Say nothing. It is hers to say, and she has said it.', to: 'quiet', do: [{ set: 'idony_public', to: 'quiet' }, { decision: 'idony_public', text: 'Idony Marsh said before the whole of Ostrey that the charge was false, and you let it be hers.' }] }] },
    hand: { text: 'There is not really room on it for two. You both nearly go in. It begins with somebody laughing, and then the noise goes round the square and up the tower, and all of the pigeons leave.', to: 'z' },
    back: { who: IDONY, text: 'Do not be kind to me in front of people. I shall never get down off this fountain.', to: 'z' },
    quiet: { text: 'She looks at you for a moment, over all of those heads, and stands up a little straighter, and nods. It is how one knight thanks another. Nobody has done it to you for more than a year.', to: 'z' },
    z: { text: 'The light is going. Somebody is lighting the braziers. People are beginning to pick up children, and look about for where they left their blankets.', to: 'zz' },
    zz: { who: IDONY, text: 'They will not come before morning. Go home, Kael. You have one. I looked in on it.', do: [{ set: 'fk_cleared' }] },
  } },
  fk_idony: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_evening')], node: 'eve' }, { if: [after('fk_cleared')], node: 'z' }, { if: [after('fk_posted')], node: 'ready' }, { node: 'a' }], nodes: {
    a: { who: IDONY, text: 'I know this square. I know every stone of it. Go and see to your loaves. I have something to do here, but it will want an audience, and at the moment they are all arguing.' },
    ready: { who: IDONY, text: 'I am ready, if they are. I have done up the top button.', fork: [{ if: [after('idony_heard_edda')], to: 'edda' }] },
    edda: { who: IDONY, text: 'She was right, you know. It is regulation.' },
    z: { who: IDONY, text: 'I am all right. I only keep putting my hand in my pocket to see whether it is still in pieces.' },
    eve: { who: IDONY, text: 'It is a good house. I am going to sit on that bench until somebody makes me come in. Sleep, if you can. I will be just outside the door.' },
    held: { who: IDONY, text: 'I used to guard that door up there. I know which of the tiles is loose. Shall we?' },
  } },
  fk_corin: { start: [{ if: [after('fk_held')], node: 'held' }, { if: [after('fk_evening')], node: 'eve' }, { node: 'a' }], nodes: {
    a: { who: 'Corin', text: 'Those are mine, those barrels. Hale of Harrowmere, it\'s on the bung. I never saw where they went. You don\'t like to ask.' },
    eve: { who: 'Corin', text: 'I was one of them, for a night, and you said my name till I came back. I\'ve been thinking that if it goes badly tomorrow, somebody ought to be ready to do that for you. So I\'ve been practising. Don\'t laugh.' },
    held: { who: 'Corin', text: 'Is it over? No. It never is, when it goes quiet like that.' },
  } },
  fk_archivist: { start: [{ if: [after('fk_held')], node: 'held' }, { node: 'a' }], nodes: {
    a: { who: 'Constance Vellacott', text: 'You told me that I might put it right. I have been considering how. I am writing down who was here. Not the generals. There is a man over there who is holding a ladder. Nobody has ever written down the one who held the ladder.', to: 'b' },
    b: { who: 'Constance Vellacott', text: 'If a name is in a book, he can call it. That was how he did it. So I am not using their names. That one is "the man with the ladder". He seems quite pleased.' },
    held: { who: 'Constance Vellacott', text: 'I have run out of ink. It is the first time in thirty-one years. There were so many of them.' },
  } },
  fk_boy: { start: [{ if: [after('fk_held')], node: 'held' }, { node: 'a' }], nodes: {
    a: { text: 'It is the boy from under the city, with the wooden sword. He has been given a tin hat. It comes down over his ears.', to: 'b' },
    b: { who: 'The boy', text: 'I am in charge of telling people. If anything happens I am to run and tell people. Nothing has happened yet. I have told everybody.' },
    held: { who: 'The boy', text: 'It HAPPENED!' },
  } },
  fk_lamplighter: { start: [{ if: [after('fk_lamps_done')], node: 'done' }, { if: [after('fk_taper')], node: 'on' }, { node: 'a' }], nodes: {
    a: { who: 'The lamplighter', text: 'I did my round, the night that we all went. I thought, "Well, somebody might want to see their way back." And here I am, and I can\'t get up my own ladder. It\'s the knees.', to: 'b' },
    b: { who: 'The lamplighter', text: 'It\'ll be dark, sir, when they come. And there\'s people in this town who have never been in a street without a lamp. It\'s only the five that matter.', choices: [
      { text: '"Give me the taper."', to: 'give' }, { text: '"Not now."', to: 'no' }] },
    give: { who: 'The lamplighter', text: 'King\'s Way, by the turning. Then Lantern Street. Rope Walk. The one on the quay here, and one up in the Court, though I never got a thank-you for that one. You just hold it up, and wait. It wants to light, does a lamp.', do: [{ set: 'fk_taper' }] },
    no: { who: 'The lamplighter', text: 'No, no. You\'ve a lot on.' },
    on: { who: 'The lamplighter', text: 'King\'s Way, Lantern Street, Rope Walk, the quay and the Court. I can see most of them from here, if I stand on something. I\'ve not got anything to stand on.' },
    done: { who: 'The lamplighter', text: 'All five. Look at that. You can see it on the underside of the clouds. I used to think, when I was a boy, that the whole sky was somebody\'s ceiling, and they had left the light on.' },
  } },
  fk_lit: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The fifth of them catches. You can see the others from here, one behind another, all the way down to the gate. A shutter opens over your head, and a woman looks out, and says to somebody behind her, "They\'ve done the lamps."', to: 'b' },
    b: { who: 'Umbra', text: 'I like it. I do not say that often. A light makes a proper shadow.', do: [{ set: 'fk_lamps_done' }, { xp: 80 }, { gold: 60 }, { give: 'potion', count: 2 }] },
  } },

  // --- Lantern Street ----------------------------------------------------------------------------------------------------
  fk_home: { start: [{ if: [after('fk_home_gift')], node: 'gift' }, { node: 'mine' }], nodes: {
    gift: { text: 'You had left it with half of a roof. There is a whole one on it. There is a door, and a hearth that draws, and somebody has cut your initial into the lintel, and got it backwards. Harrowmere had a free afternoon.', to: 'b' },
    mine: { text: 'You mended this roof when there was nobody in the city to see you do it. You had wondered at the time what it was for.', to: 'b' },
    b: { text: 'It is full of people. Maren has got hold of your table, and is rolling bandages. Hesper has brought her own chair. Tam is asleep, or is being asleep, with great determination, in front of the fire.', fork: [{ if: [CAT], to: 'cat' }], to: 'c' },
    cat: { text: '{cat} walks once round the walls, sniffs at the place where the draught used to be, and lies down on Tam.', to: 'c' },
    c: { who: 'Hesper', text: 'Shut the door, you\'re letting the war in.' },
  } },
  fk_maren: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Maren', text: 'Sit. Let me see your eyes. When did you last sleep? No, don\'t tell me, I can see it. You\'ll fall over by yourself by the morning, and save them the trouble.', to: 'b' },
    b: { who: 'Maren', text: 'You came in at my door on the worst day of my life, all over ash, and I thought, "Here\'s more trouble." I\'ve been a healer for twenty-six years, and that\'s the only time that I\'ve been so right and so wrong at once.', choices: [
      { text: '"If I go to sleep, he will call me."', to: 'call' }, { text: '"I never thanked you."', to: 'thank' }] },
    call: { who: 'Maren', text: 'Then we\'ll call you louder. There are plenty of us, and Hesper counts as two.', do: [{ set: 'fk_maren' }] },
    thank: { who: 'Maren', text: 'You just have. Here, hold this end.', do: [{ set: 'fk_maren' }] },
  } },
  fk_hesper: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Hesper', text: 'I\'ve been up and down that road with a cart for eleven weeks, and I\'ve been shot at, and sunk, and I\'ve sung half of your funeral. I\'d like you to know that I\'m not doing the second verse.', to: 'b' },
    b: { who: 'Hesper', text: 'There\'s pie. It\'s the good pie. I don\'t want you to read anything into that.', do: [{ set: 'fk_hesper' }, { heal: 200 }] },
  } },
  fk_tam: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Tam', text: 'I\'m not asleep. Is it true that there\'s a girl up there? In the palace?', to: 'b' },
    b: { who: 'Tam', text: 'Has she got anybody to play with?', choices: [{ text: '"I do not think so."', to: 'c' }, { text: '"She has her father."', to: 'd' }] },
    c: { who: 'Tam', text: 'When I was hiding, before you came, I used to pretend that it was a game. It\'s better if it\'s a game. Then it\'s on purpose, and somebody\'s going to come.', do: [{ set: 'fk_tam' }] },
    d: { who: 'Tam', text: 'It\'s not the same, though, is it? When I was hiding, before you came, I used to pretend that it was a game. Then it\'s on purpose, and somebody\'s going to come.', do: [{ set: 'fk_tam' }] },
  } },
  fk_night: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The fire has burned down. Somebody has put a blanket over you, and has gone away on tiptoe, and knocked over a chair. It is quiet. It is the good kind.', to: 'b' },
    b: { who: 'Solara', text: 'Kael? If he yields. If he does let go of everybody. We have been talking about it.', to: 'c' },
    c: { who: 'Umbra', text: 'He put us in here. It is he who is holding us. If he lets go, then he lets go of us as well.', to: 'd' },
    d: { who: 'Solara', text: 'We do not know what happens then. Perhaps we just go out. Perhaps we get to be tall. We thought that we ought to say so now, in case you found it out at the wrong moment, and stopped.', choices: [
      { text: '"Then I will find some other way."', to: 'other', do: [{ set: 'fk_promise', to: 'keep' }, { decision: 'fk_promise', text: 'On the last night, you told the twins that you would look for a way to keep them.' }] },
      { text: '"What do you want me to do?"', to: 'want', do: [{ set: 'fk_promise', to: 'ask' }, { decision: 'fk_promise', text: 'On the last night, you asked the twins what they wanted.' }] },
      { text: '"I will not stop. But I will be holding on to you, right up until then."', to: 'hold', do: [{ set: 'fk_promise', to: 'hold' }, { decision: 'fk_promise', text: 'On the last night, you told the twins that you would not stop, and that you would not let go of them first.' }] }] },
    other: { who: 'Umbra', text: 'That is what our father said. He was very fond of us. Go carefully with it, Kael.', to: 'z' },
    want: { text: 'There is a long silence. It comes to you that in a very great many years, nobody has asked them. "I should like to see the sea with my own feet in it," says Solara. "I should like it to be bedtime," says Umbra, "and then for it to be over, and to be the next day."', to: 'z' },
    hold: { who: 'Umbra', text: 'Yes. That is the right answer. I did not think that there was one.', to: 'z' },
    z: { who: 'Solara', text: 'You can go to sleep now. We will both stay awake. We are good at it.' },
  } },
  fk_voice: { start: [{ node: 'a' }], nodes: {
    a: { who: FIRST, text: 'KAEL.', to: 'b' },
    b: { who: FIRST, text: 'KAEL. IT IS LATE, AND YOU HAVE CARRIED THEM SUCH A LONG WAY. PUT THEM DOWN, AND COME AND BE WARM. I HAVE KEPT A PLACE FOR YOU.', to: 'c' },
    c: { text: 'He knows it so well by now. He says it better than anybody ever has. Your feet are on the floor. You do not remember putting them there.', fork: [{ if: [after('rd_minnow')], to: 'minnow' }], to: 'names' },
    minnow: { text: 'But it is a very big name, that one. It is the name of the man with the two swords. There is another, a small one, cut into the side of a cradle with a cork in it, and he has never heard it. You put your whole mind inside that, and pull it over your head like a blanket. The voice goes by outside, calling for somebody else.', to: 'z', do: [{ set: 'fk_minnow_held' }] },
    names: { text: 'And then somebody says it over the top of him, crossly, with her mouth full of pins. "Kael." And somebody else does, from the chair. "Kael, you great lump." They are all doing it. They have been taking turns. They go on until it is only a word, and it is yours.', to: 'z' },
    z: { text: 'You sleep. You had forgotten what it is like. It is like being let off.' },
  } },
  fk_wake: { start: [{ node: 'a' }], nodes: {
    a: { text: 'There is a grey light in the window. Everybody in the room is awake, and nobody is saying anything. And then, over the roofs, the bell begins. It is only a small one. It is a boy on a rope. He has been told to go on until somebody tells him to stop.', to: 'b' },
    b: { who: 'Maren', text: 'Well, there it is. Go on. We have the kettle on, and we shall want you back.', do: [{ set: 'fk_slept' }] },
  } },

  // --- First light -------------------------------------------------------------------------------------------------------------
  fk_dawn: { start: [{ node: 'a' }], nodes: {
    a: { text: 'They do not come from outside. They come up. They come up through the cellars and the drains, and out of the river, with weed on them: every one of them who was ever put into the ground under Ostrey, all the way down to the ones who thought that it was a hill.', to: 'b' },
    b: { text: 'The shutters close, all along the street, one after another. And then somebody on the gate begins to beat a drum.' },
  } },
  fk_alone: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You run to the gate, and they have held it. You run to Rope Walk, and Wren waves you on with a spanner. You run to the bridge, and there is a cheer. You go to every street in the city with a sword in each hand, and at every one of them somebody whom you once helped looks round, and is all right.', to: 'b' },
    b: { who: 'Umbra', text: 'It is a strange thing. We have run about all morning, and nobody has wanted us at all.', to: 'c' },
    c: { who: 'Kael', text: 'No. That is what it was for.' },
  } },
  fk_call_dead: { start: [{ node: 'a' }], nodes: { a: { text: 'There is a gap on the left of the line at the gate, the width of one sergeant. They are doing their best to fill it, and they are too few.', to: 'b' }, b: { who: LEADER, text: 'On the left, Sir Kael! If you would be so good!' } } },
  fk_call_sixty: { start: [{ node: 'a' }], nodes: { a: { text: 'The sixty have fallen back, as far as your own front door. Nobody has told them to, and nobody has told them not to. That is the trouble. The Marshal would have known what to say.', to: 'b' }, b: { who: SIXTY, text: 'I don\'t know the word for it, sir! What\'s the word for it, when you want them to stop going backwards?' } } },
  fk_call_harrowmere: { start: [{ node: 'a' }], nodes: { a: { text: 'The ropes are holding in Rope Walk, but there ought to be somebody big at the end of them, and there is not. Wren has got one wrapped round her own waist, and her heels are sliding.', to: 'b' }, b: { who: 'Wren', text: 'Dad could have done this with one hand! I\'d like you to know that I am NOT crying, I am BUSY!' } } },
  fk_call_camp: { start: [{ node: 'a' }], nodes: { a: { text: 'They have come up out of the water on both sides of the bridge at once. Brannoc has built his wall across one end, and he has not got the people to stand behind the other.', to: 'b' }, b: { who: 'Brannoc', text: 'This is where I could have used the others! Never mind! You\'ll do!' } } },
  fk_call_bakers: { start: [{ node: 'a' }], nodes: { a: { text: 'It is still black dark in the lane, and on the quay. The bakers are hitting anything that moves, and some of it has been one another.', to: 'b' }, b: { who: BAKER, text: 'If there had been a single LAMP lit in this town!' } } },
  fk_call_done: { start: [{ node: 'a' }], nodes: { a: { text: 'That was the last of them, in this street. Nobody cheers. They sit down where they are. Somebody passes you a cup of water without looking to see who you are, and then does look.' } } },
  fk_hold: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The sun gets up over the roofs of Rope Walk. It shines straight down the King\'s Way, and there is nobody coming along it. The streets have held, all five.', to: 'b' },
    b: { text: 'You can see who did it. They are sitting on kerbs, and on barrels, and on one another. One of the front rank of Cairnhold is having his arm sewn back on by a woman from the camp. They are discussing buttons.', to: 'c' },
    c: { who: LEADER, text: 'They have stopped sending people, sir. They have drawn everybody in, up at the Court. It means that somebody is going to come out by himself. In my experience it is generally the father.', do: [{ set: 'fk_held' }] },
  } },

  // --- The Court of Kings ------------------------------------------------------------------------------------------------------------------
  fk_father: { start: [{ node: 'a' }], nodes: {
    a: { text: 'There are three statues in the Court of Kings, and a plinth. In front of the plinth the ground has been opened. He is very big, and he is made of the same grey stuff as the others, except that he is looking at you.', to: 'b' },
    b: { who: 'Halvard', text: 'You are the knight who said no.', to: 'c' },
    c: { who: 'Halvard', text: 'My son has a child up there, and a door open that ought to be shut, because he could not bear to have a thing taken away from him. I taught him better. When he cried I had the nursery door locked. When his dog died I would not have it spoken of.', to: 'd' },
    d: { who: 'Solara', text: 'Then who carved the stone?', to: 'e' },
    e: { who: 'Halvard', text: 'What stone?', to: 'f' },
    f: { text: 'Two of his household have come up behind him, in black. Neither of them looks at you. They are looking at the back of his head, as they must have done for thirty years, waiting to be told to stop.' },
  } },
  fk_father_yields: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He goes down on one knee, and there is a crack like a plate breaking. The two in black kneel when he does. They do not get up when he tries to.', to: 'b' },
    b: { who: 'Halvard', text: 'I yield. I have never said it before. It is a very short word.', to: 'c' },
    c: { who: 'Halvard', text: 'He carved it himself, did he? With what? He was seven years old. Who gave him a chisel?', to: 'd' },
    d: { who: 'Household guard', text: 'I did, sire.', to: 'e' },
    e: { text: 'The old King thinks about that. You can see the light through him already. "I could hear him, you know," he says. "Through the door. I used to stand on the other side of it. I thought that it would be good for him." Then there are three heaps of dust on the flagstones, and the wind takes them all the same way.', do: [{ set: 'fk_father_down' }, { set: 'clue_nursery' }] },
  } },
  fk_drawing: { start: [{ node: 'a' }], nodes: {
    a: { text: 'They are shut, and barred on the inside. Somebody has pushed a drawing out from underneath. It is of a man with a crown on, holding hands with a girl. She has drawn herself very small, in the corner, and has gone over it in black until you can hardly see her.' },
  } },
  fk_seek_1: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is quiet in the Court. And then somebody giggles.', to: 'b' },
    b: { who: 'Somebody small', text: 'You made Grandfather say sorry. NOBODY has ever made Grandfather say sorry.', to: 'c' },
    c: { who: 'Somebody small', text: 'I have got the key to the big door. If you find me three times you can have it. You have to count to ten first, and you have to do it properly, not like Papa. Papa always looks.', to: 'd' },
    d: { text: 'You shut your eyes, and count to ten. Behind you, two swords are counting under their breath, and one of them is cheating.', to: 'e' },
    e: { who: 'Somebody small', text: 'READY! I am behind somebody who wants to go to BED!' },
  } },
  fk_seek_2: { start: [{ node: 'a' }], nodes: {
    a: { text: 'She is sitting with her back against King Edric, with her knees drawn up. She is six. You can see the edge of the stone through her, if you happen to be looking for it.', to: 'b' },
    b: { who: DAUGHTER, text: 'That was quick! I am Ismay. Papa does not find me nearly as quickly as that. He gets frightened, and shouts. Shut your eyes. Again!', to: 'c' },
    c: { text: 'One. Two. Three. There is a patter of feet that hardly touch the ground.', to: 'd' },
    d: { who: DAUGHTER, text: 'READY! It goes PLIP in here! It is behind that, not IN it! I am not a FISH!', do: [{ set: 'fk_seek_named' }] },
  } },
  fk_seek_3: { start: [{ node: 'a' }], nodes: {
    a: { who: DAUGHTER, text: 'You found me again. Is that them? Are those the two sisters? I heard them, at night, when I was down there. They used to sing in the wall.', to: 'b' },
    b: { who: 'Umbra', text: 'You heard that? I did not think that anybody had ever heard that.', to: 'c' },
    c: { who: DAUGHTER, text: 'It was very dark, and there was a big man who kept saying everybody\'s name. But there was a lady with a lamp in her window, and I used to look at that, and I heard the singing, and then it was all right. One more! You will never get this one! I got up before you did!' },
  } },
  fk_seek_found: { start: [{ node: 'a' }], nodes: {
    a: { text: 'She is behind Maude the Early, holding her own nose so as not to laugh. She gives you the key. It is as long as her arm. Then she does not go and hide again.', to: 'b' },
    b: { who: DAUGHTER, text: 'I do not want to go back in. Will you tell him? He will not listen when it is me. He puts his hands over his ears, and then he gives me a doll.', choices: [
      { text: '"What do you want me to tell him?"', to: 'c' }, { text: '"Why do you not want to go back in?"', to: 'why' }] },
    why: { who: DAUGHTER, text: 'It is nobody\'s fault. But I was asleep. And it was nice, by the lamp. And he woke me up, and I am cold all the time, and the egg does not taste of anything, and every time that I stay, somebody else has to get up as well. I can hear them. They are so tired.', to: 'c' },
    c: { who: DAUGHTER, text: 'Tell him that I was not frightened. That is what he always wants to know. He asks me, and I say, and he does not hear it. I was not frightened, there was a lamp. Will you?', fork: [{ if: [after('fk_collar')], to: 'collar' }], to: 'z' },
    collar: { text: 'You had put it in your pocket, down by the tower, without quite knowing why. You hold it out to her. She does not say anything at all. She puts it round her wrist, and it goes round twice.', to: 'collar2', do: [{ take: 'button_collar' }, { set: 'fk_collar_given' }, { xp: 60 }] },
    collar2: { who: DAUGHTER, text: 'Is he still there? Behind the tower? He was Papa\'s dog first. He was so OLD. I asked for him, when I woke up. I asked for him before anything. Papa cried, and said, "Then it IS you."', to: 'z' },
    z: { who: 'Umbra', text: 'So it is truly her. I had been hoping that it was not. It would have been so much easier.', do: [{ set: 'fk_found' }, { set: 'fk_doors' }] },
  } },

  // --- The throne hall -------------------------------------------------------------------------------------------------------------------------------
  fk_king: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He has had every candle in the palace lit. He is sitting on the step of the throne, not on the seat, with a hairbrush in his hand. You had thought that he would be taller. He looks like a man who has been sitting up with somebody.', to: 'b' },
    b: { who: KING, text: `Ismay? Is that... Oh. No. It is you. Hush. She is only hiding. She does like to hide. She will come out when she is hungry.`, to: 'c' },
    c: { who: 'Kael', text: 'She asked me to come and speak to you.', to: 'd' },
    d: { who: KING, text: 'I know what you want to say. You want to say Harrowmere. I signed it. I have signed it every night since. Do you know why it was you that I sent? You were to say yes. That was all. There had to be a third, a knight who belonged to no king, and the voice said that nobody could make one. So I thought that I should see. I gave Thrale an order that no man could keep, and he kept it. Then I gave one to you.', to: 'e' },
    e: { who: KING, text: 'And you said NO. You said it to my face, in this room. I went away, and I cried, because I thought that you had failed, and it was not until afterwards that I saw. That was it. That was what it looks like. I had made one after all, and all that it cost was some houses.', to: 'f', do: [{ set: 'fk_made' }] },
    f: { who: 'Umbra', text: 'There were people in them. They all had names. I have been counting, so I can tell you them.', to: 'g' },
    g: { who: KING, text: 'And he kept his word! You brought him his children, right to the door, and he heard them, and he gave me mine. She asked for the dog! You see? The first thing! You will not take her. I have shut the door behind me this time. I am the King, and I shall not be sent out of the room again.', to: 'h' },
    h: { text: 'He takes the crown off his knee, and puts it on. It does not sit on his head. It closes, like a hand. Under the throne something very large breathes in, and all of the candles lean over towards it.', to: 'i' },
    i: { who: 'Solara', text: 'It is holding on to him, Kael! It is not he who is doing that! Talk to him! He can still hear, he only does not want to!' },
  } },
  fk_king_yields: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The crown has come open. It rolls down the steps, and round in a ring, and falls over. He has let go of the sword. He is on his knees, feeling about on the floor for the hairbrush.', to: 'b' },
    b: { who: HAL, text: 'I yield. I yield. Do not let her see me like this.', to: 'c' },
    c: { text: 'She has been standing behind the little chair for the whole of the time. She has her hands over her ears. She comes out now, and picks up the brush, and gives it to him.', to: 'd' },
    d: { who: DAUGHTER, text: 'I was not frightened, Papa. There was a lamp.', to: 'e' },
    e: { text: 'He hears it. You see him hear it. He does not say anything. The people have come in at the great door, behind you, very quietly: the living, and the dead, and the baker with flour up to her elbows. They are all waiting to see what you will do.', choices: [
      { text: '"You burned a village to see what I would do. Stand up, and hear it."', to: 'judged', tag: 'Judge him', do: [{ set: 'king_fate', to: 'judged' }, { decision: 'king_fate', text: 'You judged the King of Ostrey in his own hall, and carried it out.' }] },
      { text: '"You are not a king any more. Go and carry something for somebody."', to: 'spared', tag: 'Spare him', do: [{ set: 'king_fate', to: 'spared' }, { decision: 'king_fate', text: 'You took the crown from the King of Ostrey, and let him live among the people he had wronged.' }] },
      { text: '"It is not mine to say. Ismay, what do you want?"', to: 'daughter', tag: 'Let his daughter decide', do: [{ set: 'king_fate', to: 'daughter' }, { decision: 'king_fate', text: 'You asked the King\'s daughter what she wanted, and he did as she said.' }] }] },
    judged: { who: HAL, text: 'Yes. I should like that to be read out. All of it. Would you turn her round, first? Would somebody take her, and turn her round?' },
    spared: { who: HAL, text: 'I do not know how to do anything. I have never carried... What does one carry?' },
    daughter: { who: DAUGHTER, text: 'I want to go back to sleep. And I want you to brush my hair first. And then I want you to say good night PROPERLY, Papa, and shut the door, and not come and look.' },
  } },
  fk_after: { start: [{ if: [was('king_fate', 'judged')], node: 'judged' }, { if: [was('king_fate', 'spared')], node: 'spared' }, { node: 'daughter' }], nodes: {
    judged: { text: 'Idony had taken the child as far as the door, and turned her round. When she turned back there was only a hairbrush. "Has he gone down?" says Ismay. "He will not know the way. He does not like the dark. I had better show him." She goes out like a candle does, from the top.', to: 'z' },
    spared: { text: 'He is sitting on the bottom step with his empty hands in front of him. "You have to let go of me, Papa," she says, "or I cannot." It takes him a long time. He opens one finger, and then another. The baker, who has been watching this, sniffs hard, and gives him a tray to hold.', to: 'z' },
    daughter: { text: 'Nobody in the hall has moved. He is still kneeling in front of the little chair, with the brush in his lap, and he is not looking behind him. He promised that he would not. "Good night," says the King, to nobody, quite properly.', to: 'z' },
    z: { who: 'Solara', text: 'Kael. The candles.', to: 'zz' },
    zz: { text: 'They are burning sideways. All of them are pointing at the throne.' },
  } },
  fk_rises: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It has only ever been open by the width of a hand. The King had his fingers in it. Now there is nobody holding it at all, and it opens the whole way, quite slowly, and it makes no noise.', to: 'b' },
    b: { text: 'There is light in it. It is the colour of the inside of your eyelids. He comes up through the floor behind the throne, and goes on coming. He has a crown on, and it was made for a much smaller man.', to: 'c' },
    c: { who: FIRST, text: 'SUNNY. MOTH. THERE YOU BOTH ARE.', to: 'd' },
    d: { text: 'You have never heard them make no sound at all.', to: 'e' },
    e: { who: FIRST, text: 'HOW YOU HAVE GROWN. HAVE THEY BEEN LOOKING AFTER YOU? YOU ARE ALL OVER SCRATCHES. IT IS TIME TO COME IN NOW. EVERYBODY IS TO COME IN NOW.', to: 'f' },
    f: { text: 'And he begins to read the roll. He does not need a book. He has been learning it by heart since before there was a city. At the back of the hall somebody puts down a drum.', to: 'g' },
    g: { who: LEADER, text: 'I am so sorry, sir. That is my name. I shall have to...', to: 'h' },
    h: { text: 'They all put down what they were holding, very carefully, so that nobody will trip. The one who was sewn up this morning gives back the needle. They go past you, up the steps, and round behind the throne, and down. They look over their shoulders for as long as they can.', to: 'i' },
    i: { who: FIRST, text: 'I SHALL NOT TAKE THEM FROM YOU, KAEL. I AM NOT A THIEF. YOU WILL BRING THEM DOWN YOURSELF, BECAUSE YOU ARE THE KIND THAT GOES AFTER PEOPLE. I MADE SURE OF IT.', to: 'j' },
    j: { who: FIRST, text: 'I WILL LEAVE THE DOOR OPEN.' },
  } },
  fk_gone: { start: [{ node: 'k' }], nodes: {
    k: { text: 'Then there is a hall with a great many candles in it, all standing up straight, and a hole in the floor, with a stair going down.', to: 'l' },
    l: { who: 'Umbra', text: 'He is right. That is the worst thing about him. He has always known people.', to: 'm' },
    m: { who: 'Kael', text: 'He knows my name, and he knows what I will do. Good. Then he will not be expecting to have to yield.' },
  } },
  // --- Afterwards, for anybody who stays a while -------------------------------------------------------------------------------------------------
  fk_after_baker: { start: [{ node: 'a' }], nodes: { a: { who: BAKER, text: 'They left their loaf. The dead did. It\'s on the table there, with the notches in it. I\'m not moving it. You go down there, and you tell them that it\'s getting stale.' } } },
  fk_after_king: { start: [{ if: [was('king_fate', 'spared')], node: 'a' }, { node: 'b' }], nodes: {
    a: { who: 'Hal', text: 'I am to take these round to everybody, and say who they are from. I dropped the first lot. A woman helped me to pick them up. I asked her where she came from, and she said, "Harrowmere." And then she went on picking them up.' },
    b: { who: 'Hal', text: 'She asked me not to look, so I did not look. I have been thinking that it is the only thing that I ever did for her that she had asked for. They have been very good to me here. I cannot think why.' } } },
  fk_after_wren: { start: [{ node: 'a' }], nodes: { a: { who: 'Wren', text: 'Perrin was in the middle of telling me something. He just put down his shovel. It was about how you get a rusted bolt out. I need to know the END, Kael.' } } },
  fk_after_brannoc: { start: [{ node: 'a' }], nodes: { a: { who: 'Brannoc', text: 'I could fill it in. The hole. I\'ve got the stone. I thought that I\'d better ask you first, seeing that everybody\'s down it.' } } },
  fk_after_hesper: { start: [{ node: 'a' }], nodes: { a: { who: 'Hesper', text: 'I know that face. That\'s your going-down-a-hole face. Take the rest of the pie.' } } },
  fk_after_corin: { start: [{ node: 'a' }], nodes: { a: { who: 'Corin', text: 'He read mine out. I heard him. "Corin Hale." And I thought, "No. I\'ve had that one said to me by somebody who meant it." And I held on to the pillar until he had got to the next.' } } },
};
/** What each company has asked for, as the baker writes it on her slate. */
export const WISH_LINES = {
  dead: 'THE DEAD (black loaf, notched): not over water. Not where people are asleep.', sixty: 'THE SIXTY (square loaf): next street to the dead.', harrowmere: 'HARROWMERE (cottage loaf): Rope Walk or the bridge.',
  camp: 'THE CAMP (four buns): next street to us. Naturally.', bakers: 'US (the plait): where people are asleep. Lantern Street or the lane.',
};
