// Short mono loops, synthesised once at a lower sample rate. No decoder,
// asset downloads or per-bubble AudioNodes. Based on K. van den Doel,
// "Physically Based Models for Liquid Sounds" (ACM TAP, 2005).
const rate = 16000;
export function current(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(1, rate * 7, rate);
  const samples = buffer.getChannelData(0);
  // A low continuous wash with short, uneven swells of surface foam.
  let bass = 0, foam = 0, swell = 0, target = 0;
  for (let i = 0; i < samples.length; i++) {
    if (i % 1280 === 0) target = Math.random() ** 2;
    swell += (target - swell) * .0016;
    const white = Math.random() * 2 - 1;
    bass += .055 * (white - bass);
    foam += .54 * (white - foam);
    samples[i] = bass * .82 + foam * (.075 + .19 * swell);
  }
  // Clusters of damped, rising resonances as air escapes the current.
  // Wrap the tails into the first samples so the loop has no hard cut.
  // One small wavetable replaces nearly a million sine evaluations at entry.
  const sine = new Float32Array(2048);
  for (let i = 0; i < sine.length; i++) sine[i] = Math.sin(i * 2 * Math.PI / sine.length);
  for (let cluster = 0; cluster < 95; cluster++) {
    const at = Math.random() * samples.length;
    const strength = .025 + .12 * Math.random() ** 2;
    for (let j = 0; j < 13; j++) {
      const start = Math.floor(at + Math.random() * rate * .18);
      const hz = 340 + 2100 * Math.random() ** 2;
      const decay = Math.exp(-(65 + .055 * hz) / rate);
      let amp = strength * Math.random();
      const step = hz * sine.length / rate;
      for (let k = 0; k < 720 && amp > .0001; k++) {
        const phase = step * k * (1 + 5 * k / rate);
        samples[(start + k) % samples.length] += amp * sine[phase & 2047];
        amp *= decay;
      }
    }
  }
  return buffer;
}

// Uneven impulses excite the same two timber resonances as a joint slips.
// The gaps widen as the wood settles.
export function timber(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(1, rate * .6, rate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < rate * .46; i += Math.floor((65 + 480 * (i / (rate * .46)) ** 2) * (.7 + Math.random()))) {
    const a = (.18 + Math.random() * .45) * Math.sin(Math.PI * i / (rate * .46));
    for (let k = 0; k < 1000; k++) {
      const t = k / rate;
      samples[i + k] += a * Math.exp(-93 * t) *
        (Math.sin(t * 1130) + .39 * Math.sin(t * 2610) + .3 * (Math.random() - .5));
    }
  }
  return buffer;
}

// A short splash or scattered chips of stone. Each impact has a noise
// attack, with a brief rising bubble only when water hits a puddle.
export function impact(ctx: BaseAudioContext, drip: boolean) {
  const buffer = ctx.createBuffer(1, rate * .48, rate);
  const data = buffer.getChannelData(0);
  let at = 0;
  const count = drip ? 3 : 8;
  for (let n = 0; n < count; n++) {
    const strength = (n ? .13 + Math.random() * .18 : .68) * (1 - n / count);
    const bubble = drip ? (900 + Math.random() * 1200) * 2 * Math.PI : 0;
    let low = 0;
    for (let i = 0; i < 1280; i++) {
      const t = i / rate;
      const white = Math.random() * 2 - 1;
      low += (white - low) * .37;
      const splash = drip ? .58 * Math.sin(bubble * t * (1 + 6 * t)) : 0;
      data[at + i] += strength * (low + .22 * white + splash) * Math.exp(-t * (drip ? 105 : 83));
    }
    at += Math.floor(rate * (.008 + .038 * Math.random()));
  }
  return buffer;
}
