import * as T from 'three';

// The quest objects and the reading view never share input. Lend the
// same transparent canvas to whichever is active (one context on iOS).
let renderer: T.WebGLRenderer | undefined;
export function foreground() {
  return renderer ??= new T.WebGLRenderer({ alpha:true, antialias:true, preserveDrawingBuffer:true });
}

export function clearObject(group: T.Group) {
  group.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    obj.geometry.dispose();
    for (const mat of [obj.material].flat()) {
      mat.map?.dispose();
      mat.bumpMap?.dispose();
      mat.dispose();
    }
  });
  group.clear();
}
