"""Ad vesperas, original wordless menu music for Beneventum 700 AD.

Run python tools/film-sound.py public/landing/music.m4a with numpy, scipy
and ffmpeg. A modal setting inspired by plainchant, not a liturgical edition.
All voices, strings and room reflections are generated offline.
"""
import subprocess
import sys
import numpy as np
from scipy import signal

SR = 32000
N = 64 * SR  # whole AAC frames
rng = np.random.default_rng(700)
tau = 2*np.pi
choir = np.zeros((2, N))
strings = np.zeros_like(choir)


def time(length):
    return np.arange(round(length*SR))/SR


def rise(t, start, end):
    return np.sin(np.clip((t-start)/(end-start), 0, 1)*np.pi/2)**2


def unit(x):
    return x / max(np.sqrt(np.mean(x*x)), 1e-10)


def noise(t, low, high):
    filt = signal.butter(2, [low, high], btype='bandpass', fs=SR, output='sos')
    return unit(signal.sosfilt(filt, rng.standard_normal(t.size)))


def add(track, at, sound, pan):
    start = round(at*SR) % N
    split = min(sound.size, N-start)
    gains = np.sqrt([[1-pan], [1+pan]])
    track[:, start:start+split] += gains*sound[:split]
    track[:, :sound.size-split] += gains*sound[split:]


# Just intervals above D. Lower-case letters indicate the upper octave.
ratios = {
    'g,': 2/3, 'a,': 3/4, 'C': 8/9, 'D': 1, 'E': 9/8,
    'F': 6/5, 'G': 4/3, 'A': 3/2, 'B': 5/3, 'c': 16/9, 'd': 2, 'e': 9/4, 'f': 12/5, 'g': 8/3, 'a': 3,
}


def hz(note):
    return 144 * ratios[note]


def slow(t, step):
    knots = np.arange(0, t[-1]+step, step)
    return np.interp(t, knots, rng.normal(size=len(knots)))


def phrase(at, notes, length, volume, count=4, pan=0, octave=1, open_vowel=.71):
    """Sing a whole breath on one continuous phase, with individual inflections."""
    for singer in range(count):
        duration = length + rng.uniform(-.13, .13)
        t = time(duration)
        pitch = np.full(t.size, np.log2(hz(notes[0][1])*octave))
        strength = np.ones_like(t)
        rounding = rise(t, .12, .78)
        for when, note in notes[1:]:
            onset = when + rng.normal(0, .048)
            shift = rise(t, onset-rng.uniform(.09, .18), onset+rng.uniform(.055, .13))
            pitch += (np.log2(hz(note)*octave)-pitch)*shift
            strength -= rng.uniform(.13, .32)*np.exp(-((t-onset)/.125)**2)
            rounding -= rng.uniform(.12, .52)*np.exp(-((t-onset+.05)/.21)**2)
        env = rise(t, 0, rng.uniform(.34, .82))*rise(t, duration, duration-rng.uniform(.59, 1.18))
        cents = rng.normal(0, 5) + 4*slow(t, .21) + 1.8*slow(t, .036)
        cents += (5 + 2.4*slow(t, .6))*np.sin(tau*rng.uniform(4.4, 5.6)*t + .6*slow(t, .25))
        cents -= 32*np.exp(-t/.11) + 17*np.exp((t-duration)/.26)
        freq = np.exp2(pitch + cents/1200)
        phase = np.cumsum(freq)*(tau/SR) + rng.uniform(0, tau)
        # Interpolate a rounded vowel toward a more open one as the breath swells.
        tract = rng.uniform(.95, 1.05) * (1.14 if octave == 2 else 1)
        opened = np.clip(open_vowel*env*rounding + .14*slow(t, .82), 0, 1)
        f1, f2 = (310+308*opened)*tract, (795+300*opened)*tract
        wave = np.zeros_like(t)
        for n in range(1, min(29, int(3800/freq.min())+1)):
            f = n*freq
            amp = (.62 + 2.45*np.exp(-((f-f1)/143)**2) + 3.45*np.exp(-((f-f2)/177)**2)
                   + 2.3*np.exp(-((f-2540*tract)/333)**2))/n**1.72
            wave += amp*np.sin(n*phase + .16*np.sin(n*1.9))
        # Smooth changes in energy when a partial passes a formant.
        power = signal.sosfiltfilt(signal.butter(1, 6, fs=SR, output='sos'), wave*wave)
        wave /= np.sqrt(.075+np.maximum(0, power))
        air = noise(t, 560, 3250) * (.036+.06*(1-env))
        wave = (wave+air)*strength*(1+.07*slow(t, .4))*env
        add(choir, at+rng.uniform(-.09,.09), wave*volume/np.sqrt(count),
            pan + .83*((singer+.5)/count-.5))


# Cantor and responses. Gaps for the resonance of the room to finish each line.
phrase(.65, [(0,'D'), (1.52,'F'), (2.68,'G'), (3.4,'A'), (5.16,'G'), (5.85,'F')], 7.72, .87)
phrase(9.14, [(0,'G'), (1.18,'F'), (2.19,'E'), (3.4,'F'), (4.11,'E'), (4.89,'D')], 7.36, .86)
phrase(18.64, [(0,'F'), (1.39,'G'), (2.19,'A'), (4.07,'c'), (4.88,'A')], 6.72, .78)
phrase(26.63, [(0,'G'), (1.31,'F'), (2.2,'G'), (2.91,'E'), (3.94,'D')], 6.37, .82)
phrase(35.07, [(0,'D'), (1.83,'F'), (3.15,'G'), (4.84,'F')], 6.72, .45, 3, .15, 2, .28)
phrase(42.32, [(0,'E'), (1.35,'D'), (2.22,'C'), (3.32,'D')], 6.73, .39, 3, .15, 2, .31)
phrase(48.38, [(0,'D'), (1.38,'E'), (2.07,'F'), (2.94,'G'), (4.41,'A'), (6.28,'G')], 7.81, .77)
phrase(56.87, [(0,'F'), (1.48,'E'), (2.05,'F'), (2.72,'E'), (3.62,'D')], 6.65, .72)

# A distant upper voice joins only at the ends of the long phrases.
phrase(3.35, [(0,'D'), (2.53,'C')], 4.93, .26, 3, .24, 2, .22)
phrase(12.05, [(0,'C'), (1.86,'D')], 5.29, .25, 3, .22, 2, .18)
phrase(19.73, [(0,'F'), (2.90,'E'), (3.70,'D')], 6.46, .22, 3, .22, 2, .29)
phrase(30.36, [(0,'D')], 4.47, .28, 3, .24, 2, .25)
phrase(52.68, [(0,'D'), (1.96,'C')], 4.45, .29, 3, .23, 2, .22)
phrase(58.60, [(0,'C'), (1.80,'D')], 4.92, .23, 3, .22, 2, .23)

# Quiet lower voices, entering and falling away individually.
for at, length, note, level in [
    (-1.6, 8.3, 'D', .42), (3.32, 5.27, 'a,', .43), (8.4, 5.35, 'C', .44),
    (12.36, 5.48, 'D', .54), (17.59, 7.85, 'D', .47), (21.05, 5.77, 'a,', .31),
    (25.62, 4.77, 'C', .41), (29.95, 7.96, 'D', .48), (35.85, 6.52, 'a,', .4),
    (38.57, 6.57, 'C', .47), (44.88, 6.74, 'D', .51), (49.62, 5.32, 'D', .38),
    (52.19, 5.35, 'a,', .38), (55.08, 4.07, 'C', .37), (59.22, 5.53, 'D', .44)
]:
    phrase(at, [(0,note)], length, level*.54, 4, -.10, 1, .27)


def lyre(at, note, volume, pan):
    t = time(6)
    pitch = hz(note)*rng.uniform(.998, 1.002)
    point = rng.uniform(.17,.28)
    wave = np.zeros_like(t)
    for n in range(1, 13):
        f = pitch*n*np.sqrt(1+.000036*n*n)
        amp = np.sin(np.pi*n*point)/n**1.42
        wave += amp*np.cos(tau*f*t + .055*n)*np.exp(-t*(.96+.26*n+.053*n*n))
    wave += .011*noise(t, 480, 2120)*np.exp(-t*52)
    wave *= rise(t, 0, .007)*rise(t, 6, 4)
    add(strings, at, wave*volume, pan)


for at, note, volume in [
    (.32, 'D', .78), (1.04,'A',.53), (2.03,'d',.48), (3.41,'f',.34), (6.91,'F',.64), (7.55,'d',.54),
    (8.45,'c',.48), (12.12,'a,',.67), (15.46,'D',.94), (15.97,'A',.62),
    (16.88,'F',.54), (18.2,'G',.42), (23.19,'A',.62), (25.29,'C',.71),
    (26.11,'G',.48), (30.49,'D',.74), (31.46,'A',.53), (33.09,'d',.53),
    (34.04,'A',.45), (37.9,'D',.69), (41.39,'C',.82), (42.12,'G',.57),
    (46.65,'D',.9), (47.16,'F',.51), (48.19,'A',.55), (53.16,'D',.68),
    (55.58,'G',.6), (56.3,'C',.51), (60.56,'D',.65), (61.51,'A',.44),
    (7.94,'f',.33), (9.94,'G',.42), (14.33,'d',.49), (17.44,'c',.4),
    (21.16,'f',.39), (22.81,'e',.31), (24.3,'d',.32), (27.07,'c',.38),
    (31.99,'f',.39), (34.68,'d',.33), (39.27,'G',.48), (43.8,'c',.31),
    (46.14,'d',.38), (51.46,'d',.45), (54.65,'g',.29), (56.24,'f',.32),
    (58.54,'A',.34), (59.22,'e',.29), (60.79,'d',.42)
]:
    lyre(at, note, volume, rng.uniform(-.43, .43))


def room(track, wet):
    # Circular convolution preserves the previous phrase's decay across the loop.
    out = track.copy()
    t = time(6)
    for i in range(2):
        impulse = np.zeros_like(t)
        for lo, hi, decay, level in [(80, 460, 4.9, .88), (460, 1550, 4.2, 1), (1550, 6500, 2.8, .64)]:
            impulse += noise(t, lo, hi)*np.exp(-6.91*t/decay)*level*np.sqrt(hi-lo)
        impulse *= rise(t, .031, .105)
        impulse /= np.linalg.norm(impulse)
        for delay, gain in [(.028,.23),(.047,.19),(.072,.14),(.097,.10)]:
            impulse[round(SR*delay*rng.uniform(.89,1.11))] += gain
        source = .66*track[i] + .34*track[1-i]
        out[i] += wet*np.fft.irfft(np.fft.rfft(source)*np.fft.rfft(impulse, N))
    return out


mix = room(choir, .72) + room(strings, .43)*2.62
filtered = signal.sosfilt(signal.butter(2, [82, 5300], btype='bandpass', fs=SR, output='sos'),
                          np.pad(mix, ((0,0),(SR,0)), mode='wrap'), axis=-1)[:, SR:]
pcm = .70*np.tanh(unit(filtered)*.045/.70)
# Let the last and first samples approach zero even on players that re-prime AAC.
edge = rise(time(.012), 0, .012)
pcm[:, :len(edge)] *= edge
pcm[:, -len(edge):] *= edge[::-1]
subprocess.run([
    'ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR),
    '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '88k', '-movflags', '+faststart',
    '-metadata', 'title=Ad vesperas', '-metadata', 'album=Beneventum 700 AD', sys.argv[1]
], input=pcm.T.astype('<f4').tobytes(), check=True)
