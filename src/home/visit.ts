import { openBook } from '../book';
import { inscription } from '../inscription';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildHome, type Relic } from './rooms';
import { t } from '../story/copy';
import { Thumbstick } from '../joystick';
import { EYE, WALK_FOV } from '../first-person';
import { HouseWalker } from './walker';
import './visit.css';

export async function enterHouse(dialog: HTMLDialogElement, renderer: T.WebGLRenderer, onStep?: (run: boolean) => void) {
  // The game's existing CC0 Minneapolis Institute of Art scan, scaled to
  // household size. Keep its local material and the original UV unwrap.
  const { scene: figure } = await new GLTFLoader().loadAsync('./models/spolia/isis.json');
  if (!dialog.open) return;
  const standalone = !document.getElementById('hud');
  const events = new AbortController(),
    options = { signal: events.signal };
  const camera = new T.PerspectiveCamera(WALK_FOV, 1, 0.025, 22);
  camera.rotation.order = 'YXZ';
  let pending = 0,
    last = 0;
  function refresh() {
    if (pending || events.signal.aborted) return;
    // Waking after an idle pause must not count the pause as a long first step.
    if (!last) last = performance.now();
    pending = requestAnimationFrame(render);
  }
  const { scene, shell, objects, solids } = buildHome(refresh, figure);

  // Just inside the entrance. Inspection never changes the player's pose.
  camera.position.set(-2.02, EYE, 3.4);
  camera.lookAt(-1.82, 1.16, 0.1);
  let held: Relic | undefined,
    zoom = 1;
  dialog.innerHTML = `
    <div class="rim"></div>
    <button class="leave"></button>
    <div class="house-stick"><div class="house-knob"></div></div>
    <article lang="it" hidden><h3></h3><p></p></article>
    <footer hidden></footer>`;
  const el = (s: string) => dialog.querySelector<HTMLElement>(s)!;
  const leave = el('.leave'),
    info = el('article'),
    base = el('.house-stick');
  const stick = new Thumbstick(base, el('.house-knob'), refresh, events.signal);
  const walker = new HouseWalker(camera, stick, solids);
  walker.onStep = onStep;
  const keys = walker.keys;
  let drag = -1;
  let gamepad = Array.from(navigator.getGamepads?.() ?? []).some(p => p?.connected);
  window.addEventListener('gamepadconnected', () => { gamepad = true; refresh(); }, options);
  window.addEventListener('gamepaddisconnected', () => {
    gamepad = Array.from(navigator.getGamepads?.() ?? []).some(p => p?.connected);
  }, options);
  const clear = () => {
    drag = -1;
    walker.resetInput();
    refresh();
  };
  el('footer').textContent = t('Drag to turn', 'Trascina per girare l’oggetto');
  if (standalone && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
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

  function status() {
    clear();
    leave.hidden = standalone && !held;
    leave.textContent = held ? t('Put back', 'Riponi') : t('To the street', 'Esci di casa');
    base.hidden = !!held;
    info.hidden = el('footer').hidden = !held;
    dialog.classList.toggle('looking', !!held);
    if (held) {
      const [, , title, , memory] = held.entry;
      el('h3').textContent = title;
      el('p').textContent = memory;
      info.scrollTop = 0;
    }
    refresh();
  }
  const known = new Set<string>();
  const key = 'beneventum.domus.1';
  try {
    for (const id of JSON.parse(localStorage.getItem(key) ?? '[]')) known.add(id);
  } catch {}
  let closeReading: (() => void) | undefined;
  function inspect(o: Relic) {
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
      const [, , title, , note] = o.entry;
      held = undefined;
      status();
      closeReading = openBook({
        title, first:0, count:2, scroll, original:{text:text.latin, lang:'la'}, description:note,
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
    o.body.visible = false;
    const id = o.entry[0];
    turn.rotation.set(
      id === 'statuette' ? -0.045 : id === 'bread' ? 0.85 : id === 'mortar' ? 0.31 : 0.14,
      -0.23,
      id === 'sword' ? -0.32 : -0.065,
      'YXZ',
    );
    status();
  }

  function back() {
    if (held) {
      held.body.visible = true;
      held = undefined;
      turn.clear();
      status();
    } else if (!standalone) dialog.close();
  }
  leave.addEventListener('click', back, options);
  dialog.oncancel = (e) => {
    e.preventDefault();
    back();
  };
  // Raycast only on selection. The broad phase also gives tiny items such
  // as the coin a finger-sized target. Solid furnishings block the pick.
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    centre = new T.Vector3();
  const door = new T.Box3(new T.Vector3(-2.87, 0, 3.81), new T.Vector3(-1.59, 2.16, 4.01));
  function pick(x: number, y: number, touch: boolean) {
    const w = dialog.clientWidth,
      h = dialog.clientHeight;
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer.set((2 * x) / w - 1, 1 - (2 * y) / h), camera);
    ray.far = camera.far;
    let target: Relic | undefined;
    let nearest = Infinity;
    for (const o of objects) {
      if (!ray.ray.intersectsBox(o.bounds)) continue;
      const hit = ray.intersectObject(o.body)[0];
      if (hit && hit.distance < nearest) {
        nearest = hit.distance;
        target = o;
      }
    }
    if (!target) {
      let radius = touch ? 22 : 9;
      for (const o of objects) {
        o.bounds.getCenter(centre).project(camera);
        if (Math.abs(centre.z) > 1) continue;
        const distance = Math.hypot(((1 + centre.x) * w) / 2 - x, ((1 - centre.y) * h) / 2 - y);
        if (distance < radius) {
          radius = distance;
          target = o;
        }
      }
      if (target) {
        target.bounds.getCenter(centre);
        nearest = camera.position.distanceTo(centre);
        ray.set(camera.position, centre.sub(camera.position).normalize());
      }
    }
    const exit = !target && !standalone && ray.ray.intersectBox(door, centre);
    if (!target && !exit) return;
    if (exit) nearest = exit.distanceTo(camera.position);
    ray.far = nearest - 0.01;
    if (
      ray
        .intersectObject(shell)
        .some((hit) => !(hit.object as T.Mesh<T.BufferGeometry, T.Material>).material.transparent)
    )
      return;
    if (target) inspect(target);
    else back();
  }
  window.addEventListener('blur', clear, options);
  window.addEventListener(
    'keydown',
    (e) => {
      if (!dialog.open || closeReading || e.altKey || e.ctrlKey || e.metaKey) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!e.repeat) back();
      } else if (e.code === 'KeyE' && !e.repeat) {
        if (held) back();
        else pick(dialog.clientWidth / 2, dialog.clientHeight / 2, false);
      } else if (held && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const sign = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') rotate(0, sign * 0.18);
        else rotate(sign * 0.18, 0);
      } else if (!held && /^(Key[WASD]|ShiftLeft|ShiftRight|Arrow(Up|Left|Right|Down))$/.test(e.code)) {
        e.preventDefault();
        keys.add(e.code);
        refresh();
      }
    },
    { ...options, capture: true },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), options);
  function rotate(x: number, y: number) {
    const r = turn.rotation;
    r.y += x;
    r.x = T.MathUtils.clamp(r.x + y, -1.48, 1.48);
    refresh();
  }

  let startX = 0, startY = 0,
    x = 0,
    y = 0,
    moved = false;
  dialog.onpointerdown = (e) => {
    if (
      !(e.target instanceof Element) ||
      e.target.closest('button,article,.house-stick') ||
      drag !== -1 ||
      e.button !== 0
    )
      return;
    drag = e.pointerId;
    stick.looking = true;
    startX = x = e.clientX;
    startY = y = e.clientY;
    moved = false;
    dialog.setPointerCapture(drag);
  };
  dialog.onpointermove = (e) => {
    if (e.pointerId !== drag) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    const touch = e.pointerType === 'touch';
    // The tap tolerance only governs selection. Even a tiny drag steers the view.
    if (Math.hypot(e.clientX - startX, e.clientY - startY) >= (touch ? 7 : 3)) moved = true;
    if (held) {
      const k = 4.2 / Math.min(dialog.clientWidth, dialog.clientHeight);
      rotate(dx * k, dy * k);
    } else {
      walker.look(dx, dy, touch);
      refresh();
    }
    x = e.clientX;
    y = e.clientY;
  };
  dialog.onpointerup = (e) => {
    if (e.pointerId !== drag) return;
    drag = -1;
    stick.looking = false;
    if (!moved && !held) pick(e.clientX, e.clientY, e.pointerType === 'touch');
  };
  dialog.onpointercancel = dialog.onlostpointercapture = (e) => {
    if (e.pointerId !== drag) return;
    drag = -1;
    stick.looking = false;
  };
  dialog.onwheel = (e) => {
    if (held) zoom = T.MathUtils.clamp(zoom - e.deltaY * 0.001, 0.7, 1.7);
    else if (!(e.target instanceof Element && e.target.closest('button,article,.house-stick'))) walker.wheel(e);
    refresh();
  };

  const debug = new URLSearchParams(location.search).has('debug');
  function render(now: number) {
    pending = 0;
    if (!dialog.open) return;
    const w = dialog.clientWidth,
      h = dialog.clientHeight;
    if (!w || !h) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = 0;
    if (!held && !closeReading) {
      walker.update(dt);
      // Let braking and head motion finish, then stop drawing the idle room.
      if (stick.x || stick.y || keys.size || walker.vel.lengthSq() || walker.bob > 0.001 || gamepad) {
        last = now;
        refresh();
      }
    }
    camera.aspect = w / h;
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
    }
    if (debug) {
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
      dialog.onpointerup =
      dialog.onpointermove =
      dialog.onpointercancel =
      dialog.onlostpointercapture =
      dialog.onwheel =
      dialog.oncancel =
      dialog.onclose =
        null;
    dialog.replaceChildren();
    dialog.classList.remove('looking');
  };
  status();
}
