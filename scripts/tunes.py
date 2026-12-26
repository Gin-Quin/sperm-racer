# Prepares the tunes of the Eggs from the original recordings: python scripts/tunes.py <folder of .wav files> <output folder>
# Needs numpy, scipy and ffmpeg (FFMPEG=path if it is not installed). Prints the seconds to copy into SCORES, src/audio.ts, and into scripts/music.mjs.
# In the recording: `head` silence to cut; `at` strong beats to leap to (shell, first layer, second layer); `loop` the bars that come round again, a whole number of them;
# `pre` how much of the sound before the loop is faded in before its end, so that the seam falls on a strong beat; `end` and `stop` the last chords.
import json, os, re, subprocess, sys, warnings
import numpy as np, scipy.io.wavfile as wav
warnings.filterwarnings('ignore'); FF = os.environ.get('FFMPEG', 'ffmpeg'); src, dst = sys.argv[1:3]
TUNES = {
    'final-boss': dict(head=0, at=[11.688, 18.09, 24.488], loop=[11.688, 30.888], pre=.10, end=32.478, stop=36.4),
    'angry-egg-chase': dict(head=.19, at=[6.37, 21.9, 34.412], loop=[21.93, 37.598], pre=.20, end=37.596, stop=39.5),
    'angry-egg-chase-2': dict(head=0, at=[5.247, 20.902, 31.331], loop=[20.902, 41.750], pre=.10, end=43.364, stop=44.5),
    'the-final-hour': dict(head=.07, at=[6.434, 18.744, 37.206], loop=[37.206, 55.665], pre=.20, end=60.275, stop=64.7),
    'the-final-hour-2': dict(head=.14, at=[7.045, 20.434, 27.055], loop=[20.434, 33.695], pre=.08, end=33.735, stop=39.74),
}
LOUD, PEAK, CROSS, OVER, GAP, IN = -14.6, -1.5, .07, .12, .05, .02  # as loud as the tunes of the worlds

def loudness(f):
    t = subprocess.run([FF, '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)[-1])

files = {re.sub(r'\s+', '-', f[:-4].strip().lower()): os.path.join(src, f) for f in os.listdir(src) if f.lower().endswith('.wav')}
for name, p in TUNES.items():
    if name not in files: print(name, 'not found'); continue
    sr, y = wav.read(files[name]); y = y.astype(np.float64) / 32768; n = lambda t: int(round(t * sr)); fade = lambda k, a=0., b=1.: np.linspace(a, b, k)[:, None]
    S, E = map(n, p['loop']); pre, x = n(p['pre']), n(CROSS); body = y[:E].copy(); q = fade(x, 0, np.pi / 2)
    body[E - pre - x:E - pre] = body[E - pre - x:E - pre] * np.cos(q) + y[S - pre - x:S - pre] * np.sin(q); body[E - pre:E] = y[S - pre:S]
    body = body[n(p['head']):]; body[:240] *= fade(240)
    over = y[S:S + n(OVER)] * fade(n(OVER), 1, 0) ** .5  # some decoders are a few milliseconds late: the loop goes on a little
    end = y[n(p['end']) - n(IN):n(p['stop'])].copy(); end[:n(IN)] *= fade(n(IN)); end[-n(.35):] *= np.cos(fade(n(.35), 0, np.pi / 2))
    out = np.concatenate([body, over, np.zeros((n(GAP), 2)), end]); tmp, mp3 = os.path.join(dst, name + '.tmp.wav'), os.path.join(dst, name + '.mp3')
    wav.write(tmp, sr, out.astype(np.float32)); i, peak = loudness(tmp); wav.write(tmp, sr, (out * 10 ** (min(LOUD - i, PEAK - peak) / 20)).astype(np.float32))
    subprocess.run([FF, '-y', '-v', 'error', '-i', tmp, '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-q:a', '4', mp3], check=True); os.remove(tmp)
    at = lambda t: round(t - p['head'], 3); last = len(body) / sr
    print(name, json.dumps(dict(at=[at(t) for t in p['at']], loop=[at(p['loop'][0]), round(last, 3)], end=round(last + OVER + GAP + IN, 3), loudness=loudness(mp3))))
