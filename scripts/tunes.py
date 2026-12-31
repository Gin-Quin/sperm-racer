# Prepares the story, Eggs and circuits from the original recordings: python scripts/tunes.py <folder of .wav files> <output folder>
# Needs numpy, scipy and ffmpeg (FFMPEG=path if it is not installed). Prints the seconds to copy into the soundtrack, REEL in src/beat.ts and the music tests.
# In the recording: `head` silence to cut; `at` strong beats to leap to (shell, first layer, second layer); `loop` the bars that come round again, a whole number of them;
# `pre` how much of the sound before the loop is faded in before its end, so that the seam falls on a strong beat; `end` and `stop` the last chords.
import json, os, re, subprocess, sys, unicodedata, warnings
import numpy as np, scipy.io.wavfile as wav
from scipy.interpolate import CubicSpline
from scipy.signal import resample_poly
warnings.filterwarnings('ignore'); FF = os.environ.get('FFMPEG', 'ffmpeg'); src, dst = sys.argv[1:3]
TUNES = {
    # Story races. The first play starts at zero. A slow racer gets the loop without replaying the opening.
    'the-beanstalk-sprint': dict(head=0, at=[0], loop=[19.075, 60.870], pre=.12),
    'jelly-jump-racers': dict(head=0, at=[0], loop=[6.235, 75.915], pre=.15),
    'the-grand-chase': dict(head=.14, at=[.14, 26.095, 78.30], loop=[62.455, 136.85], pre=.10),
    'orital-velocity': dict(to='orbital-velocity', head=.06, at=[.06], loop=[65.42, 124.005], pre=.12),
    'phagocytosis-protocol': dict(head=.07, at=[.07, 26.31, 80.195], loop=[61.29, 115.78], pre=.10),
    'runaway-furnace': dict(head=.02, at=[14.295, 64.005, 106.835], loop=[105.09, 146.275], pre=.10),
    'infinite-mirror-madness': dict(head=0, at=[0], loop=[63.22, 126.46], pre=.09),
    'furnace-finish-line': dict(head=.12, at=[.12, 125.43], loop=[108.64, 154.80], pre=.10),
    'flying-toward-the-light': dict(head=.10, at=[.10, 116.06], loop=[131.805, 167.725], pre=.14),
    '1996-seaside-racer-2': dict(head=.15, at=[.15], loop=[17.65, 105.89], pre=.08),
    # Story fights: keep the actual last chord away from the repeating section.
    'the-final-lap': dict(head=0, at=[6.075, 20.685, 44.075], loop=[38.96, 56.495], pre=.10, end=65.945, stop=68.96),
    'subway-station-master': dict(head=0, at=[5.785, 26.095, 45.26], loop=[43.54, 65.00], pre=.10, end=69.785, stop=74.4),
    'd-minor-final-boss': dict(head=0, at=[12.75, 24.255, 50.505], loop=[38.695, 56.415], pre=.12, end=62.305, stop=66.52),
    'final-boss': dict(head=0, at=[11.688, 18.09, 24.488], loop=[11.688, 30.888], pre=.10, end=32.478, stop=36.4),
    'angry-egg-chase': dict(head=.19, at=[6.37, 21.9, 34.412], loop=[21.93, 37.598], pre=.20, end=37.596, stop=39.5),
    'angry-egg-chase-2': dict(head=0, at=[5.247, 20.902, 31.331], loop=[20.902, 41.750], pre=.10, end=43.364, stop=44.5),
    'the-final-hour': dict(head=.07, at=[6.434, 18.744, 37.206], loop=[37.206, 55.665], pre=.20, end=60.275, stop=64.7),
    'the-final-hour-2': dict(head=.14, at=[7.045, 20.434, 27.055], loop=[20.434, 33.695], pre=.08, end=33.735, stop=39.74),
    # The circuits: `at` one strong beat per part of the track. `loop` is the finale, the last section of the recording: every part runs into it if nobody reaches the Egg before, and it comes round again until the player is through.
    # It stops where the last chord falls, so that `end` is the real ending of the tune. Played from the first rival on the shell, a finale lasts about as long as a fight: 20 to 30 seconds.
    'le-cirque-volant': dict(to='flying-circus', head=.09, at=[.11, 58.455], loop=[120.777, 139.977], pre=.10, end=139.977, stop=146.9),
    'speed-racer': dict(to='ring-road', head=.19, at=[.21, 85.118], loop=[132.522, 152.892], pre=.10, end=152.892, stop=157.0),
    "josiane's-hungry": dict(to='josiane', head=0, at=[6.857, 20.190, 80.190, 46.857, 53.523], loop=[96.857, 130.190], pre=.05, end=128.524, stop=131.2),
    "inside-josian's-mouth": dict(to='josiane-belly', head=0, at=[.177], loop=[.177, 26.657], pre=.05),
    'le-palais-des-glaces': dict(to='hall-of-mirrors', head=.19, at=[.22, 66.030, 88.040], loop=[118.727, 131.343], pre=.10, end=131.343, stop=135.3),
}
# The Drum Machine follows the clock of the race. The recording drifts from 127 to 130 beats a minute: it is stretched, by 1.5% at most, onto an exact 128, then cut into parts that each come round again, but for the first beats of some of them (`lead`): the last stretch runs into the finale that way. `end`, the last chords, is played once.
# `grid`: seconds of every eighth beat, from beat -32, measured on the kicks. `parts`: name, lead, then stretches of beats played one after the other.
DRUMS = dict(wav='la-boîte-à-rythmes', to='drum-machine', bpm=128, attack=.028, grid=[.5457, 4.3238, 8.1021, 11.8805, 15.6587, 19.4368, 23.2144, 26.9915, 30.7679, 34.5434, 38.3178, 42.0909, 45.8627, 49.633, 53.4015, 57.1683, 60.933, 64.6956, 68.4559, 72.2139, 75.9694, 79.7222, 83.4724, 87.2197, 90.9642, 94.7058, 98.4443, 102.1799, 105.9123, 109.6418, 113.3681, 117.0914, 120.8117, 124.529, 128.2434, 131.9551, 135.6641, 139.3705, 143.0745, 146.7763, 150.476, 154.174, 157.8704, 161.5655, 165.2647, 168.9639],
    parts=[('verse', 16, (-16, 32)), ('groove', 0, (32, 96)), ('silence', 0, (144, 160)), ('drop', 0, (160, 192), (224, 256)), ('home', 0, (96, 128)), ('last', 40, (224, 288), (296, 312)), ('end', 0, (324, 330))])
LOUD, PEAK, CROSS, OVER, GAP, IN = -14.6, -1.5, .07, .12, .05, .02  # as loud as the tunes of the worlds

def loudness(f):
    t = subprocess.run([FF, '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)[-1])

def save(sr, out, name):
    tmp, mp3 = os.path.join(dst, name + '.tmp.wav'), os.path.join(dst, name + '.mp3')
    wav.write(tmp, sr, out.astype(np.float32)); i, peak = loudness(tmp); wav.write(tmp, sr, (out * 10 ** (min(LOUD - i, PEAK - peak) / 20)).astype(np.float32))
    subprocess.run([FF, '-y', '-v', 'error', '-i', tmp, '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-q:a', '4', mp3], check=True); os.remove(tmp); return loudness(mp3)

files = {re.sub(r'\s+', '-', unicodedata.normalize('NFC', f[:-4]).strip().lower()): os.path.join(src, f) for f in os.listdir(src) if f.lower().endswith('.wav')}
for name, p in TUNES.items():
    if name not in files: print(name, 'not found'); continue
    sr, y = wav.read(files[name]); y = y.astype(np.float64) / 32768; n = lambda t: int(round(t * sr)); fade = lambda k, a=0., b=1.: np.linspace(a, b, k)[:, None]
    S, E = map(n, p['loop']); pre, x = n(p['pre']), n(CROSS); body = y[:E].copy(); q = fade(x, 0, np.pi / 2)
    body[E - pre - x:E - pre] = body[E - pre - x:E - pre] * np.cos(q) + y[S - pre - x:S - pre] * np.sin(q); body[E - pre:E] = y[S - pre:S]
    body = body[n(p['head']):]; body[:240] *= fade(240)
    over = y[S:S + n(OVER)] * fade(n(OVER), 1, 0) ** .5  # some decoders are a few milliseconds late: the loop goes on a little
    out = [body, over]
    if 'end' in p: end = y[n(p['end']) - n(IN):n(p['stop'])].copy(); end[:n(IN)] *= fade(n(IN)); end[-n(.35):] *= np.cos(fade(n(.35), 0, np.pi / 2)); out += [np.zeros((n(GAP), 2)), end]
    lufs = save(sr, np.concatenate(out), p.get('to', name)); at = lambda t: round(t - p['head'], 3); last = len(body) / sr
    print(p.get('to', name), json.dumps(dict(at=[at(t) for t in p['at']], loop=[at(p['loop'][0]), round(last, 3)], **({'end': round(last + OVER + GAP + IN, 3)} if 'end' in p else {}), loudness=lufs)))

if DRUMS['wav'] in files:
    p, UP, SIDE = DRUMS, 4, .06; sr, y = wav.read(files[p['wav']]); y = resample_poly(y.astype(np.float64) / 32768, UP, 1, axis=0); beat = 60 / p['bpm']; n = lambda t: int(round(t * sr)); where = CubicSpline(np.arange(len(p['grid'])) * 8 - 32, p['grid'])
    def cut(a, b):  # from beat a to beat b, plus a little on each side, at the exact tempo
        s = (where(a + np.arange(-n(SIDE), n((b - a) * beat) + n(SIDE)) / sr / beat) - p['attack']) * sr * UP; i = s.astype(int); f = (s - i)[:, None]; return y[i] * (1 - f) + y[i + 1] * f
    # A click to begin with: decoders do not all start at the same place, and the game measures where it falls.
    out, tab = np.zeros((n(.2), 2)), {}; out[n(.05):n(.05) + 96] = .5 * np.hanning(96)[:, None]; x, w = n(.012), n(SIDE)
    q = np.linspace(0, np.pi / 2, x)[:, None]; join = lambda u, v: np.concatenate([u[:-w - x], u[-w - x:-w] * np.cos(q) + v[w - x:w] * np.sin(q), v[w:]])  # the seam ends right on the beat
    for name, lead, *runs in p['parts']:
        whole = cut(*runs[0])
        for r in runs[1:]: whole = join(whole, cut(*r))
        if name == 'end': whole[-n(.15):] *= np.cos(np.linspace(0, np.pi / 2, n(.15)))[:, None]
        else: whole = join(whole, cut(runs[0][0] + lead, runs[0][0] + lead + 1)[:2 * w])  # it comes round again
        tab[name] = [round(len(out) / sr + SIDE + lead * beat, 4), sum(b - a for a, b in runs) - lead]; out = np.concatenate([out, whole])
    print(p['to'], json.dumps(dict(parts=tab, seconds=round(len(out) / sr, 3), loudness=save(sr, out, p['to']))))
