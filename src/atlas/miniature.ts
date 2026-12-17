import type { Feature } from './plan';

// Shared by the reconstruction atlas, the parchment and the compass.
export function miniature(c: CanvasRenderingContext2D, f: Pick<Feature, "id" | "type">, x: number, y: number, size: number, kZoomed: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.lineWidth = 1.05;
  c.lineJoin = 'round';
  const ink = '#472a19',
    stone = '#ffe5b2',
    shade = '#b38254',
    tile = '#a0472a';
  const shape = (d: string, color?: string) => {
    const p = new Path2D(d);
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    c.strokeStyle = ink;
    c.stroke(p);
  };
  const id = f.id;
  if (id === 'amphitheatrum' || id === 'theatrum') {
    c.scale(1.45, 1.45);
    if (id === 'theatrum') c.rotate(0.56);
    const ring = (a: number, b: number, v: number, colour: string) => {
      c.beginPath();
      c.ellipse(0, v, a, b, 0, id === 'theatrum' ? -1.57 : 0, id === 'theatrum' ? 1.57 : Math.PI * 2);
      c.closePath();
      c.fillStyle = colour;
      c.fill();
      c.strokeStyle = ink;
      c.stroke();
    };
    ring(16, 10, 2, shade);
    ring(16, 10, -1, stone);
    ring(11, 6, -1, '#c69a67');
    ring(8, 4, -1, '#f5d69f');
    c.lineWidth = 0.65;
    for (let i = id === 'theatrum' ? -5 : 0; i < (id === 'theatrum' ? 6 : 22); i++) {
      const t = (i * Math.PI) / 11;
      c.beginPath();
      c.moveTo(15 * Math.cos(t), 9 * Math.sin(t) - 1);
      c.lineTo(11 * Math.cos(t), 6 * Math.sin(t) - 1);
      c.stroke();
    }
    if (id === 'theatrum') shape('M-6 -11H-2V9H-6Z M-9 -7H-6V5H-9Z', tile);
  } else if (f.type === 'gate' || id === 'quadraginta' || id === 'portaPagana') {
    shape('M-11 6V-9H8V6H3V1a4 4 0 0 0-8 0v5Z', stone);
    shape('M8 6l5-3v-14L8-9Z', shade);
    shape('M-12-9l5-3h21l-5 3z', stone);
    shape('M-12-8H9M-12-5H9M-9-4V5M6-4V5M-12 6H-5M3 6H9');
  } else if (id === 'redOx') {
    c.scale(1.32,1.32);
    shape('M-11 5H9V7H-11Z',shade);
    shape('M-9 5L-8 0Q-11 -6 -6 -6L0 -6Q3 -10 8 -8L12 -5L11 -3L7 -4L5 0L6 5H3L1 1L-5 0L-7 5Z',tile);
    shape('M-9 1Q-12 -6 -8 -6M3 -6Q1 -4 3 -1M8 -6H9');
  } else if (id === 'nux') {
    if(kZoomed) {
      shape('M-9 5Q-3 2 -5 -4L4 -4Q3 1 9 5L0 4Z',shade);
      shape('M-4 -2Q-6 -10 -9 -11M-6 -7L-4 -12M2 -3Q3 -9 8 -10M5 -7L4 -12');
    } else {
      shape('M-13 5Q-9 3 -10 -4L-7 -6L-4 -5Q-5 2 0 4L-7 3Z',shade);
      shape('M-6 -3Q-8 -10 -12 -12M-8 -9L-6 -13M-7 -6Q-4 -11 -1 -10');
      shape('M0 3V-5L5 -10L10 -5V4Z',stone);
      shape('M10 -5L17 -8V1L10 4Z',shade);
      shape('M5 -10L12 -13L18 -8L10 -5Z',tile);
      shape('M3 3V0a1.5 1.5 0 0 1 3 0V3Z',ink);
    }
  } else if (id==='cellarulo') {
    shape('M-15 6V-4L-11-3L-9-10L-5-8L-1-9V5Z',stone);
    shape('M-1 5V-9L4-12V2Z',shade);
    shape('M-14 1H-1M-11-3H-1M-9 1V5M-6-3V1M-8-7V-3');
    shape('M3 6Q3-3 7-5L11-4Q16-3 17 6H13Q10-2 8 6Z',tile);
  } else if (id==='pontesNicola') {
    shape('M-15 4L-14-2Q0-8 14-2L15 4H6A6 6 0 0 0-6 4Z',stone);
    shape('M-15-4Q0-10 15-4M-8 4A8 8 0 0 1 8 4');
  } else if (id.startsWith('pontes') || id === 'fratto') {
    shape('M-18 4V-1L0-7 18-2V4H15A4 4 0 0 0 7 4H5A5 6 0 0 0-5 4H-7A4 4 0 0 0-15 4Z', stone);
    shape('M-18-3L0-9 18-4');
  } else if (['curtis', 'castellumAquae', 'hortusSophiae', 'turrisCatenae'].includes(id)) {
    shape('M-13-9L0-13 13-8V5L0 9-13 5Z', shade);
    shape('M-13-5L0-1V9L-13 5Z M0-1L13-5V5L0 9Z', stone);
    for (const u of [-11, 1, 11]) {
      c.save();
      c.translate(u, u === 1 ? 1 : -2);
      shape('M-3-8H3V6H-3Z', stone);
      shape('M-5-8L0-14 5-8Z', tile);
      shape('M0-6V-3 M-1 6V2H1V6', ink);
      c.restore();
    }
  } else if (
    ['sanctusMarcianus', 'sanctusHilarius', 'sanctusPetrus', 'sanctusModestus', 'episcopium', 'caballus', 'sancta-maria'].includes(id)
  ) {
    shape('M-5-5L11-10V2L-5 8Z', shade);
    shape('M-14-5L-7-12 1-5V8H-14Z', stone);
    shape('M-7-12L7-16 15-9 1-5Z', tile);
    shape('M1-5L15-9V3L1 8Z', shade);
    shape('M-10 8V2A3 3 0 0 1-4 2V8 M-7-7v3M-7-12V-18M-10-16H-4M4-3V1M8-4V0M12-5V-1', ink);
  } else if (id === 'casaCampi') {
    shape('M-13 0L6 0V7H-13Z',stone);
    shape('M6 0L13-5V2L6 7Z',shade);
    shape('M-14 0L-10-7H10L6 0Z',stone);
    shape('M6 0L10-7L14-5L14-4L6 1Z',shade);
    shape('M-3-6L-5-1M-6-4H-2 M-12 2H5M-8 2V7M-2 2V7');
  } else if (['forum', 'bagni', 'thermae', 'iseum'].includes(id)) {
    shape('M-13 6L-11 3H11L13 6Z M-10-5H-7V3H-10Z M-2-5H1V3H-2Z M6-5H9V3H6Z', stone);
    shape('M-13-5L0-12 12-5Z', tile);
    shape('M-12-5H11V-3H-12Z', stone);
  } else if (id === 'necropolis' || id.endsWith('Burials')) {
    shape('M-15 7L-10 4L3 2L14 5L9 8L-4 9Z', shade);
    shape('M-7 5V-8H-10V-10H-7V-13H-5V-10H-2V-8H-5V5Z M4 4V-6H1V-8H4V-11H6V-8H9V-6H6V4Z', stone);
  } else if (id === 'molendinum') {
    shape('M-12 6V-5L-4-12L5-5V6Z', stone);
    shape('M-15-5L-5-14L5-12L12-5H4L-4-11L-11-5Z',tile);
    shape('M-9 6V0H-5V6M-3 2a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z',shade);
    shape('M-2 2H12M5-5V9M0-3L10 7M0 7L10-3');
  } else if (id === 'woodland') {
    shape('M-12 8Q-5 3-6-7H-3Q-4 5 1 7ZM2 6Q8 4 6-6H8L12 6Z',shade);
    shape('M-11 0Q-19-3-13-8Q-15-14-8-13Q-5-20 0-12Q6-12 3-5Q6 0-3 0Q-7-3-11 0ZM5-1Q2-4 6-8Q8-15 12-10Q19-7 14-1Z','#a9a16c');
  } else if (id === 'iseum-ruin') {
    shape('M-14 7L-11 4H11L14 7ZM-10 4V-3L-6-5V4ZM-3 4L-2-12L0-16L2-12L3 4ZM6 4V-8L10-6V4Z',stone);
    shape('M0-16V4H3L2-12Z',tile);
  } else if (f.type === 'house' || id === 'house') {
    shape('M-12 7V-3L-5-10L2-3V7Z',stone);
    shape('M2-3L13-6V3L2 7Z',shade);
    shape('M-14-3L-5-12L7-15L15-6L2-2L-5-10L-11-3Z',tile);
    shape('M-8 7V1H-4V7ZM-1-3V0M6-2V1M10-3V0',ink);
    if(id==='medicus') shape('M-13 9L-11 5H0L2 9Z M-10 5L-5 1');
  } else if (f.type === 'tower') {
    shape('M-7 7V-10L1-14L9-10V4L2 8Z',stone);
    shape('M2 8V-8L9-10V4Z',shade);
    shape('M-9-9L0-17L11-10L2-7Z',tile);
    shape('M-4 7V2H-1V7M-4-5V-2M5-5V-3',ink);
  } else {
    shape('M-6 0L0-6 6 0 0 6Z', stone);
    shape('M-3 0L0-3 3 0 0 3Z', tile);
  }
  c.restore();
}
