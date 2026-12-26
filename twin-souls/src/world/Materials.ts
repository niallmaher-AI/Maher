/**
 * Every surface in the game, painted by code when the game starts. No image files are used, so there is nothing to license.
 *
 * PLACEHOLDER ASSETS: these procedural textures stand in for photographed or hand-painted ones. To use a real texture,
 * replace the matching entry in build() with `new Texture('path.jpg', scene)`; nothing else refers to how it was made.
 *
 * Each surface is described as a height plus a colour at every point. The height becomes a "normal map", which makes the
 * light behave as if the flat surface had real grooves and stones.
 */
import { Color3, Constants, DynamicTexture, PBRMaterial, RawTexture, Texture, type Scene } from '@babylonjs/core';
import { clamp, fbm, hash, lerp, noise, step01 } from './Noise';

export type MaterialKey =
  | 'masonry' | 'plaster' | 'wood' | 'charred' | 'thatch' | 'planks' | 'flagstone' | 'rock' | 'ancient' | 'dirt' | 'bark'
  | 'leather' | 'cloth' | 'metal' | 'gold' | 'skin' | 'hair' | 'paper' | 'black';

type Rgb = [number, number, number];
/** Receives u, v from 0 to 1. Returns height 0..1 and colour 0..1. */
type Surface = (u: number, v: number) => [height: number, r: number, g: number, b: number];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Rows of irregular blocks with recessed mortar. */
function blocks(rows: number, perRow: number, light: Rgb, dark: Rgb, mortar: Rgb, gap: number, seed: number): Surface {
  return (u, v) => {
    const wobble = (fbm(u * 8, v * 8, 2, seed, 8) - 0.5) * 0.35;
    const y = v * rows + wobble, row = Math.floor(y), r = ((row % rows) + rows) % rows;
    const x = u * perRow + hash(r, 3, seed) + wobble * 0.7, col = Math.floor(x), c = ((col % perRow) + perRow) % perRow;
    const edge = Math.min(x - col, col + 1 - x) * (rows / perRow) * 0.9;
    const d = Math.min(edge, y - row, row + 1 - y);
    const face = step01(gap * 0.4, gap * 1.8, d);
    const grain = fbm(u * 24, v * 24, 4, seed + 9, 24);
    const tone = clamp(hash(r, c, seed + 1) * 0.6 + grain * 0.6 - 0.1);
    const colour = mix(mortar, mix(dark, light, tone), face);
    return [face * (0.62 + hash(c, r, seed + 2) * 0.22) + grain * 0.2, ...colour];
  };
}

const SURFACES: Record<string, { size: number; bump: number; fn: Surface }> = {
  masonry: { size: 512, bump: 5, fn: blocks(8, 5, [0.50, 0.47, 0.42], [0.23, 0.22, 0.21], [0.15, 0.135, 0.12], 0.1, 11) },
  flagstone: { size: 512, bump: 3.5, fn: blocks(4, 3, [0.44, 0.42, 0.39], [0.24, 0.23, 0.22], [0.10, 0.09, 0.08], 0.05, 23) },
  ancient: { size: 512, bump: 2.8, fn: (u, v) => {
    const [h, r, g, b] = blocks(3, 2, [0.27, 0.29, 0.34], [0.13, 0.14, 0.18], [0.03, 0.03, 0.05], 0.022, 37)(u, v);
    const crack = step01(0.035, 0, Math.abs(fbm(u * 5, v * 5, 4, 71, 5) - 0.5)) * step01(0.5, 0.62, noise(u * 4, v * 4, 72, 4));
    return [h - crack * 0.4, r * (1 - crack * 0.7), g * (1 - crack * 0.7), b * (1 - crack * 0.6)];
  } },
  plaster: { size: 512, bump: 2.2, fn: (u, v) => {
    const big = fbm(u * 4, v * 4, 5, 5, 4), fine = fbm(u * 40, v * 40, 2, 6, 40);
    const bare = step01(0.56, 0.63, big);
    const colour = mix(mix([0.55, 0.49, 0.39], [0.36, 0.31, 0.25], fbm(u * 7, v * 7, 3, 8, 7)), [0.24, 0.17, 0.11], bare);
    return [0.7 - bare * 0.35 + fine * 0.18, ...(colour.map((c) => c * (0.82 + fine * 0.3)) as Rgb)];
  } },
  wood: { size: 512, bump: 2.5, fn: (u, v) => grain(u, v, 1, [0.36, 0.25, 0.16], [0.16, 0.105, 0.07]) },
  planks: { size: 512, bump: 3.5, fn: (u, v) => grain(u, v, 6, [0.33, 0.25, 0.18], [0.14, 0.10, 0.075]) },
  charred: { size: 512, bump: 6, fn: (u, v) => {
    // Burned wood splits into small scales, like the skin of an alligator.
    const w = (fbm(u * 6, v * 6, 3, 3, 6) - 0.5) * 0.9;
    const x = u * 9 + w, y = v * 16 + w + hash(Math.floor(x), 1) * 0.6;
    const d = Math.min(x - Math.floor(x), Math.ceil(x) - x, (y - Math.floor(y)) * 0.8, (Math.ceil(y) - y) * 0.8);
    const scale = step01(0, 0.2, d), ash = step01(0.6, 0.75, fbm(u * 10, v * 10, 3, 4, 10));
    const c = 0.022 + scale * 0.035 + ash * 0.12;
    return [scale, c * 1.05, c, c * 0.96];
  } },
  thatch: { size: 512, bump: 5, fn: (u, v) => {
    const straw = noise(u * 90, v * 7, 1, 0) * 0.6 + noise(u * 180 + 7, v * 14, 2, 0) * 0.4;
    const layer = (v * 5) % 1, shade = 0.45 + layer * 0.55, rot = fbm(u * 5, v * 5, 4, 9, 5);
    const c = mix([0.40, 0.33, 0.21], [0.16, 0.14, 0.11], rot);
    return [straw * 0.7 + layer * 0.3, c[0] * shade * (0.6 + straw * 0.7), c[1] * shade * (0.6 + straw * 0.7), c[2] * shade * (0.6 + straw * 0.7)];
  } },
  rock: { size: 512, bump: 7, fn: (u, v) => {
    const a = fbm(u * 5, v * 5, 6, 41, 5), ridge = 1 - Math.abs(fbm(u * 4, v * 6, 4, 43, 4) * 2 - 1);
    const h = a * 0.55 + ridge * 0.45, c = mix([0.13, 0.11, 0.095], [0.38, 0.33, 0.28], clamp(h * 1.5 - 0.35));
    return [h, ...c];
  } },
  dirt: { size: 512, bump: 3.5, fn: (u, v) => {
    const a = fbm(u * 14, v * 14, 6, 51, 14), pebble = step01(0.8, 0.95, noise(u * 40, v * 40, 52, 40));
    const c = mix([0.40, 0.38, 0.35], [0.62, 0.59, 0.55], a);
    return [a * 0.8 + pebble * 0.2, ...(c.map((x) => clamp(x + pebble * 0.08)) as Rgb)];
  } },
  bark: { size: 256, bump: 6, fn: (u, v) => {
    const r = Math.abs(fbm(u * 9, v * 3, 4, 61, 0) * 2 - 1), c = 0.09 + r * 0.24;
    return [r, c * 1.05, c * 0.92, c * 0.8];
  } },
  leather: { size: 256, bump: 1.8, fn: (u, v) => { const n = fbm(u * 22, v * 22, 3, 81, 22), w = fbm(u * 4, v * 4, 3, 82, 4), c = 0.55 + n * 0.3 + w * 0.3; return [n, c, c, c]; } },
  cloth: { size: 256, bump: 1.6, fn: (u, v) => {
    const weave = (Math.sin(u * Math.PI * 80) * Math.sin(v * Math.PI * 80) + 1) / 2, w = fbm(u * 5, v * 5, 4, 83, 5), c = 0.62 + weave * 0.03 + w * 0.5;
    return [weave * 0.25 + w * 0.75, c, c, c];
  } },
  metal: { size: 256, bump: 1, fn: (u, v) => { const n = fbm(u * 6, v * 30, 4, 84, 6), c = 0.65 + n * 0.45; return [n, c, c, c]; } },
};

function grain(u: number, v: number, planks: number, light: Rgb, dark: Rgb): [number, number, number, number] {
  const p = Math.floor(u * planks), across = u * planks - p;
  const line = noise(u * 70 + fbm(u * 6, v * 2, 2, p) * 5, v * 3 + p * 9, 5) * 0.65 + noise(u * 150, v * 8, 6) * 0.35;
  const seam = planks > 1 ? step01(0, 0.06, Math.min(across, 1 - across)) : 1;
  const c = mix(dark, light, clamp(line * 0.8 + hash(p, 7) * 0.35 - 0.05));
  return [(0.4 + line * 0.6) * seam, c[0] * (0.3 + seam * 0.7), c[1] * (0.3 + seam * 0.7), c[2] * (0.3 + seam * 0.7)];
}

function paint(scene: Scene, key: string): { colour: Texture; normal: Texture } {
  const { size, bump, fn } = SURFACES[key];
  const heights = new Float32Array(size * size), colour = new Uint8Array(size * size * 4), normal = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const [h, r, g, b] = fn(x / size, y / size);
    heights[i] = h;
    colour[i * 4] = clamp(r) * 255; colour[i * 4 + 1] = clamp(g) * 255; colour[i * 4 + 2] = clamp(b) * 255; colour[i * 4 + 3] = 255;
  }
  const at = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * bump, ny = (at(x, y - 1) - at(x, y + 1)) * bump, l = Math.hypot(nx, ny, 1);
    normal[i * 4] = (nx / l * 0.5 + 0.5) * 255; normal[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; normal[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; normal[i * 4 + 3] = 255;
  }
  const make = (data: Uint8Array) => {
    const t = RawTexture.CreateRGBATexture(data, size, size, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
    t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8;
    return t;
  };
  return { colour: make(colour), normal: make(normal) };
}

/** Lights that can affect one surface: sky, sun and the pool of nearby flames (see Atmosphere.ts). */
export const MAX_LIGHTS = 6;

export class Materials {
  private readonly cache = new Map<string, PBRMaterial>();
  constructor(readonly scene: Scene) {}

  get(key: MaterialKey): PBRMaterial {
    let m = this.cache.get(key);
    if (!m) { m = this.build(key); this.cache.set(key, m); }
    return m;
  }

  private base(name: string, roughness: number): PBRMaterial {
    const m = new PBRMaterial(name, this.scene);
    m.metallic = 0; m.roughness = roughness; m.maxSimultaneousLights = MAX_LIGHTS;
    return m;
  }

  private build(key: MaterialKey): PBRMaterial {
    const roughness: Partial<Record<MaterialKey, number>> = { metal: 0.38, gold: 0.35, leather: 0.62, skin: 0.6, hair: 0.7, ancient: 0.55, charred: 0.8, rock: 0.85 };
    const m = this.base(key, roughness[key] ?? 0.92);
    const surface = { gold: 'metal', skin: 'leather', hair: 'cloth', paper: 'leather', black: 'leather' }[key as string] ?? key;
    const { colour, normal } = this.textures(surface);
    m.albedoTexture = colour; m.bumpTexture = normal;
    if (key === 'metal') { m.metallic = 0.25; m.albedoColor = new Color3(0.72, 0.74, 0.78); }
    if (key === 'gold') { m.metallic = 0.2; m.albedoColor = new Color3(1, 0.62, 0.2); }
    if (key === 'paper') m.albedoColor = new Color3(0.85, 0.72, 0.5);
    if (key === 'black') m.albedoColor = new Color3(0.01, 0.01, 0.012);
    return m;
  }

  private readonly painted = new Map<string, { colour: Texture; normal: Texture }>();
  textures(surface: string): { colour: Texture; normal: Texture } {
    let t = this.painted.get(surface);
    if (!t) { t = paint(this.scene, surface); this.painted.set(surface, t); }
    return t;
  }

  /** A surface that glows by itself. Bloom (in Atmosphere.ts) turns this into visible light. */
  glow(name: string, colour: Color3, strength = 1): PBRMaterial {
    const key = `glow:${name}`;
    let m = this.cache.get(key);
    if (!m) {
      m = this.base(key, 1); m.albedoColor = Color3.Black(); m.emissiveColor = colour.scale(strength); m.disableLighting = true;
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
