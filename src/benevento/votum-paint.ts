import * as T from 'three';

// Original orans in a dark mantle. Painted once in developed wall
// coordinates. The upper part of the field gathers into the conch.
export function votumPaint() {
  if (typeof document === 'undefined') return new T.Texture();
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const ground = '#303e48',
    ochre = '#d5a453',
    light = '#ffe1a0',
    red = '#8c402d',
    mantle = '#412e39',
    line = '#2a1c24';
  function rect(c: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function disk(c: string, x: number, y: number, r: number) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  }
  function path(c: string, d: string) {
    g.fillStyle = c;
    g.fill(new Path2D(d));
  }
  function stroke(c: string, d: string, w = 2) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke(new Path2D(d));
  }
  rect(ground, 0, 0, 768, 512);
  rect(red, 0, 350, 768, 165);
  for (const y of [347, 354, 412, 418]) rect(ochre, 0, y, 768, 3);
  for (let i = 0; i < 14; i++) {
    const x = i * 57;
    disk(mantle, x, 384, 23);
    disk(ochre, x, 384, 21);
    disk(red, x, 384, 18);
    for (let j = 0; j < 6; j++)
      disk(light, x + 10 * Math.cos((j * Math.PI) / 3), 384 + 10 * Math.sin((j * Math.PI) / 3), 4.4);
  }
  g.translate(384, 0);
  for (let j = 0; j < 6; j++)
    for (let i = -5; i <= 5; i++) {
      g.save();
      g.translate(i * 66 + (j % 2) * 31, 37 + j * 54);
      path(ochre, 'M0 -9L2 -2 8 0 2 2 0 9 -2 2 -8 0 -2 -2Z');
      g.restore();
    }
  disk(red, 0, 148, 84);
  disk(light, 0, 148, 79);
  disk(ochre, 0, 148, 75);
  for (let j = 0; j < 44; j++) disk(light, 70 * cos(j), 148 + 70 * sin(j), 1.6);
  function cos(j: number) {
    return Math.cos((j * Math.PI) / 22);
  }
  function sin(j: number) {
    return Math.sin((j * Math.PI) / 22);
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    // Two palms beside the orans.
    stroke(ochre, 'M228 346Q268 238 207 116', 5);
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(227 + 18 * Math.sin(i * 0.52), 331 - 23 * i);
      g.rotate(-0.3 + 0.104 * i);
      path(i % 2 ? '#849576' : '#707e5e', 'M0 0Q22 -4 37 -36Q14 -28 0 0M0 0Q-37 -15 -42 -46Q-15 -36 0 0');
      g.restore();
    }
    path(
      '#c7824f',
      'M124 240L123 194Q110 180 118 165L126 177L129 143Q135 136 137 163L143 139Q148 139 147 164L154 147Q159 148 154 175Q160 154 164 162L157 191L149 203L147 234Z',
    );
    stroke(light, 'M137 199L130 179L145 172M137 166L138 147M148 166L151 155', 2);
    path(line, 'M24 207L102 240L111 199L163 203L174 286L70 333L77 349H0V210Z');
    path(mantle, 'M21 211L105 246L115 204L159 209L169 282L57 331L69 347H-1V210Z');
    path('#7b4850', 'M45 221L115 262L118 216L141 220L128 279L58 307L110 279Z');
    stroke(ochre, 'M112 210L161 215M111 217L160 223M164 283L74 317', 3);
    g.restore();
  }
  path(line, 'M-63 223Q-42 188 -46 142Q-43 97 -2 89Q45 99 47 143L67 251L6 320L-70 272Z');
  path(mantle, 'M-56 228Q-38 174 -42 141Q-34 99 -2 95Q41 109 41 144L58 242L-9 307L-57 272Z');
  path('#a15a3c', 'M-29 141L-3 116L26 132L30 163Q24 195 -2 204Q-26 198 -31 158Z');
  path('#d7975d', 'M-25 142L-3 119L22 134L26 160Q18 192 -1 198L-13 186L-5 174L-20 167Z');
  stroke(ochre, 'M-39 176Q-43 124 -3 112Q36 119 37 166M-54 224L-16 279L53 212M-61 253L4 320L68 261', 4);
  stroke(line, 'M-25 145Q-15 137 -5 145L-7 165L-1 168M3 145Q15 135 23 144M-10 179L0 177L8 179', 3);
  for (const x of [-15, 12]) {
    disk(light, x, 151, 4.9);
    disk(line, x - 1, 151, 3.8);
    stroke(line, 'M' + (x - 9) + ' 152q7 -9 17 -2', 2.7);
  }
  stroke(light, 'M-2 146L-2 161M-4 182L4 182M-3 96V110M-9 102H3', 2);
  // Both leaves fit in the unused strip alongside the fresco.
  g.resetTransform();
  rect('#edd4a0', 768, 0, 256, 512);
  g.font = 'bold 16px serif';
  const verses = [
    'DE PROFVNDIS',
    'CLAMAVI AD TE',
    'DOMINE',
    'DOMINE EXAVDI',
    'VOCEM MEAM',
    'FIANT AVRES',
    'TVAE INTENDENTES',
    'IN VOCEM',
    'DEPRECATIONIS',
    'MEAE',
    'SI INIQVITATES',
    'OBSERVAVERIS',
    'DOMINE DOMINE',
    'QVIS SVSTINEBIT',
    'QVIA APVD TE',
    'PROPITIATIO EST',
  ];
  verses.forEach((line, i) => {
    g.fillStyle = i % 8 === 0 ? red : '#41291d';
    g.fillText(line, 817, 62 + (i % 8) * 21 + (i >= 8 ? 246 : 0));
  });
  stroke(red, 'M810 61Q799 48 788 61L788 48Q799 61 810 51Q818 55 810 61Z', 2.2);
  disk(line, 809, 55, 1.5);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
