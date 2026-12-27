/**
 * The films. Places are measured from the dying one's feet: [to their right, up, towards Kael], in metres (see Film.ts).
 * A film may be skipped, so it must never hold something the player needs to know. Say that in the conversation around it.
 */
import { Color3 } from '@babylonjs/core';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import type { Film } from './Film';

const EMBER = new Color3(1, 0.78, 0.5), FREED = new Color3(0.75, 0.9, 1);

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
    { at: 17.0, eye: [1.7, 0.4, 3.3], look: [0, 1.7, 0], toLook: [0, 5.2, -0.6], lens: 0.85 },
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
    { at: 15.2, do: (s) => { s.sound('light'); s.soul(FREED, [[0, 1.0, 0], [0.3, 1.5, 0.3], [-0.4, 3.2, 0], [0.3, 7, -1], [0, 15, -3]], 5.4); } },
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
    { at: 12.4, eye: [0.7, 1.35, 2.3], toEye: [0.55, 1.25, 1.95], look: [-0.05, 1.0, 0], lens: 0.6 },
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

export const FILMS = { guardian, thrale, herald };
