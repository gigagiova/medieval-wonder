import type { PerspectiveCamera } from 'three';
import { FirstPerson } from '../first-person';
import type { Thumbstick } from '../joystick';

export class HouseWalker extends FirstPerson {
  constructor(camera: PerspectiveCamera, protected joy: Thumbstick, private solids: number[][]) {
    super(camera.position, camera);
    this.onGround = true;
    this.yaw = camera.rotation.y;
    this.pitch = camera.rotation.x;
  }

  private free(x: number, z: number) {
    return Math.abs(x) < 4.63 && Math.abs(z) < 3.73 &&
      !this.solids.some(([l, t, r, b]) => x > l && x < r && z > t && z < b);
  }

  protected move(dt: number) {
    // Room bounds already include clearance. Stop only the blocked component
    // so we can slide along a wall or the table even at a run.
    const { pos, vel } = this;
    for (let i = 0; i < 5; i++) {
      const x = pos.x + vel.x * dt / 5, z = pos.z + vel.z * dt / 5;
      if (this.free(x, pos.z)) pos.x = x;
      else vel.x = 0;
      if (this.free(pos.x, z)) pos.z = z;
      else vel.z = 0;
    }
  }
}
