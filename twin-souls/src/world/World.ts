/** The whole 3D world. It reads story flags and shows itself accordingly; it never decides the story. */
import { Color3, TransformNode, type Scene } from '@babylonjs/core';
import type { GameState } from '../game/GameState';
import { Atmosphere } from './Atmosphere';
import { CollisionWorld } from './CollisionWorld';
import { archiveLight, buildArchive, type ArchiveParts } from './Archive';
import { ARCHIVE_EDGE, archiveHeight, AX, BOATHOUSE, GATEHOUSE, KEEPER, keepOnGreywater, LIGHT, ROCK_Z, WAXHOUSE } from './ArchiveShape';
import { buildMoor, type MoorParts } from './Moor';
import { BOTHY, keepOnMoor, LODGE, MOOR_EDGE, moorHeight, MX, PEAT, SMITHY, WAYHOUSE } from './MoorShape';
import { buildQuiet, type QuietParts } from './Quiet';
import { ANNIS, EDDA, FERRY, keepInQuiet, LODGE as PORTERS_LODGE, MUSTER, QUIET_EDGE, quietHeight, QX, VOSS } from './QuietShape';
import { BLOCK, lean, readPans } from '../story/MoorPuzzles';
import { buildCamp, type CampParts } from './Camp';
import { BARN, CAMP_EDGE, campHeight, HEALER, INN, keepInCamp, KX, TOLL } from './CampShape';
import { buildCity, type CityParts } from './City';
import { buildFallen, type FallenParts } from './Fallen';
import { Breakfast } from './Breakfast';
import { buildLast, lastLight, light as burn, type LastParts } from './Last';
import { keepBelow, LAST_EDGE, lastHeight } from './LastShape';
import { hopes } from '../story/Legacy';
import { readEvening } from '../story/LastPuzzles';
import { readPosting } from '../story/FallenPuzzles';
import { CITY_EDGE, CITY_ROOFS, CX, cityHeight, keepInCity, LODGING_ROOF } from './CityShape';
import { buildUnderCity, lamplightAt, type UnderCityParts } from './UnderCity';
import { keepUnder, UNDER_EDGE, underHeight } from './UnderShape';
import { readLetters, readWheels } from '../story/ArchivePuzzles';
import { readPitches } from '../story/CampDefence';
import { readLamps, readToys } from '../story/UnderPuzzles';
import { buildFinds } from './Finds';
import { buildMountain, type MountainParts } from './Mountain';
import { keepInPass, MOUNTAIN_EDGE, mountainHeight } from './MountainShape';
import { ALL_BUILDINGS, VILLAGE_RADIUS } from '../data/village';
import { CAIRNHOLD_ROOFS } from './CairnholdShape';
import type { Roof } from './Precipitation';
import { GROUND_SIZE } from './Shaders';
import type { Rect } from './Growth';
import { Materials, SOLARA_COLOUR, UMBRA_COLOUR, type Glyph } from './Materials';
import { buildTerrain, type Vegetation } from './Terrain';
import { buildUnderground, HALL_Y, type UndergroundParts } from './Underground';
import { isBelow } from './VaultShape';
import { buildVillage, SHAFT_LIGHT, type VillageParts } from './Village';
import type { Camera, PBRMaterial } from '@babylonjs/core';
import { climateOf } from '../data/climates';

/** Mirror angles 0 to 3 are 0, 45, 90 and 135 degrees. These are the ones that carry the light to the seal. */
export const MIRROR_START = [0, 0, 2];
/** The four houses in the camp, for the rain. */
const CAMP_ROOFS: Roof[] = [HEALER, BARN, INN, TOLL].map((h) => ({ ...h, w: 5, d: 5, turn: 0, top: 4 }));
const ISLAND_ROOFS: Roof[] = [BOATHOUSE, KEEPER, WAXHOUSE, GATEHOUSE].map((h) => ({ ...h, w: 4.8, d: 4.8, turn: 0, top: 4 }));
const MOOR_ROOFS: Roof[] = [BOTHY, PEAT, WAYHOUSE, SMITHY, LODGE].map((h) => ({ ...h, w: 4.8, d: 4.8, turn: 0, top: 4 }));
const QUIET_ROOFS: Roof[] = [EDDA, VOSS, ANNIS, FERRY, MUSTER, PORTERS_LODGE].map((h) => ({ ...h, w: 4.8, d: 4.8, turn: 0, top: 4 }));
const BEAM_HEIGHT = HALL_Y + 1.62;

/** The places away from Harrowmere, by the names that they have in World, and which of them each chapter is set in. */
type Land = 'mountain' | 'city' | 'fallen' | 'older' | 'camp' | 'archive' | 'moor' | 'quiet' | 'last';
const LANDS: Record<number, Land[]> = { 2: ['mountain'], 3: ['city'], 4: ['older'], 5: ['camp'], 6: ['archive'], 7: ['moor'], 8: ['quiet'], 9: ['city', 'fallen'], 10: ['last'] };

export class World {
  readonly collision = new CollisionWorld();
  readonly atmosphere: Atmosphere;
  readonly materials: Materials;
  /** Everything above ground. Hidden while Kael is far below. */
  readonly surface: TransformNode;
  readonly vegetation: Vegetation;
  private readonly below: TransformNode;
  private readonly village: VillageParts;
  readonly under: UndergroundParts;
  private time = 0;
  /** Current setting of each mirror. Reset when the chamber is re-entered from a save. */
  mirrors = [...MIRROR_START];
  /** Which obelisks are currently broken. */
  readonly broken = [false, false, false];

  /** Built the first time it is needed. */
  mountain: MountainParts | null = null;
  city: CityParts | null = null;
  /** What Chapter Nine puts into the city. */
  fallen: FallenParts | null = null;
  older: UnderCityParts | null = null;
  camp: CampParts | null = null;
  archive: ArchiveParts | null = null;
  moor: MoorParts | null = null;
  quiet: QuietParts | null = null;
  last: LastParts | null = null;
  /** The long table in Harrowmere, on the morning after the end. */
  private breakfast: Breakfast | null = null;
  private forge: ReturnType<Atmosphere['addFlame']> | null = null;
  private beacon: ReturnType<Atmosphere['addFlame']> | null = null;

  constructor(private readonly scene: Scene, camera: Camera, private readonly state: GameState) {
    this.materials = new Materials(scene);
    this.atmosphere = new Atmosphere(scene, camera);
    this.surface = new TransformNode('surface', scene); this.below = new TransformNode('below', scene);
    this.vegetation = buildTerrain(scene, this.materials, this.collision, this.atmosphere, this.surface);
    const village = this.collision.terrain;
    this.collision.terrain = (x, z) => (x > LAST_EDGE ? lastHeight(z) : x > QUIET_EDGE ? quietHeight(x, z) : x > MOOR_EDGE ? moorHeight(x, z) : x > ARCHIVE_EDGE ? archiveHeight(x, z) : x > CAMP_EDGE ? campHeight(x, z) : x > UNDER_EDGE ? underHeight(z) : x > CITY_EDGE ? cityHeight(x, z) : x > MOUNTAIN_EDGE ? mountainHeight(x, z) : village(x, z));
    this.collision.limit = (x, y, z) => { if (x > LAST_EDGE) return keepBelow(x, z); if (x > QUIET_EDGE) return keepInQuiet(x, z); if (x > MOOR_EDGE) return keepOnMoor(x, z); if (x > ARCHIVE_EDGE) return keepOnGreywater(x, z); if (x > CAMP_EDGE) return keepInCamp(x, z); if (x > UNDER_EDGE) return keepUnder(x, z); if (x > CITY_EDGE) return keepInCity(x, z); if (x > MOUNTAIN_EDGE) return isBelow(y) ? null : keepInPass(x, z); const d = Math.hypot(x, z); return y > -3 && d > VILLAGE_RADIUS ? { x: x * VILLAGE_RADIUS / d, z: z * VILLAGE_RADIUS / d } : null; };
    this.village = buildVillage(scene, this.materials, this.collision, this.atmosphere, this.surface);
    this.under = buildUnderground(scene, this.materials, this.collision, this.atmosphere, this.below);
    buildFinds(scene, this.materials, this.collision, this.atmosphere, this.surface, this.below);
    this.sync(true);
  }

  /** What a building at this place belongs to, so that it is drawn only while that place is. */
  landAt(x: number): TransformNode { return x > LAST_EDGE && this.last ? this.last.root : x > QUIET_EDGE && this.quiet ? this.quiet.root : x > MOOR_EDGE && this.moor ? this.moor.root : x > ARCHIVE_EDGE && this.archive ? this.archive.root : x > CAMP_EDGE && this.camp ? this.camp.root : x > UNDER_EDGE && this.older ? this.older.root : x > CITY_EDGE && this.city ? this.city.root : x > MOUNTAIN_EDGE && this.mountain ? this.mountain.root : this.surface; }
  private get movables() { return [...this.village.movables, ...this.under.movables, ...(this.mountain?.movables ?? []), ...(this.city?.movables ?? []), ...(this.older?.movables ?? []), ...(this.archive?.movables ?? []), ...(this.moor?.movables ?? []), ...(this.last?.movables ?? [])]; }

  private chapter = 1;
  /** Shows the part of the world a chapter is set in, and hides the others. Chapter Eight also calls it for the two scenes that it plays in the quarry. */
  enter(chapter: number): void {
    this.chapter = chapter;
    for (const land of LANDS[chapter] ?? []) this.raise(land);
    this.fallen?.show(chapter === 9);
    this.last?.root.setEnabled(chapter === 10); this.quiet?.root.setEnabled(chapter === 8); this.archive?.root.setEnabled(chapter === 6); this.moor?.root.setEnabled(chapter === 7); this.older?.root.setEnabled(chapter === 4); this.camp?.root.setEnabled(chapter === 5);
    const climate = climateOf(chapter);
    this.mountain?.root.setEnabled(chapter === 2); this.city?.root.setEnabled(chapter === 3 || chapter === 9); this.atmosphere.weather.begin(this.state.data.sky, climate); this.atmosphere.setClimate(climate); this.shelter([]);
  }

  /** Builds a place, and notes what belongs to it outside its own root, so that all of it can be taken down again. */
  private raise(land: Land): void {
    if (this[land]) return;
    const { scene, materials, collision, atmosphere } = this, solid = collision.since().count, [lights, smokes] = atmosphere.lit.map((l) => new Set<unknown>(l));
    switch (land) {
      case 'mountain': this.mountain = buildMountain(scene, materials, collision, atmosphere); break;
      case 'city': this.city = buildCity(scene, materials, collision, atmosphere); break;
      case 'fallen': this.fallen = buildFallen(scene, materials, collision, atmosphere, this.city!); break;
      case 'older': this.older = buildUnderCity(scene, materials, collision, atmosphere); break;
      case 'camp': this.camp = buildCamp(scene, materials, collision, atmosphere); break;
      case 'archive': this.archive = buildArchive(scene, materials, collision, atmosphere); break;
      case 'moor': this.moor = buildMoor(scene, materials, collision, atmosphere); break;
      case 'quiet': this.quiet = buildQuiet(scene, materials, collision, atmosphere); break;
      case 'last': this.last = buildLast(scene, materials, collision, atmosphere); break;
    }
    const [l, s] = atmosphere.lit; this.raised.set(land, { solid: collision.since(solid).parts, lit: [l.filter((x) => !lights.has(x)), s.filter((x) => !smokes.has(x))] });
  }
  private readonly raised = new Map<Land, { solid: ReturnType<CollisionWorld['since']>['parts']; lit: Atmosphere['lit'] }>();
  /**
   * Takes down the places that this chapter does not need. Each holds up to 60 MB, and a long evening passes through many.
   * They are built again when somebody goes back. Call it only between scenes, because a scene may be holding on to something.
   */
  tidy(): void {
    const needed: Land[] = this.chapter === 8 ? ['quiet', 'moor'] : LANDS[this.chapter] ?? [];
    // The newest first, because what Chapter Nine added stands inside the city.
    for (const land of [...this.raised.keys()].reverse()) if (!needed.includes(land)) this.drop(land);
  }
  private drop(land: Land): void {
    const { solid, lit } = this.raised.get(land)!, parts = this[land]!; this.raised.delete(land);
    if (land === 'archive' && this.beacon) { this.atmosphere.removeFlame(this.beacon); this.beacon = null; }
    if (land === 'moor' && this.forge) { this.atmosphere.removeFlame(this.forge); this.forge = null; }
    parts.root.dispose(); this.collision.remove(solid); this.atmosphere.leave(lit); this[land] = null;
  }

  /** Grass makes way for the floors and fires that Kael builds, wherever he is. */
  clearGrass(areas: Rect[]): void { this.vegetation.clearGrass(areas); if (this.chapter === 5) this.camp?.meadow.clear(areas); }

  /** Tells the rain and snow where the roofs are: those that still stand, and those Kael has built. */
  shelter(built: Roof[]): void {
    const mountain = this.chapter === 2, half = GROUND_SIZE / 2;
    if (this.chapter === 3 || this.chapter === 9) { this.atmosphere.falling.setRoofs([...CITY_ROOFS, ...(this.state.has('home_roof') ? [LODGING_ROOF] : []), ...built], { minX: CX - half, minZ: 8 - half, size: GROUND_SIZE }, 0); return; }
    if (this.chapter === 8) { this.atmosphere.falling.setRoofs([...QUIET_ROOFS, ...built], { minX: QX - half, minZ: 9 - half, size: GROUND_SIZE }, 0); return; }
    if (this.chapter === 7) { this.atmosphere.falling.setRoofs([...MOOR_ROOFS, ...built], { minX: MX - half, minZ: 24 - half, size: GROUND_SIZE }, 0); return; }
    if (this.chapter === 6) { this.atmosphere.falling.setRoofs([...ISLAND_ROOFS, ...built], { minX: AX - half, minZ: -half, size: GROUND_SIZE }, 0); return; }
    if (this.chapter === 5) { this.atmosphere.falling.setRoofs([...CAMP_ROOFS, ...built], { minX: KX - half, minZ: 10 - half, size: GROUND_SIZE }, 0); return; }
    const old = mountain ? CAIRNHOLD_ROOFS : ALL_BUILDINGS.filter((h) => h.damage < 0.6).map((h): Roof => ({ x: h.x, z: h.z, w: h.width / 2 + 0.2, d: h.depth / 2 + 0.2, turn: h.faces * Math.PI / 180, top: (h.wall ?? 2.9) + 1.2 }));
    this.atmosphere.falling.setRoofs([...old, ...built], { minX: (mountain ? 1000 : 0) - half, minZ: (mountain ? 20 : 0) - half, size: GROUND_SIZE }, mountain ? 30 : 0);
  }

  /** Makes doors, barriers and glowing symbols match the story flags. */
  sync(instantly: boolean): void {
    const s = this.state;
    for (const m of this.movables) m.set(s.has(m.flag), instantly);
    for (const p of this.city?.shown ?? []) p.node.setEnabled(s.has(p.flag));
    // By Chapter Nine whoever was asleep in the almshouse is up, and busy.
    this.city?.sleepers.setEnabled(this.chapter !== 9 && (s.data.flags.ch3_bell !== 'silent' || s.has('ch3_herald')));
    if (this.last) {
      const { candle, lamps, rows } = this.last, f = s.data.flags; hopes(s.data).forEach((h, i) => burn(lamps[i], h.met)); burn(candle, !s.has('ln_bed_done') && !readEvening(f.ln_evening).length); rows.forEach((r) => r.setEnabled(f.last_end !== 'free'));
    }
    const morning = s.data.visiting === 1 && s.has('ln_home'); if (morning) this.breakfast ??= new Breakfast(this.scene, this.materials, this.collision, this.atmosphere, this.surface); this.breakfast?.show(morning);
    if (this.fallen) {
      const { lamps, loaves, doors } = this.fallen, held = s.data.flags.fk_held_at; lamps.forEach((l, i) => l.light(s.has(`fk_lamp_${i}`))); readPosting(s.data.flags.fk_posting).forEach((who, i) => loaves[who].put(i, held === i)); doors.shut(!s.has('fk_doors') || s.has('chapter_nine_complete'));
      this.fallen.glow.show(false); this.city?.crown.setEnabled(this.chapter !== 9);
    }
    if (this.older) {
      const { lamps, toys, gap } = this.older, lit = s.has('lamps_done') ? lamps.map(() => true) : readLamps(s.data.flags.u_lamps), at = readToys(s.data.flags.u_toys), ajar = s.has('door_ajar');
      lamps.forEach((l, i) => { l.flame.setEnabled(lit[i]); if (l.light) l.light.enabled = lit[i]; }); toys.forEach((t, i) => t.put(at[i]));
      gap.node.setEnabled(ajar); gap.light.enabled = ajar;
    }
    if (this.camp) {
      const { households, pitches, torches } = this.camp, at = readPitches(s.data.flags.c_pitches), lit = s.has('c_wave3') && !s.has('chapter_five_complete');
      households.forEach((h, i) => h.put(at[i])); pitches.forEach((b, i) => { b.enabled = at.includes(i); }); torches.node.setEnabled(lit); if (torches.light) torches.light.enabled = lit;
    }
    if (this.archive) {
      readLetters(s.data.flags.gw_letters_at).forEach((letter, clip) => this.archive!.letters[letter].put(clip)); readWheels(s.data.flags.gw_wheels_at).forEach((k, i) => this.archive!.wheels[i].turn(k));
      const lit = s.has('gw_light_lit'); if (lit && !this.beacon) this.beacon = this.atmosphere.addFlame(LIGHT.x, 9.7, LIGHT.z, 2.4, this.archive.root); if (!lit && this.beacon) { this.atmosphere.removeFlame(this.beacon); this.beacon = null; }
    }
    if (this.moor) {
      const { boards, trails, ring } = this.moor, at = readPans(s.data.flags.mq_pans_at), { sword_left: left } = s.data.flags, both = s.has('sword_was');
      boards.setEnabled(s.has('mq_crossed')); ring.setEnabled(s.has('sister_home')); trails.solara.setEnabled(both || left === 'solara'); trails.umbra.setEnabled(both || left === 'umbra'); this.moor.weigh(at, Math.max(-1, Math.min(1, lean(at) / BLOCK)));
      const lit = s.data.flags.smith_fate === 'forgiven'; if (lit && !this.forge) this.forge = this.atmosphere.addFlame(SMITHY.x - 3.4, 0.86, SMITHY.z - 1.6, 0.7, this.moor.root); if (!lit && this.forge) { this.atmosphere.removeFlame(this.forge); this.forge = null; }
    }
    const awake = s.has('swords_stirred'), open = s.has('altar_open'), touched = String(s.data.flags.altar_order ?? '').split(',');
    const light = (glyph: Glyph, colour: Color3, on: number) => { (this.village.glyphs[glyph].material as PBRMaterial).emissiveColor = awake ? colour.scale(open || touched.includes(glyph) ? on : 0.35) : new Color3(0.07, 0.065, 0.06); };
    light('sun', SOLARA_COLOUR, 1.9); light('moon', UMBRA_COLOUR, 3); light('blades', new Color3(0.85, 0.6, 1), 2); light('crown', new Color3(0.75, 0.1, 0.08), 1);
    const door = s.has('door_open') ? 2.2 : 0.55;
    (this.under.doorGlyphs.sun.material as PBRMaterial).emissiveColor = SOLARA_COLOUR.scale(door); (this.under.doorGlyphs.moon.material as PBRMaterial).emissiveColor = UMBRA_COLOUR.scale(door * 1.5);
    this.under.portal.setEnabled(s.has('trial_unity'));
    if (s.has('light_solved')) this.mirrors = [1, 3, 1]; else if (instantly) this.mirrors = [...MIRROR_START];
    this.showMirrors();
    this.under.obelisks.forEach((_o, i) => this.setObelisk(i, s.has('shadow_solved')));
  }

  // --- Trial of Light: the beam ---------------------------------------------

  turnMirror(index: number): boolean {
    this.mirrors[index] = (this.mirrors[index] + 1) % 4;
    return this.showMirrors();
  }

  /** Follows the light from mirror to mirror. Returns true if it reaches the seal. */
  private showMirrors(): boolean {
    const { mirrors, beam, sunSeal } = this.under;
    mirrors.forEach((m, i) => { m.node.rotation.y = -this.mirrors[i] * Math.PI / 4; });
    let x = 15, z = 62.6, dx = 0, dz = 1, solved = false;
    beam.forEach((b) => b.setEnabled(false));
    for (let i = 0; i < beam.length; i++) {
      // Find the nearest thing in this direction: a mirror, the seal, or the wall.
      let distance = dx ? (dx > 0 ? 28 - x : x - 12) : (dz > 0 ? 76 - z : z - 60), hit = -1;
      mirrors.forEach((m, k) => { const along = (m.x - x) * dx + (m.z - z) * dz, off = Math.abs((m.x - x) * dz - (m.z - z) * dx); if (along > 0.1 && off < 0.3 && along < distance) { distance = along; hit = k; } });
      const seal = (20.62 - x) * dx + (66.5 - z) * dz, sealOff = Math.abs((20.62 - x) * dz - (66.5 - z) * dx);
      if (seal > 0.1 && sealOff < 0.3 && seal < distance) { distance = seal; solved = dx === -1; hit = -1; }
      const b = beam[i]; b.setEnabled(true); b.unfreezeWorldMatrix();
      b.position.set(x + dx * distance / 2, BEAM_HEIGHT, z + dz * distance / 2); b.scaling.set(dx ? distance : 0.055, 0.055, dz ? distance : 0.055);
      if (hit < 0) break;
      x = mirrors[hit].x; z = mirrors[hit].z;
      const angle = this.mirrors[hit];
      if (angle === 1) [dx, dz] = [dz, dx];         // "/" sends north to east
      else if (angle === 3) [dx, dz] = [-dz, -dx];  // "\" sends east to south
      else break;                                   // Edge-on or face-on: the light stops here
    }
    sunSeal.emissiveColor = SOLARA_COLOUR.scale(solved ? 2.4 : 0.15);
    return solved;
  }

  // --- Trial of Shadow: the obelisks ----------------------------------------

  setObelisk(index: number, broken: boolean): void {
    const o = this.under.obelisks[index];
    this.broken[index] = broken;
    o.whole.setEnabled(!broken); o.broken.setEnabled(broken); o.box.enabled = !broken;
    if (broken && !this.state.has('shadow_solved')) this.atmosphere.burst(o.x, HALL_Y + 1.4, o.z, UMBRA_COLOUR, 60);
  }

  // --------------------------------------------------------------------------

  /** Returns true while a pitch vent is burning at this position. */
  update(dt: number, x: number, y: number, z: number): { burning: boolean } {
    this.time += dt; this.atmosphere.running = this.state.mode !== 'menu';
    const village = this.chapter === 1;
    this.atmosphere.lamplight = this.chapter === 10 && this.last ? lastLight(x, z, this.last.lamps.filter((l) => l.flame.isEnabled()).length) : this.chapter === 6 && z > ROCK_Z ? archiveLight(x, z) : this.chapter === 4 && this.older ? lamplightAt(x, z, this.older.lamps.filter((l) => l.flame.isEnabled()).length) : 0;
    this.surface.setEnabled(village && y > -5.2);
    this.below.setEnabled(village && (y < -0.15 || (y < 1.5 && (Math.hypot(x, z - 50) < 12 || Math.hypot(x + 28, z - 4) < 11))));
    for (const m of this.movables) m.update(dt);
    let burning = false;
    const off = this.state.has('vents_off');
    for (const v of this.under.vents) {
      const t = (this.time + v.phase) % 4.2, rise = off ? 0 : t < 1.7 ? Math.min(1, t * 5) * Math.min(1, (1.7 - t) * 5) : 0;
      v.on = rise > 0.35;
      // A small warning flicker just before the jet.
      const size = off ? 0 : Math.max(rise * 2.6, t > 3.5 ? 0.35 : 0.12);
      const f = v.flame.mesh; f.isVisible = size > 0; f.scaling.set(size * 0.75, size * (1 + Math.sin(this.time * 25) * 0.08), 1); f.position.y = v.y + size * 0.42;
      if (v.flame.light) { v.flame.light.enabled = rise > 0.05 || !off; v.flame.light.intensity = 1 + rise * 10; }
      if (v.on && Math.hypot(x - v.x, z - v.z) < 1.0 && Math.abs(y - v.y) < 1.5) burning = true;
    }
    this.vegetation.update(dt);
    this.atmosphere.update(dt, x, y, z); this.village.shaft.emissiveColor.copyFrom(SHAFT_LIGHT).scaleInPlace(this.atmosphere.sunshine);
    return { burning };
  }
}
