/**
 * The two heroes of The Broken Oath. PROPOSED, and not yet chosen by Niall: to change the pair, change the names here, the
 * figures in Look.ts and the words in Talk.ts. Nothing else knows who they are.
 *
 * One works with the beacon's flame and the other with the shade that it throws. Neither knows anything about the two swords
 * of the one-player story.
 */
export type Side = 'flame' | 'shade';
export interface Hero { name: string; full: string; about: string; does: string }
export const HEROES: Record<Side, Hero> = {
  flame: { name: 'Merrin', full: 'Merrin Tallow', about: 'A beacon keeper\'s apprentice, who swore the oath at twelve. Steady, talkative and certain.', does: 'Mends, shields and lights the way' },
  shade: { name: 'Rook', full: 'Rook Flint', about: 'Walked away from the King\'s levy, and swears to nothing. Quick, dry and watchful.', does: 'Strikes hard, and draws the dead away' },
};
export const heroName = (s: Side): string => HEROES[s].name;
export const otherSide = (s: Side): Side => (s === 'flame' ? 'shade' : 'flame');
