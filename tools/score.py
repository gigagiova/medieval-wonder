"""Original Iron Crown cues. Bake the resonances and reflections offline for phones.
Requires numpy, scipy and ffmpeg. No external recordings or sample libraries.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

out = Path(__file__).resolve().parents[1] / "public/sound"
out.mkdir(exist_ok=True)
rng = np.random.default_rng(700)
rate = 32000
pi = np.pi


def time(duration):
    return np.arange(round(duration * rate)) / rate


def noise(t, low, high):
    sound = sosfilt(butter(2, [low, high], fs=rate, btype="band", output="sos"), rng.normal(size=t.size))
    return sound / sound.std()


def rub(length, lo, hi):
    t = time(length)
    return noise(t, lo, hi) * np.sin(pi*t/length)**1.6 * (1+.46*noise(t, 12, 35))


def ring(hz, duration, modes, fall, attack=.004):
    t = time(duration)
    signal = sum(a*np.sin(2*pi*hz*r*t)*np.exp(-fall*t*r**.55) for r, a in modes)
    return signal * (1-np.exp(-t/attack))


def breath(hz, length):
    t = time(length)
    env = np.sin(pi*t/length)**.92
    vibrato = .0037*np.sin(2*pi*4.85*t+.5*np.sin(12*t)) + .002*noise(t, .6, 4)
    phase = 2*pi*hz*np.cumsum(1+vibrato-.035*np.exp(-t*13))/rate
    tone = sum(np.sin(n*phase + .1*n)*np.exp(-.095*n) / n**.84 for n in range(1,21))
    return env*(tone*(1+.025*noise(t,3,13)) + .018*noise(t,650,3200))


def bake(name, parts, space=.65):
    size = max(round(delay*rate)+len(src) for delay, src in parts)
    track = np.zeros(size)
    for delay, src in parts:
        i = round(delay*rate)
        track[i:i+len(src)] += src
    t = time(space)
    tail = noise(t, 150, 4500)*np.exp(-6.8*t/space)
    tail[:int(.019*rate)] = 0
    tail *= .37/np.linalg.norm(tail)
    for ms, amp in [(0,1),(31,.21),(54,-.12),(87,.1)]:
        tail[round(ms*.001*rate)] += amp
    track = fftconvolve(track,tail)
    track = .79*track/max(abs(track))
    track[-1600:] *= np.linspace(1,0,1600)
    subprocess.run(["ffmpeg","-nostdin","-y","-loglevel","error","-f","f32le","-ar",str(rate),
                    "-ac","1","-i","pipe:0","-b:a","80k",str(out/(name+".mp3"))],
                   input=track.astype('<f4').tobytes(),check=True)


bronze = [(1,1),(1.48,.3),(2.04,.56),(2.69,.25),(3.97,.12),(5.1,.09)]
wire = [(1,.8),(2.006,.34),(3.023,.27),(4.04,.15),(6.12,.08)]
bake("wick",[(0,.25*rub(.75,180,920)),(.18,ring(948,.38,bronze,15)),
             (.32,.32*ring(1174,.46,bronze,11)),(.48,.09*rub(.64,2000,5200))],1.4)
bake("vellum",[(0,.3*rub(.35,420,2600)),(.18,.19*rub(.27,1200,4400)),
               (.29,ring(193,.23,wire,24)),(.33,.36*rub(.6,180,1470))])
bake("scratch",[(i,.3*rub(length,1350,5300)) for i,length in [(0,.17),(.24,.1),(.38,.25),(.71,.16)]]
     +[(.9,ring(352,.22,wire,26))])
bake("silver",[(0,ring(1676,.46,bronze,8)),(.08,.6*ring(2301,.38,bronze,14)),
               (.27,ring(1470,.88,bronze,6)),(.3,.25*ring(290,.36,wire,22))])
bake("toll",[(0,ring(146.83,6,bronze,.94)),(.04,.55*ring(73.6,6,bronze,.85)),
             (.07,.19*ring(147.61,6,bronze,.82))],2.5)
bake("seal",[(0,ring(110,3.2,wire,1.67)),(.09,.43*ring(220.53,2,wire,2.6)),
             (.31,.45*breath(146.83,3.9)),(.65,.23*breath(155.56,2.45)),(1.49,.31*breath(73.42,3.2))],2.1)
bake("oath",[(0,.52*breath(146.83,5.12)),(.29,ring(220,4,wire,1.3)),
             (.93,.54*ring(293.66,4,wire,1.5)),(1.35,.31*breath(220,3.2))],2.3)
