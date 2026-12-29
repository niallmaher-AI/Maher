/** Turns key presses into movement: acceleration, sprinting, jumping, gravity, dashing and walls. */
import { MOVEMENT as M } from '../data/balance';
import type { InputManager } from '../game/InputManager';
import type { CollisionWorld } from '../world/CollisionWorld';
import { angleBetween } from './angles';
import type { CharacterModel } from './CharacterModel';

/** How far from the wall behind a ladder Kael hangs, in metres. */
const LADDER_GAP = 0.66;

export class PlayerController {
  x = 0; y = 0; z = 0;
  /** Direction Kael faces, in radians. 0 is north. */
  yaw = 0;
  private vx = 0; private vz = 0; private vy = 0;
  grounded = true;
  private dashLeft = 0; private dashCooldown = 0;
  /** Time since last on the ground. Allows a jump just after leaving an edge, which feels fairer. */
  private airTime = 0;
  private stepTimer = 0;
  /** After jumping off a ladder, how long before Kael can take hold of one again. */
  private letGo = 0;
  climbing = false;
  onStep: (running: boolean) => void = () => {};
  onJump: () => void = () => {};
  onDash: () => void = () => {};
  onLand: () => void = () => {};
  onBoundary: () => void = () => {};

  /** Set by the sprint switch. Holding the sprint key works whether this is on or off. */
  sprintOn = false;
  /** Crouched and quiet. Running, jumping, dashing and climbing all end it. */
  sneaking = false;

  constructor(private readonly input: InputManager, private readonly world: CollisionWorld, private readonly model: CharacterModel) {}

  get speed(): number { return Math.hypot(this.vx, this.vz); }
  get dashing(): boolean { return this.dashLeft > 0; }

  place(x: number, y: number, z: number, yaw = this.yaw): void {
    this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.vx = this.vy = this.vz = 0; this.grounded = true; this.dashLeft = 0; this.climbing = this.model.climbing = this.sneaking = this.model.sneaking = false;
    this.show();
  }
  stop(): void { this.vx = this.vz = 0; this.model.speed = 0; this.sneaking = this.model.sneaking = false; }

  update(dt: number, cameraYaw: number, canDash: boolean): void {
    // 1. What does the player want? Directions are relative to the camera.
    const i = this.input;
    let ahead = (i.isHeld('forward') ? 1 : 0) - (i.isHeld('back') ? 1 : 0) + i.stick.y;
    let side = (i.isHeld('right') ? 1 : 0) - (i.isHeld('left') ? 1 : 0) + i.stick.x;
    const length = Math.hypot(ahead, side);
    if (length > 1) { ahead /= length; side /= length; } // Diagonals must not be faster.
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    if (i.isHeld('sprint') || i.wasPressed('jump') || i.wasPressed('dash') || this.climbing) this.sneaking = false;
    this.model.sneaking = this.sneaking;
    const top = this.sneaking ? M.sneakSpeed : this.sprintOn || i.isHeld('sprint') ? M.sprintSpeed : M.walkSpeed;
    const wantX = (sin * ahead + cos * side) * top, wantZ = (cos * ahead - sin * side) * top;

    // 2. Ease the current speed towards the wanted speed.
    const rate = (length ? M.acceleration : M.deceleration) * (this.grounded ? 1 : M.airControl) * dt;
    const dx = wantX - this.vx, dz = wantZ - this.vz, gap = Math.hypot(dx, dz);
    if (gap > 0) { const k = Math.min(1, rate / gap); this.vx += dx * k; this.vz += dz * k; }

    if (this.climb(dt, wantX / top, wantZ / top)) return;

    // 3. Jump and dash.
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    if (i.wasPressed('jump') && this.airTime < 0.1 && this.vy <= 0.01) { this.vy = M.jumpVelocity; this.grounded = false; this.airTime = 1; this.model.play('jump'); this.onJump(); }
    this.dashCooldown -= dt;
    if (canDash && i.wasPressed('dash') && this.dashCooldown <= 0) {
      this.dashLeft = M.dashSeconds; this.dashCooldown = M.dashCooldown;
      if (length) this.yaw = Math.atan2(wantX, wantZ);
      this.model.play('dash'); this.onDash();
    }
    let mx = this.vx, mz = this.vz;
    if (this.dashLeft > 0) { this.dashLeft -= dt; mx = Math.sin(this.yaw) * M.dashSpeed; mz = Math.cos(this.yaw) * M.dashSpeed; this.vy = Math.max(this.vy, 0); }

    // 4. Move in small steps, so that a fast dash cannot pass through a thin wall.
    const steps = Math.max(1, Math.ceil(Math.hypot(mx, mz) * dt / 0.15));
    for (let s = 0; s < steps; s++) {
      const oldX = this.x, oldZ = this.z;
      const p = this.world.push(this.x + mx * dt / steps, this.z + mz * dt / steps, this.y, M.radius, M.height, M.stepHeight);
      this.x = p.x; this.z = p.z;
      // Too steep to be a step: treat it as a wall.
      if (this.world.groundAt(this.x, this.z, this.y + 1.2) - this.y > M.stepHeight + 0.15 && this.world.groundAt(this.x, this.z, this.y) === -Infinity) { this.x = oldX; this.z = oldZ; }
      const inside = this.world.limit(this.x, this.y, this.z);
      if (inside) { this.x = inside.x; this.z = inside.z; this.onBoundary(); }
    }

    // 5. Gravity and the ground.
    const ground = this.world.groundAt(this.x, this.z, this.y, M.stepHeight);
    if (this.dashLeft <= 0) this.vy -= M.gravity * dt;
    let next = this.y + this.vy * dt;
    // Stick to the ground when walking down stairs, instead of skipping off every step.
    const sticking = this.grounded && this.vy <= 0 && this.y - ground < 0.5;
    if (next <= ground || sticking) {
      if (!this.grounded && this.vy < -4) this.onLand();
      next = ground; this.vy = 0; this.grounded = true;
    } else this.grounded = false;
    this.y = next;

    // 6. Turn to face the direction of travel, and animate.
    if (length && this.dashLeft <= 0) this.yaw += angleBetween(this.yaw, Math.atan2(this.vx, this.vz)) * Math.min(1, dt * 11);
    this.model.speed = this.grounded ? this.speed : 0;
    if (this.grounded && this.speed > 0.6) { this.stepTimer -= dt * this.speed; if (this.stepTimer <= 0) { this.stepTimer = this.speed > 4.5 ? 2.3 : 1.35; if (!this.sneaking) this.onStep(this.speed > 4.5); } }
    this.show();
  }

  /**
   * Ladders. Walking into one climbs it, walking away from it climbs down, and jumping lets go. Kael also catches hold when
   * he steps off the edge above one, so the way down is as simple as the way up. Returns true while he is holding on.
   */
  private climb(dt: number, wishX: number, wishZ: number): boolean {
    this.letGo -= dt;
    const l = this.letGo > 0 || this.dashLeft > 0 ? null : this.world.ladderAt(this.x, this.z, this.y), into = l ? wishX * l.dx + wishZ * l.dz : 0, was = this.climbing;
    this.climbing = this.model.climbing = !!l && (into > 0.3 || !this.grounded); if (!l || !this.climbing) return false;
    if (this.input.wasPressed('jump')) {
      this.climbing = this.model.climbing = false; this.letGo = 0.5; this.vx = -l.dx * M.walkSpeed; this.vz = -l.dz * M.walkSpeed; this.vy = M.jumpVelocity * 0.4; this.airTime = 1; this.model.play('jump'); this.onJump(); return false;
    }
    if (!was) this.model.clear();
    const up = Math.abs(into) > 0.3 ? Math.sign(into) * M.climbSpeed : 0, ease = Math.min(1, dt * 10);
    // Move sideways to the middle of the rungs, and to an arm's length from them. Near the top, step forwards onto what is there.
    const ahead = (l.x - this.x) * l.dx + (l.z - this.z) * l.dz, aside = (l.x - this.x) * l.dz - (l.z - this.z) * l.dx, over = up > 0 && this.y > l.top - M.stepHeight * 0.9;
    const forward = over ? M.walkSpeed * dt : (ahead - LADDER_GAP) * ease, across = aside * ease;
    const p = this.world.push(this.x + l.dx * forward + l.dz * across, this.z + l.dz * forward - l.dx * across, this.y, M.radius, M.height, M.stepHeight);
    if (this.world.groundAt(p.x, p.z, this.y + 1.2) - this.y <= M.stepHeight || this.world.groundAt(p.x, p.z, this.y) > -Infinity) { this.x = p.x; this.z = p.z; }
    this.vx = this.vz = this.vy = 0; this.airTime = 1; this.grounded = false; this.y += up * dt;
    const ground = this.world.groundAt(this.x, this.z, this.y, M.stepHeight);
    if (this.y <= ground) { this.y = ground; if (up <= 0 || over) { this.grounded = true; this.climbing = this.model.climbing = false; } }
    this.yaw += angleBetween(this.yaw, Math.atan2(l.dx, l.dz)) * Math.min(1, dt * 14); this.model.speed = Math.abs(up);
    if (up) { this.stepTimer -= dt * M.climbSpeed; if (this.stepTimer <= 0) { this.stepTimer = 0.9; this.onStep(false); } }
    this.show(); return true;
  }

  private show(): void { this.model.root.position.set(this.x, this.y, this.z); this.model.root.rotation.y = this.yaw; }
}

export { angleBetween };
