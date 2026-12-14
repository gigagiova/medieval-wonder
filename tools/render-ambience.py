"""Render the original location score. Run from the project root with NumPy, SciPy and ffmpeg.
The piano is non-diegetic. The vocal harmonies are an artistic interpretation.
No recordings, soundfonts or other downloaded samples are used.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 24000
rng = np.random.default_rng(700)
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


def piano(at, note, volume, pan=0, reverse=False):
    # Paired strings with inharmonic upper partials, soundboard and felt attack.
    t = time(6.8)
    f = hz(note)
    tone = np.zeros(len(t))
    for k, weight in enumerate([1, .66, .37, .19, .17, .09, .052, .035, .02, .012], 1):
        freq = k * f * np.sqrt(1 + .00019 * k * k)
        phase = tau * freq * t
        strings = .56 * np.sin(phase) + .44 * np.sin(phase * 1.00094 + .15)
        fall = .44 + k * .14 + f * .0007
        tone += weight * strings * (.68 * np.exp(-fall * t) + .32 * np.exp(-fall * .48 * t))
    tone += noise(t, 3600) * np.exp(-70 * t) * .16 + noise(t, 330) * np.exp(-22 * t) * .35
    tone *= envelope(t, .005, .85)
    place(at, (tone[::-1] if reverse else tone) * volume, pan)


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


def bow(at, length, pitch, interval, volume, pan):
    # Uneven glass-like resonances. Partial pairs beat as the note bends.
    t = time(length)
    f = hz(pitch) * 2 ** ((interval * (t/length)**2 + .035*np.sin(t*4.7))/12)
    phase = tau * np.cumsum(f) / RATE
    wave = np.zeros(len(t))
    for ratio, amp in [(1,1), (1.012,.53), (2.001,.56), (3.035,.17), (5.47,.13), (8.01,.06)]:
        wave += amp * np.sin(phase*ratio + rng.uniform(0,tau))
    wave *= .78 + .22 * np.sin(t*2.3) + .19 * noise(t, 25)
    place(at, wave * volume * envelope(t, length*.36, length*.55), pan)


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
# A shared D–A motif in five different spaces.
for event in [(.11,50,.54,-.22),(.22,57,.31,.17),(.87,65,.36,.1),(2.63,64,.38,-.14),
              (4.73,57,.34,-.24),(4.85,62,.46,.23),(6.1,69,.13,.37)]:
    piano(*event)
finish('threshold', 11, 3.4, .56)

for event in [(.09,62,.4,-.32),(.71,69,.33,.32),(1.83,76,.24,.1),(3.77,74,.34,-.14),
              (4.12,57,.27,-.28),(6.21,65,.24,.18),(7.02,64,.22,.38)]:
    piano(*event)
bow(.02, 9, 50, 0, .047, -.2)
finish('crossing', 12, 4.1, .74)

bow(.05, 10.4, 38, -.52, .32, -.15)
bow(.23, 7.8, 57, .33, .105, .43)
bow(2.6, 7.2, 63, -1.3, .073, -.47)
piano(.2, 74, .17, .24, True)
piano(1.35, 50, .65, -.24)
piano(3.51, 75, .23, -.5)
piano(7.02, 62, .33, .18)
finish('vestiges', 13, 5.1, .88)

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

bow(.02, 8.7, 33, -.9, .35, .12)
bow(.21, 9.3, 46, -1, .19, -.32)
choir(1.7, 5.5, 57, .25, 364)
piano(.33, 51, .37, -.2, True)
piano(2.6, 81, .14, .55)
piano(6.99, 38, .55, -.16)
finish('below', 13, 5.7, .96)
