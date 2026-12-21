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
  // Meshopt's WASM heap keeps its high-water mark. Decode large payloads
  // in independent sections straight into views of the final buffer.
  private decode(n: number, stride: number, block: number, vertex: boolean) {
    if (!Number.isSafeInteger(block) || block <= 0) throw new Error('Invalid world pack block');
    const bytes = new Uint8Array(n * stride);
    for (let first = 0; first < n; first += block) {
      const count = Math.min(block, n - first);
      const target = bytes.subarray(first * stride, (first + count) * stride);
      if (vertex) MeshoptDecoder.decodeVertexBuffer(target, count, stride, this.read());
      else MeshoptDecoder.decodeIndexSequence(target, count, stride, this.read());
    }
    return bytes.buffer;
  }
  vertices(n: number, stride: number, block = n) {
    return this.decode(n, stride, block, true);
  }
  indices(n: number, small: boolean, block = n) {
    return this.decode(n, small ? 2 : 4, block, false);
  }
}

export function readStreets(bytes: ArrayBuffer): Streets {
  const r = new Reader(bytes);
  const { count, seeds, block } = r.json();
  return { positions: new Float32Array(r.vertices(count, 12, block)), seeds };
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
  const { fingerprint, count, roots, unique, block } = r.json();
  return {
    fingerprint,
    unique: new Uint32Array(r.indices(unique, false, block)),
    index: new Uint32Array(r.indices(count, false, block)),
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
  // A slow connection or a different generated layout needs its own BVH.
  // This is a private position-only triangle soup. Weld exact repetitions
  // in place before building the tree, keeping the original triangle order.
  const position = geometry.attributes.position;
  if (!geometry.index && position.array instanceof Float32Array && position.itemSize === 3 &&
      Object.keys(geometry.attributes).length === 1 && position.count > 65535) {
    const xyz = position.array;
    const words = new Uint32Array(xyz.buffer, xyz.byteOffset, xyz.length);
    const refs = new Uint32Array(position.count);
    // A fixed last-seen table avoids allocating another city-sized hash
    // table on a memory-constrained device. Collisions just miss the cache.
    const slots = new Uint32Array(65536);
    let next = 0;
    for (let i = 0; i < refs.length; i++) {
      const a = i * 3;
      const hash = Math.imul(words[a], 73856093) ^ Math.imul(words[a+1], 19349663) ^ Math.imul(words[a+2], 83492791);
      const key = (hash ^ (hash >>> 16)) & 65535;
      const vertex = slots[key] - 1, b = 3 * vertex;
      if (vertex >= 0 && words[a] === words[b] && words[a+1] === words[b+1] && words[a+2] === words[b+2]) {
        refs[i] = vertex;
      } else {
        for (let j = 0; j < 3; j++) words[3*next+j] = words[a+j];
        refs[i] = next++;
        slots[key] = next;
      }
    }
    geometry.setAttribute('position', new T.BufferAttribute(xyz.slice(0, next*3), 3));
    geometry.setIndex(new T.BufferAttribute(refs, 1));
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
