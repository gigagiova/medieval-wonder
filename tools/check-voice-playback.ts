// Exercise real caption keys while controlling the order of Web Audio callbacks.
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { encounters } from '../src/story/encounters';
import { connectVoice, hush, silenceScene, speakCaption, voiceBusy, voiceMouth } from '../src/story/sound';

async function check() {
  const episode = encounters[0].scenes.start;
  const lines = episode.lines.filter(l => l.actor !== undefined);
  const actor = { textContent: '' }, caption = { textContent: '' };
  const panel = {
    isConnected: true, hidden: false,
    querySelector: (s: string) => s === '.caption' ? caption : actor,
  };
  function show(i = 0, lang = 0) {
    const line = lines[i], who = episode.cast[line.actor!].name;
    actor.textContent = who[lang];
    caption.textContent = line.words[lang];
    return speakCaption(panel as unknown as HTMLElement, who[0], undefined, line.latin);
  }

  const map = { hidden: true }, hud = { inert: false };
  const doc = Object.assign(new EventTarget(), {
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
  let finishDecode!: () => void;
  const context = {
    currentTime: 0, state: 'running',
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
  await show();
  assert(!voiceBusy());
  assert.equal(started.length, count, 'unexpected fallback speech');
  console.log('Caption ownership, interruption, stale decode, language reuse and failure checks passed');
}
check().catch(e => { console.error(e); process.exitCode = 1; });
