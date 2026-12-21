import { RepeatWrapping, TextureLoader } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

async function download(path: string, timeout: number, retry = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(path, { signal: controller.signal, cache: retry ? 'reload' : 'default' });
    if (!res.ok) throw Error(path + ' HTTP ' + res.status);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// One backup download per attempt, even if several files fail together.
// Release it with this loader after the residents are assembled.
export function residentAssets() {
  let backup: Promise<Record<string, string>> | undefined;
  let packed: Record<string, string> | undefined;
  async function recover<T>(path: string, read: (retry: boolean) => Promise<T>, unpack: (data: string) => Promise<T>) {
    const key = path.split('?')[0];
    if (packed?.[key]) return unpack(packed[key]);
    try {
      return await read(false);
    } catch (e) {
      console.warn('Retrying resident asset', path, e);
    }
    await new Promise(resolve => setTimeout(resolve, 450));
    try {
      return await read(true);
    } catch {
      backup ??= download(import.meta.env.RESIDENT_BACKUP, 30000, true).then(JSON.parse);
      packed = await backup;
      const data = packed[key];
      if (!data) throw Error('Missing resident asset ' + path);
      return unpack(data);
    }
  }

  // Resident materials and mesh attributes change together. Keep
  // cached assets from an older build out of the new shaders.
  const version = import.meta.env.RESIDENT_BACKUP.split('-').pop();
  const versioned = (path: string) => './' + path.split('?')[0] + '?v=' + version;
  const images = new TextureLoader();
  function texture(path: string) {
    async function read(retry: boolean) {
      let timer: number | undefined;
      try {
        return await Promise.race([
          images.loadAsync(versioned(path) + (retry ? '&retry=1' : '')),
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(() => reject(Error('Timed out loading ' + path)), 12000);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    return recover(path, read, data => images.loadAsync(data));
  }

  // These models have one embedded buffer. Pass its views straight to Three
  // instead of asking the browser to fetch a second time via a blob: URL.
  // Both hand meshes reference the same skin map. Share the in-flight
  // request within this attempt, but allow a failed map to be retried.
  const maps = new Map<string, ReturnType<typeof texture>>();
  const loader = new GLTFLoader().register(parser => {
    const doc = parser.json;
    const binary = atob(doc.buffers[0].uri.split(',')[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return {
      name: 'resident-buffers',
      async loadBufferView(index) {
        const view = doc.bufferViews[index];
        const start = view.byteOffset ?? 0;
        return bytes.buffer.slice(start, start + view.byteLength);
      },
      async loadTexture(index) {
        const uri = doc.images[doc.textures[index].source].uri;
        const path = 'models/' + uri.replace(/^\.\.\//, '');
        let pending = maps.get(path);
        if (!pending) {
          pending = texture(path).then(map => {
            map.flipY = false;
            map.wrapS = map.wrapT = RepeatWrapping;
            return map;
          }, error => {
            maps.delete(path);
            throw error;
          });
          maps.set(path, pending);
        }
        return pending;
      },
    };
  });

  function model(path: string) {
    const parse = (data: string) => loader.parseAsync(data, '');
    return recover(path, async retry => parse(await download(versioned(path), 12000, retry)), parse);
  }
  return { model, texture };
}

export type ResidentAssets = ReturnType<typeof residentAssets>;
