// Only church interiors have a score. The lower level of a church can
// share the same footprint as the nave, so underground takes precedence.
export type Ambience = 'church' | 'ruins' | 'crypt';
const ruins = new Set([
  'Theatrum habitatum', 'Theatrum', 'Amphitheatrum', 'Thermae', 'Balnea', 'Iseum', 'Porticus Romanae',
  'Castellum Aquae', 'Arcus Sacramenti', 'Cellarulo', 'Turris Catenae',
]);
const crypts = new Set(['Sepulcra Langobardorum', 'Sepulcra Sancti Petri', 'Cisterna']);

export function ambienceFor(region: string, under: number, chapel: boolean): Ambience | undefined {
  if (crypts.has(region) || under > .45) return 'crypt';
  if (chapel && under < .1) return 'church';
  if (ruins.has(region)) return 'ruins';
}

export class ChurchChoir {
  private inside = false;
  private ready = 0;
  private request?: AbortController;
  private source?: AudioBufferSourceNode;
  private level?: GainNode;
  private volume = 0;

  constructor(private ctx: AudioContext, private output: AudioNode) {}

  update(inside: boolean, speech: boolean, room: number) {
    const t = this.ctx.currentTime;
    if (inside !== this.inside) {
      this.inside = inside;
      if (inside) this.ready = Math.max(this.ready, t + 1.2);
      else {
        this.request?.abort();
        this.request = undefined;
        if (this.source && this.level) {
          this.level.gain.setTargetAtTime(0, t, .075);
          this.source.stop(t + .4);
          this.source = undefined;
          this.level = undefined;
        }
      }
    }
    if (!inside) return;
    this.volume = (.18 + .14 * room) * (speech ? .56 : 1);
    this.level?.gain.setTargetAtTime(this.volume, t, speech ? .26 : .64);
    if (this.request || this.source || t < this.ready || this.ctx.state !== 'running') return;
    this.request = new AbortController();
    void this.play(this.request);
  }

  private async play(controller: AbortController) {
    const { signal } = controller;
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'sound/vespers.mp3', { signal });
      if (!response.ok) throw new Error(response.statusText);
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      if (signal.aborted || this.ctx.state !== 'running') return;
      const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
      source.buffer = buffer;
      level.gain.value = this.volume;
      source.connect(level).connect(this.output);
      source.onended = () => {
        level.disconnect();
        if (this.source === source) {
          this.source = undefined;
          this.level = undefined;
        }
      };
      source.start();
      this.source = source;
      this.level = level;
      this.ready = this.ctx.currentTime + buffer.duration + 55 + Math.random() * 30;
    } catch {
      // An unavailable score must never interrupt environmental audio or dialogue.
      if (!signal.aborted) this.ready = this.ctx.currentTime + 30;
    } finally {
      if (this.request === controller) this.request = undefined;
    }
  }
}
