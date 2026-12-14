import type { Acoustics } from './acoustics';
import { current, timber } from './ambient-buffers';

export class Soundscape {
  ctx = new AudioContext();
  private master = this.ctx.createGain();
  private river = this.ctx.createGain();
  private shore = this.ctx.createStereoPanner();
  private surface = this.ctx.createBiquadFilter();
  private flow = this.ctx.createBufferSource();
  private walls = this.ctx.createGain();
  private timber = timber(this.ctx);
  private creak = 0;
  private nextMix = 0;
  private hearth = this.ctx.createGain();
  private snap = 0;
  private wind = this.ctx.createGain();
  private chant = this.ctx.createGain();
  private wet = this.ctx.createGain();
  private dry = this.ctx.createBiquadFilter();
  private noise: AudioBuffer;
  private nextBell = 6;
  private nextBird = 3 + Math.random() * 6;

  constructor() {
    const c = this.ctx;
    this.master.gain.value = 0.8;
    this.dry.type = 'lowpass';
    this.dry.frequency.value = 18000;
    this.dry.connect(this.master);
    this.master.connect(c.destination);
    // Echo send.
    const delay = c.createDelay(2);
    delay.delayTime.value = 0.23;
    const fb = c.createGain();
    fb.gain.value = 0.55;
    const lp = c.createBiquadFilter();
    lp.frequency.value = 1500;
    this.wet.gain.value = 0;
    this.wet.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(this.master);

    // A short, dark reflection for nearby surfaces. Keep the long echo
    // for the crypt. Only local transients go into the early return.
    const early = c.createDelay(.06), dull = c.createBiquadFilter();
    early.delayTime.value = .032;
    dull.frequency.value = 1750;
    this.walls.gain.value = 0;
    this.walls.connect(early).connect(dull).connect(this.master);

    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) { b = 0.98 * b + 0.02 * (Math.random() * 2 - 1); d[i] = b * 6; }

    // Wind: brown noise through a wandering band-pass.
    const src = c.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 400; bp.Q.value = 0.7;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = c.createGain(); lfoG.gain.value = 250;
    lfo.connect(lfoG); lfoG.connect(bp.frequency); lfo.start();
    src.connect(bp); bp.connect(this.wind); this.wind.connect(this.dry);
    this.wind.gain.value = 0;
    src.start();

    // Open the high end only at the bank. Let the pace drift independently
    // of the wind so ripples come and go against the underlying wash.
    this.flow.buffer = current(c);
    this.flow.loop = true;
    this.river.gain.value = 0;
    this.flow.connect(this.surface).connect(this.shore).connect(this.river).connect(this.dry);
    this.flow.start();

    const fire = c.createBufferSource(), band = c.createBiquadFilter();
    fire.buffer = this.noise;
    fire.loop = true;
    band.type = 'bandpass'; band.frequency.value = 218; band.Q.value = .55;
    this.hearth.gain.value = 0;
    fire.connect(band).connect(this.hearth).connect(this.dry);
    fire.start(0, .57);
    // Chant: an open fifth with slow vowel-like formant sweeps.
    const form = c.createBiquadFilter();
    form.type = 'bandpass'; form.frequency.value = 700; form.Q.value = 3;
    const fl = c.createOscillator(); fl.frequency.value = 0.11;
    const flg = c.createGain(); flg.gain.value = 300;
    fl.connect(flg); flg.connect(form.frequency); fl.start();
    for (const [f, g] of [[98, 0.5], [147, 0.35], [196, 0.25], [98.6, 0.3]]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const og = c.createGain(); og.gain.value = g;
      o.connect(og); og.connect(form); o.start();
    }
    form.connect(this.chant);
    this.chant.gain.value = 0;
    this.chant.connect(this.dry);
    this.chant.connect(this.wet);
  }

  bell(gain: number) {
    const c = this.ctx, t = c.currentTime;
    for (const [r, a, dec] of [[1, 0.5, 7], [2.0, 0.25, 4], [2.4, 0.2, 3], [3.0, 0.12, 2.5], [4.2, 0.08, 1.6], [0.5, 0.3, 9]]) {
      const o = c.createOscillator(); o.frequency.value = 220 * r;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a * gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g); g.connect(this.dry); g.connect(this.wet);
      o.start(t); o.stop(t + dec);
    }
  }

  // Occasional distant, descending bird calls in open air. The oscillator
  // and panner live only for the phrase, with silence between groups.
  private call(t: number) {
    const c = this.ctx, voice = c.createOscillator(), gain = c.createGain(), side = c.createStereoPanner();
    side.pan.value = Math.random() * 1.6 - .8;
    voice.connect(gain).connect(side).connect(this.dry);
    const base = 2150 + Math.random() * 750;
    const notes = 2 + Math.floor(Math.random() * 3);
    gain.gain.value = 0;
    voice.start(t);
    for (let i = 0; i < notes; i++) {
      const hz = base * (.84 + Math.random() * .33);
      const duration = .065 + Math.random() * .085;
      voice.frequency.setValueAtTime(hz, t);
      voice.frequency.exponentialRampToValueAtTime(hz * 1.14, t + .026);
      voice.frequency.exponentialRampToValueAtTime(hz * .74, t + duration);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(.005 + .006 * Math.random(), t + .018);
      gain.gain.exponentialRampToValueAtTime(.00001, t + duration);
      t += duration + .04 + Math.random() * .15;
    }
    voice.stop(t);
  }

  step(run: boolean, under: boolean) {
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = under ? 900 : 600 + Math.random() * 300;
    const g = c.createGain();
    const v = (run ? 0.5 : 0.3) * (0.8 + Math.random() * 0.4);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(f); f.connect(g); g.connect(this.dry); g.connect(this.wet);
    g.connect(this.walls);
    s.start(t, Math.random() * 3, 0.15);
  }

  update(dt: number, under: number, distChurch: number, place: Pick<Acoustics, 'river' | 'pan' | 'room'>, heat: number) {
    const c = this.ctx, t = c.currentTime;
    // Smooth in audio time. Avoid queuing six or more events per frame.
    if (t >= this.nextMix) {
      this.nextMix = t + .1;
      const { river, pan, room } = place;
      const outside = (1 - under) * (1 - .88 * room);
      const gust = .5 + .3 * Math.sin(.37 * t) + .2 * Math.sin(.91 * t + 1.1);
      const wind = (.045 + .135 * gust * gust) * (1 - .68 * river);
      this.wind.gain.setTargetAtTime(.012 + wind * outside, t, .45);
      this.river.gain.setTargetAtTime(.47 * river * outside, t, .32);
      if (river > 0) {
        this.shore.pan.setTargetAtTime(pan, t, .12);
        this.surface.frequency.setTargetAtTime(620 + 5350 * river * river, t, .3);
        this.flow.playbackRate.setTargetAtTime(.94 + .095 * Math.sin(.53 * t), t, .6);
      }
      this.hearth.gain.setTargetAtTime(.21 * heat, t, .18);
      const chant = .058 * Math.max(0, 1 - distChurch / 55);
      this.chant.gain.setTargetAtTime(chant * (1 - under * .6), t, .45);
      this.walls.gain.setTargetAtTime(room * .49 * (1 - under), t, .18);
      this.wet.gain.setTargetAtTime(under * .6, t, .4);
      this.dry.frequency.setTargetAtTime(2500 + (1 - under) * (15500 - 12100 * room), t, .18);

      if (t >= this.nextBird) {
        if (outside > .8 && river < .65) this.call(t);
        this.nextBird = t + 16 + Math.random() * 27;
      }
      if (room < .55 || under > .15) this.creak = t + 2.5;
      else if (t >= this.creak) {
        const wood = c.createBufferSource(), gain = c.createGain();
        wood.buffer = this.timber;
        wood.playbackRate.value = .69 + Math.random() * .51;
        gain.gain.value = room * (.065 + Math.random() * .06);
        wood.connect(gain).connect(this.dry);
        gain.connect(this.walls);
        wood.start(t);
        this.creak = t + 9 + Math.random() * 16;
      }
    }
    if(heat>.06 && t>this.snap) {
      // A rapid initial fracture followed by a short, dull tail.
      const spark=c.createBufferSource(), g=c.createGain(), filter=c.createBiquadFilter();
      filter.type='highpass'; filter.frequency.value=780+Math.random()*2700;
      spark.buffer=this.noise; spark.playbackRate.value=.8+Math.random()*.7;
      g.gain.setValueAtTime(.44*heat,t);
      g.gain.exponentialRampToValueAtTime(.001,t+.024+.09*Math.random());
      spark.connect(filter);filter.connect(g);g.connect(this.dry);g.connect(this.walls);
      spark.start(t,Math.random()*3,.13);
      this.snap=t+.03+Math.random()**2*.71;
    }
    this.nextBell -= dt;
    if (this.nextBell < 0) {
      this.nextBell = 45 + Math.random() * 30;
      let n = 0;
      const toll = () => { this.bell(0.12 * (1 - under * 0.7)); if (++n < 3) setTimeout(toll, 2600); };
      toll();
    }
  }
}
