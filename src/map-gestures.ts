import { fitSheet } from './cartography';

type View = { x: number; z: number; k: number };
type Point = { x: number; y: number };
type Contact = Point & { span: number };
type Start = { view: View; contact: Contact };

// Use a single reference for the entire gesture. Applying incremental zoom
// ratios to a clamped scale loses part of the movement at either zoom limit.
export function dragSheet(start: Start, now: Contact, w: number, h: number, max: number) {
  const { contact, view } = start;
  const ratio = contact.span > 0 ? now.span / contact.span : 1;
  const k = fitSheet(view.x, view.z, view.k * ratio, w, h, max).k;
  const x = view.x + (contact.x - w / 2) / view.k - (now.x - w / 2) / k;
  const z = view.z + (contact.y - h / 2) / view.k - (now.y - h / 2) / k;
  return fitSheet(x, z, k, w, h, max);
}

export function mapGestures(
  canvas: HTMLCanvasElement,
  max: number,
  handlers: {
    view: () => View;
    change: (v: View) => void;
    tap: (x: number, y: number) => void;
    end?: () => void;
  },
) {
  const fingers = new Map<number, Point>();
  let start: Start | undefined;
  let moved = false,
    frame = 0;
  function point(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function contact(): Contact {
    const [a, b] = fingers.values();
    if (!b) return { ...a, span: 0 };
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  function rebase() {
    start = fingers.size ? { view: { ...handlers.view() }, contact: contact() } : undefined;
  }
  function update() {
    frame = 0;
    if (!start) return;
    const v = dragSheet(start, contact(), canvas.clientWidth, canvas.clientHeight, max);
    const prev = handlers.view();
    if (v.x !== prev.x || v.z !== prev.z || v.k !== prev.k) handlers.change(v);
  }
  function flush() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    update();
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    fingers.clear();
    start = undefined;
    moved = false;
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || fingers.size >= 2) return;
    flush();
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, point(e));
    moved = fingers.size > 1;
    rebase();
  };
  canvas.onpointermove = (e) => {
    if (!start || !fingers.has(e.pointerId)) return;
    const p = point(e);
    if (!moved && Math.hypot(p.x - start.contact.x, p.y - start.contact.y) < 5) return;
    moved = true;
    fingers.set(e.pointerId, p);
    // Touch points arrive separately. Consume their final pair once per
    // display frame so an ordinary pan never paints a half-finished pinch.
    if (!frame) frame = requestAnimationFrame(update);
  };
  function finish(e: PointerEvent) {
    if (!fingers.has(e.pointerId)) return;
    flush();
    fingers.delete(e.pointerId);
    rebase();
    if (fingers.size) return;
    if (!moved && e.type === 'pointerup') {
      const p = point(e);
      handlers.tap(p.x, p.y);
    } else if (moved) handlers.end?.();
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = finish;
  window.addEventListener('blur', reset);
  return { reset, active: () => fingers.size > 0 };
}
