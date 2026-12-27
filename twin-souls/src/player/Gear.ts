/** Weapons, scabbards, shields and cloaks: the equipment that is attached to a person's joints. */
import { Color3, CreateLathe, CreateSphere, Mesh, PBRMaterial, Quaternion, TransformNode, Vector3, VertexBuffer, VertexData, type Scene } from '@babylonjs/core';
import { MeshBatch } from '../world/MeshBatch';
import type { Materials } from '../world/Materials';
import type { Look } from './Appearance';

export interface Equipment { inHand: TransformNode[]; onBack: TransformNode[] }

/** A blade with a ridge, a groove and a real point. It runs along +z from the hand. */
function blade(scene: Scene, materials: Materials, parent: TransformNode, length: number, width: number, thick: number, dark: boolean): void {
  // Half of the cross-section: distance across and thickness. The other half mirrors it.
  const outline: [number, number][] = [[1, 0], [0.62, 0.72], [0.30, 1], [0.16, 0.45], [0, 0.40], [-0.16, 0.45], [-0.30, 1], [-0.62, 0.72], [-1, 0], [-0.62, -0.72], [-0.30, -1], [-0.16, -0.45], [0, -0.40], [0.16, -0.45], [0.30, -1], [0.62, -0.72]];
  const stations: [number, number, number][] = [[0.045, 1, 1], [length * 0.35, 0.93, 0.95], [length * 0.72, 0.80, 0.8], [length * 0.9, 0.60, 0.62], [length * 0.965, 0.32, 0.4], [length, 0.01, 0.05]];
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [], colours: number[] = [], normals: number[] = [], n = outline.length;
  for (let k = 0; k < stations.length - 1; k++) for (let i = 0; i < n; i++) {
    // Every facet has its own corners, so that its edges stay sharp in the light.
    const o = positions.length / 3;
    for (const [z, w, t] of [stations[k], stations[k + 1]]) for (const [a, b] of [outline[i], outline[(i + 1) % n]]) {
      positions.push(b * thick * t, a * width / 2 * w, z); uvs.push(z * 2, a * width * 2 + i * 0.13);
      const edge = Math.abs(a) > 0.6 ? 1.5 : Math.abs(a) < 0.2 ? 0.5 : 0.95, tone = dark ? edge * 0.34 : edge; colours.push(tone * (dark ? 0.95 : 1), tone * (dark ? 0.85 : 0.98), tone * (dark ? 1.15 : 0.94), 1);
    }
    indices.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const mesh = new Mesh('blade', scene), data = new VertexData(); data.positions = positions; data.uvs = uvs; data.indices = indices; data.colors = colours; data.normals = normals; data.applyToMesh(mesh);
  mesh.material = steel(scene, materials); mesh.parent = parent; mesh.receiveShadows = true; mesh.isPickable = false;
}
/** Polished metal, for edges that see use. */
function steel(scene: Scene, materials: Materials) {
  const old = scene.getMaterialByName('steel'); if (old) return old;
  const base = materials.get('metal'), m = base.clone('steel'); m.albedoTexture = base.albedoTexture; m.metallicTexture = base.metallicTexture; m.bumpTexture = null; m.useRoughnessFromMetallicTextureGreen = false; m.roughness = 0.42; m.metallic = 0.6; m.albedoColor = new Color3(1.7, 1.7, 1.8); m.backFaceCulling = false; return m;
}

/** The flame of a torch in somebody's hand. It is its own light, and takes none from anywhere else. */
function torchFire(scene: Scene): PBRMaterial {
  const old = scene.getMaterialByName('torch-fire') as PBRMaterial | null; if (old) return old;
  const m = new PBRMaterial('torch-fire', scene); m.metallic = 0; m.roughness = 1; m.albedoColor = Color3.Black(); m.emissiveColor = new Color3(1, 0.42, 0.1); m.disableLighting = true; m.backFaceCulling = false; return m;
}
/** Warm glass that seems to have a light inside it. */
function dawnglass(scene: Scene): PBRMaterial {
  const old = scene.getMaterialByName('dawnglass') as PBRMaterial | null; if (old) return old;
  const m = new PBRMaterial('dawnglass', scene); m.metallic = 0; m.roughness = 0.12; m.albedoColor = new Color3(1, 0.7, 0.35); m.emissiveColor = new Color3(1.6, 0.85, 0.3); return m;
}

export function equip(scene: Scene, materials: Materials, j: Record<string, TransformNode>, look: Look): Equipment {
  const gear: Equipment = { inHand: [], onBack: [] };
  const part = (parent: TransformNode, build: (b: MeshBatch) => void) => { const b = new MeshBatch(); build(b); b.build('gear', scene, materials.carried, parent, false); };
  const at = (parent: TransformNode, x: number, y: number, z: number, list?: TransformNode[]) => { const n = new TransformNode('gear', scene); n.parent = parent; n.position.set(x, y, z); list?.push(n); return n; };
  const sword = (parent: TransformNode, length: number, width: number, accent?: 'solara' | 'umbra') => {
    const lone = accent !== undefined && accent === look.lone, metal = accent === 'solara' && !lone ? 'gold' : 'metal', tone = lone ? 0.75 : accent === 'umbra' ? 0.3 : 1.1, big = width / 0.05; blade(scene, materials, parent, length, width, 0.0045 * Math.sqrt(big), accent === 'umbra' && !lone);
    part(parent, (b) => {
      // The guard's arms bend towards the blade and end in small knobs.
      for (const s of [-1, 1]) { b.beam(metal, [0, 0, 0.04], [0, s * 0.055 * big, 0.044], 0.017, { tint: tone }, 0.02); b.beam(metal, [0, s * 0.05 * big, 0.043], [0, s * 0.10 * big, 0.058], 0.013, { tint: tone }, 0.015); b.ball(metal, 0, s * 0.103 * big, 0.06, 0.02, 0.02, 0.02, { tint: tone }); }
      b.ball(metal, 0, 0, 0.042, 0.026, 0.045, 0.03, { tint: tone });
      const grip = 0.13 * Math.sqrt(big); for (let i = 0; i < 9; i++) b.ball('leather', 0, 0, 0.022 - i * grip / 9, 0.027, 0.032, grip / 9 * 1.7, { tint: i % 2 ? 0.28 : 0.38 });
      b.ball(metal, 0, 0, 0.012 - grip, 0.036, 0.05, 0.05, { tint: tone }); if (accent && !lone) b.ball(accent === 'solara' ? 'paper' : 'black', 0, 0, 0.012 - grip, 0.042, 0.022, 0.022, { tint: 1.4 });
    });
    // Broad black arms that sweep towards the blade, over the plain guard.
    if (accent === 'umbra' && look.nightiron) part(parent, (b) => { for (const s of [-1, 1]) { b.beam('black', [0, 0, 0.045], [0, s * 0.10, 0.06], 0.03, {}, 0.034); b.beam('black', [0, s * 0.09, 0.055], [0, s * 0.155, 0.14], 0.012, {}, 0.026); } b.ball('black', 0, 0, 0.05, 0.05, 0.07, 0.05); });
    // Two pairs of wings in black silver, spread over the plain guard.
    if (accent === 'umbra' && look.mothguard) part(parent, (b) => { for (const s of [-1, 1]) { b.beam('metal', [0, s * 0.02, 0.05], [0, s * 0.15, 0.15], 0.012, { tint: 0.3 }, 0.075); b.beam('metal', [0, s * 0.02, 0.05], [0, s * 0.12, 0.01], 0.012, { tint: 0.42 }, 0.055); b.ball('metal', 0, s * 0.10, 0.09, 0.022, 0.03, 0.03, { tint: 1.5 }); } b.ball('metal', 0, 0, 0.05, 0.045, 0.04, 0.09, { tint: 0.35 }); });
    // Two stems of iron bramble, wound round the plain guard, with thorns that point every way.
    if (accent === 'umbra' && look.thornguard) part(parent, (b) => {
      for (const s of [-1, 1]) for (const wind of [0, Math.PI]) {
        const at = (i: number): [number, number, number] => [Math.cos(i * 1.1 + wind) * 0.018, s * (0.012 + i * 0.022), 0.045 + Math.sin(i * 1.1 + wind) * 0.018 + i * i * 0.0011];
        for (let i = 0; i < 7; i++) { const p = at(i), q = at(i + 1); b.beam('black', p, q, 0.013, {}, 0.013); if (i % 2 === (wind ? 1 : 0)) b.beam('metal', p, [p[0] * 2.6, p[1] + s * 0.012, p[2] + 0.035], 0.003, { tint: 0.45 }, 0.011); }
      }
    });
    // Steel feathers, laid over the plain guard from the middle outwards, each a little shorter than the last.
    if (accent === 'umbra' && look.quill) part(parent, (b) => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = 0.25 + i * 0.24, l = 0.165 - i * 0.012; b.beam('metal', [0, s * 0.012, 0.045], [(i % 2 ? 0.006 : -0.006), s * (0.012 + Math.sin(t) * l), 0.045 + Math.cos(t) * l], 0.004, { tint: 0.7 + i * 0.12 }, 0.026); } b.ball('black', 0, 0, 0.045, 0.036, 0.05, 0.05); });
    // Black stone, chipped to shape: a wing on one side, and an open hand on the other.
    if (accent === 'umbra' && look.whinstone) part(parent, (b) => {
      for (let i = 0; i < 4; i++) b.beam('black', [0, 0.01, 0.045], [0, 0.07 + i * 0.028, 0.15 - i * 0.034], 0.016, { tint: 2.2 - i * 0.2 }, 0.03);
      b.ball('black', 0, -0.075, 0.055, 0.03, 0.075, 0.055, { tint: 2 }); for (let i = 0; i < 4; i++) b.beam('black', [0, -0.09, 0.04 + i * 0.012], [0, -0.155 - (i % 3 ? 0.012 : 0), 0.035 + i * 0.024], 0.013, { tint: 2.1 }, 0.013); b.beam('black', [0, -0.06, 0.06], [0, -0.085, 0.11], 0.014, { tint: 2 }, 0.014);
      b.ball('black', 0, 0, 0.048, 0.044, 0.05, 0.05, { tint: 1.6 });
    });
    // Two long keys, crossed where the blade begins, with their teeth outwards.
    if (accent === 'umbra' && look.keys) part(parent, (b) => {
      for (const s of [-1, 1]) {
        const x = s * 0.007, y = s * 0.15; b.beam('black', [x, -s * 0.085, 0.012], [x, y, 0.105], 0.014, { tint: 1.6 }, 0.014); for (const [k, l] of [[0.14, 0.034], [0.115, 0.026]]) b.beam('metal', [x, s * k, 0.012 + (k + 0.085) * 0.396], [x, s * (k - l * 0.37), 0.012 + (k + 0.085) * 0.396 + l], 0.009, { tint: 0.5 }, 0.012);
        for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, u = t + Math.PI / 4, c = -s * 0.106; b.beam('black', [x, c + Math.cos(t) * 0.022, 0.003 + Math.sin(t) * 0.022], [x, c + Math.cos(u) * 0.022, 0.003 + Math.sin(u) * 0.022], 0.009, { tint: 1.8 }, 0.009); }
      }
      b.ball('metal', 0, 0, 0.048, 0.04, 0.045, 0.045, { tint: 0.5 });
    });
    // A cup of green bronze, open towards the blade like the mouth of a bell, with a clapper hanging out of it on either side.
    if (accent === 'umbra' && look.bell) part(parent, (b) => {
      const green: [number, number, number] = [0.34, 0.62, 0.48]; for (const [z, r, w] of [[0.0, 0.03, 0.02], [0.02, 0.048, 0.018], [0.04, 0.066, 0.016], [0.058, 0.088, 0.014]]) for (let i = 0; i < 14; i++) { const t = i * Math.PI / 7, u = t + Math.PI / 7 * 1.05; b.beam('metal', [Math.cos(t) * r * 0.5, Math.sin(t) * r, z], [Math.cos(u) * r * 0.5, Math.sin(u) * r, z], w, { tint: green }, w); }
      for (const s of [-1, 1]) { b.beam('metal', [0, s * 0.07, 0.05], [0, s * 0.135, 0.02], 0.014, { tint: green }, 0.018); b.ball('metal', 0, s * 0.145, 0.016, 0.03, 0.036, 0.036, { tint: green }); }
    });
    // The latch of a cottage door: an iron ring, a thumb-piece, and a bar that would lift.
    if (accent === 'umbra' && look.latch) part(parent, (b) => {
      const iron = { tint: 0.55 }; for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, u = t + Math.PI / 8 * 1.06; b.beam('metal', [0, Math.cos(t) * 0.074, 0.05 + Math.sin(t) * 0.05], [0, Math.cos(u) * 0.074, 0.05 + Math.sin(u) * 0.05], 0.013, iron, 0.02); }
      b.beam('metal', [0.012, -0.15, 0.052], [0.012, 0.135, 0.052], 0.013, { tint: 0.75 }, 0.024); b.beam('metal', [0.012, 0.135, 0.052], [0.012, 0.155, 0.092], 0.013, { tint: 0.75 }, 0.02); b.ball('metal', 0.012, -0.155, 0.052, 0.022, 0.036, 0.036, { tint: 0.85 });
    });
    // The stub of a candle in a gold cup, and it is lit.
    if (accent === 'solara' && look.candle) {
      const z = -0.03 - 0.13 * Math.sqrt(big), flame = CreateSphere('candle', { diameterX: 0.022, diameterY: 0.022, diameterZ: 0.05, segments: 10 }, scene); flame.parent = parent; flame.position.z = z - 0.035; flame.material = dawnglass(scene); flame.isPickable = false;
      part(parent, (b) => { b.beam('paper', [0, 0, z + 0.022], [0, 0, z - 0.014], 0.028, { tint: [1.3, 1.2, 1] }, 0.028); for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, u = t + Math.PI / 5, c = Math.cos(t), d = Math.sin(t); b.beam('gold', [c * 0.03, d * 0.03, z + 0.008], [Math.cos(u) * 0.03, Math.sin(u) * 0.03, z + 0.008], 0.008, { tint: 1.3 }); b.beam('gold', [c * 0.014, d * 0.014, z + 0.034], [c * 0.03, d * 0.03, z + 0.008], 0.008, { tint: 1.1 }); } });
    }
    // A small light in a gold cage with a pointed roof, like a lantern for a doll's house.
    if (accent === 'solara' && look.nightlight) {
      const z = -0.024 - 0.13 * Math.sqrt(big), flame = CreateSphere('nightlight', { diameterX: 0.028, diameterY: 0.028, diameterZ: 0.044, segments: 10 }, scene); flame.parent = parent; flame.position.z = z; flame.material = dawnglass(scene); flame.isPickable = false;
      part(parent, (b) => { for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.beam('gold', [x * 0.022, y * 0.022, z - 0.03], [x * 0.022, y * 0.022, z + 0.03], 0.006, { tint: 1.3 }); b.beam('gold', [x * 0.026, y * 0.026, z - 0.03], [0, 0, z - 0.062], 0.007, { tint: 1.2 }); } for (const e of [-0.031, 0.031]) b.box('gold', 0, -0.028, z + e, 0.056, 0.056, 0.007, { tint: 1.2 }); b.ball('gold', 0, 0, z - 0.066, 0.014, 0.014, 0.014, { tint: 1.4 }); });
    }
    // A lamp-glass, taller than it is wide, standing in a ring of gold.
    if (accent === 'solara' && look.lampglass) {
      const z = -0.026 - 0.13 * Math.sqrt(big), ball = CreateSphere('lampglass', { diameterX: 0.05, diameterY: 0.05, diameterZ: 0.082, segments: 14 }, scene); ball.parent = parent; ball.position.z = z; ball.material = dawnglass(scene); ball.isPickable = false;
      part(parent, (b) => { for (const [o, r] of [[0.026, 0.024], [0.034, 0.019], [-0.036, 0.014]]) for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, u = t + Math.PI / 5; b.beam('gold', [Math.cos(t) * r, Math.sin(t) * r, z + o], [Math.cos(u) * r, Math.sin(u) * r, z + o], 0.007, { tint: 1.3 }); } b.beam('gold', [0, 0, z - 0.034], [0, 0, z - 0.056], 0.012, { tint: 1.2 }, 0.005); });
    }
    // Amber in a claw of gold, with something yellow in the middle of it.
    if (accent === 'solara' && look.amber) {
      const z = -0.018 - 0.13 * Math.sqrt(big), ball = CreateSphere('amber', { diameterX: 0.05, diameterY: 0.05, diameterZ: 0.068, segments: 12 }, scene); ball.parent = parent; ball.position.z = z; ball.material = dawnglass(scene); ball.isPickable = false;
      part(parent, (b) => { for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + 0.4, c = Math.cos(t), d = Math.sin(t); b.beam('gold', [c * 0.012, d * 0.012, z + 0.042], [c * 0.031, d * 0.031, z], 0.007, { tint: 1.1 }); b.beam('gold', [c * 0.031, d * 0.031, z], [c * 0.016, d * 0.016, z - 0.034], 0.006, { tint: 1.1 }); } });
    }
    // A ball of glass, cut in rings like the lens of a lighthouse.
    if (accent === 'solara' && look.lens) {
      const z = -0.016 - 0.13 * Math.sqrt(big), ball = CreateSphere('lens', { diameter: 0.06, segments: 16 }, scene); ball.parent = parent; ball.position.z = z; ball.material = dawnglass(scene); ball.isPickable = false;
      part(parent, (b) => { for (const [o, r] of [[-0.02, 0.026], [-0.007, 0.034], [0.007, 0.034], [0.02, 0.026]]) for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, u = t + Math.PI / 6; b.beam('gold', [Math.cos(t) * r, Math.sin(t) * r, z + o], [Math.cos(u) * r, Math.sin(u) * r, z + o], 0.005, { tint: 1.3 }); } });
    }
    // A lamp in a cage of gold bars.
    if (accent === 'solara' && look.beacon) {
      const z = -0.02 - 0.13 * Math.sqrt(big), lamp = CreateSphere('beacon', { diameter: 0.044, segments: 12 }, scene); lamp.parent = parent; lamp.position.z = z; lamp.material = dawnglass(scene); lamp.isPickable = false;
      part(parent, (b) => { for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3, c = Math.cos(t) * 0.031, d = Math.sin(t) * 0.031; b.beam('gold', [c, d, z - 0.034], [c, d, z + 0.034], 0.007, { tint: 1.3 }); } for (const e of [-0.036, 0.036]) b.ball('gold', 0, 0, z + e, 0.07, 0.07, 0.014, { tint: 1.2 }); b.ball('gold', 0, 0, z - 0.05, 0.02, 0.02, 0.022, { tint: 1.4 }); });
    }
    // A yellow stone with eight short rays round it.
    if (accent === 'solara' && look.noonstone) {
      const z = -0.012 - 0.13 * Math.sqrt(big), stone = CreateSphere('noonstone', { diameter: 0.05, segments: 12 }, scene); stone.parent = parent; stone.position.z = z; stone.material = dawnglass(scene); stone.isPickable = false;
      part(parent, (b) => { for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, c = Math.cos(t), d = Math.sin(t); b.beam('gold', [c * 0.022, d * 0.022, z], [c * (i % 2 ? 0.046 : 0.058), d * (i % 2 ? 0.046 : 0.058), z], 0.009, { tint: 1.3 }); } });
    }
    if (accent === 'solara' && look.dawnglass) { const glass = CreateSphere('dawnglass', { diameter: 0.062, segments: 12 }, scene); glass.parent = parent; glass.position.z = -0.006 - 0.13 * Math.sqrt(big); glass.material = dawnglass(scene); glass.isPickable = false; }
  };
  // The palm closes around the grip a little below the wrist, towards the thumb.
  const hand = (side: 'L' | 'R') => at(j[`hand${side}`], (side === 'L' ? 1 : -1) * 0.028, -0.082, 0.012, gear.inHand);
  if (look.weapon === 'twin') {
    sword(hand('L'), 0.95, 0.05, 'solara'); sword(hand('R'), 0.95, 0.05, 'umbra');
    for (const [s, accent] of [[-1, 'solara'], [1, 'umbra']] as const) {
      // Scabbards on the back. The hilts rise over the shoulders.
      const back = at(j.chest, s * 0.115, 0.37, -0.20, gear.onBack), down = new Vector3(-s * 0.36, -1, -0.10).normalize(), across = new Vector3(1, -s * 0.36, 0).normalize(); back.rotationQuaternion = Quaternion.RotationQuaternionFromAxis(Vector3.Cross(across, down), across, down); sword(back, 0.8, 0.05, accent);
      const sheath = at(j.chest, back.position.x, back.position.y, back.position.z); sheath.rotationQuaternion = back.rotationQuaternion.clone();
      part(sheath, (b) => {
        const lone = accent === look.lone, t: [number, number, number] = accent === 'solara' ? [0.6, 0.42, 0.3] : [0.2, 0.17, 0.2];
        b.beam('leather', [0, 0, 0.07], [0, 0, 0.90], 0.026, { tint: t }, 0.062); b.beam('leather', [0, 0, 0.07], [0, 0, 0.90], 0.034, { tint: t }, 0.036);
        const m = accent === 'solara' && !lone ? 'gold' : 'metal', k = accent === 'solara' ? 0.9 : 0.4; for (const z of [0.075, 0.30, 0.56]) b.beam(m, [0, 0, z], [0, 0, z + 0.03], 0.039, { tint: k }, 0.068); b.beam(m, [0, 0, 0.84], [0, 0, 0.92], 0.036, { tint: k }, 0.058); b.ball(m, 0, 0, 0.925, 0.03, 0.04, 0.04, { tint: k });
      });
    }
  } else if (look.weapon === 'sword') sword(hand('R'), 0.86, 0.055);
  else if (look.weapon === 'greatsword') sword(hand('R'), 1.35, 0.13);
  else if (look.weapon === 'hammer') part(hand('R'), (b) => { b.beam('wood', [0, 0, -0.12], [0, 0, 0.44], 0.028, { tint: 3 }, 0.036); b.box('metal', 0, -0.10, 0.42, 0.065, 0.19, 0.065, { tint: 0.6, rough: 0.003 }); b.box('metal', 0, -0.012, 0.415, 0.05, 0.024, 0.085, { tint: 0.35 }); });
  if (look.torch) { const t = hand('L'); part(t, (b) => { b.beam('wood', [0, 0, -0.12], [0, 0, 0.42], 0.026, { tint: 0.6 }, 0.034); b.beam('cloth', [0, 0, 0.38], [0, 0, 0.52], 0.06, { tint: [0.12, 0.07, 0.04] }); }); const fire = CreateLathe('torch-fire', { shape: [[0, 0], [0.05, 0.05], [0.055, 0.1], [0.035, 0.18], [0.012, 0.27], [0, 0.32]].map(([r, h]) => new Vector3(r, h, 0)), tessellation: 10, closed: true }, scene); fire.parent = t; fire.position.z = 0.42; fire.rotation.x = Math.PI / 2; fire.material = torchFire(scene); fire.isPickable = false; }
  // Three overlapping plates on each shoulder, and a strap across to hold them.
  if (look.plates) part(at(j.chest, 0, 0, 0), (b) => { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.ball('metal', s * (0.165 + i * 0.022), 0.295 - i * 0.045, -0.005, 0.135 + i * 0.012, 0.075, 0.18 + i * 0.012, { tint: 0.75 - i * 0.12 }); b.ball('gold', s * 0.15, 0.335, 0.03, 0.022, 0.016, 0.022, { tint: 0.9 }); } });
  // A thread of gold round the edge of every plate, and nothing at all where the badge should be.
  if (look.thread) part(at(j.chest, 0, 0, 0), (b) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) { const t = -1.3 + k * 0.33, u = t + 0.36, x = s * (0.228 + i * 0.026), y = 0.29 - i * 0.047, r = 0.09 + i * 0.006; b.beam('gold', [x, y + Math.cos(t) * 0.03, Math.sin(t) * r], [x, y + Math.cos(u) * 0.03, Math.sin(u) * r], 0.007, { tint: 1.35 }, 0.007); } for (let k = 0; k < 9; k++) { const t = -1.2 + k * 0.27, u = t + 0.28, y = (v: number) => 0.235 - Math.cos(v) * 0.05; b.beam('gold', [Math.sin(t) * 0.15, y(t), 0.135 + Math.cos(t) * 0.02], [Math.sin(u) * 0.15, y(u), 0.135 + Math.cos(u) * 0.02], 0.007, { tint: 1.35 }, 0.007); } });
  // The badge of the Ninth, which is nine small studs round a sun, and one dent that nobody has beaten out.
  if (look.ninth) part(at(j.chest, 0.06, 0.18, 0.15), (b) => { b.ball('metal', 0, 0, 0, 0.12, 0.12, 0.03, { tint: 0.55 }); b.ball('gold', 0, 0, 0.012, 0.05, 0.05, 0.02, { tint: 1.2 }); for (let i = 0; i < 9; i++) { const t = i * Math.PI * 2 / 9; b.ball('gold', Math.cos(t) * 0.043, Math.sin(t) * 0.043, 0.011, 0.013, 0.013, 0.012, { tint: 1.3 }); } });
  // The crown of Ostrey is a plain gold ring with eight points. The first one is older, and too small, and has nearly come apart.
  // The figure's own robe is stiff, and his bare knees come through it when he kneels. Under it these do not show.
  if (look.robe) for (const side of ['L', 'R'] as const) { const knee = j[`knee${side}`].position; part(at(j[`leg${side}`], knee.x / 2, knee.y / 2 - 0.02, 0.01), (b) => b.ball('cloth', 0, 0, 0, 0.24, Math.abs(knee.y) + 0.24, 0.25, { tint: [0.3, 0.02, 0.03] })); }
  if (look.crown) part(at(j.head, 0, 0, 0), (b) => {
    const first = look.crown === 'first', y = 0.17, r = first ? 0.092 : 0.118, tint = first ? 0.55 : 1.25;
    for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, u = t + Math.PI / 8 * 1.08; if (first && i === 5) continue; b.beam('gold', [Math.cos(t) * r, y, Math.sin(t) * r - 0.005], [Math.cos(u) * r, y, Math.sin(u) * r - 0.005], 0.02, { tint }, 0.034); if (i % 2 === 0) b.beam('gold', [Math.cos(t) * r, y + 0.012, Math.sin(t) * r - 0.005], [Math.cos(t) * r * 1.08, y + (i % 4 ? 0.06 : 0.09), Math.sin(t) * r * 1.08 - 0.005], 0.018, { tint }, 0.012); }
  });
  // A round of red wax over the heart, on a plate of its own.
  if (look.seal) part(at(j.chest, 0.055, 0.17, 0.155), (b) => { b.ball('metal', 0, 0, 0, 0.13, 0.13, 0.03, { tint: 0.4 }); b.ball('cloth', 0, 0, 0.012, 0.1, 0.1, 0.026, { tint: [0.9, 0.05, 0.03] }); b.ball('cloth', 0, 0, 0.022, 0.05, 0.05, 0.016, { tint: [0.5, 0.02, 0.02] }); });
  // Worn over the glove, on the finger next to the smallest.
  if (look.ring) part(at(j.gripAL, 0, 0, 0), (b) => b.cylinder('gold', 0, -0.022, -0.012, 0.027, 0.01, { sides: 12, tint: 1.4 }));
  if (look.shield) {
    // A round shield of boards with an iron rim, held in front of the forearm.
    const s = at(j.elbowL, -0.075, -0.17, 0.02); part(s, (b) => {
      const R = 0.33; for (let i = -4; i <= 4; i++) { const y = i * 0.073, h = Math.sqrt(R * R - y * y * 0.96) * 2; b.box('siding', 0, y - 0.036, 0, 0.018, 0.071, h * 0.985, { tint: Math.abs(i) % 2 ? [1.5, 0.22, 0.18] : [1.25, 0.18, 0.15], rough: 0.002 }); }
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = (i + 1.05) / 28 * Math.PI * 2; b.beam('metal', [-0.002, Math.sin(a) * R, Math.cos(a) * R], [-0.002, Math.sin(c) * R, Math.cos(c) * R], 0.026, { tint: 0.7 }, 0.03); if (i % 4 === 0) b.ball('metal', -0.016, Math.sin(a) * (R - 0.002), Math.cos(a) * (R - 0.002), 0.012, 0.018, 0.018, { tint: 1 }); }
      b.ball('metal', -0.012, 0, 0, 0.10, 0.17, 0.17, { tint: 0.9 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.ball('metal', -0.014, Math.sin(a) * 0.105, Math.cos(a) * 0.105, 0.012, 0.018, 0.018, { tint: 1 }); }
    });
  }
  return gear;
}

const cloths = new WeakMap<Materials, PBRMaterial>();
/** Every cloak shares one cloth, because the colour is in the corners of the mesh. One for each cloak would stay in memory after its owner had gone. */
function cloakCloth(materials: Materials): PBRMaterial {
  let m = cloths.get(materials); if (m) return m;
  const base = materials.get('cloth'); m = base.clone('cloak-cloth'); const own = base.getActiveTextures(); for (const copy of [m.albedoTexture, m.bumpTexture, m.metallicTexture]) if (copy && !own.includes(copy)) copy.dispose();
  m.albedoTexture = base.albedoTexture; m.bumpTexture = base.bumpTexture; m.metallicTexture = base.metallicTexture; m.backFaceCulling = false; m.twoSidedLighting = true; cloths.set(materials, m); return m;
}

/** A sheet of heavy cloth whose points sway behind the body. Not a full cloth simulation, but it reads as one from behind. */
export class Cloak {
  private static readonly W = 26;
  private static readonly H = 20;
  private readonly mesh: Mesh;
  private readonly positions: Float32Array;
  private readonly normals: Float32Array;
  private readonly indices: number[] = [];
  private lift = 0;

  constructor(scene: Scene, materials: Materials, parent: TransformNode, colour: [number, number, number]) {
    const { W, H } = Cloak, count = (W + 1) * (H + 1), uvs: number[] = [], colours: number[] = [];
    this.positions = new Float32Array(count * 3); this.normals = new Float32Array(count * 3);
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      uvs.push(x / W * 3.6, -y / H * 6);
      const v = y / H, valley = 0.72 + 0.34 * Math.cos(Cloak.fold(x / W * 2 - 1) + Math.PI), mud = 1 - 0.55 * v * v * v * (0.6 + 0.4 * Math.sin(x * 1.7)), tone = (1 - (1 - valley) * Math.min(1, v * 3)) * mud;
      colours.push(colour[0] * tone, colour[1] * tone, colour[2] * tone, 1);
      if (x < W && y < H) { const a = y * (W + 1) + x; this.indices.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); }
    }
    this.mesh = new Mesh('cloak', scene);
    this.mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true); this.mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true);
    this.mesh.setVerticesData(VertexBuffer.UVKind, uvs); this.mesh.setVerticesData(VertexBuffer.ColorKind, colours); this.mesh.setIndices(this.indices);
    this.mesh.material = cloakCloth(materials); this.mesh.parent = parent; this.mesh.receiveShadows = true; this.mesh.isPickable = false; this.mesh.alwaysSelectAsActiveMesh = true;
  }
  /** Where across the cloak its folds lie. Uneven spacing looks like cloth; even spacing looks like corrugated iron. */
  private static fold(u: number): number { return u * 11 + Math.sin(u * 4.3 + 1) * 1.3; }

  update(time: number, speed: number, lean: number, dt: number): void {
    const { W, H } = Cloak, wanted = Math.min(0.55, speed * 0.062); this.lift += (wanted - this.lift) * (1 - Math.exp(-dt * 6));
    for (let y = 0, i = 0; y <= H; y++) for (let x = 0; x <= W; x++, i += 3) {
      const u = x / W * 2 - 1, v = y / H, flutter = 0.012 + Math.min(speed, 7) * 0.011, swing = (this.lift + lean) * v * v * 0.9 + v * 0.05;
      const wave = Math.sin(time * (1.6 + speed * 0.9) - v * 5 + u * 1.6) * flutter * v + Math.cos(Cloak.fold(u)) * (0.010 + 0.024 * v) * Math.min(1, v * 4), hem = v === 1 ? Math.sin(x * 2.3) * 0.012 + Math.sin(x * 0.9) * 0.012 : 0;
      this.positions[i] = u * (0.205 + v * 0.13) * (1 - 0.12 * Math.sin(v * Math.PI));
      this.positions[i + 1] = 0.33 - u * u * 0.035 - (v * 1.16 + hem) * Math.cos(swing * 0.75);
      // Lies over the shoulders at the top and hangs clear of the scabbards below.
      this.positions[i + 2] = -0.118 + u * u * (0.06 - v * 0.02) - Math.sin(Math.min(1, v * 5) * Math.PI / 2) * 0.165 - Math.min(1, Math.max(0, v - 0.1) * 3) * 0.075 - v * 1.05 * Math.sin(swing) - wave;
    }
    VertexData.ComputeNormals(this.positions, this.indices, this.normals);
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions); this.mesh.updateVerticesData(VertexBuffer.NormalKind, this.normals);
  }
  dispose(): void { this.mesh.dispose(); }
}
