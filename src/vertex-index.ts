// Index *after* sorting the triangles and packing normals. A position-only
// weld would smooth hard edges and lose UV seams, pigments and material IDs.
export type Indices = Uint16Array | Uint32Array;
export interface Surface {
  pos: Float32Array;
  nor: Int8Array;
  ids?: Uint8Array;
  uv?: Float32Array;
  refs?: Indices;
}

export function compact<T extends Surface>(s: T): T & { refs: Indices } {
  if (s.refs) return s as T & { refs: Indices };
  const { pos, nor, ids, uv } = s;
  const n = pos.length / 3;
  const words = new Uint32Array(pos.buffer, pos.byteOffset, pos.length);
  const tex = uv && new Uint32Array(uv.buffer, uv.byteOffset, uv.length);
  const refs = new Uint32Array(n);
  const slots = new Uint32Array(2 ** Math.ceil(Math.log2(Math.max(2, n * 1.5))));
  const mask = slots.length - 1;
  let next = 0;
  for (let v = 0; v < n; v++) {
    const a = v * 3;
    const h =
      Math.imul(words[a], 73856093) ^ Math.imul(words[a + 1], 19349663) ^ Math.imul(words[a + 2], 83492791);
    let k = (h ^ (h >>> 16)) & mask;
    while (slots[k]) {
      const j = slots[k] - 1,
        b = j * 3;
      if (
        words[a] === words[b] &&
        words[a + 1] === words[b + 1] &&
        words[a + 2] === words[b + 2] &&
        nor[a] === nor[b] &&
        nor[a + 1] === nor[b + 1] &&
        nor[a + 2] === nor[b + 2] &&
        (!ids || ids[v] === ids[j]) &&
        (!tex || (tex[v * 2] === tex[j * 2] && tex[v * 2 + 1] === tex[j * 2 + 1]))
      )
        break;
      k = (k + 1) & mask;
    }
    // Compact in place. The destination never overtakes unread vertices.
    if (!slots[k]) {
      const b = next * 3;
      for (let d = 0; d < 3; d++) {
        words[b + d] = words[a + d];
        nor[b + d] = nor[a + d];
      }
      if (ids) ids[next] = ids[v];
      if (tex) {
        tex[next * 2] = tex[v * 2];
        tex[next * 2 + 1] = tex[v * 2 + 1];
      }
      slots[k] = ++next;
    }
    refs[v] = slots[k] - 1;
  }
  return {
    ...s,
    pos: pos.slice(0, next * 3),
    nor: nor.slice(0, next * 3),
    ids: ids?.slice(0, next),
    uv: uv?.slice(0, next * 2),
    refs: next <= 65535 ? new Uint16Array(refs) : refs,
  };
}
