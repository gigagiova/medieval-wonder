// Optional, content-addressed production assets. The generators remain the
// authority in development, on slow connections and after a failed download.
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import type { Cell } from './builder';
import { attachSurface } from './builder';
import { newClusters } from './clusters';
import type { MatName } from './materials';

export type Streets = { positions: Float32Array; seeds: number[] };
export type Snapshot = { streets?: Streets; surfaces?: Cell[]; tree?: Tree };
type Tree = { unique: Uint32Array; fingerprint: string; roots: ArrayBuffer[]; index: Uint32Array };
export const compiled = { streets: false, surfaces: false, tree: false };

export async function fingerprint(data: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('');
}

// Each section contains a little-endian length and its payload. The digest
// is verified before trusting any byte count or passing data to the decoder.
class Reader {
  private offset = 0;
  private view: DataView;
  constructor(private bytes: ArrayBuffer) {
    this.view = new DataView(bytes);
  }
  read() {
    const n = this.view.getUint32(this.offset, true);
    this.offset += 4;
    const data = new Uint8Array(this.bytes, this.offset, n);
    this.offset += n;
    return data;
  }
  json() {
    return JSON.parse(new TextDecoder().decode(this.read()));
  }
  vertices(n: number, stride: number) {
    const bytes = new Uint8Array(n * stride);
    MeshoptDecoder.decodeVertexBuffer(bytes, n, stride, this.read());
    return bytes.buffer;
  }
  indices(n: number, small: boolean) {
    const bytes = new Uint8Array(n * (small ? 2 : 4));
    MeshoptDecoder.decodeIndexSequence(bytes, n, small ? 2 : 4, this.read());
    return bytes.buffer;
  }
}

export function readStreets(bytes: ArrayBuffer): Streets {
  const r = new Reader(bytes);
  const { count, seeds } = r.json();
  return { positions: new Float32Array(r.vertices(count, 12)), seeds };
}

export function readSurfaces(bytes: ArrayBuffer) {
  const r = new Reader(bytes);
  const cells: Cell[] = [];
  for (const { key, parts } of r.json()) {
    const cell: Cell = {
      key,
      under: key.startsWith('u'),
      visible: true,
      occluded: 0,
      meshes: [],
      box: new T.Box3(),
      clusters: newClusters(),
    };
    for (const { material, n, length, ids, uv } of parts) {
      const counts = new Uint32Array(r.read().slice().buffer);
      const box = new Float32Array(r.read().slice().buffer);
      const pos = new Float32Array(r.vertices(n, 12));
      const packed = new Int8Array(r.vertices(n, 4));
      const nor = new Int8Array(n * 3),
        matIds = ids ? new Uint8Array(n) : undefined;
      for (let i = 0; i < n; i++) {
        nor[3 * i] = packed[4 * i];
        nor[3 * i + 1] = packed[4 * i + 1];
        nor[3 * i + 2] = packed[4 * i + 2];
        if (matIds) matIds[i] = packed[4 * i + 3];
      }
      const tex = uv ? new Float32Array(r.vertices(n, 8)) : undefined;
      const indices = r.indices(length, n <= 65535);
      const refs = n <= 65535 ? new Uint16Array(indices) : new Uint32Array(indices);
      const start = new Uint32Array(counts.length);
      for (let i = 1; i < counts.length; i++) start[i] = start[i - 1] + counts[i - 1];
      attachSurface(cell, material as MatName, {
        pos,
        nor,
        refs,
        uv: tex,
        ids: matIds,
        start,
        count: counts,
        box,
      });
    }
    cells.push(cell);
  }
  return cells;
}

export function readTree(bytes: ArrayBuffer): Tree {
  const r = new Reader(bytes);
  const { fingerprint, count, roots, unique } = r.json();
  return {
    fingerprint,
    unique: new Uint32Array(r.indices(unique, false)),
    index: new Uint32Array(r.indices(count, false)),
    roots: Array.from({ length: roots }, () => r.read().slice().buffer),
  };
}

export async function restoreTree(geometry: T.BufferGeometry, tree?: Tree) {
  if (
    tree &&
    tree.index.length === geometry.attributes.position.count &&
    tree.fingerprint === (await fingerprint(geometry.attributes.position.array.buffer as ArrayBuffer))
  ) {
    const input = geometry.attributes.position.array;
    const positions = new Float32Array(tree.unique.length * 3);
    for (let i = 0; i < tree.unique.length; i++) {
      const src = tree.unique[i] * 3;
      for (let d = 0; d < 3; d++) positions[i * 3 + d] = input[src + d];
    }
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    compiled.tree = true;
    return MeshBVH.deserialize(tree, geometry);
  }
  return new MeshBVH(geometry);
}

export function preloadWorld() {
  const manifest = import.meta.env.WORLD_PACK as unknown as Record<string, string> | undefined;
  const network = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  // These optional downloads must not compete with required art on a
  // constrained link. Prefer observed throughput over the coarse "4g" label.
  const script = performance.getEntriesByName(import.meta.url)[0] as PerformanceResourceTiming | undefined;
  const slow =
    script &&
    script.transferSize > 0 &&
    script.encodedBodySize > 0 &&
    script.encodedBodySize < 8192 * (script.responseEnd - script.responseStart);
  const skip =
    slow ||
    !manifest ||
    typeof DecompressionStream === 'undefined' ||
    !crypto.subtle ||
    network?.saveData ||
    /2g|3g/.test(network?.effectiveType ?? '') ||
    new URLSearchParams(location.search).has('procedural');
  const result: Snapshot = {};
  const pending = new Map<keyof Snapshot, AbortController>();
  const received = new Set<keyof Snapshot>();
  async function load<K extends keyof Snapshot>(key: K, decode: (bytes: ArrayBuffer) => Snapshot[K]) {
    if (skip) return;
    const controller = new AbortController();
    pending.set(key, controller);
    try {
      const hash = manifest![key];
      const response = await fetch('./assets/' + key + '-' + hash + '.bin', {
        signal: controller.signal,
        priority: 'low',
      });
      if (!response.ok) throw Error(String(response.status));
      const gz = await response.arrayBuffer();
      received.add(key);
      if ((await fingerprint(gz)) !== hash) throw Error('digest mismatch');
      if (controller.signal.aborted) return;
      const bytes = await new Response(
        new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).arrayBuffer();
      await MeshoptDecoder.ready;
      if (!controller.signal.aborted) result[key] = decode(bytes);
    } catch (e) {
      if (!controller.signal.aborted) console.warn('Generating ' + key + ' locally', e);
    }
  }
  // Only finish decoding if the complete file is already in memory at
  // the deadline. Never wait on the network or retain late arrivals.
  const jobs = {
    streets: load('streets', readStreets),
    surfaces: load('surfaces', readSurfaces),
    tree: load('tree', readTree),
  };
  return {
    async take<K extends keyof Snapshot>(key: K): Promise<Snapshot[K]> {
      if (received.has(key)) await jobs[key];
      else pending.get(key)?.abort();
      const data = result[key];
      delete result[key];
      return data;
    },
  };
}
