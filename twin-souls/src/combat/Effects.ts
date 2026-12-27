/**
 * Everything in a fight that is only there to be seen: the arcs of the swords, sparks, the light of each soul, and the short
 * hold when a blow lands. Nothing here decides anything, and nothing here can delay the rules or the timing ring: the hold
 * stops the figures for a moment, but the clock of the fight goes on.
 *
 * It needs only the scene, the atmosphere and places in the world, not the whole game, so that the campaign for two can use it.
 *
 * Each soul has a look of her own:
 *   Solara   clean gold arcs, rays, a ring that rises, warm light on the ground.
 *   Umbra    torn dark ribbons with a violet edge, smoke that is drawn inwards, and the world a little darker.
 *   Eclipse  a black disc with a bright rim while the day goes out, one still moment, and then both colours together.
 */
import { Color3, Color4, CreatePlane, DynamicTexture, Material, Mesh, ParticleSystem, StandardMaterial, Vector3, type AbstractMesh, type Scene, type TransformNode } from '@babylonjs/core';
import type { Atmosphere, LightSource } from '../world/Atmosphere';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import { ADD, COVER, Trail, type Stroke } from './Trail';

export interface Place { x: number; y: number; z: number }
export type SwordKind = 'steel' | 'umbra' | 'eclipse';
export type HitKind = 'steel' | 'light' | 'shadow';

/** How long the figures stand still when a blow lands, in seconds. */
export const HOLD = { light: 0.05, heavy: 0.09, eclipse: 0.14 };
/** While they are held they are not quite still, which would look like a fault. */
const HELD = 0.06;

const STEEL: Stroke = { life: 0.17, from: 0.35, torn: 0, across: [[0.75, 0.82, 1, 0], [0.8, 0.86, 1, 0.16], [0.95, 0.97, 1, 0.42], [1, 1, 1, 0.12]] };
const GOLD: Stroke = { life: 0.3, from: 0.1, torn: 0, across: [[1, 0.5, 0.12, 0], [1, 0.62, 0.2, 0.35], [1, 0.82, 0.42, 0.85], [1, 0.95, 0.75, 0.5]] };
const DARK: Stroke = { life: 0.42, from: 0, torn: 1, dark: true, across: [[0.02, 0.005, 0.05, 0], [0.02, 0.005, 0.05, 0.85], [0.03, 0.005, 0.08, 0.92], [0.06, 0.01, 0.16, 0.7]] };
const VIOLET: Stroke = { life: 0.36, from: 0.6, torn: 0.8, across: [[0.3, 0.05, 0.9, 0], [0.4, 0.1, 1, 0.2], [0.62, 0.3, 1, 0.8], [0.8, 0.6, 1, 0.3]] };

/** A flat picture that moves, grows and fades for a moment. */
interface Card { mesh: Mesh; time: number; seconds: number; step: (k: number, mesh: Mesh) => void; /** Stays as it is at the end, until whoever asked for it takes it away. */ keep: boolean }
interface Flash { x: number; y: number; z: number; colour: Color3; strength: number; time: number; seconds: number }

export class Effects {
  /** For people who have turned camera shake off, or who ask their computer for less movement: weaker flashes, and nothing that rushes outwards. */
  calm = false;
  private hold = 0;
  private readonly trails: Trail[] = [];
  private readonly cards: Card[] = [];
  /** The light of the fight. One lamp serves for everything, because only a few lamps can be real lights at once. */
  private lamp: LightSource | null = null;
  private readonly rest = { x: 0, y: 0, z: 0, colour: new Color3(1, 0.93, 0.84), strength: 0 };
  private flashing: Flash | null = null;
  private dim = 0;
  private dimTo = 0;
  private dimLeft = 0;
  private disc: Mesh | null = null;

  constructor(private readonly scene: Scene, private readonly air: Atmosphere) {}

  // --- The course of a fight -------------------------------------------------

  /** A fight begins. `lamp` is where its light hangs, so that everybody in it can be made out. */
  begin(lamp: Place, strength: number): void {
    this.end(); Object.assign(this.rest, lamp, { strength });
    this.lamp = this.air.addLight(lamp.x, lamp.y, lamp.z, this.rest.colour.clone(), strength, 13, false);
  }
  /** Takes everything away. Safe to call at any time. */
  end(): void {
    if (this.lamp) this.air.removeLight(this.lamp); this.lamp = null; this.flashing = null; this.hold = 0;
    this.trails.splice(0).forEach((t) => t.dispose()); this.cards.splice(0).forEach((c) => c.mesh.dispose()); this.disc?.dispose(); this.disc = null;
    this.dim = this.dimTo = this.dimLeft = 0; this.air.dimmed = 0;
  }
  /** The share of normal speed at which the figures move just now. */
  get pace(): number { return this.hold > 0 ? HELD : 1; }
  /** Holds the figures for a moment, as a blow lands. */
  land(seconds: number): void { this.hold = Math.max(this.hold, seconds); }

  /** Call every frame, after the figures have moved. */
  update(dt: number): void {
    const moved = dt * this.pace; this.hold = Math.max(0, this.hold - dt);
    for (let i = this.trails.length - 1; i >= 0; i--) if (!this.trails[i].update(moved)) this.trails.splice(i, 1)[0].dispose();
    for (let i = this.cards.length - 1; i >= 0; i--) { const c = this.cards[i]; c.time += dt; const k = Math.min(1, c.time / c.seconds); c.step(k, c.mesh); if (k >= 1) { this.cards.splice(i, 1); if (!c.keep) c.mesh.dispose(); } }
    if (this.dimLeft > 0) { this.dimLeft -= dt; if (this.dimLeft <= 0) this.dimTo = 0; }
    this.dim += (this.dimTo - this.dim) * (1 - Math.exp(-dt * (this.dimTo > this.dim ? 7 : 5))); if (this.dim < 0.002 && !this.dimTo) this.dim = 0;
    this.air.dimmed = this.dim; this.shine(dt);
  }
  /** The lamp of the fight goes to wherever there is a flash, and comes back as the flash fades. */
  private shine(dt: number): void {
    const l = this.lamp, r = this.rest; if (!l) return;
    const f = this.flashing; let k = 0; if (f) { f.time += dt; k = Math.max(0, 1 - f.time / f.seconds); k *= k; if (f.time >= f.seconds) this.flashing = null; }
    l.x = r.x + ((f?.x ?? 0) - r.x) * k; l.y = r.y + ((f?.y ?? 0) - r.y) * k; l.z = r.z + ((f?.z ?? 0) - r.z) * k;
    if (f) Color3.LerpToRef(r.colour, f.colour, Math.min(1, k * 1.6), l.colour); else l.colour.copyFrom(r.colour);
    l.intensity = r.strength * (1 - k) * (1 - this.dim * 0.7) + (f?.strength ?? 0) * k;
  }
  private flash(at: Place, height: number, colour: Color3, strength: number, seconds: number): void { this.flashing = { x: at.x, y: at.y + height, z: at.z, colour, strength: strength * (this.calm ? 0.4 : 1), time: 0, seconds }; }
  /** Darkens the picture. Without `seconds` it stays dark until something changes it. */
  private darken(level: number, seconds = 0): void { this.dimTo = level; this.dimLeft = seconds; }

  // --- Swords ----------------------------------------------------------------

  /** Follows whatever this figure has in its hands for the length of one blow. */
  swing(figure: TransformNode, kind: SwordKind, seconds = 0.6): void {
    const blades = held(figure); if (!blades.length) return;
    const right = blades[blades.length - 1], add = (b: Held, s: Stroke) => this.trails.push(new Trail(this.scene, b.node, b, s, this.paint(s.dark ? 'trail-dark' : 'trail-light', null, Color3.White(), s.dark ? COVER : ADD), seconds));
    if (kind === 'steel') { add(right, STEEL); return; }
    add(right, DARK); add(right, VIOLET); if (kind === 'eclipse' && blades.length > 1) add(blades[0], GOLD);
  }
  /** Steel on armour, light on the dead, or shadow. `from` is where the blow came from: the sparks fly on, away from it. */
  hit(at: Place, height: number, from: { x: number; z: number }, kind: HitKind, heavy = false): void {
    const d = Math.hypot(at.x - from.x, at.z - from.z) || 1, way = { x: (at.x - from.x) / d, z: (at.z - from.z) / d }, spot = this.inView({ x: at.x - way.x * 0.25, y: at.y + height, z: at.z - way.z * 0.25 });
    if (kind === 'steel') { this.sparks(spot, way, heavy ? 46 : 26, new Color4(1, 0.78, 0.45, 1)); this.star(spot, new Color3(1, 0.86, 0.62), heavy ? 0.9 : 0.6, 0.16); this.flash(spot, 0, new Color3(1, 0.8, 0.55), 5, 0.22); }
    else if (kind === 'light') { this.sparks(spot, way, 40, new Color4(1, 0.72, 0.28, 1), 0.15); this.star(spot, SOLARA_COLOUR, 1.1, 0.24); this.flash(spot, 0.2, SOLARA_COLOUR, 14, 0.5); }
    else { this.smoke(spot, 34, 0.9, false); this.air.burst(spot.x, spot.y, spot.z, UMBRA_COLOUR, 36); this.star(spot, new Color3(0.6, 0.28, 1), 0.9, 0.22); this.flash(spot, 0.2, new Color3(0.5, 0.2, 1), 11, 0.45); }
  }
  /** A blow is stopped. The sparks come back at whoever struck. A perfect block rings: a bright circle, and twice the sparks. */
  block(at: Place, height: number, from: { x: number; z: number }, perfect: boolean): void {
    const d = Math.hypot(from.x - at.x, from.z - at.z) || 1, way = { x: (from.x - at.x) / d, z: (from.z - at.z) / d }, spot = this.inView({ x: at.x + way.x * 0.6, y: at.y + height, z: at.z + way.z * 0.6 });
    this.sparks(spot, way, perfect ? 90 : 42, new Color4(1, 0.85, 0.55, 1)); this.star(spot, new Color3(1, 0.92, 0.75), perfect ? 1.5 : 0.8, perfect ? 0.26 : 0.16); this.flash(spot, 0, new Color3(1, 0.86, 0.62), perfect ? 13 : 7, perfect ? 0.4 : 0.25);
    if (perfect && !this.calm) this.circle(spot, new Color3(1, 0.95, 0.82), 0.3, 1.9, 0.3);
  }

  // --- Solara ------------------------------------------------------------------

  /** Kael lifts the Sword of Light: a ring rises round him, with rays standing in it. */
  solara(at: Place): void {
    this.flash(at, 1.1, SOLARA_COLOUR, 16, 1.3); this.rays(at, 7, 0.95); this.air.burst(at.x, at.y + 1, at.z, SOLARA_COLOUR, 26, true);
    for (const late of [0, 0.16]) this.ring(at, late);
  }
  /** The light comes down on somebody, as if a shutter had been opened above them. */
  sunbeam(at: Place, height: number): void {
    const m = this.card('ray', SOLARA_COLOUR, ADD); m.billboardMode = Mesh.BILLBOARDMODE_Y; const tall = height * 2.6; m.position.set(at.x, at.y + tall / 2, at.z);
    this.animate(m, 0.7, (k) => { m.scaling.set(0.5 + k * 0.9, tall, 1); m.visibility = (1 - k) * (1 - k) * 1.2; }); this.rays(at, 5, 0.6); this.flash(at, 1.4, SOLARA_COLOUR, 18, 0.7);
  }
  /** The Dawn Shield, for as long as a blow takes to break on it. */
  shield(at: Place, height: number, facing: { x: number; z: number }): void {
    const spot = { x: at.x + facing.x * 0.7, y: at.y + height, z: at.z + facing.z * 0.7 }; this.circle(spot, SOLARA_COLOUR, 1.5, 1.9, 0.5); this.star(spot, SOLARA_COLOUR, 1.2, 0.3); this.flash(spot, 0, SOLARA_COLOUR, 13, 0.5); this.sparks(spot, facing, 40, new Color4(1, 0.75, 0.3, 1), 0.2);
  }
  private ring(at: Place, late: number): void {
    const m = this.card('ring', SOLARA_COLOUR, ADD); m.rotation.x = Math.PI / 2; m.visibility = 0;
    this.animate(m, 1.05 + late, (k) => { const t = Math.max(0, (k * (1.05 + late) - late) / 1.05), up = 1 - (1 - t) * (1 - t); m.position.set(at.x, at.y + 0.06 + up * 1.9, at.z); m.scaling.setAll(2.5 - up * 0.9); m.visibility = t === 0 ? 0 : Math.min(1, t * 8) * (1 - t); });
  }
  private rays(at: Place, count: number, seconds: number): void {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + Math.random() * 0.5, m = this.card('ray', SOLARA_COLOUR, ADD), tall = 1.5 + Math.random() * 1.5, wide = 0.1 + Math.random() * 0.16; m.billboardMode = Mesh.BILLBOARDMODE_Y;
      this.animate(m, seconds * (0.75 + Math.random() * 0.25), (k) => { m.position.set(at.x + Math.sin(a) * 0.85, at.y + tall * 0.5, at.z + Math.cos(a) * 0.85); m.scaling.set(wide, tall, 1); m.visibility = Math.min(1, k * 7) * (1 - k) * 0.6; });
    }
  }

  // --- Umbra -------------------------------------------------------------------

  /** Umbra breathes in: smoke is drawn to the sword from all round, and the light goes with it. */
  umbra(at: Place, level = 0.34): void { this.smoke({ x: at.x, y: at.y + 1.1, z: at.z }, 70, 1.7, true); this.darken(level, 0.75); this.flash(at, 1.1, new Color3(0.42, 0.14, 1), 3.5, 0.8); }
  /** Smoke with a violet edge. `inwards` it gathers at a point; otherwise it is thrown out from there. */
  private smoke(at: Place, count: number, radius: number, inwards: boolean): void {
    for (const edge of [false, true]) {
      const p = new ParticleSystem('umbra-smoke', count, this.scene), n = edge ? Math.round(count * 0.6) : count, life = inwards ? 0.5 : 0.7; p.particleTexture = this.picture('wisp'); p.emitter = new Vector3(at.x, at.y, at.z);
      const c = edge ? new Color4(0.42, 0.14, 1, 0.5) : new Color4(0.015, 0.005, 0.035, 0.85); p.color1 = c; p.color2 = c; p.colorDead = new Color4(c.r, c.g, c.b, 0); p.blendMode = edge ? ParticleSystem.BLENDMODE_ADD : ParticleSystem.BLENDMODE_STANDARD;
      p.minSize = edge ? 0.1 : 0.25; p.maxSize = edge ? 0.3 : 0.65; p.minLifeTime = life * 0.6; p.maxLifeTime = life; p.minAngularSpeed = -4; p.maxAngularSpeed = 4; p.minInitialRotation = 0; p.maxInitialRotation = 6.3; p.minEmitPower = 1; p.maxEmitPower = 1; p.updateSpeed = 1 / 60; p.manualEmitCount = n; p.targetStopDuration = 1.2; p.disposeOnStop = true;
      if (inwards) p.addSizeGradient(0, edge ? 0.3 : 0.7), p.addSizeGradient(1, 0.06);
      const out = new Vector3();
      p.startPositionFunction = (_w, to) => { const a = Math.random() * 6.283, h = Math.random() * 1.6 - 0.8, r = Math.sqrt(1 - h * h * 0.6) * radius * (0.7 + Math.random() * 0.3); out.set(Math.cos(a) * r, h * radius * 0.8, Math.sin(a) * r); const k = inwards ? 1 : 0.12; to.set(at.x + out.x * k, at.y + out.y * k, at.z + out.z * k); };
      // Drawn in, each wisp reaches the middle just as it ends. It curls a little on the way.
      p.startDirectionFunction = (_w, to) => { const s = inwards ? -1 / life : 1.3 / life; to.set(out.x * s + out.z * 0.7, out.y * s, out.z * s - out.x * 0.7); };
      p.onDisposeObservable.addOnce(() => { p.particleTexture = null; }); p.start();
    }
  }

  // --- Eclipse -------------------------------------------------------------------

  /** The day goes out, and a black disc with a bright rim stands behind whoever is about to be struck. It stays until `eclipseEnds`. */
  eclipse(kael: Place, target: Place, height: number, forward: { x: number; z: number }): void {
    this.darken(0.62); this.flash(kael, 1.2, new Color3(1, 0.8, 0.6), 6, 1.4); this.smoke({ x: kael.x, y: kael.y + 1.2, z: kael.z }, 60, 1.9, true); this.ring(kael, 0);
    this.disc?.dispose(); const m = this.disc = this.card('corona', Color3.White(), COVER), size = Math.min(3.4, height * 1.75); m.billboardMode = Mesh.BILLBOARDMODE_ALL; m.position.set(target.x + forward.x * 0.5, target.y + height * 1.02, target.z + forward.z * 0.5); m.visibility = 0;
    this.animate(m, 0.65, (k) => { const e = 1 - (1 - k) ** 3; m.scaling.setAll(size * (this.calm ? 1 : 0.7 + e * 0.3)); m.visibility = e; }, true);
  }
  /** Both of them at once. The light comes back, and everybody who is standing is caught in it. */
  eclipseEnds(hit: { at: Place; height: number }[]): void {
    this.darken(0); const d = this.disc; this.disc = null;
    if (d) { const from = d.scaling.x; this.animate(d, 0.45, (k) => { if (!this.calm) d.scaling.setAll(from * (1 + k * 0.6)); d.visibility = (1 - k) * (1 - k); }); }
    hit.forEach(({ at, height }, i) => {
      const spot = { x: at.x, y: at.y + height * 0.65, z: at.z }; this.smoke(spot, i ? 24 : 44, 1.2, false); this.star(spot, SOLARA_COLOUR, i ? 1.3 : 2.4, 0.4); this.rays(at, i ? 3 : 7, 0.8);
      this.air.burst(at.x, at.y + 1.2, at.z, SOLARA_COLOUR, i ? 30 : 60); this.air.burst(at.x, at.y + 1, at.z, UMBRA_COLOUR, i ? 30 : 60);
      if (i === 0) { this.flash(at, 1.6, new Color3(1, 0.8, 0.62), 26, 0.9); if (!this.calm) { this.circle(spot, SOLARA_COLOUR, 0.5, 4.6, 0.5); this.circle(spot, new Color3(0.55, 0.22, 1), 0.3, 3.4, 0.6); } }
    });
  }

  /** Whoever strikes often stands between the blow and the camera. This brings a place a little way towards the camera, so that the blow can be seen. */
  private inView(at: Place): Place {
    const eye = this.scene.activeCamera?.globalPosition; if (!eye) return at;
    const d = Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) || 1, k = Math.min(0.6, d * 0.3) / d; return { x: at.x + (eye.x - at.x) * k, y: at.y + (eye.y - at.y) * k, z: at.z + (eye.z - at.z) * k };
  }

  // --- Small parts ---------------------------------------------------------------

  /** Sparks are streaks: each one is drawn out along the way it flies, and falls. */
  private sparks(at: Place, way: { x: number; z: number }, count: number, colour: Color4, fall = 1): void {
    const p = new ParticleSystem('sparks', count, this.scene); p.particleTexture = this.picture('spark'); p.emitter = new Vector3(at.x, at.y, at.z); p.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    p.minEmitBox = new Vector3(-0.05, -0.08, -0.05); p.maxEmitBox = new Vector3(0.05, 0.08, 0.05); p.color1 = colour; p.color2 = new Color4(colour.r, colour.g * 0.7, colour.b * 0.4, 1); p.colorDead = new Color4(colour.r * 0.6, colour.g * 0.2, 0, 0);
    p.minSize = 0.025; p.maxSize = 0.05; p.minScaleY = 2; p.maxScaleY = 6; p.minLifeTime = 0.16; p.maxLifeTime = 0.5; p.manualEmitCount = count; p.updateSpeed = 1 / 60; p.targetStopDuration = 0.8; p.disposeOnStop = true; p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.direction1 = new Vector3(way.x - 0.9, -0.25, way.z - 0.9); p.direction2 = new Vector3(way.x + 0.9, 1.25, way.z + 0.9); p.minEmitPower = 1.4; p.maxEmitPower = 5; p.gravity = new Vector3(0, -9 * fall, 0);
    p.onDisposeObservable.addOnce(() => { p.particleTexture = null; }); p.start();
  }
  /** A star of light, for the instant in which something is struck. */
  private star(at: Place, colour: Color3, size: number, seconds: number): void {
    const m = this.card('star', colour, ADD), turn = Math.random() * 3; m.billboardMode = Mesh.BILLBOARDMODE_ALL; m.position.set(at.x, at.y, at.z); m.rotation.z = turn;
    this.animate(m, seconds, (k) => { m.scaling.setAll(size * (0.65 + k * 0.5)); m.visibility = (1 - k) * (this.calm ? 0.5 : 1); });
  }
  /** A thin circle that opens towards the camera. */
  private circle(at: Place, colour: Color3, from: number, to: number, seconds: number): void {
    const m = this.card('ring', colour, ADD); m.billboardMode = Mesh.BILLBOARDMODE_ALL; m.position.set(at.x, at.y, at.z);
    this.animate(m, seconds, (k) => { const e = 1 - (1 - k) * (1 - k); m.scaling.setAll(from + (to - from) * e); m.visibility = (1 - k) * 0.9; });
  }
  private card(picture: PictureName, colour: Color3, mode: number): Mesh {
    const m = CreatePlane(`fight-${picture}`, { size: 1 }, this.scene); m.material = this.paint(`fight-${picture}-${colour.toHexString()}`, picture, colour, mode); m.isPickable = false; m.applyFog = false; m.alphaIndex = mode === ADD ? 30 : 5; return m;
  }
  private animate(mesh: Mesh, seconds: number, step: (k: number, mesh: Mesh) => void, keep = false): void {
    const i = this.cards.findIndex((c) => c.mesh === mesh); if (i >= 0) this.cards.splice(i, 1);
    step(0, mesh); this.cards.push({ mesh, time: 0, seconds, step, keep });
  }

  /** Paint that gives its own light. The same one is used again for the same picture and colour. */
  private paint(name: string, picture: PictureName | null, colour: Color3, mode: number): StandardMaterial {
    const old = this.scene.getMaterialByName(name) as StandardMaterial | null; if (old) return old;
    const m = new StandardMaterial(name, this.scene); m.disableLighting = true; m.emissiveColor = colour.clone(); m.specularColor = Color3.Black(); m.backFaceCulling = false; m.alphaMode = mode; m.disableDepthWrite = true; m.fogEnabled = false;
    if (picture) { m.diffuseTexture = this.picture(picture); m.useAlphaFromDiffuseTexture = true; } m.transparencyMode = Material.MATERIAL_ALPHABLEND; return m;
  }
  private readonly pictures = new Map<PictureName, DynamicTexture>();
  private picture(name: PictureName): DynamicTexture {
    const old = this.pictures.get(name); if (old) return old;
    const size = name === 'corona' ? 512 : 256, t = new DynamicTexture(`fight:${name}`, size, this.scene, true), c = t.getContext() as unknown as CanvasRenderingContext2D; c.clearRect(0, 0, size, size); DRAW[name](c, size); t.hasAlpha = true; t.update(); this.pictures.set(name, t); return t;
  }
}

interface Held { node: TransformNode; foot: number; tip: number }
/** What a figure strikes with: a node that points along the weapon, and where the weapon begins and ends. The right hand comes last. */
export function held(figure: TransformNode): Held[] {
  const found: Held[] = [];
  for (const m of figure.getChildMeshes(false) as AbstractMesh[]) if (m.name === 'blade' && m.isEnabled()) found.push({ node: m.parent as TransformNode, foot: 0.05, tip: m.getBoundingInfo().boundingBox.maximum.z });
  const side = (h: Held) => { for (let n = h.node as TransformNode | null; n; n = n.parent as TransformNode | null) if (n.name === 'handL' || n.name === 'handR') return n.name === 'handR' ? 1 : 0; return 0; };
  if (found.length) return found.sort((a, b) => side(a) - side(b));
  // A hammer, a spear or a bare hand. Those have no blade to measure, so take the part that does the work.
  const hand = figure.getDescendants(false).find((n) => n.name === 'handR') as TransformNode | undefined; if (!hand) return [];
  return [hand.getDescendants(false).some((n) => n.name === 'spear') ? { node: hand, foot: 0.7, tip: 1.2 } : { node: hand, foot: 0.1, tip: 0.45 }];
}

type PictureName = 'ring' | 'ray' | 'star' | 'wisp' | 'spark' | 'corona';
type Draw = (c: CanvasRenderingContext2D, s: number) => void;
const glow = (c: CanvasRenderingContext2D, s: number, stops: [at: number, colour: string][], inner = 0) => { const g = c.createRadialGradient(s / 2, s / 2, inner * s / 2, s / 2, s / 2, s / 2); stops.forEach(([at, colour]) => g.addColorStop(at, colour)); c.fillStyle = g; c.fillRect(0, 0, s, s); };
/** The pictures on the cards, drawn by the game itself. White takes the colour of the paint. */
const DRAW: Record<PictureName, Draw> = {
  ring: (c, s) => glow(c, s, [[0, 'rgba(255,255,255,0)'], [0.72, 'rgba(255,255,255,0)'], [0.88, 'rgba(255,255,255,.35)'], [0.93, 'rgba(255,255,255,1)'], [0.96, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]),
  ray: (c, s) => {
    const image = c.createImageData(s, s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const a = Math.abs(x / s * 2 - 1), up = y / s, v = Math.exp(-a * a * 9) * Math.min(1, up * 2.2) * Math.min(1, (1 - up) * 9), i = (y * s + x) * 4; image.data[i] = image.data[i + 1] = image.data[i + 2] = 255; image.data[i + 3] = 255 * v * Math.max(0, 1 - a ** 4); }
    c.putImageData(image, 0, 0);
  },
  star: (c, s) => {
    const image = c.createImageData(s, s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const u = x / s * 2 - 1, v = y / s * 2 - 1, r = Math.hypot(u, v), p = (u + v) * 0.707, q = (u - v) * 0.707, arm = (a: number, b: number, w: number) => Math.exp(-(b * b) / w) * Math.max(0, 1 - Math.abs(a)) ** 2, i = (y * s + x) * 4;
      const light = Math.exp(-r * r * 22) + arm(u, v, 0.0012) * 0.9 + arm(v, u, 0.0012) * 0.9 + arm(p * 1.7, q, 0.0009) * 0.6 + arm(q * 1.7, p, 0.0009) * 0.6; image.data[i] = image.data[i + 1] = image.data[i + 2] = 255; image.data[i + 3] = 255 * Math.min(1, light) * Math.max(0, 1 - r ** 6);
    }
    c.putImageData(image, 0, 0);
  },
  wisp: (c, s) => { for (let i = 0; i < 22; i++) { const a = i * 0.42, r = s * (0.05 + i * 0.0125), x = s / 2 + Math.cos(a) * r, y = s / 2 + Math.sin(a) * r, w = s * (0.17 - i * 0.004), g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); } },
  spark: (c, s) => glow(c, s, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]),
  // The moon before the sun: black in the middle, a hard bright rim, gold on one side and violet on the other, and streamers.
  corona: (c, s) => {
    const image = c.createImageData(s, s), disc = 0.42; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const u = x / s * 2 - 1, v = y / s * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u), i = (y * s + x) * 4, side = 0.5 + 0.5 * Math.cos(a), out = Math.max(0, r - disc);
      const stream = 0.72 + 0.28 * Math.sin(a * 7 + 1) * Math.sin(a * 3 - 0.6), light = Math.exp(-out * 34) + Math.exp(-out * 6.5) * 0.62 * stream, inside = Math.max(0, Math.min(1, (disc - r) * s / 3)), edge = Math.max(0, 1 - Math.max(0, (r - 0.7) / 0.3)), white = Math.exp(-out * 40), k = 1 - inside;
      const mix = (gold: number, violet: number) => 255 * (white + (1 - white) * (violet + (gold - violet) * side)) * k;
      image.data[i] = mix(1, 0.5); image.data[i + 1] = mix(0.72, 0.22); image.data[i + 2] = mix(0.34, 1); image.data[i + 3] = 255 * Math.max(inside, Math.min(1, light) * edge);
    }
    c.putImageData(image, 0, 0);
  },
};
