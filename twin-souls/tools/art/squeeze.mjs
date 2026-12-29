/**
 * Makes the people's .glb files smaller, so that the game downloads faster. Run it after people.py:
 *
 *   node tools/art/squeeze.mjs            (every file in public/assets/people that is not squeezed yet)
 *   node tools/art/squeeze.mjs animals    (the same for public/assets/animals)
 *
 * It uses meshoptimizer, a free (MIT) library, and the standard EXT_meshopt_compression extension, so other tools can still
 * open the files. Points move by less than a tenth of a millimetre. The game unpacks them in src/player/People.ts.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MeshoptEncoder as M } from 'meshoptimizer/encoder';

const EXT = 'EXT_meshopt_compression', folder = fileURLToPath(new URL(`../../public/assets/${process.argv[2] ?? 'people'}/`, import.meta.url));
await M.ready;
const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
const files = readdirSync(folder).filter((f) => f.endsWith('.glb')); let before = 0, after = 0;

for (const file of files) {
  const data = readFileSync(folder + file), length = data.readUInt32LE(12), doc = JSON.parse(data.subarray(20, 20 + length).toString()), start = 28 + length;
  before += data.length;
  if (doc.extensionsUsed.includes(EXT)) { after += data.length; console.log(`${file}: already done`); continue; }
  const view = (i) => { const v = doc.bufferViews[doc.accessors[i].bufferView]; return Uint8Array.from(data.subarray(start + v.byteOffset, start + v.byteOffset + v.byteLength)); };
  const parts = [], views = []; let at = 0, plain = 0;
  const add = (raw, view, packed) => {
    const put = packed?.data ?? raw; while (at % 4) { parts.push(Buffer.alloc(1)); at++; }
    // The second buffer only says how large the unpacked data is. Nothing is stored for it.
    if (packed) { views.push({ buffer: 1, byteOffset: plain, byteLength: raw.byteLength, ...view, extensions: { [EXT]: { buffer: 0, byteOffset: at, byteLength: put.byteLength, byteStride: packed.stride, count: raw.byteLength / packed.stride, mode: packed.mode, ...(packed.filter ? { filter: packed.filter } : {}) } } }); plain += Math.ceil(raw.byteLength / 4) * 4; }
    else views.push({ buffer: 0, byteOffset: at, byteLength: put.byteLength, ...view });
    parts.push(Buffer.from(put)); at += put.byteLength; return views.length - 1;
  };
  for (const mesh of doc.meshes) {
    const p = mesh.primitives[0], a = doc.accessors[p.indices], raw = view(p.indices), list = Uint32Array.from(a.componentType === 5125 ? new Uint32Array(raw.buffer) : new Uint16Array(raw.buffer));
    // Points and triangles in the order that the graphics card meets them pack best, and also draw fastest.
    const [order, count] = M.reorderMesh(list, true, true);
    const sorted = (index) => { const old = view(index), size = old.length / doc.accessors[index].count, out = new Uint8Array(count * size); order.forEach((to, from) => { if (to !== 0xffffffff) out.set(old.subarray(from * size, (from + 1) * size), to * size); }); doc.accessors[index].count = count; return [out, size]; };
    for (const [name, index] of Object.entries(p.attributes)) {
      let [out, stride] = sorted(index), filter, target = { target: 34962 };
      if (name === 'POSITION' || name === 'TEXCOORD_0') { out = M.encodeFilterExp(new Float32Array(out.buffer), count, stride, name === 'POSITION' ? 15 : 14, 'SharedComponent'); filter = 'EXPONENTIAL'; }
      if (name === 'NORMAL') { const n = new Int16Array(out.buffer), f = Float32Array.from(n, (v, i) => (i % 4 === 3 ? 1 : v / 32767)); out = M.encodeFilterOct(f, count, 8, 10); filter = 'OCTAHEDRAL'; target.byteStride = 8; }
      doc.accessors[index].bufferView = add(out, target, { data: M.encodeGltfBuffer(out, count, stride, 'ATTRIBUTES', 0), stride, mode: 'ATTRIBUTES', filter });
    }
    const size = count > 65535 ? 4 : 2, sortedList = bytes(size === 4 ? list : Uint16Array.from(list)); a.componentType = size === 4 ? 5125 : 5123;
    a.bufferView = add(sortedList, { target: 34963 }, { data: M.encodeGltfBuffer(sortedList, list.length, size, 'TRIANGLES', 0), stride: size, mode: 'TRIANGLES' });
  }
  const bones = doc.accessors[doc.skins[0].inverseBindMatrices]; bones.bufferView = add(view(doc.skins[0].inverseBindMatrices), {});
  while (at % 4) { parts.push(Buffer.alloc(1)); at++; }
  doc.bufferViews = views; doc.buffers = [{ byteLength: at }, { byteLength: plain, extensions: { [EXT]: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) doc[k] = [...doc[k], EXT];
  let text = Buffer.from(JSON.stringify(doc)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, ' ')]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(at, 0); mid.writeUInt32LE(0x004e4942, 4);
  const result = Buffer.concat([head, text, mid, ...parts]); writeFileSync(folder + file, result); after += result.length;
  console.log(`${file}: ${(data.length / 1e6).toFixed(2)} MB to ${(result.length / 1e6).toFixed(2)} MB`);
}
console.log(`All: ${(before / 1e6).toFixed(1)} MB to ${(after / 1e6).toFixed(1)} MB`);
