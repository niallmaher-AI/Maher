/** Where each chapter begins, and what Kael brings with him from one to the next. */
import { PLAYER } from '../data/balance';
import { BASIC_ABILITIES } from '../data/abilities';
import { CHAPTERS } from '../data/chapters';
import { CITY_START } from '../data/city';
import { ARCHIVE_START } from '../data/archive';
import { MOOR_START } from '../data/moor';
import { FALLEN_START } from '../data/fallen';
import { LAST_START } from '../data/last';
import { QUIET_START } from '../data/quiet';
import { whoLeaves } from '../story/Legacy';
import { CAMP_START } from '../data/camp';
import { UNDER_START } from '../data/under';
import { ALL_CHAPTERS } from '../data/chapters';
import { climateOf } from '../data/climates';
import { MOUNTAIN_START } from '../data/mountain';
import { newSky } from '../world/Weather';
import { newGame, START_POSITION, type Chapter, type SaveData } from './GameState';

const STARTS: Record<Chapter, { x: number; y: number; z: number; yaw: number }> = { 1: START_POSITION, 2: MOUNTAIN_START, 3: CITY_START, 4: UNDER_START, 5: CAMP_START, 6: ARCHIVE_START, 7: MOOR_START, 8: QUIET_START, 9: FALLEN_START, 10: LAST_START };
/** Where Kael stands when he goes back to where the story is. */
export const startOf = (chapter: Chapter) => STARTS[chapter];
/** The chapter after this one, if it has been made. */
export const chapterAfter = (chapter: Chapter): Chapter | null => ALL_CHAPTERS.find((c) => c === chapter + 1) ?? null;

/** A chapter can be carried forward once its ending has been seen. */
export const canCarryOver = (save: SaveData | null): save is SaveData => !!save?.flags[CHAPTERS[save.chapter].complete];

/** A copy of a finished chapter, standing at the start of the next one. The original save is not touched. */
export function carryOver(from: SaveData): SaveData {
  const old = structuredClone(from), f = old.flags, next = chapterAfter(old.chapter) ?? old.chapter;
  // What he built and found stays where it is, for when he travels back.
  old.places = { ...old.places, [old.visiting ?? old.chapter]: { built: old.built, gathered: old.gathered, explored: old.explored, discovered: old.discovered } };
  return arriveIn(next, next === 2 ? { ...old, flags: { ...f, corin_fate: f.corin_saved ? 'saved' : f.corin_lost ? 'lost' : 'unknown' } } : old);
}

/** A ready-made Kael, for players who start here. He matches the shortest route through the chapters before. */
export function readyMade(chapter: Chapter = 2): SaveData {
  const d = newGame(), { might, vigour, spirit, guard } = PLAYER.startingAttributes, late = chapter >= 3, last = chapter >= 4, below = chapter >= 5, camped = chapter >= 6, archived = chapter >= 7, whole = chapter >= 8, returned = chapter >= 9, crowned = chapter >= 10;
  // Each level brings two attribute points. They are spent for him, so that nobody has to choose before the first fight.
  d.stats.level = late ? 8 : 4; d.stats.attributes = late ? { might: might + 6, vigour: vigour + 5, spirit: spirit + 2, guard: guard + 1 } : { might: might + 2, vigour: vigour + 2, spirit: spirit + 1, guard: guard + 1 };
  d.gold = late ? 120 : 60; d.skills = [...BASIC_ABILITIES];
  d.inventory = { umbra: 1, solara: 1, potion: late ? 4 : 3, ration: 2, rope: 1, tools: 1, ...(late ? { garrison_mail: 1, banner_ring: 1, white_cloak: 1 } : { brigandine: 1 }) };
  d.equipment = { mainHand: 'umbra', offHand: 'solara', ...(late ? { armour: 'garrison_mail', trinket: 'banner_ring', cloak: 'white_cloak' } : { armour: 'brigandine' }) };
  d.flags = { swords_stirred: true, corin_fate: 'unknown', ready_made: true, ...(late ? { m_choice: 'refuse', chapter_complete: true, chapter_two_complete: true } : {}) };
  if (last) {
    d.stats.level = 10; d.stats.attributes = { might: might + 7, vigour: vigour + 6, spirit: spirit + 3, guard: guard + 2 }; d.gold = 180; d.inventory.potion = 5;
    for (const id of ['watch_cuirass', 'almoner_ring', 'nightiron_guard']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, armour: 'watch_cuirass', trinket: 'almoner_ring', umbraFitting: 'nightiron_guard' };
    // The doors of the places he might travel back to are open, as they would be for somebody who had been there.
    for (const f of ['m_ravine', 'm_timber', 'm_crossed', 'm_challenged', 'm_admitted', 'm_watch_found', 'ch3_canal', 'ch3_level', 'ch3_crossed', 'idony_met', 'ch3_wardens', 'rhyme_read', 'ch3_ropes', 'ch3_kings', 'ch3_herald', 'ch3_slab', 'ch3_grating', 'chapter_three_complete']) d.flags[f] = true;
    d.flags.ch3_bell = 'rung'; d.flags.locks = '2,2,0';
  }
  if (below) {
    d.stats.level = 12; d.stats.attributes = { might: might + 9, vigour: vigour + 8, spirit: spirit + 3, guard: guard + 2 }; d.gold = 230;
    for (const id of ['bronze_harness', 'dusk_guard', 'noon_pommel', 'twins_letter']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, armour: 'bronze_harness', umbraFitting: 'dusk_guard', solaraFitting: 'noon_pommel' };
    for (const f of ['u_opened', 'with_idony', 'u_street', 'u_square', 'nan_met', 'lamps_done', 'room_seen', 'toys_done', 'u_gate', 'u_guard', 'u_king', 'chapter_four_complete']) d.flags[f] = true;
    Object.assign(d.flags, { u_choice: 'told', guard_fate: 'relieved', king_words: 'truth' });
  }
  if (camped) {
    d.stats.level = 14; d.stats.attributes = { might: might + 11, vigour: vigour + 10, spirit: spirit + 3, guard: guard + 2 }; d.gold = 280;
    for (const id of ['wallwarden_harness', 'thorn_guard', 'beacon_pommel', 'landlord_flask', 'marshal_orders']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, armour: 'wallwarden_harness', umbraFitting: 'thorn_guard', solaraFitting: 'beacon_pommel', trinket: 'landlord_flask' };
    for (const f of ['c_arrived', 'c_maren_met', 'c_hesper_met', 'c_tam_met', 'c_brannoc_met', 'c_wave1', 'c_wave2', 'c_wave3', 'c_wren_told', 'camp_settled', 'clue_greywater', 'chapter_five_complete']) d.flags[f] = true;
    Object.assign(d.flags, { camp_dead: 'in', marshal_fate: 'spared' });
  }
  if (archived) {
    d.stats.level = 16; d.stats.attributes = { might: might + 13, vigour: vigour + 12, spirit: spirit + 3, guard: guard + 2 }; d.gold = 330;
    for (const id of ['sealbearer_harness', 'quill_guard', 'lens_pommel', 'readers_ring', 'kael_file']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, armour: 'sealbearer_harness', umbraFitting: 'quill_guard', solaraFitting: 'lens_pommel' };
    for (const f of ['gw_arrived', 'gw_pell_met', 'gw_sealed', 'gw_in', 'gw_met', 'gw_orders_done', 'gw_strip', 'gw_red_open', 'gw_file_read', 'gw_form_done', 'clue_quarry', 'chapter_six_complete']) d.flags[f] = true;
    Object.assign(d.flags, { truth_out: 'published', archivist_fate: 'spared' });
    // One of the two has gone, and what he carries in her place is only a sword. ArchiveFinale.gone() does the same for a player's own Kael.
    const left = whoLeaves(d); d.flags.sword_left = left; delete d.inventory[left]; d.inventory.still_sword = 1; d.equipment[left === 'umbra' ? 'mainHand' : 'offHand'] = 'still_sword';
  }
  if (whole) {
    d.stats.level = 18; d.stats.attributes = { might: might + 15, vigour: vigour + 14, spirit: spirit + 3, guard: guard + 2 }; d.gold = 380;
    // She has come home. MoorFinale.comeHome() does the same for a player's own Kael.
    const was = String(d.flags.sword_left); delete d.inventory.still_sword; for (const id of ['umbra', 'solara', 'quarry_harness', 'gorse_pommel', 'whinstone_guard', 'masons_ring']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, mainHand: 'umbra', offHand: 'solara', armour: 'quarry_harness', solaraFitting: 'gorse_pommel', umbraFitting: 'whinstone_guard', trinket: 'masons_ring' }; d.skills.push('eclipse');
    for (const f of ['sister_home', 'mq_arrived', 'mq_gran_met', 'mq_rhyme', 'mq_crossed', 'mq_gate_open', 'mq_bead', 'clue_doorstep', 'chapter_seven_complete']) d.flags[f] = true;
    Object.assign(d.flags, { sword_was: was, sword_left: false, mq_together: 'home', smith_fate: 'forgiven', mq_pans_at: 'far,far,near' });
  }
  if (returned) {
    d.stats.level = 20; d.stats.attributes = { might: might + 17, vigour: vigour + 16, spirit: spirit + 3, guard: guard + 2 }; d.gold = 430;
    for (const id of ['front_rank_plate', 'lamp_pommel', 'two_keys_guard', 'no_refunds_ring']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, armour: 'front_rank_plate', solaraFitting: 'lamp_pommel', umbraFitting: 'two_keys_guard', trinket: 'no_refunds_ring' };
    for (const f of ['rd_arrived', 'rd_edda_met', 'edda_word', 'idony_heard_edda', 'rd_vouch_edda', 'rd_crossed', 'rd_kerrow_met', 'rd_line_done', 'debt_met', 'king_knows', 'chapter_eight_complete']) d.flags[f] = true;
    Object.assign(d.flags, { debt: 'guest', gate_fate: 'named' });
  }
  if (crowned) {
    d.stats.level = 22; d.stats.attributes = { might: might + 19, vigour: vigour + 18, spirit: spirit + 3, guard: guard + 2 }; d.gold = 480;
    for (const id of ['ninth_harness', 'nightlight_pommel', 'bell_guard', 'wish_penny']) d.inventory[id] = 1;
    d.equipment = { ...d.equipment, armour: 'ninth_harness', solaraFitting: 'nightlight_pommel', umbraFitting: 'bell_guard', trinket: 'wish_penny' };
    for (const f of ['fk_arrived', 'fk_posted', 'fk_cleared', 'home_done', 'home_roof', 'home_door', 'home_hearth', 'lodging_seen', 'fk_evening', 'fk_slept', 'fk_held', 'fk_father_down', 'fk_seek_on', 'fk_found', 'fk_doors', 'chapter_nine_complete']) d.flags[f] = true;
    Object.assign(d.flags, { king_fate: 'spared', fk_promise: 'ask', idony_public: 'hand' });
  }
  return arriveIn(chapter, d);
}

function arriveIn(chapter: Chapter, d: SaveData): SaveData {
  // More than Kael can have. Game.begin() lowers it to his maximum.
  d.stats.health = 9999;
  return { ...d, chapter, visiting: undefined, savedAt: 0, playSeconds: 0, player: { ...STARTS[chapter] }, discovered: [], explored: [], built: [], gathered: [], sky: newSky(climateOf(chapter)) };
}
