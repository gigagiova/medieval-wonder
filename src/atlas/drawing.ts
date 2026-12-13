import { attrition } from '../benevento/fringe-wear';
import { inkStreetBed, inkRemains, remainsPath } from '../cartography';
import { isStreetBed, type Feature, type Plan, type Point } from './plan';

type C = CanvasRenderingContext2D;
export type View = { x: number; z: number; k: number };
export const layers = {
  labels: 'Place names',
  site: 'Landmarks',
  house: 'Buildings in use',
  court: 'Ruins and courtyards',
  plot: 'Gardens and yards',
  road: 'Roads and lanes',
  wall: 'Walls, gates and towers',
  river: 'Rivers',
  relief: 'Terrain relief',
  axes: 'Roman street pattern',
  modern: 'Modern street traces',
  roman: 'Palomba’s Appia',
  gap: 'Abandoned frontages',
  survey: 'Mapped wall remains',
  later: 'Extension of 774',
};
export type Layer = keyof typeof layers;
const occupied = (f: Feature) =>
  f.type === 'house' || (f.type === 'room' && ['household', 'wool', 'stores', 'tack'].includes(f.kind ?? ''));
export const layer = (f: Feature): Layer =>
  occupied(f)
    ? 'house'
    : ((
        { lane: 'road', track: 'road', room: 'court', gate: 'wall', tower: 'wall', well: 'plot' } as Partial<
          Record<Feature['type'], Layer>
        >
      )[f.type] ?? (f.type as Layer));
export const polygon = (f: Feature) => ['house', 'court', 'room', 'plot'].includes(f.type);
export const point = (f: Feature): Point =>
  [0, 1].map((k) => f.pts.reduce((a, p) => a + p[k], 0) / f.pts.length) as Point;
export function line(pts: Point[], close = false) {
  const path = new Path2D();
  for (const p of pts) path.lineTo(...p);
  if (close) path.closePath();
  return path;
}
function surface(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d')!;
}
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Reuse the same 5 m survey for hill shading, downhill pen marks and the pin readout.
function terrain(grid: Plan['terrain'], buildings: number[][]) {
  const { nx, nz, step, x0, z0, unitsPerMetre } = grid;
  const bytes = atob(grid.dm),
    h = new Float32Array(nx * nz);
  for (let i = 0; i < h.length; i++)
    h[i] = (((bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8)) << 16) >> 16) / unitsPerMetre;
  function height(x: number, z: number) {
    const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / step)),
      v = Math.min(nz - 1.001, Math.max(0, (z - z0) / step));
    const i = Math.floor(v) * nx + Math.floor(u),
      a = u % 1,
      b = v % 1;
    return (1 - b) * (h[i] * (1 - a) + h[i + 1] * a) + b * (h[i + nx] * (1 - a) + h[i + nx + 1] * a);
  }
  const w = (nx - 1) * step,
    d = (nz - 1) * step,
    base = surface(w, d),
    raw = base.createImageData(w, d);
  const rnd = random(7792);
  for (let j = 0; j < d; j++)
    for (let i = 0; i < w; i++) {
      const x = i + x0,
        z = j + z0,
        y = height(x, z),
        dx = height(x + 6, z) - height(x - 6, z),
        dz = height(x, z + 6) - height(x, z - 6);
      const level = Math.abs(y / 10 - Math.round(y / 10)),
        slope = Math.hypot(dx, dz);
      const shade =
        Math.min(12, Math.max(-32, 3.5 * (dx + dz) - slope)) + (rnd() - 0.5) * 10 - (level < 0.006 * slope ? 14 : 0);
      const meadow = Math.max(0, Math.min(1, (135 - y) / 38)),
        o = 4 * (j * w + i);
      raw.data[o] = 238 + shade - meadow * 26;
      raw.data[o + 1] = 216 + shade - meadow * 10;
      raw.data[o + 2] = 172 + shade + meadow * 2;
      raw.data[o + 3] = 255;
    }
  base.putImageData(raw, 0, 0);
  base.translate(-x0, -z0);
  base.strokeStyle = '#68412342';
  base.lineWidth = 0.66;
  for (let i = 0; i < 47000; i++) {
    const x = x0 + rnd() * w,
      z = z0 + rnd() * d;
    const dx = height(x + 9, z) - height(x - 9, z),
      dz = height(x, z + 9) - height(x, z - 9),
      m = Math.hypot(dx, dz);
    if (m < 2.1 + rnd() * 3) continue;
    base.beginPath();
    for (let k = -2; k <= 2; k++) {
      const a = x + (k * dz * 2) / m,
        b = z - (k * dx * 2) / m,
        t = (3 + rnd() * Math.min(12, m * 1.4)) / m;
      base.moveTo(a, b);
      base.lineTo(a + dx * t, b + dz * t);
    }
    base.stroke();
  }
  // Reserve the plotted buildings in the decorative woodland wash. A
  // coarse mask is enough for tree crowns, and is discarded after baking.
  const stride = Math.ceil(w / 4);
  const clear = new Uint8Array(stride * Math.ceil(d / 4));
  for (const [left, right, top, bottom] of buildings) {
    const lo = Math.max(0, Math.floor((left - x0 - 4) / 4));
    const hi = Math.min(stride, Math.ceil((right - x0 + 4) / 4));
    for (let row = Math.floor((top - z0 - 4) / 4); row < (bottom - z0 + 4) / 4; row++)
      if (row >= 0 && hi > lo) clear.fill(1, row * stride + lo, row * stride + hi);
  }
  // Small engraved groves outside the town. Decorative cover only.
  for (let i = 0; i < 1250; i++) {
    const x = x0 + rnd() * w,
      z = z0 + rnd() * d;
    // A fading belt of scrub, including a few groves among the ruins.
    const edge = Math.max((-550 - x) / 185, (x - 639) / 104, (-330 - z) / 145, (z - 151) / 118);
    if (edge < rnd()) continue;
    for (let j = 0; j < 4 + rnd() * 16; j++) {
      const a = x + 60 * (rnd() - rnd()),
        b = z + 55 * (rnd() - rnd()),
        r = 1.8 + rnd() * 2.2;
      base.fillStyle = rnd() > 0.55 ? '#6a703d78' : '#86804e80';
      if (clear[Math.floor((b - z0) / 4) * stride + Math.floor((a - x0) / 4)]) continue;
      base.strokeStyle = '#4a431e94';
      base.beginPath();
      base.moveTo(a, b);
      base.lineTo(a, b + r * 1.75);
      base.moveTo(a + r, b);
      base.ellipse(a, b, r, r * 1.17, 0, 0, 7);
      base.fill();
      base.stroke();
    }
  }
  return { height, base: base.canvas };
}
function paper() {
  const tile = surface(512, 512),
    rnd = random(700);
  for (let size = 4; size <= 512; size *= 2) {
    const c = surface(size, size),
      raw = c.createImageData(size, size);
    for (let i = 0; i < raw.data.length; i += 4) {
      raw.data[i] = raw.data[i + 1] = raw.data[i + 2] = rnd() * 255;
      raw.data[i + 3] = 255;
    }
    c.putImageData(raw, 0, 0);
    tile.globalAlpha = size === 4 ? 1 : size === 512 ? 0.51 : 0.33;
    tile.drawImage(c.canvas, 0, 0, 512, 512);
  }
  return tile.canvas;
}

const captions: Record<string, string> = {
  sanctusHilarius: 'S. Hilarius',
  sanctusPetrus: 'S. Petrus',
  sanctusModestus: 'S. Modestus',
  laurentii: 'Porta S. Laurentii',
  pontesOnuphrii: 'Pons S. Onuphrii',
  necropolis: 'Coemeterium',
  quadraginta: 'Santi Quaranta',
  triggioBurials: 'Sepulcra',
  fratto: 'Ponte Fratto',
};
const priority = [
  'theatrum',
  'aurea',
  'curtis',
  'episcopium',
  'amphitheatrum',
  'quadraginta',
  'summa',
  'pontesLeprosus',
  'laurentii',
  'sacramenti',
  'thermae',
  'forum',
  'pontesOnuphrii',
  'sanctusModestus',
  'sanctusPetrus',
  'castellumAquae',
  'sanctusHilarius',
  'turrisCatenae',
  'rufina',
  'necropolis',
  'nux',
  'cellarulo',
  'fratto',
  'gloriosa',
  'triggioBurials',
  'rectoris',
  'caballus',
  'iseum',
  'hortusSophiae',
  'triggio',
  'trescene',
];
const rank = (f: Feature) => {
  const i = priority.indexOf(f.id);
  return i < 0 ? 100 : i;
};
function miniature(c: C, f: Feature, x: number, y: number, size: number, kZoomed: boolean) {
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
  } else if (f.type === 'gate' || id === 'quadraginta') {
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
    ['sanctusHilarius', 'sanctusPetrus', 'sanctusModestus', 'episcopium', 'caballus', 'sancta-maria'].includes(id)
  ) {
    shape('M-5-5L11-10V2L-5 8Z', shade);
    shape('M-14-5L-7-12 1-5V8H-14Z', stone);
    shape('M-7-12L7-16 15-9 1-5Z', tile);
    shape('M1-5L15-9V3L1 8Z', shade);
    shape('M-10 8V2A3 3 0 0 1-4 2V8 M-7-7v3M-7-12V-18M-10-16H-4M4-3V1M8-4V0M12-5V-1', ink);
  } else if (['forum', 'thermae', 'iseum'].includes(id)) {
    shape('M-13 6L-11 3H11L13 6Z M-10-5H-7V3H-10Z M-2-5H1V3H-2Z M6-5H9V3H6Z', stone);
    shape('M-13-5L0-12 12-5Z', tile);
    shape('M-12-5H11V-3H-12Z', stone);
  } else {
    shape('M-6 0L0-6 6 0 0 6Z', stone);
    shape('M-3 0L0-3 3 0 0 3Z', tile);
  }
  c.restore();
}

export function makeSheet(c: C, data: Plan, on: Set<Layer>) {
  const items = data.features.map((f) => ({
    f,
    path: line(f.pts, polygon(f)),
    centre: point(f),
    detail: f.type === 'room' && f.detail ? [remainsPath(f.detail)] : f.detail?.map((p) => line(p, p.length > 2)),
    box: [0, 1].flatMap((k) => {
      const v = f.pts.map((p) => p[k]);
      return [Math.min(...v), Math.max(...v)];
    }),
  }));
  const buildings = items.filter(({ f }) => f.type === 'room' || f.type === 'house' || f.type === 'court');
  const { height, base } = terrain(data.terrain, buildings.map(({ box }) => box)),
    texture = c.createPattern(paper(), 'repeat')!;
  const spine = line(data.axes.spine);
  const linework = (parts: Point[][]) => {
    const marks = new Path2D();
    for (const [a, b] of parts) {
      marks.moveTo(...a);
      marks.lineTo(...b);
    }
    return marks;
  };
  const longitudinal = linework(data.axes.parallel),
    crossing = linework(data.axes.transverse);
  const names = items
    .filter(
      (o) =>
        o.f.visit || o.f.type === 'gate' || o.f.type === 'site' || (o.f.type === 'tower' && o.f.title !== 'Wall tower'),
    )
    .sort((a, b) => rank(a.f) - rank(b.f));
  const targets: { f: Feature; x: number; y: number; w: number; h: number }[] = [];
  let visible = items;
  function draw(v: View, W: number, H: number, dpr: number, chosen?: Feature, pin?: Point) {
    const { x, z, k } = v,
      sx = (u: number) => (u - x) * k + W / 2,
      sy = (b: number) => (b - z) * k + H / 2;
    visible = items.filter(
      ({ box: [l, r, t, b], f }) =>
        (on.has(layer(f)) || (on.has('axes') && isStreetBed(f)) || (f.type === 'court' && f.kind === 'home' && on.has('house'))) &&
        sx(r) > -70 &&
        sx(l) < W + 70 &&
        sy(b) > -70 &&
        sy(t) < H + 70,
    );
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#ebd7ae';
    c.fillRect(0, 0, W, H);
    c.save();
    c.translate(sx(0), sy(0));
    c.scale(k, k);
    if (on.has('relief')) c.drawImage(base, data.terrain.x0, data.terrain.z0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    function stroke(p: Path2D, color: string, w: number) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke(p);
    }
    function fill(p: Path2D, color: string) {
      c.fillStyle = color;
      c.fill(p);
    }
    const compare = on.has('modern') || on.has('roman');
    // Paint all banks before any water so the Sabato opens into the Calore.
    const rivers = visible.filter(({ f }) => f.type === 'river');
    for (const [color, inset] of [
      ['#665834', 1.6], ['#e7dbad', 0], ['#658e88', -3],
      ['#91b2a6', -5], ['#769c98', -7], ['#81a9a4', -12],
    ] as const)
      for (const { f, path } of rivers) stroke(path, color, f.width! + inset);
    for (const { f, path } of visible)
      if (f.type === 'plot') {
        fill(path, ['orto', 'pratum', 'hortulus', 'pomarium', 'vinea'].includes(f.kind!) ? '#8c944473' : '#aa805935');
        stroke(path, '#77602d80', 0.4);
      }
    // Old traces go underneath working roads, including at junctions.
    for (const { f, path } of visible) {
      if (!isStreetBed(f)) continue;
      const direction = f.kind === 'old-axis' ? '#923714bf' : '#0b5961bf';
      inkStreetBed(c, path, k, on.has('axes') ? direction : undefined);
    }
    for (const { f, path } of visible)
      if (['road', 'track', 'lane', 'gap'].includes(f.type) && !isStreetBed(f)) {
        const w = f.width ?? 2;
        if (f.type === 'gap') {
          c.setLineDash([3, 3]);
          stroke(path, '#416445', 1.4);
          c.setLineDash([]);
          continue;
        }
        if (f.type === 'lane' && f.kind !== 'branch' && k < 1.5) continue;
        if (f.type !== 'lane') stroke(path, '#856038b0', w + Math.max(1, 1.3 / k));
        stroke(path, '#fff0c9', w);
      }
    for (const {
      f,
      path,
      detail,
      box: [l, r, t, b],
    } of visible) {
      if (f.type === 'house' || f.type === 'room' || f.type === 'court') {
        const ruin = (mark: Path2D, faint = false) => {
          c.setLineDash([Math.max(2.45, 2.2 / k), Math.max(1.08, 1.25 / k)]);
          stroke(mark, faint ? '#62553c8a' : '#534735bf', Math.max(0.68, 0.91 / k));
          c.setLineDash([]);
        };
        if (f.type === 'room' && detail) {
          inkRemains(c, detail[0], f.kind!, k, attrition((l+r)/2,(t+b)/2));
          continue;
        }
        if (f.type === 'court' && detail) {
          // The parcel is selectable even where its frontage has gone.

          for (const [i, mark] of detail.entries()) {
            if (f.kind === 'home' && i === detail.length - 1) {
              if (!on.has('house')) continue;
              c.save();
              c.translate(0.62, 1.05);
              fill(mark, '#5c301c68');
              c.restore();
              fill(mark, compare ? '#bd7953' : '#b04b29');
              stroke(mark, '#642d1c', Math.max(0.43, 0.61 / k));
              const [a, b] = f.detail![i];
              stroke(line([a, b]), '#f2ad67', 0.55);
            } else if (on.has('court')) ruin(mark, f.kind === 'robbed');
          }
          if (f.tree && on.has('court')) {
            c.beginPath();
            c.arc(...f.tree, 1.82, 0, Math.PI * 2);
            c.fillStyle = '#72743f9c';
            c.fill();
          }
          continue;
        }
        const built = occupied(f);
        const colour = Math.abs(Math.round(l * 11)) % 5;
        if (built) {
          c.save();
          c.translate(0.75, 1.35);
          fill(path, '#68422170');
          c.restore();
          fill(path, f.id==='tugurium' ? '#a9894d' : compare ? '#c58a62' : ['#b65533', '#c36a3b', '#a44425', '#be592e', '#c37346'][colour]);
          c.save();
          c.clip(path);
          c.translate((r + l) / 2, (t + b) / 2);
          const e = f.pts[0],
            q = f.pts[1],
            m = r - l + b - t;
          c.rotate(Math.atan2(q[1] - e[1], q[0] - e[0]));
          c.fillStyle = '#73341c39';
          c.fillRect(-m, 0, 2 * m, m);
          c.fillStyle = '#ffe1aaab';
          c.fillRect(-m, -0.42, m * 2, 0.42);
          if (k > 1.2) {
            c.beginPath();
            for (let j = -m; j < m; j += 2) {
              c.moveTo(j, 0.4);
              c.lineTo(j + 1, m);
            }
            c.lineWidth = 0.33;
            c.strokeStyle = '#57241360';
            c.stroke();
          }
          c.restore();
          stroke(path, '#60351f', Math.max(0.44, 0.61 / k));
        } else {
          // An open return and broken wall ends leave the yard unpainted.
          const pts = f.pts;
          ruin(line(pts));
          if (pts.length === 4) {
            const [a, , , b] = pts;
            const along = (t: number): Point => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
            ruin(line([a, along(0.29)]));
            ruin(line([b, along(0.78)]));
          }
        }
      } else if (f.type === 'well' && k > 1.7) {
        c.beginPath();
        c.arc(...f.pts[0], 1.1, 0, Math.PI * 2);
        c.fillStyle = '#588a87';
        c.fill();
        c.strokeStyle = '#56391e';
        c.lineWidth = 0.46;
        c.stroke();
      }
    }
    const theatre = data.features.find((f) => f.id === 'theatrum');
    if (k > 1.35 && theatre && on.has('site')) {
      c.save();
      c.translate(...theatre.pts[0]);
      c.rotate(0.563);
      const ring = new Path2D();
      ring.arc(0, 0, 44, -Math.PI / 2, Math.PI / 2);
      ring.arc(0, 0, 11, Math.PI / 2, -Math.PI / 2, true);
      ring.closePath();
      fill(ring, '#d5ae77');
      stroke(ring, '#63391e', 1.15);
      for (let r = 14; r < 44; r += 3) {
        const arc = new Path2D();
        arc.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
        stroke(arc, '#865735', r === 29 ? 1.3 : 0.51);
      }
      for (let i = -5; i <= 5; i++) {
        const u = Math.cos((i * Math.PI) / 12),
          v = Math.sin((i * Math.PI) / 12);
        stroke(
          line([
            [12 * u, 12 * v],
            [43 * u, 43 * v],
          ]),
          '#ffedc7',
          1.4,
        );
      }
      const stage = line(
        [
          [-12, -35],
          [-3, -35],
          [-3, 35],
          [-12, 35],
        ],
        true,
      );
      fill(stage, '#b98559');
      stroke(stage, '#603f26', 0.9);
      c.restore();
    }
    if (on.has('axes')) {
      const weight = Math.max(1.7, 1.75 / k);
      stroke(longitudinal, '#fff1c7', weight + 1.3 / k);
      stroke(crossing, '#fff1c7', weight + 1.3 / k);
      stroke(longitudinal, '#923714', weight);
      stroke(crossing, '#0b5961', weight);
      stroke(spine, '#ffe4a0', weight * 2.5);
      stroke(spine, '#86260e', weight * 1.85);
    }
    if (compare) {
      for (const { f, path } of visible) {
        if (f.kind === 'branch') stroke(path, '#a33217', Math.max(1.45, 2.6 / k));
        if (f.id === 'via-appia' || f.id === 'platea') stroke(path, '#a33217', Math.max(3.5, 4.5 / k));
      }
    }
    for (const { f, path } of visible) {
      if (f.type === 'wall') {
        const w = Math.max(4.2, 4 / k);
        stroke(path, '#482e20', w + 1.35);
        stroke(path, '#c99761', w - 1.2);
        c.setLineDash([2.3, 2]);
        stroke(path, '#613821', w - 1.3);
        c.setLineDash([]);
      }
      if (f.type === 'modern') {
        c.setLineDash([6 / k, 4 / k]);
        stroke(path, '#fff3d4', f.kind === 'axis' ? 3 / k : 2.1 / k);
        stroke(path, '#095971', f.kind === 'axis' ? 2.3 / k : 1.45 / k);
        c.setLineDash([]);
      }
      if (f.type === 'roman') {
        c.setLineDash([9 / k, 6 / k]);
        stroke(path, '#593179', 2.3 / k);
        c.setLineDash([]);
      }
      if (f.type === 'later' || f.type === 'survey') {
        if (f.type === 'later') c.setLineDash([9, 5]);
        stroke(path, f.type === 'later' ? '#346f53' : '#2d6096', Math.max(2.5, 3 / k));
        c.setLineDash([]);
      }
      if (f.type === 'tower') {
        const p = f.pts[0],
          a = Math.max(3.8, 3.5 / k);
        c.fillStyle = '#e7c187';
        c.fillRect(p[0] - a, p[1] - a, a * 2, a * 2);
        c.strokeStyle = '#4a2618';
        c.lineWidth = 1.6 / k;
        c.strokeRect(p[0] - a, p[1] - a, a * 2, a * 2);
      }
    }
    if (chosen && on.has(layer(chosen))) {
      const p = line(chosen.pts, polygon(chosen));
      if (polygon(chosen)) fill(p, '#a40f0080');
      stroke(p, '#fff3cf', 5 / k);
      stroke(p, '#921e0a', 2.6 / k);
    }
    c.restore();
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.14;
    c.fillStyle = texture;
    c.fillRect(0, 0, W, H);
    c.restore();
    targets.length = 0;
    const near = (a: number, b: number, w: number, h: number) =>
      (a + w > W - 80 && (b - h < 115 || b + h > H - 290)) ||
      (a - w < 156 && b + h > H - 126) ||
      (b + h > H - 82 && Math.abs(a - W / 2) < 255 + w) ||
      targets.some((t) => Math.abs(t.x - a) < w + t.w && Math.abs(t.y - b) < h + t.h);
    const marks = names.filter(
      (o) => on.has(layer(o.f)) && ((o.f.kind !== 'arrival' && rank(o.f) < 100) || k > 2.25 || chosen === o.f),
    );
    const size = Math.max(0.63, Math.min(k, 1.4));
    const drawn = [];
    for (const {
      f,
      centre: [u, v],
    } of marks) {
      const a = sx(u),
        b = sy(v);
      if (a < 0 || a > W || b < 0 || b > H) continue;
      const scale = rank(f) < 100 ? size : 0.8;
      const w = scale * (f.id.includes('theatrum') ? 23 : rank(f) < 100 ? 13 : 7);
      if (near(a, b, w, 10 * scale) && chosen !== f) continue;
      if ((f.type !== 'house' || k < 5) && (f.id !== 'theatrum' || k <= 1.35)) miniature(c, f, a, b, scale, k >= 5);
      targets.push({ x: a, y: b, w, h: 12 * scale, f });
      drawn.push({ a, b, w, f });
    }
    if (on.has('labels')) {
      function text(f: Feature, caption: string, a: number, b: number, fs: number, italic = false) {
        c.font = (italic ? '' : '600 ') + fs + 'px ' + (italic ? 'Fell' : 'Cardo') + ', Georgia, serif';
        const w = c.measureText(caption).width / 2 + 4,
          h = fs * 0.61;
        if (a - w < 4 || a + w > W - 5 || b - h < 3 || b + h > H - 8 || near(a, b, w, h)) return false;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = 3.6;
        c.strokeStyle = '#f5e4bc';
        c.strokeText(caption, a, b);
        c.fillStyle = f.type === 'river' ? '#255256' : italic ? '#72401e' : '#382117';
        c.fillText(caption, a, b);
        targets.push({ f, x: a, y: b, w, h });
        return true;
      }
      for (const { a, b, w, f } of drawn) {
        const fs = rank(f) < 10 ? Math.max(14, Math.min(18, 14 + size * 2)) : 14;
        for (const sign of [1, -1])
          if (text(f, captions[f.id] ?? f.title, a, b + sign * (11 + 11 * size + (w > 20 ? 6 : 0)), fs)) break;
      }
      for (const { f } of visible)
        if ((f.type === 'road' || f.type === 'river') && (k > 1 || !f.id.startsWith('semita'))) {
          const n = f.pts.length;
          for (let i = 0; i < n; i++) {
            const p = f.pts[(i + Math.floor(n * 0.46)) % n],
              a = sx(p[0]),
              b = sy(p[1]) - 14;
            if (text(f, f.title + (f.type === 'river' ? ' flumen' : ''), a, b, f.type === 'river' ? 18 : 15, true))
              break;
          }
        }
    }
    if (pin) {
      const a = sx(pin[0]),
        b = sy(pin[1]);
      c.beginPath();
      c.arc(a, b, 8, 0, 7);
      c.lineWidth = 3;
      c.strokeStyle = '#fff2d1';
      c.stroke();
      c.fillStyle = '#9d2a16';
      c.fill();
      c.beginPath();
      c.arc(a, b, 3, 0, 7);
      c.fillStyle = '#fff2d1';
      c.fill();
    }
  }
  function pick(v: View, x: number, y: number, p: Point) {
    const label = targets.find((t) => Math.abs(t.x - x) <= t.w && Math.abs(t.y - y) <= t.h);
    if (label) return label.f;
    c.save();
    c.resetTransform();
    let best: Feature | undefined,
      score = Infinity;
    for (const {
      f,
      path,
      box: [l, r, t, b],
    } of visible) {
      if (f.type === 'lane' && f.kind !== 'branch' && v.k < 1.5) continue;
      const pad = (f.width ?? 0) / 2 + 5 / v.k;
      if (p[0] < l - pad || p[0] > r + pad || p[1] < t - pad || p[1] > b + pad) continue;
      if (polygon(f)) {
        if (c.isPointInPath(path, ...p)) {
          const rank = f.type === 'plot' ? 1000 : 0;
          if (rank <= score) {
            score = rank;
            best = f;
          }
        }
      } else if (f.pts.length > 1) {
        for (let i = 1; i < f.pts.length; i++) {
          const [a, b] = f.pts[i - 1],
            dx = f.pts[i][0] - a,
            dz = f.pts[i][1] - b;
          const u = Math.max(0, Math.min(1, ((p[0] - a) * dx + (p[1] - b) * dz) / (dx * dx + dz * dz || 1)));
          const d = Math.hypot(a + u * dx - p[0], b + u * dz - p[1]);
          const rank = d * v.k + (f.type === 'lane' ? 1 : 0);
          if (d <= pad && rank < score) {
            score = rank;
            best = f;
          }
        }
      } else if (
        !['gate', 'site'].includes(f.type) &&
        score > 1 &&
        Math.hypot(p[0] - l, p[1] - t) < Math.max(5 / v.k, f.type === 'well' ? 1.2 : 4)
      ) {
        best = f;
        score = 1;
      }
    }
    c.restore();
    return best;
  }
  return { draw, pick, height };
}
