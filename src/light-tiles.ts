import * as T from 'three';
import { TILE, SIDE, PIXELS, keyFor, slot, decodeTile } from './light-grid';
import { shared } from './materials';
import { BOUNDS } from './benevento/geo';

type Tile = { x: number; z: number; data: Uint16Array };
type TileWindow = { x: number; z: number; tiles: Tile[] };
const size = SIDE * TILE;

// Ring of 4×4 tiles. On crossing a boundary, only the incoming edge changes.
// Do not overwrite the visible window until all replacements are available.
export class LightTiles {
  private active?: TileWindow;
  private loading?: TileWindow;
  private complete?: TileWindow;
  private request?: AbortController;
  private disabled: boolean;
  uploads = 0;
  get ready() {
    return !!this.active;
  }

  constructor(
    private renderer: T.WebGLRenderer,
    private target: T.WebGLRenderTarget,
    private readonly root: string | undefined = import.meta.env.LIGHT_ROOT,
  ) {
    this.disabled =
      !root ||
      typeof DecompressionStream === 'undefined' ||
      !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ||
      new URLSearchParams(location.search).has('procedural');
    renderer.domElement.addEventListener('webglcontextlost', () => this.invalidate());
  }

  invalidate() {
    this.request?.abort();
    this.loading = this.complete = this.active = undefined;
    shared.uLFOffset.value.set(0, 0);
    shared.uLFBox.value.w = 0;
  }

  /** On a walk the old field must stay visible. A long jump has a veil,
   * so decode straight into the ring with one reusable half-MiB tile. */
  async travel(x: number, z: number, streets: Promise<void> = Promise.resolve()) {
    if (this.disabled) return;
    if (this.active && Math.max(Math.abs(x - this.active.x*TILE), Math.abs(z - this.active.z*TILE)) <= TILE) {
      this.prepare(x, z);
      return;
    }
    this.invalidate();
    const load = this.fetchWindow(x, z, true);
    if (!load) return;
    const destination = this.loading;
    // A busy renderer may still be uploading streets several seconds in.
    // Only count time that lighting alone would keep the veil up.
    await streets;
    if (this.loading !== destination || this.complete) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Never hold travel indefinitely on a slow connection. After a timeout
    // normal play can use local lighting and retry a complete window.
    const expiry = new Promise<void>(resolve => {
      timer = setTimeout(() => {
        if (this.loading === destination) this.invalidate();
        resolve();
      }, 3000);
    });
    try { await Promise.race([load, expiry]); }
    finally { clearTimeout(timer); }
  }

  private upload(tile: Tile) {
    const src = new T.DataTexture(tile.data, PIXELS, PIXELS, T.RGBAFormat, T.HalfFloatType);
    const dst = new T.Vector2(slot(tile.x) * PIXELS, slot(-tile.z - 1) * PIXELS);
    this.renderer.copyTextureToTexture(src, this.target.texture, null, dst, 0, 0);
    this.uploads++;
  }

  prepare(x: number, z: number) {
    return this.fetchWindow(x, z, false);
  }

  private fetchWindow(x: number, z: number, direct: boolean) {
    if (this.disabled) return;
    // Four metres of hysteresis avoid swapping rows repeatedly on a corner.
    const current = this.loading ?? this.active;
    if (current && Math.max(Math.abs(x - current.x * TILE), Math.abs(z - current.z * TILE)) <= TILE / 2 + 4)
      return;
    const cx = Math.round(x / TILE),
      cz = Math.round(z / TILE);
    this.request?.abort();
    this.loading = this.complete = undefined;
    if (cx === this.active?.x && cz === this.active.z) return;
    if (
      cx - SIDE / 2 < Math.floor(BOUNDS.x0 / TILE) ||
      cx + SIDE / 2 > Math.ceil(BOUNDS.x1 / TILE) ||
      cz - SIDE / 2 < Math.floor(BOUNDS.z0 / TILE) ||
      cz + SIDE / 2 > Math.ceil(BOUNDS.z1 / TILE)
    )
      return;
    const next: TileWindow = { x: cx, z: cz, tiles: [] };
    const controller = (this.request = new AbortController());
    const jobs: [number, number][] = [];
    for (let j = cz - SIDE / 2; j < cz + SIDE / 2; j++)
      for (let i = cx - SIDE / 2; i < cx + SIDE / 2; i++) {
        if (
          this.active &&
          i >= this.active.x - SIDE / 2 &&
          i < this.active.x + SIDE / 2 &&
          j >= this.active.z - SIDE / 2 &&
          j < this.active.z + SIDE / 2
        )
          continue;
        jobs.push([i, j]);
      }
    this.loading = next;
    const scratch = direct ? new Uint16Array(PIXELS * PIXELS * 4) : undefined;
    const load = async () => {
      while (jobs.length && !controller.signal.aborted) {
        const [i, j] = jobs.pop()!;
        const response = await fetch(this.root + '/' + keyFor(i, j) + '.bin', {
          signal: controller.signal,
          priority: 'low',
        });
        if (!response.ok || !response.body) throw Error('Missing lighting tile');
        const raw = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        if (controller.signal.aborted) return;
        const tile = { x: i, z: j, data: decodeTile(new Uint8Array(raw), scratch) };
        if (direct) {
          this.renderer.initRenderTarget(this.target);
          this.upload(tile); // synchronous, before another decoder can reuse scratch
        } else next.tiles.push(tile);
      }
    };
    return Promise.all(direct ? [load(), load()] : [load(), load(), load()])
      .then(() => {
        if (this.loading === next) this.complete = next;
      })
      .catch(() => {
        if (this.loading !== next) return;
        controller.abort();
        this.loading = undefined;
        this.disabled = true;
      });
  }

  update(x: number, z: number) {
    this.prepare(x, z);
    const win = this.complete;
    if (win) {
      // The destination is the existing 1024² field. No second render target.
      try {
        this.renderer.initRenderTarget(this.target);
        for (const tile of win.tiles) this.upload(tile);
      } catch (error) {
        this.invalidate();
        this.disabled = true;
        console.warn('Using local lighting after texture upload error', error);
        return false;
      }
      win.tiles.length = 0;
      this.active = win;
      this.loading = this.complete = undefined;
      shared.uLFBox.value.set(win.x * TILE - size / 2, win.z * TILE - size / 2, 1 / size, 1);
      shared.uLFOffset.value.set(slot(win.x - SIDE / 2) / SIDE, slot(-win.z - SIDE / 2) / SIDE);
    }
    if (!this.active) return false;
    if (Math.max(Math.abs(x - this.active.x * TILE), Math.abs(z - this.active.z * TILE)) <= TILE) return true;
    // A teleport or a slow link outran the cached area. A partial replacement
    // can't be used after the legacy bake overwrites the entire texture.
    this.invalidate();
    return false;
  }
}
