/**
 * Light, sky, fog, fire and camera effects: everything that creates mood rather than shape.
 *
 * Lighting budget: each light a surface receives costs time for every pixel. There are far more torches than we could
 * afford, so only four real "flame lights" exist. They move to whichever flames are nearest to Kael, fading out and in.
 */
import {
  CascadedShadowGenerator, Color3, Color4, ColorCurves, CreatePlane, CreateSphere, CubeTexture, DefaultRenderingPipeline, DirectionalLight, DynamicTexture, HemisphericLight,
  ImageProcessingConfiguration, Light, Mesh, ParticleSystem, PBRMaterial, PointLight, Scene, SSAO2RenderingPipeline, TransformNode, Vector3,
  type AbstractMesh, type Camera, type InstancedMesh, type ShaderMaterial,
} from '@babylonjs/core';
import { asset } from '../game/Assets';
import { lookAt, mix, moonAt, sunAt, type Climate, type Look, type Rgb } from './DayNight';
import { Detail } from './Detail';
import { MOODS, PLAIN, type Mood, type Tone } from './Mood';
import { clamp, lerp } from './Noise';
import { Precipitation } from './Precipitation';
import { flameMaterial, installMist, outside, PHOTO_SUN, skyMaterial, tellMist, towards, WindPlugin } from './Shaders';
import { Weather } from './Weather';

export type Quality = 'low' | 'medium' | 'high';
/** Everything about the picture that can be made cheaper. The three qualities are ready-made ones, and AutoQuality.ts has steps between them. */
export interface Picture {
  /** Which effects there are: smooth edges, darkened corners, glow. */
  base: Quality;
  /** Dots along each side, as a share of the most that this quality uses. */
  sharp: number;
  shadows: 'none' | 'light' | 'full';
  /** How far away people still have all their detail, as a share of the full distance. */
  crowd: number;
}
const PICTURES: Record<Quality, Picture> = { low: { base: 'low', sharp: 1, shadows: 'none', crowd: 0.45 }, medium: { base: 'medium', sharp: 1, shadows: 'light', crowd: 0.7 }, high: { base: 'high', sharp: 1, shadows: 'full', crowd: 1 } };

export interface LightSource {
  x: number; y: number; z: number;
  colour: Color3; intensity: number; range: number;
  flicker: boolean; enabled: boolean;
}

/** The look underground, where no weather reaches: first the tunnels, then the Sanctuary. The surface comes from DayNight.ts. */
const DEEP: Look[] = [
  { ...lookAt(19, 'village'), sky: 0.65, skyColour: [0.55, 0.50, 0.50], groundColour: [0.28, 0.20, 0.15], around: 0.1, sun: 0, fog: 0.022, fogColour: [0.010, 0.008, 0.007], exposure: 1.7, aroundTint: [1, 1, 1], glow: 0 },
  { ...lookAt(19, 'village'), sky: 1.15, skyColour: [0.42, 0.45, 0.66], groundColour: [0.24, 0.17, 0.28], around: 0.16, sun: 0, fog: 0.014, fogColour: [0.010, 0.010, 0.024], exposure: 1.7, aroundTint: [1, 1, 1], glow: 0 },
];
/** The title screen always shows the sunset. */
const TITLE_HOUR = 19;
const POOL = 4;

/** The colour of oil lamps, on what faces up and on what faces down. */
const OILLIGHT = new Color3(1, 0.72, 0.42), OILLIGHT_LOW = new Color3(0.42, 0.28, 0.16);

export class Atmosphere {
  readonly sun: DirectionalLight;
  readonly sources: LightSource[] = [];
  private readonly sky: HemisphericLight;
  private readonly dome: Mesh;
  private readonly pool: { light: PointLight; source: LightSource | null; level: number }[] = [];
  private shadows: CascadedShadowGenerator | null = null;
  private readonly casters: AbstractMesh[] = [];
  private pipeline: DefaultRenderingPipeline | null = null;
  private readonly ash: ParticleSystem;
  readonly weather = new Weather();
  readonly falling: Precipitation;
  /** How strongly the sun shines here and now, from 0 to 1. The shafts of light in the chapel follow it. */
  sunshine = 1;
  private readonly follow: TransformNode;
  private flame: Mesh | null = null;
  private flameLook: ShaderMaterial | null = null;
  private occlusion: SSAO2RenderingPipeline | null = null;
  private readonly embers: ParticleSystem;
  private readonly flames: { node: InstancedMesh; seed: number; size: number; light: LightSource | null }[] = [];
  private readonly smokes: { system: ParticleSystem; x: number; z: number }[] = [];
  private time = 0;
  private depth = 0;

  constructor(private readonly scene: Scene, private readonly camera: Camera) {
    installMist(); scene.fogMode = Scene.FOGMODE_EXP2;
    // The photographed sky also lights the world: every surface receives light, and shows reflections, from all directions.
    scene.environmentTexture = CubeTexture.CreateFromPrefilteredData(asset('sky/dusk.env'), scene); this.skyLook = skyMaterial(scene);
    this.sky = new HemisphericLight('sky-light', new Vector3(0, 1, 0), scene);
    this.sky.specular = new Color3(0.25, 0.25, 0.28);
    this.sun = new DirectionalLight('sun', towards(326, 19).scale(-1), scene);
    this.sun.diffuse = new Color3(1, 0.60, 0.33); this.sun.specular = this.sun.diffuse;
    for (let i = 0; i < POOL; i++) {
      const light = new PointLight(`flame-light-${i}`, Vector3.Zero(), scene);
      light.falloffType = Light.FALLOFF_STANDARD; light.intensity = 0;
      this.pool.push({ light, source: null, level: 0 });
    }
    this.falling = new Precipitation(scene, camera);
    this.dome = this.buildSky();
    this.follow = new TransformNode('ash-follow', scene);
    this.ash = this.buildAsh(); this.embers = this.buildEmbers();
    this.shine();
  }

  // --- Sky -----------------------------------------------------------------

  private readonly skyLook: ShaderMaterial;
  private buildSky(): Mesh {
    const dome = CreateSphere('sky', { diameter: 800, segments: 24 }, this.scene);
    dome.material = this.skyLook; dome.infiniteDistance = true; dome.applyFog = false; dome.isPickable = false; dome.alwaysSelectAsActiveMesh = true;
    return dome;
  }

  /** Says where we are. Ash and sparks belong to the burned village. */
  setClimate(climate: Climate): void {
    this.skyLook.setFloat('cold', climate === 'mountain' ? 1 : 0);
    if (climate !== 'village') { this.ash.stop(); this.embers.stop(); } else { this.ash.start(); this.embers.start(); }
    this.shine();
  }

  // --- Fire, smoke and ash -------------------------------------------------

  addLight(x: number, y: number, z: number, colour: Color3, intensity: number, range: number, flicker = true): LightSource {
    const s: LightSource = { x, y, z, colour, intensity, range, flicker, enabled: true };
    this.sources.push(s);
    return s;
  }

  removeLight(s: LightSource): void { const i = this.sources.indexOf(s); if (i >= 0) this.sources.splice(i, 1); }

  /** A flame that is drawn as a flickering card facing the camera, plus a light source. */
  addFlame(x: number, y: number, z: number, size: number, parent: TransformNode | null, lit = true): { light: LightSource | null; mesh: InstancedMesh } {
    if (!this.flame) {
      const m = this.flameLook = flameMaterial(this.scene);
      this.flame = CreatePlane('flame', { size: 1 }, this.scene);
      this.flame.material = m; this.flame.isVisible = false; this.flame.isPickable = false;
    }
    const node = this.flame.createInstance('flame-card');
    node.position.set(x, y + size * 0.4, z); node.billboardMode = Mesh.BILLBOARDMODE_Y; node.parent = parent; node.isPickable = false;
    const light = lit ? this.addLight(x, y + 0.35, z, new Color3(1, 0.55, 0.24), 7 * Math.min(1.6, 0.7 + size * 0.7), 9 + size * 3) : null;
    this.flames.push({ node, seed: this.flames.length * 1.7, size, light }); return { light, mesh: node };
  }

  removeFlame(f: { light: LightSource | null; mesh: InstancedMesh }): void {
    const i = this.flames.findIndex((x) => x.node === f.mesh); if (i >= 0) this.flames.splice(i, 1);
    const k = f.light ? this.sources.indexOf(f.light) : -1; if (k >= 0) this.sources.splice(k, 1);
    f.mesh.dispose();
  }

  private puff: DynamicTexture | null = null;
  private puffTexture(): DynamicTexture {
    if (this.puff) return this.puff;
    const t = new DynamicTexture('puff', 128, this.scene, true), c = t.getContext() as unknown as CanvasRenderingContext2D;
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 26) * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, g = c.createRadialGradient(x, y, 0, x, y, 28);
      g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }
    t.update(); t.hasAlpha = true;
    return (this.puff = t);
  }

  addSmoke(x: number, y: number, z: number, size = 1): void {
    const p = new ParticleSystem('smoke', 46, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = new Vector3(x, y, z);
    p.minEmitBox = new Vector3(-0.5 * size, 0, -0.5 * size); p.maxEmitBox = new Vector3(0.5 * size, 0.2, 0.5 * size);
    p.color1 = new Color4(0.16, 0.145, 0.14, 0.34); p.color2 = new Color4(0.25, 0.22, 0.20, 0.24); p.colorDead = new Color4(0.36, 0.33, 0.3, 0);
    p.minSize = 0.9 * size; p.maxSize = 1.7 * size; p.addSizeGradient(0, 0.7 * size); p.addSizeGradient(1, 4.2 * size);
    p.minLifeTime = 5; p.maxLifeTime = 9; p.emitRate = 5; p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    p.direction1 = new Vector3(0.25, 1.1, 0.1); p.direction2 = new Vector3(0.6, 1.5, 0.35); p.minEmitPower = 0.6; p.maxEmitPower = 1; p.updateSpeed = 1 / 60;
    p.minAngularSpeed = -0.2; p.maxAngularSpeed = 0.2; p.gravity = new Vector3(0.05, 0.02, 0.02); p.preWarmCycles = 300; p.preWarmStepOffset = 2;
    this.smokes.push({ system: p, x, z });
  }

  private buildAsh(): ParticleSystem {
    const p = new ParticleSystem('ash', 320, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = this.follow as unknown as AbstractMesh;
    p.minEmitBox = new Vector3(-14, -1, -14); p.maxEmitBox = new Vector3(14, 8, 14);
    p.color1 = new Color4(0.75, 0.72, 0.68, 0.9); p.color2 = new Color4(0.45, 0.42, 0.4, 0.9); p.colorDead = new Color4(0.5, 0.5, 0.5, 0);
    p.minSize = 0.025; p.maxSize = 0.07; p.minLifeTime = 5; p.maxLifeTime = 10; p.emitRate = 40; p.updateSpeed = 1 / 60;
    p.direction1 = new Vector3(-0.3, -0.35, -0.2); p.direction2 = new Vector3(0.6, -0.1, 0.5); p.gravity = Vector3.Zero(); p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    p.start();
    return p;
  }

  /** Sparks still drifting up from the ruins. */
  private buildEmbers(): ParticleSystem {
    const p = new ParticleSystem('embers', 90, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = this.follow as unknown as AbstractMesh; p.minEmitBox = new Vector3(-13, 0, -13); p.maxEmitBox = new Vector3(13, 2.5, 13);
    p.color1 = new Color4(3.2, 1.1, 0.25, 1); p.color2 = new Color4(2.2, 0.6, 0.1, 1); p.colorDead = new Color4(0.4, 0.04, 0, 0);
    p.minSize = 0.018; p.maxSize = 0.045; p.minLifeTime = 2.5; p.maxLifeTime = 6; p.emitRate = 13; p.updateSpeed = 1 / 60; p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.direction1 = new Vector3(0.1, 0.3, -0.2); p.direction2 = new Vector3(0.9, 1.1, 0.5); p.gravity = Vector3.Zero(); p.noiseStrength = new Vector3(1, 0.5, 1); p.start();
    return p;
  }

  /** A short burst of light or shadow for sword magic. Small on purpose. `size` makes it larger and slower to fade. */
  burst(x: number, y: number, z: number, colour: Color3, count = 40, rising = false, size = 1): void {
    const p = new ParticleSystem('burst', count, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = new Vector3(x, y, z);
    const spread = rising ? 0.5 : 0.15;
    p.minEmitBox = new Vector3(-spread, rising ? -1 : -0.15, -spread); p.maxEmitBox = new Vector3(spread, 0.3, spread);
    const c = new Color4(colour.r, colour.g, colour.b, 0.9);
    p.color1 = c; p.color2 = new Color4(colour.r * 0.6, colour.g * 0.6, colour.b * 0.6, 0.8); p.colorDead = new Color4(colour.r * 0.3, colour.g * 0.3, colour.b * 0.3, 0);
    p.minSize = 0.05 * size; p.maxSize = 0.2 * size; p.minLifeTime = 0.35 * size; p.maxLifeTime = 0.9 * size; p.manualEmitCount = count; p.updateSpeed = 1 / 60; p.targetStopDuration = 1.2; p.disposeOnStop = true;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.direction1 = rising ? new Vector3(-0.2, 1, -0.2) : new Vector3(-1, -0.6, -1); p.direction2 = rising ? new Vector3(0.2, 2.4, 0.2) : new Vector3(1, 1.4, 1);
    p.minEmitPower = 0.8; p.maxEmitPower = 2.6; p.disposeOnStop = true;
    // Keep the shared texture alive when this system is removed.
    p.onDisposeObservable.addOnce(() => { p.particleTexture = null; });
    p.start();
  }

  /** Stone dust: heavy puffs that roll outwards along the ground and thin out. */
  dust(x: number, y: number, z: number, radius: number, count: number): void {
    const p = new ParticleSystem('dust', count, this.scene); p.particleTexture = this.puffTexture(); p.emitter = new Vector3(x, y + 0.25, z);
    p.minEmitBox = new Vector3(-radius, 0, -radius); p.maxEmitBox = new Vector3(radius, 0.9, radius);
    p.color1 = new Color4(0.50, 0.46, 0.48, 0.95); p.color2 = new Color4(0.36, 0.34, 0.38, 0.8); p.colorDead = new Color4(0.3, 0.28, 0.32, 0);
    p.minSize = 1; p.maxSize = 1.5; p.addSizeGradient(0, 0.7); p.addSizeGradient(1, 3); p.minLifeTime = 1.6; p.maxLifeTime = 3.6; p.manualEmitCount = count; p.updateSpeed = 1 / 60; p.targetStopDuration = 4; p.disposeOnStop = true;
    p.direction1 = new Vector3(-1, 0.05, -1); p.direction2 = new Vector3(1, 0.6, 1); p.minEmitPower = 0.3; p.maxEmitPower = 1; p.minAngularSpeed = -0.4; p.maxAngularSpeed = 0.4; p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    p.onDisposeObservable.addOnce(() => { p.particleTexture = null; }); p.start();
  }
  /** Sparks left behind by something that moves. Move `at` to move the source, and call stop() at the end. */
  trail(at: Vector3, colour: Color3): ParticleSystem {
    const p = new ParticleSystem('trail', 260, this.scene); p.particleTexture = this.puffTexture(); p.emitter = at;
    p.minEmitBox = new Vector3(-0.04, -0.04, -0.04); p.maxEmitBox = new Vector3(0.04, 0.04, 0.04);
    p.color1 = new Color4(colour.r * 2, colour.g * 2, colour.b * 2, 1); p.color2 = new Color4(colour.r, colour.g, colour.b, 0.9); p.colorDead = new Color4(colour.r * 0.3, colour.g * 0.3, colour.b * 0.3, 0);
    p.minSize = 0.04; p.maxSize = 0.15; p.minLifeTime = 0.4; p.maxLifeTime = 1.3; p.emitRate = 130; p.updateSpeed = 1 / 60; p.blendMode = ParticleSystem.BLENDMODE_ADD; p.disposeOnStop = true;
    p.direction1 = new Vector3(-0.25, -0.3, -0.25); p.direction2 = new Vector3(0.25, 0.25, 0.25); p.onDisposeObservable.addOnce(() => { p.particleTexture = null; }); p.start();
    return p;
  }

  // --- Shadows and post-processing -----------------------------------------

  castShadow(meshes: AbstractMesh[]): void { this.casters.push(...meshes); meshes.forEach((m) => this.shadows?.addShadowCaster(m, false)); }
  removeCasters(meshes: AbstractMesh[]): void {
    const gone = new Set(meshes);
    for (let i = this.casters.length - 1; i >= 0; i--) if (gone.has(this.casters[i])) this.casters.splice(i, 1);
    meshes.forEach((m) => this.shadows?.removeShadowCaster(m, false));
  }

  /** The lights and smokes that there are now. */
  get lit(): [lights: LightSource[], smokes: { system: ParticleSystem }[]] { return [[...this.sources], [...this.smokes]]; }
  /** A place has been taken down: forgets its flames, its shadows, and these lights and smokes. */
  leave([lights, smokes]: Atmosphere['lit']): void {
    const drop = <T>(list: T[], gone: (t: T) => boolean) => { for (let i = list.length - 1; i >= 0; i--) if (gone(list[i])) list.splice(i, 1); };
    const old = new Set(lights), systems = new Set(smokes.map((s) => s.system));
    for (const f of this.flames) if (f.light && f.node.isDisposed()) old.add(f.light);
    drop(this.flames, (f) => f.node.isDisposed()); drop(this.sources, (s) => old.has(s)); drop(this.smokes, (s) => systems.has(s.system)); systems.forEach((s) => s.dispose(false)); // Every smoke shares one picture.
    this.removeCasters(this.casters.filter((m) => m.isDisposed()));
  }

  setQuality(q: Quality): void { this.setPicture(PICTURES[q]); }
  private picture: Picture | null = null;
  /** Changes only what is different, so that a small step does not make the game stop to rebuild everything. */
  setPicture(p: Picture): void {
    const old = this.picture, ratio = window.devicePixelRatio || 1, most = p.base === 'high' ? Math.min(ratio, 1.5) : p.base === 'medium' ? 1 : 1 / 1.4; this.picture = { ...p };
    this.scene.getEngine().setHardwareScalingLevel(1 / (most * p.sharp)); Detail.of(this.scene).share = p.crowd;
    if (old?.shadows !== p.shadows) this.buildShadows(p.shadows);
    if (old?.base !== p.base) this.buildEffects(p.base);
    this.shine();
  }
  private buildShadows(kind: Picture['shadows']): void {
    this.shadows?.dispose(); this.shadows = null; if (kind === 'none') return;
    const full = kind === 'full', s = new CascadedShadowGenerator(full ? 2048 : 1024, this.sun);
    s.numCascades = full ? 3 : 2; s.lambda = 0.8; s.shadowMaxZ = full ? 75 : 50; s.stabilizeCascades = true; s.cascadeBlendPercentage = 0.08;
    s.bias = 0.012; s.normalBias = 0.02; s.depthClamp = true; s.transparencyShadow = false;
    s.usePercentageCloserFiltering = true; s.filteringQuality = full ? CascadedShadowGenerator.QUALITY_HIGH : CascadedShadowGenerator.QUALITY_MEDIUM;
    s.autoCalcDepthBounds = false;
    this.casters.forEach((m) => s.addShadowCaster(m, false));
    Detail.of(this.scene).lightenShadows(s); this.shadows = s;
  }
  private buildEffects(q: Quality): void {
    this.pipeline?.dispose(); this.pipeline = null; this.occlusion?.dispose(); this.occlusion = null;
    if (q === 'high') {
      // Ambient occlusion: darkens corners and the places where things touch, which the sky's light cannot reach.
      const o = new SSAO2RenderingPipeline('corners', this.scene, { ssaoRatio: 0.5, blurRatio: 1 }, [this.camera], true);
      o.radius = 1.4; o.totalStrength = 1.05; o.base = 0.05; o.samples = 12; o.maxZ = 60; o.minZAspect = 0.4; o.expensiveBlur = true;
      this.occlusion = o;
    }
    const p = new DefaultRenderingPipeline('look', true, this.scene, [this.camera]);
    p.fxaaEnabled = q !== 'low'; p.samples = q === 'high' ? 4 : 1; p.sharpenEnabled = q !== 'low'; p.sharpen.edgeAmount = 0.22; p.sharpen.colorAmount = 1;
    p.bloomEnabled = q !== 'low'; p.bloomThreshold = 0.9; p.bloomWeight = 0.38; p.bloomKernel = 84; p.bloomScale = 0.5;
    const image = p.imageProcessing;
    image.toneMappingEnabled = true; image.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    image.contrast = 1.22;
    // Colour grading, as in film: cool shadows against warm highlights.
    const grade = new ColorCurves(); grade.shadowsHue = 225; grade.shadowsDensity = 38; grade.highlightsHue = 32; grade.highlightsDensity = 20; grade.globalSaturation = 4; image.colorCurves = grade; image.colorCurvesEnabled = true;
    image.vignetteEnabled = true; image.vignetteWeight = 1.5; image.vignetteStretch = 0.4; image.vignetteColor = new Color4(0.02, 0.01, 0.01, 0);
    image.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    p.grainEnabled = q === 'high'; p.grain.intensity = 5; p.grain.animated = true;
    this.pipeline = p; this.grade();
  }

  // --- Every frame ---------------------------------------------------------

  private readonly toSun = new Vector3();
  private readonly toMoon = new Vector3();
  private tinted = -1;
  /** How much warm light there is underground besides the flames nearest to Kael, from 0 to 1. Only four lamps can be real lights at once, so a square full of lamps needs help. */
  lamplight = 0;
  private lamps = 0;
  /** How far the whole picture is darkened for a moment, from 0 to 1. Umbra and the Eclipse use it (see combat/Effects.ts). */
  dimmed = 0;

  /** The feeling of a story scene, or null for the ordinary picture. It comes and goes slowly. */
  mood: Mood | null = null;
  private readonly tone: Tone = { ...PLAIN };
  private feel(dt: number): void {
    const to = this.mood ? MOODS[this.mood] : PLAIN, t = this.tone, k = Math.min(1, dt * 1.8); let moved = false;
    for (const q of ['light', 'contrast', 'colour', 'corners'] as const) { const by = to[q] - t[q]; if (by) { t[q] = Math.abs(by) < 0.002 ? to[q] : t[q] + by * k; moved = true; } }
    if (moved) this.grade();
  }
  private grade(): void {
    const image = this.pipeline?.imageProcessing; if (!image) return; const t = this.tone;
    image.contrast = 1.22 * t.contrast; image.vignetteWeight = 1.5 * t.corners; if (image.colorCurves) image.colorCurves.globalSaturation = 4 + t.colour;
  }

  /** Works out all the light for this moment, from the hour, the weather and how deep Kael is. */
  private shine(): void {
    const w = this.weather, title = !this.running, hour = title ? TITLE_HOUR : w.sky.hour, night = title ? 0 : w.night, open = title ? lookAt(hour, 'village') : w.look();
    const i = Math.min(1, Math.floor(this.depth)), t = clamp(this.depth - i), l = mix(i === 0 ? open : DEEP[0], DEEP[i], t), set = (c: Color3, v: Rgb) => c.set(v[0], v[1], v[2]);
    this.sky.intensity = l.sky; set(this.sky.diffuse, l.skyColour); set(this.sky.groundColor, l.groundColour);
    if (this.lamps > 0.01) { const k = this.lamps * clamp(this.depth); this.sky.intensity += k * 0.9; Color3.LerpToRef(this.sky.diffuse, OILLIGHT, k * 0.8, this.sky.diffuse); Color3.LerpToRef(this.sky.groundColor, OILLIGHT_LOW, k * 0.8, this.sky.groundColor); }

    // One light is the sun by day and the moon by night. It fades out before it changes over, so nobody sees it jump.
    const sun = sunAt(hour), moon = moonAt(hour), byDay = sun.height > -3, at = byDay ? sun : moon;
    towards(sun.bearing, sun.height, this.toSun); towards(moon.bearing, moon.height, this.toMoon);
    towards(at.bearing, Math.max(at.height, 12), this.sun.direction).scaleInPlace(-1); // Never flatter than this, or shadows stretch for ever.
    this.sun.intensity = l.sun * (byDay ? clamp((sun.height + 2) / 5) : clamp((-3 - sun.height) / 4) * clamp((moon.height + 6) / 9)); set(this.sun.diffuse, l.sunColour); this.sun.specular = this.sun.diffuse;
    this.sunshine = byDay ? clamp(this.sun.intensity / 6) : this.sun.intensity / 40;

    this.scene.environmentIntensity = l.around; this.scene.fogDensity = l.fog; set(this.scene.fogColor, l.fogColour); tellMist(this.scene, sun.bearing, Math.max(sun.height, 0), l.glow * (1 - this.depth));
    const f = this.scene.fogColor; this.scene.clearColor.set(f.r, f.g, f.b, 1); 
    // Every change of exposure makes Babylon look at every mesh again, so the slow drift of the day is taken in steps too small to see.
    const e = l.exposure * (1 - this.dimmed) * this.tone.light, film = this.pipeline?.imageProcessing; if (film && Math.abs(film.exposure - e) > 0.002) film.exposure = e;

    // The photographed light comes from one sunset. Turning it follows the sun, and tinting it suits it to the hour.
    const around = this.scene.environmentTexture as CubeTexture; around.rotationY = (PHOTO_SUN - sun.bearing) * Math.PI / 180 + 0.0001;
    if (Math.abs(this.time - this.tinted) > 0.25) { this.tinted = this.time; for (const m of this.scene.materials) if (m instanceof PBRMaterial) m.reflectionColor.set(...l.aroundTint); }

    const s = this.skyLook, cloud = title ? 0.1 : w.air.cloud, light = lerp(1, 0.55, clamp((cloud - 0.4) / 0.6)); s.setColor3('mist', f); s.setVector3('sunAt', this.toSun); s.setVector3('moonAt', this.toMoon);
    s.setColor3('zenith', set(this.paint.zenith, open.zenith)); s.setColor3('horizon', set(this.paint.horizon, open.horizon)); s.setFloat('photo', open.photo); s.setFloat('glow', open.glow); s.setFloat('cloud', cloud); s.setFloat('night', night); s.setFloat('time', this.time); s.setFloat('turn', (PHOTO_SUN - sun.bearing) / 360);
    const lit = lerp(1, 0.045, night) * light; s.setColor3('cloudLit', this.paint.lit.set((open.horizon[0] * 0.8 + open.sunColour[0] * 0.55) * lit, (open.horizon[1] * 0.8 + open.sunColour[1] * 0.55) * lit, (open.horizon[2] * 0.8 + open.sunColour[2] * 0.55) * lit));
    s.setColor3('cloudDark', this.paint.dark.set((open.horizon[0] * 0.5 + open.zenith[0] * 0.5) * light, (open.horizon[1] * 0.5 + open.zenith[1] * 0.5) * light, (open.horizon[2] * 0.5 + open.zenith[2] * 0.5) * light));
    this.dome.setEnabled(this.depth < 0.98); if (this.shadows) this.sun.shadowEnabled = this.depth < 0.98;
    const reach = title || this.depth > 0.98 ? 0 : 1; // Neither rain nor snow reaches the tunnels, the Sanctuary, or the vault and hall of Cairnhold.
    outside.wet = w.wet * reach; outside.rain = w.air.rain * reach; outside.cover = w.cover * reach; outside.night = night * (1 - Math.min(1, this.depth));
  }
  /** The sky program keeps hold of each colour it is given, so every one needs its own. */
  private readonly paint = { zenith: new Color3(), horizon: new Color3(), lit: new Color3(), dark: new Color3(), falling: new Color3() };
  /** False on the title screen, where time stands still. */
  running = false;

  update(dt: number, x: number, y: number, z: number): void {
    this.time += dt; WindPlugin.time = this.time; this.flameLook?.setFloat('time', this.time); this.weather.update(dt, this.running); this.feel(dt);
    // 0 is the surface, 1 the tunnels and 2 the Sanctuary. The first staircase blends one pair, and the second the next.
    const target = clamp((-y - 0.6) / 4.5) + clamp((-y - 9) / 9); this.depth = Math.abs(target - this.depth) > 0.001 ? this.depth + (target - this.depth) * Math.min(1, dt * 4) : target;
    this.lamps += (this.lamplight - this.lamps) * Math.min(1, dt * 1.5); this.shine();
    const f = this.scene.fogColor, night = this.weather.night, pale = lerp(1.5, 2.6, night); this.falling.update(dt, this.weather.air, this.paint.falling.set(f.r * pale + 0.05, f.g * pale + 0.055, f.b * pale + 0.07), this.running && y > -3);
    this.follow.position.set(x, y, z);

    for (const s of this.smokes) {
      const near = y > -3 && Math.hypot(s.x - x, s.z - z) < 75, running = s.system.isStarted() && !s.system.isStopping();
      if (near && !running) s.system.start(); else if (!near && running) s.system.stop();
    }
    const damp = 1 - this.weather.air.rain; this.ash.emitRate = y > -3 ? 40 * damp : 12; this.embers.emitRate = y > -3 ? 13 * damp : 0;

    for (const f of this.flames) {
      const n = Math.sin(this.time * 11 + f.seed) * 0.08 + Math.sin(this.time * 23 + f.seed * 3) * 0.06;
      f.node.scaling.set(f.size * (0.8 - n * 0.6), f.size * (1 + n), 1);
    }

    // Give the lights to the nearest flames.
    const wanted = this.sources.filter((s) => s.enabled && Math.abs(s.y - y) < 9)
      .map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z, s.y - y) - s.range * 0.25 })).sort((a, b) => a.d - b.d).slice(0, POOL).map((e) => e.s);
    const free = wanted.filter((s) => !this.pool.some((p) => p.source === s));
    for (const p of this.pool) {
      const keep = p.source && wanted.includes(p.source);
      p.level = clamp(p.level + (keep ? dt : -dt) * 3.5);
      if (!keep && p.level === 0) p.source = free.shift() ?? null;
      const s = p.source;
      if (!s) { p.light.intensity = 0; continue; }
      p.light.position.set(s.x, s.y, s.z); p.light.diffuse.copyFrom(s.colour); s.colour.scaleToRef(0.35, p.light.specular); p.light.range = s.range;
      const flick = s.flicker ? 0.88 + Math.sin(this.time * 9 + s.x) * 0.07 + Math.sin(this.time * 17 + s.z) * 0.05 : 1;
      p.light.intensity = s.intensity * p.level * flick * (y > -3 ? lerp(0.6, 1.25, night) : 1); // By night, fires are what the eye finds first.
    }
  }
}

