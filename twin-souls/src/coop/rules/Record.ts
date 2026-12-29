/**
 * The one true record of a two-player game, and the only code that changes it.
 *
 * The server on the host Mac keeps it (see server/Session.ts). When either player does something, their browser sends a
 * REQUEST. The server checks it here, changes the record, and sends the whole record to both. It is small, about 2 KB, so
 * sending all of it is simpler and safer than sending only what changed: the two screens can never drift apart, and somebody
 * who reconnects needs nothing more than the latest copy.
 */
import type { SavedPiece } from '../../building/BuildPlan';
import { GATHERING, PIECES, type MaterialId } from '../../data/buildables';
import type { Difficulty } from '../../data/balance';
import { BEAM, HEAPS, RAISED, STONES } from '../HillShape';
import { DUO, type Who } from './DuoFight';
import { breaks, FIRE, WAVES } from './Night';
import { beginTalk, TALK, vote, type TalkState } from './Talk';
import { heroName, otherSide, type Side } from './Heroes';
import { hint, SIGNS, solved, startSigns } from './Signs';

export type Phase = 'dusk' | 'open' | 'prepare' | 'fight' | 'dawn';
export interface Rec {
  version: 1; seed: number;
  /** dusk: the stones are not solved. open: they are, but the fire is not lit. prepare: lit, before the next wave. */
  phase: Phase;
  /** Which hero each player has. */
  sides: [Side, Side]; difficulty: [Difficulty, Difficulty]; /** The colour of each hero's cloak: a place in the list in Look.ts. */ cloaks: Record<Side, number>;
  /** The conversation that is open on both screens. */
  talk: TalkState | null;
  /** What the two have decided, by question. Later chapters read this. */
  decided: Record<string, string>;
  /** How far the heroes trust each other. */
  trust: number;
  /** Who lost the last coin, and so has the last word in the next disagreement. */
  word: Who | null;
  bag: Record<MaterialId, number>; gathered: string[]; built: SavedPiece[];
  signs: number[]; hints: number;
  fuel: number; /** Waves survived. */ wave: number; /** Fights lost and tried again. */ falls: number; energy: [number, number];
  /** For work that needs two pairs of hands: who has taken hold, and of what. */
  hands: { what: Together; who: Who } | null;
}
/** How many cloak colours there are for each hero. */
export const CLOAK_COUNT = 4;
export type Together = 'bridge' | 'beam' | 'light' | 'horn' | 'again';
/** After this many seconds, whoever took hold has to let go. */
export const HOLD = 8;

export type Request =
  | { t: 'me'; difficulty: Difficulty; cloak?: number }
  | { t: 'say'; pick: number; /** The line that it answers, so that a late press cannot answer the next one. */ at?: string }
  | { t: 'talk' }
  | { t: 'gather'; id: string }
  | { t: 'place'; piece: SavedPiece }
  | { t: 'remove'; piece: SavedPiece }
  | { t: 'turn'; stone: number }
  | { t: 'hint' }
  | { t: 'feed' }
  | { t: 'together'; what: Together };

/** `tell` is for whoever asked, and `all` is for both. */
export interface Answer { rec: Rec; ok: boolean; tell?: string; all?: string; /** Both have taken hold: this now happens. */ done?: Together }

export function newRecord(seed: number, old?: Rec): Rec {
  return { version: 1, seed, phase: 'dusk', sides: old?.sides ?? ['flame', 'shade'], difficulty: old?.difficulty ?? ['normal', 'normal'], cloaks: old?.cloaks ?? { flame: 0, shade: 0 }, talk: beginTalk('hello'), decided: {}, trust: 0, word: null,
    bag: { timber: 0, stone: 0 }, gathered: [], built: [], signs: startSigns(seed), hints: 0, fuel: 0, wave: 0, falls: 0, energy: [DUO.startEnergy, DUO.startEnergy], hands: null };
}

/** Is this heap lying there now? */
export const heapThere = (rec: Rec, id: string): boolean => { const h = HEAPS.find((x) => x.id === id); return !!h && rec.wave >= (h.after ?? 0) && !rec.gathered.includes(id); };
const same = (a: SavedPiece, b: SavedPiece) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] && a[4] % 2 === b[4] % 2 && (a[5] ?? 0) === (b[5] ?? 0);

/** Before the game begins, each player takes a hero. Taking the friend's exchanges the two, with their Spirit Energy. */
export function takeSide(rec: Rec, who: Who, side: Side): Rec {
  return rec.sides[who] === side ? rec : { ...rec, sides: [rec.sides[1], rec.sides[0]], energy: [rec.energy[1], rec.energy[0]], hands: null };
}

/**
 * Answers one request. The old record is never changed: a new one comes back, which makes this easy to test.
 * `mayBuild` asks the 3D world whether a piece fits, and returns the reason if it does not.
 */
export function answer(rec: Rec, who: Who, r: Request, mayBuild: (p: SavedPiece, remove: boolean) => string | null = () => null, coin: () => number = Math.random): Answer {
  const no = (tell?: string): Answer => ({ rec, ok: false, tell }), yes = (part: Partial<Rec>, words: Omit<Answer, 'rec' | 'ok'> = {}): Answer => ({ rec: { ...rec, ...part }, ok: true, ...words });
  const pair = <T>(list: [T, T], v: T): [T, T] => (who === 0 ? [v, list[1]] : [list[0], v]), name = heroName(rec.sides[who]);
  if (r.t === 'me') return yes({ difficulty: pair(rec.difficulty, ['story', 'normal', 'hard'].includes(r.difficulty) ? r.difficulty : 'normal'), cloaks: Number.isInteger(r.cloak) && r.cloak! >= 0 && r.cloak! < CLOAK_COUNT ? { ...rec.cloaks, [rec.sides[who]]: r.cloak! } : rec.cloaks });
  if (rec.phase === 'fight') return no('Not during a fight.');
  if (r.t === 'say') {
    if (!rec.talk || r.at !== undefined && r.at !== rec.talk.at) return no(); const v = vote(rec.talk, who, r.pick, rec.word, coin); if (!v.ok) return no();
    const decided = v.choice?.decide ? { ...rec.decided, [v.choice.decide[0]]: v.choice.decide[1] } : rec.decided, lost = v.gaveTo === undefined ? undefined : heroName(rec.sides[v.gaveTo ? 0 : 1]);
    return yes({ talk: v.state, decided, trust: rec.trust + (v.choice?.trust ?? 0), word: v.gaveTo === undefined ? rec.word : v.coin ? (v.gaveTo ? 0 : 1) : null },
      lost ? { all: v.coin ? `A coin decides. ${lost} has the last word the next time you cannot agree.` : `This time ${lost === heroName(rec.sides[0]) ? heroName(rec.sides[1]) : heroName(rec.sides[0])} has the last word.` } : {});
  }
  switch (r.t) {
    case 'talk': return rec.talk || rec.phase !== 'dusk' && rec.phase !== 'open' ? no() : yes({ talk: beginTalk(rec.decided.wounded ? 'two' : 'hello') });
    case 'gather': {
      const h = HEAPS.find((x) => x.id === r.id); if (!h || !heapThere(rec, r.id)) return no();
      const n = h.material === 'timber' ? GATHERING.timberPile.timber : GATHERING.stonePile.stone;
      return yes({ gathered: [...rec.gathered, h.id], bag: { ...rec.bag, [h.material]: rec.bag[h.material] + n } }, { all: `${name}: ${n} ${h.material} for the bag` });
    }
    case 'place': {
      const def = PIECES[r.piece?.[0]]; if (!def) return no();
      const cost = Object.entries(def.cost) as [MaterialId, number][]; if (cost.some(([id, n]) => rec.bag[id] < n)) return no('The bag is too empty for that');
      const refused = mayBuild(r.piece, false); if (refused) return no(refused);
      const bag = { ...rec.bag }; for (const [id, n] of cost) bag[id] -= n; return yes({ bag, built: [...rec.built, r.piece] });
    }
    case 'remove': {
      const i = rec.built.findIndex((p) => same(p, r.piece)); if (i < 0) return no();
      const refused = mayBuild(rec.built[i], true); if (refused) return no(refused);
      const bag = { ...rec.bag }; for (const [id, n] of Object.entries(PIECES[rec.built[i][0]].cost) as [MaterialId, number][]) bag[id] += n; return yes({ bag, built: rec.built.filter((_, k) => k !== i) });
    }
    case 'turn': {
      const s = STONES[r.stone]; if (rec.phase !== 'dusk' || !s) return no();
      if (rec.sides[who] !== s.side) return no(`It does not move for you. It listens to ${heroName(s.side)}.`);
      const signs = rec.signs.map((v, i) => (i === r.stone ? (v + 1) % SIGNS.length : v)), open = solved(rec.seed, signs);
      return yes({ signs, phase: open ? 'open' : 'dusk' }, open ? { all: 'The four stones fall silent, and the iron over the beacon slides back.' } : {});
    }
    case 'hint': return rec.phase !== 'dusk' ? no() : yes({ hints: rec.hints + 1 }, { all: hint(rec.hints, rec.seed, rec.signs) });
    case 'feed': {
      if (rec.phase !== 'prepare') return no(); if (rec.fuel >= FIRE.full) return no('It is burning as high as it can'); if (rec.bag.timber < FIRE.feedCost) return no(`Needs ${FIRE.feedCost} timber`);
      return yes({ fuel: Math.min(FIRE.full, rec.fuel + FIRE.perFeed), bag: { ...rec.bag, timber: rec.bag.timber - FIRE.feedCost } });
    }
    case 'together': {
      const can = r.what === 'bridge' ? !rec.gathered.includes('bridge') : r.what === 'beam' ? !rec.gathered.includes('beam') : r.what === 'light' ? rec.phase === 'open' : r.what === 'horn' ? rec.phase === 'prepare' : r.what === 'again' && rec.phase === 'dawn'; if (!can) return no();
      if (rec.hands?.what !== r.what || rec.hands.who === who) return yes({ hands: { what: r.what, who } }, { all: TAKEN[r.what](name, heroName(rec.sides[who ? 0 : 1])) });
      if (r.what === 'bridge') return yes({ hands: null, gathered: [...rec.gathered, 'bridge'], built: [...rec.built.filter((p) => !RAISED.some((q) => same(p, q))), ...RAISED] }, { done: 'bridge', all: 'Light and shadow run out over the gorge, and the old timbers rise to meet them. The middle is gone for good. That part you must build.' });
      if (r.what === 'beam') return yes({ hands: null, gathered: [...rec.gathered, 'beam'], bag: { ...rec.bag, timber: rec.bag.timber + BEAM.timber } }, { done: 'beam', all: `Between you, the beam comes free: ${BEAM.timber} timber` });
      if (r.what === 'light') return yes({ hands: null, phase: 'prepare', fuel: FIRE.lit }, { done: 'light', all: 'The beacon burns. They will see it at the garrison, and they will come. It is a night\'s march.' });
      if (r.what === 'again') return { rec: newRecord(rec.seed + 1, rec), ok: true, done: 'again', all: 'A new evening, and new signs on the stones.' };
      return yes({ hands: null, phase: 'fight' }, { done: 'horn' });
    }
  }
}
const TAKEN: Record<Together, (name: string, friend: string) => string> = {
  bridge: (n, f) => `${n}'s rune is burning. ${f}, wake yours before it fades.`,
  beam: (n, f) => `${n} has one end of the beam. ${f}, take the other.`, light: (n, f) => `${n} holds a torch to the beacon. ${f}, it needs yours too.`, horn: (n, f) => `${n} is ready for the dark. ${f}?`,
  again: (n, f) => `${n} would like to play the night again. ${f}?`,
};

/** A wave has been beaten. */
export function survived(rec: Rec, left: { energy: [number, number]; fuel: number; timber: number }): { rec: Rec; broken: SavedPiece[] } {
  const wave = rec.wave + 1, broken = wave < WAVES ? breaks(rec.built, wave) : [];
  return { broken, rec: { ...rec, wave, phase: wave >= WAVES ? 'dawn' : 'prepare', energy: left.energy, fuel: Math.max(left.fuel, 10), bag: { ...rec.bag, timber: left.timber }, built: rec.built.filter((p) => !broken.includes(p)), hands: null } };
}
/** A wave was lost, or broken off because somebody lost the connection. Nothing that was built or gathered is taken away. */
export const again = (rec: Rec, lost: boolean): Rec => ({ ...rec, phase: 'prepare', hands: null, falls: rec.falls + (lost ? 1 : 0), fuel: Math.max(rec.fuel, lost ? FIRE.again : 0) });

/** Makes sense of a stored record, or returns null if it is damaged or belongs to another version. */
export function readRecord(raw: unknown): Rec | null {
  const r = raw as Rec | null; if (!r || r.version !== 1 || !Number.isFinite(r.seed) || !Array.isArray(r.built) || !Array.isArray(r.gathered) || r.signs?.length !== STONES.length || r.sides?.length !== 2 || !r.decided || !Number.isInteger(r.cloaks?.flame) || !Number.isInteger(r.cloaks.shade) || !Number.isFinite(r.trust) || r.difficulty?.length !== 2 || r.energy?.length !== 2 || r.sides[0] !== otherSide(r.sides[1]) || !Number.isFinite(r.bag?.timber) || !Number.isFinite(r.bag.stone)) return null;
  // The page was closed in the middle of a fight: begin that wave again.
  if (r.talk && !Object.hasOwn(TALK, r.talk.at)) r.talk = null;
  return r.phase === 'fight' ? again(r, false) : { ...r, hands: null };
}
