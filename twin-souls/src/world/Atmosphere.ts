/**
 * Light, sky, fog, fire and camera effects: everything that creates mood rather than shape.
 *
 * Lighting budget: each light a surface receives costs time for every pixel. There are far more torches than we could
 * afford, so only four real "flame lights" exist. They move to whichever flames are nearest to Kael, fading out and in.
 */
import {
  CascadedShadowGenerator, Color3, Color4, ColorCurves, CreatePlane, CreateSphere, CubeTexture, DefaultRenderingPipeline, DirectionalLight, DynamicTexture, HemisphericLight,
  ImageProcessingConfiguration, Light, Mesh, ParticleSystem, PointLight, Scene, SSAO2RenderingPipeline, TransformNode, Vector3,
  type AbstractMesh, type Camera, type InstancedMesh, type ShaderMaterial,
} from '@babylonjs/core';
import { asset } from '../game/Assets';
import { clamp, lerp } from './Noise';
import { flameMaterial, installMist, skyMaterial, SUN, WindPlugin } from './Shaders';

export type Quality = 'low' | 'medium' | 'high';

export interface LightSource {
  x: number; y: number; z: number;
  colour: Color3; intensity: number; range: number;
  flicker: boolean; enabled: boolean;
}

/** The look of one depth of the world. We blend between them as Kael goes down. */
interface Mood { sky: number; skyColour: Color3; groundColour: Color3; around: number; sun: number; fog: number; fogColour: Color3; exposure: number }
const MOODS: Mood[] = [
  { sky: 1.7, skyColour: new Color3(0.60, 0.64, 0.82), groundColour: new Color3(0.42, 0.31, 0.25), around: 3.4, sun: 7.5, fog: 0.0125, fogColour: new Color3(0.33, 0.25, 0.235), exposure: 1.75 },
  { sky: 0.65, skyColour: new Color3(0.55, 0.50, 0.50), groundColour: new Color3(0.28, 0.20, 0.15), around: 0.1, sun: 0, fog: 0.022, fogColour: new Color3(0.010, 0.008, 0.007), exposure: 1.7 },
  { sky: 1.15, skyColour: new Color3(0.42, 0.45, 0.66), groundColour: new Color3(0.24, 0.17, 0.28), around: 0.16, sun: 0, fog: 0.014, fogColour: new Color3(0.010, 0.010, 0.024), exposure: 1.7 },
];
/** Chapter Two: late, cold light, with more fog and a weak sun. It takes the place of the first mood above. */
const MOUNTAIN: Mood = { sky: 1.5, skyColour: new Color3(0.50, 0.62, 0.92), groundColour: new Color3(0.36, 0.41, 0.54), around: 1.4, sun: 2.8, fog: 0.021, fogColour: new Color3(0.15, 0.20, 0.31), exposure: 1.45 };
const SUNLIGHT = { village: new Color3(1, 0.60, 0.33), mountain: new Color3(0.86, 0.86, 1) };
export type Climate = keyof typeof SUNLIGHT;
const POOL = 4;

/** Flakes begun each second on the mountain. */
const SNOW = 150;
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
  private snow: ParticleSystem | null = null;
  private climate: Climate = 'village';
  private readonly follow: TransformNode;
  private flame: Mesh | null = null;
  private flameLook: ShaderMaterial | null = null;
  private occlusion: SSAO2RenderingPipeline | null = null;
  private readonly embers: ParticleSystem;
  private readonly flames: { node: InstancedMesh; seed: number; size: number }[] = [];
  private readonly smokes: { system: ParticleSystem; x: number; z: number }[] = [];
  private time = 0;
  private depth = 0;

  constructor(private readonly scene: Scene, private readonly camera: Camera) {
    installMist(); scene.fogMode = Scene.FOGMODE_EXP2;
    // The photographed sky also lights the world: every surface receives light, and shows reflections, from all directions.
    scene.environmentTexture = CubeTexture.CreateFromPrefilteredData(asset('sky/dusk.env'), scene); this.skyLook = skyMaterial(scene);
    this.sky = new HemisphericLight('sky-light', new Vector3(0, 1, 0), scene);
    this.sky.specular = new Color3(0.25, 0.25, 0.28);
    this.sun = new DirectionalLight('sun', SUN, scene);
    this.sun.diffuse = new Color3(1, 0.60, 0.33); this.sun.specular = this.sun.diffuse;
    for (let i = 0; i < POOL; i++) {
      const light = new PointLight(`flame-light-${i}`, Vector3.Zero(), scene);
      light.falloffType = Light.FALLOFF_STANDARD; light.intensity = 0;
      this.pool.push({ light, source: null, level: 0 });
    }
    this.dome = this.buildSky();
    this.follow = new TransformNode('ash-follow', scene);
    this.ash = this.buildAsh(); this.embers = this.buildEmbers();
    this.setDepth(0);
  }

  // --- Sky -----------------------------------------------------------------

  private readonly skyLook: ShaderMaterial;
  private buildSky(): Mesh {
    const dome = CreateSphere('sky', { diameter: 800, segments: 24 }, this.scene);
    dome.material = this.skyLook; dome.infiniteDistance = true; dome.applyFog = false; dome.isPickable = false; dome.alwaysSelectAsActiveMesh = true;
    return dome;
  }

  /** Changes the light, the sky and what falls from it. */
  setClimate(climate: Climate): void {
    if (climate === this.climate) return;
    this.climate = climate; this.sun.diffuse = this.sun.specular = SUNLIGHT[climate];
    this.skyLook.setFloat('cold', climate === 'mountain' ? 1 : 0);
    if (climate === 'mountain') { this.ash.stop(); this.embers.stop(); (this.snow ??= this.buildSnow()).start(); } else { this.snow?.stop(); this.ash.start(); this.embers.start(); }
    this.setDepth(this.depth);
  }
  private buildSnow(): ParticleSystem {
    const p = new ParticleSystem('snow', 900, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = this.follow as unknown as AbstractMesh;
    p.minEmitBox = new Vector3(-16, 1, -16); p.maxEmitBox = new Vector3(16, 10, 16);
    p.color1 = new Color4(0.86, 0.9, 1, 0.85); p.color2 = new Color4(0.7, 0.76, 0.9, 0.7); p.colorDead = new Color4(0.7, 0.76, 0.9, 0);
    p.minSize = 0.03; p.maxSize = 0.085; p.minLifeTime = 4; p.maxLifeTime = 7; p.emitRate = SNOW; p.updateSpeed = 1 / 60;
    p.direction1 = new Vector3(0.6, -1.3, -0.3); p.direction2 = new Vector3(1.7, -0.8, 0.6); p.gravity = Vector3.Zero(); p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    return p;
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
    this.flames.push({ node, seed: this.flames.length * 1.7, size });
    return { light: lit ? this.addLight(x, y + 0.35, z, new Color3(1, 0.55, 0.24), 7 * Math.min(1.6, 0.7 + size * 0.7), 9 + size * 3) : null, mesh: node };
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

  setQuality(q: Quality): void {
    this.shadows?.dispose(); this.shadows = null;
    this.pipeline?.dispose(); this.pipeline = null; this.occlusion?.dispose(); this.occlusion = null;
    const engine = this.scene.getEngine(), ratio = window.devicePixelRatio || 1;
    engine.setHardwareScalingLevel(q === 'low' ? 1.4 : q === 'medium' ? 1 : 1 / Math.min(ratio, 1.5));
    if (q !== 'low') {
      const s = new CascadedShadowGenerator(q === 'high' ? 2048 : 1024, this.sun);
      s.numCascades = q === 'high' ? 3 : 2; s.lambda = 0.8; s.shadowMaxZ = q === 'high' ? 75 : 50; s.stabilizeCascades = true; s.cascadeBlendPercentage = 0.08;
      s.bias = 0.012; s.normalBias = 0.02; s.depthClamp = true; s.transparencyShadow = false;
      s.usePercentageCloserFiltering = true; s.filteringQuality = q === 'high' ? CascadedShadowGenerator.QUALITY_HIGH : CascadedShadowGenerator.QUALITY_MEDIUM;
      s.autoCalcDepthBounds = false;
      this.casters.forEach((m) => s.addShadowCaster(m, false));
      this.shadows = s;
    }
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
    this.pipeline = p;
    this.setDepth(this.depth);
  }

  // --- Every frame ---------------------------------------------------------

  /** 0 is the village, 1 the tunnels, 2 the sanctuary. Values in between are blended. */
  setDepth(depth: number): void {
    this.depth = depth;
    const i = Math.min(1, Math.floor(depth)), t = clamp(depth - i), a = i === 0 && this.climate === 'mountain' ? MOUNTAIN : MOODS[i], b = MOODS[i + 1];
    this.sky.intensity = lerp(a.sky, b.sky, t); Color3.LerpToRef(a.skyColour, b.skyColour, t, this.sky.diffuse); Color3.LerpToRef(a.groundColour, b.groundColour, t, this.sky.groundColor);
    this.sun.intensity = lerp(a.sun, b.sun, t);
    this.scene.environmentIntensity = lerp(a.around, b.around, t); this.scene.fogDensity = lerp(a.fog, b.fog, t); Color3.LerpToRef(a.fogColour, b.fogColour, t, this.scene.fogColor);
    const f = this.scene.fogColor; this.skyLook.setColor3('mist', f); this.scene.clearColor.set(f.r, f.g, f.b, 1);
    if (this.pipeline) this.pipeline.imageProcessing.exposure = lerp(a.exposure, b.exposure, t);
    this.dome.setEnabled(depth < 0.98);
    if (this.shadows) this.sun.shadowEnabled = depth < 0.98;
  }

  update(dt: number, x: number, y: number, z: number): void {
    this.time += dt; WindPlugin.time = this.time; this.flameLook?.setFloat('time', this.time);
    // Blend from daylight to tunnel over the first staircase, and from tunnel to sanctuary over the second.
    const target = clamp((-y - 0.6) / 4.5) + clamp((-y - 9) / 9);
    if (Math.abs(target - this.depth) > 0.001) this.setDepth(this.depth + (target - this.depth) * Math.min(1, dt * 4));
    this.follow.position.set(x, y, z);
    if (this.snow) this.snow.emitRate = target > 0 ? 0 : SNOW; // None falls indoors

    for (const s of this.smokes) {
      const near = y > -3 && Math.hypot(s.x - x, s.z - z) < 75, running = s.system.isStarted() && !s.system.isStopping();
      if (near && !running) s.system.start(); else if (!near && running) s.system.stop();
    }
    this.ash.emitRate = y > -3 ? 40 : 12; this.embers.emitRate = y > -3 ? 13 : 0;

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
      p.light.intensity = s.intensity * p.level * flick * (y > -3 ? 0.6 : 1);
    }
  }
}

