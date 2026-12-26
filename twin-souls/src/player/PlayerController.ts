/** Turns key presses into movement: acceleration, sprinting, jumping, gravity, dashing and walls. */
import { MOVEMENT as M } from '../data/balance';
import { VILLAGE_RADIUS } from '../data/village';
import type { InputManager } from '../game/InputManager';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { CharacterModel } from './CharacterModel';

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
  onStep: (running: boolean) => void = () => {};
  onJump: () => void = () => {};
  onDash: () => void = () => {};
  onLand: () => void = () => {};
  onBoundary: () => void = () => {};

  /** Set by the sprint switch. Holding Shift sprints whether this is on or off. */
  sprintOn = false;

  constructor(private readonly input: InputManager, private readonly world: CollisionWorld, private readonly model: CharacterModel) {}

  get speed(): number { return Math.hypot(this.vx, this.vz); }
  get dashing(): boolean { return this.dashLeft > 0; }

  place(x: number, y: number, z: number, yaw = this.yaw): void {
    this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.vx = this.vy = this.vz = 0; this.grounded = true; this.dashLeft = 0;
    this.show();
  }
  stop(): void { this.vx = this.vz = 0; this.model.speed = 0; }

  update(dt: number, cameraYaw: number, canDash: boolean): void {
    // 1. What does the player want? Directions are relative to the camera.
    const i = this.input;
    let ahead = (i.isHeld('KeyW', 'ArrowUp') ? 1 : 0) - (i.isHeld('KeyS', 'ArrowDown') ? 1 : 0);
    let side = (i.isHeld('KeyD', 'ArrowRight') ? 1 : 0) - (i.isHeld('KeyA', 'ArrowLeft') ? 1 : 0);
    const length = Math.hypot(ahead, side);
    if (length > 1) { ahead /= length; side /= length; } // Diagonals must not be faster.
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    const top = this.sprintOn || i.isHeld('ShiftLeft', 'ShiftRight') ? M.sprintSpeed : M.walkSpeed;
    const wantX = (sin * ahead + cos * side) * top, wantZ = (cos * ahead - sin * side) * top;

    // 2. Ease the current speed towards the wanted speed.
    const rate = (length ? M.acceleration : M.deceleration) * (this.grounded ? 1 : M.airControl) * dt;
    const dx = wantX - this.vx, dz = wantZ - this.vz, gap = Math.hypot(dx, dz);
    if (gap > 0) { const k = Math.min(1, rate / gap); this.vx += dx * k; this.vz += dz * k; }

    // 3. Jump and dash.
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    if (i.wasPressed('Space') && this.airTime < 0.1 && this.vy <= 0.01) { this.vy = M.jumpVelocity; this.grounded = false; this.airTime = 1; this.model.play('jump'); this.onJump(); }
    this.dashCooldown -= dt;
    if (canDash && i.wasPressed('KeyQ') && this.dashCooldown <= 0) {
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
      if (this.y > -3) {
        const d = Math.hypot(this.x, this.z);
        if (d > VILLAGE_RADIUS) { this.x *= VILLAGE_RADIUS / d; this.z *= VILLAGE_RADIUS / d; this.onBoundary(); }
      }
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
    if (this.grounded && this.speed > 0.6) { this.stepTimer -= dt * this.speed; if (this.stepTimer <= 0) { this.stepTimer = this.speed > 4.5 ? 2.3 : 1.35; this.onStep(this.speed > 4.5); } }
    this.show();
  }

  private show(): void { this.model.root.position.set(this.x, this.y, this.z); this.model.root.rotation.y = this.yaw; }
}

/** The shortest turn from one direction to another, between -π and π. */
export function angleBetween(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
