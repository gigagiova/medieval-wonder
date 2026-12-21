import { voiceKey } from './voice-key';
import speech from './voice-index.json';
import type { Vector3 } from 'three';
import type { Player } from '../player';

type Cue = 'tack' | 'wick' | 'vellum' | 'scratch' | 'silver' | 'toll' | 'seal' | 'oath' | 'knocks';
type Mix = 'effect' | 'crowd' | 'dialogue';
type Source = { mix: Mix; reflection?: GainNode; point: Vector3; pan: StereoPannerNode; level: GainNode; filter: BiquadFilterNode };
const playing = new Set<Source>();
let generation = 0;
let origin: Player | undefined;
let enclosure = 0;
let dialogueOutput: AudioNode | undefined;

// Positions stay in town coordinates. Equal-power stereo leaves the
// browser's global listener untouched and avoids HRTF work on phones.
function spatial(c: AudioContext, point: Vector3, source: AudioNode, mix: Mix = 'effect') {
  const pan = c.createStereoPanner(),
    level = c.createGain(),
    filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  const part: Source = { mix, point, pan, level, filter };
  source.connect(filter).connect(pan).connect(level);
  if (mix === 'dialogue') {
    // Keep the direct voice and its reflection behind the same disconnect
    // so no return from a previous speaker can leak into the next caption.
    filter.Q.value = -4;
    filter.frequency.value = 3900;
    const delay = c.createDelay(.05), stone = c.createBiquadFilter();
    delay.delayTime.value = .029;
    stone.frequency.value = 1650;
    stone.Q.value = -4;
    part.reflection = c.createGain();
    part.reflection.gain.value = 0;
    filter.connect(delay).connect(stone).connect(part.reflection).connect(level);
    level.connect(dialogueOutput ?? c.destination);
  } else level.connect(c.destination);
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
  const smooth = snap ? 0.001 : 0.052;
  if (part.reflection) {
    // Distance softens the upper consonants first. Keep the vowel body
    // audible across a group, including on a single phone speaker.
    const far = Math.min(1, Math.max(0, (d - 1) / 4));
    const behind = (1 - front) * .5;
    part.pan.pan.setTargetAtTime(.62 * pan, time, smooth);
    part.filter.frequency.setTargetAtTime(4650 - 1850 * far - 780 * behind, time, smooth);
    part.level.gain.setTargetAtTime((.96 - .38 * far) * (1 - .13 * behind), time, smooth);
    part.reflection.gain.setTargetAtTime(.045 + enclosure * (.21 + .12 * far), time, .08);
    return;
  }
  const broad = part.mix === 'crowd';
  const gain = broad ? 1 : Math.min(1, 2.3 / d) * (0.88 + 0.12 * front);
  part.pan.pan.setTargetAtTime((broad ? .46 : .83) * pan, time, smooth);
  part.filter.frequency.setTargetAtTime(5600 + 3500 * front, time, smooth);
  part.level.gain.setTargetAtTime(gain, time, smooth);
}
export function followSound(player: Player, room = 0) {
  origin = player;
  enclosure = room;
  for (const part of playing) locate(part, player);
}
export function silenceScene() {
  hush();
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
// The first cough in audience.mp3 starts at 0.75 s. The crowd dies away
// by 7.1 s. Skip the silent leader and tail on both first play and replay.
const audienceUrl = () => import.meta.env.BASE_URL + 'sound/audience.mp3';
export function prepareAudience() {
  if (!ctx) return;
  const url = audienceUrl();
  void buffer(ctx, url).catch(() => cache.delete(url));
}
export type Listening = 'loading' | 'cough' | 'crowd' | 'quiet' | 'ended' | 'unavailable';
export function audience(point: Vector3): () => Listening {
  const c = ctx, id = generation;
  if (!c) return () => 'unavailable';
  const url = audienceUrl();
  let state: Listening = 'loading', start = 0;
  const timeout = setTimeout(() => {
    state = 'unavailable';
    cache.delete(url);
  }, 4500);
  Promise.all([buffer(c, url), c.state === 'running' ? undefined : c.resume()])
    .then(([data]) => {
      clearTimeout(timeout);
      if (id !== generation || state !== 'loading') return;
      if (c.state !== 'running') { state = 'unavailable'; return; }
      const src = c.createBufferSource(), gain = c.createGain();
      src.buffer = data;
      gain.gain.value = .86;
      src.connect(gain);
      // The tiers are a broad source. Keep the pan but hold a steady
      // level across the room instead of attenuating like a distant NPC.
      const release = spatial(c, point, gain, 'crowd');
      src.onended = () => {
        release();
        gain.disconnect();
        state = 'ended';
      };
      start = c.currentTime;
      src.start(start, .74, 6.46);
      state = 'cough';
    })
    .catch(() => {
      clearTimeout(timeout);
      cache.delete(url);
      state = 'unavailable';
    });
  return () => {
    if (state !== 'cough') return state;
    const elapsed = c.currentTime - start;
    return elapsed < 1.1 ? 'cough' : elapsed < 5.9 ? 'crowd' : 'quiet';
  };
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
  if (key === 'visit') {
    if (event) play(c, event as Cue, event === 'tack' ? 0.42 : 0.29);
    return;
  }
  if (index < 0) {
    if (key === 'roll' || key === 'cloister') play(c, 'scratch', 0.21);
    if (key === 'summons') play(c, 'wick', 0.26, 0.25);
    return;
  }
  if ((event === 'siege' && (index === 0 || index === 2)) || (event === 'riders' && index === 1)) pulse();
  if (key === 'gallery' && index === 4) {
    play(c, 'toll', 0.115, 0.5);
    play(c, 'toll', 0.115, 1.68, Math.SQRT2);
    play(c, 'toll', 0.105, 2.76);
  }
  if (key === 'crossing' && index === 1) {
    play(c, 'toll', 0.19);
    play(c, 'toll', 0.16, 1.12, Math.SQRT2);
  }
  if (key === 'truce' && index === 0) {
    // A single scrape of a hoof on the bridge, then the crossing signal.
    play(c, 'seal', 0.12, 0, 0.72);
    play(c, 'toll', 0.15, 0.34);
    play(c, 'toll', 0.12, 1.46, Math.SQRT2);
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

// Replay the current line immediately. Keep older takes compressed so
// returning to a question still works offline without pinning its PCM.
let ctx: AudioContext | undefined;
const cache = new Map<string, Promise<AudioBuffer>>();
const voices = new Map<string, ArrayBuffer>();
let lastTake: { url: string; data: AudioBuffer; bytes: ArrayBuffer } | undefined;
const clips: Record<string, string> = speech.clips;
let watch: MutationObserver | undefined;
function unwatch() {
  watch?.disconnect();
  watch = undefined;
}
let voice: { src: AudioBufferSourceNode; gain: GainNode; release?: () => void; start: number; samples: Float32Array } | undefined;
let pending: AbortController | undefined;
let media: HTMLAudioElement | undefined;
let voiced = false;
export function audible() {
  return ctx?.state === 'running';
}
export function connectVoice(c: AudioContext, output: AudioNode = c.destination) {
  dialogueOutput = output;
  ctx = c;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  window.addEventListener('pagehide', hush);
}
export function voiceBusy() {
  return !!media || (audible() && !!(pending || voice));
}
// A short window of the actual voice controls the jaw, including sentence
// breaks. Unvoiced characters keep their usual conversational animation.
export function voiceMouth() {
  if (media || !voiced) return undefined;
  if (!voice || !ctx) return 0;
  const { src, start, samples } = voice;
  const rate = src.buffer!.sampleRate;
  const i = Math.floor((ctx.currentTime - start) * rate * src.playbackRate.value);
  const end = Math.min(samples.length, i + Math.floor(0.045 * rate));
  let energy = 0;
  for (let j = i; j < end; j += 8) energy += samples[j] * samples[j];
  return Math.min(1, Math.sqrt(energy * 8 / Math.max(1, end - i)) * 5.2);
}
export function hush() {
  unwatch();
  pending?.abort();
  pending = undefined;
  voiced = false;
  if (media) {
    media.pause();
    media.removeAttribute('src');
    media.load();
    media = undefined;
  }
  if (voice) {
    const { src, gain } = voice;
    voice.release?.();
    gain.disconnect();
    src.stop();
    voice = undefined;
  }
}
// Bound each attempt independently. Some browsers leave decodeAudioData
// pending even after a fetch abort. Only the caller can start a source.
async function loadTake(c: AudioContext, url: string, owner: AbortSignal, retry: boolean) {
  const attempt = new AbortController();
  const cancel = () => attempt.abort();
  owner.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, retry ? 3500 : 1800);
  const { signal } = attempt;
  try {
    let bytes = retry ? undefined : voices.get(url);
    if (!bytes) {
      const response = await fetch(url, { signal, priority: 'high', cache: retry ? 'reload' : 'default' });
      if (!response.ok) throw new Error(`Speech HTTP ${response.status}`);
      bytes = await response.arrayBuffer();
    }
    if (signal.aborted) throw signal.reason;
    const data = await Promise.race([
      // decodeAudioData detaches its input. Preserve the compressed original.
      c.decodeAudioData(bytes.slice(0)),
      new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      }),
    ]);
    // A failed decode can also resolve to zeroes. Don't cache silence.
    const pcm = data.getChannelData(0);
    if (!pcm.some(sample => Math.abs(sample) > .001)) throw new Error('Empty speech');
    return { url, data, bytes };
  } finally {
    clearTimeout(timer);
    owner.removeEventListener('abort', cancel);
  }
}

// A caption owns just one take, including the time spent fetching and decoding.
// Changes outside the dialogue controller (map, travel, overlays) revoke it too.
export async function speakCaption(panel: HTMLElement, speaker: string, position?: Vector3, latin = '') {
  hush();
  const c = ctx;
  const caption = panel.querySelector('.caption');
  const text = caption?.textContent;
  const label = panel.querySelector<HTMLElement>('.actor');
  const actor = label?.textContent;
  if (!text || !actor) return;
  const clip = clips[voiceKey(speaker, text, latin)];
  if (!clip) return;
  const hud = document.getElementById('hud');
  const map = document.getElementById('mapov');
  const visible = () => !document.hidden && !hud?.inert && (!map || map.hidden) &&
    panel.isConnected && !panel.hidden && panel.querySelector('.caption')?.textContent === text &&
    panel.querySelector('.actor')?.textContent === actor;
  if (!visible()) return;
  // The next caption replaces the label's text and removes this action.
  // Replaying never advances the scene or triggers its other sound cues.
  if (!label.querySelector('.replay')) {
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'replay';
    replay.textContent = actor;
    replay.title = document.documentElement.lang === 'it' ? 'Riascolta (R)' : 'Replay line (R)';
    replay.setAttribute('aria-label', actor + ' · ' + replay.title);
    replay.onclick = () => {
      if (replay.isConnected && visible()) void speakCaption(panel, speaker, position, latin);
    };
    label.replaceChildren(replay);
  }
  const url = (import.meta.env?.BASE_URL ?? './') + 'speech/' + clip + '.mp3';
  const request = pending = new AbortController();
  watch = new MutationObserver(() => { if (!visible()) hush(); });
  watch.observe(panel, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  if (map) watch.observe(map, { attributes: true, attributeFilter: ['hidden'] });
  if (hud) watch.observe(hud, { attributes: true, attributeFilter: ['inert'] });
  const current = () => pending === request && !request.signal.aborted && visible();
  const timeout = setTimeout(() => { if (pending === request) hush(); }, 10000);
  // On iOS a resume can complete *after* a short clip decodes. Request
  // it inside the gesture and let decoding and device startup overlap.
  voiced = true;
  try {
    if (!c) throw new Error('Web Audio unavailable');
    const ready = c.state === 'running' ? undefined : c.resume().catch(() => {});
    let take = lastTake?.url === url ? lastTake : undefined;
    if (!take) {
      try {
        take = await loadTake(c, url, request.signal, false);
      } catch {
        if (!current()) return;
        take = await loadTake(c, url, request.signal, true);
      }
    }
    if (ready) await ready;
    if (!current()) return;
    if (c.state !== 'running') throw new Error('Audio device suspended');
    lastTake = take;
    const { data } = take;
    voices.delete(url);
    voices.set(url, take.bytes);
    if (voices.size > 6) voices.delete(voices.keys().next().value!);
    const src = c.createBufferSource(), gain = c.createGain();
    src.buffer = data;
    gain.gain.value = 0.78;
    src.connect(gain);
    const release = position && spatial(c, position, gain, 'dialogue');
    if (!position) gain.connect(c.destination);
    src.onended = () => {
      release?.();
      gain.disconnect();
      if (voice?.src === src) { voice = undefined; unwatch(); }
    };
    const start = c.currentTime;
    const samples = data.getChannelData(0);
    src.start(start);
    voice = { src, gain, release, start, samples };
  } catch (error) {
    if (!current()) return;
    // Some embedded browsers support MP3 in a media element only. The
    // *same* take stays under the same caption and cancellation rules.
    console.warn('Using media playback for dialogue', error);
    try {
      const player = media = new Audio(url);
      player.onended = player.onerror = () => {
        if (media === player) { media = undefined; unwatch(); }
      };
      await player.play();
    } catch (reason) {
      if (pending === request) {
        console.warn('Dialogue playback unavailable', reason);
        hush();
      }
    }
  } finally {
    clearTimeout(timeout);
    if (pending === request) {
      pending = undefined;
      voiced = !!voice;
      if (!voice && !media) unwatch();
    }
  }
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
