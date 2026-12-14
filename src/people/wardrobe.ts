import type { Garment } from './cut';
import type { Measurements } from './tailor.worker';

interface Order {
  measurements: Measurements;
  result?: Garment;
  ready: boolean;
  cancelled: boolean;
}

// One worker per game. The population director asks for the next two
// outfits in advance. Keep only a small working set for return visits.
const cache = new Map<string, Garment>();
let bytes = 0;
const size = (g: Garment) => g.attributes.reduce((n,a) => n+a.array.byteLength, g.index.byteLength)
  + g.panels.reduce((n,p) => n+(p.guide?.byteLength ?? 0), 0);
const key = (m: Measurements) => JSON.stringify(m);
const queue: Order[] = [];
let worker: Worker | undefined, current: Order | undefined;
let disabled = false;
let timeout: ReturnType<typeof setTimeout>;

function fallback() {
  disabled = true;
  clearTimeout(timeout);
  worker?.terminate();
  worker = undefined;
  if (current) current.ready = true;
  current = undefined;
  for (const order of queue.splice(0)) order.ready = true;
}

function start() {
  if (current || disabled) return;
  while ((current = queue.shift())) {
    if (current.cancelled) continue;
    try {
      if (!worker) {
        worker = new Worker(new URL('./tailor.worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = worker.onmessageerror = fallback;
        worker.onmessage = ({data}: MessageEvent<Garment>) => {
          clearTimeout(timeout);
          const order = current!;
          current = undefined;
          if (!order.cancelled) {
            order.result = data;
            order.ready = true;
            const id = key(order.measurements);
            if (!cache.has(id)) {
              bytes += size(data);
              cache.set(id, data);
              while (bytes > 12 * 1024 * 1024 && cache.size) {
                const [old, item] = cache.entries().next().value!;
                bytes -= size(item);
                cache.delete(old);
              }
            }
          }
          start();
        };
      }
      worker.postMessage(current.measurements);
      timeout = setTimeout(fallback, 5000);
    } catch {
      fallback();
    }
    return;
  }
}

export function requestGarment({ female, youth, width, pattern }: Measurements) {
  // Never send dialogue, callbacks or character state to the worker.
  const measurements = { female, youth, width, pattern };
  const result = cache.get(key(measurements));
  const order: Order = { measurements, ready: !!result || disabled, result, cancelled: false };
  if (!order.ready) {
    queue.push(order);
    start();
  }
  return order;
}
