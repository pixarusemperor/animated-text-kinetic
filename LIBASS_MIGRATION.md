# LIBASS_MIGRATION.md — Analysis Report & Build Direction

**Project:** `/home/stevenjossu/vsl-factory/animated-text/`
**Date:** August 21, 2026
**Status:** Migration COMPLETE and verified. This doc records the analysis, what was built, and what remains for another agent.

---

## 1. What Was Analyzed

### 1.1 The original failure (Remotion video)

Frame-by-frame extraction of `dist/final-fast.mp4` (frames at 2s/8s/15s/25s) showed **every sentence of the entire script stacked on top of each other at full opacity** in one unreadable pile at the top of frame.

**Root cause 1 — `src/remotion/components/KineticText.tsx:260`:**
The render loop mapped over ALL sentence pages unconditionally. Any page with `isActive=false` got `state="past"` → `opacity: 1.0`. The `isPastPage` variable was computed (line ~268) but **never used**. Past AND future pages all rendered fully opaque on the same spot.

**Root cause 2 — `findCurrentPage()` fallback:**
When `currentTimeMs` fell in a silent gap between pages, it returned `pages.length - 1` (the LAST page) instead of the next upcoming page.

Both were patched in place (`if (!isCurrent && !isExiting) return null;` + gap-aware fallback), but see §3 — the component is now legacy.

### 1.2 Renderer evaluation (measured, not theoretical)

Benchmarks on this 2-core machine, 300 frames @ 1080×1920:

| Engine | Speed | Notes |
|---|---|---|
| Remotion (old) | **1.7 fps** full-res (~18 min / 70s video); headless Chrome | ~500 MB node_modules |
| ffmpeg drawtext | **28.6 fps** (~17× faster) | `/usr/bin/ffmpeg` 6.1.1 has it; NO word wrap, one filter per word → unusable for kinetic text |
| ffmpeg libass | **~19 fps** (~11× faster) | `~/bin/ffmpeg` 7.0.2 has it; auto layout/wrap, `\fad` `\move` `\t` `\k` tags — purpose-built for karaoke kinetic typography |

**Decision: libass.** Speed is a wash vs drawtext; capability gap is decisive. Motion Canvas = same Chrome perf class as Remotion; Editly = unmaintained; moviepy = slow.

---

## 2. What Was Built

### New file: `src/services/assRenderer.ts` (~150 lines)
- `generateAss(spec)` — builds an ASS subtitle file from `VideoSpec`:
  - Words grouped into pages split on silent gaps > 400 ms (same rule as old KineticText).
  - Each page = one `Dialogue` event with `\fad(200,200)`; each word gets a `{\k}` karaoke tag in centiseconds spanning until the next word starts → accent-yellow sweep follows whisper timing exactly.
  - Styles: `Main` (karaoke: PrimaryColour=yellow #FFD160 accent, SecondaryColour=gray ghost, DejaVu Serif Bold 64, outline+shadow, \an5 center) and `Title` (white 72, top-anchored).
  - `card_title` visualTriggers become fading overlay events (4 s or until next trigger). `image_pop`, `lower_third`, `bg_color_shift` are SKIPPED (no image assets; noted as future work).
- `renderWithLibass(spec, outputPath)` — runs `$HOME/bin/ffmpeg` (override with `FFMPEG_BIN` env): lavfi dark background `0x0a0a12` 1080×1920 @ spec.fps + `ass=` filter + TTS audio → H.264/AAC MP4. Writes `.ass` alongside output.

### CLI wiring: `src/index.ts`
- Added `--engine <libass|remotion>` flag, **default `libass`**. Stages 1–2 unchanged (Gemini script → TTS + whisper alignment).

### Legacy fix kept in tree
- `KineticText.tsx` pile-of-text bug patched (see §1.1) — only matters if `--engine remotion`.

### Verification result
```
dist/final-libass.mp4 — 1080×1920, h264+aac, 70.17 s, 2.25 MB
Render time: 114.8 s  (Remotion equivalent: 528 s at HALF resolution)
Frames checked at 3s/20s/45s: single readable page, yellow karaoke highlight tracking audio.
```

### How to re-run
```bash
cd /home/stevenjossu/vsl-factory/animated-text

# Re-render from existing spec (no Gemini/TTS calls):
npx tsx -e "
import { renderWithLibass } from './src/services/assRenderer';
const spec = JSON.parse(require('fs').readFileSync('dist/event-timeline.json','utf-8'));
renderWithLibass(spec, 'dist/final-libass.mp4');"

# Full pipeline:
npx tsx src/index.ts "votre sujet ici" --output dist/out.mp4   # engine=libass default
npx tsx src/index.ts "sujet" --engine remotion                  # legacy path
```

---

## 3. Direction for the Next Agent

1. **Delete Remotion entirely** (optional cleanup): remove `remotion`, `@remotion/*`, `react` deps, `src/remotion/`, `src/services/renderer.ts`, test_still*/test_render*.ts. Saves ~500 MB and kills the whole class of Chrome/duration bugs documented in SESSION_LOG.md. Keep only if you want DOM-quality effects later.
2. **Polish opportunities in assRenderer.ts** (all local, cheap):
   - Per-word scale pop: wrap active word in `{\t(0,120,\fscx112\fscy112)\t(120,250,\fscx100\fscy100)}` via a second layered Dialogue event.
   - Implement `bg_color_shift` triggers as background color keyframes (two-pass render or `geq`/gradient LUT).
   - `image_pop` / `lower_third`: overlay PNGs with `overlay=enable='between(t,...)'`.
   - Font: install a nicer display font (fc-list shows only DejaVu/Liberation/Noto).
3. **Known simplification:** karaoke `\k` sweeps SecondaryColour→PrimaryColour per word; there is no ghost-preview of upcoming words within a page (old design had it). Add if wanted via per-word opacity events.
4. **Env facts:** `.env` lives in parent dir `/home/stevenjossu/vsl-factory/.env`; ADC project `project-55ca538e-3b9e-42dc-9ca`; TTS model must be `gemini-2.5-flash-tts`; whisper timings come from `faster_whisper` via `scripts/whisperx_align.py`.

## Key files
| Path | Role |
|---|---|
| `src/services/assRenderer.ts` | NEW libass renderer (Stage 3 replacement) |
| `src/index.ts` | CLI, `--engine` flag |
| `dist/event-timeline.json` | VideoSpec: 209 wordTimings, 18 visualTriggers, fps, duration |
| `assets/audio.wav` | TTS voiceover (24 kHz mono PCM WAV) |
| `dist/final-libass.mp4` | Verified new output |
| `SESSION_LOG.md` | Prior session's Remotion debugging history |
