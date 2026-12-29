/**
 * The special rules of the great fights in Chapters Two to Ten. Like EncounterRules.ts, this file contains rules only: nothing here knows
 * about 3D or the story. The numbers are together at the top so that they can be tuned.
 */
import type { CombatManager } from './CombatManager';
import type { EncounterRule } from './EncounterRules';

export const BOSS = {
  /** How much of a blow reaches the ensign while either of his shieldbearers stands. */
  rankCover: 0.45,
  /** When his health falls to this share, he calls the fallen back, once, with this share of theirs. */
  recallAt: 0.5, recallWith: 0.2,
  /** What is left of an attack that General Thrale has just seen, and the share of health at which he stops being polite. */
  seenBefore: 0.35, inEarnest: 0.5, earnestPower: 1.2,
  /** A fallen warden is rung up again after this many rounds, with this share of its health, and no more than this many times in all. */
  tollAfter: 2, tollWith: 0.5, tolls: 2,
  /** What is left of the power of a sword that the Herald has just called by name, and how much the other one gains. */
  called: 0.2, uncalled: 1.35,
  /** Below this share of his health the Herald uses every voice at once. */
  chorusAt: 0.45, chorusPower: 1.2,
  /** What reaches a guard who has seen Kael's last blow coming, and how much harder the others fight when one of them falls. */
  watched: 0.4, gap: 1.12,
  /** If Kael has brought somebody, they close up: less gets through to them, and they strike harder. */
  company: { through: 0.84, power: 1.27 },
  /** Swords that know who they are strike this much harder. But once, when the three have this share of their health left, they are called for a round. */
  known: 1.13, calledAt: 0.5,
  /** The camp, from 0 to 100, and what changes in him if Kael has brought somebody: what a round adds, what each pair of hands takes off that, what the Marshal's torch adds, and what beating at the flames takes away. */
  fire: { start: 26, round: 11, hands: 2, torch: 24, beaten: 60, scorchAt: 60, scorch: 18, ablaze: 42, ablazePower: 1.3, through: 0.84, power: 1.2 },
  /** The Archivist: what is left of a blow that she has just read about, how much harder she strikes someone whose defence she has just read about, the share of health at which she keeps two pages open, how often Kael can always surprise her, and the first two again if he has brought somebody. */
  read: { left: 0.45, harder: 1.3, twoAt: 0.5, tales: 1, through: 0.9, power: 1.12 },
  /** The sword that left: every how many rounds she raises her guard, for how many it lasts, and what gets through it; how often Kael can always answer her, and what each answer leaves of her blows from then on, and the share of her strength that goes with it. */
  sister: { every: 3, lasts: 2, through: 0.35, answers: 1, softer: 0.92, heart: 0.07 },
  /** The Gatekeeper: how much each letter adds to his blows, the share of health at which he begins to hurry, how often he then writes, and how he meets two people instead of one. */
  gate: { letter: 0.08, hurryAt: 0.5, every: 2, through: 0.8, company: 1.08 },
  /** The watch on the stone: how long it is, how many rounds the fallen lie still, and the share of health with which they get up. */
  watch: { rounds: 6, rest: 2, rises: 0.4 },
  /** The old King: what is left of a blow against him while a guard of his is standing, how hard his guards still strike, and how he meets two people instead of one. */
  father: { behind: 0.95, guards: 0.42, through: 0.95, company: 1.16 },
  /** The King: how tightly the crown holds him when it begins and at the most, what each notch adds to his blows and keeps off him, the share of health at which it closes by itself and by how much, and how he meets two people instead of one. */
  crown: { start: 3, most: 5, weight: 0.06, keeps: 0.04, closesAt: 0.5, closes: 1, through: 0.86, company: 1.14 },
  /** Sir Emeric: how firmly he holds his post, what each part of that keeps off him, the share of health at which he uses both swords in earnest, how much harder, and how he meets two people instead of one. */
  post: { start: 3, keeps: 0.08, inEarnest: 0.5, earnestPower: 1.14, through: 0.86, company: 1.14 },
  /** The First King: how many stand with him when it begins and at the most, what each of them adds to his blows and keeps off him, how often Kael can say a name and how many that takes from him, the share of health at which he calls the roll again and how many come back, the share at which he calls Kael himself, and what is left of Kael's blows for that round. */
  roll: { start: 8, most: 9, weight: 0.03, keeps: 0.05, names: 3, taken: 2, rollAt: 0.5, comeBack: 3, callsAt: 0.72, called: 0.5 },
};

/**
 * THE FIRST RANK. Three dead who strike as one. The two shieldbearers cover their ensign. When half his strength is gone he
 * raises the standard, and whoever has fallen gets up again, once.
 */
export function firstRankRule(ensign = 1): EncounterRule {
  let recalled = false;
  const others = (c: CombatManager) => c.enemies.map((_, i) => i).filter((i) => i !== ensign), covered = (c: CombatManager) => others(c).some((i) => c.alive(i));
  return {
    fury: false, // They get up again instead.
    status: (c) => covered(c) ? 'While a shield stands beside him, the ensign can hardly be touched. Break the shields first.' : recalled ? 'He has nobody left to call. Finish it.' : 'The rank is broken. Strike the ensign now, and be ready: he still has the standard.',
    modifyDamage: (c, target, damage) => (target === ensign && covered(c) ? damage * BOSS.rankCover : damage),
    endOfRound: (c) => {
      const e = c.enemies[ensign]; if (recalled || e.health <= 0 || e.health > e.maxHealth * BOSS.recallAt) return;
      recalled = true; c.say('The ensign strikes the floor with his standard. "Rank! Stand to!"');
      for (const i of others(c)) if (!c.alive(i)) { const o = c.enemies[i]; o.health = Math.round(o.maxHealth * BOSS.recallWith); o.interrupted = undefined; c.push({ t: 'enemyRises', enemy: i, health: o.health }); }
    },
  };
}

/** GENERAL THRALE. He learns: the same attack twice running hardly touches him. At half strength he stops holding back. */
export function thraleRule(): EncounterRule {
  let last = '', earnest = false;
  return {
    status: (c) => earnest ? 'He has stopped holding back. Vary your attacks, and block well.' : last ? 'He is watching how you strike. The same attack twice running will not work.' : c.round === 1 ? 'He salutes, and waits for you to begin.' : 'He has set his feet.',
    modifyDamage: (c, _t, damage, kind) => {
      // Light thrown back by the Dawn Shield is not an attack that he can study.
      const action = kind === 'light' && !c.striking ? 'burn' : c.lastAction; if (action === 'burn' || action !== last) return damage;
      c.say('"You have shown me that one."'); return damage * BOSS.seenBefore;
    },
    endOfRound: (c) => {
      const attacks = ['attack', 'umbra_strike', 'solara_whisper', 'umbra_whisper']; last = attacks.includes(c.lastAction) ? c.lastAction : '';
      const e = c.enemies[0]; if (!earnest && e.health > 0 && e.health <= e.maxHealth * BOSS.inEarnest) { earnest = true; c.power[0] = BOSS.earnestPower; c.say('Thrale unclasps his cloak and lets it fall. "Forgive me, Sir Kael. I have been treating you as a guest."'); }
    },
  };
}

/** THE KING'S CAPTAIN. His men are paid to be here and he is not worth dying for: when he falls, they put down their swords. */
export function captainRule(captain = 1): EncounterRule {
  return {
    status: (c) => c.enemies.some((e, i) => i !== captain && e.health > 0) ? 'His men fight because he is watching. If the captain falls, they will stop.' : 'He is alone now, and he will not run.',
    outcome: (c) => (c.enemies[captain].health <= 0 ? 'victory' : null),
  };
}

/** THE WARDENS OF THE ROPES. One thing in two halves: if one stands two rounds longer than the other, it rings its partner up again. */
export function wardensRule(): EncounterRule {
  const down = [0, 0]; let tolls = 0;
  return {
    fury: false, // It rings the other one up instead.
    status: (c) => {
      const i = c.enemies.findIndex((e) => e.health <= 0); if (i < 0) return 'They are one thing in two halves. Wear them down together, so that they fall close to one another.';
      return tolls >= BOSS.tolls ? 'The rope has frayed through. It cannot be rung up again.' : down[i] + 1 >= BOSS.tollAfter ? 'It is reaching for the rope. Finish it now, or the other will rise.' : 'One is down. The other will ring it up again if you give it time.';
    },
    endOfRound: (c) => {
      c.enemies.forEach((e, i) => {
        if (e.health > 0) { down[i] = 0; return; }
        if (!c.alive(1 - i) || tolls >= BOSS.tolls || ++down[i] < BOSS.tollAfter) return;
        down[i] = 0; tolls++; e.health = Math.round(e.maxHealth * BOSS.tollWith); e.interrupted = undefined;
        c.say('The one still standing hauls on the rope. Far above, something swings, and makes no sound.'); c.push({ t: 'enemyRises', enemy: i, health: e.health });
      });
    },
  };
}

/** THE KING'S HERALD. Every round he calls one of the swords by name, and she has to listen: only the other one works as she should. */
export function heraldRule(): EncounterRule {
  let chorus = false;
  /** Umbra is called in odd rounds and Solara in even ones. */
  const umbra = (c: CombatManager) => c.round % 2 === 1;
  return {
    status: (c) => (umbra(c) ? 'He has called Umbra by name. Shadow hardly answers you this round. Trust Solara, and plain steel.' : 'He has called Solara by name. Her light hardly burns this round. Umbra is angry, and strikes harder.'),
    modifyDamage: (c, _t, damage, kind) => (kind !== 'light' && kind !== 'shadow' ? damage : damage * ((kind === 'shadow') === umbra(c) ? BOSS.called : BOSS.uncalled)),
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return;
      if (!chorus && e.health <= e.maxHealth * BOSS.chorusAt) { chorus = true; c.power[0] = BOSS.chorusPower; c.say('"Stand easy." "Is it time to come in?" "Kael." Every voice he has ever taken comes out of him together.'); }
      else c.say(umbra(c) ? '"Solara," he says, very gently, in the voice of somebody she once failed to save.' : '"Umbra," he says, in the voice of the man who made her.');
    },
  };
}

/**
 * THE KING'S GUARD. Three friends who watch one another's backs. Whoever Kael struck last is ready for him, so he has to move
 * from one to another. Every third round they raise their swords together, and breaking one of them makes the others miss
 * the step. If the swords know who they are (`told`), they strike harder, and once the voice below calls them away.
 */
export function guardRule(told = false): EncounterRule {
  let watched = -1, struck = -1, called = 0, down = 0; const standing = (c: CombatManager) => c.enemies.filter((e) => e.health > 0);
  return {
    fury: false, // They close the gap instead.
    status: (c) => {
      const up = standing(c); if (called === c.round) return 'He is calling them by their names, very gently, and they cannot help but listen. Trust plain steel this round.';
      if (up.length > 1 && up.some((e) => e.intent.heavy && !e.interrupted)) return 'All together now. Break one of them with a sword\'s power, and the others will miss the step.';
      return watched >= 0 && c.alive(watched) && up.length > 1 ? `${c.enemies[watched].def.name.split(',')[0]} is ready for you. Strike somebody else.` : up.length === 1 ? 'There is nobody left to stand beside. It is only a fight, now.' : 'They are watching one another\'s backs.';
    },
    modifyDamage: (c, target, damage, kind) => {
      const power = kind === 'light' || kind === 'shadow'; if (c.ally) damage *= BOSS.company.through; if (told && power) damage *= called === c.round ? BOSS.called : BOSS.known;
      if (c.allyActs || !c.striking || target !== watched || standing(c).length < 2) return damage;
      c.say('He is ready for it, and so is whoever is behind you.'.replace('He is', `${c.enemies[target].def.name.split(',')[0]} is`)); return damage * BOSS.watched;
    },
    afterStrike: (c, target) => { if (c.striking && !c.allyActs) struck = target; },
    afterAbility: (c) => { if (c.enemies.some((e) => e.interrupted === 'broken')) c.enemies.forEach((_, i) => c.throwOff(i)); },
    endOfRound: (c) => {
      watched = struck; struck = -1; const up = standing(c), fallen = c.enemies.length - up.length;
      c.enemies.forEach((_, i) => { c.power[i] = BOSS.gap ** fallen * (c.ally ? BOSS.company.power : 1); });
      if (fallen > down && up.length) { down = fallen; c.say(up.length > 1 ? 'The two who are left step together, and close the gap.' : 'The last of them looks to the left, and to the right, and lifts the sword in both hands.'); }
      if (told && !called && up.reduce((n, e) => n + e.health, 0) < c.enemies.reduce((n, e) => n + e.maxHealth, 0) * BOSS.calledAt) { called = c.round + 1; c.say('From beyond the hall somebody calls two names, the way that one calls children in to supper. Both swords turn in your hands.'); }
    },
  };
}

/** A NIGHT AT THE WALL. Whoever has had to climb over Kael's barricades is tired before the fight begins. */
export function waveRule(tired: number): EncounterRule {
  return {
    tactics: true,
    begin: (c) => { if (tired) for (const e of c.enemies) e.health = Math.max(1, Math.round(e.health * (1 - tired))); },
    status: (c) => c.advice() || (tired && c.round === 1 ? 'They have come over your barricades, and it has cost them.' : ''),
  };
}

/**
 * THE KING'S MARSHAL. He has not come to fight Kael. He has come to burn the camp, and the fire is the second thing to beat.
 * It grows by itself, and leaps up whenever he gets his torch to the tents, unless a sword's power has broken that move. Kael
 * can spend a turn beating it out. `hands` is how many have come to help: whoever slept, and whoever was let in.
 */
export function marshalRule(hands = 0): EncounterRule {
  const F = BOSS.fire, meter = { label: 'The camp burning', value: F.start, max: 100 }; let torch = false, spoiled: 'broken' | 'weakened' | null = null, warned = false;
  const set = (c: CombatManager, value: number) => { meter.value = Math.max(0, Math.min(meter.max, Math.round(value))); c.push({ t: 'meter', value: meter.value }); };
  const look = (c: CombatManager) => { torch = !!c.enemies[0].intent.heavy; spoiled = null; };
  return {
    meter,
    begin: (c) => { look(c); if (c.ally) c.power[0] = F.power; },
    status: (c) => c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'He is going for the tents. Break it with a sword\'s power, or the fire will leap up.' : meter.value >= 100 ? 'The whole row is alight. Beat it out!' : meter.value >= F.scorchAt ? 'The fire is close enough to burn you. Beat it out.' : 'Watch the fire as well as the man.',
    actions: () => [{ id: 'beat', label: 'Beat out the flames', hint: 'Spend this turn on the fire, and not on him. It dies down a good deal.', cost: 0, group: 'speak', needsTarget: false, blocked: meter.value <= 0 ? 'Nothing is burning' : undefined }],
    perform: (c, action) => {
      if (action !== 'beat') return false;
      c.push({ t: 'player', anim: 'speak' }); set(c, meter.value - F.beaten); c.say(hands > 1 ? 'You beat at it with your cloak. On both sides of you people are doing the same.' : 'You beat at it with your cloak until your eyes stream.'); return true;
    },
    modifyDamage: (c, _t, damage) => (c.ally ? damage * F.through : damage),
    afterAbility: (c) => { const { interrupted } = c.enemies[0]; if (interrupted === 'broken' || interrupted === 'weakened') spoiled = interrupted; },
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return;
      if (torch && spoiled !== 'broken') c.say('The torch goes in under the canvas, and the next tent takes it up.');
      set(c, meter.value + Math.max(3, F.round - F.hands * hands) + (torch && spoiled !== 'broken' ? F.torch * (spoiled ? 0.5 : 1) : 0)); look(c);
      const { stats } = c.player, burn = meter.value >= 100 ? F.ablaze : meter.value >= F.scorchAt ? F.scorch : 0;
      c.power[0] = (c.ally ? F.power : 1) * (meter.value >= 100 ? F.ablazePower : 1);
      if (burn) { stats.damage(burn); c.push({ t: 'playerHurt', amount: burn, health: stats.health, result: 'hit', grade: 'ordinary' }); if (!warned) { warned = true; c.say('The heat comes across the grass like something with hands.'); } }
    },
  };
}

type Page = 'steel' | 'shadow' | 'light' | 'guard';
const PAGE_OF: Record<string, Page> = { attack: 'steel', umbra_strike: 'shadow', umbra_dash: 'shadow', umbra_whisper: 'shadow', solara_heal: 'light', solara_shield: 'light', solara_whisper: 'light', defend: 'guard' };
const PAGE_NAMES: Record<Page, string> = { steel: 'plain steel', shadow: 'Umbra', light: 'Solara', guard: 'how you defend' };
const TALES = [
  '"I once walked back four miles to pay for an apple," you say. "It was not the apple. There was a girl on the stall." She stops. "That is not in here," she says, and feels for a pencil.',
  '"I was sorry for Coyle. I have never told anybody." She writes it down. She cannot help it. The hook wavers.',
  '"I do not count stairs. I am counting how many people I should have to carry down them." She looks at you over her glasses, for rather too long.',
  '"I know who sent the gloves. I have always known that it was somebody." The page that she had open falls shut.',
  '"I am frightened," you say. "I generally am." She turns to the index, and it is not there.',
];
/**
 * THE ARCHIVIST. She has read everything that was ever written about Kael, and turns to the page about whatever he did last.
 * Doing the same kind of thing again is what she is waiting for: a blow hardly lands, and behind a guard that she has read
 * about her own land harder. Below half her strength she keeps two pages open. He can tell her something that nobody has
 * written down, and she has to stop to write it: she does not strike, and every page falls shut. `unwritten` is
 * how many things he has done on the way here that nobody expected of him, and each gives him one more to tell.
 */
export function archivistRule(unwritten = 0): EncounterRule {
  const R = BOSS.read, tales = R.tales + unwritten; let open: Page[] = [], told = 0, close = false;
  const read = (c: CombatManager) => { const p = PAGE_OF[c.lastAction]; return !!p && open.includes(p); };
  return {
    status: (c) => (c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'The top shelf is coming down. ' : '') + (open.length ? `She has ${open.length > 1 ? 'the pages' : 'the page'} about ${open.map((p) => PAGE_NAMES[p]).join(' and ')} open. Do something else.` : c.round === 1 ? 'She knows how you fight. She will turn to the page about whatever you do.' : 'Every page is shut. She does not know what you will do next.'),
    actions: () => [{ id: 'tell', label: `Tell her something (${tales - told})`, hint: 'Something that is not written down. She has to stop to write it. She does not strike this turn, and every page falls shut.', cost: 0, group: 'speak', needsTarget: false, blocked: told >= tales ? 'You cannot think of anything else' : undefined }],
    perform: (c, action) => {
      const p = PAGE_OF[action]; c.power[0] = (c.ally ? R.power : 1) * (p && open.includes(p) && (action === 'defend' || p === 'light') ? R.harder : 1);
      if (action !== 'tell') return false;
      c.push({ t: 'player', anim: 'speak' }); c.say(TALES[told % TALES.length]); told++; open = []; close = true; c.enemies[0].interrupted = 'broken'; c.push({ t: 'interrupted', enemy: 0, how: 'broken' }); return true;
    },
    modifyDamage: (c, _t, damage) => {
      if (c.ally) damage *= R.through; if (c.allyActs || !c.striking || !read(c)) return damage;
      c.say('"Page forty," she says, and is not there.'); return damage * R.left;
    },
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return; if (close) { close = false; return; }
      const p = PAGE_OF[c.lastAction], keep = e.health <= e.maxHealth * R.twoAt ? 2 : 1; if (keep === 2 && open.length === 1 && !read(c)) c.say('She has a finger in one page, and is looking for the next.');
      if (p) open = [p, ...open.filter((q) => q !== p)]; open = open.slice(0, keep);
    },
  };
}

const ANSWERS = [
  '"I heard you," you say. "I heard you every time. I ought to have said so." The sword stops half way, and stays there.',
  '"You were cold, and you had not said. Somebody has knitted you something." She looks at your hands, to see whether it is true.',
  '"He kept what was yours. He dusted it." She opens her mouth, and nothing comes out of it at all.',
  '"There was somebody who saw you both go by, and has been wondering, ever since, whether you were all right." She wipes her nose on the back of her hand.',
  '"She would like you to know that she knew. All along, and every night." There is a very small sound, and it did not come from the one in front of you.',
  '"You are right," you say. "I am not going to tell you why I did it. I am only going to stand here." She misses by a yard.',
];
/**
 * THE ONE WHO LEFT. She fights with the powers that Kael has lost, and he has only her sister's. Every third round she raises her
 * guard: Solara a disc of light, which shadow breaks, and Umbra a patch of darkness, which is broken by the light that Dawn
 * Shield throws back. A perfect stroke breaks either. He can also stop and answer her, which costs her that blow, brings her guard down,
 * and takes some of the fight out of her for good. `reasons` is how much he found out about her on the way here.
 */
export function sisterRule(left: 'solara' | 'umbra', reasons = 0): EncounterRule {
  const S = BOSS.sister, answers = S.answers + reasons, breaks = left === 'solara' ? 'shadow' : 'light'; let guard = 0, said = 0, spoken = false;
  const drop = (c: CombatManager, text: string) => { guard = 0; c.say(text); };
  return {
    status: (c) => (c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'All of it is coming at once. ' : '')
      + (guard ? left === 'solara' ? 'She is behind her light. Umbra can break it, and so can a perfect stroke.' : 'She is standing in her own dark. The Dawn Shield can break it, and so can a perfect stroke.' : c.round === 1 ? 'She fights as you used to, when you had both of them.' : 'Her guard is down.'),
    actions: () => [{ id: 'answer', label: `Answer her (${answers - said})`, hint: 'Say something true. She does not strike this turn, her guard comes down, all of her blows are a little lighter from then on, and some of the fight goes out of her.', cost: 0, group: 'speak', needsTarget: false, blocked: said >= answers ? 'You have said everything that you came to say' : undefined }],
    perform: (c, action) => {
      if (action !== 'answer') return false;
      c.push({ t: 'player', anim: 'speak' }); c.say(ANSWERS[said % ANSWERS.length]); said++; spoken = true; guard = 0; c.power[0] = S.softer ** said; const her = c.enemies[0], less = Math.min(her.health - 1, Math.round(her.maxHealth * S.heart)); her.health -= less; c.push({ t: 'enemyHurt', enemy: 0, amount: less, health: her.health, kind: 'light', weak: false });
      c.enemies[0].interrupted = 'broken'; c.push({ t: 'interrupted', enemy: 0, how: 'broken' }); return true;
    },
    modifyDamage: (c, _t, damage, kind) => (guard && !(kind === breaks || (c.striking && c.strikeGrade === 'perfect')) ? damage * S.through : damage),
    afterStrike: (c, _t, kind) => {
      if (!guard || c.enemies[0].health <= 0 || !(kind === breaks || (c.striking && c.strikeGrade === 'perfect'))) return;
      drop(c, left === 'solara' ? 'The disc of light cracks from edge to edge, and is gone.' : 'The dark comes apart, and she is standing in the middle of it, blinking.');
    },
    endOfRound: (c) => {
      if (c.enemies[0].health <= 0) return; if (spoken) { spoken = false; return; }
      if (guard && --guard === 0) c.say(left === 'solara' ? 'She lets the light go. She cannot hold it for ever.' : 'She steps out of the dark. She does not like it in there.');
      if (!guard && c.round % S.every === S.every - 1) { guard = S.lasts; c.say(left === 'solara' ? 'A disc of dawn-coloured light opens in front of her. You know it very well, from the other side.' : 'She steps sideways, into her own shadow, and looks at you out of it.'); }
    },
  };
}

/** Who answers for Kael at the gate, by the flag that says that they will. */
const ANSWERS_FOR: Record<string, string> = {
  rd_vouch_edda: '"I can tell you who he is," calls Edda Marsh. "He was running. Hardly anybody ran." The Gatekeeper blots the page.',
  rd_vouch_voss: '"That is the boy with my joke!" says somebody, a long way back, and you can hear the cups rattling from here. A letter comes off the page.',
  rd_vouch_col: 'One note, on a whistle, or on two fingers. "That is him that brought back the dog." The Gatekeeper crosses something out. It seems to surprise him.',
  rd_vouch_annis: 'Nobody says anything. But there is a light in a window, a very long way off, and it shines straight on to the page, and the ink runs away from it.',
};
/**
 * THE GATEKEEPER. He writes Kael's name in his book, a letter with every great stroke that is not broken, and below half his strength
 * a letter every other round as well. Each one that is there puts more weight behind the pen. Somebody can answer for Kael, which
 * takes a letter out again and costs the Gatekeeper that blow: the swords once, and everybody on the way here who said that they would.
 */
export function gatekeeperRule(vouchers: string[] = []): EncounterRule {
  const G = BOSS.gate, lines = ['"We will answer for him," say the two of them, together. A letter lifts off the page, and blows away.', ...vouchers.map((v) => ANSWERS_FOR[v])], NAME = 'KAEL', meter = { label: 'Your name in the book', value: 0, max: NAME.length };
  let used = 0, stroke = false, spoiled = false, late = 0;
  const set = (c: CombatManager, n: number) => { meter.value = Math.max(0, Math.min(meter.max, n)); c.power[0] = (c.ally ? G.company : 1) * (1 + G.letter * meter.value); c.push({ t: 'meter', value: meter.value }); };
  const write = (c: CombatManager) => { if (meter.value >= meter.max) return; set(c, meter.value + 1); c.say(meter.value >= meter.max ? '"KAEL," reads the Gatekeeper, with satisfaction. Your feet have gone very heavy.' : `He writes ${'AEIOU'.includes(NAME[meter.value - 1]) ? 'an' : 'a'} ${NAME[meter.value - 1]}. He forms it beautifully.`); };
  return {
    meter,
    begin: (c) => { stroke = !!c.enemies[0].intent.heavy; if (c.ally) c.power[0] = G.company; },
    status: (c) => (c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'He is going to write. Break the stroke with a sword\'s power, and it will only be a blot.' : meter.value ? `The page says ${NAME.slice(0, meter.value)}. Every letter puts more weight behind the pen.` : 'The page is empty. Keep it so.'),
    actions: () => [{ id: 'vouch', label: `Answered for (${lines.length - used})`, hint: 'Takes one letter of your name out of the book. He does not strike this turn.', cost: 0, group: 'speak', needsTarget: false, blocked: used >= lines.length ? 'Everybody who knows you has spoken' : undefined }],
    perform: (c, action) => {
      if (action !== 'vouch') return false;
      c.push({ t: 'player', anim: 'speak' }); c.say(lines[used++]); set(c, meter.value - 1); spoiled = true; c.enemies[0].interrupted = 'broken'; c.push({ t: 'interrupted', enemy: 0, how: 'broken' }); return true;
    },
    modifyDamage: (c, _t, damage) => (c.ally ? damage * G.through : damage),
    afterAbility: (c) => { if (c.enemies[0].interrupted === 'broken') spoiled = true; },
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return;
      if (stroke && !spoiled) write(c); else if (stroke) c.say('The pen skids. There is a large blot, and he looks at it as if it had been rude to him.');
      if (e.health <= e.maxHealth * G.hurryAt) { if (!late) c.say('He tucks the book under his arm, and begins to write without looking.'); if (++late % G.every === 0) write(c); }
      stroke = !!e.intent.heavy; spoiled = false;
    },
  };
}

const HOURS_OF_NIGHT = ['Somebody down the rank coughs, out of politeness. That is one hour.', 'You had not known that one could be tired in the backs of the knees. Two.', 'One of the fallen is getting up again. They do that, here. Three.', 'On your left somebody has begun to hum. Four.', 'There is a kind of grey, at the far end of the field. Five.'];
/** A NIGHT ON THE STONE. Nobody has to be beaten: only to be still there at the end. Whoever falls gets up again, a little weaker. */
export function watchRule(): EncounterRule {
  const W = BOSS.watch, down: number[] = [], meter = { label: 'The night', value: 0, max: W.rounds }; let over = false;
  return {
    meter, fury: false, // They get up again instead.
    status: (c) => (c.round === W.rounds ? 'It is nearly morning. Hold on.' : c.round === 1 ? `Hold your place for ${W.rounds} rounds. They get up again, so do not spend everything on them.` : c.advice() || 'You do not have to beat them. You have to be here.'),
    endOfRound: (c) => {
      meter.value = c.round; c.push({ t: 'meter', value: c.round }); if (c.round >= W.rounds) { over = true; return; } c.say(HOURS_OF_NIGHT[(c.round - 1) % HOURS_OF_NIGHT.length]);
      c.enemies.forEach((e, i) => { if (e.health > 0) { down[i] = 0; return; } if ((down[i] = (down[i] ?? 0) + 1) < W.rest) return; down[i] = 0; e.health = Math.round(e.maxHealth * W.rises); e.interrupted = undefined; c.push({ t: 'enemyRises', enemy: i, health: e.health }); });
    },
    outcome: () => (over ? 'victory' : null),
  };
}

/** HALVARD. His guards stand in front of him, and when he falls they stop, because it was only ever him who told them to go on. */
export function oldKingRule(): EncounterRule {
  const F = BOSS.father, guarded = (c: CombatManager) => c.enemies.some((e, i) => i > 0 && e.health > 0);
  return {
    fury: false,
    begin: (c) => { c.enemies.forEach((_, i) => { c.power[i] = (i ? F.guards : 1) * (c.ally ? F.company : 1); }); },
    status: (c) => (guarded(c) ? 'His guards are only here because he is: when he falls, they will stop.' : 'There is nobody standing in front of him now.'),
    modifyDamage: (c, target, damage) => damage * (target === 0 && guarded(c) ? F.behind : 1) * (c.ally ? F.through : 1),
    outcome: (c) => (c.enemies[0].health <= 0 ? 'victory' : null),
  };
}

/** What the King can still hear, by the name that FallenFinale gives it. Each can be said once. */
const TRUTHS: Record<string, string> = {
  lamp: '"She told me to tell you. She was not frightened. There was a lamp." His hand goes up to the crown, and pulls at it.',
  nursery: '"Your father stood on the other side of that door. He could hear you, every night." The King stops in the middle of a step.',
  collar: '"She has got Button\'s collar on her wrist. It goes round twice." "I cut the stone myself," says the King, in quite another voice.',
  truth: '"You knew what it was, down there. You know that this one is really her. So you know that she means it." He does know.',
  hand: '"I held out my hand to you once. It is still here." He looks at it. The crown slips, by a finger\'s breadth.',
  annis: '"It was my mother who kept that lamp. She has never put it out." "Then she was warm?" says the King. "Somebody kept her warm?"',
  guard: '"Your guard are off duty. I told them that they could stand down." "Did they mind?" says the King. "I never asked them whether they minded."',
};
/**
 * THE FALLEN KING. The crown has hold of him. Every notch puts more weight behind his blows, and lets less through to him. It closes
 * by one with each great blow that Kael does not break, and by more, once, when he is half beaten. To break a great blow
 * loosens it. So does telling him something true, which also costs him his turn, because he has to listen.
 */
export function fallenKingRule(truths: string[] = ['lamp', 'nursery']): EncounterRule {
  const K = BOSS.crown, meter = { label: 'The crown\'s hold', value: K.start, max: K.most }; let said = 0, great = false, stopped = false, closed = false;
  const set = (c: CombatManager, n: number) => { meter.value = Math.max(0, Math.min(K.most, n)); c.power[0] = (c.ally ? K.company : 1) * (1 + K.weight * meter.value); c.push({ t: 'meter', value: meter.value }); };
  return {
    meter,
    begin: (c) => { great = !!c.enemies[0].intent.heavy; set(c, K.start); },
    status: (c) => (c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'A great blow. Break it with a sword\'s power, and the crown will slip. Let it land, and it will close.' : meter.value ? 'It is the crown that is fighting. Tell him something true: he can still hear.' : 'It has no hold on him at all. That is only a tired man with a sword.'),
    actions: () => [{ id: 'tell', label: `Tell him (${truths.length - said})`, hint: 'Loosens the crown by one notch. He stops to listen, and does not strike this turn.', cost: 0, group: 'speak', needsTarget: false, blocked: said >= truths.length ? 'You have told him all of it' : undefined }],
    perform: (c, action) => {
      if (action !== 'tell') return false;
      c.push({ t: 'player', anim: 'speak' }); c.say(TRUTHS[truths[said++]]); set(c, meter.value - 1); stopped = true; c.enemies[0].interrupted = 'broken'; c.push({ t: 'interrupted', enemy: 0, how: 'broken' }); return true;
    },
    modifyDamage: (c, _t, damage) => damage * (1 - K.keeps * meter.value) * (c.ally ? K.through : 1),
    afterAbility: (c) => { if (great && !stopped && c.enemies[0].interrupted === 'broken') { stopped = true; set(c, meter.value - 1); c.say('The blow comes to nothing, and the crown slips. You can see his own face under it.'); } },
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return;
      if (great && !stopped) { set(c, meter.value + 1); c.say('The crown closes by another notch. He makes a small noise, as though it hurt.'); }
      if (!closed && e.health <= e.maxHealth * K.closesAt) { closed = true; set(c, meter.value + K.closes); c.say('Something under the floor breathes in, and all of the candles lean over. The crown shuts like a trap.'); }
      great = !!e.intent.heavy; stopped = false;
    },
  };
}

const RELIEVED = ['"Oh, well held," says Sir Emeric, and means it. He gives back half a step.', 'He gives ground again. He looks behind him, as though somebody might be cross about it.', '"Nobody has ever stood up to that one," he says. "I had begun to think that it was unkind of me to go on doing it."', 'He is standing in the open. He has not been so far from that door since the day when he was sent to it.'];
/** SIR EMERIC. He keeps his post, and not much can be done to him while he does. Every great blow that Kael breaks, blocks or shields moves him away from it by a step. */
export function knightRule(): EncounterRule {
  const P = BOSS.post, meter = { label: 'He keeps his post', value: P.start, max: P.start }; let earnest = false, moved = false, great = false;
  const step = (c: CombatManager) => { if (moved || !meter.value) return; moved = true; meter.value--; c.push({ t: 'meter', value: meter.value }); c.say(RELIEVED[P.start - meter.value - 1]); };
  const power = (c: CombatManager) => { c.power[0] = (c.ally ? P.company : 1) * (earnest ? P.earnestPower : 1); };
  return {
    meter, begin: (c) => { great = !!c.enemies[0].intent.heavy; power(c); },
    status: (c) => (c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'A great blow. Break it, or stand up to it with a block or a shield, and he will have to give ground.' : meter.value ? 'He has his back to that door, and it holds him up. Make him give ground.' : 'There is nothing at his back now.'),
    modifyDamage: (c, _t, damage) => damage * (1 - P.keeps * meter.value) * (c.ally ? P.through : 1),
    afterBlock: (c, _e, heavy) => { if (heavy) step(c); }, afterShield: (c, _e, heavy) => { if (heavy) step(c); },
    afterAbility: (c) => { if (great && c.enemies[0].interrupted === 'broken') step(c); },
    endOfRound: (c) => {
      const e = c.enemies[0]; if (e.health <= 0) return; moved = false; great = !!e.intent.heavy;
      if (!earnest && e.health <= e.maxHealth * P.inEarnest) { earnest = true; power(c); c.say('"You are very good," says Sir Emeric. "I am so glad." He shakes out his wrists, and brings up the second sword.'); }
    },
  };
}

/** What Kael's friends do in the last fight, one of them in each round. How many of them there is time for depends on the lamps. */
const BY_THE_HAND = [
  '"Now THEN," says Wren, and has not let go. "The real trick of it is WHAT?" Old Perrin shuts his mouth, and blinks, and turns round.',
  'Maren has a man by the wrist, and is taking his pulse. "Well, that\'s no good," she tells him. "You\'re dead. Sit down." He sits down.',
  '"Crusts and all," says the baker. A whole row of them has stopped to see what is in the basket.',
  'Brannoc has found the man who built the wall. They are both looking at it with their heads on one side.',
  'Hesper hums. She does not sing it. But forty of them turn their heads, and this time nobody tells them that they are not to.',
  'Dame Idony walks along the front rank, taking the swords out of their hands. "THANK you," she says. "Thank you. Thank you."',
  '"These men have been SIGNED for," says Quartermaster Pell, in a voice that nobody has heard before.',
  '"You come out of that draught this minute," says Nan, and eleven grown men do.',
];
const SAID = ['"Bertha," says Kael. "Your geese are all in." In the third row somebody laughs out loud, and walks off to see.', '"Hugh. All four of you. He did not mean it." Four knights sit down at once, with a crash.', '"You can stop now, Jocelyn. It is finished. It was very well done." Somebody puts down a trumpet.'];
/**
 * THE FIRST KING. He is everybody: each of the dead who stands with him puts weight behind his blows, and stops some of Kael's. A great
 * blow that is not broken brings another of them back. But in each round one of Kael's friends takes somebody by the hand, and
 * Kael can say a name himself. Early on the King calls KAEL, and that is hard to stand up to for anybody who has only the one name.
 */
export function firstKingRule(friends = 5, minnow = false): EncounterRule {
  const R = BOSS.roll, meter = { label: 'Standing with him', value: R.start, max: R.most }; let said = 0, came = 0, great = false, stopped = false, rolled = false, calling = false, held = false;
  const set = (c: CombatManager, n: number) => { meter.value = Math.max(0, Math.min(R.most, n)); c.power[0] = 1 + R.weight * meter.value; c.push({ t: 'meter', value: meter.value }); };
  return {
    meter, begin: (c) => { great = !!c.enemies[0].intent.heavy; set(c, R.start); },
    status: (c) => (held ? 'He has your name. Your arms are as heavy as wet sand. It will pass.' : c.enemies[0].intent.heavy && !c.enemies[0].interrupted ? 'A great blow. Break it with a sword\'s power, or somebody else will get up and stand with him.' : meter.value ? 'Everybody who stands with him makes him stronger. Your friends are doing what they can. Say a name.' : 'There is nobody standing with him at all.'),
    actions: () => [{ id: 'name', label: `Say a name (${R.names - said})`, hint: 'Two of the dead leave him, and go and do what they like. He stops to look for them, and does not strike this turn.', cost: 0, group: 'speak', needsTarget: false, blocked: said >= R.names ? 'You do not know any more of them' : undefined }],
    perform: (c, action) => {
      if (action !== 'name') return false;
      c.push({ t: 'player', anim: 'speak' }); c.say(SAID[said++]); set(c, meter.value - R.taken); stopped = true; c.enemies[0].interrupted = 'broken'; c.push({ t: 'interrupted', enemy: 0, how: 'broken' }); return true;
    },
    modifyDamage: (_c, _t, damage) => damage * (1 - R.keeps * meter.value) * (held ? R.called : 1),
    afterAbility: (c) => { if (great && c.enemies[0].interrupted === 'broken') stopped = true; },
    endOfRound: (c) => {
      const e = c.enemies[0]; held = false; if (e.health <= 0) return;
      if (great && !stopped) { set(c, meter.value + 1); c.say('"AND ONE," says the First King. Somebody gets up, and goes to stand with him.'); }
      else if (came < friends && meter.value) { c.say(BY_THE_HAND[came++]); set(c, meter.value - 1); }
      if (!calling && e.health <= e.maxHealth * R.callsAt) { calling = true; held = !minnow; c.say(minnow ? '"KAEL," says the First King, and you feel it take hold, and slide off. It is only the name that other people use. You have another one.' : '"KAEL," says the First King. It is a perfectly kind voice. Your arms stop belonging to you.'); }
      else if (!rolled && e.health <= e.maxHealth * R.rollAt) { rolled = true; set(c, meter.value + R.comeBack); c.say('He lifts up the lamp, and calls the roll, very fast, like a man patting all of his pockets. Three of them go back to him.'); }
      great = !!e.intent.heavy; stopped = false;
    },
  };
}
