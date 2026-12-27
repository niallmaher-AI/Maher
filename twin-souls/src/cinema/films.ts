/**
 * The films. Places are measured from the dying one's feet: [to their right, up, towards Kael], in metres (see Film.ts).
 * A film may be skipped, so it must never hold something the player needs to know. Say that in the conversation around it.
 */
import { Color3 } from '@babylonjs/core';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import type { Film } from './Film';

const EMBER = new Color3(1, 0.78, 0.5), FREED = new Color3(0.75, 0.9, 1), PALE = new Color3(0.45, 0.72, 1), VAULT_LAMP = new Color3(0.75, 0.88, 1);

/** The Guardian of Two Souls has stood watch since before there were kings. Its charge goes to Kael, and the stone lets go. */
const guardian: Film = {
  seconds: 19, kael: 4.2,
  shots: [
    { at: 0, eye: [1.5, 1.75, 7.0], toEye: [1.1, 1.7, 5.9], look: [-0.1, 1.5, 0] },
    { at: 3.9, eye: [-1.15, 1.5, 2.5], toEye: [-0.85, 1.55, 2.2], look: [0, 2.0, 0.2], lens: 0.62 },
    { at: 7.6, eye: [2.3, 2.2, -3.2], toEye: [1.8, 2.3, -3.0], look: [0, 1.55, 2.4], lens: 0.8 },
    { at: 11.0, eye: [2.9, 0.8, 4.6], toEye: [2.7, 0.8, 4.2], look: [0, 1.15, 0] },
    { at: 14.6, eye: [-1.5, 0.9, 2.9], toEye: [-2.6, 3.1, 5.6], look: [0.3, 0.8, 0.3], toLook: [0.2, 0.6, 0.6] },
  ],
  captions: [
    { at: 0.8, until: 3.9, who: 'The Guardian', text: 'I HAVE STOOD HERE SINCE BEFORE THERE WERE KINGS.' },
    { at: 4.2, until: 7.6, who: 'The Guardian', text: 'NOW SOMEONE ELSE IS AWAKE. I MAY LIE DOWN.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.kael(null); s.plantSword([-0.95, 0, 1.0]); s.lamp([1.8, 3.2, 2.6], new Color3(1, 0.82, 0.62), 9); } },
    { at: 1.6, do: (s) => { s.sound('stone'); s.crack(1.1, 2.6, EMBER); s.shake(0.04); } },
    { at: 4.0, do: (s) => { s.pose('gaze'); s.crack(2.6, 3, EMBER); } },
    { at: 6.3, do: (s) => { s.eyes(0, 1.1); } },
    { at: 7.7, do: (s) => { s.pose('kneel'); s.sound('light'); s.burst([0, 1.9, 0.4], SOLARA_COLOUR, 40, true); s.soul(SOLARA_COLOUR, [[0, 1.9, 0.4], [1.3, 3.0, 1.2], [0.5, 2.5, 2.9], [0.45, 1.2, 4.2]], 2.5, () => { s.sound('perfect'); s.burst([0.45, 1.2, 4.2], SOLARA_COLOUR, 50); }); } },
    { at: 8.1, do: (s) => { s.sound('shadow'); s.soul(UMBRA_COLOUR, [[0, 1.9, 0.4], [-1.4, 2.8, 1.0], [-0.7, 2.2, 3.0], [-0.45, 1.2, 4.2]], 2.5, () => { s.burst([-0.45, 1.2, 4.2], UMBRA_COLOUR, 50); }); } },
    { at: 9.9, do: (s) => { s.kael(null, true); s.crack(0.5, 1.2, EMBER); } },
    { at: 11.0, do: (s) => { s.shatter('stone', 150, 0.6); s.lamp([2.6, 2.2, 3.4], new Color3(1, 0.8, 0.6), 8); } },
    { at: 11.6, do: (s) => { s.sound('crumble'); s.shake(0.12); s.dust(1.3, 60); } },
    { at: 12.2, do: (s) => { s.shake(0.1); s.dust(1.8, 50); } },
    { at: 14.6, do: (s) => { s.kael(null); s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.95, 0, 1.0]); s.shatter('stone', 150); },
};

/**
 * General Thrale, when Kael refuses the army and wins the duel. Niall decided on 26 December 2026 that he dies for good.
 * The last blow is played in slow motion, he yields, his body goes up as ash, and his soul leaves. The sword stays.
 */
const thrale: Film = {
  seconds: 25, kael: 1.75,
  shots: [
    { at: 0, eye: [3.3, 1.35, 1.7], toEye: [2.7, 1.3, 1.5], look: [0, 1.25, 0.8] },
    { at: 2.7, eye: [-2.0, 0.8, 1.5], toEye: [-1.75, 0.85, 1.35], look: [0, 1.0, 0], lens: 0.62 },
    { at: 6.0, eye: [0.75, 1.75, 3.0], toEye: [0.65, 1.7, 2.7], look: [-0.05, 1.05, 0], lens: 0.62 },
    { at: 10.2, eye: [3.6, 1.2, 0.9], toEye: [3.2, 1.2, 0.9], look: [0, 1.0, 0.85], lens: 0.62 },
    { at: 13.4, eye: [-2.4, 0.8, 3.4], toEye: [-2.1, 0.8, 3.1], look: [0, 1.1, 0.2] },
    { at: 17.0, eye: [1.7, 0.4, 3.3], look: [0, 1.7, 0], toLook: [0, 4.7, -0.6], lens: 0.75 },
    { at: 20.3, eye: [2.2, 1.0, 3.4], toEye: [3.6, 2.7, 5.4], look: [0, 0.8, 0.8] },
  ],
  captions: [
    { at: 3.8, until: 5.9, who: 'General Thrale', text: 'I yield.' },
    { at: 6.2, until: 10.1, who: 'General Thrale', text: 'That is the only way out for the dead, Kael. Beaten fairly, and willing to go.' },
    { at: 10.5, until: 13.2, who: 'General Thrale', text: 'Tell Kerrow the command is hers.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.speed = 0.36; s.pose(null); s.boss.model.guard = true; s.kael('heavy', true); s.sound('swing'); } },
    { at: 1.8, do: (s) => { s.sound('hit'); s.shake(0.1); s.burst([0, 1.2, 0.3], EMBER, 40); s.pose('stagger'); } },
    { at: 2.7, do: (s) => { s.speed = 1; s.plantSword([-0.42, 0, 0.75]); s.pose('kneel'); s.sound('knock'); s.kael(null, true); } },
    { at: 4.6, do: (s) => { s.kael(null); } },
    { at: 6.0, do: (s) => { s.pose('gaze'); } },
    { at: 12.2, do: (s) => { s.eyes(0, 1.4); } },
    { at: 13.4, do: (s) => { s.shatter('ash', 420, 0.4); } },
    { at: 13.8, do: (s) => { s.sound('whisper'); s.burst([0, 0.5, 0], EMBER, 40, true); } },
    { at: 14.5, do: (s) => { s.burst([0, 1.0, 0], EMBER, 40, true); } },
    { at: 15.2, do: (s) => { s.sound('light'); s.soul(FREED, [[0, 1.0, 0], [0.3, 1.5, 0.3], [-0.3, 2.8, 0.1], [0.2, 5, -0.6], [0, 11, -3]], 5.8); } },
    { at: 17.0, do: (s) => { s.kael('kneel'); } },
    { at: 20.6, do: (s) => { s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.42, 0, 0.75]); s.hide(); },
};

/** Sir Ambrose Quill, who had only other people's voices left. They leave one at a time, and the last thing in him is his own. */
const herald: Film = {
  seconds: 24, kael: 2.4,
  shots: [
    { at: 0, eye: [2.5, 1.5, 3.2], toEye: [2.1, 1.45, 2.8], look: [0, 1.3, 0.2] },
    { at: 3.2, eye: [-1.7, 1.0, 2.2], toEye: [-1.45, 1.0, 1.95], look: [0, 1.1, 0], lens: 0.66 },
    { at: 7.2, eye: [2.8, 0.5, 3.8], toEye: [3.2, 0.5, 4.2], look: [0, 1.4, 0], toLook: [0, 4.4, 0] },
    { at: 12.4, eye: [0.7, 1.5, 2.3], toEye: [0.55, 1.42, 1.95], look: [-0.05, 1.3, 0], lens: 0.6 },
    { at: 17.6, eye: [-2.6, 1.0, 3.6], toEye: [-3.0, 2.2, 5.2], look: [0, 0.8, 0.5] },
  ],
  captions: [
    { at: 3.6, until: 7.0, who: 'The Herald', text: 'Stand easy. Is it time to come in? Kael. Kael. Is it time' },
    { at: 12.8, until: 15.0, who: 'Ambrose Quill', text: 'Oh.' },
    { at: 15.2, until: 17.5, who: 'Ambrose Quill', text: 'That one is mine. How thin it is.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('stagger'); s.kael(null, true); s.sound('hit'); s.shake(0.07); s.lamp([1.6, 3, 2.4], new Color3(1, 0.86, 0.68), 7); } },
    { at: 1.8, do: (s) => { s.pose('kneel', false); s.sound('knock'); } },
    { at: 3.4, do: (s) => { s.kael(null); s.sound('whisper'); } },
    { at: 7.2, do: (s) => { s.sound('light'); s.soul(FREED, [[0, 1.3, 0.2], [0.9, 2.2, 0.5], [0.5, 6, -0.5], [0.8, 12, -2]], 5); } },
    { at: 8.0, do: (s) => { s.sound('whisper'); s.soul(EMBER, [[0, 1.3, 0.2], [-1.0, 2.0, 0.6], [-0.7, 5.5, 0], [-1.2, 12, -1]], 5); } },
    { at: 8.8, do: (s) => { s.soul(new Color3(0.8, 1, 0.8), [[0, 1.3, 0.2], [0.2, 2.4, 1.0], [1.4, 6, 0.6], [1.6, 12, 0]], 5); } },
    { at: 9.6, do: (s) => { s.sound('light'); s.soul(new Color3(1, 0.82, 0.86), [[0, 1.3, 0.2], [-0.4, 2.2, -0.6], [-1.6, 6, -1], [-1.5, 12, -2]], 5); } },
    { at: 12.4, do: (s) => { s.pose('gaze', false); } },
    { at: 16.6, do: (s) => { s.eyes(0, 1.0); } },
    { at: 17.6, do: (s) => { s.pose('kneel', false); s.shatter('ash', 380, 0.4); s.sound('whisper'); s.burst([0, 0.6, 0], EMBER, 40, true); } },
    { at: 18.6, do: (s) => { s.kael('kneel'); s.sound('bell'); } },
  ],
  end: (s) => { s.hide(); },
};

/**
 * The First Rank, in the vault. The ensign has asked everyone who came down for his relief. Kael calls the roll, each of the
 * three answers, and they are let go. The other dead in the hall are still waiting: the conversation afterwards is theirs.
 */
const firstRank: Film = {
  seconds: 26, kael: 3.4, others: [{ right: -2.1, ahead: -0.5 }, { right: 2.1, ahead: -0.5 }],
  shots: [
    { at: 0, eye: [1.7, 1.9, 6.6], toEye: [1.3, 1.8, 5.7], look: [0, 1.15, 0] },
    { at: 4.2, eye: [-0.95, 1.0, 2.3], toEye: [-0.8, 1.05, 2.0], look: [0, 1.25, 0.1], lens: 0.6 },
    { at: 7.2, eye: [0.9, 1.9, -1.9], toEye: [0.7, 1.9, -1.6], look: [-0.1, 1.35, 3.4], lens: 0.62 },
    { at: 10.6, eye: [-4.4, 1.3, 2.4], toEye: [-3.7, 1.3, 2.7], look: [0.2, 1.0, -0.4], lens: 0.8 },
    { at: 15.2, eye: [0.85, 1.15, 2.3], toEye: [0.7, 1.2, 2.0], look: [0, 1.38, 0.1], lens: 0.6 },
    { at: 19.4, eye: [2.5, 0.8, 4.4], toEye: [2.3, 0.9, 4.1], look: [0, 1.2, 0], toLook: [0, 2.1, 0] },
    { at: 22.6, eye: [1.4, 1.1, 5.6], toEye: [2.6, 2.4, 8.6], look: [0, 0.9, 0.3], toLook: [0, 1.3, 0] },
  ],
  captions: [
    { at: 4.8, until: 6.9, who: 'The Ensign', text: 'Relief?' },
    { at: 7.6, until: 10.4, who: 'Kael', text: 'First Rank. Answer the roll.' },
    { at: 11.0, until: 12.7, who: 'First shield', text: 'Here.' },
    { at: 13.1, until: 14.8, who: 'Second shield', text: 'Here.' },
    { at: 15.6, until: 17.2, who: 'The Ensign', text: 'Here.' },
    { at: 17.4, until: 19.3, who: 'Kael', text: 'You are relieved.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.other(0, 'kneel', true); s.other(1, 'kneel', true); s.kael(null); s.plantSword([-0.85, 0, 0.6]); s.lamp([2.2, 3.6, 3.4], VAULT_LAMP, 15, 16); } },
    // He is still beating time with his heel, and it is slowing down.
    { at: 0.5, do: (s) => { s.sound('knock'); } },
    { at: 1.6, do: (s) => { s.sound('knock'); } },
    { at: 3.1, do: (s) => { s.sound('knock'); } },
    { at: 4.2, do: (s) => { s.pose('gaze'); s.eyes(3, 0.8); } },
    { at: 10.6, do: (s) => { s.shatter('ash', 420, 1.5, s.others[0], PALE); s.shatter('ash', 420, 3.6, s.others[1], PALE); } },
    { at: 12.1, do: (s) => { s.sound('whisper'); s.soul(PALE, [[-2.1, 1.0, -0.5], [-2.0, 2.6, -0.4], [-1.5, 6, -0.8], [-1, 10.5, -1]], 4.4); } },
    { at: 14.2, do: (s) => { s.sound('whisper'); s.soul(PALE, [[2.1, 1.0, -0.5], [2.0, 2.6, -0.4], [1.5, 6, -0.8], [1, 10.5, -1]], 4.4); } },
    { at: 17.9, do: (s) => { s.eyes(0, 1.2); } },
    { at: 19.4, do: (s) => { s.shatter('ash', 420, 0.2, s.boss, PALE); } },
    { at: 19.8, do: (s) => { s.sound('light'); s.burst([0, 0.8, 0], PALE, 40, true); s.soul(PALE, [[0, 1.0, 0], [0.3, 1.7, 0.2], [-0.2, 4, 0], [0, 10.5, -0.5]], 5); } },
    { at: 22.6, do: (s) => { s.kael('kneel'); } },
  ],
  end: (s) => { s.plantSword([-0.85, 0, 0.6]); s.hide(); s.others.forEach((a) => s.hide(a)); },
};

/**
 * Captain Verrin, on the road below the gate, when Kael has accepted the army. He is a living man, so nothing glows and
 * nothing rises. He falls in the snow, and the last shot shows who is standing behind Kael.
 */
const captain: Film = {
  seconds: 23, kael: 1.75, others: [{ right: -2.3, ahead: -2.2 }, { right: 2.4, ahead: -2.6 }],
  shots: [
    { at: 0, eye: [3.3, 1.35, 1.7], toEye: [2.7, 1.3, 1.5], look: [0, 1.25, 0.8] },
    { at: 2.7, eye: [-1.6, 0.95, 1.25], toEye: [-1.4, 1.0, 1.15], look: [0, 1.0, 0], lens: 0.62 },
    { at: 6.6, eye: [1.25, 1.35, 1.75], toEye: [1.1, 1.3, 1.6], look: [0, 1.1, 0], lens: 0.58 },
    { at: 10.8, eye: [-2.2, 0.9, 1.2], toEye: [-2.0, 0.9, 1.1], look: [0, 1.0, 0.5], lens: 0.66 },
    { at: 14.2, eye: [3.4, 0.55, 2.4], toEye: [3.1, 0.55, 2.2], look: [0, 0.6, 0.2] },
    { at: 17.6, eye: [-1.3, 0.7, -3.4], toEye: [-1.9, 2.2, -5.0], look: [0, 1.1, 1.8], toLook: [0, 1.1, 3.0], lens: 0.8 },
  ],
  captions: [
    { at: 3.3, until: 6.3, who: 'Captain Verrin', text: 'I held the lantern, the first time.' },
    { at: 6.9, until: 10.5, who: 'Captain Verrin', text: 'I was a boy. Nobody told me what the saws were for.' },
    { at: 11.2, until: 14.0, who: 'Captain Verrin', text: 'If he asks you... I did not run.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.speed = 0.36; s.pose(null); s.boss.model.guard = true; s.other(0, 'kneel'); s.other(1, 'kneel'); s.kael('heavy', true); s.sound('swing'); } },
    { at: 1.8, do: (s) => { s.sound('hit'); s.shake(0.1); s.pose('stagger'); } },
    { at: 2.7, do: (s) => { s.speed = 1; s.pose('kneel'); s.sound('knock'); s.kael(null, true); } },
    { at: 4.4, do: (s) => { s.kael(null); } },
    { at: 6.6, do: (s) => { s.pose('gaze'); } },
    { at: 14.2, do: (s) => { s.kaelTo([0.5, 0, 2.7]); } },
    { at: 14.4, do: (s) => { s.pose('fall'); } },
    { at: 15.3, do: (s) => { s.sound('knock'); } },
    // Kael has stood the captain's sword in the snow beside him.
    { at: 17.6, do: (s) => { s.plantSword([-0.8, 0, 0.9]); s.kael(null); } },
    { at: 18.4, do: (s) => { s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.8, 0, 0.9]); s.hide(); },
};

/** The King's guard, when Kael has let them go. Three friends who sat down together get up together, and it is lighter each time. */
const GOLD = new Color3(1, 0.86, 0.55);
const guardFreed: Film = {
  seconds: 25, kael: 2.3, others: [{ right: -1.5, ahead: -0.7 }, { right: 1.5, ahead: -0.7 }],
  shots: [
    { at: 0, eye: [2.4, 1.6, 4.4], toEye: [2.0, 1.5, 3.8], look: [0, 0.95, 0] },
    { at: 3.6, eye: [-0.9, 1.15, 2.1], toEye: [-0.75, 1.15, 1.85], look: [0, 1.15, 0], lens: 0.62 },
    { at: 7.4, eye: [3.4, 1.0, 1.7], toEye: [3.0, 1.0, 1.7], look: [0.8, 0.85, -0.6], lens: 0.66 },
    { at: 11.2, eye: [-3.6, 1.0, 1.9], toEye: [-3.1, 1.0, 1.9], look: [-0.8, 0.85, -0.6], lens: 0.66 },
    { at: 15.0, eye: [0.5, 0.45, 4.6], toEye: [0.4, 0.5, 5.2], look: [0, 1.4, 0], toLook: [0, 4.4, -0.4] },
    { at: 20.2, eye: [-1.9, 1.7, -2.7], toEye: [-2.7, 2.7, -4.0], look: [0, 0.9, 1.9] },
  ],
  captions: [
    { at: 4.0, until: 7.2, who: 'Sir Godfrey Stane', text: 'On your feet, the pair of you. We are off duty.' },
    { at: 7.8, until: 10.9, who: 'Sir Wystan Holt', text: 'It has stopped. Linnet, it has stopped calling me.' },
    { at: 11.6, until: 14.8, who: 'Dame Linnet Crewe', text: 'Good. Shove up, then. I said that I would come too.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.other(0, 'kneel'); s.other(1, 'kneel'); s.kael(null); s.plantSword([-0.7, 0, 0.8]); s.lamp([1.8, 3.2, 3.0], new Color3(1, 0.84, 0.62), 12, 14); } },
    { at: 3.6, do: (s) => { s.pose('gaze', false); s.eyes(0, 2.4); } },
    { at: 7.4, do: (s) => { s.other(1, 'gaze'); s.eyes(0, 1.6, s.others[1]); s.sound('light'); } },
    { at: 11.2, do: (s) => { s.other(0, 'gaze'); s.eyes(0, 1.6, s.others[0]); } },
    { at: 15.0, do: (s) => { s.shatter('ash', 380, 0.2, s.boss, GOLD); s.shatter('ash', 380, 0.5, s.others[0], GOLD); s.shatter('ash', 380, 0.8, s.others[1], GOLD); s.sound('light'); } },
    { at: 15.6, do: (s) => { s.soul(GOLD, [[0, 1.0, 0], [0.2, 2.2, 0.2], [0, 5, -0.3], [0, 11, -1]], 5.2); } },
    { at: 15.9, do: (s) => { s.soul(FREED, [[-1.5, 1.0, -0.7], [-1.0, 2.2, -0.2], [-0.4, 5, -0.2], [-0.4, 11, -1]], 5.2); } },
    { at: 16.2, do: (s) => { s.soul(FREED, [[1.5, 1.0, -0.7], [1.0, 2.2, -0.2], [0.4, 5, -0.2], [0.4, 11, -1]], 5.2); } },
    { at: 20.2, do: (s) => { s.kael('kneel'); s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.7, 0, 0.8]); s.hide(); s.others.forEach((a) => s.hide(a)); },
};
/** The same three, when Kael has not. Nothing rises. The voice behind the wall takes them back, one after another. */
const guardSlain: Film = {
  seconds: 23, kael: 1.75, others: [{ right: -1.7, ahead: -0.9 }, { right: 1.7, ahead: -0.9 }],
  shots: [
    { at: 0, eye: [3.0, 1.3, 1.9], toEye: [2.5, 1.25, 1.7], look: [0, 1.1, 0.7] },
    { at: 3.2, eye: [-0.9, 1.0, 2.0], toEye: [-0.75, 1.0, 1.8], look: [0, 1.0, 0], lens: 0.62 },
    { at: 7.0, eye: [-3.4, 0.8, 2.4], toEye: [-3.0, 0.8, 2.4], look: [-0.6, 0.6, -0.5], lens: 0.72 },
    { at: 11.2, eye: [2.3, 0.6, 3.4], toEye: [2.7, 0.6, 3.8], look: [0, 0.6, -0.2] },
    { at: 16.4, eye: [-1.3, 1.6, -3.0], toEye: [-1.8, 2.4, -4.4], look: [0, 1.1, 1.8] },
  ],
  captions: [
    { at: 3.6, until: 6.8, who: 'Sir Godfrey Stane', text: 'Thank you. I had hoped for the other thing. But thank you.' },
    { at: 7.4, until: 10.8, who: 'Dame Linnet Crewe', text: 'Wystan? Shut your eyes. It is only until morning.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.speed = 0.4; s.pose('kneel'); s.other(0, 'kneel'); s.other(1, 'kneel'); s.kael('heavy', true); s.sound('swing'); s.lamp([1.8, 3.2, 3.0], new Color3(0.8, 0.8, 1), 11, 14); } },
    { at: 1.6, do: (s) => { s.sound('hit'); s.shake(0.07); } },
    { at: 3.2, do: (s) => { s.speed = 1; s.plantSword([-0.7, 0, 0.8]); s.pose('gaze', false); s.kael(null, true); } },
    { at: 7.0, do: (s) => { s.other(0, 'fall'); s.sound('knock'); s.kael(null); } },
    { at: 9.0, do: (s) => { s.other(1, 'fall'); s.sound('knock'); } },
    { at: 11.2, do: (s) => { s.pose('fall'); s.eyes(0, 1.6); s.eyes(0, 1.6, s.others[0]); s.eyes(0, 1.6, s.others[1]); s.sound('whisper'); } },
    { at: 13.4, do: (s) => { s.sound('deepDrum'); } },
    { at: 16.4, do: (s) => { s.shatter('ash', 300, 0.3); s.shatter('ash', 300, 0.6, s.others[0]); s.shatter('ash', 300, 0.9, s.others[1]); s.sound('shadow'); } },
    { at: 19.0, do: (s) => { s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.7, 0, 0.8]); s.hide(); s.others.forEach((a) => s.hide(a)); },
};

/** The Marshal is alive, and stays alive. Nothing leaves him but the certainty. Somebody hands him a bucket. */
const marshalSpared: Film = {
  seconds: 24, kael: 2.1, others: [{ right: -1.9, ahead: -2.4 }, { right: 1.9, ahead: -2.4 }],
  shots: [
    { at: 0, eye: [2.6, 1.5, 3.6], toEye: [2.1, 1.4, 3.1], look: [0, 1.0, 0] },
    { at: 4.2, eye: [-0.95, 1.2, 1.9], toEye: [-0.8, 1.2, 1.7], look: [0, 1.15, 0], lens: 0.6 },
    { at: 8.4, eye: [3.0, 1.1, 0.4], toEye: [2.6, 1.1, 0.2], look: [-1.4, 1.2, -2.4], lens: 0.7 },
    { at: 12.4, eye: [0.8, 1.3, 1.8], toEye: [0.7, 1.35, 1.6], look: [0, 1.15, 0], lens: 0.58 },
    { at: 17.2, eye: [-2.4, 1.2, 3.8], toEye: [-3.6, 2.6, 6.0], look: [0, 1.0, 0.4] },
  ],
  captions: [
    { at: 4.6, until: 8.1, who: 'The Marshal', text: 'I have not got an order for this.' },
    { at: 8.8, until: 12.0, who: 'One of his men', text: 'It is a bucket, sir. You put water in it.' },
    { at: 13.0, until: 16.8, who: 'The Marshal', text: 'I did the sum so many times. I never once thought to ask who had set it.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.other(0, null); s.other(1, null); s.kael(null); s.sheathe(); s.plantSword([-0.9, 0, 0.9]); s.lamp([2.4, 1.6, 1.4], new Color3(1, 0.62, 0.3), 10, 9); } },
    { at: 2.2, do: (s) => { s.sound('knock'); } },
    { at: 4.2, do: (s) => { s.pose('gaze', false); } },
    { at: 8.4, do: (s) => { s.other(0, 'reach'); s.sound('step'); } },
    { at: 12.4, do: (s) => { s.pose('gaze', false); } },
    { at: 17.2, do: (s) => { s.pose(null); s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.9, 0, 0.9]); },
};

/** The Marshal, if Kael finishes it. He is an ordinary man, and it is an ordinary death. Sixty torches go into the mud. */
const marshalSlain: Film = {
  seconds: 24, kael: 1.75, others: [{ right: -2.1, ahead: -2.4 }, { right: 2.1, ahead: -2.4 }],
  shots: [
    { at: 0, eye: [3.2, 1.35, 1.8], toEye: [2.7, 1.3, 1.6], look: [0, 1.2, 0.8] },
    { at: 2.9, eye: [-1.6, 1.0, 1.4], toEye: [-1.4, 1.0, 1.25], look: [0, 1.0, 0], lens: 0.62 },
    { at: 7.2, eye: [1.1, 1.3, 1.8], toEye: [1.0, 1.25, 1.6], look: [0, 1.05, 0], lens: 0.58 },
    { at: 11.8, eye: [3.2, 0.6, 2.6], toEye: [2.9, 0.6, 2.3], look: [0, 0.5, 0.2] },
    { at: 16.0, eye: [-1.4, 1.5, 3.4], toEye: [-2.3, 2.6, 5.4], look: [0, 0.9, -1.4] },
  ],
  captions: [
    { at: 3.4, until: 6.9, who: 'The Marshal', text: 'I should like it noted that I was not afraid of you.' },
    { at: 7.6, until: 11.5, who: 'The Marshal', text: 'There is a pear tree. Somebody ought to be told that it wants picking.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.speed = 0.36; s.pose(null); s.other(0, null); s.other(1, null); s.kael('heavy', true); s.sound('swing'); s.lamp([2.4, 1.8, 1.4], new Color3(1, 0.62, 0.3), 10, 9); } },
    { at: 1.9, do: (s) => { s.sound('hit'); s.shake(0.1); s.pose('stagger'); } },
    { at: 2.9, do: (s) => { s.speed = 1; s.pose('kneel'); s.sound('knock'); s.kael(null, true); } },
    { at: 4.6, do: (s) => { s.kael(null); } },
    { at: 7.2, do: (s) => { s.pose('gaze'); } },
    { at: 11.9, do: (s) => { s.pose('fall'); } },
    { at: 12.8, do: (s) => { s.sound('knock'); } },
    { at: 16.0, do: (s) => { s.plantSword([-0.8, 0, 0.9]); s.other(0, 'kneel'); s.other(1, 'kneel'); s.sound('crumble'); } },
    { at: 18.4, do: (s) => { s.sound('bell'); } },
  ],
  end: (s) => { s.plantSword([-0.8, 0, 0.9]); s.hide(); },
};

/** The Archivist, if she lives. The braziers burn down, and she begins again on a clean page. In ink. */
const archivistSpared: Film = {
  seconds: 24, kael: 2.2,
  shots: [
    { at: 0, eye: [2.4, 1.7, 3.4], toEye: [2.0, 1.5, 2.9], look: [0, 0.9, 0] },
    { at: 4.4, eye: [-0.9, 1.1, 1.9], toEye: [-0.75, 1.1, 1.6], look: [0, 1.0, 0], lens: 0.6 },
    { at: 9.0, eye: [1.5, 1.7, -1.6], toEye: [1.2, 1.7, -1.4], look: [0.1, 1.45, 2.2], lens: 0.7 },
    { at: 12.8, eye: [0.7, 1.45, 1.8], toEye: [0.6, 1.5, 1.55], look: [0, 1.4, 0], lens: 0.56 },
    { at: 18.0, eye: [-2.2, 1.6, 3.8], toEye: [-3.4, 3.4, 6.4], look: [0, 1.1, 0.4] },
  ],
  captions: [
    { at: 4.8, until: 8.6, who: 'The Archivist', text: 'I have never written anything that nobody told me to.' },
    { at: 9.2, until: 12.4, who: 'Umbra', text: 'You get used to it.' },
    { at: 13.2, until: 17.6, who: 'The Archivist', text: 'Page one. "It was raining, and I was twenty-three, and I knew."' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel', false); s.kael(null); s.sheathe(); s.lamp([2.2, 1.7, 1.2], new Color3(1, 0.6, 0.32), 11, 9); } },
    { at: 2.4, do: (s) => { s.sound('page'); } },
    { at: 4.4, do: (s) => { s.pose('gaze', false); } },
    { at: 12.8, do: (s) => { s.pose(null, false); s.sound('page'); } },
    { at: 15.0, do: (s) => { s.pose('speak', false); } },
    { at: 18.0, do: (s) => { s.pose(null, false); s.sound('page'); } },
    { at: 19.6, do: (s) => { s.sound('bell'); } },
  ],
  end: () => {},
};

/** The Archivist, if Kael finishes it. It is quiet, and she is tidy to the end. All the wax in the room lets go of the walls. */
const archivistSlain: Film = {
  seconds: 24, kael: 1.75,
  shots: [
    { at: 0, eye: [3.0, 1.4, 1.9], toEye: [2.6, 1.3, 1.7], look: [0, 1.0, 0.7] },
    { at: 3.0, eye: [-1.5, 1.0, 1.5], toEye: [-1.3, 1.0, 1.3], look: [0, 0.95, 0], lens: 0.62 },
    { at: 7.6, eye: [0.9, 1.1, 1.8], toEye: [0.8, 1.05, 1.6], look: [0, 0.95, 0], lens: 0.58 },
    { at: 12.2, eye: [2.8, 0.7, 2.6], toEye: [2.5, 0.7, 2.3], look: [0, 0.4, 0.1] },
    { at: 16.4, eye: [-1.2, 1.6, 3.4], toEye: [-2.4, 4.2, 6.2], look: [0, 1.0, -1.0] },
  ],
  captions: [
    { at: 3.4, until: 7.2, who: 'The Archivist', text: 'You always do look so sorry. It is on nearly every page.' },
    { at: 8.0, until: 11.8, who: 'The Archivist', text: 'Somebody will have to water the cabbages.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.speed = 0.36; s.pose('kneel', false); s.kael('heavy', true); s.sound('swing'); s.lamp([2.2, 1.7, 1.2], new Color3(1, 0.42, 0.26), 11, 9); } },
    { at: 1.9, do: (s) => { s.sound('hit'); s.shake(0.08); } },
    { at: 3.0, do: (s) => { s.speed = 1; s.kael(null); s.pose('gaze', false); } },
    { at: 12.3, do: (s) => { s.pose('fall', false); } },
    { at: 13.4, do: (s) => { s.sound('page'); } },
    { at: 16.4, do: (s) => { s.sheathe(); s.burst([-1.6, 2.6, -2.4], new Color3(0.8, 0.08, 0.05), 40); s.burst([1.8, 2.8, -2.6], new Color3(0.8, 0.08, 0.05), 40); s.sound('crumble'); } },
    { at: 18.8, do: (s) => { s.sound('bell'); } },
  ],
  end: (s) => { s.hide(); },
};

/**
 * The two sisters, once they have forgiven each other. Nobody dies in this one. It is short, and nothing is said that has not been said
 * already: two lights go up, one round the other, and come down on Kael's back. `others` is the sister who stayed. The film for Umbra is the
 * same with the colours changed round.
 */
const sisters = (left: 'solara' | 'umbra'): Film => {
  const [hers, other] = left === 'solara' ? [SOLARA_COLOUR, UMBRA_COLOUR] : [UMBRA_COLOUR, SOLARA_COLOUR];
  return {
    seconds: 21, kael: 2.6, others: [{ right: 0.62, ahead: 0.05 }],
    shots: [
      { at: 0, eye: [2.2, 1.5, 3.0], toEye: [1.7, 1.4, 2.5], look: [0.3, 0.95, 0] },
      { at: 4.6, eye: [-0.5, 1.35, 1.7], toEye: [-0.35, 1.4, 1.5], look: [0.32, 1.32, 0], lens: 0.6 },
      { at: 8.6, eye: [2.3, 2.0, -2.6], toEye: [1.9, 2.05, -2.4], look: [0.2, 1.25, 1.2], lens: 0.8 },
      { at: 12.4, eye: [-3.2, 1.2, 4.6], toEye: [-3.6, 1.6, 5.2], look: [0.2, 2.2, 1.2], toLook: [0.1, 3.0, 1.6] },
      { at: 17.0, eye: [1.4, 1.9, 5.2], toEye: [1.0, 1.8, 4.6], look: [0, 1.5, 2.6], lens: 0.7 },
    ],
    captions: [
      { at: 1.0, until: 4.2, who: left === 'solara' ? 'Umbra' : 'Solara', text: 'Ready?' },
      { at: 4.9, until: 8.2, who: left === 'solara' ? 'Solara' : 'Umbra', text: 'No. Hold my hand.' },
    ],
    cues: [
      { at: 0, do: (s) => { s.pose(null, false); s.kael(null); s.sheathe(); s.other(0, null, false); s.lamp([1.8, 2.4, 2.0], new Color3(1, 0.86, 0.7), 10, 9); } },
      { at: 1.0, do: (s) => { s.other(0, 'reach', false); } },
      { at: 5.0, do: (s) => { s.pose('reach', false); s.sound('light'); } },
      { at: 8.6, do: (s) => { s.pose('gaze', false); s.other(0, 'gaze', false); s.kael('gaze', false); } },
      { at: 12.4, do: (s) => { s.burst([0, 1.1, 0], hers, 70, true); s.burst([0.62, 1.1, 0], other, 70, true); s.sound('shadow'); s.hide(); s.hideOther(0); } },
      { at: 12.5, do: (s) => { s.soul(hers, [[0, 1.2, 0], [1.2, 2.6, 0.7], [-0.9, 3.3, 1.6], [0.2, 1.6, 2.6]], 3.6, () => { s.sound('perfect'); s.burst([0.2, 1.6, 2.6], hers, 50); }); } },
      { at: 12.6, do: (s) => { s.soul(other, [[0.62, 1.2, 0], [-0.8, 2.8, 0.8], [1.1, 3.2, 1.7], [-0.2, 1.6, 2.6]], 3.6, () => { s.burst([-0.2, 1.6, 2.6], other, 50); }); } },
      { at: 17.2, do: (s) => { s.sound('bell'); s.kael('gaze', false); } },
      { at: 19.6, do: (s) => { s.kael(null, false); } },
    ],
    end: (s) => { s.hide(); s.hideOther(0); },
  };
};

/** The first on the roll, once somebody has read his name out to him. He goes in through his own gate, and somebody holds it open for him. */
const gateNamed: Film = {
  seconds: 23, kael: 2.6,
  shots: [
    { at: 0, eye: [2.2, 1.6, 3.4], toEye: [1.8, 1.6, 3.0], look: [0, 1.5, 0] },
    { at: 4.6, eye: [-1.2, 1.9, 2.3], toEye: [-0.95, 1.95, 2.0], look: [0, 1.95, 0], lens: 0.62 },
    { at: 9.4, eye: [2.6, 1.3, -2.4], toEye: [2.2, 1.5, -2.6], look: [0, 1.5, 1.4], lens: 0.8 },
    { at: 13.4, eye: [-2.8, 0.9, 4.4], toEye: [-3.2, 1.1, 5.2], look: [0, 1.4, 0], toLook: [0, 4.6, -1.2] },
    { at: 18.6, eye: [1.6, 1.4, 5.0], toEye: [1.0, 1.7, 5.8], look: [0, 1.5, 0] },
  ],
  captions: [
    { at: 1.0, until: 4.4, who: 'The Gatekeeper', text: 'Tobit. It is quite a short one.' },
    { at: 5.0, until: 9.0, who: 'Tobit', text: 'I have written it forty thousand times, looking for it. It was always somebody else\'s.' },
    { at: 9.8, until: 13.2, who: 'Tobit', text: 'Would you hold the door? I have never been in.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel', false); s.kael(null); s.sheathe(); s.lamp([1.8, 3, 2.2], new Color3(0.9, 0.94, 1), 9, 9); } },
    { at: 4.4, do: (s) => { s.pose('gaze', false); s.sound('page'); } },
    { at: 9.4, do: (s) => { s.pose('reach', false); s.kael('reach', false); s.sound('stone'); s.lamp([0, 2.2, -2.4], new Color3(1, 0.86, 0.62), 16, 12); } },
    { at: 12.2, do: (s) => { s.pose('gaze', false); s.eyes(0, 1.4); } },
    { at: 13.6, do: (s) => { s.sound('light'); s.hide(); s.burst([0, 1.4, 0], FREED, 80, true); s.soul(FREED, [[0, 1.5, 0], [0.5, 2.4, -0.5], [-0.4, 3.4, -1.6], [0, 4.6, -4]], 5); } },
    { at: 18.8, do: (s) => { s.sound('bell'); s.kael(null, false); } },
  ],
  end: (s) => { s.hide(); },
};
/** The same, when he is struck down. He is sorry about it, and there is nobody at the gate. */
const gateSlain: Film = {
  seconds: 19, kael: 2.2,
  shots: [
    { at: 0, eye: [3.2, 1.5, 2.0], toEye: [2.7, 1.5, 1.8], look: [0, 1.4, 0.6] },
    { at: 3.2, eye: [-1.4, 1.8, 2.5], toEye: [-1.15, 1.85, 2.25], look: [0, 1.95, 0], lens: 0.64 },
    { at: 8.0, eye: [2.4, 0.8, 3.4], toEye: [2.2, 0.8, 3.0], look: [0, 0.9, 0] },
    { at: 13.0, eye: [-2.2, 1.2, 4.6], toEye: [-3.0, 3.2, 7.4], look: [0, 1.4, -0.6] },
  ],
  captions: [
    { at: 3.6, until: 7.6, who: 'The Gatekeeper', text: 'Who is going to let them in?' },
  ],
  cues: [
    { at: 0, do: (s) => { s.speed = 0.36; s.pose('kneel', false); s.kael('heavy', true); s.sound('swing'); s.lamp([2, 2.6, 2], new Color3(0.8, 0.88, 1), 9, 9); } },
    { at: 1.9, do: (s) => { s.sound('hit'); s.shake(0.08); } },
    { at: 3.0, do: (s) => { s.speed = 1; s.kael(null); s.pose('gaze', false); } },
    { at: 7.8, do: (s) => { s.eyes(0, 1.2); s.pose('kneel', false); } },
    { at: 9.2, do: (s) => { s.shatter('ash', 420, 0.5); s.sound('whisper'); s.burst([0, 0.8, 0], PALE, 50, true); } },
    { at: 13.0, do: (s) => { s.sheathe(); s.sound('page'); } },
    { at: 15.4, do: (s) => { s.sound('bell'); } },
  ],
  end: (s) => { s.hide(); },
};

/**
 * The King, once the crown has come off him. The three films are the three ways in which it can end, and they begin alike: he is on his
 * knees, with a hairbrush. `other(0)` is his daughter, or, when he is judged, Dame Idony, who has turned the child round and stands
 * between them.
 */
const kingJudged: Film = {
  seconds: 25, kael: 1.85, others: [{ right: 3.0, ahead: -3.4 }],
  shots: [
    { at: 0, eye: [2.4, 1.5, 3.4], toEye: [2.0, 1.45, 3.0], look: [0, 1.0, 0] },
    { at: 4.6, eye: [-1.0, 1.15, 1.8], toEye: [-0.85, 1.15, 1.6], look: [0, 1.1, 0], lens: 0.6 },
    { at: 9.6, eye: [2.7, 1.5, -0.6], toEye: [2.4, 1.5, -0.8], look: [0, 1.35, 1.8], lens: 0.75 },
    { at: 14.0, eye: [3.4, 1.5, -1.2], toEye: [3.0, 1.5, -1.4], look: [2.9, 1.45, -3.4], lens: 0.75 },
    { at: 18.2, eye: [-2.2, 0.8, 3.6], toEye: [-3.0, 2.8, 6.0], look: [0, 0.7, 0] },
  ],
  captions: [
    { at: 1.0, until: 4.4, who: 'Kael', text: 'For Harrowmere. For everybody who was in it, by name.' },
    { at: 5.0, until: 9.2, who: 'The King', text: 'I should have liked to be a person who said no. It must be very quiet, inside.' },
    { at: 18.8, until: 22.6, who: 'Umbra', text: 'It was just. I had thought that it would feel like something.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.kael(null, true); s.other(0, null); s.lamp([1.8, 2.4, 2.0], new Color3(1, 0.78, 0.5), 10, 9); } },
    { at: 4.6, do: (s) => { s.pose('gaze', false); } },
    { at: 9.6, do: (s) => { s.pose('kneel', false); s.kael('heavy', true); s.speed = 0.4; } },
    // What Kael does is heard, and not seen. The picture is of the two who have their backs to it.
    { at: 14.0, do: (s) => { s.speed = 1; s.sound('swing'); s.other(0, null); } },
    { at: 14.7, do: (s) => { s.sound('hit'); s.pose('fall'); s.kael(null); } },
    { at: 18.2, do: (s) => { s.sheathe(); s.sound('bell'); } },
    { at: 20.4, do: (s) => { s.burst([0, 0.5, 0], FREED, 40, true); s.soul(FREED, [[0, 0.5, 0], [0.4, 1.6, -0.5], [-0.2, 3.2, -1.4], [0, 5.4, -3.4]], 4.4); } },
  ],
  end: (s) => { s.hide(); },
};
const kingSpared: Film = {
  seconds: 25, kael: 2.1, others: [{ right: 1.15, ahead: 0.35 }],
  shots: [
    { at: 0, eye: [-2.4, 1.5, 3.4], toEye: [-2.0, 1.45, 3.0], look: [0.2, 1.0, 0] },
    { at: 4.6, eye: [-0.9, 1.15, 1.8], toEye: [-0.75, 1.15, 1.6], look: [0, 1.1, 0], lens: 0.6 },
    { at: 9.4, eye: [-1.6, 1.0, 1.9], toEye: [-1.4, 1.0, 1.7], look: [0.6, 0.85, 0.2], lens: 0.7 },
    { at: 15.0, eye: [2.8, 0.5, 2.6], toEye: [2.5, 0.5, 2.3], look: [0.5, 1.0, 0], toLook: [0.8, 2.6, -0.4] },
    { at: 20.0, eye: [2.2, 1.4, 4.0], toEye: [3.2, 2.6, 6.0], look: [0, 0.8, 0.4] },
  ],
  captions: [
    { at: 5.0, until: 9.0, who: 'The King', text: 'If I let go of her, then I will have done all of it for nothing.' },
    { at: 9.8, until: 14.4, who: 'Ismay', text: 'Yes, Papa. But you can do the next thing for something.' },
    { at: 20.6, until: 24.0, who: 'Hal', text: 'Hal. It used to be Hal.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.kael(null); s.sheathe(); s.other(0, null); s.lamp([-1.8, 2.4, 2.0], new Color3(1, 0.78, 0.5), 10, 9); } },
    { at: 4.6, do: (s) => { s.pose('gaze', false); } },
    { at: 9.4, do: (s) => { s.other(0, 'reach', false); s.sound('light'); } },
    { at: 14.6, do: (s) => { s.sound('perfect'); s.hideOther(0); s.burst([1.15, 0.7, 0.35], FREED, 70, true); s.soul(FREED, [[1.15, 0.8, 0.35], [0.7, 1.7, 0.4], [1.3, 3.0, -0.6], [0.4, 5.0, -3.0]], 5); } },
    { at: 20.0, do: (s) => { s.pose('kneel', false); s.sound('bell'); } },
  ],
  end: (s) => { s.hideOther(0); },
};
const kingDaughter: Film = {
  seconds: 28, kael: 3.0, others: [{ right: 0.05, ahead: 0.75 }],
  shots: [
    { at: 0, eye: [2.8, 1.4, 2.8], toEye: [2.4, 1.3, 2.4], look: [0, 0.9, 0.4] },
    { at: 5.0, eye: [1.7, 0.95, 1.2], toEye: [1.5, 0.95, 1.1], look: [0, 0.95, 0.35], lens: 0.65 },
    { at: 11.4, eye: [-1.7, 1.0, 1.3], toEye: [-1.5, 1.0, 1.2], look: [0, 0.95, 0.35], lens: 0.62 },
    { at: 17.6, eye: [0.9, 1.1, 2.6], toEye: [0.8, 1.15, 2.4], look: [0, 1.05, 0], lens: 0.6 },
    { at: 22.4, eye: [-2.6, 1.0, 3.6], toEye: [-3.4, 2.6, 5.6], look: [0, 0.9, 0], toLook: [0, 1.8, -0.8] },
  ],
  captions: [
    { at: 5.4, until: 8.4, who: 'The King', text: 'There is a knot.' },
    { at: 8.6, until: 11.2, who: 'Ismay', text: 'There is always a knot, Papa.' },
    { at: 12.0, until: 16.8, who: 'The King', text: 'Good night, sweetheart. I shall not come and look.' },
    { at: 23.0, until: 26.8, who: 'Solara', text: 'He is not looking. Kael, he really is not looking.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel'); s.kael(null); s.sheathe(); s.other(0, null); s.lamp([1.6, 2.2, 2.0], new Color3(1, 0.78, 0.5), 10, 9); } },
    { at: 5.0, do: (s) => { s.pose('gaze', false); s.sound('page'); } },
    { at: 11.4, do: (s) => { s.pose('kneel', false); } },
    { at: 17.4, do: (s) => { s.sound('light'); s.hideOther(0); s.burst([0.05, 0.7, 0.75], FREED, 70, true); s.soul(FREED, [[0.05, 0.8, 0.75], [0.9, 1.4, 0.5], [0.5, 2.6, -1.2], [0, 4.8, -4]], 6); } },
    { at: 22.4, do: (s) => { s.sound('bell'); s.kael('kneel', false); } },
  ],
  end: (s) => { s.hideOther(0); },
};

/**
 * The First King, when it is over. In the first film he opens his hand. `other(0)` and `other(1)` are his two daughters, who come out of
 * the swords for as long as it takes. In the second he goes in, and Kael (who has his back to the door) stays. In the third he gets up
 * again, because Kael has told him to.
 */
const firstFree: Film = {
  seconds: 29.5, kael: 2.6, others: [{ right: 1.0, ahead: 0.5 }, { right: -1.0, ahead: 0.5 }],
  shots: [
    { at: 0, eye: [2.4, 1.4, 3.2], toEye: [2.0, 1.35, 2.8], look: [0, 1.0, 0] },
    { at: 5.2, eye: [-1.5, 1.4, 0.4], toEye: [-1.3, 1.45, 0.7], look: [0, 1.25, 2.6], lens: 0.75 },
    { at: 11.0, eye: [-0.3, 1.4, 4.2], toEye: [-0.1, 1.3, 3.6], look: [0, 1.0, 0] },
    { at: 17.0, eye: [-2.4, 1.0, 2.8], toEye: [-3.0, 1.6, 4.2], look: [0, 1.0, 0], toLook: [0, 2.2, -1.4] },
    { at: 23.0, eye: [1.7, 1.5, 0.2], toEye: [2.8, 3.0, -1.8], look: [0, 1.2, 2.6] },
  ],
  captions: [
    { at: 0.8, until: 4.6, who: 'Wilf', text: 'I have only to open it? That is all that it is?' },
    { at: 5.6, until: 10.4, who: 'Solara', text: 'You carried us such a long way, Kael. We can walk from here.' },
    { at: 11.8, until: 15.2, who: 'Sunny', text: 'Come on, Papa. It is only the stairs.' },
    { at: 15.4, until: 18.6, who: 'Moth', text: 'I have got the lantern.' },
    { at: 19.0, until: 22.4, who: 'Wilf', text: 'Good night, everybody. I shall not come and look.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.hideOther(0); s.hideOther(1); s.pose('kneel', false); s.kael(null); s.sheathe(); s.lamp([1.6, 2.4, 2.0], GOLD, 10, 10); s.other(0, null); s.other(1, null); } },
    { at: 3.4, do: (s) => { s.pose('reach', false); } },
    { at: 6.0, do: (s) => { s.kael('gaze'); s.sound('light'); s.soul(SOLARA_COLOUR, [[0.4, 1.2, 2.5], [1.0, 1.9, 1.9], [1.5, 1.6, 1.0], [1.0, 0.9, 0.5]], 4.6, () => { s.showOther(0); s.burst([1.0, 0.9, 0.5], SOLARA_COLOUR, 60, true); s.sound('perfect'); }); } },
    { at: 6.8, do: (s) => { s.sound('shadow'); s.soul(UMBRA_COLOUR, [[-0.4, 1.2, 2.5], [-1.0, 1.9, 1.9], [-1.5, 1.6, 1.0], [-1.0, 0.9, 0.5]], 4.0, () => { s.showOther(1); s.burst([-1.0, 0.9, 0.5], UMBRA_COLOUR, 60, true); }); } },
    // He steps to one side, so that there is nobody between the three of them and the camera.
    { at: 11.0, do: (s) => { s.kaelTo([1.9, 0, 2.6]); } },
    { at: 12.0, do: (s) => { s.other(0, 'reach'); s.other(1, 'reach'); s.pose('gaze', false); s.sheathe(); } },
    { at: 18.4, do: (s) => { s.sound('bell'); s.other(0, null); s.other(1, null); } },
    { at: 21.6, do: (s) => { s.hide(); s.hideOther(0); s.hideOther(1); s.burst([0, 1.0, 0.2], FREED, 160, true); s.sound('perfect'); for (const [x, c] of [[0, FREED], [0.9, SOLARA_COLOUR], [-0.9, UMBRA_COLOUR]] as const) s.soul(c, [[x, 1, 0.3], [x * 1.6, 2.4, 0], [x * 0.6, 4.6, -1.2], [0, 9, -3]], 6); } },
    { at: 23.0, do: (s) => { s.kaelTo([0, 0, 2.6]); s.kael(null); for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.5; s.soul(i % 2 ? FREED : GOLD, [[x, 0.6, 3.4 + (i % 3)], [x * 1.1, 2, 3.6], [x * 0.9, 4.4, 3.2], [x * 0.5, 8.5, 2]], 4.4 + (i % 4) * 0.5); } } },
  ],
  end: (s) => { s.hide(); s.hideOther(0); s.hideOther(1); },
};
const firstHold: Film = {
  seconds: 26, kael: 4.6,
  shots: [
    { at: 0, eye: [2.2, 1.5, 0.6], toEye: [1.8, 1.5, 1.0], look: [0, 1.25, 4.6], lens: 0.85 },
    { at: 5.4, eye: [-1.4, 1.2, 1.9], toEye: [-1.2, 1.2, 1.7], look: [0, 1.0, 0], lens: 0.7 },
    { at: 10.6, eye: [0.2, 1.4, 1.6], toEye: [0.1, 1.45, 2.4], look: [0, 1.3, 4.6] },
    { at: 16.4, eye: [-2.6, 1.0, 1.4], toEye: [-3.2, 1.6, -1.0], look: [0, 1.7, 4.6] },
    { at: 21.0, eye: [0, 2.2, -2.0], toEye: [0, 3.4, -9.5], look: [0, 1.8, 4.6] },
  ],
  captions: [
    { at: 0.8, until: 4.6, who: 'Kael', text: 'Go to bed, Wilf. I have got the door.' },
    { at: 5.8, until: 10.0, who: 'Wilf', text: 'You will count them? You will not leave anybody out?' },
    { at: 11.0, until: 15.6, who: 'Kael', text: 'Nobody will need to be counted. That is what a door is for.' },
    { at: 17.0, until: 20.4, who: 'Umbra', text: 'I have got your left hand.' },
    { at: 21.0, until: 24.4, who: 'Solara', text: 'And I have got the other one.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel', false); s.kael(null, true); s.lamp([-1.8, 2.6, 3.0], GOLD, 11, 11); s.lamp([1.8, 2.6, 3.0], new Color3(0.55, 0.4, 1), 11, 11); } },
    { at: 5.4, do: (s) => { s.pose('gaze', false); } },
    { at: 9.6, do: (s) => { s.pose(null, false); s.eyes(0, 1.4); } },
    { at: 10.6, do: (s) => { s.hide(); s.sound('stone'); s.shake(0.05); s.burst([0, 0.9, 0], FREED, 50, true); } },
    { at: 16.4, do: (s) => { s.sound('shadow'); s.burst([-0.7, 1.2, 4.6], UMBRA_COLOUR, 70, true); } },
    { at: 18.6, do: (s) => { s.sound('light'); s.burst([0.7, 1.2, 4.6], SOLARA_COLOUR, 70, true); } },
    { at: 21.0, do: (s) => { s.sound('crumble'); s.shake(0.08); s.kael('defend', true); } },
  ],
  end: (s) => { s.hide(); },
};
const firstCrown: Film = {
  seconds: 24, kael: 2.2,
  shots: [
    { at: 0, eye: [2.2, 0.9, 0.0], toEye: [2.0, 1.0, 0.3], look: [0, 1.3, 2.2] },
    { at: 5.2, eye: [-1.4, 0.7, 0.7], toEye: [-1.2, 0.7, 0.9], look: [0, 1.55, 2.2], lens: 0.7 },
    { at: 10.6, eye: [2.2, 1.6, 3.6], toEye: [1.9, 1.6, 3.2], look: [0, 1.15, 0], lens: 0.8 },
    { at: 16.4, eye: [0, 0.6, -0.9], toEye: [0, 0.4, -4.2], look: [0, 1.5, 2.2] },
  ],
  captions: [
    { at: 0.8, until: 4.8, who: 'Umbra', text: 'Kael. You said that you would not stop anybody.' },
    { at: 5.8, until: 9.8, who: 'Kael', text: 'I am not stopping them. I am looking after them.' },
    { at: 11.4, until: 15.6, who: 'Kael', text: 'Thank you, Wilf. You may get up. You can go and stand with the others.' },
    { at: 17.0, until: 21.0, who: 'Wilf', text: 'YES, KAEL.' },
  ],
  cues: [
    { at: 0, do: (s) => { s.pose('kneel', false); s.kael(null); s.sheathe(); s.lamp([-1.4, 2.6, 2.4], PALE, 9, 10); } },
    { at: 3.8, do: (s) => { s.sound('whisper'); } },
    { at: 5.2, do: (s) => { s.kael(null); s.sheathe(); s.sound('shadow'); s.burst([0, 1.9, 2.2], PALE, 70, true); } },
    { at: 11.0, do: (s) => { s.pose('gaze', false); } },
    { at: 14.6, do: (s) => { s.pose(null, false); s.sound('horn'); } },
    { at: 16.4, do: (s) => { s.shake(0.05); s.sound('bell'); } },
  ],
  end: () => {},
};

export const FILMS = { firstFree, firstHold, firstCrown, kingJudged, kingSpared, kingDaughter, gateNamed, gateSlain, sistersSolara: sisters('solara'), sistersUmbra: sisters('umbra'), guardian, thrale, firstRank, captain, herald, guardFreed, guardSlain, marshalSpared, marshalSlain, archivistSpared, archivistSlain };
