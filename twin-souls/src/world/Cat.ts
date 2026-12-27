/**
 * The cat. Her body, coat and bones are made by tools/art/cat.py. CatMoves.ts says how a cat moves, and this file puts it on
 * the model and draws the fur. Where she goes is decided in story/CityLife.ts.
 *
 * The fur is a trick as old as 3D games: the skin is drawn again and again, each time a little larger, and each time only where
 * the hairs are still long enough to reach. Sixteen thin layers look like thousands of hairs.
 *
 * Tell her where to go with walk() and place(), and set `resting` to make her sit, as with any Animal. She does the rest by
 * herself: sitting when nothing happens, washing, looking about, blinking, and flicking her tail.
 */
import { type AbstractMesh, BoundingInfo, Color3, Mesh, PBRMaterial, Quaternion, Texture, TransformNode, Vector3, VertexData, type Scene } from '@babylonjs/core';
import { asset } from '../game/Assets';
import { createSkeleton, type Piece } from '../player/People';
import { Creature } from './Animals';
import { angleOf, ARCHED, ASLEEP, bendLeg, blend, catGait, catStride, copy, LOAF, SIT, STAND, STROKED, type CatPose, type LegShape, type Paw } from './CatMoves';
import { MoonEdgePlugin } from './Shaders';

/** A big cat, so that the player can find her in a street. */
export const CAT_SIZE = 1.3;
const LAYERS = 16, CUT = 0.1, LONGEST = 0.016;
/** Beyond the first distance half of the layers are drawn, and beyond the second none. In metres. */
const NEAR = 5, FAR = 22, WHISKERS = 3;
const LEGS = [['scapL', 'armL', 'elbowL', 'wristL', 'pawL'], ['scapR', 'armR', 'elbowR', 'wristR', 'pawR'], ['', 'thighL', 'kneeL', 'hockL', 'footL'], ['', 'thighR', 'kneeR', 'hockR', 'footR']];
const TAIL = Array.from({ length: 9 }, (_, i) => `tail${i + 1}`);
const LID_OPEN = -0.62, LID_SHUT = 0.72;
/** The head is made slightly larger than life, which is how people remember cats. */
const HEAD = 1.12;

interface Leg { shoulder: TransformNode | null; joints: TransformNode[]; shape: LegShape; /** Length from the heel to the ball of the foot. */ heel: number; /** The angle of each bone as the model was made. */ rest: number[]; parent: TransformNode }

export class Cat extends Creature {
  /** Curled up with her eyes shut. Only while resting. */
  asleep = false;
  /** Frightened. Running, it keeps low with its ears flat. Standing, it arches its back. */
  scared = false;
  /** What she turns her head to, when she feels like it. */
  watching: { x: number; y: number; z: number } | null = null;
  private readonly body: TransformNode;
  private readonly joints: Record<string, TransformNode>;
  private readonly legs: Leg[];
  private readonly fur: Mesh[] = [];
  private whiskers: AbstractMesh | null = null;
  private time = Math.random() * 50;
  private cycle = 0;
  private pace = 0;
  /** How much of the present pose is walking, from 0 to 1. */
  private going = 0;
  private stillFor = 0;
  private strokedFor = 0;
  private pose: CatPose = copy(STAND);
  private readonly last = { x: 0, z: 0, yaw: 0 };
  private head = { yaw: 0, pitch: 0, wait: 0 };
  private washing = 0;
  private washIn = 9;
  private blink = 0;
  private blinkIn = 2;
  private twitch = 0;
  private flick = 0;

  constructor(scene: Scene, x: number, y: number, z: number, yaw = 0) {
    super('animal:cat', scene, x, y, z, yaw); this.root.scaling.setAll(CAT_SIZE);
    this.body = new TransformNode('cat:body', scene); this.body.parent = this.root;
    const { model, joints, skeleton } = createSkeleton(scene, 'cat', this.body); this.joints = joints;
    const add = (p: Piece, name: string, shape: Partial<Piece>, material: PBRMaterial): Mesh => {
      const mesh = new Mesh(name, scene), data = new VertexData(), s = { ...p, ...shape };
      data.positions = s.positions; data.normals = s.normals; data.uvs = s.uvs; data.colors = s.colours; data.indices = s.indices; data.matricesIndices = s.joints; data.matricesWeights = s.weights; data.applyToMesh(mesh);
      mesh.skeleton = skeleton; mesh.numBoneInfluencers = 4; mesh.parent = this.body; mesh.material = material; mesh.isPickable = false; mesh.receiveShadows = name !== 'catWhisker'; mesh.hasVertexAlpha = false;
      mesh.setBoundingInfo(new BoundingInfo(new Vector3(-0.35, -0.1, -0.6), new Vector3(0.35, 0.7, 0.5))); return mesh;
    };
    const look = looks(scene);
    for (const p of model.pieces) {
      if (p.material !== 'catCoat') {
        this.meshes.push(add(p, p.material, p.material === 'catWhisker' ? { colours: p.colours.map((_, i) => i % 4 === 3 ? 1 - p.uvs[(i >> 2) * 2] * 0.9 : 1), normals: p.normals.map((_, i) => i % 3 === 1 ? 1 : 0) } : { colours: p.colours.map(() => 1) }, look[p.material]));
        if (p.material === 'catWhisker') { this.whiskers = this.meshes[this.meshes.length - 1]; (this.whiskers as Mesh).hasVertexAlpha = true; } // They fade towards their tips.
        continue;
      }
      this.meshes.push(add(p, 'catSkin', { colours: p.colours.map((_, i) => i % 4 === 3 ? 1 : 0.62) }, look.catSkin));
      for (const odd of [0, 1]) { const m = add(p, `catFur${odd}`, layers(p, odd), look.catFur); m.hasVertexAlpha = true; this.fur.push(m); }
    }
    this.legs = LEGS.map(([shoulder, ...names]): Leg => {
      const j = names.map((n) => joints[n]), [, b, c, d] = j.map((n) => n.position), long = (v: Vector3) => Math.hypot(v.y, v.z);
      return { shoulder: joints[shoulder] ?? null, joints: j, shape: { upper: long(b), lower: long(c) }, heel: long(d), rest: [b, c, d].map((v) => angleOf(v.y, v.z)), parent: joints[shoulder || 'hips'] };
    });
    joints.head.scaling.setAll(HEAD); this.last = { x, z, yaw }; this.show(); this.update(0);
  }

  /** Being stroked: she stands up under the hand and shuts her eyes. */
  stroke(seconds: number): void { this.strokedFor = seconds; this.washing = 0; }
  get stroked(): boolean { return this.strokedFor > 0; }
  /** Starts to wash a paw, if she is sitting. */
  wash(seconds = 5): void { this.washing = seconds; }

  update(dt: number): void {
    this.time += dt;
    // How fast is she really moving? Measured, so that the paws match the ground however she is being moved.
    const moved = Math.hypot(this.x - this.last.x, this.z - this.last.z), turned = Math.abs(Math.atan2(Math.sin(this.yaw - this.last.yaw), Math.cos(this.yaw - this.last.yaw))); this.last.x = this.x; this.last.z = this.z; this.last.yaw = this.yaw;
    const jumped = moved > 1, speed = jumped || !dt ? 0 : moved / dt / CAT_SIZE, turning = jumped || !dt ? 0 : Math.min(3, turned / dt), wanted = Math.max(speed, turning > 0.4 ? 0.3 : 0), soon = (rate: number) => 1 - Math.exp(-dt * rate);
    this.pace += (wanted - this.pace) * soon(wanted > this.pace ? 14 : 9); const moving = wanted > 0.08;
    this.cycle += dt * this.pace / catStride(this.pace); this.going += ((moving ? 1 : 0) - this.going) * soon(moving ? 14 : 9);
    this.stillFor = moving ? 0 : this.stillFor + dt; this.strokedFor = Math.max(0, this.strokedFor - dt);
    this.pose = blend(this.pose, this.still(dt), jumped ? 1 : soon(this.stroked ? 7 : 5.5));
    this.wear(this.going > 0.002 ? blend(this.pose, this.steps(speed), this.going) : this.pose);
  }
  private steps(speed: number): CatPose {
    const p = catGait(this.cycle, this.pace);
    if (speed < 0.08) p.paws.forEach((q, i) => { q.z = STAND.paws[i].z; }); // Turning on the spot: the paws step up and down.
    if (this.scared) { p.height -= 0.03; p.ears = 1; p.tail = -0.1; p.neck += 0.2; }
    return p;
  }

  /** What she does when she is not going anywhere. */
  private still(dt: number): CatPose {
    const t = this.time, sits = this.resting || this.stillFor > 2.2, settled = this.stillFor > 28 || this.asleep, p = copy(this.stroked ? STROKED : this.scared ? ARCHED : !sits ? STAND : this.asleep && this.resting ? ASLEEP : settled ? LOAF : SIT), sleeping = p.lids === 1;
    // Breathing, and purring under a hand.
    const breath = Math.sin(t * (sleeping ? 1.5 : 2.4)); p.height += breath * 0.0012; p.chest += breath * 0.008;
    if (this.stroked) { const push = Math.sin(t * 2.6); p.height += push * 0.005; p.neck += push * 0.09; p.tilt = Math.sin(t * 1.3) * 0.22; p.look = Math.sin(t * 1.3 + 1) * 0.2; p.sway = push * 0.05; p.wrap += Math.sin(t * 9) * 0.02; p.paws[0].y += Math.max(0, Math.sin(t * 3.1)) * 0.012; p.paws[1].y += Math.max(0, -Math.sin(t * 3.1)) * 0.012; }
    // The tip of the tail is never quite still.
    if ((this.flick -= dt) < -1.6) this.flick = 1.5 + Math.random() * 5; if (this.flick < 0 && !sleeping) p.wrap += Math.sin(this.flick / 1.6 * Math.PI) * 0.07 * Math.sin(t * 5);
    if ((this.twitch -= dt) < -0.16) this.twitch = 2 + Math.random() * 6; if (this.twitch < 0) p.ears += 0.4;
    if ((this.blinkIn -= dt) < 0) { this.blink = 0.26; this.blinkIn = 2.5 + Math.random() * 4; } this.blink = Math.max(0, this.blink - dt);
    if (sleeping || this.stroked || this.scared) return p;
    // Washing: a front paw comes up to the mouth, and the head bobs over it.
    if (this.washing > 0) this.washing -= dt; else if (sits && !settled && this.stillFor > 7 && (this.washIn -= dt) < 0) { this.washIn = 12 + Math.random() * 14; this.washing = 4 + Math.random() * 3; }
    if (this.washing > 0.5 && sits && !settled) {
      const lick = Math.sin(t * 7.5); p.paws[1] = { x: 0.010, y: 0.200 + lick * 0.007, z: 0.150, heel: -2.3 }; p.neck += 0.34; p.nape += 0.2; p.head += 0.26 + lick * 0.09; p.look = 0.14; p.tilt = -0.12; p.lids = 0.62; return p;
    }
    if ((this.head.wait -= dt) < 0) this.glance(); p.look += this.head.yaw; p.head += this.head.pitch; p.tilt += this.head.yaw * -0.12;
    return p;
  }
  /** Picks something new to look at: often whatever she is watching, and otherwise nothing in particular. */
  private glance(): void {
    this.head.wait = 1.2 + Math.random() * 3.2; const w = this.watching; this.head.yaw = (Math.random() - 0.5) * 1.5; this.head.pitch = (Math.random() - 0.6) * 0.3; if (!w || Math.random() > 0.6) return;
    const yaw = Math.atan2(w.x - this.x, w.z - this.z) - this.yaw, side = Math.atan2(Math.sin(yaw), Math.cos(yaw)); if (Math.abs(side) > 1.7) return;
    this.head.yaw = Math.max(-1.05, Math.min(1.05, side)); this.head.pitch = Math.max(-0.55, Math.min(0.3, -Math.atan2(w.y - this.y - 0.4, Math.max(0.3, this.distanceTo(w.x, w.z))) * 0.8));
  }

  // --- Putting a pose on the bones -----------------------------------------------

  private wear(p: CatPose): void {
    const j = this.joints; j.hips.position.set(0, p.height, p.along); j.hips.rotation.set(p.hips, 0, 0);
    for (const n of ['loin', 'back', 'chest'] as const) j[n].rotation.set(p[n], p.sway / 3 + (n === 'chest' ? p.look * 0.08 : 0), 0);
    j.neck.rotation.set(p.neck, p.look * 0.3, 0); j.nape.rotation.set(p.nape, p.look * 0.3, 0); j.head.rotation.set(p.head, p.look * 0.35, p.tilt);
    TAIL.forEach((n, i) => { const tip = i / 8; j[n].rotation.set(i ? p.curl * (1 + tip * 0.8) : p.tail, i ? p.wrap * (0.6 + tip * 0.7) : p.wrap * 0.4, 0); });
    for (const [side, s] of [['L', -1], ['R', 1]] as const) {
      j[`ear${side}`].rotation.set(p.ears * -0.5, s * p.ears * 0.5, s * p.ears * -0.55);
      j[`lid${side}`].rotation.x = LID_OPEN + (LID_SHUT - LID_OPEN) * Math.max(p.lids, this.blink > 0 ? Math.sin(this.blink / 0.26 * Math.PI) : 0);
    }
    const front = p.hips + p.loin + p.back + p.chest; this.body.computeWorldMatrix(true);
    this.legs.forEach((leg, i) => this.reach(leg, p.paws[i], i > 1 ? p.hips : front, i > 1));
  }
  /** Bends one leg so that its paw is where the pose wants it, flat on the ground. `pitch` is that of the part of the back it hangs from. */
  private reach(leg: Leg, paw: Paw, pitch: number, hind: boolean): void {
    if (leg.shoulder) { const swing = (STAND.paws[0].z - paw.z) * 1.6 + pitch * -0.35; leg.shoulder.rotation.x = Math.max(-0.45, Math.min(0.45, swing)); pitch += leg.shoulder.rotation.x; }
    const [top, middle, heel, foot] = leg.joints; leg.parent.computeWorldMatrix(true); const back = leg.parent.getWorldMatrix().clone().invert(), world = this.body.getWorldMatrix();
    const inside = (y: number, z: number) => Vector3.TransformCoordinates(Vector3.TransformCoordinates(new Vector3(paw.x, y, z), world), back).subtractInPlace(top.position);
    const ankle = inside(paw.y + Math.cos(paw.heel) * leg.heel, paw.z - Math.sin(paw.heel) * leg.heel), out = Math.atan2(ankle.x, -ankle.y), drop = -Math.hypot(ankle.x, ankle.y);
    const lean = Math.max(-0.5, Math.min(0.5, Math.abs(ankle.y) < 0.02 ? 0 : out)), [a, b] = bendLeg(leg.shape, ankle.y < 0 ? drop : ankle.y, ankle.z, hind), ta = a - leg.rest[0], tb = b - leg.rest[1], tc = Math.PI - paw.heel - pitch - leg.rest[2]; // Measured from upright, the bone below the heel points down and forwards.
    turn(top, ta, lean); turn(middle, tb - ta, 0); turn(heel, tc - tb, 0); turn(foot, -(tc + pitch) + (paw.y > 0.03 ? Math.max(0, paw.heel - 0.4) * 0.5 : 0), -lean);
  }

  /** Draws only as much fur as can be seen from the camera. */
  groom(cameraDistance: number): void { this.fur[0].setEnabled(cameraDistance < FAR); this.fur[1].setEnabled(cameraDistance < NEAR); this.whiskers?.setEnabled(cameraDistance < WHISKERS); }
}

/** Turns a joint by `pitch` first, and then leans it to the side. */
function turn(node: TransformNode, pitch: number, lean: number): void { const cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2), cz = Math.cos(lean / 2), sz = Math.sin(lean / 2); (node.rotationQuaternion ??= new Quaternion()).set(cz * sx, sz * sx, sz * cx, cz * cx); }

/** Half of the layers of fur, joined in one mesh. Each point's colour in the file holds the way its hair lies, and how long it is. */
function layers(p: Piece, odd: number): Partial<Piece> {
  const points = p.positions.length / 3, each = LAYERS / 2, big = <T extends Float32Array>(a: T, n: number) => { const out = new Float32Array(points * n * each); for (let k = 0; k < each; k++) out.set(a, k * points * n); return out; };
  const positions = big(p.positions, 3), colours = new Float32Array(points * 4 * each), indices = new Uint32Array(p.indices.length * each);
  for (let k = 0; k < each; k++) {
    const h = (k * 2 + odd + 1) / LAYERS, shade = 0.62 + 0.5 * h, base = k * points;
    for (let i = 0; i < points; i++) {
      const long = p.colours[i * 4 + 3] * LONGEST; for (let a = 0; a < 3; a++) positions[(base + i) * 3 + a] += (p.normals[i * 3 + a] * h * 0.62 + (p.colours[i * 4 + a] * 2 - 1) * (a ? 1 : -1) * h * h * 0.75) * long;
      colours.fill(shade, (base + i) * 4, (base + i) * 4 + 3); colours[(base + i) * 4 + 3] = CUT / (0.12 + 0.84 * h ** 0.8); // Only hairs longer than this reach the layer.
    }
    for (let i = 0; i < p.indices.length; i++) indices[k * p.indices.length + i] = p.indices[i] + base;
  }
  return { positions, normals: big(p.normals, 3), uvs: big(p.uvs, 2), colours, joints: big(p.joints, 4), weights: big(p.weights, 4), indices };
}

const made = new WeakMap<Scene, Record<string, PBRMaterial>>();
function looks(scene: Scene): Record<string, PBRMaterial> {
  const old = made.get(scene); if (old) return old;
  const image = (file: string) => { const t = new Texture(asset(`animals/${file}.webp`), scene); t.anisotropicFilteringLevel = 8; return t; }, coat = image('cat'); coat.hasAlpha = true;
  const plain = (name: string, roughness: number) => { const m = new PBRMaterial(name, scene); m.metallic = 0; m.roughness = roughness; m.maxSimultaneousLights = 6; return m; };
  const fur = (name: string) => { const m = plain(name, 0.78); m.albedoTexture = coat; m.metallicF0Factor = 0.3; new MoonEdgePlugin(m); return m; };
  const catSkin = fur('catSkin'), catFur = fur('catFur'), catEyes = plain('catEyes', 0.06), catLid = plain('catLid', 1), catWhisker = plain('catWhisker', 0.4);
  catSkin.transparencyMode = PBRMaterial.PBRMATERIAL_OPAQUE;
  catFur.useAlphaFromAlbedoTexture = true; catFur.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST; catFur.alphaCutOff = CUT;
  catEyes.albedoTexture = image('catEyes'); catLid.albedoColor = new Color3(0.022, 0.02, 0.019); catWhisker.albedoColor = new Color3(0.85, 0.83, 0.8);
  // Drawn last and left out of the corner-darkening pass (see Atmosphere.ts), which would turn lines this thin into black dots.
  catWhisker.alpha = 0.9; catWhisker.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND; catWhisker.disableDepthWrite = true;
  const all = { catSkin, catFur, catEyes, catLid, catWhisker }; made.set(scene, all); return all;
}
