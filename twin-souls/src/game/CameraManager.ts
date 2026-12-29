/** The camera: following Kael while exploring, and framing conversations and fights. */
import { TargetCamera, Vector3, type Scene } from '@babylonjs/core';
import type { CollisionWorld } from '../world/CollisionWorld';

/** How wide the camera sees while playing, in radians from top to bottom. */
const LENS = 0.95;

export class CameraManager {
  readonly camera: TargetCamera;
  yaw = 0;
  pitch = 0.2;
  sensitivity = 1;
  invertY = false;
  /** Some people feel ill when the picture shakes, so Settings can stop it. */
  shakes = true;
  private distance = 4.6;
  private readonly position = new Vector3();
  private readonly target = new Vector3();
  /** Set during fights and conversations. The camera glides to it, and back when it is cleared. */
  private shot: { position: Vector3; target: Vector3; lens: number } | null = null;
  private blend = 0;
  private shake = 0;

  constructor(scene: Scene, private readonly world: CollisionWorld) {
    this.camera = new TargetCamera('camera', Vector3.Zero(), scene);
    this.camera.fov = LENS; this.camera.minZ = 0.12; this.camera.maxZ = 520;
  }

  look(dx: number, dy: number): void {
    this.yaw += dx * 0.0024 * this.sensitivity;
    this.pitch = Math.max(-0.55, Math.min(1.15, this.pitch + dy * 0.002 * this.sensitivity * (this.invertY ? -1 : 1)));
  }
  /** `lens` is how much the shot sees, like the lens of a film. A smaller number brings people closer. */
  frame(position: Vector3 | null, target?: Vector3, lens = LENS): void {
    this.shot = position && target ? { position, target, lens } : null; if (position) this.lens = lens;
  }
  /** Where a scene has put the camera, if it has. */
  get from(): Vector3 | null { return this.shot?.position ?? null; }
  private lens = LENS;
  /** The picture that the story has set up with frame(), if there is one. It is a new object whenever a new one is set up. */
  get framed(): { position: Vector3; target: Vector3; lens: number } | null { return this.shot; }
  /** Lets the camera glide away from here, wherever it is wanted next. The Director uses it when a scene is over. */
  rest(position: Vector3, target: Vector3, lens: number): void { this.position.copyFrom(position); this.target.copyFrom(target); this.lens = lens; this.blend = 1; }
  /** Leans in for a moment, as a heavy blow lands. It goes with shaking: whoever has turned that off does not get this either. */
  lean(amount: number): void { if (this.shakes) this.leaning = Math.max(this.leaning, amount); }
  private leaning = 0;
  /** Hands the camera to a film or a directed scene (see cinema/Cinema.ts and cinema/Director.ts). It cuts there at once, and back when this is null. */
  view(film: { position: Vector3; target: Vector3; lens: number } | null): void { this.film = film; this.camera.fov = film?.lens ?? LENS; }
  private film: { position: Vector3; target: Vector3 } | null = null;
  bump(amount: number): void { if (this.shakes) this.shake = Math.max(this.shake, amount); }
  /** Jump straight to the follow position, for example after loading a save. */
  snap(): void { this.blend = 0; this.shot = null; this.distance = 4.6; this.leaning = 0; }

  update(dt: number, x: number, y: number, z: number): void {
    // Orbit point: slightly above and to the right of Kael's shoulder, so that he does not cover what is ahead.
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const hx = x, hy = y + 1.55, hz = z;
    const shoulder = 0.42 * this.world.ray(hx, hy, hz, hx + cos * 0.75, hy, hz - sin * 0.75, true);
    const px = hx + cos * shoulder, py = hy + 0.08, pz = hz - sin * shoulder;
    const full = 4.6, bx = px - sin * cp * full, by = py + sp * full, bz = pz - cos * cp * full;
    // Pull in if something is in the way. In quickly, so walls never cover the view; out slowly, so it does not pump.
    let allowed = Math.max(0.6, this.world.ray(px, py, pz, bx, by, bz, true) * full - 0.28);
    if (y > -0.5) { // Do not go below the ground outside.
      for (let d = 0.6; d < allowed; d += 0.3) { const gx = px - sin * cp * d, gz = pz - cos * cp * d; if (py + sp * d < this.world.terrain(gx, gz) + 0.22) { allowed = Math.max(0.6, d - 0.3); break; } }
    }
    this.distance += (allowed - this.distance) * Math.min(1, dt * (allowed < this.distance ? 30 : 4));
    const d = this.distance, follow = { x: px - sin * cp * d, y: py + sp * d, z: pz - cos * cp * d };

    this.blend = Math.max(0, Math.min(1, this.blend + (this.shot ? dt : -dt) * 1.6));
    if (this.shot) { // Remember the shot so that we can glide away from it after it is cleared.
      this.position.copyFrom(this.shot.position); this.target.copyFrom(this.shot.target); this.lens = this.shot.lens;
    }
    const k = this.blend * this.blend * (3 - 2 * this.blend), mix = (a: number, b: number) => a + (b - a) * k;
    this.shake *= Math.exp(-dt * 7);
    const jolt = () => (Math.random() - 0.5) * this.shake;
    this.leaning *= Math.exp(-dt * 5);
    if (this.film) { const { position: e, target: t } = this.film; this.camera.position.set(e.x + jolt(), e.y + jolt(), e.z + jolt()); this.camera.setTarget(t); return; }
    this.camera.fov = mix(LENS, this.lens) * (1 - this.leaning);
    this.camera.position.set(mix(follow.x, this.position.x) + jolt(), mix(follow.y, this.position.y) + jolt(), mix(follow.z, this.position.z) + jolt());
    this.camera.setTarget(new Vector3(mix(px + sin * cp * 4, this.target.x), mix(py - sp * 4, this.target.y), mix(pz + cos * cp * 4, this.target.z)));
  }
}
