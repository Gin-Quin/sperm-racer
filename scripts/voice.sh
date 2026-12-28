#!/bin/sh
# Prepares the voice of the opening film: sh scripts/voice.sh <recording.wav>   (FFMPEG=path if it is not installed)
# As loud as a voice should be over the music, no rumble, one channel. The timing is left alone: src/intro/marks.ts has the seconds of each sentence.
set -e
"${FFMPEG:-ffmpeg}" -y -v error -i "$1" -map_metadata -1 -ac 1 -af "highpass=f=70,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=160,loudnorm=I=-15:TP=-1.5:LRA=9" -ar 44100 -codec:a libmp3lame -b:a 80k "$(dirname "$0")/../src/intro/voice.mp3"
