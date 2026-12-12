import { MathUtils, Vector3 } from 'three';

const { clamp, smoothstep, lerp } = MathUtils;
const { sin, cos, hypot } = Math;
// Store contacts in world space. During a turn, the shoe on the ground
// pivots the body. Release it over toe-off and let the next shoe take over.
export class Footprints {
  private previous = new Vector3(NaN, 0, 0);
  private footprints = [new Vector3(), new Vector3()];
  private planted = [false, false];
  private heading = [0, 0];
  private remaining = 0;

  private street = false;
  begin(position: Vector3, scale: number, turn: number, delta: number, pace: number, dt: number, grounded: boolean) {
    const d = position.distanceTo(this.previous) / scale;
    this.previous.copy(position);
    if (!Number.isFinite(d) || d > 0.46 || Math.abs(turn) > 0.53 || dt > 0.12) {
      this.planted.fill(false);
      this.street = grounded;
      this.remaining = 0;
    }
    if (d > 0.0001 && d < 0.46) this.street = true;
    if (this.street && (pace > 0.075 || Math.abs(turn) > 0.12 * dt)) this.remaining = 0.97;
    else this.remaining = Math.max(0, this.remaining - delta);
    return this.remaining;
  }
  target(i: number, x: number, z: number, phase: number, pos: Vector3, yaw: number, scale: number) {
    if (!this.street) return { x, z, angle: 0 };
    const anchor = this.footprints[i];
    const c = cos(yaw),
      s = sin(yaw);
    if (!this.planted[i]) {
      anchor.set(pos.x + scale * (x * c + z * s), 0, pos.z + scale * (z * c - x * s));
      this.heading[i] = yaw;
      this.planted[i] = phase < 0.5;
      return { x, z, angle: 0 };
    }
    const dx = (anchor.x - pos.x) / scale,
      dz = (anchor.z - pos.z) / scale;
    const ax = c * dx - s * dz,
      az = c * dz + s * dx;
    const turn = this.heading[i] - yaw;
    const angle = Math.atan2(sin(turn), cos(turn));
    const side = i ? 1 : -1;
    const weight = (1 - smoothstep(phase, 0.43, 0.74)) * (1 - smoothstep(hypot(ax, az), 0.33, 0.44));
    if (phase >= 0.74 || !weight) this.planted[i] = false;
    return {
      x: lerp(x, side * clamp(side * ax, 0.044, 0.203), weight),
      z: lerp(z, clamp(az, -0.342, 0.342), weight),
      angle: clamp(angle, -0.6, 0.6) * weight,
    };
  }
}
