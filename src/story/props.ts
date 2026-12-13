import * as T from 'three';
import type { Resident } from '../people/resident';
import { gripPoint, levelGrip, localGrip, localGripAxis } from '../people/grip';

export function cup(bishop: Resident) {
  // Radius and height in mm from the grip. Leave the full width of the
  // curled fingers and thumb between the foot and the bowl.
  const profile = [
    [0, -68],
    [45, -68],
    [49, -65],
    [45, -61],
    [15, -55],
    [10.2, -48],
    [10.2, 48],
    [16, 53],
    [14, 62],
    [36, 68],
    [56, 87],
    [64, 117],
    [68, 142],
    [66, 146],
    [63, 145],
    [60, 120],
    [52, 91],
    [31, 73],
    [0, 71],
  ];
  const bowl = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x * 0.001, y * 0.001)),
      28,
    ),
    new T.MeshStandardMaterial({ color: 0xe6ad56, roughness: 0.43, metalness: 0.42 }),
  );
  const axis = new T.Vector3(0, 1, 0);
  localGrip(bishop.handSize, 1, bowl.position);
  bowl.quaternion.setFromUnitVectors(axis, localGripAxis);
  bishop.rig.bones.LeftHand.add(bowl);
  return {
    tick() {
      // The wrist levels the cup. Its stem never pivots through the fingers.
      axis.set(-0.056 * Math.sin(bishop.motion.time), 1, 0).applyQuaternion(bishop.group.quaternion);
      levelGrip(bishop, 1, axis);
    },
    dispose() {
      bowl.material.dispose();
      bowl.geometry.dispose();
      bowl.removeFromParent();
    },
  };
}

// The outer women reach across with their palms facing the strand.
// The woman in the middle already carries the lamp on her right.
export function yarnHand(i: number): -1 | 1 {
  return i === 1 ? -1 : 1;
}

// A continuous tube with its three control points pinched between finger and thumb.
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
  const path = Array.from({ length: count + 1 }, () => new T.Vector3());
  const centre = company[0],
    hand = centre.rig.bones.LeftHand;
  const mid = count / 2;
  const span = (start: number, end: number) => {
    const a = path[start],
      b = path[end];
    const sag = Math.max(0.02, 0.21 - 0.16 * a.distanceTo(b));
    for (let n = start + 1; n < end; n++) {
      const f = (n - start) / (end - start);
      path[n].lerpVectors(a, b, f).y -= 4 * sag * f * (1 - f);
    }
  };
  const tangent = new T.Vector3(),
    across = new T.Vector3(),
    normal = new T.Vector3();
  const ring = Array.from({ length: sides }, (_, s) => {
    const phase = (s * Math.PI * 2) / sides;
    return new T.Vector2(0.005 * Math.cos(phase), 0.005 * Math.sin(phase));
  });
  return {
    tick() {
      gripPoint(company[1], yarnHand(1), path[0], 'pinch');
      gripPoint(centre, yarnHand(0), path[mid], 'pinch');
      gripPoint(company[2], yarnHand(2), path[count], 'pinch');
      // The far end passes under the curled fingers before crossing to
      // the third woman. A straight line from the pinch cuts the palm.
      path[mid + 1].set(-0.055, -0.106, -0.012).multiplyScalar(centre.handSize).applyMatrix4(hand.matrixWorld);
      path[mid + 2].set(-0.04, -0.098, -0.05).multiplyScalar(centre.handSize).applyMatrix4(hand.matrixWorld);
      span(0, mid);
      span(mid + 2, count);
      for (let n = 0; n <= count; n++) {
        const v = path[n];
        // Project the preceding ring's normal onto the next section.
        // This avoids twisting the wool as it bends down the fingers.
        tangent.subVectors(path[Math.min(n + 1, count)], path[Math.max(n - 1, 0)]);
        if (n === 0) normal.set(-tangent.z, 0, tangent.x);
        across.crossVectors(normal, tangent).normalize();
        normal.crossVectors(tangent, across).normalize();
        for (let s = 0; s < sides; s++) {
          const { x, y } = ring[s];
          pos.setXYZ(
            n * sides + s,
            v.x + x * across.x + y * normal.x,
            v.y + x * across.y,
            v.z + x * across.z + y * normal.z,
          );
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

// A single curled membrane, pinched on the right margin by Sabbatius's name.
export function roll(clerk: Resident, corrected: () => boolean) {
  const sheet = document.createElement('canvas');
  sheet.width = 192;
  sheet.height = 256;
  const pen = sheet.getContext('2d')!;
  pen.fillStyle = '#d5b57f';
  pen.fillRect(0, 0, 192, 256);
  pen.font = 'italic 12px serif';
  const entries = [
    '†  nomina',
    'Iohannes',
    'Ursus',
    'Sabbatius servus Aldonis',
    'Petrus',
    'Gundoald',
    'Felix',
    'Stephanus',
    'Leo',
    'Theodorus',
    'Vitalis',
    'Sergius',
    'Romuald',
  ];
  for (const [i, entry] of entries.entries()) {
    pen.fillStyle = i === 0 ? '#932e18' : '#48302a';
    pen.fillText(entry, 20 + Math.sin(i * 4) * 2, 21 + i * 17, 155);
  }
  const ink = new T.CanvasTexture(sheet);
  ink.colorSpace = T.SRGBColorSpace;
  const cols = 6,
    rows = 24,
    pinRow = 7;
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    // Concentrate columns at the folded margin. One vertex sits exactly
    // between the pads, 5 mm from the right edge on the disputed line.
    const u = 1 - (1 - uv.getX(i)) ** 2,
      v = uv.getY(i);
    uv.setX(i, u);
    const x = 0.184 * (u - 1 + 1 / cols ** 2),
      y = 0.243 * (v - 1 + pinRow / rows);
    // The lower edge bends farther out to clear the remaining fingers.
    const fold = -0.0025 * Math.tanh(x / 0.008) - (y < 0 ? 0.014 : 0.01) * Math.tanh(y / 0.016);
    const curl = 0.013 * Math.sin(24 * x) ** 2 + 0.028 * (1 - v) ** 14;
    position.setXYZ(i, x, y, fold + curl);
  }
  geo.computeVertexNormals();
  const page = new T.Mesh(geo, new T.MeshStandardMaterial({ map: ink, roughness: 1, side: T.DoubleSide }));
  localGrip(clerk.handSize, 1, page.position, 'pinch');
  page.rotation.set(Math.PI / 2, 0, -0.37);
  clerk.rig.bones.LeftHand.add(page);
  let struck = false;
  return {
    tick() {
      if (!struck && corrected()) {
        struck = true;
        pen.strokeStyle = '#361e18';
        pen.lineWidth = 2;
        pen.beginPath();
        pen.moveTo(70, 70);
        pen.lineTo(152, 65);
        pen.stroke();
        ink.needsUpdate = true;
      }
      levelGrip(clerk, 1);
    },
    dispose() {
      page.removeFromParent();
      page.geometry.dispose();
      page.material.dispose();
      ink.dispose();
    },
  };
}
