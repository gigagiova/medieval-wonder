// Exercise real caption keys while controlling the order of Web Audio callbacks.
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { encounters } from '../src/story/encounters';
import { connectVoice, hush, silenceScene, speakCaption, voiceBusy, voiceMouth } from '../src/story/sound';

async function check() {
  const episode = encounters[0].scenes.start;
  const lines = episode.lines.filter(l => l.actor !== undefined);
  let replay: HTMLButtonElement | undefined;
  const actor = {
    textContent: '',
    querySelector: () => replay,
    replaceChildren: (button: HTMLButtonElement) => { replay = button; },
  }, caption = { textContent: '' };
  const panel = {
    isConnected: true, hidden: false,
    querySelector: (s: string) => s === '.caption' ? caption : actor,
  };
  function show(i = 0, lang = 0) {
    replay = undefined;
    const line = lines[i], who = episode.cast[line.actor!].name;
    actor.textContent = who[lang];
    caption.textContent = line.words[lang];
    return speakCaption(panel as unknown as HTMLElement, who[0], undefined, line.latin);
  }

  const map = { hidden: true }, hud = { inert: false };
  const doc = Object.assign(new EventTarget(), {
    documentElement: {lang: 'it'},
    createElement: () => ({ isConnected: true, setAttribute() {} }),
    hidden: false, getElementById: (id: string) => id === 'mapov' ? map : hud,
  });
  let changed = () => {};
  let requests = 0, fail = false, signal: AbortSignal;
  Object.assign(globalThis, {
    window: new EventTarget(), document: doc,
    MutationObserver: class {
      constructor(fn: () => void) { changed = fn; }
      observe() {}
      disconnect() { changed = () => {}; }
    },
    fetch: async (_: string, init: RequestInit) => {
      signal = init.signal!;
      requests++;
      return { ok: !fail, arrayBuffer: () => new ArrayBuffer(8) };
    },
  });
  const pcm = { sampleRate: 24000, getChannelData: () => new Float32Array(2048).fill(.1) };
  class Source {
    stopped = false;
    playbackRate = { value: 1 };
    onended = () => {};
    connect() {}
    stop() { this.stopped = true; }
    start() { started.push(this); }
  }
  const started: Source[] = [];
  let finishDecode!: () => void, resume!: () => void;
  const context = {
    currentTime: 0, state: 'running',
    resume: () => new Promise<void>(resolve => {
      resume = () => { context.state = 'running'; resolve(); };
    }),
    decodeAudioData: () => new Promise(resolve => { finishDecode = () => resolve(pcm); }),
    createBufferSource: () => new Source(),
    createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
  };
  connectVoice(context as unknown as AudioContext);
  const first = show();
  await tick();
  const late = finishDecode, old = signal!;
  assert(voiceBusy());
  const next = show(1);
  await tick();
  assert(old.aborted);
  finishDecode();
  await next;
  assert(voiceMouth()! > 0);
  late();
  await first;
  assert.equal(started.length, 1, 'previous turn started after its decode');
  await show(1, 1);
  assert.equal(requests, 2, 'English should share the cached Italian take');
  assert(started[0].stopped);
  started[0].onended();
  assert(voiceBusy(), 'old onended cleared the new speaker');
  started[1].onended();
  assert(!voiceBusy());
  assert.equal(started.length, 2, 'ending a take must never play the next');
  assert.equal(caption.textContent, lines[1].words[1]);

  for (const interrupt of [
    () => { caption.textContent += '?'; }, () => { actor.textContent += '!'; },
    () => { map.hidden = false; }, () => { hud.inert = true; },
    () => { panel.hidden = true; }, () => { panel.isConnected = false; },
    () => { doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); },
    hush, silenceScene,
  ]) {
    await show(1);
    assert(voiceBusy());
    interrupt();
    changed();
    assert(started.at(-1)!.stopped && !voiceBusy());
    panel.isConnected = map.hidden = true;
    doc.hidden = panel.hidden = hud.inert = false;
  }
  const count = started.length;
  await speakCaption(panel as unknown as HTMLElement, 'unbound');
  const loading = show();
  silenceScene();
  await loading;
  assert(signal!.aborted);
  fail = true;
  const warn = console.warn;
  try {
    console.warn = () => {};
    await show();
  } finally { console.warn = warn; }
  assert(!voiceBusy());
  assert.equal(started.length, count, 'unexpected fallback speech');
  // A cached line can arrive before an embedded browser unlocks its output.
  context.state = 'suspended';
  const waiting = show(1);
  await tick();
  assert.equal(started.length, count);
  resume();
  await waiting;
  assert.equal(started.length, count+1, 'audio lost during device startup');
  context.state = 'suspended';
  const stale = show(1);
  map.hidden = false;
  changed();
  resume();
  await stale;
  assert.equal(started.length, count+1, 'late audio after opening the map');

  // The monk's first and third replies must not mask a lost second reply.
  const monk = encounters.find(q => q.id === 'dianare')!.scenes.start;
  const who = monk.cast[0].name[0];
  actor.textContent = who;
  function reply(i: number) {
    replay = undefined;
    const line = monk.lines[i];
    caption.textContent = line.words[0];
    return speakCaption(panel as unknown as HTMLElement, who, undefined, line.latin);
  }
  const urls: string[] = [];
  Object.assign(globalThis, {
    fetch: async (url: string, init: RequestInit) => {
      urls.push(url);
      if (urls.length === 2) return { ok: false, status: 503 };
      if (urls.length === 3) assert.equal(init.cache, 'reload');
      return { ok: true, arrayBuffer: () => new ArrayBuffer(8) };
    },
  });
  let decodes = 0;
  context.decodeAudioData = async () => ++decodes === 3
    ? { getChannelData: () => new Float32Array(1024) } : pcm;
  map.hidden = true;
  const before = started.length;
  for (let i=1; i<=3; i++) {
    await reply(i);
    assert.equal(started.length, before + i);
    assert(voiceMouth()! > 0);
    started.at(-1)!.onended();
  }
  assert.equal(urls.length, 5);
  assert.equal(new Set(urls).size, 3);
  assert.equal(urls[1], urls[2], 'download retry changed take');
  assert.equal(urls[3], urls[4], 'silent decode retry changed take');

  assert(replay && replay.title === 'Riascolta (R)');
  replay.onclick!({} as PointerEvent);
  assert(voiceBusy() && started.length === before + 4 && urls.length === 5);
  assert.equal(caption.textContent, monk.lines[3].words[0]);
  started.at(-1)!.onended();

  // Cancel a retry mid-decode, then complete it after a new speaker starts.
  let retryCount = 0;
  context.decodeAudioData = () => ++retryCount === 1 ? Promise.reject(new Error('decode'))
    : new Promise(resolve => { finishDecode = () => resolve(pcm); });
  const retry = show();
  await tick();
  assert.equal(retryCount, 2);
  const finishRetry = finishDecode;
  // An older take should decode from its cached MP3, even offline.
  const downloads = urls.length;
  const older = show(1);
  await tick();
  assert.equal(urls.length, downloads);
  assert.equal(retryCount, 3);
  finishDecode();
  await older;
  const owner = started.at(-1);
  finishRetry();
  await retry;
  assert.equal(started.at(-1), owner);
  assert(voiceBusy());

  // Interrupt a cached decode and immediately replay the latest PCM.
  const interrupted = reply(1);
  await tick();
  assert.equal(retryCount, 4);
  assert.equal(urls.length, downloads);
  const countBeforeReplay = started.length;
  await show(1);
  finishDecode();
  await interrupted;
  assert.equal(retryCount, 4);
  assert.equal(started.length, countBeforeReplay + 1);
  assert(voiceBusy());

  // Native media recovery must use the exact same URL and stop on dismissal.
  map.hidden = true;
  fail = false;
  let decodedUrl = '', playing = '', paused = false;
  Object.assign(globalThis, {
    fetch: async (url: string) => {
      decodedUrl = url;
      return { ok: true, arrayBuffer: () => new ArrayBuffer(8) };
    },
    Audio: class {
      constructor(readonly url: string) {}
      async play() { playing = this.url; }
      pause() { paused = true; }
      removeAttribute() {}
      load() {}
    },
  });
  context.decodeAudioData = () => Promise.reject(new Error('decoder unavailable'));
  try {
    console.warn = () => {};
    await show();
  } finally { console.warn = warn; }
  assert(decodedUrl.endsWith('.mp3') && decodedUrl === playing && voiceBusy());
  panel.hidden = true;
  changed();
  assert(paused && !voiceBusy());
  console.log('Caption ownership, interruptions, device startup, failed downloads, silent decodes and media recovery passed');
}
check().catch(e => { console.error(e); process.exitCode = 1; });
