/** Small deterministic noise functions. The same input always gives the same output, so the village never changes between visits. */
export function hash(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (n: number, period: number) => ((n % period) + period) % period;

/** Value noise. If `period` is given the pattern repeats seamlessly after that many units. */
export function noise(x: number, y: number, seed = 0, period = 0): number {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const at = (i: number, j: number) => period ? hash(wrap(i, period), wrap(j, period), seed) : hash(i, j, seed);
  const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
  return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
}
/** Several layers of noise, each finer and fainter than the last. */
export function fbm(x: number, y: number, octaves: number, seed = 0, period = 0): number {
  let sum = 0, amplitude = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise(x, y, seed + i * 17, period);
    total += amplitude; amplitude *= 0.5; x *= 2; y *= 2; period *= 2;
  }
  return sum / total;
}
/** A simple repeatable random generator, for scattering objects. */
export function randomFrom(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const step01 = (a: number, b: number, v: number) => smooth(clamp((v - a) / (b - a)));
