import * as T from 'three';
import type { Resident } from '../people/resident';
import { levelGrip, localGrip, localGripAxis } from '../people/grip';

export const cupProfile = [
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

export function cup(bishop: Resident) {
  // Radius and height in mm from the grip. Leave the full width of the
  // curled fingers and thumb between the foot and the bowl.
  const bowl = new T.Mesh(
    new T.LatheGeometry(
      cupProfile.map(([x, y]) => new T.Vector2(x * 0.001, y * 0.001)),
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

// A shallow footed bronze incense burner, held upright as the wrist turns.
export function censer(woman: Resident) {
  const profile = [
    [0, -0.076],
    [0.044, -0.076],
    [0.041, -0.069],
    [0.018, -0.061],
    [0.011, -0.048],
    [0.011, 0.049],
    [0.021, 0.055],
    [0.025, 0.065],
    [0.06, 0.074],
    [0.084, 0.098],
    [0.094, 0.119],
    [0.097, 0.126],
    [0.089, 0.126],
    [0.075, 0.1],
    [0.041, 0.084],
    [0, 0.082],
  ];
  const bronze = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      24,
    ),
    new T.MeshStandardMaterial({ color: 0xb6804c, metalness: 0.44, roughness: 0.56 }),
  );
  const coal = new T.Mesh(
    new T.IcosahedronGeometry(0.079, 1),
    new T.MeshStandardMaterial({ color: 0x251711, emissive: 0xb1320b, roughness: 1 }),
  );
  coal.scale.y = 0.25;
  coal.position.y = 0.102;
  bronze.add(coal);
  localGrip(woman.handSize, 1, bronze.position);
  const up = new T.Vector3(0, 1, 0);
  bronze.quaternion.setFromUnitVectors(up, localGripAxis);
  woman.rig.bones.LeftHand.add(bronze);

  // A thin curling plume. Offset in world space so the smoke rises
  // vertically when the hand tilts. No textures or per-frame allocations.
  const t = { value: 0 };
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(72 * 3), 3));
  const smoke = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: { time: t },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float time;
      varying float opacity;
      void main(){
        float u=fract(float(gl_VertexID)/72. + time*.31);
        float a=time*1.75-u*8.;
        vec4 p=modelMatrix*vec4(0.,.12,0.,1.);
        p.xyz+=vec3(u*(.08*sin(a)+.14*u),.78*u,.075*u*cos(a*1.5));
        gl_Position=projectionMatrix*viewMatrix*p;
        gl_PointSize=clamp((10.+u*51.)/max(.4,gl_Position.w),1.,64.);
        opacity=.25*smoothstep(0.,.07,u)*pow(1.-u,1.65);
      }`,
      fragmentShader: `
      varying float opacity;
      void main(){
        float radial=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.63,.535,.42,opacity*(1.-smoothstep(.0,.49,radial)));
      }`,
    }),
  );
  smoke.frustumCulled = false;
  bronze.add(smoke);
  return {
    tick() {
      t.value = woman.motion.time;
      coal.material.emissiveIntensity = 0.45 + 0.13 * Math.sin(t.value * 5.7);
      levelGrip(woman, 1);
    },
    dispose() {
      bronze.removeFromParent();
      for (const item of [bronze, coal, smoke]) {
        item.geometry.dispose();
        item.material.dispose();
      }
    },
  };
}

// A single curled membrane, pinched on the right margin by Sabbatius's name.
export function roll(clerk: Resident, corrected?: () => boolean, letter?: string[]) {
  const sheet = document.createElement('canvas');
  sheet.width = 192;
  sheet.height = 256;
  const pen = sheet.getContext('2d')!;
  pen.fillStyle = '#d5b57f';
  pen.fillRect(0, 0, 192, 256);
  pen.font = 'italic 12px serif';
  // Court letter with a broken seal, or Paulus's corrected register.
  const entries = corrected
    ? [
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
      ]
    : letter ?? ['†', '', 'ΤΟΙΣ ΔΩΔΕΚΑ', '', 'ΤΗΙ ΔΕΥΤΕΡΑΙ ΚΩΔΩΝΙ', 'ΠΑΡΑΔΟΤΕ ΤΗΝ', 'ΔΥΤΙΚΗΝ ΠΥΛΗΝ'];
  if (!corrected) {
    pen.fillStyle = '#802a19';
    pen.beginPath();
    pen.ellipse(123, 204, 21, 19, -0.5, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = '#bc663d';
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(122, 191);
    pen.lineTo(125, 216);
    pen.moveTo(114, 200);
    pen.lineTo(133, 198);
    pen.stroke();
  }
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
      if (!struck && corrected?.()) {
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
