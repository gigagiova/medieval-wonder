import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { Joystick, Pad } from './joystick';

const RADIUS = 0.35;
const EYE = 1.65;
const GRAVITY = 22;
const MAX_STEP = 0.245;
const FLOOR_Y = Math.cos(50 * Math.PI / 180);
const SKIN = 0.0001;
const DEBUG = new URLSearchParams(location.search).has('debug');

// First-person capsule controller against a static BVH collider.
export class Player {
  pos: THREE.Vector3;
  vel = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  onGround = false;
  enabled = true;
  wheelLook = false;
  keys = new Set<string>();
  bob = 0;
  stepPhase = 0;
  onStep?: (run: boolean) => void;
  private bvh: MeshBVH;
  private joy: Joystick;
  private pad = new Pad();
  private seg = new THREE.Line3();
  private box = new THREE.Box3();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private ground = new THREE.Vector3(0, 1, 0);
  private eyeOffset = 0;

  constructor(collider: THREE.Mesh, spawn: THREE.Vector3, private camera: THREE.PerspectiveCamera, dom: HTMLElement) {
    this.bvh = (collider.geometry as unknown as { boundsTree?: MeshBVH }).boundsTree ?? new MeshBVH(collider.geometry);
    this.pos = spawn.clone();
    addEventListener('keydown', (e) => { if (this.enabled && !e.repeat) this.keys.add(e.code); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.resetInput());
    this.joy = new Joystick(dom);
    // Only locked mouse movement is unbounded. Ordinary hover stops at
    // the window edge and must never steer the camera.
    document.addEventListener('mousemove', (e) => {
      if (this.enabled && document.pointerLockElement === dom) this.look(e.movementX, e.movementY);
    });
    dom.addEventListener('wheel', (e) => {
      if (!this.enabled || !this.wheelLook || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const unit = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 100;
      this.look(e.deltaX * unit, e.deltaY * unit);
    }, { passive: false });
    dom.style.touchAction = 'none';
  }

  private sight = new THREE.Ray();
  sees(feet: THREE.Vector3) {
    this.sight.origin.copy(this.pos);
    this.sight.direction.subVectors(feet, this.pos);
    this.sight.direction.y += 1.38;
    const range = this.sight.direction.length();
    this.sight.direction.normalize();
    return !this.bvh.raycastFirst(this.sight, THREE.DoubleSide, .04, Math.max(.04, range - .18));
  }

  resetInput() {
    this.keys.clear();
    this.joy.reset();
    this.vel.set(0, 0, 0);
    this.bob = this.eyeOffset = 0;
    this.ground.set(0, 1, 0);
    this.pad = new Pad();
  }

  private look(dx: number, dy: number) {
    this.yaw -= dx * 0.0022;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0022, -1.45, 1.45);
  }

  update(dt: number) {
    const k = this.keys;
    const pad = this.pad;
    if (this.enabled) pad.poll();
    // Look: touch drag (scaled up for small screens) and the right stick.
    const tl = this.joy.takeLook();
    if (tl.x || tl.y) this.look(tl.x * 1.6, tl.y * 1.6);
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
    if (this.onGround && (k.has('Space') || pad.jump)) { this.vel.y = 5.5; this.onGround = false; }

    const { x, y, z } = this.pos;
    const planted = this.onGround;
    const steps = 5;
    for (let i = 0; i < steps; i++) this.substep(dt / steps);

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
    if (DEBUG) (window as unknown as { __player: Player }).__player = this;
  }

  private substep(dt: number) {
    // Ground following and autostep as in the Rapier character controller:
    // https://rapier.rs/docs/user_guides/javascript/character_controller/
    // The BVH query handles both the capsule and the short probe below it.
    const planted = this.onGround && this.vel.y <= 0;
    const snap = planted ? MAX_STEP : SKIN;
    if (!planted) this.vel.y -= GRAVITY * dt;
    const { x: vx, z: vz } = this.vel;
    const horizontal = Math.hypot(vx, vz);
    const grade = planted && horizontal > 0
      ? (vx * this.ground.x + vz * this.ground.z) / (this.ground.y * horizontal) : 0;
    const stride = dt / Math.hypot(1, grade);
    this.pos.y += this.vel.y * dt;

    const foot = this.pos.y - EYE;
    const { start, end } = this.seg;
    start.set(this.pos.x + vx * stride, foot + RADIUS, this.pos.z + vz * stride);
    end.set(start.x, this.pos.y + 0.1 - RADIUS, start.z);
    this.box.set(start, end).expandByScalar(RADIUS + SKIN);
    this.box.min.y -= snap;
    this.box.max.y += snap;
    let floor = -Infinity;
    let ceiling = Infinity;
    this.bvh.shapecast({
      intersectsBounds: (bx) => bx.intersectsBox(this.box),
      intersectsTriangle: (tri) => {
        const d = tri.closestPointToSegment(this.seg, this.a, this.b);
        if (d > RADIUS + snap || d < 1e-8) return;
        const n = this.b.sub(this.a).multiplyScalar(1 / d);
        const depth = RADIUS - d;
        if (n.y > 0 && this.vel.y <= 0) {
          // At the seam between two sloping triangles the closest edge
          // normal may be much steeper than either of the actual faces.
          const step = n.y < FLOOR_Y && planted && this.a.y <= foot + MAX_STEP && depth > 0 &&
            (Math.abs(tri.getNormal(this.normal).y) >= FLOOR_Y ||
             Math.max(tri.a.y, tri.b.y, tri.c.y) <= foot + MAX_STEP + SKIN);
          if (n.y >= FLOOR_Y || step) {
            // Correct the foot vertically. A push along the surface normal
            // would turn gravity into sideways motion even at rest.
            const lift = n.y >= FLOOR_Y ? depth / n.y :
              Math.sqrt(Math.max(0, RADIUS ** 2 - (n.x ** 2 + n.z ** 2) * d * d)) - n.y * d;
            if (lift >= -snap && lift > floor) {
              floor = lift;
              if (n.y >= FLOOR_Y) this.ground.copy(n);
              else this.ground.set(0, 1, 0);
            }
            return;
          }
        }
        if (n.y < -FLOOR_Y) {
          ceiling = Math.min(ceiling, depth / n.y);
          return;
        }
        if (depth <= SKIN) return;
        // Walls block only the inward component. Never project a downward
        // velocity onto a wall or convert a push against one into a climb.
        const wall = this.normal.set(n.x, 0, n.z).normalize();
        start.addScaledVector(wall, depth);
        end.addScaledVector(wall, depth);
        const inward = this.vel.dot(wall);
        if (inward < 0) this.vel.addScaledVector(wall, -inward);
      },
    });
    // Check headroom before committing the step under a low lintel.
    if (planted && floor > ceiling + SKIN) {
      this.vel.set(0, 0, 0);
      return;
    }
    this.pos.x = start.x;
    this.pos.z = start.z;
    this.onGround = floor > -Infinity;
    if (this.onGround) {
      this.pos.y += floor;
      this.vel.y = 0;
    } else if (ceiling < 0) {
      this.pos.y += ceiling;
      this.vel.y = Math.min(0, this.vel.y);
    }
  }
}
