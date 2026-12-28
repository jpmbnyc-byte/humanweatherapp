"""Sets the forty-eight readings over the app's own pad. See READINGS.md for where they come from.

RECORDINGS=folder of chapter files (mat5.wav and so on) python3 music/commands.py [numbers]
Writes public/commands/NN.mp3, and times.json with the second each word starts.
"""
import sys, os, re, json, subprocess
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import compose as M
SR, SRC = M.SR, os.environ.get('RECORDINGS', '.')
CH = {'shore': (50,[0,7,14,16]), 'hill': (53,[0,7,11,16]), 'towns': (48,[0,7,14,15]), 'lake': (45,[0,7,12,15]), 'north': (46,[0,7,14,16]), 'road': (50,[0,7,10,15]), 'temple': (43,[0,7,12,16]), 'olives': (45,[0,7,10,15]), 'upper': (48,[0,7,11,16]), 'mountain': (51,[0,7,14,16])}
LEAD, JOIN, TAIL = .3, .7, 6  # the voice answers the tap, and the last note takes its time
GAIN = {44: 1.32, 47: .92}  # these two sat apart from the rest on the meter
LOW = butter(2, 75, 'highpass', fs=SR, output='sos')
def make(c, k, out):
    a = sf.read(f"{SRC}/{k['from']}.wav", dtype='float32')[0]; t, bits, w = LEAD, [], []
    for q in k['cuts']:
        b = a[int(q['in']*SR):int(q['out']*SR)].copy(); f, g = int(.04*SR), int(.12*SR)
        b[:f] *= np.linspace(0, 1, f); b[-g:] *= np.linspace(1, 0, g)**2; bits.append((t, b))
        w += [round(max(t, t + x - q['in']), 2) for x in q['words']]; end = t + q['end'] - q['in']; t += len(b)/SR + JOIN
    n = int((t - JOIN + TAIL)*SR); v = np.zeros(n, np.float32)
    for s, b in bits: i = int(s*SR); v[i:i+len(b)] += b
    v = sosfilt(LOW, v).astype(np.float32); v *= .16/np.sqrt(np.mean(v[np.abs(v) > .02]**2))*GAIN.get(c['n'], 1)
    rng = np.random.default_rng(c['n']); v = v + fftconvolve(v, M.ir(rng, 2.2, 3000).mean(1))[:n].astype(np.float32)*.09
    base, ch = CH[c['at']]; bed = M.pad([base+x for x in ch]+[base+24], n/SR-4.2, rng, 760, 2.4, 4.0).mean(1); bed = np.pad(bed, (0, max(0, n-len(bed))))[:n]
    x = v + bed/np.sqrt(np.mean(bed**2))*.019; top = .7; o = np.abs(x) > top
    x[o] = np.sign(x[o])*(top + (.95-top)*np.tanh((np.abs(x[o])-top)/(.95-top)))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a','64k','-metadata','artist='+k['by'],'-metadata','album=Human Weather','-metadata','title='+c['name'],out], input=x.astype(np.float32).tobytes(), check=True)
    return {'w': w, 'end': round(end, 2)}
if __name__ == '__main__':
    cuts = json.load(open(HERE + '/cuts.json')); d = HERE + '/../public/commands'; T = {}
    code = "import('%s/../src/sky/commandsdata.js').then(m => console.log(JSON.stringify(m.COMMANDS)))" % HERE
    cs = json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)
    by = {'mat': 'Michael Packard', 'luk': 'Fr. Richard Zeile', 'jhn': 'Simon Wainwright'}; pick = [int(a) for a in sys.argv[1:]]
    for c in cs:
        if pick and c['n'] not in pick: continue
        T[c['n']] = make(c, {**cuts[str(c['n'])], 'by': by[c['book']]}, f"{d}/{c['n']:02d}.mp3")
    json.dump(T, open(os.environ.get('TIMES', 'times.json'), 'w')); print(len(T), 'made')
