/** Finds out which of the people in a scene is saying a line, so that the right mouth moves. */

/** Voices without a face: the swords, writing on a wall, and whoever is behind a door. */
const UNSEEN = /^(solara|umbra|inscription)$|\b(below|behind|beneath|somebody|something)\b/i;
/** Words that many people share, so they say nothing about who is meant. */
const COMMON = new Set(['the', 'a', 'an', 'of', 'with', 'one', 'dame', 'sir', 'general', 'sergeant', 'captain', 'quartermaster', 'his', 'her', 'old']);
const words = (name: string): string[] => name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 1 && !COMMON.has(w));
export const sameName = (a: string, b: string): boolean => { const other = words(b); return words(a).some((w) => other.includes(w)); };

/** `people` are those standing about, nearest first, and `facing` is the one the scene is about, whose name may not be known. */
export function speakerOf<T extends { name: string }>(who: string | undefined, people: T[], facing: T | null): T | 'kael' | null {
  if (!who || UNSEEN.test(who)) return null;
  if (/^kael$/i.test(who)) return 'kael';
  if (facing && (!facing.name || sameName(who, facing.name))) return people.find((p) => p !== facing && p.name && sameName(who, p.name)) ?? facing;
  return people.find((p) => p.name && sameName(who, p.name)) ?? facing;
}
