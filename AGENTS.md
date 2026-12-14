# AGENTS.md — Custom Neon Workflow Wrapper (WinkLore `cartoon-shorts-kit`)

This file locks our custom, zero-paid-API workflow on top of WinkLore's `cartoon-shorts-kit`.
**Core preservation rule:** NEVER modify, rewrite, or break WinkLore's core files (`kit/`, `checkers/`, `references/`, `examples/`, `SKILL.md`). Build every new short inside `shorts/<name>/` (copied from `examples/pirate_ship/`).

---

## 1. Visuals, Kit & Checkers (100% WinkLore Fidelity)
- Follow `SKILL.md`, `references/`, `kit/`, and `checkers/` strictly for script structure, production sheet, 2D-card characters in painted 3D sets, camera rules, acting, and PASS/FAIL checkers.
- Never claim a short or edit is ready until `npm run typecheck` exits `0` and the short's `checks.ts` (`npx esbuild shorts/<name>/checks.ts --bundle --platform=node --outfile=out/checks.cjs --log-level=error && node out/checks.cjs`) ends with `RESULT: PASS`.

## 2. Manual VO Gate (Free — No Paid TTS)
- **Hard stop after script generation:** Once the script is written and approved, STOP and wait for the user to record/generate and drop the voiceover file manually into `vo_inbox/` (e.g., `vo_inbox/<short>_en.mp3` or `.wav`).
- **STRICTLY BANNED:** Never call paid TTS APIs (ElevenLabs, OpenAI TTS, Cartesia, PlayHT, etc.).
- When prepping the manual VO with `audio/voice_prep.py` (fixed gain to `-18 LUFS`, pause trimming, `atempo` speed adjustment), pass `--no-words` so it does not invoke Whisper.

## 3. Transcription Gate (Free `GEMINI_API_KEY` — No Cloud Whisper)
- Generate word-level timestamps `words_<lang>.json` (`[{"w": "word", "a": 0.000, "b": 0.180}, ...]`) using the user's free/existing `GEMINI_API_KEY` (Google Gemini API audio transcription/alignment).
- **STRICTLY BANNED:** Never call paid cloud Whisper APIs (OpenAI Whisper API, Deepgram, AssemblyAI, etc.).
- Verify beat words against `words_<lang>.json` before animating mouths, hits, and word-by-word subtitles.

## 4. SFX, Music & Assets (Free / CC0 Only)
- **STRICTLY BANNED:** Never call paid SFX, music, or stock asset APIs.
- Use `npm run fetch-assets` (free CC0 Poly Haven textures/HDRIs) and user-provided CC0 SFX/music indexed via `audio/sfxlib.py` and mixed with `audio/sound.py`.

## 5. Cloud QA vs. Local Windows RTX GPU Render Gate
- **Allowed in cloud/sandbox ONLY:**
  - `npm run typecheck`
  - WinkLore PASS/FAIL checkers (`npm run check` / `shorts/<name>/checks.ts`)
  - Lightweight 1-frame still QA renders at half resolution using software WebGL:
    ```bash
    npx remotion still shorts/<name>/index.ts <Composition> out/<name>_f<FRAME>.png --frame=<FRAME> --scale=0.5 --gl=swangle --timeout=120000
    ```
- **STRICTLY BANNED:** NEVER run full cloud MP4 renders (`remotion render` of full sequences/videos in the cloud).
- **Handoff & Local Render Command:** Once all checkers PASS and QA stills are approved, always `git commit` and `git push` the short, then output the exact local Windows PowerShell RTX GPU render command with `--concurrency=1`:
  ```powershell
  npx.cmd remotion render shorts/<name>/index.ts <Composition> out/<name>_en.mp4 --crf=16 --gl=angle --concurrency=1 --timeout=120000
  ```
  (If muxing a separate `mix_en.wav` from `audio/sound.py`, also output the exact `ffmpeg` mux command:
  `ffmpeg -y -i out/<name>_en_silent.mp4 -i shorts/<name>/mix_en.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest out/<name>_en.mp4`.)
