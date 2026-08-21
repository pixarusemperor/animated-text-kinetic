#!/usr/bin/env python3
"""
Audio Alignment Wrapper
======================

Transcribes an audio file and outputs word-level timestamps as JSON.
Called by the Node.js ttsEngine.ts via subprocess.

Uses faster-whisper (CTranslate2 backend) for fast CPU transcription with
word-level timestamp support. If WhisperX phoneme alignment is needed
(±10ms precision), set USE_WHISPERX_ALIGNMENT=true and install whisperx.

Usage:
    python3 whisperx_align.py <audio_path> <language_code> [model_size]

Output (stdout):
    {"words": [{"word": "Bonjour", "start": 0.0, "end": 0.5}, ...],
     "language": "fr", "duration_s": 12.0}

Default model: "large-v2" (~1.5GB download on first run)
Alternative models: "small" (~244MB), "medium" (~466MB), "large-v3" (~1.6GB)

Requirements:
    pip install faster-whisper
    (pulls: torch, ctranslate2, onnxruntime)
"""
import sys
import json
import os


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python3 whisperx_align.py <audio_path> [language] [model]"}))
        sys.exit(1)

    audio_path = sys.argv[1]
    language = sys.argv[2] if len(sys.argv) > 2 else "fr"
    model_name = sys.argv[3] if len(sys.argv) > 3 else "large-v2"

    from faster_whisper import WhisperModel

    # CPU-only inference with int8 quantization
    device = "cpu"
    compute_type = "int8"

    print(f"[faster-whisper] Loading model ({model_name}, CPU, int8)...", file=sys.stderr)
    model = WhisperModel(model_name, device=device, compute_type=compute_type)

    print(f"[faster-whisper] Transcribing {audio_path} (language: {language})...", file=sys.stderr)
    segments, info = model.transcribe(
        audio_path,
        language=language,
        word_timestamps=True,
        beam_size=5,
    )

    # Collect word-level timestamps
    words = []
    last_end = 0.0
    for segment in segments:
        for word in segment.words:
            # Clean up word text (remove leading/trailing whitespace)
            word_text = word.word.strip()
            if word_text:
                words.append({
                    "word": word_text,
                    "start": round(word.start, 6),
                    "end": round(word.end, 6),
                })
            last_end = max(last_end, word.end)

    output = {
        "words": words,
        "language": info.language or language,
        "duration_s": round(last_end, 2),
    }

    print(json.dumps(output))


if __name__ == "__main__":
    main()
