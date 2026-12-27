/**
 * Adds simpler versions of every person to their .glb file, for when they are far from the camera. Run it after squeeze.mjs:
 *
 *   node tools/art/levels.mjs            (every person that has no simpler versions yet)
 *   node tools/art/levels.mjs again      (makes them afresh, after the numbers below have been changed)
 *
 * A figure is made of 60,000 to 96,000 triangles. Across a street it covers a few hundred dots on the screen, so nearly all
 * of that work is wasted. This makes two shorter lists of triangles that use the SAME points, so the file hardly grows and the
 * bones, colours and pictures need nothing new. The game chooses between them in src/world/Detail.ts.
 *
 * The lists are kept under `extras.levels` of each part. Other programs ignore that, and show the full figure.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder as D } from 'meshoptimizer/decoder';
import { MeshoptEncoder as E } from 'meshoptimizer/encoder';
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';

/** For each simpler version: the share of triangles to keep, and how far the surface may move, as a share of the part's size. */
const LEVELS = [{ keep: 0.2, error: 0.012 }, { keep: 0.045, error: 0.05 }];
/** Parts that cannot be seen from far away. They are left out altogether. */
const TINY = /^(brow|lash)/, EXT = 'EXT_meshopt_compression';
const folder = fileURLToPath(new URL('../../public/assets/people/', import.meta.url)), again = process.argv[2] === 'again';
await Promise.all([D.ready, E.ready, S.ready]);

for (const file of readdirSync(folder).filter((f) => f.endsWith('.glb'))) {
  const data = readFileSync(folder + file), length = data.readUInt32LE(12), doc = JSON.parse(data.subarray(20, 20 + length).toString()), start = 28 + length;
  const primitives = doc.meshes.map((m) => m.primitives[0]), done = primitives[0].extras?.levels;
  if (done && !again) { console.log(`${file}: already done`); continue; }
  // Older versions are always the last things in the file, so they can be cut off.
  if (done) { const first = Math.min(...primitives.flatMap((p) => p.extras.levels).filter((i) => i >= 0)), v = doc.accessors[first].bufferView; doc.buffers[0].byteLength = doc.bufferViews[v].extensions[EXT].byteOffset; doc.buffers[1].byteLength = doc.bufferViews[v].byteOffset; doc.accessors.length = first; doc.bufferViews.length = v; }
  const unpack = (index) => { const a = doc.accessors[index], p = doc.bufferViews[a.bufferView].extensions[EXT], out = new Uint8Array(p.count * p.byteStride); D.decodeGltfBuffer(out, p.count, p.byteStride, data.subarray(start + p.byteOffset, start + p.byteOffset + p.byteLength), p.mode, p.filter); return out.buffer; };
  const parts = [data.subarray(start, start + doc.buffers[0].byteLength)], totals = [0, 0, 0]; let at = doc.buffers[0].byteLength, plain = doc.buffers[1].byteLength;
  for (const p of primitives) {
    const name = doc.materials[p.material].name, a = doc.accessors[p.indices], raw = unpack(p.indices), list = a.componentType === 5125 ? new Uint32Array(raw) : Uint32Array.from(new Uint16Array(raw));
    const points = new Float32Array(unpack(p.attributes.POSITION)), normals = Float32Array.from(new Int16Array(unpack(p.attributes.NORMAL)), (v) => v / 32767); totals[0] += list.length / 3;
    p.extras = { levels: LEVELS.map(({ keep, error }, i) => {
      if (TINY.test(name)) return -1;
      const wanted = Math.floor(list.length * keep / 3) * 3, flags = i ? ['Permissive', 'Prune'] : ['Prune']; // Permissive may join points across a seam in the picture, which cannot be seen from there.
      const [short] = S.simplifyWithAttributes(list, points, 3, normals, 4, [0.4, 0.4, 0.4], null, Math.max(wanted, 60), error, flags); totals[i + 1] += short.length / 3;
      const size = a.componentType === 5125 ? 4 : 2, plainList = size === 4 ? short : Uint16Array.from(short), bytes = new Uint8Array(plainList.buffer, plainList.byteOffset, plainList.byteLength), packed = E.encodeGltfBuffer(bytes, short.length, size, 'TRIANGLES', 0);
      while (at % 4) { parts.push(Buffer.alloc(1)); at++; }
      doc.bufferViews.push({ buffer: 1, byteOffset: plain, byteLength: bytes.byteLength, target: 34963, extensions: { [EXT]: { buffer: 0, byteOffset: at, byteLength: packed.byteLength, byteStride: size, count: short.length, mode: 'TRIANGLES' } } });
      parts.push(Buffer.from(packed)); at += packed.byteLength; plain += Math.ceil(bytes.byteLength / 4) * 4;
      return doc.accessors.push({ bufferView: doc.bufferViews.length - 1, componentType: a.componentType, count: short.length, type: 'SCALAR' }) - 1;
    }) };
  }
  while (at % 4) { parts.push(Buffer.alloc(1)); at++; }
  doc.buffers[0].byteLength = at; doc.buffers[1].byteLength = plain;
  let text = Buffer.from(JSON.stringify(doc)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, ' ')]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(at, 0); mid.writeUInt32LE(0x004e4942, 4);
  const result = Buffer.concat([head, text, mid, ...parts]); writeFileSync(folder + file, result);
  console.log(`${file}: ${totals.map((n) => Math.round(n)).join(' / ')} triangles, file ${((result.length - data.length) / 1000).toFixed(0)} KB larger`);
}
