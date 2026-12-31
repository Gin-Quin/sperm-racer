"""Prepare three 58-second audition tracks from the supplied 48 kHz WAVs.

python3 scripts/ending-music.py /path/to/recordings
Requires NumPy, SciPy, pyloudnorm and FFmpeg. Supply FFMPEG to override its path.
"""
import os
from pathlib import Path
import subprocess
import sys

import numpy as np
import pyloudnorm
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt

RATE = 48000
LENGTH = 58 * RATE
OUT = Path(__file__).resolve().parents[1] / 'src/intro/music'
METER = pyloudnorm.Meter(RATE)


def samples(seconds):
    return round(seconds * RATE)


def repeat_phrase(track):
    # Eight bars at 97 BPM. Both ends share the same transient and bass
    # phase. Blend across it during the third line of the narration.
    loop = samples(19.78631)
    start = samples(10.06)
    blend = samples(.105)
    a = start - blend // 2
    b = a + loop
    weight = (.5 - .5 * np.cos(np.linspace(0, np.pi, blend)))[:, None]
    cross = (1 - weight) * track[b:b+blend] + weight * track[a:a+blend]
    return np.concatenate((track[:b], cross, track[a+blend:]))


def woodwinds(take):
    # The high sustained note rings into the pickup. Suppress its partials
    # locally in both channels, keeping the attack and timing of the low winds.
    head = take[:samples(7.6)]
    clean = head
    for harmonic in range(1, 5):
        band = np.array([855, 915]) * harmonic
        clean = sosfiltfilt(butter(3, band, 'bandstop', fs=RATE, output='sos'), clean, axis=0)
    restore = np.clip((np.arange(len(head)) / RATE - 7.16) / .32, 0, 1)
    head += (clean - head) * np.cos(restore * np.pi/2)[:, None] ** 2


def render(source, title, offset, repeat=False, waltz=False):
    rate, pcm = wavfile.read(source / (title + '.wav'))
    if rate != RATE or pcm.dtype != np.int16 or pcm.ndim != 2 or pcm.shape[1] != 2:
        raise ValueError(f'Expected stereo 16-bit PCM at {RATE} Hz for {title}')
    track = pcm.astype(float) / 32768
    if repeat:
        track = repeat_phrase(track)
    take = track[samples(offset):samples(offset)+LENGTH]
    if len(take) < LENGTH - samples(.3):
        raise ValueError(f'Cut ends too early for {title}')
    # Enter 500 ms into the first fall (6.32 s), just before impact (6.96 s).
    if waltz:
        woodwinds(take)
    start = samples(6.82 if waltz else .63)
    rise = samples(.12 if waltz else .56)
    take[:start] = 0
    take[start:start+rise] *= np.sin(np.linspace(0, np.pi/2, rise))[:, None] ** 2
    fall = samples(.65)
    take[-fall:] *= np.cos(np.linspace(0, np.pi/2, fall))[:, None] ** 2
    take = np.pad(take, ((0, LENGTH-len(take)), (0, 0)))
    # Match the existing ending master, allowing headroom for MP3 encoding.
    gain = min(-14.7 - METER.integrated_loudness(take), -1.6 - 20*np.log10(abs(take).max()))
    take *= 10 ** (gain/20)
    dest = OUT / (title.lower().replace(' ', '-') + '.mp3')
    subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-v', 'error', '-y',
                    '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '192k', dest],
                   input=take.astype('<f4').tobytes(), check=True)
    print(title, round(METER.integrated_loudness(take), 2), 'LUFS')


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    OUT.mkdir(exist_ok=True)
    # Land the final accent on the heart, and the waltz's second accent on
    # the first swimmer of the crowd. Offsets are relative to the first splash.
    render(folder, 'A Distant Two-Note Call', 6.74)
    render(folder, 'A Shy Answer', 1.91, repeat=True)
    render(folder, 'The Splash and the Waltz', 11.84, waltz=True)
