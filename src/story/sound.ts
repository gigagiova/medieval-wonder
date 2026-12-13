import type { Vector3 } from 'three';
import type { Player } from '../player';

type Cue = 'wick' | 'vellum' | 'scratch' | 'silver' | 'toll' | 'seal' | 'oath';
type Source = { point: Vector3; pan: StereoPannerNode; level: GainNode; filter: BiquadFilterNode };
const playing = new Set<Source>();
let generation = 0;
let origin: Player | undefined;

// Positions stay in town coordinates. Equal-power stereo leaves the
// browser's global listener untouched and avoids HRTF work on phones.
function spatial(c: AudioContext, point: Vector3, source: AudioNode) {
  const pan = c.createStereoPanner(),
    level = c.createGain(),
    filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  source.connect(filter).connect(pan).connect(level).connect(c.destination);
  const part = { point, pan, level, filter };
  playing.add(part);
  if (origin) locate(part, origin, true);
  return () => {
    playing.delete(part);
    level.disconnect();
  };
}
function locate(part: Source, player: Player, snap = false) {
  const dx = part.point.x - player.pos.x,
    dz = part.point.z - player.pos.z;
  const d = Math.max(0.7, Math.hypot(dx, dz));
  const time = part.pan.context.currentTime;
  const front = -(dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) / d;
  const pan = (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / d;
  const gain = Math.min(1, 2.3 / d) * (0.88 + 0.12 * front);
  const smooth = snap ? 0.001 : 0.052;
  part.pan.pan.setTargetAtTime(0.83 * pan, time, smooth);
  part.filter.frequency.setTargetAtTime(5600 + 3500 * front, time, smooth);
  part.level.gain.setTargetAtTime(gain, time, smooth);
}
export function followSound(player: Player) {
  origin = player;
  for (const part of playing) locate(part, player);
}
export function silenceScene() {
  generation++;
  for (const part of playing) part.level.gain.setTargetAtTime(0, part.level.context.currentTime, 0.08);
  playing.clear();
}
function buffer(c: AudioContext, url: string) {
  if (!cache.has(url))
    cache.set(
      url,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(url);
          return r.arrayBuffer();
        })
        .then((b) => c.decodeAudioData(b)),
    );
  return cache.get(url)!;
}
export function score(key: string, index: number, point: Vector3, event?: string) {
  const c = ctx;
  if (!c) return;
  const id = generation;
  function play(c: AudioContext, cue: Cue, volume: number, offset = 0, rate = 1) {
    const url = import.meta.env.BASE_URL + 'sound/' + cue + '.mp3';
    buffer(c, url)
      .then((data) => {
        if (id !== generation || c.state !== 'running') return;
        const src = c.createBufferSource(),
          gain = c.createGain();
        src.buffer = data;
        src.playbackRate.value = rate;
        gain.gain.value = volume;
        src.connect(gain);
        src.onended = spatial(c, point, gain);
        src.start(c.currentTime + offset);
      })
      .catch(() => cache.delete(url));
  }
  if (index < 0) {
    if (key === 'roll' || key === 'cloister') play(c, 'scratch', 0.21);
    if (key === 'summons') play(c, 'wick', 0.26, 0.25);
    return;
  }
  if ((event === 'siege' && (index === 0 || index === 2)) || (event === 'riders' && index === 1)) pulse();
  if (key === 'gallery' && index === 3) {
    play(c, 'toll', 0.115, 0.5);
    play(c, 'toll', 0.115, 1.68, Math.SQRT2);
    play(c, 'toll', 0.105, 2.76);
  }
  if (key === 'crossing' && index === 1) {
    play(c, 'toll', 0.19);
    play(c, 'toll', 0.16, 1.12, Math.SQRT2);
  }
  if (key === 'save') play(c, 'toll', 0.17);
  if (key === 'summons') {
    if (index === 2) play(c, 'silver', 0.19, 0.62);
    if (index === 3) {
      play(c, 'vellum', 0.27);
      play(c, 'seal', 0.19, 0.35);
    }
  }
  if (key === 'roll' && (index === 1 || index === 5)) play(c, 'vellum', 0.24);
  if (index !== 0) return;
  if (key === 'kin' || key === 'wages' || key === 'erase' || key === 'copy') play(c, 'scratch', 0.32);
  if (key === 'gate') play(c, 'toll', 0.18);
  if (key === 'warrant' || key === 'viper' || key === 'dieMatch') play(c, 'seal', 0.16);
  if (key === 'iron' || key === 'truth' || key === 'peace') play(c, 'oath', 0.25);
}

// Short, deliberately indistinct Latin fragments. Play through the same
// AudioContext as the town so backgrounding the tab also pauses the voice.
let ctx: AudioContext | undefined;
let voice: AudioBufferSourceNode | undefined;
let take = 0;
const cache = new Map<string, Promise<AudioBuffer>>();
export function audible() {
  return ctx?.state === 'running';
}
export function connectVoice(c: AudioContext) {
  ctx = c;
}
export function hush() {
  ++take;
  voice?.stop();
  voice = undefined;
}
export function murmur(name: string, line: string, female = false, position?: Vector3) {
  hush();
  const c = ctx;
  if (!c) return;
  const hash = (s: string) => [...s].reduce((n, a) => (n * 31 + a.charCodeAt(0)) >>> 0, 17);
  const id = take,
    pitch = hash(name),
    clip = hash(line) % 16;
  const url = import.meta.env.BASE_URL + 'voices/' + (female ? 'f' : 'm') + clip + '.mp3';
  buffer(c, url)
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
      src.connect(filter).connect(gain);
      if (position) src.onended = spatial(c, position, gain);
      else gain.connect(c.destination);
      src.start();
    })
    .catch(() => cache.delete(url));
}
// Use the same bells for practice and for the crossing.
export function chime(high: boolean) {
  const c = ctx;
  if (!c) return;
  const id = generation;
  const url = import.meta.env.BASE_URL + 'sound/toll.mp3';
  buffer(c, url)
    .then((data) => {
      if (generation !== id || c.state !== 'running') return;
      const src = c.createBufferSource(),
        level = c.createGain();
      src.buffer = data;
      src.playbackRate.value = high ? Math.SQRT2 : 1;
      level.gain.setValueAtTime(0.18, c.currentTime);
      level.gain.setTargetAtTime(0, c.currentTime + 0.32, 0.21);
      src.connect(level).connect(c.destination);
      src.start();
      src.stop(c.currentTime + 1.6);
    })
    .catch(() => cache.delete(url));
}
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
