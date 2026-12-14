"""Render the church choir. Run from the project root with NumPy, SciPy and ffmpeg.
The vocal harmonies are an artistic interpretation.
No recordings, soundfonts or other downloaded samples are used.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 24000
# Preserve the singers' original pitch variations and staggered breaths
# from the point where the choir was rendered in the first recording.
rng = np.random.default_rng(700)
rng.bit_generator.state = {
    'bit_generator': 'PCG64', 'has_uint32': 0, 'uinteger': 0,
    'state': {'state': 17477287813178232480536360670636605809,
              'inc': 37644305512240845085226798758789395289},
}
tau = 2 * np.pi
folder = Path('public/sound')
time = lambda seconds: np.arange(round(seconds * RATE)) / RATE
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)


def noise(t, cut):
    return sosfilt(butter(2, cut, fs=RATE, output='sos'), rng.normal(size=len(t)))


def envelope(t, start, end):
    return np.sin(1.5708 * np.minimum(1, t / start)) ** 2 * np.sin(
        1.5708 * np.minimum(1, (t[-1] - t) / end)) ** 2


def place(at, wave, pan):
    start = round(at * RATE)
    dest = mix[start:start + len(wave)]
    dest += wave[:len(dest), None] * np.sqrt([1 - pan, 1 + pan])


def choir(at, length, note, weight, vowel):
    # A small ensemble with staggered breathing, drifting pitch and vowel formants.
    t = time(length)
    for singer in range(5):
        f = hz(note) * 2 ** (rng.normal(0, 6) / 1200)
        drift = .003 * np.sin(tau * t * rng.uniform(.26, .49) + singer)
        drift += .0024 * np.sin(tau * t * rng.uniform(4.3, 5.2) + singer)
        phase = tau * f * np.cumsum(1 + drift - .016 * np.exp(-13*t)) / RATE
        voice = np.zeros(len(t))
        for k in range(1, int(4100/f)):
            strength = .36 / k
            for centre, width, gain in [(vowel, 108, .86), (1000, 190, .26), (2620, 245, .041)]:
                strength += gain * np.exp(-.5 * ((k*f-centre)/width)**2) / np.sqrt(k)
            voice += strength * np.sin(k * phase + rng.uniform(-.3, .3))
        voice += .042 * noise(t, 2700)
        voice *= envelope(t, min(1.1, length * .37), min(1.32, length * .39))
        place(at + rng.uniform(0, .17), voice * weight * .23, (singer-2) * .34)


def finish(name, seconds, decay, wet):
    # Render diffuse stereo reflections offline, never convolve on the phone.
    t = time(seconds)
    out = mix[:len(t)].copy()
    for ch in range(2):
        irt = time(decay)
        ir = noise(irt, 3700) * np.exp(-6.91 * irt / decay) * np.minimum(irt/.07,1)
        ir[:int(.033*RATE)] = 0
        ir /= np.linalg.norm(ir)
        out[:, ch] += wet * fftconvolve(mix.mean(axis=1), ir)[:len(t)]
    out = sosfilt(butter(2, 52, btype='highpass', fs=RATE, output='sos'), out, axis=0)
    out *= envelope(t, .035, 1.8)[:, None]
    out *= min(.84/np.abs(out).max(), .105/np.sqrt(np.mean(out**2)))
    print(name, 'rms', round(np.sqrt(np.mean(out**2)), 4), flush=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),'-ac','2',
                    '-i','pipe:0','-b:a','80k','-map_metadata','-1',str(folder / (name+'.mp3'))],
                   input=out.astype('<f4').tobytes(), check=True)
    mix.fill(0)


mix = np.zeros((16*RATE, 2))
choir(.01, 8.4, 50, .68, 382)
choir(.31, 5.4, 57, .52, 470)
choir(.87, 3.15, 62, .44, 603)
choir(2.98, 2.85, 64, .39, 554)
choir(4.85, 3.12, 65, .43, 594)
choir(5.05, 4.6, 53, .45, 428)
choir(6.87, 2.75, 64, .38, 516)
choir(8.02, 3.3, 57, .37, 417)
choir(8.71, 3.23, 62, .47, 478)
choir(8.44, 3.71, 50, .63, 365)
finish('vespers', 15, 4.7, 1.12)
