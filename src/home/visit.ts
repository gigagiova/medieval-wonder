import { openBook } from '../book';
import { inscription } from '../inscription';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildHome, views, type Relic } from './rooms';
import { t } from '../story/copy';
import type { Station } from './collection';
import './visit.css';

export async function enterHouse(dialog: HTMLDialogElement, renderer: T.WebGLRenderer) {
  // The game's existing CC0 Minneapolis Institute of Art scan, scaled to
  // household size. Keep its local material and the original UV unwrap.
  const { scene: figure } = await new GLTFLoader().loadAsync('./models/spolia/isis.json');
  if (!dialog.open) return;
  const standalone = !document.getElementById('hud');
  const events = new AbortController(),
    options = { signal: events.signal };
  const camera = new T.PerspectiveCamera(63, 1, 0.025, 22);
  camera.rotation.order = 'YXZ';
  let pending = 0,
    last = 0;
  function refresh() {
    if (!pending && !events.signal.aborted) pending = requestAnimationFrame(render);
  }
  const { scene, shell, objects, solids } = buildHome(refresh, figure);
  const stations = Object.keys(views) as Station[];
  const label = (o: Relic) => t(o.entry[1], o.entry[2]);
  let station: Station = 'hall',
    held: Relic | undefined,
    zoom = 1;
  const known = new Set<string>();
  const key = 'beneventum.domus.1';
  try {
    for (const id of JSON.parse(localStorage.getItem(key) ?? '[]')) known.add(id);
  } catch {}
  dialog.innerHTML = `
    <div class="rim"></div>
    <header><span>Domus mea</span><h2></h2></header>
    <button class="leave"></button>
    <div class="marks"></div>
    <article hidden><small></small><h3></h3><p></p></article>
    <div class="step"><button>⌃</button><button>⌄</button></div>
    <footer><div class="advice"></div><nav><button class="prev">‹</button><button class="select"></button><button class="next">›</button></nav></footer>
    <section hidden></section>`;
  const el = (s: string) => dialog.querySelector<HTMLElement>(s)!;
  const leave = el('.leave'),
    info = el('article'),
    list = el('section'),
    marks = el('.marks'),
    select = el('.select');
  const stage = new T.Scene(),
    turn = new T.Group(),
    lens = new T.PerspectiveCamera(32, 1, 0.01, 12);
  lens.position.z = 4.1;
  stage.add(turn, new T.HemisphereLight(0xffefde, 0xb48961, 1.52));
  for (const [x, y, z, power, color] of [
    [-4, 5, 3, 3.8, 0xffead7],
    [3, -2, 1, 2.7, 0xffcf94],
    [2, 3, -2, 4, 0xd5e3ff],
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    stage.add(light);
  }
  const shade = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.81, color: 0x100c08, depthWrite: false }),
  );
  shade.position.z = -2;
  shade.renderOrder = -1;
  stage.add(shade);
  const dots = objects.map((o) => {
    const b = document.createElement('button');
    b.title = label(o);
    b.setAttribute('aria-label', b.title);
    b.hidden = true;
    b.onclick = () => inspect(o);
    marks.append(b);
    return b;
  });
  const closeList = () => {
    list.hidden = true;
    select.setAttribute('aria-expanded', 'false');
  };
  function status() {
    const [en, it] = views[station];
    el('header h2').textContent = t(en, it);
    leave.textContent = held
      ? t('Put back', 'Riponi')
      : standalone
        ? t('Start over', 'Ricomincia')
        : t('To the street', 'Esci di casa');
    select.textContent = held
      ? t('All objects', 'Tutti gli oggetti')
      : t('Explore', 'Esplora') +
        '  ·  ' +
        objects.filter((o) => known.has(o.entry[0])).length +
        ' / ' +
        objects.length;
    el('.prev').title = held ? t('Previous object', 'Oggetto precedente') : t('Previous view', 'Vista precedente');
    el('.next').title = held ? t('Next object', 'Oggetto successivo') : t('Next view', 'Vista successiva');
    for (const s of ['.prev', '.next']) el(s).setAttribute('aria-label', el(s).title);
    el('.advice').textContent = held
      ? t('Drag to turn', 'Trascina per girare l’oggetto')
      : t('Drag to look  ·  Touch a diamond to examine', 'Trascina per guardarti intorno  ·  Tocca un rombo');
    info.hidden = !held;
    marks.hidden = !!held;
    el('.step').hidden = !!held;
    dialog.classList.toggle('looking', !!held);
    if (held) {
      el('article small').textContent = t(en, it);
      el('h3').textContent = label(held);
      el('article p').textContent = t(held.entry[3], held.entry[4]);
      info.scrollTop = 0;
    }
    closeList();
    refresh();
  }
  function go(k: Station) {
    turn.clear();
    held = undefined;
    station = k;
    const [, , position, target] = views[k];
    camera.position.set(...position);
    camera.lookAt(...target);
    status();
  }
  let closeReading: (() => void) | undefined;
  function inspect(o: Relic) {
    if (station !== o.station) go(o.station);
    held = o;
    zoom = 1;
    known.add(o.entry[0]);
    try {
      localStorage.setItem(key, JSON.stringify([...known]));
    } catch {}
    turn.clear();
    const scroll = o.entry[0] === 'accounts';
    if (o.entry[0] === 'book' || scroll) {
      // Copy the tallies from the wax tablet and the opening of Psalm 1 from the desk.
      const text = scroll
        ? { id:'accounts', kind:'scroll' as const, latin:'GRANVM  XIIII\nOLEVM  IIII\nVINVM  XII\nSAL  II\nFABA  III' }
        : { id:'home', kind:'codex' as const, latin:'BEATVS VIR QVI NON ABIIT IN CONSILIO IMPIORVM ET IN VIA PECCATORVM NON STETIT ET IN CATHEDRA' };
      const title = label(o), note = t(o.entry[3],o.entry[4]);
      held = undefined;
      keys.clear();
      status();
      closeReading = openBook({
        title, first:0, count:2, scroll, description:text.latin+' '+note,
        paint: (index,ctx,face) => inscription(ctx,text,index,title,note,'',face),
        close() {
          closeReading?.();
          closeReading = undefined;
          refresh();
        },
      });
      return;
    }
    const copy = o.body.clone();
    const factor = 1.79 / o.size;
    copy.scale.multiplyScalar(factor);
    copy.position.multiplyScalar(factor);
    turn.add(copy);
    const id = o.entry[0];
    turn.rotation.set(
      id === 'statuette' ? -0.045 : id === 'bread' ? 0.85 : id === 'mortar' ? 0.31 : 0.14,
      -0.23,
      id === 'sword' ? -0.32 : -0.065,
      'YXZ',
    );
    status();
  }
  function change(sign: number) {
    if (held) inspect(objects[(objects.indexOf(held) + sign + objects.length) % objects.length]);
    else go(stations[(stations.indexOf(station) + sign + stations.length) % stations.length]);
  }
  function back() {
    if (!list.hidden) {
      closeList();
      select.focus();
      return;
    }
    if (held) {
      held = undefined;
      turn.clear();
      status();
      return;
    }
    if (standalone) go('hall');
    else dialog.close();
  }
  leave.onclick = back;
  dialog.oncancel = (e) => {
    e.preventDefault();
    back();
  };
  el('.prev').onclick = () => change(-1);
  el('.next').onclick = () => change(1);
  select.onclick = () => {
    if (!list.hidden) {
      closeList();
      return;
    }
    list.replaceChildren();
    const row = (text: string, action: () => void, cls: string) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.className = cls;
      b.onclick = () => {
        action();
        select.focus({ preventScroll: true });
      };
      list.append(b);
    };
    row(t('Close', 'Chiudi') + '  ×', closeList, 'shut');
    for (const k of stations) {
      const [en, it] = views[k];
      row(t(en, it) + '  ›', () => go(k), 'place');
      for (const o of objects)
        if (o.station === k) row(label(o), () => inspect(o), known.has(o.entry[0]) ? 'seen' : '');
    }
    list.hidden = false;
    list.scrollTop = 0;
    select.setAttribute('aria-expanded', 'true');
    el('.shut').focus();
  };
  const keys = new Set<string>();
  const clear = () => keys.clear();
  window.addEventListener('blur', clear, options);
  window.addEventListener(
    'keydown',
    (e) => {
      if (!dialog.open || closeReading || e.altKey || e.ctrlKey || e.metaKey) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!e.repeat) back();
        return;
      }
      if (!list.hidden) return;
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        const sign = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1;
        if (held) {
          const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown';
          rotate(vertical ? 0 : sign * 0.18, vertical ? sign * 0.18 : 0);
        } else if (!e.repeat) change(sign);
      } else if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        keys.add(e.code);
        refresh();
      }
    },
    { ...options, capture: true },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), options);
  dialog.querySelectorAll<HTMLButtonElement>('.step button').forEach((b, i) => {
    b.setAttribute('aria-label', i ? t('Step back', 'Indietro') : t('Step forward', 'Avanti'));
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys.add(i ? 'KeyS' : 'KeyW');
      refresh();
    };
    b.onlostpointercapture = clear;
    b.onclick = (e) => {
      if (e.detail === 0) {
        walk(i ? -0.26 : 0.26, 0);
        refresh();
      }
    };
  });
  function rotate(x: number, y: number) {
    const r = held ? turn.rotation : camera.rotation;
    r.y += x;
    r.x = T.MathUtils.clamp(r.x + y, -1.48, 1.48);
    refresh();
  }
  let drag = -1,
    x = 0,
    y = 0;
  dialog.onpointerdown = (e) => {
    if (!(e.target instanceof Element) || e.target.closest('button,article,section') || drag !== -1) return;
    if (!list.hidden) {
      closeList();
      return;
    }
    drag = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    dialog.setPointerCapture(drag);
  };
  dialog.onpointermove = (e) => {
    if (drag !== e.pointerId) return;
    const k = (held ? 4.2 : 1.8) / Math.min(dialog.clientWidth, dialog.clientHeight);
    rotate((e.clientX - x) * k, (e.clientY - y) * k);
    x = e.clientX;
    y = e.clientY;
  };
  dialog.onlostpointercapture = (e) => {
    if (drag === e.pointerId) drag = -1;
  };
  dialog.onwheel = (e) => {
    if (!list.hidden || !held) return;
    zoom = T.MathUtils.clamp(zoom - e.deltaY * 0.001, 0.7, 1.7);
    refresh();
  };
  function walk(forward: number, right: number) {
    const p = camera.position,
      s = Math.sin(camera.rotation.y),
      c = Math.cos(camera.rotation.y);
    const free = (x: number, z: number) =>
      Math.abs(x) < 4.63 && Math.abs(z) < 3.73 && !solids.some(([l, t, r, b]) => x > l && x < r && z > t && z < b);
    const x = p.x + right * c - forward * s,
      z = p.z - right * s - forward * c;
    if (free(x, p.z)) p.x = x;
    if (free(p.x, z)) p.z = z;
  }
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    direction = new T.Vector3();
  function project(w: number, h: number) {
    const used: number[][] = [];
    objects.forEach((o, i) => {
      const b = dots[i];
      b.hidden = true;
      const distance = direction.subVectors(o.centre, camera.position).length();
      if (distance > (o.station === 'hall' ? 8 : o.station === station ? 3.95 : 2.78)) return;
      point.copy(o.centre).project(camera);
      const x = ((1 + point.x) * w) / 2,
        y = ((1 - point.y) * h) / 2;
      if (
        Math.abs(point.z) > 1 ||
        x < 22 ||
        x > w - 22 ||
        y < 54 ||
        y > h - 72 ||
        used.some(([u, v]) => Math.hypot(x - u, y - v) < 38)
      )
        return;
      ray.set(camera.position, direction.normalize());
      ray.far = distance - 0.075;
      if (
        ray
          .intersectObject(shell)
          .some((hit) => !(hit.object as T.Mesh<T.BufferGeometry, T.Material>).material.transparent)
      )
        return;
      b.style.left = x + 'px';
      b.style.top = y + 'px';
      b.hidden = false;
      b.classList.toggle('seen', known.has(o.entry[0]));
      used.push([x, y]);
    });
  }
  function render(now: number) {
    pending = 0;
    if (!dialog.open) return;
    const w = dialog.clientWidth,
      h = dialog.clientHeight;
    if (!w || !h) return;
    if (keys.size && !held && list.hidden) {
      const k = Math.min(0.05, (now - last) / 1000) * 1.62;
      walk(k * (+keys.has('KeyW') - +keys.has('KeyS')), k * (+keys.has('KeyD') - +keys.has('KeyA')));
      refresh();
    }
    last = now;
    camera.aspect = w / h;
    camera.fov = Math.min(102, Math.max(56, (2 * Math.atan(0.69 / camera.aspect) * 180) / Math.PI));
    camera.updateProjectionMatrix();
    renderer.info.reset();
    renderer.render(scene, camera);
    if (held) {
      const top = h < 480 ? 12 : 40,
        bottom = info.offsetTop - 6;
      const side = Math.min(w * 0.985, bottom - top);
      lens.aspect = w / h;
      lens.zoom = (zoom * side) / h;
      lens.setViewOffset(w, h, 0, h / 2 - (bottom + top) / 2, w, h);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(stage, lens);
      renderer.autoClear = true;
    } else project(w, h);
    if (new URLSearchParams(location.search).has('debug')) {
      dialog.dataset.draws = String(renderer.info.render.calls);
      dialog.dataset.triangles = String(renderer.info.render.triangles);
    }
  }
  window.addEventListener('resize', refresh, options);
  dialog.onclose = () => {
    closeReading?.();
    cancelAnimationFrame(pending);
    events.abort();
    const materials = new Set<T.Material>(),
      textures = new Set<T.Texture>();
    for (const root of [scene, stage])
      root.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          if (o instanceof T.Mesh) o.geometry.dispose();
          for (const mat of [o.material].flat()) {
            materials.add(mat);
            if (mat.map) textures.add(mat.map);
            if (mat.bumpMap) textures.add(mat.bumpMap);
          }
        }
      });
    for (const mat of materials) mat.dispose();
    for (const map of textures) map.dispose();
    dialog.onpointerdown =
      dialog.onpointermove =
      dialog.onlostpointercapture =
      dialog.onwheel =
      dialog.oncancel =
      dialog.onclose =
        null;
    dialog.replaceChildren();
    dialog.classList.remove('looking');
  };
  go('hall');
}
