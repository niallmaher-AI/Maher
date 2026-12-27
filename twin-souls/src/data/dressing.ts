/**
 * Where the small things stand in Chapters Five to Seven. One line is one thing: what it is (see world/Things.ts), where,
 * and the way it faces. tests/unit/dressing.test.ts checks that none of them is in the way of a person, a path or a puzzle.
 */
import { BARN, FIRE, HEALER, INN, KX, TOLL, WELL } from '../world/CampShape';
import { AX, BOATHOUSE, GATEHOUSE, KEEPER, LIGHT, WAXHOUSE, WRECK } from '../world/ArchiveShape';
import { BOTHY, MX, PEAT, SMITHY, WAYHOUSE } from '../world/MoorShape';
import type { Placed } from '../world/Things';

const at = (ox: number, oz: number) => (kind: Placed['kind'], x: number, z: number, turn = 0, n = 0): Placed => ({ kind, x: ox + x, z: oz + z, turn, n });
const c = at(KX, 0), healer = at(HEALER.x, HEALER.z), barn = at(BARN.x, BARN.z), inn = at(INN.x, INN.z), toll = at(TOLL.x, TOLL.z);

/** Where the four things are that Kael can look at in the camp, so that the words and the object keep together. */
export const TOY_ARMY = { x: KX + 9.2, z: 40.6 }, SUPPER = { x: KX + 20, z: 12.4 }, CHILD_BOOTS = { x: KX - 26.2, z: 39.6 }, WALL_TOOLS = { x: KX - 12.6, z: -13.4 };

export const CAMP_THINGS: Placed[] = [
  // Round the tents: supper, wood, washing, and boots put out to dry.
  c('washing', -20.5, 45, 0.3), c('washing', 28.5, 42.4, -0.4, 2), c('washing', -31.5, 41.6, 1.3, 4), c('washing', 33, 53, 0.2, 1),
  c('hearth', -18.6, 41), c('hearth', 28.4, 35, 1), c('hearth', -31, 51.4, 2), c('hearth', 34.4, 43.6, 3), c('hearth', -13.4, 50.4, 1), c('hearth', 29.6, 50.4),
  c('tripod', -20.4, 37.2), c('tripod', 35, 35.6, 1), c('boots', CHILD_BOOTS.x - KX, CHILD_BOOTS.z, 2.4, 1), c('boots', 30.2, 38.8, -2.4), c('boots', -10.2, 47.6, 2.8, 2),
  c('firewood', -25.6, 45, 0.6), c('firewood', 21.4, 39.6, -0.5), c('chopping', -23.2, 47.6), c('chopping', 20, 42), c('baskets', -16.6, 36, 1), c('baskets', 36.6, 39.4, 2, 1), c('buckets', -24.6, 36.8), c('buckets', 27, 45.8, 1),
  c('sacks', -8.4, 33.4, 0.4, 1), c('sacks', 5.6, 35.6, 1.4), c('baskets', -5.4, 37.2, 0.5, 1), c('toyArmy', TOY_ARMY.x - KX, TOY_ARMY.z, 0.5),
  // The long table, laid for ten, with nobody at it yet.
  c('supper', SUPPER.x - KX, SUPPER.z, 0.1), c('baskets', 23.4, 11, 0.6), c('buckets', WELL.x - KX + 0.4, WELL.z + 2.1, 0.7), c('hearth', FIRE.x - KX + 7.4, FIRE.z - 3.2),
  // Beside the houses.
  healer('herbs', 6, -4.8, Math.PI / 2), healer('buckets', 4.6, -2.8), healer('firewood', -1.4, -5.4), healer('washing', 1.4, 7.4, 0.1, 3), barn('rick', 2, 8.4), barn('rick', -5.4, 8.6), barn('barrow', 5.6, 3, 0.8, 1), barn('sacks', 5, 4.6, 0, 1), barn('chopping', 6.4, -4.6),
  inn('sacks', -4.9, -3.4, 0.3, 1), inn('firewood', 0.4, 7.9, 0.1), inn('buckets', -5.2, 4.7), inn('washing', 1.6, -9.4, 0, 1), toll('sacks', 1, -4.4, 1), toll('firewood', 0.6, 4.2), toll('baskets', -4.6, -2.2),
  // Along the old wall, between the gaps: what people have brought to mend it with.
  c('tools', WALL_TOOLS.x - KX, WALL_TOOLS.z, Math.PI), c('barrow', -15.4, -12.6, 2.2), c('stones', -18.2, -13.4), c('stones', 12.6, -13.2, 1), c('tools', 15.4, -13.4, Math.PI), c('barrow', 10.2, -11.4, -1.9), c('stones', 36.4, -13.2, 2), c('stones', -37.6, -13.2, 3), c('buckets', -10, -8.6), c('buckets', 17.4, -11.6),
  // The field: the last of the harvest stood up to dry, and the birds that have found it.
  ...[[-11, -22], [-15, -21.4], [-19, -22.6], [-10.4, -27], [-14.6, -27.6], [-19, -28], [12, -21.4], [16.4, -21.8], [10.8, -40], [15, -40.6], [-9.6, -40.6], [-20.6, -39]].map(([x, z], i) => c('stook', x, z, i)), c('crows', 19.6, -25.4, 0, 1), c('crows', -13, -31.6, 1), c('crows', 33, -28.4, 2, 1),
];

const sea = at(AX, 0), boat = at(BOATHOUSE.x, BOATHOUSE.z), keeper = at(KEEPER.x, KEEPER.z), wax = at(WAXHOUSE.x, WAXHOUSE.z), gate = at(GATEHOUSE.x, GATEHOUSE.z), light = at(LIGHT.x, LIGHT.z), wreck = at(WRECK.x, WRECK.z);
export const DROWNED = { x: AX - 35, z: 21.6 }, QUEUE = { x: AX - 6.6, z: 28.6 }, SEA_SEAT = { x: KEEPER.x + 7.4, z: KEEPER.z + 3 }, SKEPS = { x: WAXHOUSE.x - 6.6, z: WAXHOUSE.z + 6 };

export const ISLAND_THINGS: Placed[] = [
  boat('nets', 9.4, -3.4, 0.2), boat('nets', 1, 6.6, -0.1), boat('pots', 6.6, -5.2, 0.4), boat('pots', 7.8, -7.4, 1.6), boat('dinghy', 11.8, -7, 0.9), boat('rope', 6.2, 2.8), boat('rope', 7.2, 3.3), boat('barrow', 6.4, 4.8, 1.9, 1), boat('gulls', 9.8, 0.8),
  sea('logs', 6.6, -25), sea('rope', 5.4, -24), sea('rope', -4.4, -30), sea('nets', 13, -24, 0.15), sea('pots', 17.6, -25.4), sea('dinghy', 23, -28, -1.2),
  ...[-34, -28, -17, -9, 9, 15, 27, 35].map((x, i) => sea('weed', x, -30.4 + (i % 3) * 0.7, (i % 5 - 2) * 0.08)), ...[-22, -10, 1, 13, 24].flatMap((z, i) => [sea('weed', -38, z, 1.5 + i * 0.05), sea('weed', 38, z + 4, 1.6 - i * 0.05)]),
  sea('driftwood', -13, -28.6), sea('driftwood', 11, -27.6), sea('driftwood', 34, -8), sea('driftwood', -37, 12), sea('driftwood', 36, 18), sea('gulls', 19, -28.6, 0, 1), sea('gulls', 35.6, 2, 0, 2), sea('gulls', -36, -14, 0, 1), sea('gulls', -20, 24),
  ...Array.from({ length: 7 }, (_, i) => sea('marker', DROWNED.x - AX + (i % 2) * 2.2 - 1.1, DROWNED.z - 4.4 + Math.floor(i / 2) * 2.7, Math.PI / 2 + (i % 3) * 0.1, i)),
  keeper('seat', SEA_SEAT.x - KEEPER.x, SEA_SEAT.z - KEEPER.z, Math.PI / 2), keeper('washing', 2, -7.4, 0.1, 4), keeper('firewood', -1, -5.2), keeper('chopping', 2.4, -4.9), keeper('buckets', -5, 5.2), keeper('tools', -4.8, 8, Math.PI / 2), keeper('baskets', 2.6, 6.4, 0, 1),
  wax('skeps', SKEPS.x - WAXHOUSE.x, SKEPS.z - WAXHOUSE.z, 2.6), wax('skeps', -8.6, 2.4, 1.9), wax('firewood', -1.6, -5.2), wax('firewood', 0.4, -5.3), wax('buckets', 5.2, 2.6), wax('logs', 5.4, -3.6, 0.4), gate('queue', QUEUE.x - AX, QUEUE.z - GATEHOUSE.z), gate('boots', 6.4, -4.7, Math.PI, 1), gate('logs', 7.2, -1.8), gate('rope', 6.6, -3.2),
  light('driftwood', -6, 3), light('rope', -3.4, -2.6), light('pots', 3.4, 4), wreck('driftwood', 4, -5), wreck('rope', 3.4, -3), wreck('logs', 3.6, 2.4),
];

export const COPIED = { x: AX - 25.6, z: 152.6 };
/** Inside the rock. The aisle down the middle of the reading room stays clear. */
export const ARCHIVE_THINGS: Placed[] = [
  sea('runner', 0, 133.6, 0, 30),
  ...[[-9.2, 124.4], [9.2, 125.2], [-9.2, 133.4], [9.3, 134.6], [-9.2, 146.2], [9.2, 141.8], [-2.6, 119.2], [2.7, 119.3], [-14.4, 147.6], [14.4, 148], [13.8, 119.8]].map(([x, z], i) => sea('books', x, z, i * 0.7, i)),
  sea('ladder', -14.6, 124.6, Math.PI / 2), sea('ladder', 14.6, 136.4, -Math.PI / 2), sea('ladder', 7.6, 148.6, Math.PI), sea('trolley', -13, 137, 0.3), sea('trolley', 12.6, 130.6, 1.4), sea('trolley', 7, 114.4, 1.5), sea('pages', -7, 140.4), sea('pages', 6, 126.4), sea('pages', 12.4, 145),
  sea('books', -21, 135.2, 1, 3), sea('books', -41, 119.4, 2, 5), sea('ladder', -40, 130, 0.6), sea('pages', -29, 124), sea('books', 21, 119.4, 0.4, 2), sea('books', 40.6, 134.6, 1, 6), sea('trolley', 38, 124.6, 0.5), sea('pages', 33, 131),
  sea('books', COPIED.x - AX, COPIED.z, 0.2, 9), sea('books', COPIED.x - AX - 1.3, COPIED.z + 0.2, 0.9, 5), sea('pages', -31, 148.6), sea('pages', -26, 142.8), sea('pages', -20.6, 146.4), sea('books', -37, 152.6, 0.5, 7), sea('books', 20, 149.6, 1.2, 4), sea('pages', 28, 148.4), sea('logs', -10.6, 110.6, 0.3), sea('rope', -11.6, 111.8), sea('buckets', -17.6, 109.6),
];

const m = at(MX, 0), bothy = at(BOTHY.x, BOTHY.z), peat = at(PEAT.x, PEAT.z), way = at(WAYHOUSE.x, WAYHOUSE.z), smithy = at(SMITHY.x, SMITHY.z);
export const SIGN = { x: MX + 4.6, z: 10.4 }, CROOK = { x: BOTHY.x + 5, z: BOTHY.z - 2.6 }, DINNERS = { x: MX + 9.6, z: 69.2 }, LAST_SAW = { x: MX - 19.4, z: 90.6 };

export const MOOR_THINGS: Placed[] = [
  bothy('crook', CROOK.x - BOTHY.x, CROOK.z - BOTHY.z, -Math.PI / 2), bothy('trough', 6.8, 4.6, 0.3), bothy('firewood', -1, -5.7), bothy('chopping', 2, -6), bothy('washing', 1, 7.4, 0.15, 3), bothy('buckets', 6.8, 3.2), bothy('sacks', 5.6, -5, 0.5),
  peat('barrow', -6.4, 3.6, 2.4, 1), peat('peatCut', -1, 11, 0.1), peat('peatCut', -6.2, 10.4, 0.2), peat('buckets', -5.4, -4), peat('tools', 1, -5.2, Math.PI), peat('sacks', -5.2, -5.6, 0, 1), peat('crows', -11, 6),
  m('sign', SIGN.x - MX, SIGN.z, -Math.PI / 2), m('stones', -5.8, -37.6, 0.7), m('stones', 8.2, -14, 1.4), m('stones', -6.2, 34.4, 2), m('crows', -9.4, -41, 0, 1), m('crows', 9, 20, 1), m('crows', -29, 34, 2, 2), m('driftwood', -11, 9.4), m('driftwood', 14, 9.6), m('trough', 33, 12, 1.2), m('stones', 33.6, 17, 3), m('barrow', 36, 20.6, 0.4),
  way('trough', -7, 4.4, 1.7), way('firewood', 1, -5.7), way('boots', -5.6, -2, -Math.PI / 2, 2), way('sacks', -5.4, -4.4, 1), way('washing', 2, 7, 0, 2),
  // The quarry. Everybody has put his tools down where he will want them after dinner.
  m('dinner', DINNERS.x - MX, DINNERS.z, Math.PI / 2), m('saw', -18, 72.6, 1.4), m('saw', LAST_SAW.x - MX, LAST_SAW.z, 0.5, 1), m('saw', 15.6, 79.4, -0.4), m('blocks', -20.4, 73.6, 1.5, 1), m('blocks', 20.2, 74.6, 1.6), m('blocks', 20.4, 78.6, 1.5, 1), m('blocks', -20.4, 86.4, 1.6), m('blocks', 13, 95.4, 0.2, 1), m('blocks', -14.4, 94.8, -0.1),
  m('slates', -17.4, 81.4, 0.4), m('slates', -19.6, 82.6, 0.2), m('slates', 13.4, 91.4, -0.5), m('spoil', -22, 69.4), m('spoil', 21.6, 71), m('spoil', 11.6, 97), m('spoil', -21, 95), m('barrow', -16, 76, 0.9), m('barrow', 16.6, 88.6, 2.7), m('tools', -11.8, 81, 0.9), m('tools', 17.6, 82.2, -1.2), m('rope', -11.4, 89.4), m('rope', 9.6, 60), m('buckets', -13.8, 85.6), m('buckets', 12.8, 76), m('logs', 11.4, 57.6, 0.2),
  m('track', -13.4, 78.4, 0.9, 5), m('track', 14.6, 84.6, -0.5, 5), m('track', 12.6, 72.4, 0.1, 3),
  smithy('firewood', -1, -6, 0), smithy('trough', 6.2, -2.8, 1.5), smithy('barrow', 6.4, 3.6, 2, 1),
];
/** Everything, by the place that it is in. */
export const DRESSING = { camp: CAMP_THINGS, island: ISLAND_THINGS, archive: ARCHIVE_THINGS, moor: MOOR_THINGS };
