"""Transcription avec horodatage par mot.
Usage : transcribe.py <audio> <backend> <langue> [prompt]
backend : openai | faster-whisper | whisperx
Sortie : {"backend":..., "words":[{"word","start","end"}]}"""
import json, os, subprocess, sys, tempfile

audio, backend, lang = sys.argv[1], sys.argv[2], sys.argv[3]
prompt = sys.argv[4] if len(sys.argv) > 4 else None
words = []

if backend == "openai":
    from openai import OpenAI
    client = OpenAI()  # lit OPENAI_API_KEY dans l'environnement
    with tempfile.TemporaryDirectory() as d:
        small = os.path.join(d, "a.mp3")  # limite API : 25 Mo -> mono 64 kb/s
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", audio, "-ac", "1", "-ar", "16000", "-b:a", "64k", small], check=True)
        with open(small, "rb") as f:
            r = client.audio.transcriptions.create(
                model=os.environ.get("OPENAI_TRANSCRIBE_MODEL", "whisper-1"), file=f, language=lang,
                response_format="verbose_json", timestamp_granularities=["word"],
                **({"prompt": prompt[:800]} if prompt else {}))
    for w in (r.words or []):
        words.append({"word": w.word, "start": w.start, "end": w.end})

elif backend == "faster-whisper":
    from faster_whisper import WhisperModel
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="auto", compute_type="int8")
    segs, _ = model.transcribe(audio, language=lang, word_timestamps=True, vad_filter=False,
                               initial_prompt=prompt[:800] if prompt else None)
    for s in segs:
        for w in s.words or []:
            words.append({"word": w.word.strip(), "start": w.start, "end": w.end})

elif backend == "whisperx":
    import whisperx  # facultatif : pip install whisperx (installe torch, ~2 Go)
    device = "cuda" if __import__("torch").cuda.is_available() else "cpu"
    model = whisperx.load_model(os.environ.get("WHISPER_MODEL", "small"), device, compute_type="int8", language=lang)
    a = whisperx.load_audio(audio)
    res = model.transcribe(a, batch_size=8, language=lang)
    am, meta = whisperx.load_align_model(language_code=lang, device=device)
    res = whisperx.align(res["segments"], am, meta, a, device)
    for s in res["segments"]:
        for w in s.get("words", []):
            if "start" in w:
                words.append({"word": w["word"], "start": w["start"], "end": w["end"]})
else:
    sys.exit(f"backend inconnu : {backend}")

print(json.dumps({"backend": backend, "words": words}))
