/** Everything that is said in Chapter Six. The rules for conversations are in dialogue.ts. */
import type { Condition } from '../story/Script';
import type { Conversation } from './dialogue';

const FIGHT = 'Draw both swords.';
const after = (flag: string): Condition => ({ flag }), not = (flag: string): Condition => ({ notFlag: flag }), was = (flag: string, is: string): Condition => ({ flag, is });
const KEEPER = 'The Archivist', PELL = 'Quartermaster Pell';

// --- Talking past the patrols -------------------------------------------------------

export const ARCHIVE_PARLEY: Record<string, Conversation> = {
  parley_gw_shingle: { start: [{ node: 'a' }], nodes: {
    a: { text: 'They are both dripping. It has not rained. The nearer of the two puts up a hand to shade his eyes from a sun that is not out.', to: 'hub' },
    hub: { who: 'Drowned hand', text: 'Can you see a light, mister? There ought to be one. Two short, one long. We only want to know which way to steer.', choices: [
      { text: '"You are ashore. You have been ashore for a long time. You can sit down."', to: 'mercy' },
      { text: '"That way. Keep it on your left, and go on walking."', to: 'deceit' },
      { text: 'Strike the two swords together. "There is no light here for you."', to: 'fear' },
      { text: '"Who put it out?"', to: 'who' },
      { text: FIGHT }] },
    who: { who: 'Drowned hand', text: 'It was never the weather. It was a boat going the other way, with a lantern under a cloth, and somebody sitting up very straight in it with a box of keys on her knee. We nearly ran her down.', do: [{ set: 'clue_light' }], to: 'hub' },
    mercy: { text: 'They look down at the stones under their boots, for some time. "Well, I\'ll be," says one of them. They sit down side by side, and the water runs out of them, and goes back down the beach.', do: [{ set: 'talked_gw_shingle' }, { set: 'shingle_mercy' }, { set: 'gw_shingle_rest' }, { decision: 'shingle', text: 'You told two drowned sailors that they had come ashore.' }] },
    fear: { text: 'They back away into the sea, up to the knee, and then the belt. They know the way. That is the worst of it.', do: [{ set: 'talked_gw_shingle' }, { set: 'shingle_fear' }, { decision: 'shingle', text: 'You drove two drowned sailors back into the sea.' }] },
    deceit: { who: 'Drowned hand', text: 'On our left. Right you are, mister. Much obliged.', do: [{ set: 'talked_gw_shingle' }, { set: 'shingle_deceit' }, { decision: 'shingle', text: 'You gave two drowned sailors a light to steer by. There was no light.' }] },
  } },
  parley_gw_porters: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Porter', text: 'Stop there. Nobody walks about in Names without a number. What\'s your number?', to: 'hub' },
    hub: { text: 'There are two of them, both alive, both large, and neither has seen daylight lately.', choices: [
      { text: '"I am in one of these books. I came to look for my mother."', to: 'mercy' },
      { text: '"I have two swords. How many have you?"', to: 'fear' },
      { text: '"One. I am the first visitor."', to: 'deceit' },
      { text: '"What happens to people without a number?"', to: 'what' },
      { text: FIGHT }] },
    what: { who: 'Porter', text: 'I don\'t know. There\'s never been one.', to: 'hub' },
    mercy: { text: 'The large one looks at the other large one. "Third shelf, by the year," he says. "There\'s a cushion on the ladder. My mam\'s on the fifth. I say good morning to her."', do: [{ set: 'talked_gw_porters' }, { set: 'porters_mercy' }, { decision: 'porters', text: 'You told the porters who you were looking for, and they showed you the shelf.' }] },
    fear: { text: '"None," says the porter, after thinking about it. They go and stand in the lodge, with the door shut, and one of them can be heard looking it up.', do: [{ set: 'talked_gw_porters' }, { set: 'porters_fear' }, { decision: 'porters', text: 'You frightened two porters out of the Room of Names.' }] },
    deceit: { text: '"One," says the porter, and writes it down with great care. "Would you believe it? We\'ve got one, Humphrey." He shakes your hand. They have both put on their hats, in order to take them off to you.', do: [{ set: 'talked_gw_porters' }, { set: 'porters_deceit' }, { decision: 'porters', text: 'You told the porters that your number was one. They were delighted.' }] },
  } },
  parley_gw_copyists: { start: [{ node: 'a' }], nodes: {
    a: { text: 'She is about five foot tall, and has been dead for a good while, and there is ink on her up to both elbows. She does not stop writing. She writes on the air, when she has got no paper.', to: 'hub' },
    hub: { who: 'Copyist', text: 'We are behind. We are so behind. She said go on until somebody says stop, and then there was the storm, and I do not think that anybody remembered to.', choices: [
      { text: '"Stop. It is done. It is beautifully done."', to: 'mercy' },
      { text: '"Faster. She is coming to look at it."', to: 'fear' },
      { text: '"There has been a mistake. You are to begin again."', to: 'deceit' },
      { text: '"What are you copying?"', to: 'what' },
      { text: FIGHT }] },
    what: { who: 'Copyist', text: 'I don\'t read it, dear. You would never get to the end of anything, if you read it.', to: 'hub' },
    mercy: { text: 'She puts down a pen that is not there. She looks at her hands. "Dora," says the other one, "it\'s five o\'clock." They go and sit on a bench together with their eyes shut.', do: [{ set: 'talked_gw_copyists' }, { set: 'copyists_mercy' }, { set: 'gw_copyists_rest' }, { decision: 'copyists', text: 'You told the copyists that they could stop.' }] },
    fear: { text: 'They write faster. It makes a noise like mice in a wall. Neither of them looks up as you go by.', do: [{ set: 'talked_gw_copyists' }, { set: 'copyists_fear' }, { decision: 'copyists', text: 'You told the copyists to go faster.' }] },
    deceit: { who: 'Copyist', text: 'From the beginning? Yes. I thought that there might be. There usually is.', do: [{ set: 'talked_gw_copyists' }, { set: 'copyists_deceit' }, { decision: 'copyists', text: 'You told the copyists that they had to begin again.' }] },
  } },
  parley_gw_sealers: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is a suit of black plate, with a round red seal over the heart, and whatever is inside it is not breathing. Beside it a small clerk is holding a very small knife.', to: 'hub' },
    hub: { who: 'Sealbearer', text: 'THIS ROOM IS CLOSED. WHAT IS CUT HERE STAYS CUT.', choices: [
      { text: '"I am not going to put anything back. I only want to read what was taken out."', if: [after('gw_orders_done')], to: 'mercy' },
      { text: '"By whose order? Show me the seal."', to: 'deceit' },
      { text: '"Then you had better cut me, too."', to: 'fear' },
      { text: '"What do you do in here?"', to: 'what' },
      { text: FIGHT }] },
    what: { who: 'Clerk of corrections', text: 'We don\'t change anything. We only take out the parts that upset people. It is surprising how much better a thing reads.', to: 'hub' },
    mercy: { text: '"Oh, read," says the clerk. "Nobody ever wants to read them." The armour looks at the clerk, and then at you. Then it stands aside, with a noise like a stove being moved.', do: [{ set: 'talked_gw_sealers' }, { set: 'sealers_mercy' }, { decision: 'sealers', text: 'You told the clerk of corrections that you only wanted to read. Nobody had ever asked.' }] },
    fear: { text: 'You take one step. The clerk drops the knife, and is gone, and the armour looks after him, and seems to find that it has got nothing left to guard.', do: [{ set: 'talked_gw_sealers' }, { set: 'sealers_fear' }, { decision: 'sealers', text: 'You frightened the clerk of corrections away from the table.' }] },
    deceit: { text: 'The armour looks down. The seal over its heart has been there so long that the crown has worn off it. It puts up a gauntlet, and feels for it. "I SHALL HAVE TO ASK," it says, and goes, and the clerk trots after it.', do: [{ set: 'talked_gw_sealers' }, { set: 'sealers_deceit' }, { decision: 'sealers', text: 'You asked the sealbearer to show you his orders, and he went to look for them.' }] },
  } },
};
export const ARCHIVE_AT_REST: Record<string, string> = { gw_shingle: 'gw_shingle_rest', gw_copyists: 'gw_copyists_rest' };

// --- The ladles ------------------------------------------------------------------------

const pour = (move: string, text: string) => ({ text, to: 'a', do: [{ run: `gw_pour_${move}` }] });

export const ARCHIVE_DIALOGUE: Record<string, Conversation> = {
  /** {ladles} is filled in with what is in each of them: see ArchiveLife.ts. */
  gw_ladles: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The large ladle holds five. The small one holds three. The mould wants four, out of the large one. {ladles}', choices: [
      { text: 'Pour it into the mould.', if: [after('gw_four')], to: 'done', do: [{ run: 'gw_seal' }] },
      pour('fill_big', 'Fill the large ladle from the vat.'), pour('fill_small', 'Fill the small ladle from the vat.'),
      pour('big_to_small', 'Pour the large one into the small one, until it is full.'), pour('small_to_big', 'Pour the small one into the large one, until it is full.'),
      pour('empty_big', 'Tip the large one back into the vat.'), pour('empty_small', 'Tip the small one back into the vat.'),
      { text: 'Leave it.' }] },
    done: { text: 'It runs in like something alive, right up to the line, and stops. You press the stamp into it. When you lift it off there is a crown there, with two points left on it, looking up at you.' },
  } },

  // --- Coming ashore ---------------------------------------------------------------------
  gw_opening: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Four days on the road, and one in a boat. Greywater comes up out of the rain like something that has been left out. There is a cliff, and four houses, and a dark lighthouse, and a great many cabbages.', to: 'b' },
    b: { who: 'Hesper', text: 'I said that I had never owned a boat, and I said that I had never been to sea, and nobody listened, and here we are. It is only sheep, but wetter.', to: 'c' },
    c: { who: 'Umbra', text: 'It is very tidy. I do not like it when a place is tidy and there is nobody in it. It means that somebody is expecting you.', to: 'd' },
    d: { who: 'Solara', text: 'Kael. Whatever is written down in there has been written down already. It cannot get worse because we read it.', to: 'e' },
    e: { who: 'Umbra', text: 'She says that about letters, too.', to: 'f' },
    f: { who: 'Hesper', text: 'I shall stay with the boat. Somebody has to say no to that gull. Shout, if you want to go anywhere.', do: [{ set: 'gw_arrived' }] },
  } },
  gw_hesper: { start: [{ if: [after('chapter_six_complete')], node: 'end' }, { if: [after('gw_in')], node: 'in' }, { node: 'hub' }], nodes: {
    hub: { who: 'Hesper', text: 'Well?', choices: [{ text: '"How did you come to have a boat?"', to: 'boat' }, { text: '"What do you see from here?"', to: 'see' }, { text: '"Keep dry."' }] },
    boat: { who: 'Hesper', text: 'I swapped it for a ram. I have had the best of that. You will find that everybody who has met him would agree.', to: 'hub' },
    see: { who: 'Hesper', text: 'There are two men on the west side who have been walking up and down since before we landed, and not leaving footprints. There is an old light on the point, there, with a box beside the door. And somebody dead is having an argument with the gatehouse.', to: 'hub' },
    in: { who: 'Hesper', text: 'You have got that look that people have when they have been reading. Eat this. It is only cheese.', to: 'hub' },
    end: { who: 'Hesper', text: 'You came down there with two of them talking, and now there is only one. I have buried dogs that I was less sorry for. She may come back. They do, if you leave the gate open. And you should always leave the gate open.', to: 'hub' },
  } },
  gw_pell: { start: [{ if: [after('chapter_six_complete')], node: 'end' }, { if: [after('gw_form_done')], node: 'done' }, { if: [after('gw_stamp')], node: 'stamp' }, { if: [after('gw_in')], node: 'inside' }, { if: [after('gw_pell_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { text: 'A small, upright, extremely dead man in a quartermaster\'s coat is standing before the door with a ledger under his arm. There is seaweed on his hat. He is dictating to himself.', to: 'b' },
    b: { who: PELL, text: '"...and further to my last, I have now been standing here for nine days." Ah. The living gentleman, with two swords. I walked. It is quite straight, along the bottom. One meets some very civil crabs.', to: 'c' },
    c: { who: PELL, text: 'I have come to hand in my ledger. Cairnhold, stores, final. A thing is not finished until somebody has signed for it, and the garrison has been stood down, and there is nobody left to sign. But it says on the plate: OPEN TO EVERYBODY.', to: 'd' },
    d: { who: PELL, text: 'It then says that one must ask in writing, and seal it in RED. I have black wax. I have green. I have nothing on the inventory in red. That is the only colour that we were never issued, and now I know why.', to: 'e', do: [{ set: 'gw_pell_met' }] },
    e: { who: PELL, text: 'The wax house is over there, on the west side. My hands are not warm enough to work it. If you were to make a seal, sir, I would hold the paper. I have got the request made out already. It is in triplicate.', to: 'hub' },
    hub: { who: PELL, text: 'Four measures, it says. Not three. Not five. I do like a place that says what it wants.', choices: [
      { text: '"Who keeps this archive?"', to: 'who' }, { text: '"How is Cairnhold?"', to: 'cairn' }, { text: '"I will see to the wax."' }] },
    who: { who: PELL, text: 'A Miss Vellacott. I have had one letter from her, in thirty years. It said, "Dear Quartermaster, Your blankets do not add up. This is not your fault. Do not write to me again." I have thought about that letter a good deal.', to: 'hub' },
    cairn: { who: PELL, text: 'Swept. I left the key under the mat, and I left a note to say that it was under the mat. One cannot be too careful.', to: 'hub' },
    inside: { who: PELL, text: 'It is even better than I had hoped. They have a tray for pens that are nearly finished. But I have rung the bell four times, sir, and nobody will stamp me. There must be a stamp. In the porters\' lodge, I should think, through there on the west side.', to: 'inhub' },
    inhub: { who: PELL, text: 'I can wait. I am rather good at it.', choices: [{ text: '"I will look for it."' }, { text: '"Does it matter so much, a signature?"', to: 'matter' }] },
    matter: { who: PELL, text: 'There were four hundred and twelve men on that hill, and somebody wrote down that they were provisioned. I should like there to be one place in the world, sir, where it says that they were not.', to: 'inhub' },
    stamp: { who: PELL, text: 'You have found one. "RECEIVED, WITH THANKS." It has never been used. Dear me. Would you do it, sir? I find that my hand is not quite steady. It is the damp.', choices: [
      { text: 'Stamp the ledger. "Received, Quartermaster. With thanks."', to: 'thanks', tag: 'Sign for it', do: [{ set: 'gw_form_done' }, { decision: 'form', text: 'You signed for Quartermaster Pell\'s ledger, and for the four hundred and twelve men in it.' }, { gold: 41 }, { give: 'potion' }, { xp: 40 }] },
      { text: '"In a moment."' }] },
    thanks: { text: 'He looks at the page until the ink is dry. Then he takes off his hat, and finds the seaweed, and puts it in his pocket. "Forty-one gold," he says, "petty cash, surplus. It has been wrong since the first winter. I should like you to have it."', to: 'done' },
    done: { who: PELL, text: 'I had thought that I would feel finished. I find that I should like to see the rest of the shelves. Do you suppose that they take volunteers?' },
    end: { who: PELL, text: 'I have read your file, sir. I hope that you do not mind. It was on the desk. I have entered it as INCOMPLETE.' },
  } },

  // --- The long desk -------------------------------------------------------------------------
  gw_descend: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The paper goes in. You hear it fall, a long way, turning over. Then, somewhere under your feet, somebody says "Oh," and puts down a cup.', to: 'b' },
    b: { text: 'The door opens inward. Behind it there are two hundred steps, and they have been swept.', do: [{ set: 'gw_in' }] },
  } },
  gw_desk: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The bell makes a very small, clean sound. A woman comes out from behind the shelves. She is grey, and straight, and is carrying a pole with a hook on it, twice her own height, for getting down books. She sets a full cup of tea in front of you.', to: 'b' },
    b: { who: KEEPER, text: 'You take it without milk. Good evening, Sir Kael. Constance Vellacott. I am the Archivist. I had the spare cup warmed on Tuesday, but you stopped to help somebody.', to: 'c' },
    c: { who: KEEPER, text: 'I ought to tell you that I know a great deal about you, and that you have never heard of me. I have always thought that it was rather unfair. So please ask me anything. I do not tell lies. I leave things out, sometimes. If I do, I shall say that I am doing it.', to: 'hub' },
    hub: { who: KEEPER, text: 'Yes?', choices: [
      { text: '"Somebody wrote down Harrowmere before it happened."', to: 'harrow' }, { text: '"A prophecy has been cut. In two places, with a chisel."', to: 'cut' }, { text: '"What do you know about me?"', to: 'me' }, { text: '"Where should I begin?"', to: 'begin' }] },
    harrow: { who: KEEPER, text: 'Yes. I have the fair copy. I had it before you had your orders. I read it standing just here, and then I filed it under H. I have never been able to decide what else I might have done. I have a list. It is quite long.', to: 'hub' },
    cut: { who: KEEPER, text: 'It was very well done. One would hardly notice. I am leaving something out, there, Sir Kael. I said that I would tell you.', to: 'hub' },
    me: { who: KEEPER, text: 'That you put the left boot on first. That you count stairs. That you once walked back four miles to pay for an apple. The rest is on the closed shelf, and I am going to ask you not to read it.', to: 'why' },
    why: { who: KEEPER, text: 'I shall not stop you from looking. It says OPEN TO EVERYBODY on the door, and I had that plate polished for you. I only ask. When you have got as far as the red door, please think about why.', to: 'hub' },
    begin: { who: KEEPER, text: 'With the King\'s orders, on the east side. Humphrey has hung them up by their dates. He knows better, but he was told to. After that I think that you will find that you do not need me.', to: 'end' },
    end: { who: KEEPER, text: 'You may read whatever you like. I only ask that you put it back.', do: [{ set: 'gw_met' }] },
  } },

  // --- What he finds ------------------------------------------------------------------------------
  gw_letters_done: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The five of them hang straight, for the first time. Whole. Nicked. One point gone, and two, and three. You read them again, from the left, and it is all one letter.', to: 'b' },
    b: { who: 'Umbra', text: 'The levy. Then a new Archivist. Then the chisel. Then a boy called Kael. Then the village.', to: 'c' },
    c: { who: 'Solara', text: 'It says that the chisel was eight hundred years ago. It says that the First King had it done.', to: 'd' },
    d: { who: 'Umbra', text: 'It was after she came here. It was this King, and it was that woman, with her nice clean hands. He had her cut the stone, and put an old date on the order, so that nobody would ever ask him what it used to say.', to: 'e' },
    e: { who: 'Solara', text: 'And the next thing he did was to send for a squire.', to: 'f' },
    f: { text: 'You were nine. You remember a man in a good coat, on the ferry, who asked you whether you always did as you were told. You had said that it depended who was telling. He had laughed, and given you a coin.', do: [{ set: 'gw_orders_done' }] },
  } },
  gw_strip: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Paper, paper, vellum, paper. Then a thin tray, with a felt lining, and in the felt are two long dents, just the length of the gap in the stone at Cairnhold. The tray is empty. There is a card in it.', to: 'b' },
    b: { text: '"Two strips of black stone, inscribed. Removed to the CLOSED SHELF, under the name of the person concerned."', to: 'c' },
    c: { who: 'Umbra', text: 'She kept them. Someone tells you to destroy a thing, and you do it perfectly, and you keep the pieces. I think that I should like her, if I were not so angry.', to: 'd' },
    d: { text: 'On the back of the card, in pencil, in a clear, round hand: "I am not proud of the join."', do: [{ set: 'gw_strip' }] },
  } },
  gw_catalogue: { start: [{ node: 'a' }], nodes: {
    a: { text: 'LOW FERRY. NINTH. REFUSED. Behind the wall something heavy thinks it over, and the red door goes up into the roof.', to: 'b' },
    b: { who: 'Solara', text: 'That last wheel. There is dust on it. Nobody has turned it for years, Kael. Nobody has oiled it, or changed the words.', to: 'c' },
    c: { who: 'Umbra', text: 'So it said REFUSED before he did it.', to: 'd' },
    d: { text: 'You look at your hand on the wheel. It has not left a mark in the dust that was not there already.' },
  } },

  // --- The Archivist ----------------------------------------------------------------------------------
  gw_archivist: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Everything that was ever sealed in red is in this room, up to the roof, and the heat of the braziers has got into it. Wax is running down the walls. She is standing in the middle of the floor with the long hook in both hands, like someone who has been asked to hold it for a moment.', to: 'b' },
    b: { who: KEEPER, text: 'You did put them all back. I went round behind you and looked. You are the only person who ever has.', to: 'c' },
    c: { who: KEEPER, text: 'I cut the stone, Sir Kael. I was twenty-three. He said that if anybody ever read those lines the whole kingdom would go looking for the man in them, and find him, and ruin him. I thought that it was the kindest order I had ever been given.', to: 'd' },
    d: { who: KEEPER, text: 'And then he told me the rest. That the man in them must not know. If you have read what you are for, then you are only doing as you are told. It will not work. The door will know. I have kept that shut up in here for thirty-one years, and there are four thousand people in a field who are alive because of it.', to: 'hub' },
    hub: { who: KEEPER, text: 'So I am not going to ask you again. I am going to stand here.', choices: [
      { text: '"You could just tell me what it says."', to: 'tell' },
      { text: '"You have known about me since I was nine, and you did nothing."', to: 'nothing' },
      { text: '"Did you ever do anything that you were not told to?"', to: 'ever' },
      { text: '"Stand aside, Miss Vellacott."', to: 'aside' }] },
    tell: { who: KEEPER, text: 'I do not tell lies, and I am leaving something out. I have said so. It is the most that I can do for you.', to: 'hub' },
    nothing: { who: KEEPER, text: 'I sent you a pair of gloves. The winter that you were eleven. I entered them as stationery.', to: 'hub' },
    ever: { who: KEEPER, text: 'I kept the pieces.', to: 'hub' },
    aside: { who: KEEPER, text: 'No. I have read every fight that you were ever in. You lead with whichever hand has just worked, and you do not like to hit a woman, and you always look at the door. I am so very sorry about this.' },
  } },
  gw_yields: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The hook has broken. She goes down on her knees among the papers, and begins, without seeming to know it, to put them in order.', to: 'b' },
    b: { who: KEEPER, text: 'You did something on the west wall just now that is not in any of them. I have no idea where I am going to file it.', to: 'c' },
    c: { who: KEEPER, text: 'I yield. The key is round my neck. I would only like to say that I was right about all of it, and that I wish I had not been so careful.', choices: [
      { text: '"Get up. You are going to write down what really happened."', to: 'spare', tag: 'Let her live, and put it right', do: [{ set: 'archivist_fate', to: 'spared' }, { decision: 'archivist', text: 'You let the Archivist live, and told her to write down what had really happened.' }] },
      { text: '"You filed it under H."', to: 'slay', tag: 'Finish it', do: [{ set: 'archivist_fate', to: 'slain' }, { decision: 'archivist', text: 'You killed the Archivist of Greywater, among her papers.' }] }] },
    spare: { text: 'She looks at you over her glasses for a long moment. "In ink?" she says.' },
    slay: { text: 'She nods. She takes off her glasses first, and folds them, so that they will not be broken.' },
  } },

  // --- The closed shelf -----------------------------------------------------------------------------------
  gw_file: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The box is not locked. On top is a boy\'s glove. Beneath it is a file as thick as your fist, in the same clear hand from end to end, and beneath that, wrapped in felt, are two strips of black stone.' } } },
  gw_lines: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You lay the two strips end to end on the table. They fit. They have been waiting to. And the words run on from where they were cut.', to: 'b' },
    b: { who: 'Inscription', text: 'AND ONLY A THIRD CAN MAKE IT OPEN ITS HAND:\nA KNIGHT WHO BELONGS TO NO KING.\nNONE CAN MAKE ONE. IF ONE IS MADE, IT IS NOT ONE.\nIF ONE SHOULD COME, STAND ASIDE.', to: 'c' },
    c: { who: 'Umbra', text: 'So he read that, and thought: very well, I shall make one.', to: 'd' },
    d: { who: 'Solara', text: 'He gave the order so that you would say no to it. That whole village, Kael. All of those people. He did it to see whether you would refuse.', to: 'e' },
    e: { text: 'You did. You have been proud of it, on some bad nights. It was the only thing that you were ever sure was yours.', to: 'f' },
    f: { who: 'Umbra', text: 'It was yours.', to: 'g' },
    g: { who: 'Solara', text: 'It was. He may have opened the door. He did not walk you through it.', to: 'h', do: [{ set: 'gw_file_read' }] },
    h: { text: 'On the table beside the box there are forty clean sheets of paper, a pen, and a dish of red wax. The copyists could do a hundred by morning. The boat could have them in every town by the end of the week: what the King knew, what he did at Harrowmere, and what he wanted.', to: 'umbra' },
    umbra: { who: 'Umbra', text: 'Send it. All of it. They are fighting for a man who measured them for their graves. They have a right to know what they are standing in front of. I had eight hundred years of being told that it was for my own good.', to: 'solara' },
    solara: { who: 'Solara', text: 'And who holds the wall tomorrow? There are sixty thousand people out there who get up in the morning because they think that somebody is in charge. Take that away tonight, and they will go home, all of them, by every road, in the dark, with the dead walking. Tell them. But tell them when it is over.', to: 'choose' },
    choose: { text: 'They have both stopped talking. You have never known them to do that at the same time.', choices: [
      { text: 'Pick up the pen. "They will hear it now, and from me."', to: 'publish', tag: 'Tell the kingdom the truth. It will break what trust is left', do: [{ set: 'truth_out', to: 'published' }, { decision: 'truth_out', text: 'You told the whole kingdom what the King had done, and why.' }] },
      { text: 'Shut the box. "When it is over. Every word. I swear it."', to: 'hold', tag: 'Keep it until the war is over. You will be the one who knew', do: [{ set: 'truth_out', to: 'held' }, { decision: 'truth_out', text: 'You kept what you had read to yourself, until the war should be over.' }] }] },
    publish: { text: 'You write until the candle is gone. You put in everything. At the end, where there ought to be a seal, you leave a space, and sign your name.' },
    hold: { text: 'You put the file under your arm. It is heavier than it was. You are the only living man who knows, now, and you understand for the first time how somebody might come to live on an island.' },
  } },
  gw_quarrel: { start: [{ if: [was('truth_out', 'published')], node: 'p1' }, { node: 'h1' }], nodes: {
    p1: { who: 'Solara', text: 'You have killed people tonight. I do not say that you meant to. Somebody on a wall will read that, and put down his spear, and go home to his children, and he will not get there.', to: 'p2' },
    p2: { who: 'Umbra', text: 'And how many has the other thing killed? The quiet? Four hundred and twelve on a mountain, and every one of them was told that supper was on its way!', to: 'p3' },
    p3: { who: 'Solara', text: 'You like it. You like it when things break.', to: 'p4' },
    p4: { who: 'Umbra', text: 'I like it when somebody says so.', to: 'turn' },
    h1: { who: 'Umbra', text: '"When it is over." Do you know who else said that? It is in the file. It is on nearly every page.', to: 'h2' },
    h2: { who: 'Solara', text: 'It is not the same. He did it for himself. Kael is doing it so that they live.', to: 'h3' },
    h3: { who: 'Umbra', text: 'They always say that it is so that somebody lives! She said it, in there, with her hook! And you were made of light, sister, and you would put a cloth over it.', to: 'h4' },
    h4: { who: 'Solara', text: 'I would put my hand over a child\'s eyes. Yes. I would do it again.', to: 'turn' },
    turn: { text: 'It goes on for a long time. You have carried them both for a thousand miles, and it had never come into your head that they could want different things. And then it is quiet, and only one of them is still angry. The other has made up her mind.', do: [{ run: 'gw_who_leaves' }] },
  } },
  gw_leaves: { start: [{ if: [was('sword_left', 'solara'), was('truth_out', 'published')], node: 's1' }, { if: [was('sword_left', 'solara')], node: 's0' }, { if: [was('truth_out', 'held')], node: 'u1' }, { node: 'u0' }], nodes: {
    s1: { who: 'Solara', text: 'I cannot stay in a hand that did that. I am not punishing you. I have to go and stand by the ones that it will fall on, and I cannot do that from here.', to: 's2' },
    s0: { who: 'Solara', text: 'You did as I asked, tonight. Thank you for it. But it was the first time in a long while, Kael, and I have been counting. You listen to her. You have for a year. I do not think that you know that you do it.', to: 's2' },
    s2: { who: 'Solara', text: 'Put me down, please. Here, on the table. I should like to do it properly.', to: 's3' },
    s3: { text: 'You lay her down. The light stands up out of the steel, by itself. It is about the height of a girl of seventeen, in both her boots. It looks back at you once. Then it goes out by the red door, and up the stair, and you see it on every wall as it climbs, getting smaller.', to: 's4', do: [{ run: 'gw_gone' }] },
    s4: { who: 'Umbra', text: 'She will catch cold.', to: 's5' },
    s5: { text: 'You wait. Umbra does not say anything else. The sword on the table is only a sword.' },
    u1: { who: 'Umbra', text: 'I would have followed you into anything. I did. But I will not be a thing that somebody keeps in a box, and I will not be carried by somebody who has one.', to: 'u2' },
    u0: { who: 'Umbra', text: 'You sent it. I am glad. I shall remember that you did. But you did it like a man paying a bill, and all the way here it has been her that you turned your head to. I am tired of being the one you are sorry about.', to: 'u2' },
    u2: { who: 'Umbra', text: 'Put me down. No, do not say something nice. I should only believe it.', to: 'u3' },
    u3: { text: 'You lay her down. The dark stands up out of the steel, by itself. It is about the height of a girl of seventeen, barefoot. It does not look back. It goes out by the red door, and as it passes them the lamps in the reading room go down, one after another, and come up again.', to: 'u4', do: [{ run: 'gw_gone' }] },
    u4: { who: 'Solara', text: 'She has not got a lamp with her. She does not like it, you know, the dark. She has never told anybody.', to: 'u5' },
    u5: { text: 'You wait. Solara has stopped talking, but she is still warm. The sword on the table is only a sword.' },
  } },
  gw_end: { start: [{ if: [was('archivist_fate', 'spared')], node: 'spared' }, { node: 'alone' }], nodes: {
    spared: { who: KEEPER, text: 'I heard it on the stair. I did not write it down. I thought that you would like to know that there is one thing about you that is not on a shelf.', to: 'where' },
    alone: { text: 'There is nobody to put the lamps out. You go round and do it yourself. It takes until morning, and there is always one more.', to: 'where' },
    where: { text: 'On the landing stage Hesper looks at you, and then at the sword on your back that is not humming, and moves up to make room.', do: [{ run: 'gw_landing' }], to: 'quarry' },
    quarry: { who: 'Hesper', text: 'Something went over, in the night, going inland. I thought that it was weather. It went towards the moor, and the old quarry. My gran used to say that there was nothing up there but the place where they first dug the stone for it. She never would say for what.', do: [{ set: 'clue_quarry' }] },
  } },

  // --- Talking to them ---------------------------------------------------------------------------------------
  gw_keeper: { start: [{ if: [after('chapter_six_complete')], node: 'end' }, { if: [after('archivist_fate')], node: 'wrote' }, { if: [after('gw_strip')], node: 'strip' }, { if: [after('gw_orders_done')], node: 'orders' }, { node: 'hub' }], nodes: {
    hub: { who: KEEPER, text: 'Is there something that you cannot find?', choices: [
      { text: '"The letters in the room of orders."', if: [not('gw_orders_done')], to: 'letters' }, { text: '"Do you live here by yourself?"', to: 'live' }, { text: '"There is a man here with a ledger."', if: [not('gw_form_done')], to: 'pell' }, { text: '"No. Thank you."' }] },
    letters: { who: KEEPER, text: 'A date is only what somebody wanted you to think. I should look at the wax. There is a book about it, that I left out on the second table. I am so careless.', to: 'hub' },
    live: { who: KEEPER, text: 'There is Humphrey, and the other one, who is also Humphrey. And there are the copyists, but they are dead, and shy. I talk to the cabbages. I would not call it a conversation.', to: 'hub' },
    pell: { who: KEEPER, text: 'I know. I have been standing behind that shelf since he came in, trying to think what to say to him. I read his blankets, for thirty years, and I knew exactly where they had gone. The stamp is in the lodge. I should be glad if it were you.', to: 'hub' },
    orders: { who: KEEPER, text: 'You have them the right way round. Yes. I was twenty-three. The tray is in Corrections, if you want to see it. I should warn you that it is empty.', to: 'hub' },
    strip: { who: KEEPER, text: 'It is only the three wheels, now. You know all three. I set them myself, the day that you were made a squire, and I have hoped every year since that I should have to change one.', to: 'hub' },
    wrote: { who: KEEPER, text: 'It is open. I shall be here. I have some ink to find.' },
    end: { who: KEEPER, text: 'I have got as far as the gloves. It is extraordinary how much quicker it goes when one does not have to leave things out.', choices: [{ text: '"What else is on that shelf?"', to: 'else' }, { text: '"Go on writing."' }] },
    else: { who: KEEPER, text: 'It was tried once before you, in the old King\'s time, with a general. Kings do read one another\'s papers. They asked the general to do something unforgivable, and he refused, and they waited to see whether he was the one. But he had four hundred and twelve men who belonged to him, and he would not leave them. So he was not nobody\'s, you see. He was theirs.' },
  } },
  gw_idony: { start: [{ if: [after('chapter_six_complete')], node: 'end' }, { node: 'hub' }], nodes: {
    hub: { who: 'Dame Idony', text: 'Somebody has labelled the cabbages. I do not know why that should frighten me.', choices: [
      { text: '"Fight beside me."', if: [not('with_idony')], to: 'with', do: [{ set: 'with_corin', to: false }, { set: 'with_idony' }] }, { text: '"Wait for me here."', if: [after('with_idony')], to: 'wait', do: [{ set: 'with_idony', to: false }] },
      { text: '"What do you think that we shall find?"', to: 'find' }, { text: '"Stay close."' }] },
    with: { who: 'Dame Idony', text: 'Good. I was beginning to tidy the beach.' }, wait: { who: 'Dame Idony', text: 'With the shepherd, and the boat. Very well. I shall practise being sick over the side, for later.' },
    find: { who: 'Dame Idony', text: 'My own name, I expect. I signed things. I used to sign things all day long. You could have put anything in front of me.', to: 'hub' },
    end: { who: 'Dame Idony', text: 'I was in your file. Page two hundred and six. "The girl Marsh is fond of him. This may be useful." I have been sitting here thinking of all the times that it was.', to: 'end2' },
    end2: { who: 'Dame Idony', text: 'She will come back, Kael. I read out a charge against you, in front of everybody, and I came back.', to: 'hub' },
  } },
  gw_corin: { start: [{ if: [after('chapter_six_complete')], node: 'end' }, { node: 'hub' }], nodes: {
    hub: { who: 'Corin', text: 'Nice bit of coopering, that jetty. Somebody cared about that.', choices: [
      { text: '"Fight beside me."', if: [not('with_corin')], to: 'with', do: [{ set: 'with_idony', to: false }, { set: 'with_corin' }] }, { text: '"Wait for me here."', if: [after('with_corin')], to: 'wait', do: [{ set: 'with_corin', to: false }] },
      { text: '"Can you read, Corin?"', to: 'read' }, { text: '"Stay close."' }] },
    with: { who: 'Corin', text: 'On the left, then.' }, wait: { who: 'Corin', text: 'I will see if that boat wants caulking. It does. I have already looked.' },
    read: { who: 'Corin', text: 'Barrels, mostly. Wren reads to me. I should not like to see what they have got written down about Harrowmere. I was there. I know what it said.', to: 'hub' },
    end: { who: 'Corin', text: 'So it was done to see what you would do. All of us. I have been turning that over. I keep wanting to hit something, and then I look at you, and you were only what they hit us with.', to: 'end2' },
    end2: { who: 'Corin', text: 'You came back for me when I was a good way gone. Go and do that again.', to: 'hub' },
  } },
};
