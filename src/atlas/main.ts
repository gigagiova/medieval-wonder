import { fitSheet, sheet as bounds } from '../cartography';
import { makeSheet, layer, layers, point, polygon, type Layer, type View } from './drawing';
import type { Plan, Feature, Point } from './plan';
import { describe, sources, romanText } from './notes';
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const canvas = document.querySelector('canvas')!,
  panel = $('aside'),
  body = $('section'),
  toast = $('#toast');
let timer = 0;
function notice(message: string) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (toast.hidden = true), 3200);
}
const met = (n: number) => n.toLocaleString('en-GB', { maximumFractionDigits: 1 });
const round = (n: number) => Number(n.toFixed(2));
function start(data: Plan) {
  const { features } = data;
  const active = new Set<Layer>((Object.keys(layers) as Layer[]).slice(0, 9));
  const sheet = makeSheet(canvas.getContext('2d')!, data, active);
  const v: View = { x: 0, z: 0, k: 1 };
  let W = 0,
    H = 0,
    dpr = 1,
    pending = 0,
    pinned = false,
    chosen: Feature | undefined,
    pin: Point | undefined;
  function fit() {
    v.x = -65;
    v.z = -109;
    v.k = Math.min(W / 1770, H / 970);
    if (W < 680) {
      v.x = -46;
      v.k = Math.min(W / 820, H / 880);
    }
    clamp();
  }
  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  function paint() {
    pending = 0;
    sheet.draw(v, W, H, dpr, chosen, pin);
    const m = [500, 200, 100, 50, 25, 10, 5, 2, 1].find((q) => q * v.k <= Math.min(W * 0.24, 125)) ?? 1;
    $('#scale span').textContent = m + ' m';
    $('#scale div').style.width = m * v.k + 'px';
  }
  function draw() {
    clamp();
    if (!pending) pending = requestAnimationFrame(paint);
  }
  function world(x: number, y: number): Point {
    return [(x - W / 2) / v.k + v.x, (y - H / 2) / v.k + v.z];
  }
  function clamp() {
    Object.assign(v, fitSheet(v.x, v.z, v.k, W, H, 32));
  }
  function zoom(factor: number, x = W / 2, y = H / 2, origin = world(x, y)) {
    v.k *= factor;
    clamp();
    v.x = origin[0] - (x - W / 2) / v.k;
    v.z = origin[1] - (y - H / 2) / v.k;
    draw();
  }
  function state() {
    const p = new URLSearchParams();
    p.set('view', [round(v.x), round(v.z), v.k.toFixed(4)].join(','));
    if (pin) p.set('pin', pin.map(round).join(','));
    if (chosen) p.set('id', chosen.id);
    p.set('layers', [...active].join(','));
    return '#' + p.toString().replaceAll('%2C', ',');
  }
  function save() {
    history.replaceState(null, '', state());
  }
  function toggle(key: Layer) {
    if (active.has(key)) active.delete(key);
    else active.add(key);
    $('#roman').setAttribute('aria-pressed', String(active.has('modern')));
    draw();
    save();
  }
  function disarm() {
    pinned = false;
    $('#pin').setAttribute('aria-pressed', 'false');
    canvas.style.cursor = '';
    toast.hidden = true;
  }
  function close() {
    chosen = pin = undefined;
    panel.hidden = true;
    disarm();
    for (const el of Array.from(document.querySelectorAll('nav button'))) el.setAttribute('aria-expanded', 'false');
    draw();
    save();
  }
  function open(name: string, title: string, subtitle: string, html: string) {
    body.onchange = null;
    disarm();
    panel.hidden = false;
    panel.dataset.page = name;
    for (const el of Array.from(document.querySelectorAll('nav button')))
      el.setAttribute('aria-expanded', String(el.id === name));
    body.innerHTML = '<div class="eyebrow">' + subtitle + '</div><h1>' + title + '</h1>' + html;
    body.scrollTop = 0;
  }
  const byId = (s: string) => features.find((f) => f.id === s);
  function focus(p: Point) {
    v.x = p[0];
    v.z = p[1];
    const r = panel.getBoundingClientRect();
    if (r.width >= W * 0.92) v.z += r.height / (2 * v.k);
    else v.x -= (r.right + 8) / (2 * v.k);
    clamp();
  }
  function stat(key: string, value: string) {
    return '<div><span>' + key + '</span>' + value + '</div>';
  }
  function inspect(p: Point, f?: Feature, recenter = true) {
    pin = p;
    chosen = f;
    const [x, z] = p,
      lat = 41.1305 - z / 110574,
      lon = 14.7745 + x / (111320 * Math.cos((41.1305 * Math.PI) / 180));
    const info = describe(f);
    let stats = '';
    if (f) {
      if (polygon(f)) {
        const area = f.pts.reduce((a, [u, v], i) => {
          const q = f.pts[(i + 1) % f.pts.length];
          return a + u * q[1] - v * q[0];
        }, 0);
        stats += stat('Plan area', met(Math.abs(area / 2)) + ' m²');
      } else if (f.pts.length > 1)
        stats += stat(
          'Mapped length',
          met(f.pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - f.pts[i][0], q[1] - f.pts[i][1]), 0)) + ' m',
        );
      if (f.width) stats += stat('Model width', met(f.width) + ' m');
      if (f.height) stats += stat('Wall height', met(f.height) + ' m');
    }
    const xy = met(x) + ', ' + met(z) + ' m',
      geo = lat.toFixed(5) + '° N · ' + lon.toFixed(5) + '° E';
    const g = data.terrain;
    if (x >= g.x0 && z >= g.z0 && x <= g.x0 + g.step * (g.nx - 1) && z <= g.z0 + g.step * (g.nz - 1))
      stats += stat('Survey elevation', met(sheet.height(x, z)) + ' m ASL');
    stats += stat('Game x, z', xy);
    open(
      'feature',
      info.title,
      info.status,
      '<p>' +
        info.note +
        '</p><div class="stats">' +
        stats +
        '</div><small>' +
        geo +
        '<br>' +
        (f ? f.id + ' · ' : '') +
        info.ref +
        '</small>' +
        '<button class="action primary" id="feedback">Give feedback</button>' +
        '<div id="form" hidden><small>Copy your note with this map location and paste it into the chat. Nothing is sent automatically.</small><textarea aria-label="Feedback" rows="3" placeholder="What should change here?"></textarea><button class="action primary" id="copy">Copy note and link</button></div>' +
        '<button class="action" id="share">Copy map link</button>' +
        (f?.visit ? '<a class="action" href="../?at=' + encodeURIComponent(f.visit) + '">Visit in game ↗</a>' : ''),
    );
    $('#feedback').onclick = () => {
      $('#feedback').hidden = true;
      $('#form').hidden = false;
      $('textarea').focus({ preventScroll: true });
      $('#copy').scrollIntoView({ block: 'nearest' });
    };
    const copy = async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        notice('Copied to clipboard');
      } catch {
        const field = document.createElement('textarea');
        field.readOnly = true;
        field.value = text;
        field.setAttribute('aria-label', 'Copy manually');
        body.append(field);
        field.select();
        field.scrollIntoView({ block: 'nearest' });
        notice('Select and copy the text below');
      }
    };
    const link = () => location.href.split('#')[0] + state();
    $('#share').onclick = () => copy(link());
    $('#copy').onclick = () =>
      copy(
        [info.title + (f ? ' · ' + f.id : '') + ' · ' + xy, ($('textarea') as HTMLTextAreaElement).value.trim(), link()]
          .filter(Boolean)
          .join('\n'),
      );
    if (recenter) focus(p);
    draw();
    save();
  }
  function goto(f: Feature) {
    active.add(layer(f));
    $('#roman').setAttribute('aria-pressed', String(active.has('modern')));
    const mid: Point = f.id === 'platea' ? [162.26, -125.95] : f.pts[Math.floor(f.pts.length / 2)];
    let p = polygon(f) ? point(f) : mid;
    v.k = polygon(f) ? Math.min(9, W / 72) : f.pts.length === 1 ? Math.min(4, W / 125) : Math.min(3, W / 280);
    if (['nux', 'votum', 'redOx', 'tugurium'].includes(f.id)) v.k = Math.min(21, W / 32);
    if (f.id === 'cellarulo') v.k = Math.min(12, W / 60);
    if (f.pts.length > 1 && !polygon(f)) {
      const span = Math.max(...f.pts.map((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1])));
      v.k = Math.min(v.k, Math.max(0.38, Math.min(W * 0.36, H * 0.41) / span));
    }
    inspect(p, f);
  }
  function menu(name: string) {
    if (!panel.hidden && panel.dataset.page === name) {
      close();
      return;
    }
    close();
    if (name === 'layers') {
      open(
        name,
        'Map layers',
        'Drawing key',
        Object.entries(layers)
          .map(
            ([key, label]) =>
              '<label>' +
              label +
              '<input type="checkbox" value="' +
              key +
              '" ' +
              (active.has(key as Layer) ? 'checked' : '') +
              '></label>',
          )
          .join('') +
          '<small>Roman street pattern shows long streets in red and cross streets in teal. The reconstructed alignments follow the Appia in town and the gate route at Cellarulo. Blue traces mark surviving wall fragments. The green dashed circuit dates to 774. Only the brown circuit is built in the game.</small>',
      );
      body.onchange = (e) => toggle((e.target as HTMLInputElement).value as Layer);
    } else if (name === 'sources') open(name, 'Reading the atlas', 'Evidence and limits', sources);
    else {
      const entries = features.filter(
        (f) =>
          f.visit ||
          f.type === 'road' ||
          f.type === 'wall' ||
          f.type === 'site' ||
          (f.type === 'tower' && f.title !== 'Wall tower'),
      );
      const row = (f: Feature) => '<button data-id="' + f.id + '">' + f.title + '</button>';
      open(
        name,
        'Place index',
        'Beneventum · AD 700',
        '<div class="list"><button id="extent">Entire landscape</button><button id="inner">The Appia inside the walls</button><button id="west">Theatre and Triggio</button></div>' +
          ['Landmarks and gates', 'Roads and walls', 'Houses and workshops']
            .map(
              (group, i) =>
                '<details ' +
                (i === 0 ? 'open' : '') +
                '><summary>' +
                group +
                '</summary><div class="list">' +
                entries
                  .filter((f) => (f.type === 'house' ? 2 : ['road', 'wall'].includes(f.type) ? 1 : 0) === i)
                  .sort((a, b) => a.title.localeCompare(b.title))
                  .map(row)
                  .join('') +
                '</div></details>',
            )
            .join(''),
      );
      $('#extent').onclick = () => {
        close();
        v.x = (bounds.x0 + bounds.x1) / 2;
        v.z = (bounds.z0 + bounds.z1) / 2;
        v.k = 0; // draw resolves the minimum scale for this screen.
        draw();
        save();
      };
      $('#inner').onclick = () => roman(true);
      $('#west').onclick = () => {
        close();
        v.x = -313;
        v.z = -94;
        v.k = Math.min(W / 732, H / 540);
        draw();
        save();
      };
      body.querySelectorAll<HTMLElement>('[data-id]').forEach((el) => (el.onclick = () => goto(byId(el.dataset.id!)!)));
    }
  }
  function roman(force = false) {
    close();
    if (!force && active.has('modern')) active.delete('roman');
    if (!force || !active.has('modern')) toggle('modern');
    if (active.has('modern')) {
      active.add('house');
      active.add('road');

      open(
        'roman',
        'The urban Appia',
        'Appia · Inner town',
        romanText(data) +
          '<div class="list"><button id="axis">Inspect the urban route</button><button id="see">View the streets</button></div>',
      );
      $('#palomba').onchange = () => toggle('roman');
      ($('#palomba') as HTMLInputElement).checked = active.has('roman');
      $('#axis').onclick = () => goto(byId('platea')!);
      $('#see').onclick = close;
      v.k = Math.min((W > 680 ? W - 452 : W) / 1170, H / 790);
      focus([130, -95]);
    }
    draw();
    save();
  }
  for (const id of ['index', 'layers', 'sources']) $('#' + id).onclick = () => menu(id);
  $('.close').onclick = close;
  $('#roman').onclick = () => roman();
  $('#home').onclick = () => {
    close();
    fit();
    draw();
    save();
  };
  $('#pin').onclick = () => {
    if (pinned) {
      disarm();
      return;
    }
    close();
    pinned = true;
    canvas.style.cursor = 'crosshair';
    $('#pin').setAttribute('aria-pressed', 'true');
    notice('Select any point to leave a note');
  };
  function centre() {
    const r = panel.getBoundingClientRect();
    return panel.hidden
      ? [W / 2, H / 2]
      : r.width >= W * 0.92
        ? [W / 2, (H - r.height) / 2]
        : [(W + r.right) / 2, H / 2];
  }
  for (const id of ['plus', 'minus'])
    $('#' + id).onclick = () => {
      const [x, y] = centre();
      zoom(id === 'plus' ? 1.6 : 1 / 1.6, x, y);
      save();
    };
  const fingers = new Map<number, Point>();
  let moved = false,
    initial: Point = [0, 0];
  function pos(e: MouseEvent): Point {
    return [e.clientX, e.clientY - canvas.getBoundingClientRect().top];
  }
  function gesture() {
    const [a, b = a] = fingers.values();
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) };
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    initial = pos(e);
    fingers.set(e.pointerId, initial);
    moved = fingers.size > 1;
  };
  canvas.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return;
    const p = pos(e);
    if (!moved && Math.hypot(p[0] - initial[0], p[1] - initial[1]) < 5) return;
    moved = true;
    const old = gesture();
    fingers.set(e.pointerId, p);
    const next = gesture();
    zoom(next.d / old.d, next.x, next.y, world(old.x, old.y));
  };
  canvas.onpointercancel = (e) => {
    moved = true;
    fingers.delete(e.pointerId);
  };
  canvas.onpointerup = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (!moved) {
      const [x, y] = pos(e),
        p = world(x, y);
      inspect(p, pinned ? undefined : sheet.pick(v, x, y, p));
    } else if (!fingers.size) save();
  };
  let wheel = 0;
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-Math.max(-0.65, Math.min(0.65, e.deltaY * (e.deltaMode ? 0.055 : 0.0027)))), ...pos(e));
      clearTimeout(wheel);
      wheel = window.setTimeout(save, 160);
    },
    { passive: false },
  );
  window.onkeydown = (e) => {
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.target instanceof HTMLTextAreaElement) return;
    const [x, y] = centre();
    if (e.key === '+' || e.key === '=') zoom(1.5, x, y);
    else if (e.key === '-') zoom(1 / 1.5, x, y);
    else if (e.key === 'Enter' && e.target === canvas) {
      const p = world(x, y);
      inspect(p, sheet.pick(v, x, y, p));
    } else if (e.key.startsWith('Arrow') && panel.hidden) {
      v.x += (Number(e.key === 'ArrowRight') * 70) / v.k - (Number(e.key === 'ArrowLeft') * 70) / v.k;
      v.z += (Number(e.key === 'ArrowDown') * 70) / v.k - (Number(e.key === 'ArrowUp') * 70) / v.k;
    } else return;
    e.preventDefault();
    draw();
    save();
  };
  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    const read = (s: string) => params.get(s)?.split(',').map(Number).filter(Number.isFinite) ?? [];
    const view = read('view'),
      p = read('pin'),
      f = byId(params.get('id') ?? '');
    panel.hidden = true;
    pin = chosen = undefined;
    fit();
    if (view.length === 3) {
      [v.x, v.z, v.k] = view;
      clamp();
    }
    const list = params.get('layers')?.split(',');
    if (list) {
      active.clear();
      for (const key of Object.keys(layers) as Layer[]) if (list.includes(key)) active.add(key);
    }
    $('#roman').setAttribute('aria-pressed', String(active.has('modern')));
    if (p.length === 2) inspect([p[0], p[1]], f, !view.length);
    else if (f) goto(f);
    else if (location.hash === '#axes') {
      active.add('axes');
      active.delete('modern');
      active.delete('roman');
      draw();
    } else if (location.hash === '#roman' || location.hash === '#streets') roman(true);
    else draw();
  }
  resize();
  toast.hidden = true;
  restore();
  window.onhashchange = restore;
  window.onresize = () => {
    resize();
    clamp();
    if (pin) focus(pin);
    draw();
  };
  document.fonts.ready.then(draw);
}
fetch('./plan.json', { cache: 'no-cache' })
  .then((r) => {
    if (!r.ok) throw Error('Plan missing');
    return r.json();
  })
  .then(start)
  .catch((error) => {
    console.error(error);
    toast.hidden = false;
    toast.textContent = 'The plan could not load. Reload to try again.';
  });
