import * as T from 'three';
import type { Resident } from '../people/resident';

export function cup(bishop: Resident) {
  // Hollow hammered cup with a rolled lip and short stem, parented to the left fist.
  const profile = [
    [0, 0],
    [45, 0],
    [49, 3],
    [45, 7],
    [15, 13],
    [9, 20],
    [9, 43],
    [16, 48],
    [14, 57],
    [36, 63],
    [56, 82],
    [64, 112],
    [68, 137],
    [66, 141],
    [63, 140],
    [60, 115],
    [52, 86],
    [31, 68],
    [0, 66],
  ];
  const bowl = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x * 0.001, y * 0.001)),
      28,
    ),
    new T.MeshStandardMaterial({ color: 0xe6ad56, roughness: 0.43, metalness: 0.42 }),
  );
  const hand = bishop.rig.bones.LeftHand;
  const point = new T.Vector3();
  bishop.group.add(bowl);
  return {
    tick() {
      hand.updateWorldMatrix(true, false);
      point.set(-0.014, -0.081, 0.012).applyMatrix4(hand.matrixWorld);
      bowl.position.copy(bishop.group.worldToLocal(point));
      bowl.position.y -= 0.043;
      bowl.rotation.z = 0.056 * Math.sin(bishop.motion.time);
    },
    dispose() {
      bowl.material.dispose();
      bowl.geometry.dispose();
      bowl.removeFromParent();
    },
  };
}

// A continuous tube with its three control points attached to animated palms.
// Reuse the vertex buffer as the thread sags, tightens and rises with each pull.
export function yarn(scene: T.Scene, company: Resident[]) {
  const count = 32,
    sides = 5,
    geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array((count + 1) * sides * 3), 3);
  geo.setAttribute('position', pos);
  const indices: number[] = [];
  for (let i = 0; i < count * sides; i++) {
    const j = (i + 1) % sides ? i + 1 : i + 1 - sides;
    indices.push(i, j, j + sides, i, j + sides, i + sides);
  }
  geo.setIndex(indices);
  const thread = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: 0xdd2913, emissive: 0x8c0c04, roughness: 1, side: T.DoubleSide }),
  );
  thread.frustumCulled = false;
  scene.add(thread);
  const points = [1, 0, 2].map((i) => ({
    joint: company[i].rig.bones[i === 2 ? 'RightHand' : 'LeftHand'],
    v: new T.Vector3(),
  }));
  const v = new T.Vector3();
  return {
    tick() {
      for (const { joint, v } of points) {
        joint.updateWorldMatrix(true, false);
        v.set(0, -0.078, 0.01).applyMatrix4(joint.matrixWorld);
      }
      for (let n = 0; n <= count; n++) {
        const k = n < count / 2 ? 0 : 1,
          f = (n * 2) / count - k;
        const a = points[k].v,
          b = points[k + 1].v;
        v.lerpVectors(a, b, f);
        const sag = Math.max(0.02, 0.21 - 0.16 * a.distanceTo(b));
        v.y -= 4 * sag * f * (1 - f);
        for (let s = 0; s < sides; s++) {
          const phase = (s * Math.PI * 2) / sides;
          pos.setXYZ(n * sides + s, v.x, v.y + 0.005 * Math.cos(phase), v.z + 0.005 * Math.sin(phase));
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
    dispose() {
      scene.remove(thread);
      geo.dispose();
      thread.material.dispose();
    },
  };
}
