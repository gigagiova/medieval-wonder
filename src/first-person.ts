import * as THREE from 'three';
import { Pad, type Thumbstick } from './joystick';

export const EYE = 1.65;
export const WALK_FOV = 72;

// Shared by the street and the house. Only collision and floor geometry differ.
export abstract class FirstPerson {
  pos: THREE.Vector3;
  vel = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  onGround = false;
  enabled = true;
  keys = new Set<string>();
  bob = 0;
  stepPhase = 0;
  onStep?: (run: boolean) => void;
  private pad = new Pad();
  private eyeOffset = 0;
  protected abstract joy: Thumbstick;

  constructor(spawn: THREE.Vector3, private camera: THREE.PerspectiveCamera) {
    this.pos = spawn.clone();
  }

  resetInput() {
    this.keys.clear();
    this.joy.reset();
    this.vel.set(0, 0, 0);
    this.bob = this.eyeOffset = 0;
    this.pad = new Pad();
  }

  look(dx: number, dy: number, touch = false) {
    const sensitivity = 0.0022 * (touch ? 1.6 : 1);
    this.yaw -= dx * sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sensitivity, -1.45, 1.45);
  }

  wheel(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const unit = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 100;
    this.look(e.deltaX * unit, e.deltaY * unit);
  }

  protected abstract move(dt: number, jump: boolean): void;

  update(dt: number) {
    const k = this.keys;
    const pad = this.pad;
    if (this.enabled) pad.poll();
    this.yaw -= pad.lookX * 2.8 * dt;
    this.pitch = THREE.MathUtils.clamp(this.pitch - pad.lookY * 2.0 * dt, -1.45, 1.45);
    // Move: keyboard + on-screen stick + gamepad, summed and clamped to 1.
    const run = k.has('ShiftLeft') || k.has('ShiftRight') || this.joy.run || pad.run;
    let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    let s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const kl = Math.hypot(f, s);
    if (kl > 1) { f /= kl; s /= kl; }
    f += this.joy.y + pad.y;
    s += this.joy.x + pad.x;
    const mag = Math.min(1, Math.hypot(f, s));
    const speed = mag * (run ? 6.0 : 4.35);
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = fwd.multiplyScalar(f).add(right.multiplyScalar(s));
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);
    // A planted foot brakes to an actual stop. In air, retain momentum.
    const accel = this.onGround ? (mag ? 14 : (run ? 26 : 58)) : 2;
    const dx = wish.x - this.vel.x, dz = wish.z - this.vel.z;
    const response = this.onGround && !mag
      ? Math.min(1, accel * dt / (Math.hypot(dx, dz) || 1))
      : 1 - Math.exp(-accel * dt);
    this.vel.x += dx * response;
    this.vel.z += dz * response;
    const { x, y, z } = this.pos;
    const planted = this.onGround;
    this.move(dt, k.has('Space') || pad.jump);

    // The feet follow stair treads exactly. The eyes ease through changes
    // of height without lagging behind jumps or long drops.
    if (planted && this.onGround) this.eyeOffset += y - this.pos.y;
    this.eyeOffset = THREE.MathUtils.clamp(this.eyeOffset, -0.15, 0.15) * Math.exp(-16 * dt);
    const hs = dt ? Math.min(6, Math.hypot(this.pos.x - x, this.pos.z - z) / dt) : 0;
    if (this.onGround && hs > 0.5) {
      const prev = Math.sin(this.stepPhase);
      this.stepPhase += dt * hs * 2.1;
      if (prev > 0 && Math.sin(this.stepPhase) <= 0 || prev < 0 && Math.sin(this.stepPhase) >= 0) this.onStep?.(run);
    }
    this.bob += (hs / 6 - this.bob) * Math.min(1, dt * 6);

    this.camera.position.copy(this.pos);
    this.camera.position.y += this.eyeOffset + Math.abs(Math.sin(this.stepPhase)) * 0.06 * this.bob - 0.03 * this.bob;
    this.camera.rotation.set(this.pitch, this.yaw, Math.sin(this.stepPhase) * 0.004 * this.bob, 'YXZ');
  }
}
