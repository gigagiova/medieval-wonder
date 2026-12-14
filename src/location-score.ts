// Latin place IDs are supplied by regionName in either interface language.
// A few steps across a threshold should not keep restarting the same phrase.
export type Cue = 'threshold' | 'crossing' | 'vestiges' | 'vespers' | 'below';
const score = new Map<string, Cue>();
function assign(cue: Cue, places: string[]) {
  for (const place of places) score.set(place, cue);
}
assign('vespers', [
  'Episcopium', 'Sanctus Modestus', 'Sanctus Petrus extra muros', 'Sanctus Petrus ad Forum',
  'Sanctus Hilarius ad Portam Auream', 'Sancta Maria de Voto', 'Ad Caballum',
]);
assign('vestiges', [
  'Theatrum habitatum', 'Theatrum', 'Amphitheatrum', 'Thermae', 'Iseum', 'Porticus Romanae', 'Castellum Aquae',
  'Arcus Sacramenti', 'Cellarulo', 'Turris Catenae',
]);
assign('below', ['Sepulcra Langobardorum', 'Sepulcra Sancti Petri', 'Coemeterium Langobardorum', 'Cisterna']);
assign('threshold', ['Curtis Ducis', 'Forum (mercatum)', 'Forum', 'Hortus Curtis', 'Posterula', 'Nux Sacra']);
assign('crossing', ['Pons Leprosus', 'Pons Sancti Onuphrii', 'Pons Maior', 'Molendinum']);

export function cueFor(region: string, under: number, river: number, chapel = false): Cue | undefined {
  if (under > .45) return 'below';
  if (chapel) return 'vespers';
  if (region.startsWith('Porta ')) return 'threshold';
  return score.get(region) ?? (river > .65 ? 'crossing' : undefined);
}

// Short, pre-rendered phrases include their own reverberation. Keep only the
// current cue in memory. The browser can cache the compressed files on disk.
export class LocationScore {
  private candidate?: Cue;
  private active?: Cue;
  private since = 0;
  private ready = new Map<Cue, number>();
  private request?: AbortController;
  private source?: AudioBufferSourceNode;
  private level?: GainNode;
  private volume = 0;

  constructor(private ctx: AudioContext, private output: AudioNode) {}

  update(cue: Cue | undefined, speech: boolean, room: number) {
    const t = this.ctx.currentTime;
    if (cue !== this.candidate) {
      this.candidate = cue;
      this.since = t;
    }
    if (t - this.since > .45 && cue !== this.active) {
      this.request?.abort();
      this.request = undefined;
      if (this.source && this.level) {
        this.level.gain.setTargetAtTime(0, t, .28);
        this.source.stop(t + 1.4);
        this.source = undefined;
        this.level = undefined;
      }
      this.active = cue;
    }
    const volume = this.active === 'vespers' ? .27 + .23 * room : this.active === 'crossing' ? .54 : .42;
    this.volume = speech ? volume * .14 : volume;
    this.level?.gain.setTargetAtTime(this.volume, t, speech ? .08 : .46);
    if (this.ctx.state !== 'running') return;
    if (!cue || cue !== this.active || speech || this.request || this.source || t < (this.ready.get(cue) ?? 0)) return;
    const controller = new AbortController();
    this.request = controller;
    void this.play(cue, controller);
  }

  private async play(cue: Cue, controller: AbortController) {
    const { signal } = controller;
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'sound/' + cue + '.mp3', { signal });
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
      this.ready.set(cue, this.ctx.currentTime + buffer.duration + 28 + Math.random() * 32);
    } catch {
      // An unavailable score must never interrupt environmental audio or dialogue.
      if (!signal.aborted) this.ready.set(cue, this.ctx.currentTime + 30);
    } finally {
      if (this.request === controller) this.request = undefined;
    }
  }
}
