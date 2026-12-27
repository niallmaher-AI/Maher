/**
 * Conversations and decisions for two. The same words are on both screens. Nobody can hurry the other past a line, because it
 * moves on only when both have read it, and a decision is made only when both choose the same answer.
 *
 * If they differ, they talk it over and vote again. Nobody can hold up the game for ever, and nobody always has to give way:
 * the third time, a coin decides, and whoever loses it has the last word the next time that it comes to this.
 */
import type { Who } from './DuoFight';

export interface TalkChoice { text: string; to: string | null; /** What the record remembers: which question, and which answer. */ decide?: [question: string, answer: string]; /** Whether it brings the two heroes closer. */ trust?: number }
export interface TalkNode { who: string; text: string; /** Without choices there is only "Continue", which leads here. */ to?: string | null; choices?: TalkChoice[]; /** What each hero adds for their own side when the two players differ for the second time. */ argue?: string }
export interface TalkState { at: string; votes: [number | null, number | null]; /** How often they have answered differently. */ differed: number }
export const beginTalk = (at: string): TalkState => ({ at, votes: [null, null], differed: 0 });
export const PATIENCE = 3;

const HOLLIN = 'Hollin, keeper of the beacon', MERRIN = 'Merrin', ROOK = 'Rook';
/** The first night. INVENTED. The two heroes are confirmed; the words are still a proposal. */
export const TALK: Record<string, TalkNode> = {
  hello: { who: HOLLIN, text: 'Merrin, there you are. And you have caught our thief. That is beacon timber, whoever you are.', to: 'thief' },
  thief: { who: ROOK, text: 'It was lying about. I have been cold for nine days. And there are people walking up the far side of your hill who are not breathing, so perhaps we could do this part later.', to: 'caught' },
  caught: { who: MERRIN, text: 'I found Rook at the woodpile, and Hollin is waiting to hear about it. I could say what I saw, or I could say that I asked for the help.',
    argue: 'Merrin says that a keeper\'s word is the only thing a keeper owns. Rook says that a hill is a poor place to be alone on, tonight of all nights.',
    choices: [{ text: 'Tell Hollin the truth, all of it.', to: 'truth', decide: ['timber', 'truth'] }, { text: 'Say that Rook was asked to fetch it.', to: 'cover', decide: ['timber', 'cover'], trust: 1 }] },
  truth: { who: ROOK, text: 'Well. At least I know where I stand with you. Most people wait until I have turned round.', to: 'beacon' },
  cover: { who: ROOK, text: 'You are a dreadful liar. You went red to the ears. ...Nobody has done that for me in a while.', to: 'beacon' },
  beacon: { who: HOLLIN, text: 'The dead are coming up out of the barrows, and there is nothing behind us but the valley. Light the beacon and the garrison will see it. It is a night\'s march. All you have to do is keep it burning until they come.', to: 'two' },
  two: { who: HOLLIN, text: 'The old keepers made this place for two. One holds the flame and one stands in the shade of it, and what the one can move, only the other can read. You will get nowhere on that hill unless you talk to each other. Start with the bridge: a rune each, both at once.', to: 'wounded' },
  wounded: { who: HOLLIN, text: 'One thing more. I have wounded in the cart. They could stay behind your wall and mind the fire. Or I could take them down the road tonight, and tell the garrison to hurry. I will do whatever the two of you decide.',
    argue: 'Merrin says that nobody should be moved in the dark who can lie still by a fire. Rook says that nobody should lie still in a place that is about to be attacked.',
    choices: [{ text: 'Let them stay. They can mind the fire.', to: 'stay', decide: ['wounded', 'stay'] }, { text: 'Take them down the road, and tell them to hurry.', to: 'road', decide: ['wounded', 'road'] }] },
  stay: { who: HOLLIN, text: 'Then they stay, and so do I. A fire with somebody minding it burns slower.', to: null },
  road: { who: HOLLIN, text: 'Then I will not stop to sleep. Watch for their first riders before the end of the night.', to: null },
};

export interface Vote { state: TalkState | null; ok: boolean; choice?: TalkChoice; /** They could not agree, and this player's answer was taken. */ gaveTo?: Who; /** By a coin, and not because it was that player's turn. */ coin?: boolean }
/** One player answers. `word`: who has the last word this time, if somebody lost a coin before. `coin` decides otherwise. */
export function vote(state: TalkState, who: Who, pick: number, word: Who | null = null, coin: () => number = Math.random, talk = TALK): Vote {
  const node = Object.hasOwn(talk, state.at) ? talk[state.at] : undefined, count = node?.choices?.length ?? 1; if (!node || !Number.isInteger(pick) || pick < 0 || pick >= count) return { state, ok: false };
  const votes: TalkState['votes'] = who === 0 ? [pick, state.votes[1]] : [state.votes[0], pick]; if (votes[0] === null || votes[1] === null) return { state: { ...state, votes }, ok: true };
  let gaveTo: Who | undefined, taken = pick;
  if (votes[0] !== votes[1]) { if (state.differed + 1 < PATIENCE) return { state: { ...state, votes: [null, null], differed: state.differed + 1 }, ok: true }; gaveTo = word ?? (coin() < 0.5 ? 0 : 1); taken = votes[gaveTo]!; }
  const c = node.choices?.[taken], to = c ? c.to : node.to ?? null; return { state: to ? beginTalk(to) : null, ok: true, choice: c, gaveTo, coin: gaveTo !== undefined && word === null };
}
