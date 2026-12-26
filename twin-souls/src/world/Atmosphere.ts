/**
 * Light, sky, fog, fire and camera effects: everything that creates mood rather than shape.
 *
 * Lighting budget: each light a surface receives costs time for every pixel. There are far more torches than we could
 * afford, so only four real "flame lights" exist. They move to whichever flames are nearest to Kael, fading out and in.
 */
import {
  CascadedShadowGenerator, Color3, Color4, CreatePlane, DefaultRenderingPipeline, DirectionalLight, DynamicTexture, HemisphericLight, ImageProcessingConfiguration,
  Light, Mesh, ParticleSystem, PointLight, RawTexture, Scene, StandardMaterial, Texture, TransformNode, Vector3, VertexData, type AbstractMesh, type Camera, type InstancedMesh,
} from '@babylonjs/core';
import { clamp, fbm, lerp, step01 } from './Noise';
import type { Materials } from './Materials';

export type Quality = 'low' | 'medium' | 'high';

export interface LightSource {
  x: number; y: number; z: number;
  colour: Color3; intensity: number; range: number;
  flicker: boolean; enabled: boolean;
}

/** The look of one depth of the world. We blend between them as Kael goes down. */
interface Mood { sky: number; skyColour: Color3; groundColour: Color3; sun: number; fog: number; fogColour: Color3; exposure: number }
const MOODS: Mood[] = [
  { sky: 0.85, skyColour: new Color3(0.66, 0.74, 0.90), groundColour: new Color3(0.36, 0.30, 0.25), sun: 6.2, fog: 0.0085, fogColour: new Color3(0.50, 0.45, 0.40), exposure: 1.75 },
  { sky: 0.42, skyColour: new Color3(0.55, 0.50, 0.50), groundColour: new Color3(0.28, 0.20, 0.15), sun: 0, fog: 0.024, fogColour: new Color3(0.016, 0.012, 0.010), exposure: 1.9 },
  { sky: 0.55, skyColour: new Color3(0.42, 0.45, 0.66), groundColour: new Color3(0.24, 0.17, 0.28), sun: 0, fog: 0.016, fogColour: new Color3(0.012, 0.012, 0.028), exposure: 1.9 },
];
/** Chapter Two: late, cold light, with more fog and a weak sun. It takes the place of the first mood above. */
const MOUNTAIN: Mood = { sky: 0.8, skyColour: new Color3(0.56, 0.68, 0.98), groundColour: new Color3(0.36, 0.41, 0.54), sun: 2.7, fog: 0.0125, fogColour: new Color3(0.36, 0.42, 0.53), exposure: 1.45 };
const SUNLIGHT = { village: new Color3(1, 0.78, 0.54), mountain: new Color3(0.86, 0.88, 1) };
export type Climate = keyof typeof SUNLIGHT;
const SUN = new Vector3(0.58, -0.46, 0.66).normalize();
const POOL = 4;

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
  /** The painted sky for each climate. The cold one is made from the first when it is needed. */
  private readonly skies: { village: RawTexture | null; mountain: RawTexture | null; pixels: Uint8Array | null } = { village: null, mountain: null, pixels: null };
  private readonly follow: TransformNode;
  private flame: Mesh | null = null;
  private readonly flames: { node: InstancedMesh; seed: number; size: number }[] = [];
  private readonly smokes: { system: ParticleSystem; x: number; z: number }[] = [];
  private time = 0;
  private depth = 0;

  constructor(private readonly scene: Scene, private readonly materials: Materials, private readonly camera: Camera) {
    scene.fogMode = Scene.FOGMODE_EXP2;
    this.sky = new HemisphericLight('sky-light', new Vector3(0, 1, 0), scene);
    this.sky.specular = new Color3(0.25, 0.25, 0.28);
    this.sun = new DirectionalLight('sun', SUN, scene);
    this.sun.diffuse = new Color3(1, 0.78, 0.54); this.sun.specular = this.sun.diffuse;
    for (let i = 0; i < POOL; i++) {
      const light = new PointLight(`flame-light-${i}`, Vector3.Zero(), scene);
      light.falloffType = Light.FALLOFF_STANDARD; light.intensity = 0;
      this.pool.push({ light, source: null, level: 0 });
    }
    this.dome = this.buildSky();
    this.follow = new TransformNode('ash-follow', scene);
    this.ash = this.buildAsh();
    this.setDepth(0);
  }

  // --- Sky -----------------------------------------------------------------

  private buildSky(): Mesh {
    const W = 1024, H = 384, data = new Uint8Array(W * H * 4), sunAngle = Math.atan2(-SUN.x, -SUN.z), sunHeight = Math.asin(-SUN.y);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const azimuth = x / W * Math.PI * 2, height = y / H * Math.PI / 2;
      const around = Math.cos(azimuth - sunAngle) * Math.cos(height) * Math.cos(sunHeight) + Math.sin(height) * Math.sin(sunHeight);
      const glow = Math.pow(clamp(around), 10), halo = Math.pow(clamp(around), 2.5), up = Math.pow(Math.sin(height), 0.55);
      // Cloud layer, flattened towards the horizon the way a real overcast looks.
      const flat = 1 / (Math.sin(height) + 0.22), cx = Math.sin(azimuth) * Math.cos(height) * flat, cz = Math.cos(azimuth) * Math.cos(height) * flat;
      const cloud = step01(0.38, 0.72, fbm(cx * 1.5 + 9, cz * 1.5 + 4, 5, 90)), detail = fbm(cx * 4 + 2, cz * 4, 4, 91);
      let r = lerp(0.60, 0.25, up) + halo * 0.22, g = lerp(0.53, 0.29, up) + halo * 0.12, b = lerp(0.47, 0.36, up) + halo * 0.01;
      const shade = 0.55 + detail * 0.65;
      r = lerp(r, 0.40 * shade + glow * 0.5 + halo * 0.14, cloud * 0.85); g = lerp(g, 0.37 * shade + glow * 0.34 + halo * 0.08, cloud * 0.85); b = lerp(b, 0.37 * shade + glow * 0.16, cloud * 0.85);
      r += glow * 0.35; g += glow * 0.25; b += glow * 0.12;
      // Two lines of distant hills.
      for (const [base, size, tone, seed] of [[0.075, 0.13, 0.80, 7], [0.02, 0.10, 0.55, 8]] as const) {
        const ridge = base + size * fbm(Math.sin(azimuth) * 3 + 9, Math.cos(azimuth) * 3 + 9, 5, seed);
        if (height < ridge) { r = 0.46 * tone + halo * 0.1; g = 0.42 * tone + halo * 0.06; b = 0.40 * tone; }
      }
      const haze = step01(0.1, 0, height);
      data[i] = clamp(lerp(r, 0.70, haze * 0.8)) * 255; data[i + 1] = clamp(lerp(g, 0.655, haze * 0.8)) * 255; data[i + 2] = clamp(lerp(b, 0.61, haze * 0.8)) * 255; data[i + 3] = 255;
    }
    const texture = this.skyTexture(data); this.skies.village = texture; this.skies.pixels = data;
    const dome = new Mesh('sky', this.scene), positions: number[] = [], uvs: number[] = [], indices: number[] = [], nx = 48, ny = 16, R = 400;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const h = -0.35 + (Math.PI / 2 + 0.35) * j / ny, a = i / nx * Math.PI * 2;
      positions.push(Math.sin(a) * Math.cos(h) * R, Math.sin(h) * R, Math.cos(a) * Math.cos(h) * R);
      uvs.push(i / nx, Math.max(0.002, h / (Math.PI / 2)));
      if (i < nx && j < ny) { const k = j * (nx + 1) + i; indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    }
    const v = new VertexData(); v.positions = positions; v.uvs = uvs; v.indices = indices; v.normals = positions.map((p) => -p / R); v.applyToMesh(dome);
    const m = new StandardMaterial('sky', this.scene);
    m.emissiveTexture = texture; m.disableLighting = true; m.backFaceCulling = false; m.fogEnabled = false; m.diffuseColor = Color3.Black(); m.specularColor = Color3.Black();
    dome.material = m; dome.infiniteDistance = true; dome.applyFog = false; dome.isPickable = false; dome.alwaysSelectAsActiveMesh = true;
    return dome;
  }

  private skyTexture(data: Uint8Array): RawTexture {
    const t = RawTexture.CreateRGBATexture(data, 1024, 384, this.scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
    t.wrapU = Texture.WRAP_ADDRESSMODE; t.wrapV = Texture.CLAMP_ADDRESSMODE; return t;
  }

  /** Changes the light, the sky and what falls from it. */
  setClimate(climate: Climate): void {
    if (climate === this.climate) return;
    this.climate = climate; this.sun.diffuse = this.sun.specular = SUNLIGHT[climate];
    if (climate === 'mountain' && !this.skies.mountain) {
      const data = this.skies.pixels!.slice(), blue = [0.60, 0.70, 0.88], fog = [MOUNTAIN.fogColour.r, MOUNTAIN.fogColour.g, MOUNTAIN.fogColour.b];
      for (let i = 0; i < data.length; i += 4) {
        // Low down the sky takes the colour of the fog, so that ridges fading into the fog do not stand out against it.
        const grey = data[i] * 0.4 + data[i + 1] * 0.4 + data[i + 2] * 0.2, height = Math.floor(i / 4096) / 384, thick = lerp(1, 0.55, step01(0.2, 0.9, height));
        for (let c = 0; c < 3; c++) data[i + c] = lerp((grey * 0.8 + data[i + c] * 0.2) * blue[c], fog[c] * 255, thick);
      }
      this.skies.mountain = this.skyTexture(data); this.snow = this.buildSnow();
    }
    (this.dome.material as StandardMaterial).emissiveTexture = this.skies[climate];
    if (climate === 'mountain') { this.ash.stop(); this.snow!.start(); } else { this.snow?.stop(); this.ash.start(); }
    this.setDepth(this.depth);
  }
  private buildSnow(): ParticleSystem {
    const p = new ParticleSystem('snow', 900, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = this.follow as unknown as AbstractMesh;
    p.minEmitBox = new Vector3(-16, 1, -16); p.maxEmitBox = new Vector3(16, 10, 16);
    p.color1 = new Color4(0.86, 0.9, 1, 0.85); p.color2 = new Color4(0.7, 0.76, 0.9, 0.7); p.colorDead = new Color4(0.7, 0.76, 0.9, 0);
    p.minSize = 0.03; p.maxSize = 0.085; p.minLifeTime = 4; p.maxLifeTime = 7; p.emitRate = 150; p.updateSpeed = 1 / 60;
    p.direction1 = new Vector3(0.6, -1.3, -0.3); p.direction2 = new Vector3(1.7, -0.8, 0.6); p.gravity = Vector3.Zero(); p.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    return p;
  }

  // --- Fire, smoke and ash -------------------------------------------------

  addLight(x: number, y: number, z: number, colour: Color3, intensity: number, range: number, flicker = true): LightSource {
    const s: LightSource = { x, y, z, colour, intensity, range, flicker, enabled: true };
    this.sources.push(s);
    return s;
  }

  /** A flame that is drawn as a flickering card facing the camera, plus a light source. */
  addFlame(x: number, y: number, z: number, size: number, parent: TransformNode | null, lit = true): { light: LightSource | null; mesh: InstancedMesh } {
    if (!this.flame) {
      const m = this.materials.drawn('flame', 128, (c, s) => {
        const layer = (width: number, top: number, stops: [number, string][]) => {
          const g = c.createRadialGradient(s / 2, s * 0.72, 0, s / 2, s * 0.6, s * 0.5);
          for (const [at, colour] of stops) g.addColorStop(at, colour);
          c.fillStyle = g; c.beginPath(); c.moveTo(s / 2, s * top);
          c.bezierCurveTo(s * (0.5 + width * 0.5), s * 0.42, s * (0.5 + width), s * 0.6, s * (0.5 + width * 0.75), s * 0.82);
          c.quadraticCurveTo(s / 2, s * 1.0, s * (0.5 - width * 0.75), s * 0.82);
          c.bezierCurveTo(s * (0.5 - width), s * 0.6, s * (0.5 - width * 0.3), s * 0.42, s / 2, s * top); c.fill();
        };
        c.clearRect(0, 0, s, s); c.filter = 'blur(4px)';
        layer(0.27, 0.06, [[0, 'rgba(255,170,60,.95)'], [0.5, 'rgba(255,90,15,.7)'], [1, 'rgba(160,20,0,0)']]);
        layer(0.15, 0.34, [[0, 'rgba(255,250,210,1)'], [0.6, 'rgba(255,200,90,.8)'], [1, 'rgba(255,120,20,0)']]);
      }, { emissive: new Color3(2.2, 1.7, 1.2), additive: true });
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

  /** A short burst of light or shadow for sword magic. Small on purpose. */
  burst(x: number, y: number, z: number, colour: Color3, count = 40, rising = false): void {
    const p = new ParticleSystem('burst', count, this.scene);
    p.particleTexture = this.puffTexture(); p.emitter = new Vector3(x, y, z);
    const spread = rising ? 0.5 : 0.15;
    p.minEmitBox = new Vector3(-spread, rising ? -1 : -0.15, -spread); p.maxEmitBox = new Vector3(spread, 0.3, spread);
    const c = new Color4(colour.r, colour.g, colour.b, 0.9);
    p.color1 = c; p.color2 = new Color4(colour.r * 0.6, colour.g * 0.6, colour.b * 0.6, 0.8); p.colorDead = new Color4(colour.r * 0.3, colour.g * 0.3, colour.b * 0.3, 0);
    p.minSize = 0.05; p.maxSize = 0.2; p.minLifeTime = 0.35; p.maxLifeTime = 0.9; p.manualEmitCount = count; p.updateSpeed = 1 / 60; p.targetStopDuration = 1.2; p.disposeOnStop = true;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.direction1 = rising ? new Vector3(-0.2, 1, -0.2) : new Vector3(-1, -0.6, -1); p.direction2 = rising ? new Vector3(0.2, 2.4, 0.2) : new Vector3(1, 1.4, 1);
    p.minEmitPower = 0.8; p.maxEmitPower = 2.6; p.disposeOnStop = true;
    // Keep the shared texture alive when this system is removed.
    p.onDisposeObservable.addOnce(() => { p.particleTexture = null; });
    p.start();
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
    this.pipeline?.dispose(); this.pipeline = null;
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
    const p = new DefaultRenderingPipeline('look', true, this.scene, [this.camera]);
    p.fxaaEnabled = q !== 'low'; p.samples = q === 'high' ? 4 : 1;
    p.bloomEnabled = q !== 'low'; p.bloomThreshold = 0.82; p.bloomWeight = 0.42; p.bloomKernel = 72; p.bloomScale = 0.5;
    const image = p.imageProcessing;
    image.toneMappingEnabled = true; image.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    image.contrast = 1.18; image.vignetteEnabled = true; image.vignetteWeight = 2.2; image.vignetteStretch = 0.4; image.vignetteColor = new Color4(0.02, 0.01, 0.01, 0);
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
    this.scene.fogDensity = lerp(a.fog, b.fog, t); Color3.LerpToRef(a.fogColour, b.fogColour, t, this.scene.fogColor);
    const f = this.scene.fogColor; this.scene.clearColor.set(f.r, f.g, f.b, 1);
    if (this.pipeline) this.pipeline.imageProcessing.exposure = lerp(a.exposure, b.exposure, t);
    this.dome.setEnabled(depth < 0.98);
    if (this.shadows) this.sun.shadowEnabled = depth < 0.98;
  }

  update(dt: number, x: number, y: number, z: number): void {
    this.time += dt;
    // Blend from daylight to tunnel over the first staircase, and from tunnel to sanctuary over the second.
    const target = clamp((-y - 0.6) / 4.5) + clamp((-y - 9) / 9);
    if (Math.abs(target - this.depth) > 0.001) this.setDepth(this.depth + (target - this.depth) * Math.min(1, dt * 4));
    this.follow.position.set(x, y, z);

    for (const s of this.smokes) {
      const near = y > -3 && Math.hypot(s.x - x, s.z - z) < 75, running = s.system.isStarted() && !s.system.isStopping();
      if (near && !running) s.system.start(); else if (!near && running) s.system.stop();
    }
    this.ash.emitRate = y > -3 ? 40 : 12;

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
      p.light.position.set(s.x, s.y, s.z); p.light.diffuse.copyFrom(s.colour); p.light.specular.copyFrom(s.colour); p.light.range = s.range;
      const flick = s.flicker ? 0.88 + Math.sin(this.time * 9 + s.x) * 0.07 + Math.sin(this.time * 17 + s.z) * 0.05 : 1;
      p.light.intensity = s.intensity * p.level * flick * (y > -3 ? 0.6 : 1);
    }
  }
}

