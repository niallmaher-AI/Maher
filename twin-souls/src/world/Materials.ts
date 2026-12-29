/**
 * Every surface in the game. Each one is three pictures in public/assets/materials: a colour, a "normal map" that tells the
 * light which way the surface faces at each point, and a third that packs shade, roughness and metal into its three
 * colour channels. They come from scans of real materials; tools/art/materials.py builds them and ASSETS.md lists the sources.
 *
 * This is called physically based rendering, or PBR: describe what a surface is, and it looks right in any light.
 */
import { Color3, Constants, DynamicTexture, PBRMaterial, Texture, type Scene } from '@babylonjs/core';
import { asset } from '../game/Assets';
import { hash } from './Noise';
import { WeatherPlugin } from './Shaders';

export type MaterialKey =
  | 'masonry' | 'plaster' | 'wood' | 'charred' | 'thatch' | 'planks' | 'flagstone' | 'rock' | 'ancient' | 'dirt' | 'bark'
  | 'siding' | 'moss' | 'ash' | 'leather' | 'cloth' | 'mail' | 'metal' | 'gold' | 'skin' | 'hair' | 'paper' | 'black' | 'snow';

/** Surfaces that borrow another one's pictures, and how deep the grooves should look (1 is as scanned). */
const PICTURE: Partial<Record<MaterialKey, string>> = { gold: 'metal', skin: 'leather', hair: 'cloth', paper: 'cloth', black: 'leather', dirt: 'mud', snow: 'mud' };
const DEPTH: Partial<Record<MaterialKey, number>> = { metal: 0.3, gold: 0.35, paper: 0.3, skin: 0.25, leather: 0.55, cloth: 0.6, thatch: 0.9, masonry: 0.9, ancient: 0.5, flagstone: 0.8, plaster: 0.7, rock: 0.7 };

/** Surfaces that stand out of doors, so rain wets them and snow settles on them. */
const WEATHERED = new Set<MaterialKey>(['masonry', 'plaster', 'wood', 'charred', 'thatch', 'siding', 'rock', 'flagstone', 'moss', 'bark']);

/** Lights that can affect one surface: sky, sun and the pool of nearby flames (see Atmosphere.ts). */
export const MAX_LIGHTS = 6;

/** Anything that can hand out surfaces. */
export interface Surfaces { get(key: MaterialKey): PBRMaterial }

export class Materials implements Surfaces {
  private readonly cache = new Map<string, PBRMaterial>();
  constructor(readonly scene: Scene) {}

  get(key: MaterialKey): PBRMaterial {
    let m = this.cache.get(key);
    if (!m) { m = this.build(key); this.cache.set(key, m); }
    return m;
  }

  /** The same surfaces for things that people carry. Snow would settle on a wooden shield as if it were a roof. */
  readonly carried: Surfaces = { get: (key) => {
    if (!WEATHERED.has(key)) return this.get(key);
    const name = `carried:${key}`; let m = this.cache.get(name);
    if (!m) { m = this.build(key, false); this.cache.set(name, m); }
    return m;
  } };

  private base(name: string, roughness: number): PBRMaterial {
    const m = new PBRMaterial(name, this.scene);
    m.metallic = 0; m.roughness = roughness; m.maxSimultaneousLights = MAX_LIGHTS;
    return m;
  }

  private build(key: MaterialKey, outdoors = true): PBRMaterial {
    const m = this.base(key, 1), { colour, normal, detail } = this.textures(PICTURE[key] ?? key);
    m.albedoTexture = colour; m.bumpTexture = DEPTH[key] ? this.deeper(normal, DEPTH[key]!) : normal;
    m.metallicTexture = detail; m.metallic = 1; m.useAmbientOcclusionFromMetallicTextureRed = m.useRoughnessFromMetallicTextureGreen = m.useMetallnessFromMetallicTextureBlue = true; m.useRoughnessFromMetallicTextureAlpha = false;
    if (key === 'snow') { m.albedoTexture = null; m.metallicTexture = null; m.metallic = 0; m.roughness = 0.9; } // Only the bumps of the mud, under plain white.
    if (outdoors && WEATHERED.has(key)) new WeatherPlugin(m, key !== 'flagstone'); // Paved ways are swept and trodden, so they stay easy to see.
    if (key === 'gold') m.albedoColor = new Color3(1, 0.62, 0.2);
    if (key === 'paper') m.albedoColor = new Color3(0.85, 0.72, 0.5);
    if (key === 'black') m.albedoColor = new Color3(0.01, 0.01, 0.012);
    return m;
  }
  private deeper(normal: Texture, level: number): Texture { const t = normal.clone(); t.level = level; return t; }

  private readonly loaded = new Map<string, { colour: Texture; normal: Texture; detail: Texture }>();
  textures(name: string): { colour: Texture; normal: Texture; detail: Texture } {
    let t = this.loaded.get(name);
    if (!t) {
      const load = (suffix: string) => { const x = new Texture(asset(`materials/${name}${suffix}.webp`), this.scene); x.anisotropicFilteringLevel = 8; return x; };
      t = { colour: load(''), normal: load('_n'), detail: load('_o') }; this.loaded.set(name, t);
    }
    return t;
  }

  /** A surface that glows by itself. Bloom (in Atmosphere.ts) turns this into visible light. */
  glow(name: string, colour: Color3, strength = 1): PBRMaterial {
    const key = `glow:${name}`;
    let m = this.cache.get(key);
    if (!m) {
      m = this.base(key, 1); m.albedoColor = Color3.Black(); m.emissiveColor = colour.scale(strength * 0.7); m.disableLighting = true;
      this.cache.set(key, m);
    }
    return m;
  }

  /** A picture drawn with the 2D canvas, on a transparent background. Used for runes, foliage and flames. */
  drawn(name: string, size: number, draw: (c: CanvasRenderingContext2D, size: number) => void, options: { emissive?: Color3; cutout?: boolean; additive?: boolean } = {}): PBRMaterial {
    const key = `drawn:${name}`;
    let m = this.cache.get(key);
    if (m) return m;
    const texture = new DynamicTexture(key, size, this.scene, true, Texture.TRILINEAR_SAMPLINGMODE);
    draw(texture.getContext() as unknown as CanvasRenderingContext2D, size);
    texture.update(true); texture.hasAlpha = true;
    m = this.base(key, 1); m.backFaceCulling = false;
    if (options.emissive) {
      m.albedoColor = Color3.Black(); m.emissiveTexture = texture; m.emissiveColor = options.emissive; m.opacityTexture = texture; m.disableLighting = true;
      if (options.additive) m.alphaMode = Constants.ALPHA_ADD;
    } else {
      m.albedoTexture = texture; m.useAlphaFromAlbedoTexture = true;
      m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = 0.4; m.twoSidedLighting = true;
    }
    this.cache.set(key, m);
    return m;
  }
}

/** The symbols used throughout the ancient places. */
export type Glyph = 'sun' | 'moon' | 'blades' | 'crown';
export const SOLARA_COLOUR = new Color3(1, 0.72, 0.3);
export const UMBRA_COLOUR = new Color3(0.45, 0.12, 1);

export function drawGlyph(c: CanvasRenderingContext2D, s: number, glyph: Glyph): void {
  c.clearRect(0, 0, s, s); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = s * 0.035; c.lineCap = 'round'; c.lineJoin = 'round';
  const m = s / 2;
  c.beginPath(); c.arc(m, m, s * 0.45, 0, Math.PI * 2); c.stroke();
  if (glyph === 'sun') {
    c.beginPath(); c.arc(m, m, s * 0.15, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 2 ? 0.3 : 0.37; c.beginPath(); c.moveTo(m + Math.cos(a) * s * 0.21, m + Math.sin(a) * s * 0.21); c.lineTo(m + Math.cos(a) * s * r, m + Math.sin(a) * s * r); c.stroke(); }
  } else if (glyph === 'moon') {
    c.beginPath(); c.arc(m, m, s * 0.27, 0.9, Math.PI * 2 - 0.9); c.arc(m + s * 0.13, m, s * 0.21, Math.PI * 2 - 1.35, 1.35, true); c.closePath(); c.stroke();
  } else if (glyph === 'crown') {
    c.beginPath(); c.moveTo(s * 0.26, s * 0.68); c.lineTo(s * 0.22, s * 0.36); c.lineTo(s * 0.38, s * 0.5); c.lineTo(m, s * 0.28); c.lineTo(s * 0.62, s * 0.5); c.lineTo(s * 0.78, s * 0.36); c.lineTo(s * 0.74, s * 0.68); c.closePath(); c.stroke();
  } else {
    for (const d of [-1, 1]) {
      c.save(); c.translate(m, m); c.rotate(d * Math.PI / 5);
      c.beginPath(); c.moveTo(0, -s * 0.38); c.lineTo(0, s * 0.33); c.moveTo(-s * 0.08, s * 0.18); c.lineTo(s * 0.08, s * 0.18); c.stroke(); c.restore();
    }
  }
}

/** A band of invented writing. */
export function drawRunes(c: CanvasRenderingContext2D, s: number, seed: number): void {
  c.clearRect(0, 0, s, s); c.strokeStyle = '#fff'; c.lineWidth = s * 0.014; c.lineCap = 'round';
  const n = 6, cell = s / n;
  for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
    const px = (i: number) => (col + 0.25 + 0.25 * (i % 3)) * cell, py = (i: number) => (row + 0.2 + 0.3 * Math.floor(i / 3)) * cell;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = Math.floor(hash(row * 7 + k, col, seed) * 9), b = Math.floor(hash(row * 7 + k, col, seed + 1) * 9);
      c.moveTo(px(a), py(a)); c.lineTo(px(b), py(b));
    }
    c.stroke();
  }
}

/**
 * A copy of a surface that uses the same pictures. A plain clone() makes a new copy of every picture as well, and those stay in
 * memory for as long as the page is open, so they are thrown away here.
 */
export function share(from: PBRMaterial, name: string): PBRMaterial {
  const m = from.clone(name), own = [from.albedoTexture, from.bumpTexture, from.metallicTexture, from.emissiveTexture], copies = [m.albedoTexture, m.bumpTexture, m.metallicTexture, m.emissiveTexture];
  [m.albedoTexture, m.bumpTexture, m.metallicTexture, m.emissiveTexture] = own; for (const t of copies) if (t && !own.includes(t)) t.dispose();
  return m;
}
