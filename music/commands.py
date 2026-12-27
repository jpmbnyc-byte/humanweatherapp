"""Reads the forty-eight commands aloud. Voice: Kokoro 82M (Apache 2.0). Bed: the app's own pad."""
import sys, os, re, json, subprocess
import numpy as np
from scipy.signal import fftconvolve, resample_poly
sys.path.insert(0, os.path.dirname(__file__))
import compose as M
from kokoro_onnx import Kokoro
VOICE, SPEED, SR = os.environ.get('VOICE', 'bm_george'), .84, M.SR
K = Kokoro(os.environ['KOKORO'] + '/kokoro-v1.0.onnx', os.environ['KOKORO'] + '/voices-v1.0.bin')
CH = {'shore': (50,[0,7,14,16]), 'hill': (53,[0,7,11,16]), 'towns': (48,[0,7,14,15]), 'lake': (45,[0,7,12,15]), 'north': (46,[0,7,14,16]), 'road': (50,[0,7,10,15]), 'temple': (43,[0,7,12,16]), 'olives': (45,[0,7,10,15]), 'upper': (48,[0,7,11,16]), 'mountain': (51,[0,7,14,16])}
def say(t):
    a, sr = K.create(t.replace('’', "'"), voice=VOICE, speed=SPEED, lang='en-gb' if VOICE[0] == 'b' else 'en-us')
    a = resample_poly(a, 147, 80).astype(np.float32); on = np.where(np.abs(a) > .012)[0]
    return a[max(0, on[0]-900):on[-1]+2200]
def make(c, out):
    parts = [c['name'] + '.'] + [p.strip() for p in re.split(r'(?<=[;:.?!…])\s*', c['verse'].replace('…', '… ')) if p.strip()]
    t, marks, bits = .3, [], []  # the voice answers the tap
    for i, p in enumerate(parts):
        a = say(p.replace('…', '.')); bits.append((t, a)); marks.append([p, round(t, 2), round(t + len(a)/SR, 2)])
        t += len(a)/SR + (1.15 if i == 0 else .75 if p[-1] in '.?!…' else .42)
    n = int((t + 6) * SR); v = np.zeros(n, np.float32)
    for s, a in bits: i = int(s*SR); v[i:i+len(a)] += a
    rng = np.random.default_rng(c['n']); r = M.ir(rng, 2.2, 3000).mean(1); v = v/np.sqrt(np.mean(v[np.abs(v) > .02]**2))*.13
    v = v + fftconvolve(v, r)[:n].astype(np.float32)*.16
    base, ch = CH[c['at']]; bed = M.pad([base+x for x in ch]+[base+24], n/SR-4.2, rng, 760, 2.4, 4.0).mean(1); bed = np.pad(bed, (0, max(0, n-len(bed))))[:n]
    x = v + bed/np.sqrt(np.mean(bed**2))*.016; x *= min(1, .86/np.abs(x).max())
    p = subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a','64k','-metadata','artist=Human Weather','-metadata','title='+c['name'],out], input=x.astype(np.float32).tobytes())
    return marks, round(n/SR, 2)
if __name__ == '__main__':
    cs = json.load(open(os.environ['COMMANDS'])); d = 'public/commands'; os.makedirs(d, exist_ok=True); T = {}
    pick = [int(a) for a in sys.argv[1:]]
    for c in cs:
        if pick and c['n'] not in pick: continue
        T[c['n']] = make(c, f"{d}/{c['n']:02d}.mp3"); print(c['n'], T[c['n']][1], flush=True)
    json.dump(T, open(os.environ.get('TIMES', 'times.json'), 'w'))
