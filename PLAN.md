# Corrected Plan — Animated-Text Motion Graphics Pipeline

> Supersedes the stale sections of `../HANDOFF_PROMPT.md`. Written after reading the
> handoff doc against the actual repo state (`animated-text/`).

---

## 1. Mistakes in HANDOFF_PROMPT.md (ignore these)

1. **"No source code" is false.** The whole tree exists (`src/`, `src/services/`,
   `src/remotion/components/`, `scripts/whisperx_align.py`, tests). Every file in the
   old "Priority 2: Build the Full Pipeline" already exists.
2. **WhisperX vs faster-whisper.** The doc contradicts itself: it says "switched to
   faster-whisper" but its Python snippet still does `import whisperx`. The real
   `scripts/whisperx_align.py` uses `faster_whisper.WhisperModel`. `pip install whisperx`
   is optional (only needed for ±10ms phoneme alignment), NOT a blocker.
3. **Package name note is backwards.** The correct package is `@google/genai`
   (installed v2.17.1). "`google-genai`" is the wrong one, not the fix.
4. **Env var name mismatch.** The real `src/config.ts` uses `GOOGLE_GENAI_USE_VERTEXAI`
   (not `USE_VERTEXAI`). Vertex AI is the default; set it to `false` to force API-key mode.
5. **The "CRITICAL renderMedia bug" is misdiagnosed** — "root cause unknown" is wrong.
   See section 2.

## 2. What it's actually stuck on

`renderMedia()` is not hung. It is rendering **99,999 frames**.

- `src/remotion/index.tsx` hardcodes `durationInFrames={99999}`.
- `selectComposition()` returns that duration.
- `renderMedia()` renders the full composition duration when no explicit
  `durationInFrames` option is passed.
- So progress legitimately stays near 0.0% for the first thousands of frames
  (~55 min of 1080×1920 video). `renderStill` works because it renders one explicit frame.

Secondary (cosmetic) bug: `onProgress` reads `{ progress, done, frame }`, but
Remotion 4.0.512's `RenderMediaProgress` is
`{ renderedFrames, encodedFrames, encodedDoneIn, renderedDoneIn, renderEstimatedTime, progress, stitchStage }`
— `done` and `frame` do not exist.

Confirmed NOT a problem:
- Audio serving — `bundle()` auto-copies `public/` into the bundle
  (default `publicDir = <remotionRoot>/public`), so `staticFile("audio.wav")` resolves.
- `spring()` NaN — Remotion clamps spring output.

## 3. Corrected plan (ordered)

### Priority 1 — Fix `renderMedia` (the blocker)

1. In `src/remotion/index.tsx`, replace `durationInFrames={99999}` with
   `calculateMetadata` deriving `durationInFrames` / `fps` from `inputProps.videoSpec`
   (this also fixes the Studio preview duration).
2. In `src/services/renderer.ts`, pass `durationInFrames: videoSpec.durationInFrames`
   (and `fps`) to the `renderMedia()` call.
3. Rewrite the `onProgress` callback to use
   `{ renderedFrames, encodedFrames, progress, renderEstimatedTime, stitchStage }`.
4. Verify: `npx tsx test_render_media.ts` → should render 3 frames and finish in seconds.

### Priority 2 — Fix test-file type errors

- `src/types.ts` has no `ScriptSpec` export, and `ScriptSection` requires
  `id`, `order`, `label`, `visualTriggers`.
- `test_tts.ts`, `test_render.ts`, `test_render_quick.ts` use a phantom
  `ScriptSpec`/`ScriptSection` shape (`voice`, `durationMs`, `imagePrompt`).
  Reconcile the test fixtures with `src/types.ts` (or relax the type).
- Then run `npx tsc --noEmit` to catch the rest.

### Priority 3 — End-to-end test

```bash
cd animated-text
npx tsx src/index.ts --topic "Le Futur de l'IA Éducative" --output dist/final.mp4
```

Verify the output MP4 has:
- French voiceover audio
- Kinetic text highlighting synced to audio
- Page transitions at sentence boundaries
- Graphic overlays at trigger timestamps

### Priority 4 — Document

- Document Vertex AI ADC setup (`gcloud auth application-default login`).
- Document the faster-whisper model download (first run; `large-v2` ~1.5GB).
- Document integration with the existing `run_pipeline.py`.
