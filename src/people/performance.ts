import curves from './gait.json';
import { MathUtils } from 'three';

// Sample CMU 07_01 at the phase of the contact solver. Each channel holds
// deviations from neutral in 0.1 mm or 0.1 mrad. Wrap the tangent too.
export function gait(phase: number) {
  const x = phase * 32,
    i = Math.floor(x),
    t = x - i;
  return (name: keyof typeof curves) => {
    const v = curves[name];
    const a = v[(i + 31) % 32],
      b = v[i % 32],
      c = v[(i + 1) % 32],
      d = v[(i + 2) % 32];
    return (2 * b + t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) * 0.00005;
  };
}

const { smoothstep } = MathUtils;
// A thought, an offer, a point of emphasis, then a rest. Stagger the
// endpoints so the fingers trail the forearm and the eyes lead the nod.
function beat(t: number, a: number, b: number, c: number, d: number) {
  return smoothstep(t, a, b) * (1 - smoothstep(t, c, d));
}
export function phrase(time: number, voice: number) {
  const t = (Math.max(0, time - 0.24 * voice) * (0.89 + 0.28 * voice)) % 3.45;
  const first = beat(t, 0.16, 0.65, 0.91, 1.57);
  const second = beat(t, 1.29, 1.64, 1.82, 2.56);
  const pause = beat(t, 0.94, 1.08, 1.22, 1.38);
  return {
    open: first + 0.82 * second,
    lift: beat(t, 0.06, 0.53, 1.05, 1.53) + 0.68 * beat(t, 1.25, 1.55, 1.91, 2.42),
    out: beat(t, 0.39, 0.91, 1.12, 1.59) + 0.5 * beat(t, 1.52, 1.84, 1.91, 2.46),
    palm: beat(t, 0.29, 0.78, 1.02, 1.51) + beat(t, 1.44, 1.78, 1.92, 2.63),
    draw: beat(t, 0, 0.19, 0.25, 0.49) + 0.77 * beat(t, 1.04, 1.29, 1.35, 1.62),
    nod: beat(t, 0.28, 0.56, 0.59, 0.91) - 0.53 * beat(t, 0.01, 0.23, 0.26, 0.45) + 0.72 * beat(t, 1.47, 1.69, 1.73, 2.13),
    words: beat(t, 0, 0.17, 2.08, 2.46) * (1 - 0.92 * pause),
    answer: beat(t, 0.82, 1.42, 1.68, 2.28),
  };
}

// Small-angle damped pendulum. A change of grip velocity imparts the
// opposite velocity to the load in the hand's frame. Integrate the free
// response analytically so the motion survives a change of display rate.
export class Swing {
  private previous = NaN;
  private speed = 0;
  private angle = 0;
  private angularSpeed = 0;
  step(position: number, dt: number, length: number) {
    if (!Number.isFinite(this.previous) || dt > 0.13 || Math.abs(position - this.previous) > 0.24) {
      this.previous = position;
      this.angle = this.angularSpeed = this.speed = 0;
    }
    if (dt <= 0) return this.angle;
    const speed = (position - this.previous) / dt;
    const kick = MathUtils.clamp((this.speed - speed) / length, -3, 3);
    this.speed = speed;
    this.previous = position;
    const drag = 3.6;
    const w = Math.sqrt(9.81 / length - drag * drag);
    const c = Math.cos(w * dt),
      s = Math.sin(w * dt),
      decay = Math.exp(-drag * dt);
    const a = this.angle,
      b = (this.angularSpeed + kick * 0.5 + drag * a) / w;
    this.angle = decay * (a * c + b * s);
    this.angularSpeed = decay * w * (b * c - a * s) - drag * this.angle + kick * 0.5;
    return 0.31 * Math.tanh(this.angle / 0.38);
  }
}
