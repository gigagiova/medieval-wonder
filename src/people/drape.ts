import * as T from 'three';
import { Rig, clamp, vec, sides, sideName } from './rig';

// Loose panels are cylindrical meshes. Samples go from the free edge to
// the attachment. The turned hem and fine folds stay on the render mesh.
export interface Panel {
  start: number;
  columns: number;
  heights: number[];
  samples: number[];
  shoulder: boolean;
  guide?: Float64Array;
  overlay?: { start: number; first: number; width: number; center: number };
}

// The fitted sleeves and the mantle's collision capsules share a scale.
export const sleeveFit = (rig: Rig) => (rig.female ? 0.91 : 1);

const h = 1 / 60;
const vectors = (n: number) => Array.from({ length: n }, () => vec());
const diff = vec(),
  across = vec(),
  up = vec(),
  normal = vec();
class Capsule {
  private low = vec();
  private high = vec();
  a = vec();
  axis = vec();
  end = vec();
  inv = 0;
  limit = 1;
  from = vec();
  to = vec();
  constructor(
    readonly first: number,
    readonly last: number,
    readonly radius: number,
    readonly shin = false,
    readonly inset = 0,
  ) {}
  update(bones: T.Matrix4[], fraction: number) {
    this.from.setFromMatrixPosition(bones[this.first]);
    this.to.setFromMatrixPosition(bones[this.last]);
    if (this.inset) this.from.lerp(this.to, this.inset);
    this.a.lerp(this.from, fraction);
    this.end.lerp(this.to, fraction);
    this.axis.subVectors(this.end, this.a);
    this.inv = 1 / Math.max(1e-8, this.axis.lengthSq());
    // Continue a standing shin down to the sole so the hem cannot pass
    // underneath the ankle during the swing phase. A kneeling shin rotates
    // to horizontal and no longer needs this extension.
    this.limit = this.shin ? 1 + clamp((-this.axis.y - 0.14) * 2.3, 0, 0.56) : 1;
    // Conservatively bound the extended capsule once per substep.
    diff.copy(this.a).addScaledVector(this.axis, this.limit);
    this.low.copy(this.a).min(diff).addScalar(-this.radius - 1e-9);
    this.high.copy(this.a).max(diff).addScalar(this.radius + 1e-9);
  }
  repel(p: T.Vector3) {
    const { low, high } = this;
    if (p.y < low.y || p.y > high.y || p.x < low.x || p.x > high.x || p.z < low.z || p.z > high.z) return;
    diff.subVectors(p, this.a);
    diff.addScaledVector(this.axis, -clamp(diff.dot(this.axis) * this.inv, 0, this.limit));
    const d = diff.lengthSq();
    if (d < this.radius * this.radius && d > 1e-12) p.addScaledVector(diff, this.radius / Math.sqrt(d) - 1);
  }
}

// A closed capsule can push a low edge underneath a rising toe. Use
// the upper surface of the shoe as a one-sided contact instead.
class Shoe {
  private ankle = vec();
  private toe = vec();
  private forward = vec();
  private inv = 0;
  constructor(private joint: number) {}
  update(bones: T.Matrix4[], fraction: number) {
    const m = bones[this.joint];
    this.ankle.lerp(diff.setFromMatrixPosition(m), fraction);
    this.toe.lerp(diff.set(0, -0.032, 0.178).applyMatrix4(m), fraction);
    this.forward.subVectors(this.toe, this.ankle);
    this.inv = 1 / Math.max(1e-8, this.forward.x ** 2 + this.forward.z ** 2);
  }
  height(p: T.Vector3, project = false) {
    const d = diff.subVectors(p, this.ankle),
      f = this.forward;
    const t = clamp((d.x * f.x + d.z * f.z) * this.inv, 0, 1);
    const r2 = (d.x - t * f.x) ** 2 + (d.z - t * f.z) ** 2;
    // The rim is wider than the last to allow for the coarse sampling
    // between particles and the thickness of the turned hem.
    if (r2 >= 0.0121) return 0;
    const edge = 1 - T.MathUtils.smoothstep(r2, 0.002, 0.0121);
    const top = this.ankle.y + f.y * t + 0.059;
    const height = top * edge;
    if (project && p.y < height) {
      // Resolve along the gradient at the side of the boot. A vertical
      // correction alone makes the hem bounce between the shoe and calf.
      const u = clamp((r2 - 0.002) / 0.0101, 0, 1);
      const slope = (12 * u * (1 - u) * top) / 0.0101;
      const nx = (d.x - t * f.x) * slope,
        nz = (d.z - t * f.z) * slope;
      const distance = (height - p.y) / (1 + nx * nx + nz * nz);
      p.x += distance * nx;
      p.y += distance;
      p.z += distance * nz;
    }
    return height;
  }
}

// In rig space, before the resident's world translation, yaw and scale.
class Pose {
  world: T.Matrix4[];
  skin: T.Matrix4[];
  parents: number[];
  legs: Capsule[] = [];
  arms: Capsule[] = [];
  shoes: Shoe[] = [];
  folded = 0;
  constructor(private rig: Rig) {
    const id = (name: string) => rig.joints.indexOf(rig.bones[name]);
    this.parents = rig.joints.map((b) => rig.joints.indexOf(b.parent as T.Bone));
    this.world = rig.joints.map(() => new T.Matrix4());
    this.skin = rig.joints.map(() => new T.Matrix4());
    for (const s of sides) {
      const side = sideName(s);
      const knee = id(side + 'Leg'),
        elbow = id(side + 'ForeArm');
      this.shoes.push(new Shoe(id(side + 'Foot')));
      this.legs.push(new Capsule(id(side + 'UpLeg'), knee, 0.084), new Capsule(knee, id(side + 'Foot'), 0.081, true));
      const fit = sleeveFit(rig);
      // The upper third is already fitted to the shared shoulder guide.
      // Start the rounded arm proxy below it, or a rising elbow drives
      // a full-radius sphere through the first free row of the mantle.
      this.arms.push(
        new Capsule(id(side + 'Arm'), elbow, 0.083 * fit, false, 0.34),
        new Capsule(elbow, id(side + 'Hand'), 0.078 * fit),
      );
    }
  }
  read() {
    this.folded = 1 - T.MathUtils.smoothstep(this.rig.bones.Hips.position.y, 0.46, 0.83);
    this.rig.joints.forEach((b, i) => {
      const m = this.world[i],
        parent = this.parents[i];
      m.compose(b.position, b.quaternion, b.scale);
      if (parent >= 0) m.premultiply(this.world[parent]);
      this.skin[i].multiplyMatrices(m, this.rig.skeleton.boneInverses[i]);
    });
  }
  interpolate(fraction: number) {
    for (const shoe of this.shoes) shoe.update(this.world, fraction);
    for (const cap of this.legs) cap.update(this.world, fraction);
    for (const cap of this.arms) cap.update(this.world, fraction);
  }
}

class Sheet {
  private readonly width: number;
  private readonly count: number;
  private readonly rest: T.Vector3[];
  readonly x: T.Vector3[];
  readonly last: T.Vector3[];
  readonly target: T.Vector3[];
  private readonly goal: T.Vector3[];
  private readonly offsets: T.Vector3[];
  private readonly normals: T.Vector3[];
  private readonly vertices: number[] = [];
  private readonly links: Float32Array;
  private readonly mobility: Float32Array;
  private readonly effective: Float32Array;
  readonly reach: Float32Array;
  private readonly contactLimit?: Float32Array;
  private readonly mapping: number[] = [];
  constructor(
    private panel: Panel,
    private geometry: T.BufferGeometry,
  ) {
    const { columns, samples, heights, start, shoulder, overlay } = panel;
    const w = (this.width = columns / 2),
      n = (this.count = w * samples.length);
    this.x = vectors(n);
    this.last = vectors(n);
    this.target = vectors(n);
    this.goal = vectors(n);
    this.rest = vectors(n);
    this.offsets = vectors(n);
    this.normals = vectors(n);
    this.mobility = new Float32Array(n);
    this.reach = new Float32Array(n);
    if (shoulder) this.contactLimit = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const row = samples[Math.floor(i / w)];
      const v = start + columns * row + 2 * (i % w);
      this.vertices.push(v);
      const rest = this.rest[i].fromBufferAttribute(geometry.attributes.position, v);
      // Coarse constraints span the average envelope. Fine baked folds
      // sit on top, so a valley cannot catch on the edge of a shoe.
      if (panel.guide) rest.fromArray(panel.guide, i * 3);
      const loose = shoulder ? clamp((1.365 - rest.y) / 0.32, 0, 1) : clamp((0.959 - rest.y) / 0.82, 0, 1);
      this.mobility[i] = Math.min(1, loose * 8);
      this.reach[i] = shoulder ? loose * 0.061 : loose * (0.172 - 0.059 * loose);
      // At the clavicle the arm capsule sits above the sloping sleeve.
      // Taper contact displacement to zero by the pin line, leaving
      // enough room lower down to ride over a raised elbow.
      if (this.contactLimit) {
        this.contactLimit[i] = this.reach[i] + 0.09 * (1 - T.MathUtils.smoothstep(rest.y, 1.215, 1.351));
      }
    }
    // XPBD distance constraints. The two-hop links resist bending, but
    // allow compression as a fold closes. The diagonals resist bias shear.
    const edges: number[] = [];
    const join = (i: number, j: number, compliance: number) => {
      if (this.mobility[i] + this.mobility[j] > 0)
        edges.push(i, j, this.rest[i].distanceTo(this.rest[j]), compliance / (h * h), 0);
    };
    for (let i = n - 1; i >= 0; i--) {
      const next = i % w === w - 1 ? i + 1 - w : i + 1;
      join(i, next, 1e-5);
      join(i, i % w >= w - 2 ? i + 2 - w : i + 2, 0.00086);
      if (i + w < n) {
        join(i, i + w, 2e-6);
        join(i, next + w, 0.00016);
        join(next, i + w, 0.00016);
      }
      if (i + 2 * w < n) join(i, i + 2 * w, 0.00033);
    }
    this.links = new Float32Array(edges);
    this.effective = new Float32Array(edges.length / 5);
    // Interpolate displacements rather than positions to preserve tailoring.
    // An apron or a hanging girdle end uses exactly the corresponding weights on the skirt below.
    for (let r = 0; r <= samples[samples.length - 1]; r++) {
      let k = 0;
      while (k + 2 < samples.length && samples[k + 1] < r) k++;
      const a = samples[k],
        b = samples[k + 1];
      const t = r <= a ? 0 : clamp((heights[r] - heights[a]) / (heights[b] - heights[a]), 0, 1);
      for (let c = 0; c < columns; c++) {
        const i = k * w + (c >> 1),
          j = k * w + (((c >> 1) + 1) % w);
        const u = (c % 2) * 0.5;
        this.mapping.push(start + r * columns + c, i, j, u, t);
        if (overlay && r >= overlay.first) {
          const offset = (c + columns + (overlay.width >> 1) - overlay.center) % columns;
          if (offset < overlay.width) this.mapping.push(overlay.start + (r - overlay.first) * overlay.width + offset, i, j, u, t);
        }
      }
    }
  }
  fit(pose: Pose, reset: boolean) {
    const { skinIndex, skinWeight } = this.geometry.attributes;
    for (let i = 0; i < this.count; i++) {
      const v = this.vertices[i],
        goal = this.goal[i].setScalar(0);
      for (let k = 0; k < 4; k++) {
        const f = skinWeight.getComponent(v, k);
        if (!f) break;
        const m = pose.skin[skinIndex.getComponent(v, k)];
        goal.addScaledVector(diff.copy(this.rest[i]).applyMatrix4(m), f);
      }
      if (reset) {
        this.last[i].copy(goal);
        this.x[i].copy(goal);
        this.target[i].copy(goal);
      }
    }
  }

  private constrain() {
    const l = this.links,
      m = this.mobility,
      x = this.x;
    for (let k = 0; k < l.length; k += 5) {
      const i = l[k],
        j = l[k + 1],
        a = x[i],
        b = x[j];
      const dx = a.x - b.x,
        dy = a.y - b.y,
        dz = a.z - b.z;
      const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (length < 1e-7) continue;
      const rest = this.effective[k / 5];
      const alpha = l[k + 3],
        dl = (rest - length - alpha * l[k + 4]) / (m[i] + m[j] + alpha);
      l[k + 4] += dl;
      const fa = (m[i] * dl) / length,
        fb = (m[j] * dl) / length;
      a.x += dx * fa;
      a.y += dy * fa;
      a.z += dz * fa;
      b.x -= dx * fb;
      b.y -= dy * fb;
      b.z -= dz * fb;
    }
  }
  integrate(pose: Pose, fraction: number, impulse: T.Vector3, turn: number) {
    const { x, last, target, reach, links } = this;
    const cape = this.panel.shoulder;
    const contacts = cape ? pose.arms : pose.legs;
    const folded = cape ? 0 : pose.folded;
    for (let i = 0; i < this.count; i++) {
      const p = x[i],
        anchor = target[i].lerp(this.goal[i], fraction);
      if (!reach[i]) {
        last[i].copy(p);
        p.copy(anchor);
        continue;
      }
      diff.subVectors(p, last[i]).multiplyScalar(0.87);
      last[i].copy(p);
      diff.y -= 9.81 * h * h;
      diff.x -= turn * p.z;
      diff.z += turn * p.x;
      p.add(diff.add(impulse).clampLength(0, 0.079));
      // Weak recovery to the tailored silhouette, strongest on the mantle.
      p.lerp(anchor, cape ? 0.082 : 0.031 + 0.27 * folded);
    }
    // In a kneel each proxy cell represents several compressed folds.
    // Match its effective span to the pooled, skinned pattern.
    const fold = folded * 0.91;
    for (let k = 0; k < links.length; k += 5) {
      links[k + 4] = 0;
      const length = links[k + 2];
      this.effective[k / 5] =
        fold > 0 ? T.MathUtils.lerp(length, target[links[k]].distanceTo(target[links[k + 1]]), fold) : length;
    }
    for (let j = 0; j < 4; j++) {
      this.constrain();
      for (let i = 0; i < this.count; i++) {
        if (!reach[i]) continue;
        const p = x[i],
          anchor = target[i];
        diff.subVectors(p, anchor);
        const r = reach[i] * (1 - 0.68 * folded);
        if (diff.lengthSq() > r * r) p.copy(anchor).add(diff.setLength(r));
        if (!cape && p.y < 0.36 && folded < 1) {
          for (const shoe of pose.shoes) {
            if (folded === 0) shoe.height(p, true);
            else p.y = Math.max(p.y, shoe.height(p) * (1 - folded));
          }
        }
        for (const cap of contacts) cap.repel(p);
        if (this.contactLimit) {
          const limit = this.contactLimit[i];
          diff.subVectors(p, anchor);
          if (diff.lengthSq() > limit * limit) p.copy(anchor).add(diff.setLength(limit));
        }
        p.y = Math.max(0.021, p.y);
      }
    }
  }
  private surface(points: T.Vector3[], i: number, out: T.Vector3) {
    const w = this.width;
    across.subVectors(points[i % w === w - 1 ? i + 1 - w : i + 1], points[i % w === 0 ? i + w - 1 : i - 1]);
    up.subVectors(points[i + w < this.count ? i + w : i], points[i < w ? i : i - w]);
    return out.crossVectors(across, up).normalize();
  }
  write(data: Float32Array, blend: number) {
    const { x, target, offsets, normals, mapping, width: w } = this;
    for (let i = 0; i < this.count; i++) {
      offsets[i].subVectors(x[i], target[i]).multiplyScalar(blend);
      this.surface(x, i, normals[i])
        .sub(this.surface(target, i, normal))
        .clampLength(0, 0.95)
        .multiplyScalar(blend);
    }
    for (let k = 0; k < mapping.length; k += 5) {
      const v = mapping[k] * 6,
        i = mapping[k + 1],
        j = mapping[k + 2],
        u = mapping[k + 3],
        t = mapping[k + 4];
      for (let channel = 0; channel < 2; channel++) {
        const a = channel === 0 ? offsets : normals;
        diff
          .lerpVectors(a[i], a[j], u)
          .lerp(across.lerpVectors(a[i + w], a[j + w], u), t)
          .toArray(data, v + channel * 3);
      }
    }
  }
}

// Most wearers never come close enough to simulate. Share the untouched
// CPU storage only. Each mesh keeps its own GPU buffer and update ranges.
let still = new Float32Array(0);
function stillCloth(length: number) {
  if (still.length < length) still = new Float32Array(T.MathUtils.ceilPowerOfTwo(length));
  return still.subarray(0, length);
}

// Follow animated bones at a fixed physics rate. Only initialise the
// solver for nearby residents and never accumulate a backlog while hidden.
export class Drape {
  private pose?: Pose;
  private sheets: Sheet[] = [];
  private buffer: T.InterleavedBuffer;
  private used: number;
  private elapsed = 0;
  private previous = vec();
  private velocity = vec();
  private acceleration = vec();
  private yaw = 0;
  private spin = 0;
  private blend = 0;
  private active = false;
  constructor(
    private rig: Rig,
    private geometry: T.BufferGeometry,
    private panels: Panel[],
  ) {
    this.used = Math.max(
      ...panels.map((p) =>
        Math.max(
          p.start + p.columns * p.heights.length,
          p.overlay ? p.overlay.start + (p.heights.length - p.overlay.first) * p.overlay.width : 0,
        ),
      ),
    );
    const b = (this.buffer = new T.InterleavedBuffer(stillCloth(geometry.attributes.position.count * 6), 6));
    b.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('drape', new T.InterleavedBufferAttribute(b, 3, 0));
    geometry.setAttribute('drapeNormal', new T.InterleavedBufferAttribute(b, 3, 3));
  }
  private upload() {
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.used * 6);
    this.buffer.needsUpdate = true;
  }
  tick(dt: number, position: T.Vector3, yaw: number, scale: number, near: boolean, reset: boolean) {
    if (!near) {
      if (!this.active) {
        if (this.pose && position.distanceToSquared(this.previous) > 100) {
          this.pose = undefined;
          this.sheets = [];
          this.buffer.array = stillCloth(this.buffer.array.length);
        }
        return;
      }
      this.blend = reset ? 0 : Math.max(0, this.blend - dt * 6);
      if (!this.blend) {
        this.buffer.array.fill(0);
        this.active = false;
      } else for (const sheet of this.sheets) sheet.write(this.buffer.array as Float32Array, this.blend);
      this.upload();
      return;
    }
    if (!this.pose) {
      // Detach before the first write. The array length and layout stay fixed.
      this.buffer.array = new Float32Array(this.buffer.array.length);
      this.pose = new Pose(this.rig);
      this.sheets = this.panels.map((panel) => new Sheet(panel, this.geometry));
    }
    const pose = this.pose;
    const angle = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw));
    reset ||= !this.active || dt > 0.1 || position.distanceToSquared(this.previous) > 0.25 || Math.abs(angle) > 1;
    this.elapsed += dt;
    if (!reset && this.elapsed < h) return;
    const n = reset ? 1 : Math.min(6, Math.floor(this.elapsed / h));
    this.elapsed = reset ? 0 : this.elapsed - n * h;
    const speed = diff.subVectors(position, this.previous).multiplyScalar(1 / (scale * n * h));
    const rotation = angle / (n * h);
    if (reset) {
      this.velocity.setScalar(0);
      this.spin = 0;
      this.blend = 0;
      this.acceleration.setScalar(0);
    } else {
      this.acceleration
        .subVectors(this.velocity, speed)
        .multiplyScalar((0.48 * h) / n)
        .clampLength(0, 0.009);
      this.acceleration.applyAxisAngle(axis, -yaw);
      this.velocity.copy(speed);
    }
    const turn = reset ? 0 : clamp(((rotation - this.spin) * 0.37 * h) / n, -0.034, 0.034);
    this.spin = reset ? 0 : rotation;
    this.previous.copy(position);
    this.yaw = yaw;
    this.active = true;
    pose.read();
    for (const sheet of this.sheets) sheet.fit(pose, reset);
    for (let i = n; i > 0; i--) {
      pose.interpolate(1 / i);
      for (const sheet of this.sheets) sheet.integrate(pose, 1 / i, this.acceleration, turn);
    }
    this.blend = Math.min(1, this.blend + n * h * 6);
    for (const sheet of this.sheets) sheet.write(this.buffer.array as Float32Array, this.blend);
    this.upload();
  }
}
const axis = vec(0, 1, 0);
