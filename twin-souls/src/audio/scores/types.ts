/** What a chapter's music and background sound are made of. Each chapter has one file in this folder. */

/** A tune is a list of bars. Each note is a pitch and a length in eighths, six to a bar; "-" is a rest. */
export type Tune = string[];
export type Voice = 'harp' | 'flute' | 'choir' | 'bell';
/** One passage: who plays the tune (nobody, if tune is null), the bass note under each bar, and whether the soft drum joins in. */
export interface Section { tune: Tune | null; voices: Voice[]; bass: string[]; drum?: boolean }
export interface Piece {
  /** Seconds for one eighth. Larger is slower. */
  eighth: number;
  /** Held quietly under everything. */
  drone: string[];
  /** Only one harp note under each bar, instead of a rising three. */
  still?: boolean;
  sections: Section[];
}

/** The natural sounds that can be mixed. How each is made is in Soundscape.ts. */
export type Layer = 'wind' | 'leaves' | 'water' | 'hum' | 'fire' | 'drips' | 'birds' | 'chimes' | 'rain' | 'owl';
/** How loud each sound is, where 1 is its normal level. Sounds that are left out are silent. */
export type Scene = Partial<Record<Layer, number>>;

/** `mountain` is the open air of Chapter Two, and `city` and `palace` belong to Chapter Three, and `undercity` and `door` to Chapter Four, `camp` to Chapter Five, `island` and `archive` to Chapter Six, `moor` and `quarry` to Chapter Seven, and `quiet` and `gate` to Chapter Eight. A later chapter can add places of its own here. `below`, `lamps` and `calling` belong to Chapter Ten. */
export type Place = 'surface' | 'peace' | 'mountain' | 'city' | 'palace' | 'undercity' | 'door' | 'camp' | 'island' | 'archive' | 'moor' | 'quarry' | 'quiet' | 'gate' | 'below' | 'lamps' | 'calling' | 'tunnels' | 'sanctuary';
/** A chapter needs music for one place at least. A place without its own entry borrows the first one. */
export interface Score { music: Partial<Record<Place, Piece>>; combat: Piece; scenes: Partial<Record<Place, Scene>> }
