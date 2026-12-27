/**
 * Decides what a face does: blinking, the shape of the mouth while somebody speaks, and what they seem to feel.
 *
 * There are no recorded voices. The mouth follows the letters of the line on the screen, at the speed of ordinary speech:
 * wide for "a", round for "o", closed for "m", "b" and "p". Nothing here knows about 3D, so the tests can check all of it.
 */
import type { Shape } from './Face';

export type Mood = 'calm' | 'warm' | 'sad' | 'angry' | 'worried' | 'surprised' | 'weary';
/** How strongly each mood shows. They are kept small: these are people in a hard winter, not puppets. */
export const MOODS: Record<Mood, Shape> = {
  calm: {},
  warm: { smile: 0.65, squint: 0.4, browUp: 0.2 },
  sad: { browInner: 1.15, frown: 0.6, blinkL: 0.16, blinkR: 0.16 },
  angry: { browDown: 1.2, squint: 0.5, press: 0.35, sneer: 0.22 },
  worried: { browInner: 0.95, browUp: 0.35, wide: 0.3, stretch: 0.25 },
  surprised: { browUp: 1.1, wide: 0.7, open: 0.12 },
  weary: { blinkL: 0.3, blinkR: 0.3, browInner: 0.5, frown: 0.32 },
};
/** For a blow, and for the moment after it. */
export const PAIN: Shape = { browDown: 0.8, squint: 0.9, sneer: 0.55, stretch: 0.5, open: 0.2 };

const GRIEF = /\b(dead|died|death|dies|dying|graves?|buried|bury|grief|mourn|wept|weep|tears|goodbye|farewell|lost (a|my|her|him|them|his|everybody|everyone)|never came (back|home)|miss (him|her|them|you)|(am|was|were) sorry)\b/i;
const ANGER = /\b(traitors?|treason|cowards?|liars?|damn|cursed?|hate|revenge|murder(ed|er)?|betray(ed|al)?|how dare|stand down|stand aside|that is far enough|that's far enough)\b/i;
const FEAR = /\b(afraid (of|for)|frightened|scared|be careful|hurry|hide|beware|crying|coming for|do not move|don't move)\b/i;
const WARMTH = /\b(thank(s| you)?|welcome|my friend|good to see|glad|proud|laugh(ed|s|ing)?|smile[ds]?|well done|bless|splendid|happy)\b/i;
const TIRED = /\b(tired|weary|exhausted|not slept|no sleep|nobody has slept|the long night|worn out)\b/i;

/**
 * What the speaker seems to feel, from the words of the line. When the signs disagree, sadness and warmth together give a calm face, and with no
 * signs at all the face stays calm. It is better to show too little than to smile at a grave.
 */
export function moodOf(text: string): Mood {
  if (ANGER.test(text) && /!|\b(traitor|coward|liar|damn|how dare)\b/i.test(text)) return 'angry';
  if (GRIEF.test(text)) return WARMTH.test(text) ? 'calm' : 'sad';
  if (/^(what|who|you|kael|sir)\b[^.]{0,24}[?!]/i.test(text) && /!|\?!/.test(text)) return 'surprised';
  if (FEAR.test(text)) return 'worried';
  if (ANGER.test(text)) return 'angry';
  if (WARMTH.test(text)) return 'warm';
  return TIRED.test(text) ? 'weary' : 'calm';
}

const VOWEL: Record<string, Shape> = { a: { open: 0.36, stretch: 0.1 }, e: { open: 0.2, stretch: 0.3 }, i: { open: 0.22, stretch: 0.22 }, y: { open: 0.14, stretch: 0.25 }, o: { open: 0.27, pucker: 0.45 }, u: { open: 0.12, pucker: 0.6 }, w: { open: 0.08, pucker: 0.6 } };
const SHUT: Shape = { press: 0.45 }, TEETH: Shape = { press: 0.2, part: 0.25 }, TONGUE: Shape = { open: 0.14, part: 0.25 }, REST: Shape = {};
export interface Sound { at: number; shape: Shape }

/** Turns a line into a list of mouth shapes with times. The last one is the closed mouth at the end. */
export function speech(text: string): Sound[] {
  const out: Sound[] = [], words = text.toLowerCase(); let t = 0.12;
  for (let i = 0; i < words.length; i++) {
    const c = words[i], before = words[i - 1];
    if (/[.!?…;:]/.test(c)) { if (!/[.!?…;:]/.test(before ?? '')) { out.push({ at: t, shape: REST }); t += 0.38; } continue; }
    if (/[,—–]/.test(c)) { out.push({ at: t, shape: REST }); t += 0.2; continue; }
    if (c === ' ' || c === '\n') { t += 0.025; continue; }
    if (!/[a-z]/.test(c) || c === before || c === 'h') continue;
    if (c === 'e' && !/[a-z]/.test(words[i + 1] ?? '') && /[a-z]{2}$/.test(words.slice(Math.max(0, i - 2), i))) continue; // The silent e of "gate".
    const vowel = VOWEL[c]; if (vowel && VOWEL[before] && c !== 'w') { t += 0.03; continue; } // "ea", "ou" and so on are one sound.
    out.push({ at: t, shape: vowel ?? (/[mbp]/.test(c) ? SHUT : /[fv]/.test(c) ? TEETH : TONGUE) }); t += vowel ? 0.115 : 0.06;
  }
  out.push({ at: t, shape: REST }); return out;
}
/** The shape at a moment, or null once the line is over. */
export function soundAt(line: Sound[], time: number, from = 0): { shape: Shape; index: number } | null {
  let i = from; while (i + 1 < line.length && line[i + 1].at <= time) i++;
  return i >= line.length - 1 && time >= line[line.length - 1].at ? null : { shape: time < line[0].at ? REST : line[i].shape, index: i };
}

/** How far the eyes are closed during a blink: down in 0.07 s, then up again a little slower. */
export const blinkAt = (t: number): number => (t < 0 || t > 0.24 ? 0 : t < 0.07 ? t / 0.07 : t < 0.1 ? 1 : 1 - (t - 0.1) / 0.14);

/** What the hands and head do with a line, if anything. */
export type Gesture = 'openHand' | 'otherHand' | 'shrug' | 'toHeart' | 'point' | 'nod' | 'shake';
export function gestureOf(text: string): Gesture | null {
  if (/^(no|never|not)\b/i.test(text)) return 'shake';
  if (/^(yes|aye|good|so be it|agreed|very well)\b/i.test(text)) return 'nod';
  if (/\b(over there|up there|down there|that way|this way|look there|yonder|across the (road|yard|square|river))\b/i.test(text)) return 'point';
  if (/\b(i swear|my (heart|son|daughter|father|mother|brother|sister|wife|husband|name|word|oath)|forgive|sorry|thank)\b/i.test(text)) return 'toHeart';
  if (/\b(don't know|do not know|who knows|perhaps|maybe|nobody knows|what else)\b/i.test(text)) return 'shrug';
  // Somebody who moves a hand with every line looks like a puppet, so only some of the long ones get one. The same line always gets the same.
  return text.length < 80 ? null : ([null, 'openHand', 'otherHand', null, 'openHand'] as const)[text.length % 5];
}
