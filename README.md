# Animated-Text — Motion Graphics Video Pipeline

Automated French motion graphics video generator using **Remotion**, **WhisperX**, and **Gemini Vertex AI TTS**.

## Pipeline Overview

```
[ French Topic Input ]
       │
       ▼
┌─────────────────────────────────────┐
│ STAGE 1: Script Generation          │
│ Gemini 2.5 Flash (Vertex AI ADC)    │
│ Output: dist/event-timeline.json    │
└──────────┬─────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ STAGE 2: Voice + Alignment          │
│ Vertex AI TTS + faster-whisper (CPU)│
│ Output: assets/audio.wav +          │
│         assets/word_timing.json     │
└──────────┬─────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ STAGE 3: Video Rendering            │
│ Remotion (headless Chrome)          │
│ Output: dist/output.mp4             │
└─────────────────────────────────────┘
```

## Quick Start

```bash
# 1. Authenticate with Google Cloud (for Vertex AI ADC)
gcloud auth application-default login

# 2. Install faster-whisper in the Python venv (word-level alignment)
cd /home/stevenjossu/vsl-factory
source venv/bin/activate
pip install faster-whisper
# (optional) pip install whisperx  # only needed for ±10ms phoneme alignment

# 3. Install Node dependencies
cd animated-text
npm install

# 4. Run the one-shot pipeline (French) — topic is a positional argument
npx tsx src/index.ts "L'Ascension d'IA Coding Assistants" --output "dist/jensen.mp4"
```

## CLI Options

| Flag | Default | Description |
|------|---------|-------------|
| `<topic>` (positional) | (required) | French topic or concept for the video |
| `--output` | `dist/output.mp4` | Output MP4 path |
| `--voice` | `Kore` | TTS voice name |
| `--lang` | `fr` | Script language (French) |
| `--fps` | `30` | Video frames per second |
| `--scale` | `1` | Render scale (0.5 = 540×960, ~4× faster) |
| `--concurrency` | auto | Parallel render workers |

### Fast render (skip Stage 1+2)
After a run, `dist/event-timeline.json` holds the full spec. Re-render it at low
resolution without regenerating the script/voice/alignment:

```bash
npx tsx test_render_fast.ts 0.5 /tmp/final-fast.mp4
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `GOOGLE_GENAI_USE_VERTEXAI` | `true` | Use Vertex AI (ADC) for TTS |
| `GOOGLE_CLOUD_PROJECT` | (required if Vertex AI) | GCP project ID |
| `GOOGLE_CLOUD_LOCATION` | `us-central1` | GCP region |
| `GEMINI_API_KEY` | (optional) | Fallback API key for TTS (added later) |
| `TTS_PROVIDER` | `vertexai` | TTS provider: `vertexai` or `api_key` |
| `WHISPER_MODEL` | `large-v2` | faster-whisper model: `small`, `medium`, `large-v2`, `large-v3` |
| `VSL_DEFAULT_LANGUAGE` | `fr` | Default language for script/TTS/transcription |

## Setup Notes

**Vertex AI ADC** — `gcloud auth application-default login` is required for the default
Vertex AI path. `GOOGLE_CLOUD_PROJECT` must be set in `.env`. To force the API-key
fallback instead, set `GOOGLE_GENAI_USE_VERTEXAI=false` and provide `GEMINI_API_KEY`.

**faster-whisper model download** — the first transcription run downloads the model from
HuggingFace (`large-v2` is ~1.5GB; use `WHISPER_MODEL=small` ~244MB for faster startup).

## Integration with `run_pipeline.py`

The Python backend (`/home/stevenjossu/vsl-factory/`) can drive this CLI as a subprocess
from Step 6 (Final Render), replacing or wrapping its own render step:

```python
import subprocess

subprocess.run(
    [
        "npx", "tsx", "src/index.ts",
        "--topic", topic,                       # French topic from Step 1
        "--output", "output/final.mp4",
    ],
    cwd="/home/stevenjossu/vsl-factory/animated-text",
    check=True,
)
```

Note: the CLI currently runs Stages 1→3 on its own (script → TTS+alignment → render).
To reuse the backend's existing script/voiceover instead, feed that text/audio directly
into `ttsEngine`/`renderer` via a `VideoSpec` rather than calling `generateScript`.

## Rendering Gotcha (fixed)

The `MainComposition` duration is derived from `inputProps.videoSpec` via
`calculateMetadata`. Do NOT hardcode `durationInFrames` — a fixed 99999 made
`renderMedia()` appear to hang at 0.0%.
