/** A person: joins a figure (People.ts), its movements (Poses.ts) and its equipment (Gear.ts) behind the CharacterModel contract. */
import { Color3, PBRMaterial, Scalar, TransformNode, Vector3, type Scene } from '@babylonjs/core';
import type { Materials } from '../world/Materials';
import { LOOKS, type Look } from './Appearance';
import type { ActionName, CharacterModel } from './CharacterModel';
import { blinkAt, gestureOf, MOODS, moodOf, PAIN, soundAt, speech, type Mood, type Sound } from './Expression';
import { UNITS, type Shape, type Unit } from './Face';
import { Cloak, equip, type Equipment } from './Gear';
import { createFigure, type Figure } from './People';
import { ACTIONS, climb, crouched, gait, GUARD, POSE_JOINTS, standing, strideLength, STYLES, type Action, type Pose } from './Poses';

export type LookId = keyof typeof LOOKS;
export function createCharacter(scene: Scene, materials: Materials, look: LookId): CharacterModel { return new PersonModel(scene, materials, LOOKS[look], look); }

/** From the joint of the head to between the eyes, in metres. */
const EYES = new Vector3(0, 0.09, 0.08);

export class PersonModel implements CharacterModel {
  readonly root: TransformNode;
  height: number;
  speed = 0;
  guard = false;
  climbing = false;
  sneaking = false;
  private readonly body: TransformNode;
  private figure!: Figure;
  private gear!: Equipment;
  private cloak: Cloak | null = null;
  private armed = false;
  private stride = Math.random();
  private time = Math.random() * 10;
  private action: { def: Action; name: ActionName; start: number } | null = null;
  /** The angles currently shown. They chase the wanted angles, which gives every change a soft blend. */
  private readonly shown: Record<string, number> = {};
  // --- The face ---
  private line: Sound[] = [];
  private spoken = 0;
  private word = 0;
  private mood: Mood = 'calm';
  private readonly features: Record<Unit, number> = Object.fromEntries(UNITS.map((u) => [u, 0])) as Record<Unit, number>;
  private blinkIn = 1 + Math.random() * 3;
  private readonly lips: Shape = {};
  private watching: CharacterModel | null = null;
  /** Where the eyes and head are turned, in radians, and the small restless movements of the eyes. */
  private readonly glance = { eyeSide: 0, eyeUp: 0, headSide: 0, headUp: 0, driftSide: 0, driftUp: 0, driftIn: 1 };
  // --- Turning ---
  private lastYaw = 0;
  private turning = 0;
  private leg!: { hip: number; thigh: number; shin: number; ankle: number };

  constructor(private readonly scene: Scene, private readonly materials: Materials, private look: Look, name: string) {
    this.root = new TransformNode(name, scene); this.body = new TransformNode(`${name}:body`, scene); this.body.parent = this.root;
    const scale = look.scale ?? 1; this.body.scaling.setAll(scale); this.height = 1.8 * scale;
    this.dress();
    this.drawWeapons(look.weapon !== 'twin');
    this.update(0.5);
  }

  /** Puts the body, clothes and weapons of the present look on the joints. */
  private dress(): void {
    const { scene, materials, look } = this; this.figure = createFigure(scene, materials, look.model, this.body, look);
    const j = this.figure.joints; this.leg = { hip: j.legL.position.y, thigh: -j.kneeL.position.y, shin: -j.footL.position.y, ankle: j.hips.position.y + j.legL.position.y + j.kneeL.position.y + j.footL.position.y };
    this.gear = equip(scene, materials, j, look);
    if (look.cloak) this.cloak = new Cloak(scene, materials, j.chest, look.cloak);
    if (look.stone) for (const m of this.root.getChildMeshes()) if (!m.name.startsWith('eyes')) m.material = statue(scene, materials);
    if (look.spirit) this.makeSpirit(scene, look.spirit);
  }
  change(part: Partial<Look>): void {
    this.cloak?.dispose(); this.cloak = null; this.figure.skeleton.dispose(); for (const n of this.body.getChildren()) n.dispose(false, false);
    this.look = { ...this.look, ...part }; const scale = this.look.scale ?? 1; this.body.scaling.setAll(scale); this.height = 1.8 * scale; this.dress(); this.drawWeapons(this.armed); this.update(0);
  }

  /** Turns the body into light or shadow. */
  private makeSpirit(scene: Scene, kind: 'light' | 'shadow'): void {
    const m = new PBRMaterial(`spirit:${kind}`, scene), eyes = new PBRMaterial(`spirit-eyes:${kind}`, scene); m.metallic = 0; m.maxSimultaneousLights = 6;
    if (kind === 'light') { m.roughness = 0.6; m.albedoColor = new Color3(1, 0.8, 0.5); m.emissiveColor = new Color3(0.42, 0.24, 0.08); m.alpha = 0.62; m.sheen.isEnabled = true; m.sheen.color = new Color3(1, 0.72, 0.35); m.sheen.intensity = 1; eyes.emissiveColor = new Color3(5, 4, 2.4); }
    else { m.roughness = 0.42; m.albedoColor = new Color3(0.012, 0.006, 0.022); m.emissiveColor = new Color3(0.022, 0.005, 0.06); m.alpha = 0.94; m.sheen.isEnabled = true; m.sheen.color = new Color3(0.45, 0.12, 1); m.sheen.intensity = 0.55; eyes.emissiveColor = new Color3(2.4, 0.8, 4); }
    m.needDepthPrePass = true; eyes.albedoColor = Color3.Black(); eyes.disableLighting = true;
    for (const mesh of this.root.getChildMeshes()) { if (/^(brow|lash|beard|hair)/.test(mesh.name)) mesh.setEnabled(false); else mesh.material = mesh.name.startsWith('eyes') ? eyes : m; mesh.hasVertexAlpha = false; }
  }

  // --- Moving --------------------------------------------------------------

  play(action: ActionName): void { this.action = { def: STYLES[this.look.weapon ?? '']?.[action] ?? ACTIONS[action], name: action, start: this.time }; }
  say(text: string, mood = moodOf(text)): void {
    this.line = text ? speech(text) : []; this.spoken = this.word = 0; this.mood = text ? mood : 'calm'; if (!text) return;
    const gesture = gestureOf(text), headOnly = gesture === 'nod' || gesture === 'shake';
    if (gesture && !this.action && !this.guard && this.speed < 0.08 && (headOnly || !this.armed || !this.look.weapon)) this.play(gesture);
  }
  get head(): { x: number; y: number; z: number } {
    // From the ground upwards, because Babylon works these out only when it draws, and somebody may just have been moved.
    const chain: TransformNode[] = []; for (let n: TransformNode | null = this.figure.joints.head; n; n = n.parent as TransformNode | null) chain.unshift(n);
    for (const n of chain) n.computeWorldMatrix(true); const at = Vector3.TransformCoordinates(EYES, this.figure.joints.head.getWorldMatrix()); return { x: at.x, y: at.y, z: at.z };
  }
  watch(other: CharacterModel | null): void { this.watching = other; }
  clear(): void { this.action = null; }
  drawWeapons(drawn: boolean): void {
    this.armed = drawn; this.gear.inHand.forEach((n) => n.setEnabled(drawn)); this.gear.onBack.forEach((n) => n.setEnabled(!drawn));
  }
  setVisible(visible: boolean): void { this.root.setEnabled(visible); }
  dispose(): void { this.cloak?.dispose(); this.figure.skeleton.dispose(); this.root.dispose(false, false); }

  update(dt: number): void {
    this.time += dt; this.turned(dt);
    const hunch = this.look.hunch ?? 0, moving = this.speed > 0.08; if (moving) this.stride += dt * this.speed / (this.climbing ? 1.1 : strideLength(this.speed) * this.height / 1.8);
    const upright = this.climbing ? climb(this.stride) : moving ? this.leaning(gait(this.stride, this.speed * 1.8 / this.height, hunch)) : this.guard ? { ...GUARD, chest: [GUARD.chest![0] + hunch + Math.sin(this.time * 1.7) * 0.02, -0.1, 0] as Pose['chest'] } : this.stepping(standing(this.time, hunch), hunch), base = this.sneaking && !this.climbing ? crouched(upright) : upright;
    const active = this.action && this.sampleAction(this.action.def, this.time - this.action.start), lying = this.climbing || !!active && !!this.action?.def.lying;
    if (this.action && !active) this.action = null;
    const look = this.lookAbout(dt, !!active && !!this.action?.def.hold);
    const follow = 1 - Math.exp(-dt * (active ? this.action?.def.pace ?? 26 : 16)), s = this.shown, j = this.figure.joints;
    const chase = (key: string, wanted: number) => (s[key] = (s[key] ?? wanted) + (wanted - (s[key] ?? wanted)) * follow);
    for (const joint of POSE_JOINTS) { const a = active?.[joint] ?? base[joint] ?? [0, 0, 0]; chase(`${joint}x`, a[0]); chase(`${joint}y`, a[1]); chase(`${joint}z`, a[2]); }
    const set = (node: string, joint: string, share = 1) => j[node].rotation.set(s[`${joint}x`] * share, s[`${joint}y`] * share, s[`${joint}z`] * share);
    // Bends of the back and neck are shared between two joints, as in a real spine.
    set('hips', 'hips'); set('spine', 'chest', 0.45); set('chest', 'chest', 0.55); set('neck', 'head', 0.4); set('head', 'head', 0.6);
    for (const [node, share] of [['neck', 0.4], ['head', 0.6]] as const) { j[node].rotation.x -= look.headUp * share; j[node].rotation.y += look.headSide * share; }
    for (const side of ['L', 'R']) {
      for (const k of ['arm', 'elbow', 'hand', 'leg', 'knee', 'foot']) set(k + side, k + side);
      const out = side === 'L' ? -1 : 1, raise = Math.max(0, -s[`arm${side}x`] - 0.6), holding = this.armed && (this.look.weapon === 'twin' || (side === 'R' && !!this.look.weapon)) || (side === 'L' && !!this.look.shield), curl = holding ? 1 : hunch ? 0.45 : 0.24;
      j[`clav${side}`].rotation.set(0, 0, out * raise * 0.16);
      j[`gripA${side}`].rotation.set(0, 0, -out * curl * 1.35); j[`gripB${side}`].rotation.set(0, 0, -out * curl * 1.75); j[`thumb${side}`].rotation.set(holding ? 0.35 : 0, 0, holding ? -out * 0.65 : 0);
      j[`toe${side}`].rotation.x = Math.min(0, -(s[`hipsx`] + s[`leg${side}x`] + s[`knee${side}x`] + s[`foot${side}x`]) * 0.75);
    }
    const drop = chase('drop', active?.drop ?? 0), free = chase('lying', lying ? 1 : 0), standingHeight = this.leg.hip * -1 + this.leg.ankle + this.leg.thigh + this.leg.shin;
    j.hips.position.y = this.footing() * (1 - free) + (standingHeight - drop) * free;
    // Bent low or fallen, the cloak lies along the back, instead of streaming out behind or standing up from a body on the ground.
    this.cloak?.update(this.time, this.speed, chase('drape', this.sneaking ? -0.3 : lying && !this.climbing ? 0 : s.hipsx + s.chestx), dt);
    this.moveFace(dt);
  }

  /** How fast the body is turning, in radians a second. A sudden large turn is a cut in the story, not a movement. */
  private turned(dt: number): void {
    const yaw = this.root.rotation.y, by = Scalar.NormalizeRadians(yaw - this.lastYaw); this.lastYaw = yaw; if (dt <= 0) return;
    this.turning += ((Math.abs(by) > 0.6 ? 0 : by / dt) - this.turning) * Math.min(1, dt * 9);
  }
  /** Walking or running round a bend, the body leans into it and the head looks where it is going. */
  private leaning(p: Pose): Pose {
    const lean = Scalar.Clamp(this.turning * this.speed * 0.014, -0.13, 0.13), ahead = Scalar.Clamp(this.turning * 0.09, -0.3, 0.3), h = p.hips!, c = p.chest!, d = p.head!;
    return { ...p, hips: [h[0], h[1], h[2] - lean], chest: [c[0], c[1] + ahead * 0.4, c[2] - lean * 0.4], head: [d[0], d[1] + ahead * 0.6, d[2] + lean * 0.8] };
  }
  /** Turning on the spot is done with small steps, not by sliding round like a statue. */
  private stepping(p: Pose, hunch: number): Pose {
    const fast = Math.min(1, Math.abs(this.turning) / 1.6); if (fast < 0.15) return p;
    const g = gait(this.time * 1.9, 0.95 * fast, hunch); return { ...p, legL: g.legL, legR: g.legR, kneeL: g.kneeL, kneeR: g.kneeR, footL: g.footL, footR: g.footR, head: [p.head![0], p.head![1] + Scalar.Clamp(this.turning * 0.12, -0.4, 0.4), p.head![2]] };
  }

  /** Turns the eyes, and then the head, towards whoever is being watched. Eyes are quick, and a head is slow. */
  private lookAbout(dt: number, held: boolean): { headSide: number; headUp: number } {
    const l = this.glance, s = this.shown, w = this.watching; let side = 0, up = 0, share = 0;
    if ((l.driftIn -= dt) < 0) { l.driftIn = 0.6 + Math.random() * 2.2; l.driftSide = (Math.random() - 0.5) * 0.14; l.driftUp = (Math.random() - 0.5) * 0.07; }
    if (w && !w.root.isDisposed()) {
      const a = this.root.position, b = w.root.position, dx = b.x - a.x, dz = b.z - a.z, flat = Math.hypot(dx, dz);
      side = Scalar.NormalizeRadians(Math.atan2(dx, dz) - this.root.rotation.y); up = Math.atan2(b.y + w.height * 0.93 - a.y - this.height * 0.93, Math.max(0.3, flat));
      if (Math.abs(side) > 1.9 || flat < 0.1) side = up = 0; else { side -= (s.hipsy ?? 0) + (s.chesty ?? 0) + (s.heady ?? 0) * 0.5; share = held ? 0 : 0.75; }
    }
    const slow = 1 - Math.exp(-dt * 5), quick = 1 - Math.exp(-dt * 22);
    l.headSide += (Scalar.Clamp(side * share, -0.95, 0.95) - l.headSide) * slow; l.headUp += (Scalar.Clamp(up * share, -0.45, 0.45) - l.headUp) * slow;
    l.eyeSide += (Scalar.Clamp(side - l.headSide + l.driftSide, -0.42, 0.42) - l.eyeSide) * quick; l.eyeUp += (Scalar.Clamp(up - l.headUp + l.driftUp, -0.3, 0.3) - l.eyeUp) * quick; return l;
  }

  /** Works out the face for this moment. Only done for people close enough to be seen in full. */
  private moveFace(dt: number): void {
    const { face, seen } = this.figure; if (!face) return;
    if (this.line.length) { this.spoken += dt; const now = soundAt(this.line, this.spoken, this.word); if (now) this.word = now.index; else this.line = []; }
    this.blinkIn -= dt; if (this.blinkIn < -0.24) this.blinkIn = (1.6 + Math.random() * 4) * (this.look.dead ? 2.5 : 1);
    if (seen.level > 0 || this.look.stone || !this.root.isEnabled()) return;
    const f = this.features, does = this.action?.name, gone = does === 'fall', hurt = does === 'hurt' || does === 'stagger', effort = does === 'attack' || does === 'heavy' || does === 'defend';
    const feel: Shape = gone ? {} : hurt ? PAIN : effort || this.guard && !this.line.length ? MOODS.angry : MOODS[this.mood], sound: Shape = this.line.length ? soundAt(this.line, this.spoken, this.word)?.shape ?? {} : {}, soft = 1 - Math.exp(-dt * (hurt ? 18 : 5)), quick = 1 - Math.exp(-dt * 21);
    // A mood moves slowly and a mouth quickly, so the two are kept apart and added up at the end.
    const out: Shape = {}, talks = this.line.length ? 0.55 : 1; // While it speaks, a mouth cannot also hold a full smile.
    for (const u of UNITS) { const mouth = u === 'open' || u === 'press' || u === 'pucker' || u === 'stretch' || u === 'part' || u === 'smile' || u === 'frown'; f[u] += ((feel[u] ?? 0) * (mouth ? talks : 1) - f[u]) * soft; this.lips[u] = (this.lips[u] ?? 0) + ((sound[u] ?? 0) - (this.lips[u] ?? 0)) * quick; out[u] = f[u] + this.lips[u]!; if (Math.abs(out[u]!) < 0.003) out[u] = 0; }
    // The lids follow the eyes down, and close fully in a blink or when life has left.
    const lid = gone ? 1 : blinkAt(-this.blinkIn), down = Math.max(0, -this.glance.eyeUp) * 0.9;
    out.blinkL = Math.min(1, Math.max(out.blinkL! + down, lid)); out.blinkR = Math.min(1, Math.max(out.blinkR! + down, lid)); if (lid > 0.3) out.wide = 0, out.squint = Math.min(out.squint!, 1 - lid);
    face.show(out, this.glance.eyeSide, this.glance.eyeUp);
  }


  /** The height of the hips that puts the lower foot exactly on the ground, worked out from the angles of the legs. */
  private footing(): number {
    const { hip, thigh, shin, ankle } = this.leg, s = this.shown; let reach = 0;
    for (const side of ['L', 'R']) {
      const a = s.hipsx + s[`leg${side}x`], b = a + s[`knee${side}x`], f = b + s[`foot${side}x`], side2 = Math.cos(s[`leg${side}z`]);
      reach = Math.max(reach, (thigh * Math.cos(a) + shin * Math.cos(b)) * side2 + Math.max(ankle * Math.cos(f) + (f > 0 ? 0.115 * Math.sin(f) : -0.05 * Math.sin(f)), 0.02));
    }
    return reach - hip * Math.cos(s.hipsx);
  }

  private sampleAction(action: Action, t: number): Pose | null {
    const base = this.guard ? GUARD : {}, frame = action.frames.find(([time]) => t <= time);
    if (!frame) return action.hold ? { ...base, ...action.frames[action.frames.length - 1][1] } : null;
    return { ...base, ...frame[1] };
  }
}

function statue(scene: Scene, materials: Materials): PBRMaterial {
  const old = scene.getMaterialByName('statue') as PBRMaterial | null; if (old) return old;
  const base = materials.get('ancient'), m = base.clone('statue'); m.albedoTexture = base.albedoTexture; m.bumpTexture = base.bumpTexture; m.metallicTexture = base.metallicTexture; m.albedoColor = new Color3(1.7, 1.7, 1.8); return m;
}
