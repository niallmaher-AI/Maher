/** The map. Buildings and rooms are drawn from the same data that builds the world, and only where Kael has been. Opened with M. */
import type { Game } from '../game/Game';
import { PIECES } from '../data/buildables';
import { ALL_BUILDINGS, PLACES, ROADS, VILLAGE_RADIUS } from '../data/village';
import { MOUNTAIN_PLACES } from '../data/mountain';
import { CITY_PLACES } from '../data/city';
import { ARCHIVE_PLACES } from '../data/archive';
import { FALLEN_PLACES } from '../data/fallen';
import { LAST_PLACES } from '../data/last';
import { LAST_DOOR, NX, ROOMS as LAST_ROOMS } from '../world/LastShape';
import { QUIET_PLACES } from '../data/quiet';
import { ANNIS, DOORSTEP, EDDA, FERRY, FIELD, GATE as LAST_GATE, GATEWAY, LINE, LODGE as PORTERS_LODGE, MUSTER, QX, RIVER, SPACE, STEP, VILLAGE, VOSS } from '../world/QuietShape';
import { MOOR_PLACES } from '../data/moor';
import { BOTHY, CAIRN, CLEFT, FIRST_CUT, FOLD, GATE_Z, LODGE, MOOR, MOSS, MX, PEAT, QUARRY, SISTERS, SMITHY, TUSSOCKS, WAYHOUSE } from '../world/MoorShape';
import { CAMP_PLACES } from '../data/camp';
import { AX, BOATHOUSE, GATEHOUSE, ISLAND, JETTY, KEEPER, LIGHT, ROCK_Z, ROOMS as ARCHIVE_ROOMS, WAXHOUSE, WRECK } from '../world/ArchiveShape';
import { UNDER_PLACES } from '../data/under';
import { BARN, CAMP, HEALER, INN, KX, PITCHES, STONE, TOLL, WALL_PARTS, WALL_Z } from '../world/CampShape';
import { OPEN, THE_DOOR, UX } from '../world/UnderShape';
import { ALMSHOUSE, BARGE, CANAL, CISTERN, CITY, COURT, CX, LODGING, rowBase, ROWS, SQUARE, STATUES, THRONE, THRONE_HALL, TOWER, type Rect } from '../world/CityShape';
import { GATE, halfWidth, LEDGE, PASS, RAVINE, roadX } from '../world/MountainShape';
import { CAIRNHOLD } from '../world/CairnholdShape';
import { HALL, HALL_X, regionAt, VAULT } from '../world/VaultShape';
import { ROOMS } from '../world/Underground';
import { el, keycap } from './dom';

type Level = 'surface' | 'under' | 'mountain' | 'vault' | 'hall' | 'city' | 'older' | 'camp' | 'island' | 'archive' | 'moor' | 'quiet' | 'last';
/** How each map is drawn: pixels for a metre, the point in the middle, and the name. */
const SHEETS: Record<Level, { scale: number; x: number; z: number; name: string }> = {
  surface: { scale: 4.55, x: 0, z: -2, name: 'Harrowmere' }, under: { scale: 9.6, x: 10, z: 36, name: 'Beneath Harrowmere' }, mountain: { scale: 3.6, x: 1001, z: 24, name: 'Cairn Pass and Cairnhold' },
  vault: { scale: 8.4, x: 1100, z: 46, name: 'Beneath Cairnhold' }, hall: { scale: 24, x: HALL_X, z: 13, name: 'The Hall of the Banner' }, city: { scale: 4.1, x: CX, z: 8, name: 'Ostrey' }, older: { scale: 4.15, x: UX, z: 97, name: 'The Older City' }, camp: { scale: 7.2, x: KX, z: 9, name: 'The Long Camp' },
  island: { scale: 8.2, x: AX, z: -5, name: 'Greywater' }, archive: { scale: 7.6, x: AX, z: 147, name: 'The Archive' }, moor: { scale: 5.2, x: MX, z: 24, name: 'The High Moor' }, quiet: { scale: 5.4, x: QX, z: 9, name: 'The Quiet Country' }, last: { scale: 4.15, x: NX, z: 97, name: 'Below the Door' },
};
const SHEET_OF = { above: 'mountain', vault: 'vault', hall: 'hall' } as const;
/** The older city as rooms, like the vault. */
const OLDER = OPEN.map((p) => ({ x0: p.minX, x1: p.maxX, z0: p.minZ, z1: p.maxZ }));
const SHELVES = ARCHIVE_ROOMS.map((p) => ({ x0: p.minX, x1: p.maxX, z0: p.minZ, z1: p.maxZ }));
const LAST = LAST_ROOMS.map((p) => ({ x0: p.minX, x1: p.maxX, z0: p.minZ, z1: p.maxZ }));
const CELL = 8;
/** The same yellow star as on the compass: where the story goes next. */
function star(c: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? size * 0.42 : size, a = i * Math.PI / 5; c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } c.closePath();
  c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#26190f'; c.stroke(); c.fillStyle = '#ffd92e'; c.fill();
}
export class MapUI {
  private readonly canvas = el('canvas');
  private readonly title = el('h1');
  private readonly swap = el('button', { onclick: () => { this.level = this.level === 'surface' ? 'under' : 'surface'; this.draw(); } });
  private readonly root: HTMLElement;
  private level: Level = 'surface';

  constructor(private readonly game: Game, layer: HTMLElement) {
    this.canvas.width = 1200; this.canvas.height = 860; this.canvas.setAttribute('role', 'img'); this.canvas.setAttribute('aria-label', 'Map of explored areas');
    this.root = el('div', { class: 'panel map' }, el('div', { class: 'sheet' }, el('header', {}, this.title, this.swap, el('button', { class: 'close', onclick: () => game.togglePanel('map') }, keycap('map'), 'Close')), this.canvas));
    layer.append(this.root);
  }
  get isOpen(): boolean { return this.root.classList.contains('on'); }
  open(): void { this.level = this.here; this.root.classList.add('on'); this.draw(); }
  close(): void { this.root.classList.remove('on'); }

  private get here(): Level { return this.game.chapter === 10 ? 'last' : this.game.chapter === 8 ? 'quiet' : this.game.chapter === 7 ? 'moor' : this.game.chapter === 6 ? (this.game.player.z > ROCK_Z ? 'archive' : 'island') : this.game.chapter === 5 ? 'camp' : this.game.chapter === 4 ? 'older' : this.game.chapter === 3 || this.game.chapter === 9 ? 'city' : this.game.chapter === 2 ? SHEET_OF[regionAt(this.game.player.x, this.game.player.y)] : this.game.player.y < -3 ? 'under' : 'surface'; }

  /** Remember the squares around Kael, and any named place he is standing in. */
  explore(): void {
    const p = this.game.player, data = this.game.state.data, level = this.here, reach = level === 'under' ? 1 : 2, cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) { const k = `${level}:${cx + i}:${cz + j}`; if (Math.hypot(i, j) <= reach + 0.3 && !data.explored.includes(k)) data.explored.push(k); }
    for (const place of this.places(level)) if (!data.discovered.includes(place.id) && Math.hypot(place.x - p.x, place.z - p.z) < place.radius) { data.discovered.push(place.id); this.game.hud.notice(`Discovered: ${place.name}`); }
  }

  /** Where Kael is, in words: the named place he stands in, or the nearest one. */
  placeName(): string {
    const p = this.game.player, near = this.places(this.here).map((x) => ({ x, d: Math.hypot(x.x - p.x, x.z - p.z) })).sort((a, b) => a.d - b.d)[0];
    return near ? `${near.d < near.x.radius ? '' : 'near '}${near.x.name}` : 'somewhere unnamed';
  }
  private places(level: Level): { id: string; name: string; x: number; z: number; radius: number }[] { return level === 'last' ? LAST_PLACES : level === 'quiet' ? QUIET_PLACES : level === 'moor' ? MOOR_PLACES : level === 'island' || level === 'archive' ? ARCHIVE_PLACES.filter((p) => (p.z > ROCK_Z) === (level === 'archive')) : level === 'camp' ? CAMP_PLACES : level === 'older' ? UNDER_PLACES : level === 'city' ? (this.game.chapter === 9 ? FALLEN_PLACES : CITY_PLACES) : level === 'mountain' ? MOUNTAIN_PLACES.filter((p) => p.x < 1080) : level === 'vault' ? MOUNTAIN_PLACES.filter((p) => p.x > 1080 && p.x < 1130) : level === 'hall' ? MOUNTAIN_PLACES.filter((p) => p.x > 1130) : PLACES.filter((p) => p.level === level); }

  private draw(): void {
    const c = this.canvas.getContext('2d')!, W = this.canvas.width, H = this.canvas.height, data = this.game.state.data, p = this.game.player, under = this.level === 'under', city = this.level === 'city', camp = this.level === 'camp', island = this.level === 'island', moor = this.level === 'moor', quiet = this.level === 'quiet', mountain = this.level === 'mountain' || city || camp || island || moor || quiet, deep = this.level === 'vault' ? VAULT : this.level === 'hall' ? [HALL] : this.level === 'older' ? OLDER : this.level === 'archive' ? SHELVES : this.level === 'last' ? LAST : null, { scale, x: ox, z: oz, name } = SHEETS[this.level];
    this.title.textContent = name;
    this.swap.textContent = under ? 'Show the village' : 'Show below ground'; this.swap.style.display = !mountain && !deep && data.explored.some((k) => k.startsWith('under')) ? '' : 'none';
    const X = (x: number) => W / 2 + (x - ox) * scale, Y = (z: number) => H / 2 - (z - oz) * scale;
    c.fillStyle = '#c9b48a'; c.fillRect(0, 0, W, H);
    const seen = new Set(data.explored), known = (x: number, z: number) => seen.has(`${this.level}:${Math.floor(x / CELL)}:${Math.floor(z / CELL)}`);
    c.save(); c.beginPath();
    for (const k of data.explored) { const [l, i, j] = k.split(':'); if (l === this.level) c.rect(X(+i * CELL) - 0.5, Y((+j + 1) * CELL) - 0.5, CELL * scale + 1, CELL * scale + 1); }
    c.clip(); c.fillStyle = '#dccba3'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#3a2a1c'; c.lineWidth = 2;
    if (quiet) this.drawQuiet(c, X, Y, scale); else if (moor) this.drawMoor(c, X, Y, scale); else if (island) this.drawIsland(c, X, Y, scale); else if (camp) this.drawCamp(c, X, Y, scale); else if (city) this.drawCity(c, X, Y, scale); else if (mountain) this.drawPass(c, X, Y, scale);
    else if (deep) for (const r of [...deep].sort((a, b) => b.x1 - b.x0 - a.x1 + a.x0)) { c.fillStyle = '#9a8fa8'; c.fillRect(X(r.x0), Y(r.z1), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale); c.strokeRect(X(r.x0), Y(r.z1), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale); }
    else if (!under) {
      c.lineCap = 'round';
      for (const [x1, z1, x2, z2, w] of ROADS) { c.strokeStyle = '#b79c6c'; c.lineWidth = w * scale; c.beginPath(); c.moveTo(X(x1), Y(z1)); c.lineTo(X(x2), Y(z2)); c.stroke(); }
      c.fillStyle = '#b79c6c'; c.beginPath(); c.arc(X(0), Y(0), 12.5 * scale, 0, 7); c.fill(); c.strokeStyle = '#3a2a1c'; c.lineWidth = 2;
      for (const h of ALL_BUILDINGS) { const s = h.faces % 180 !== 0, w = s ? h.depth : h.width, d = s ? h.width : h.depth; c.fillStyle = h.id === 'chapel' ? '#7d6a4d' : '#8d7650'; c.fillRect(X(h.x - w / 2), Y(h.z + d / 2), w * scale, d * scale); c.strokeRect(X(h.x - w / 2), Y(h.z + d / 2), w * scale, d * scale); }
      this.drawBuilt(c, X, Y, scale);
      c.setLineDash([3, 9]); c.beginPath(); c.arc(X(0), Y(0), VILLAGE_RADIUS * scale, 0, 7); c.stroke(); c.setLineDash([]);
    } else for (const r of ROOMS) {
      // A room appears once you have been close to its middle, so hidden rooms stay hidden.
      if (r.x0 < -35 && !this.game.state.has('hoard_open')) continue;
      c.fillStyle = r.style === 'ancient' ? '#9a8fa8' : '#a68e62'; c.fillRect(X(r.x0), Y(r.z1), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale); c.strokeRect(X(r.x0), Y(r.z1), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale);
    }
    if (under) { c.fillStyle = '#b5a7bf'; for (const [x0, x1, z0, z1, ok] of [[-16, 6, 40, 44, this.game.state.has('door_open')], [-1.2, 1.2, 47, 57, true], [-30.2, -27.8, 0, 10, true]] as const) if (ok) { c.fillRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); c.strokeRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); } }
    if (this.level === 'last') { c.fillStyle = '#7a1f12'; c.fillRect(X(LAST_DOOR.x - LAST_DOOR.width / 2), Y(LAST_DOOR.z + 1), LAST_DOOR.width * scale, 1.6 * scale); }
    if (this.level === 'older') { c.fillStyle = '#7a1f12'; c.fillRect(X(THE_DOOR.x - THE_DOOR.width / 2), Y(THE_DOOR.z + 1), THE_DOOR.width * scale, 1.6 * scale); }
    c.restore();
    c.textAlign = 'center'; c.font = '600 21px "EB Garamond", serif';
    const label = (text: string, x: number, z: number, colour = '#26190f') => { c.lineWidth = 5; c.strokeStyle = 'rgba(222,206,168,.9)'; c.strokeText(text, X(x), Y(z)); c.fillStyle = colour; c.fillText(text, X(x), Y(z)); };
    for (const place of this.places(this.level)) if (data.discovered.includes(place.id)) { c.fillStyle = '#7a1f12'; c.beginPath(); c.arc(X(place.x), Y(place.z), 5, 0, 7); c.fill(); label(place.name, place.x, place.z + (under ? 1.4 : 2.6)); }
    if (!mountain && !deep && this.game.state.has('hatch_open')) { if (known(-29, 4) || !under) label('Tunnel entrance', -29, under ? 3 : -4, '#7a1f12'); }
    if (!mountain && !deep && this.game.state.has('altar_open')) label('Tunnel entrance', 0, under ? 51 : 43.5, '#7a1f12');
    const t = this.game.quests.target; if (t && (deep ? true : (t[1] < -3) === under)) star(c, X(t[0]), Y(t[2]), 17);
    if (deep || (p.y < -3) === under) { c.save(); c.translate(X(p.x), Y(p.z)); c.rotate(p.yaw); c.fillStyle = '#12304f'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    c.font = '700 26px "Cinzel", serif'; c.fillStyle = '#26190f'; c.fillText('N', W - 48, 62); c.beginPath(); c.moveTo(W - 48, 72); c.lineTo(W - 56, 98); c.lineTo(W - 40, 98); c.fill();
  }

  private drawBuilt(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    c.fillStyle = '#a5622f'; for (const b of this.game.build.plan.pieces) if (PIECES[b.kind].fits === 'cell') c.fillRect(X(b.x - 1), Y(b.z + 1), 2 * scale, 2 * scale); else { const s = b.turn % 2 !== 0; c.fillRect(X(b.x - (s ? 0.2 : 1)), Y(b.z + (s ? 1 : 0.2)), (s ? 0.4 : 2) * scale, (s ? 2 : 0.4) * scale); }
  }
  /** The city, from the same numbers that build it. */
  private drawCity(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    const box = (r: Rect, fill: string, line = true) => { c.fillStyle = fill; c.fillRect(X(r.minX), Y(r.maxZ), (r.maxX - r.minX) * scale, (r.maxZ - r.minZ) * scale); if (line) c.strokeRect(X(r.minX), Y(r.maxZ), (r.maxX - r.minX) * scale, (r.maxZ - r.minZ) * scale); };
    box(CITY, '#cdb98d'); box({ minX: CITY.minX, maxX: CITY.maxX, minZ: CANAL.south, maxZ: CANAL.north }, '#7f95a0'); if (this.game.state.has('ch3_level')) box(BARGE, '#8d6a3c');
    box(SQUARE, '#dcc99b'); box(COURT, '#dcc99b'); box(CISTERN, '#7f95a0'); for (const r of ROWS) box(rowBase(r), '#8d7650');
    this.drawBuilt(c, X, Y, scale);
    box({ minX: LODGING.x - LODGING.width / 2, maxX: LODGING.x + LODGING.width / 2, minZ: LODGING.z - LODGING.depth / 2, maxZ: LODGING.z + LODGING.depth / 2 }, '#a5622f');
    for (const r of [TOWER, ALMSHOUSE, THRONE_HALL]) box(r, '#7d6a4d');
    c.fillStyle = '#5b5044'; for (const s of [...STATUES, THRONE]) { c.beginPath(); c.arc(X(s.x), Y(s.z), 5, 0, 7); c.fill(); }
  }
  /** The camp: the road, the old wall with its three gaps, the houses, and the five pitches. */
  private drawCamp(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    const box = (x0: number, x1: number, z0: number, z1: number, fill: string) => { c.fillStyle = fill; c.fillRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); c.strokeRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); };
    c.fillStyle = '#b79c6c'; c.fillRect(X(KX - 2.4), Y(CAMP.maxZ + 8), 4.8 * scale, (CAMP.maxZ - CAMP.minZ + 16) * scale);
    for (const [a, b] of WALL_PARTS) box(a, b, WALL_Z - 0.4, WALL_Z + 0.4, '#6f6656');
    box(STONE.minX, STONE.maxX, STONE.minZ, STONE.maxZ, '#8a8172'); for (const h of [HEALER, BARN, INN, TOLL]) box(h.x - 4, h.x + 4, h.z - 4, h.z + 4, '#8d7650'); for (const p of PITCHES) box(p.x - 1.3, p.x + 1.3, p.z - 1.5, p.z + 1.5, '#cdb98d');
    this.drawBuilt(c, X, Y, scale);
  }
  /** Greywater: the sea, the shore, the landing stage and the four houses. */
  private drawIsland(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    const box = (x0: number, x1: number, z0: number, z1: number, fill: string) => { c.fillStyle = fill; c.fillRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); c.strokeRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); };
    c.fillStyle = '#7f95a0'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); box(ISLAND.minX, ISLAND.maxX, ISLAND.minZ, ISLAND.maxZ, '#cdb98d'); box(JETTY.minX, JETTY.maxX, JETTY.minZ, JETTY.maxZ, '#8d6a3c');
    for (const h of [BOATHOUSE, KEEPER, WAXHOUSE, GATEHOUSE]) box(h.x - 4, h.x + 4, h.z - 4, h.z + 4, '#8d7650'); box(WRECK.x - 1.5, WRECK.x + 1.5, WRECK.z - 5, WRECK.z + 5, '#6f6656'); c.fillStyle = '#5b5044'; c.beginPath(); c.arc(X(LIGHT.x), Y(LIGHT.z), 2.4 * scale, 0, 7); c.fill(); c.stroke();
  }
  /** The moor: the drove road, the bog across the middle, and the quarry behind its gate. */
  private drawMoor(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    const box = (x0: number, x1: number, z0: number, z1: number, fill: string) => { c.fillStyle = fill; c.fillRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); c.strokeRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); };
    box(MOOR.minX, MOOR.maxX, MOOR.minZ, MOOR.maxZ, '#cdb98d'); box(QUARRY.minX, QUARRY.maxX, QUARRY.minZ, QUARRY.maxZ, '#a9a294'); c.fillStyle = '#a9a294'; c.fillRect(X(CLEFT.minX), Y(CLEFT.maxZ), (CLEFT.maxX - CLEFT.minX) * scale, (CLEFT.maxZ - CLEFT.minZ) * scale);
    c.fillStyle = '#b79c6c'; c.fillRect(X(MX - 1.6), Y(44), 3.2 * scale, (44 - MOOR.minZ) * scale); box(MOOR.minX, MOOR.maxX, MOSS.minZ, MOSS.maxZ, '#7f95a0'); box(TUSSOCKS.minX, TUSSOCKS.maxX, TUSSOCKS.minZ, TUSSOCKS.maxZ, '#94a07a');
    for (const h of [BOTHY, PEAT, WAYHOUSE, SMITHY, LODGE]) box(h.x - 4, h.x + 4, h.z - 4.4, h.z + 4.4, '#8d7650'); c.fillStyle = '#5b5044'; for (const s of [{ x: SISTERS.x - 1.2, z: SISTERS.z }, { x: SISTERS.x + 1.2, z: SISTERS.z }, CAIRN]) { c.beginPath(); c.arc(X(s.x), Y(s.z), 5, 0, 7); c.fill(); }
    c.beginPath(); c.arc(X(FOLD.x), Y(FOLD.z), 3.5 * scale, 0, 7); c.stroke(); box(MX - 3, MX + 3, GATE_Z - 0.4, GATE_Z + 0.4, '#6f6656'); box(FIRST_CUT.x - 1.4, FIRST_CUT.x + 1.4, 99.4, 100.4, '#26190f');
  }
  /** The quiet country: the village, the river, the field where they stand, and the gate. */
  private drawQuiet(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    const box = (x0: number, x1: number, z0: number, z1: number, fill: string) => { c.fillStyle = fill; c.fillRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); c.strokeRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); };
    box(VILLAGE.minX, VILLAGE.maxX, RIVER.south, RIVER.north, '#7f95a0'); for (const r of [STEP, VILLAGE, FIELD, GATEWAY]) box(r.minX, r.maxX, r.minZ, r.maxZ, '#cfc8b4');
    c.fillStyle = '#b8ad92'; c.fillRect(X(QX - 1.6), Y(RIVER.south), 3.2 * scale, (RIVER.south - DOORSTEP.z) * scale); c.fillRect(X(QX - 1.6), Y(LAST_GATE.z), 3.2 * scale, (LAST_GATE.z - RIVER.north) * scale);
    for (const h of [EDDA, VOSS, ANNIS, FERRY, PORTERS_LODGE]) box(h.x - 4, h.x + 4, h.z - 4.4, h.z + 4.4, '#8d7650'); box(MUSTER.x - 4, MUSTER.x + 4, MUSTER.z - 5.5, MUSTER.z + 5.5, '#7d6a4d');
    c.fillStyle = '#5b5044'; for (const s of [...LINE, SPACE]) { c.beginPath(); c.arc(X(s.x), Y(s.z), 4, 0, 7); if (s === SPACE) c.stroke(); else c.fill(); } box(QX - 5, QX + 5, LAST_GATE.z - 0.5, LAST_GATE.z + 0.5, '#26190f'); box(QX - 1.4, QX + 1.4, DOORSTEP.z - 0.6, DOORSTEP.z, '#f3e6c0');
  }
  /** The pass, from the same functions that shape the ground. */
  private drawPass(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (z: number) => number, scale: number): void {
    const line = (offset: (z: number) => number) => { for (let z = PASS.south; z <= PASS.north; z += 2) { const x = X(roadX(z) + offset(z)), y = Y(z); if (z === PASS.south) c.moveTo(x, y); else c.lineTo(x, y); } };
    c.lineCap = 'round'; c.strokeStyle = '#b79c6c'; c.lineWidth = 5 * scale; c.beginPath(); line(() => 0); c.stroke();
    c.fillStyle = '#6f6656'; c.fillRect(0, Y(RAVINE.north), c.canvas.width, (RAVINE.north - RAVINE.south) * scale);
    c.strokeStyle = '#3a2a1c'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); line((z) => s * halfWidth(z)); c.stroke(); }
    this.drawBuilt(c, X, Y, scale);
    c.fillStyle = '#9a8a6a'; c.lineWidth = 2; const box = (x0: number, x1: number, z0: number, z1: number) => { c.fillRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); c.strokeRect(X(x0), Y(z1), (x1 - x0) * scale, (z1 - z0) * scale); };
    box(LEDGE.minX, LEDGE.maxX, LEDGE.minZ, LEDGE.maxZ); c.fillStyle = '#7d6a4d'; box(990, GATE.x - 2, GATE.z - 1.5, GATE.z + 1.5); box(GATE.x + 2, 1012, GATE.z - 1.5, GATE.z + 1.5); for (const p of Object.values(CAIRNHOLD)) box(p.minX, p.maxX, p.minZ, p.maxZ); box(978, 1022, 136, 140);
  }
}
