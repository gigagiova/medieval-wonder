// Short, deliberately indistinct Latin fragments. Play through the same
// AudioContext as the town so backgrounding the tab also pauses the voice.
let ctx: AudioContext | undefined;
let voice: AudioBufferSourceNode | undefined;
let take = 0;
const cache = new Map<string, Promise<AudioBuffer>>();
export function connectVoice(c: AudioContext) {
  ctx = c;
}
export function hush() {
  ++take;
  voice?.stop();
  voice = undefined;
}
export function murmur(name: string, line: string, female = false) {
  hush();
  const c = ctx;
  if (!c) return;
  const hash = (s: string) => [...s].reduce((n, a) => (n * 31 + a.charCodeAt(0)) >>> 0, 17);
  const id = take,
    pitch = hash(name),
    clip = hash(line) % 16;
  const url = import.meta.env.BASE_URL + 'voices/' + (female ? 'f' : 'm') + clip + '.mp3';
  if (!cache.has(url))
    cache.set(
      url,
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => c.decodeAudioData(b)),
    );
  cache
    .get(url)!
    .then((buffer) => {
      if (id !== take || c.state !== 'running') return;
      const src = c.createBufferSource(),
        gain = c.createGain(),
        filter = c.createBiquadFilter();
      voice = src;
      src.buffer = buffer;
      src.playbackRate.value = 0.84 + (pitch % 21) * 0.009;
      filter.type = 'lowpass';
      filter.frequency.value = 860 + (pitch % 410);
      const now = c.currentTime,
        end = now + buffer.duration / src.playbackRate.value;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.52, now + 0.09);
      gain.gain.setTargetAtTime(0, end - 0.44, 0.12);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
    })
    .catch(() => cache.delete(url));
}
// Low pulses under the two memories of violence, using inharmonic partials.
export function pulse(long = false) {
  const c = ctx;
  if (!c) return;
  for (const n of [1, 1.47, 2.08, 3.7]) {
    const o = c.createOscillator(),
      g = c.createGain(),
      now = c.currentTime;
    o.frequency.setValueAtTime(n * (long ? 174 : 104), now);
    o.frequency.exponentialRampToValueAtTime(n * (long ? 170 : 47), now + 0.16);
    g.gain.setValueAtTime(0.068 / n, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (long ? 3 : 0.5));
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(now + 3);
  }
}
