/**
 * Open sea: one flat sheet with small waves painted into the way it catches the light. Its blue belongs to the water
 * itself. Canal water (see City.ts) only mirrors the sky, which makes it brown under a brown evening.
 */
import { Color3, CreateGround, Mesh, PBRMaterial, RawTexture, Texture, type Scene, type TransformNode } from '@babylonjs/core';
import { MAX_LIGHTS } from './Materials';
import { clamp } from './Noise';

const BLUE = new Color3(0.011, 0.034, 0.064);
const REACH = 600, WAVES = 14; // How far the water goes each way, and how many metres one square of waves covers.

/** Waves as slopes, not heights. Every ripple fits a whole number of times into the square, so the squares join up. */
function waves(scene: Scene): RawTexture {
  const N = 256, pixels = new Uint8Array(N * N * 4), ripples: [across: number, along: number, slope: number, start: number][] = [[1, 2, 0.1, 0], [2, 3, 0.09, 1.7], [-1, 4, 0.08, 4.1], [4, 5, 0.07, 2.6], [-3, 7, 0.07, 0.8], [6, 9, 0.05, 5.2], [-8, 11, 0.045, 3.3], [13, 10, 0.035, 1.1]];
  for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i += 4) {
    let x = 0, y = 0; for (const [a, b, slope, start] of ripples) { const s = Math.cos((a * k + b * j) / N * Math.PI * 2 + start) * slope, long = Math.hypot(a, b); x += s * a / long; y += s * b / long; }
    const n = 1 / Math.hypot(x, y, 1); pixels[i] = (x * n * 0.5 + 0.5) * 255; pixels[i + 1] = (y * n * 0.5 + 0.5) * 255; pixels[i + 2] = (n * 0.5 + 0.5) * 255; pixels[i + 3] = 255;
  }
  const t = RawTexture.CreateRGBATexture(pixels, N, N, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; t.uScale = t.vScale = REACH * 2 / WAVES; return t;
}

export function openSea(scene: Scene, root: TransformNode, x: number, y: number, z: number): Mesh {
  const m = new PBRMaterial('open-sea', scene), bump = waves(scene); m.albedoColor = BLUE.clone(); m.metallic = 0; m.roughness = 0.3; m.environmentIntensity = 0.3; m.maxSimultaneousLights = MAX_LIGHTS; m.bumpTexture = bump;
  m.fogEnabled = false; // The evening mist is brown too, and would cover the blue again a stone's throw from the shore.
  const sea = CreateGround('sea', { width: REACH * 2, height: REACH * 2 }, scene); sea.material = m; sea.receiveShadows = true; sea.parent = root; sea.position.set(x, y, z); sea.isPickable = false;
  sea.onBeforeRenderObservable.add(() => { const t = performance.now() / 1000; bump.uOffset = t * 0.012 % 1; bump.vOffset = t * 0.02 % 1; BLUE.scaleToRef(clamp(scene.fogColor.r / 0.13, 0.35, 1), m.albedoColor); /* The mist is darkest at night. */ });
  return sea;
}
