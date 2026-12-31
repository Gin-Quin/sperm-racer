"""Rebuild the audition masters and game voices from the mono 24-bit WAV takes.

python3 scripts/narration.py /folder/with/takes
python3 scripts/narration.py --assemble  # reuse the existing Radio masters
Requires NumPy, SciPy, pyloudnorm and FFmpeg (or set FFMPEG to its path).
"""
import os
from pathlib import Path
import subprocess as sp
import sys

import numpy as np
import pyloudnorm
from scipy import signal
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

RATE = 44100
BLOCK = 110  # Envelope sampling interval, about 2.5 ms.
FF = os.environ.get('FFMPEG', 'ffmpeg')
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/intro/voices'
WAV = ROOT / 'archives/voix-annonceur'
meter = pyloudnorm.Meter(RATE)

# Film onset, then in/out in each original recording. Align the pauses between
# cuts, preserving speed, pitch and the timing of the pictures and music.
INTRO_TAKES = (1, 2, 4, 5)
# Each pair of source times follows INTRO_TAKES, including the gap in numbering.
INTRO = [
    (2.78, 3.14, 4.49, 3.99, 5.32, 12.97, 14.14, 5.85, 7.09),   # Le sperme
    (7.00, 6.72, 7.87, 7.77, 9.02, 14.73, 15.93, 9.53, 10.77),
    (9.24, 9.32, 14.13, 10.32, 15.54, 16.89, 21.86, 12.10, 16.96),
    (15.00, 15.17, 19.43, 16.15, 20.25, 22.77, 26.95, 17.82, 21.95),
    (20.24, 20.51, 24.79, 21.51, 25.89, 27.98, 32.18, 23.07, 27.18),
    (24.78, 25.26, 28.36, 26.05, 29.10, 32.64, 35.92, 27.65, 30.92),
    (29.27, 29.33, 32.48, 30.26, 33.42, 36.92, 40.12, 32.19, 35.67),
    (33.32, 33.23, 35.82, 34.31, 36.82, 40.92, 43.68, 36.29, 38.77),  # La formation
    (36.14, 36.06, 37.68, 37.03, 38.65, 43.77, 45.57, 38.87, 40.67),
    (37.97, 37.82, 39.80, 38.74, 40.83, 45.75, 47.91, 40.86, 42.78),
    (40.48, 40.48, 43.40, 41.53, 44.80, 48.20, 51.00, 43.28, 46.09),
    (45.19, 45.21, 48.21, 46.06, 49.08, 52.81, 55.90, 47.96, 51.08),
    (49.27, 49.34, 50.30, 50.09, 51.13, 56.69, 57.66, 52.17, 53.10),
    (50.43, 50.49, 52.65, 51.55, 53.91, 58.02, 60.47, 53.55, 55.73),
    (54.18, 54.01, 56.48, 55.02, 57.51, 61.66, 63.68, 57.10, 59.05),
    (57.43, 57.19, 58.35, 57.88, 59.07, 64.68, 65.85, 59.84, 60.94),
    (59.93, 59.93, 62.41, 60.86, 63.62, 67.61, 70.18, 62.66, 65.32),
    (62.89, 62.72, 65.81, 63.71, 66.92, 70.49, 73.62, 65.63, 68.56),
    (67.45, 67.32, 68.24, 68.37, 69.29, 75.03, 75.93, 70.13, 71.06),
    (69.12, 68.30, 69.30, 69.63, 70.74, 76.17, 77.25, 71.18, 72.21),
    (71.45, 71.52, 74.23, 72.44, 75.31, 79.16, 81.94, 74.31, 76.89),
    (74.47, 74.55, 76.82, 75.70, 77.98, 82.24, 84.53, 77.30, 79.40),
    (76.86, 77.05, 78.78, 78.29, 80.065, 84.70, 86.51, 79.53, 81.69),  # Frétiller, encore et toujours
    (78.68, 78.96, 80.70, 80.065, 82.10, 86.74, 88.54, 81.90, 83.55),
    (80.77, 81.31, 84.61, 82.66, 86.04, 89.27, 92.36, 84.15, 87.41),
    (84.91, 85.27, 86.54, 86.50, 87.90, 93.08, 94.37, 87.93, 89.27),
    (87.68, 87.60, 90.42, 88.74, 91.69, 95.71, 98.79, 90.39, 93.35),
    (91.13, 90.54, 91.90, 91.77, 93.25, 98.97, 100.45, 93.71, 95.12),
    (93.90, 93.78, 95.48, 95.54, 97.22, 101.85, 103.46, 96.84, 98.40),
]
# The closing track starts at 15.3 s in the film. In take 3 the first two
# subtitles share one uninterrupted breath, including the closure of "qui".
ENDING = [
    (0.18, 12.90, 16.11, 2.92, 6.105, 2.86, 9.33),
    (4.39, 16.61, 19.98, 6.105, 8.94, None, None),
    (8.97, 21.88, 27.00, 9.79, 14.43, 10.02, 15.20),
    (15.95, 28.04, 31.21, 14.96, 18.47, 15.92, 19.41),
]


# Separate reads from "Le Sperme - Variantes", in recording order.
OPENINGS = [
    (.83, 1.94), (2.99, 4.10), (5.60, 6.61), (8.12, 9.28),
    (11.29, 12.36), (14.20, 15.25), (16.91, 18.00), (19.34, 20.63),
    (22.27, 23.42), (24.95, 26.10),
]
# Two earlier starts in intro 4. The third leads into the rest of the take.
EXTRA = {'4a': (9.22, 10.55), '4b': (11.065, 12.36)}


def frames(seconds):
    return round(RATE * seconds)


def amp(db):
    return 10 ** (db / 20)


def db(x):
    return 20 * np.log10(np.maximum(x, 1e-10))


def blocks(x):
    return np.pad(x, (0, -len(x) % BLOCK)).reshape(-1, BLOCK)


def rms(x):
    return db(np.sqrt(np.mean(blocks(x) ** 2, axis=1)))


def envelope(values, length, ms):
    smoothed = gaussian_filter1d(values, ms * RATE / (1000 * BLOCK))
    return np.interp(np.arange(length), (np.arange(len(values)) + .5) * BLOCK, smoothed)


def band(x, hz, kind):
    sos = signal.butter(3, hz, btype=kind, fs=RATE, output='sos')
    return signal.sosfiltfilt(sos, x)


def eq(x, hz, q, gain):
    a = amp(gain / 2)
    w = 2 * np.pi * hz / RATE
    k = np.sin(w) / (2 * q)
    return signal.lfilter([1 + k*a, -2*np.cos(w), 1 - k*a],
                          [1 + k/a, -2*np.cos(w), 1 - k/a], x)


def clean(raw, name):
    # A gust hitting the mic has strong energy below the voice. Use it as
    # a key for a short bass cut, leaving the rest of the consonant intact.
    x = band(raw, 68, 'highpass')
    ref = np.percentile(rms(x), 94)
    wind = maximum_filter1d(rms(band(raw, 68, 'lowpass')), 9)
    cut = np.clip((wind - ref + 13) / 22, 0, 1)
    x -= band(x, 165, 'lowpass') * envelope(cut, len(x), 6)
    if name == 'intro-1':
        # A particularly broad pop on the P of "sperme" reaches above 165 Hz.
        # Crossfade just the burst, pulling back before the vowel starts.
        burst = x[frames(3.70):frames(3.88)]
        mask = np.interp(np.arange(len(burst)) / RATE, [.05, .07, .10, .12], [0, 1, 1, 0])
        burst -= band(burst, 270, 'lowpass') * mask

    # Broad tone controls, then ease strong sibilants only in their band.
    x = eq(x, 155, .85, .7)
    x = eq(x, 360, .85, -1.3)
    x = eq(x, 2600, .8, 1.8)
    highs = band(x, 4900, 'highpass')
    level = rms(x)
    hiss = rms(highs)
    sibilance = np.clip((hiss - ref + 11) * .55, 0, 5.5) * np.clip((hiss - level + 9) / 7, 0, 1)
    x -= highs * (1 - amp(-envelope(sibilance, len(x), 5)))

    # Let the ends of words decay before gently lowering the room tone.
    quiet = np.clip((ref - 26 - maximum_filter1d(level, 31)) * .7, 0, 10)
    return x * amp(-envelope(quiet, len(x), 19))


def place(raw, rows, take, duration):
    y = np.zeros(frames(duration))
    clips = []
    column = 2 * INTRO_TAKES.index(take) + 1 if rows is INTRO else 2*take-1
    cues = [row for row in rows if row[column] is not None]
    for j, row in enumerate(cues):
        start = frames(row[0])
        a, b = map(frames, row[column:column+2])
        phrase = raw[a:b]
        if rows is INTRO and take == 5 and row[0] == 76.86:
            # Shorten only the pause between "Frétiller" and "encore".
            phrase = np.concatenate((raw[a:frames(80.30)], raw[frames(80.64):b]))
        until = frames(cues[j+1][0]) if j+1 < len(cues) else len(y)
        if b > len(raw) or start + len(phrase) > until:
            raise ValueError(f'Check cut at {row[0]} s for take {take}')
        clip = y[start:start+len(phrase)]
        clip[:] = phrase
        fade = frames(.004 if rows is ENDING and take != 3 and j < 2 else .015)
        clip[:fade] *= np.linspace(0, 1, fade)
        clip[-fade:] *= np.linspace(1, 0, fade)
        clips.append(clip)

    # Match the recordings gently, keeping some of the intentional dynamics.
    loudness = np.array([meter.integrated_loudness(c) for c in clips])
    if not np.all(np.isfinite(loudness)):
        raise ValueError(f'Silent phrase in take {take}')
    trim = np.clip(.7 * (np.median(loudness) - loudness), -4, 4)
    for clip, gain in zip(clips, trim):
        clip *= amp(gain)
    return y


# Tone, compression strength, room decay (s), pre-delay (ms), wet level (dB).
# A common loudness target makes comparisons independent of playback volume.
STYLES = {
    'chaud': ([(155, .85, .85)], .5, .48, 23, -22),
    'radio': ([(118, .8, 1.7), (430, .9, -1.6), (3100, .8, 2.5)], .74, .26, 15, -26),
    'cinema': ([(135, .8, 3.2), (570, .85, -.9), (3600, .8, -.7)], .36, .86, 38, -16),
}


def room(x, decay, delay, wet):
    # A repeatable, damped room with a short gap to keep consonants clear.
    t = np.arange(frames(decay)) / RATE
    impulse = np.random.default_rng(42).standard_normal(len(t))
    impulse = band(band(impulse, 190, 'highpass'), 4900, 'lowpass')
    impulse *= np.exp(-6.91 * t / decay) * np.minimum(1, t / .012)
    impulse /= np.linalg.norm(impulse)
    for ms, gain in [(0, .44), (8, -.28), (21, .22)]:
        impulse[frames(ms / 1000)] += gain
    start = frames(delay / 1000)
    tail = signal.oaconvolve(x, impulse)[:len(x)-start]
    scale = np.linalg.norm(x) / np.linalg.norm(tail)
    x[start:] += tail * scale * amp(wet)


def master(source, style):
    filters, strength, decay, delay, wet = STYLES[style]
    y = source
    for hz, q, gain in filters:
        y = eq(y, hz, q, gain)
    # Soft-knee compression on louder syllables. Leave the pauses alone.
    levels = rms(y)
    level = maximum_filter1d(levels, 19)
    knee = np.percentile(levels, 90) - (6 if style == 'radio' else 3)
    reduction = np.minimum(8, 2 * strength * np.logaddexp(0, (level - knee) / 2))
    y *= amp(-envelope(reduction, len(y), 26))
    room(y, decay, delay, wet)
    y[-frames(.02):] *= np.linspace(1, 0, frames(.02))
    y *= amp(-19 - meter.integrated_loudness(y))
    # Smooth gain around isolated peaks before encoding.
    peaks = db(np.max(abs(blocks(y)), axis=1))
    excess = np.maximum(0, maximum_filter1d(peaks, 15) + 3.2)
    y *= amp(-envelope(excess, len(y), 5))
    if not np.all(np.isfinite(y)) or np.max(abs(y)) > amp(-3):
        raise ValueError('Check master peak')
    return y


def write(name, style, y):
    print(name, style, round(meter.integrated_loudness(y), 2), 'LUFS',
          round(db(np.max(abs(y))), 2), 'dBFS', flush=True)
    folder = OUT if style == 'chaud' else OUT / style
    folder.mkdir(parents=True, exist_ok=True)
    (WAV / style).mkdir(parents=True, exist_ok=True)
    sp.run([FF, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
            '-codec:a', 'pcm_s24le', WAV / style / (name + '.wav'),
            '-codec:a', 'libmp3lame', '-b:a', '160k', folder / (name + '.mp3')],
           input=y.astype('<f4').tobytes(), check=True)


def export(name, source):
    for style in STYLES:
        write(name, style, master(source, style))


def mono(src):
    rate, pcm = wavfile.read(src)
    if rate != RATE or pcm.ndim != 1 or pcm.dtype != np.int32:
        raise ValueError(f'Expected a mono 24-bit WAV at {RATE} Hz: {src}')
    # SciPy reads 24-bit samples left-justified in a signed 32-bit integer.
    return pcm.astype(float) / 2**31


def read(src, until, name):
    return clean(mono(src)[:frames(until + .25)], name)


def assemble_intro():
    # Splice the approved WAVs before MP3 encoding. No second pass through
    # the compressor or room. All cue times use the same clock as place().
    radio = WAV / 'radio'
    y = mono(radio / 'intro-5.wav')
    title = mono(radio / 'opening-3.wav')
    start = frames(INTRO[0][0])
    y[:frames(INTRO[1][0])] = 0
    y[start:start+len(title)] = title

    cuts = [
        (4, 49.27, 50.43),  # Il est prêt.
        (4, 54.18, 57.43),  # Il ne lui manque plus…
        (4, 59.93, 67.45),  # Pour son créateur… / Mais pour lui…
        (1, 87.68, None),   # Et toi… / Voyons…
    ]
    cues = {row[0]: frames(row[0]) for row in INTRO}
    fade = np.linspace(0, 1, frames(.015))
    for take in {n for n, _, _ in cuts}:
        track = mono(radio / f'intro-{take}.wav')
        for n, first, after in cuts:
            if n != take:
                continue
            # Crossfade in the pause immediately before each new line.
            a, b = cues[first], cues[after] if after else len(y)
            before = slice(a-len(fade), a)
            y[before] += fade * (track[before] - y[before])
            if after:
                last = slice(b-len(fade), b)
                y[last] += fade[::-1] * (track[last] - y[last])
                b -= len(fade)
            y[a:b] = track[a:b]
    write('intro-montage', 'radio', y)


def opening(raw, key, times):
    a, b = map(frames, times)
    clip = raw[a:b].copy()
    fade = np.linspace(0, 1, frames(.012))
    clip[:len(fade)] *= fade
    clip[-len(fade):] *= fade[::-1]
    # The longest room tail fits before the next sentence.
    export(f'opening-{key}', np.pad(clip, (0, frames(.9))))


def render(root):
    titles = read(root / 'Le Sperme - Variantes.wav', OPENINGS[-1][1], 'openings')
    for key, times in enumerate(OPENINGS, 1):
        opening(titles, key, times)
    for kind, prefix, rows, numbers, duration in [
        ('intro', 'Intro', INTRO, INTRO_TAKES, 96.2),
        ('ending', 'Final', ENDING, (1, 2, 3), 20),
    ]:
        for i, take in enumerate(numbers):
            name = f'{kind}-{take}'
            raw = read(root / f'{prefix} - {take}.wav', rows[-1][2*i+2], name)
            if name == 'intro-4':
                for key, times in EXTRA.items():
                    opening(raw, key, times)
            export(name, place(raw, rows, take, duration))


if __name__ == '__main__':
    if sys.argv[1] != '--assemble':
        render(Path(sys.argv[1]))
    assemble_intro()
