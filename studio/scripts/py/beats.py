"""Analyse rythmique : BPM, temps, temps forts (1er temps des mesures), onsets, énergie par image.
Usage : beats.py <audio> <fps>   -> JSON sur stdout."""
import json, sys
import numpy as np
import librosa

path, fps = sys.argv[1], float(sys.argv[2])
y, sr = librosa.load(path, sr=22050, mono=True)
dur = len(y) / sr
hop = 512
onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
tempo, beat_frames = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop, units="frames")
beats = librosa.frames_to_time(beat_frames, sr=sr, hop_length=hop)
strength = onset_env[beat_frames] if len(beat_frames) else np.array([])
# temps forts : la phase (0..3) dont les temps sont en moyenne les plus marqués
phase = int(np.argmax([strength[p::4].mean() if len(strength[p::4]) else 0 for p in range(4)])) if len(strength) >= 4 else 0
downbeats = beats[phase::4]
onsets = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop, units="time", backtrack=False)
# énergie RMS + basses (kick) échantillonnées à la cadence vidéo
frame_len = int(sr / fps)
n = int(np.ceil(dur * fps))
rms = librosa.feature.rms(y=y, frame_length=frame_len * 2, hop_length=frame_len, center=True)[0][:n]
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=frame_len))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
bass = S[(freqs >= 30) & (freqs <= 150)].mean(axis=0)[:n]
def norm(a):
    a = np.asarray(a, dtype=float)
    hi = np.percentile(a, 98) if a.size else 1
    return np.clip(a / (hi or 1), 0, 1)
print(json.dumps({
    "duration": round(dur, 3),
    "bpm": round(float(np.atleast_1d(tempo)[0]), 2),
    "beats": [round(float(t), 3) for t in beats],
    "beatStrength": [round(float(s), 3) for s in norm(strength)],
    "downbeats": [round(float(t), 3) for t in downbeats],
    "onsets": [round(float(t), 3) for t in onsets],
    "fps": fps,
    "energy": [round(float(v), 3) for v in norm(rms)],
    "bass": [round(float(v), 3) for v in norm(bass)],
}))
