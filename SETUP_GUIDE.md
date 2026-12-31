# `toi-style` Upgraded Skill v9 (100% Pure-Code Blender Cycles + Three.js r188 — Zero Image Gen) — Setup Guide

Complete package guide for installing and running the upgraded **`toi-style` v9** skill on another computer (Linux, macOS, or Windows) in **Antigravity**, **Claude**, or standalone from the terminal.

## Package Contents
- **`toi-style/`** — Complete skill folder (`193` files, ~`21 MB`, ready to copy into a `skills/` directory or run locally; `node_modules/` excluded):
  - `SKILL.md` — Main skill instructions (v9 **100% Pure-Code** Blender 4.2 Cycles + Three.js `r188` + yellow-hoodie `#f6c418` hero passport + `@toi-histoire` Deep Research & 5-Step Script Workflow)
  - **`engine_cycles/` (v9 PRIMARY — 100% Pure-Code Blender 4.2.3 LTS Cycles `bpy` + `AgX - Punchy` + OIDN 2.x!)** — `materials_bpy.py` (procedural PBR node trees), `assets_bpy.py` (`BOOLEAN EXACT` cutouts, pleated curtains, **branching `CURVE` trees + 6-vertex ovate 3D leaf blades**, 3D scalloped terracotta roofs, rolling hills, grass), `props_bpy.py` (lockers, CRT bunker console w/ 3D knobs & cable, blast door, **flat real Cycles mirror**, skyline), `sets_bpy.py` (`6` sets + `build_custom_set(spec)`), `render_cycles.py`, `composite_v9.js` (`6/6 PASS` in `14 s`!)
  - **`assets/cycles_plates/` (6 pre-rendered pure-code Cycles plates, ~`7.3 MB`):** `bedroom.png`, `backyard.png`, `bunker.png`, `corridor.png`, `rooftop.png`, `bathroom.png` + `meta.json` (rendered from pure Python math — zero AI image gen!)
  - **`engine25d/` (Zero-Bug Yellow-Hoodie Rig & Validator)** — `character_v8.js` (golden-yellow hoodie `#f6c418`/`#c68406`/`#fff082` + `#12a8ff` cyan drawstrings, unified `#28066a` indigo ink, **hand-over-cuff fix**, `14` cast + `defineCharacter()`), `plate25d.js`, `validator_v8.js` (math **+ real pixel** gate), `showcase_v8.js`
  - **`engine3d/` (v9-Upgraded Live Three.js `r188` + WebGL2 Engine)** — `AgXToneMapping` (`showcase3d.js`), **24-tap Golden-Angle Vogel Disk CoC bokeh** (`post3d.js`, zero 8-tap ghosting!), **branching `TubeGeometry` + alpha-cutout leaf cards `tree3D`/`bush3D`** (`props3d.js`), yellow-hoodie `character3d.js`, `textures.js`, `sets3d.js` (`12` sets + `buildCustomRoom()`), `render3d.py`
  - `engine/` — Untouched 2D Canvas v2 fallback (`core.js`, `character.js`, `sets.js`, `fx.js`, `toi_kit.js`, `continuity.js`, `render.js`, `realism.js`)
  - `library/` — `world1.js` – `world5.js` (2D fallback sets, props, and cast)
  - `references/` — **`pure-code-cycles-guide.md`**, **`prompt-engineering-playbook.md`**, **`v8-production-bible.md`**, `measured-two-videos-analysis.md`, `channel-craft-and-pacing.md`, `channel-research.md`, `realism.md`, `sound.md`, `library.md`, `animation-camera.md`, `style-analysis.md`
  - `scripts/` — `setup.sh`, `align.py`, `make_vo.py`, `voice.py`, `mix.py`, `merge.py`, `qc.py`, `build.sh`
  - `assets/` — Visual references, **`assets/cycles_plates/`**, `assets/plates/`, and CC0 SFX library (`assets/sfx/`)
  - `projects/` — `_template`, `demo_mann_ki_awaaz`, `example_mind_reader`
- **`SETUP_GUIDE.md`** — This guide (cross-platform install & usage)

*(Single-file skill import archive: `toi-style-upgraded-v9.skill`.)*

---

## 1. Install the Skill into Your AI Assistant

### Option A — Antigravity (Project or Global)
1. Extract this zip file.
2. Copy the entire `toi-style/` folder to either:
   - **Global (all projects):** `~/.gemini/config/skills/toi-style/` (Windows: `%USERPROFILE%\.gemini\config\skills\toi-style\`)
   - **Single project (workspace):** `<your-project>/.agents/skills/toi-style/`
3. Verify `SKILL.md` sits directly at `.../skills/toi-style/SKILL.md`.
4. Restart or start a new chat in Antigravity and say: `Use toi-style` (or provide a script/voiceover directly).

### Option B — Claude / Apps Accepting `.skill` Files
- Upload **`toi-style-upgraded.skill`** directly in your app's Skills section, **or** upload/extract `toi-style/` where custom skills are stored.
- Note: `.skill` is just a standard ZIP archive with `toi-style/` as its root folder.

---

## 2. System Requirements (Once Per Machine)

| Tool | Minimum Version | Needed For |
|---|---|---|
| **Node.js** (+ npm) | `18+` (recommended `22`) | Rendering 1080p frames with `@napi-rs/canvas` |
| **Python** (+ pip) | `3.10+` | Voice alignment, mixing, merging, QC |
| **ffmpeg** & **ffprobe** | Any modern build | Audio conversion, H.264/AAC encoding, loudness & strip checks |
| **espeak-ng** *(optional)* | Any modern build | Only needed for the built-in free Hindi AI voice (`make_vo.py`) |

> **Tip:** Work in a **writable copy** of `toi-style/` when creating and rendering videos (for example `~/toi-style-work`), so your installed skill directory stays clean without `node_modules` or render outputs.

### Linux (Ubuntu / Debian)
```bash
# 1. Install system tools
sudo apt-get update
sudo apt-get install -y ffmpeg nodejs npm python3 python3-pip
# Optional: only if using the built-in Hindi AI voice
sudo apt-get install -y espeak-ng

# 2. Copy the skill into a writable working folder
cp -r toi-style ~/toi-style-work
cd ~/toi-style-work

# 3. Install npm + pip dependencies and download models to ~/pov-models
#    Use "novoice" if you always supply your own voiceover MP3/WAV (skips ~300 MB Kokoro TTS download)
bash scripts/setup.sh novoice
#    OR full setup (includes Whisper small + Kokoro Hindi/English TTS):
# bash scripts/setup.sh
```

### macOS (Apple Silicon / Intel)
```bash
# 1. Install system tools via Homebrew
brew install node python ffmpeg espeak-ng

# 2. Copy to a writable folder
cp -r toi-style ~/toi-style-work
cd ~/toi-style-work

# 3. Run setup ("novoice" skips Kokoro TTS)
bash scripts/setup.sh novoice
#    OR full setup:
# bash scripts/setup.sh
```

### Windows (10 / 11)
Use **WSL2 (Ubuntu)** for the easiest experience (follow the Linux steps above), **OR** run natively with **Git Bash** / **PowerShell**:
1. Install system tools (in PowerShell):
   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Python.Python.3.12
   winget install Gyan.FFmpeg
   ```
   *(If you want the built-in AI voice on native Windows, WSL2 is strongly recommended for `espeak-ng` + `phonemizer`.)*
2. Close and reopen your terminal so `node`, `python`, and `ffmpeg` are on `PATH`.
3. Copy `toi-style\` to a writable folder like `C:\toi-style-work\`.
4. Install packages (in PowerShell or Git Bash inside `C:\toi-style-work`):
   ```bash
   npm install --no-audit --no-fund
   python -m pip install -r requirements.txt
   ```
5. Download models into `%USERPROFILE%\pov-models` (or run `bash scripts/setup.sh novoice` from **Git Bash**):
   - Whisper small (for `align.py`): `https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2`
   - Kokoro TTS (optional, for `make_vo.py`): `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2`
   - Extract `.tar.bz2` into `%USERPROFILE%\pov-models\` (you can override the path anytime with the `POV_MODELS` environment variable).

---

## 3. Quick Verification Test

Inside your writable `toi-style-work` folder:

```bash
# Test rendering a single frame from the starter template
node engine/render.js projects/_template still 0.5
# Output: projects/_template/out/s_0.5.jpg

# Test contact sheet generation
node engine/render.js projects/_template sheet 0.3 1.2 2.4 3.2
# Output: projects/_template/out/sheet.png

# Verify the upgraded 12-pass realism module loads cleanly
node -e "const R = require('./engine/realism.js'); console.log('realism.js OK:', Object.keys(R).length, 'exports')"
```

Optional full end-to-end audio+video test (requires Whisper/Kokoro models if running `make_vo.py`):
```bash
python3 scripts/make_vo.py projects/_template
bash scripts/build.sh projects/_template test
# Output: projects/_template/out/test.mp4 (1920x1080, 30 fps)
```

---

## 4. Standard Production Workflow

1. **Create a project** by copying `projects/_template` to `projects/my_video`.
2. **Prepare voiceover:**
   - **Your own voice (recommended):**
     ```bash
     python3 scripts/align.py projects/my_video /path/to/voice.mp3 hi
     ```
     Keeps your original audio timing untouched, writes `vo.wav`, `timings.json`, and `env.json`. Fix the `heard` text against your script — never alter timestamps.
   - **Built-in AI voice (script only):** edit `projects/my_video/script.json`, then run:
     ```bash
     python3 scripts/make_vo.py projects/my_video
     ```
3. **Write `story.js` using the 12-pass realism toolkit:**
   ```js
   const Q = require('../../library/world5.js');
   const R = require('../../engine/realism.js');
   ```
   See **`references/realism.md`** for all 12 passes (`skyDome`, `wetSheen`, `planarReflect`, `applyTexture`, `reliefBevel`, `contactShadow`, `cornerAO`, `gravityDrops`/`mistBank`/`motesCalm`, `glassPane`/`mirrorFog`, `lightBeam`/`depthHaze`, `bounceGlow`/`rimLight`, `filmicGrade`/`actGrade`), plus `bathroom3D`, `scoreBadge`, `safeY`, `breath`, `eyeLife`, and `fgFrame`.
4. **Inspect contact sheets BEFORE full render:**
   ```bash
   node engine/render.js projects/my_video sheet 0.0 1.5 3.0 4.5 ...
   ```
   Open `projects/my_video/out/sheet.png` and check every shot for clipped badges, overlaps, awkward elbows, sliding feet, and blocked faces.
5. **Write `cues.json`** following `references/sound.md` (sparse: `10–15` moments/min, `2–4` in the first `20 s`, stereo `"pan"`, surface-matched cycled footsteps, `hard_stop` before the peak turn, `hear` strictly for mind/score reading).
6. **Build & QC:**
   ```bash
   WORKERS=4 bash scripts/build.sh projects/my_video final_video
   ```
   Outputs `projects/my_video/out/final_video.mp4` (`1920x1080`, `30 fps`, `-14 LUFS`, peak `< -1 dBFS`), runs frame/loudness/sync checks, and runs `qc.py`.
7. **Inspect 3 fps film strips** of the rendered MP4:
   ```bash
   ffmpeg -ss 0 -t 18 -i projects/my_video/out/final_video.mp4 -vf "fps=3,scale=240:-1,tile=9x6" -frames:v 1 strip1.jpg
   ```
8. **Sound-only tweaks** (no video re-render):
   ```bash
   python3 scripts/merge.py projects/my_video/out/final_video.mp4 projects/my_video --sound-only
   ```
9. **Multi-part films:** render each part's `out/picture.mp4`, then join all parts in order:
   ```bash
   python3 scripts/merge.py full/film.mp4 projects/part1 projects/part2 projects/part3
   ```

---

## 5. Model Storage & Environment Variables
- **`POV_MODELS`** — Directory holding `sherpa-onnx-whisper-small` and (optional) `kokoro-multi-lang-v1_0`. Defaults to `~/pov-models`.
- **`WORKERS`** — Number of parallel Node rendering workers (defaults to CPU core count). Lower to `2` on low-RAM laptops (e.g., `WORKERS=2 bash scripts/build.sh ...`).
- **Custom `hear` sound:** drop your own listening cue as `assets/sfx/hear.wav` (or `projects/NAME/hear.wav`) and every `hear` cue automatically uses it.

---

## 6. Troubleshooting
- **Fonts look blocky or missing on Linux/Windows:** `engine/realism.js` uses `"Liberation Sans", "DejaVu Sans", sans-serif`. On Debian/Ubuntu install `fonts-liberation fonts-dejavu-core` if missing.
- **`pip install` fails with `externally-managed-environment`:** use a virtualenv (`python3 -m venv .venv && source .venv/bin/activate`) or pass `--break-system-packages` (which `scripts/setup.sh` already tries as a fallback).
- **`ffmpeg` not found:** verify `ffmpeg -version` and `ffprobe -version` work in a fresh terminal.
- **Permission denied on `apt-get` inside `setup.sh`:** install `ffmpeg` and `espeak-ng` first with `sudo apt-get install -y ffmpeg espeak-ng`, then run `bash scripts/setup.sh`.
- **Interrupted render keeps writing:** check `pgrep -fa render.js` (kill leftover processes) and delete `projects/NAME/out/p*.mp4` before re-running.
- **Slow render on laptop:** check stills/sheets first (fast!), then run full renders with `WORKERS=2` (or CPU core count minus 1) in the background.
- **Want to verify disk sizes:** `assets/` + skill code (including 6 pure-code Cycles plates + 6 illustrated plates) is ~`21 MB`. `sherpa-onnx-whisper-small` is ~`609 MB` compressed; `kokoro-multi-lang-v1_0` is optional.

---

## 7. Primary v9 Mode — 100% Pure-Code Blender 4.2 Cycles + Yellow-Hoodie Rig (`engine_cycles/`)

**ZERO `generate_image`, ZERO external photos!** Every room, tree, roof tile, shadow, mirror reflection, and CRT screen is rendered mathematically by **Blender 4.2.3 LTS Cycles (`AgX - Punchy` + OpenImageDenoise 2.x)** and composited with our crisp `#28066a` yellow-hoodie rig!

```bash
# 1. Optional (only to render NEW custom Cycles locations; 6 plates are already included!):
curl -sL https://download.blender.org/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz -o /tmp/b42.tar.xz
mkdir -p ~/tools && tar -xf /tmp/b42.tar.xz -C ~/tools && mv ~/tools/blender-4.2.3-linux-x64 ~/tools/blender42

# 2. Re-render any benchmark scene (or pass --custom room.json for a brand-new "What If" location):
python3 -u engine_cycles/render_cycles.py --scenes bedroom,backyard,bunker,corridor,rooftop,bathroom --res 1280x720 --samples 20 --out assets/cycles_plates

# 3. Composite golden-yellow hoodie hero + 16-cast support + validator_v8 pixel audit (6/6 PASS in ~14 s!):
node engine_cycles/composite_v9.js
```

- **Full pure-code architecture & GPU speedup tips:** see **`references/pure-code-cycles-guide.md`**.
- **Custom characters for ANY story:** call **`defineCharacter(name, spec)`** from `engine25d/character_v8.js` (7 bodies incl. rounded-belly `stout`, custom tops, hair/tufts/crown/headwear, glasses, mustache, suspenders, props `phone`/`headphones`/`notebook`/`mug`).
- **Exact-match prompt engineering rules:** read **`references/prompt-engineering-playbook.md`**.

### Example Exact-Match v8 Prompt (XML Template — Copy-Paste Ready)
```xml
<project>
  <topic>[e.g. What If You Could Freeze Time For 10 Seconds Every Hour?]</topic>
  <duration>[30s – 20min]</duration>
  <language>[Hinglish Devanagari w/ तुम/तुम्हें/तुम्हारा + standard digits 1,2,3 | OR English]</language>
  <engine>toi-style v8 (engine25d/ illustrated 16:9 plates + crisp #28066a yellow-hoodie character rig)</engine>
</project>
<hero_lock>
  Keep hero EXACTLY on model: bald white round head, directional warm-cream-to-lavender shading, large vertical plum-indigo #24045a pill eyes with two white catchlights, thick rounded capsule brows, BRIGHT GOLDEN-YELLOW hoodie (#f6c418 primary, #c68406 fold/cuff, #fff082 pill highlight), electric cyan-blue (#12a8ff) drawstrings & dashed front pocket, dark indigo pants (#1d1d46), crisp white 3-band sneakers w/ royal blue heel triangle, plump 100% visible white cartoon hands drawn AFTER cuffs, unified #28066a electric purple-indigo outline.
</hero_lock>
<visual_rules>
  - Use dedicated 16:9 EMPTY illustrated 3D plates per location (NO people, NO baked text/scores).
  - Rich vibrant colors, smooth f/1.8 optical bokeh on close-ups, royal-indigo tinted shadows (never pure black or monochrome washes).
  - Match each plate's key light direction on every character (contact shadow + cast shadow + rim-light wrap).
  - Create any new story characters via defineCharacter() with distinct silhouette, body curve, hair, and outfit contrasting the background.
  - Fast pacing: 1.0–2.3 s per shot, tactile inserts, NO captions/subtitles/logos.
</visual_rules>
<audio_rules>
  Voiceover untouched. Sparse diegetic spatial SFX (10–15/min, 2–4 in first 20 s), music 20%, SFX 30%, 5 s fade-in/out, -14 LUFS, peak < -1 dBFS, hard_stop before peak twist, hear cue strictly for mind/score reading.
</audio_rules>
<acceptance_gate>
  1. validator_v8.js passes 100% (0 hand occlusion, 0 clipping/overlap, contrast >= 0.10, sat >= 0.14).
  2. Visually inspect all 1080p key frames + 3 fps strips across the full MP4.
</acceptance_gate>
```

---

## 8. Secondary Fallback — Procedural 3D Mode (`engine3d/` — v8-Patched Three.js + WebGL2)

Use when you specifically want live camera orbits inside procedural 3D sets (patched in v8 with the golden-yellow hero hoodie, fixed hand-over-cuff draw order, unified `#28066a` ink, and flush recessed `bunkerConsole3D`):

### One-Time Extra Setup
Inside your writable `toi-style-work/` directory:
```bash
npm install --no-audit --no-fund three
pip install playwright pillow
# Install Chromium if Google Chrome is not already installed:
#   Linux/macOS: python3 -m playwright install chromium
#   (render3d.py automatically uses /usr/bin/google-chrome if present, else Playwright Chromium.)
```

### Verify All 12 Sets & 14 Cast, Sheet, and Render
```bash
# 1. Render & validate ALL 12 sets + ALL 14 cast + optical DoF + buildCustomRoom()
python3 -u engine3d/render3d.py sheet showcase.jpg --page=/engine3d/showcase3d.html --validate --scale=0.75 0 1 2 3 4 5 6 7 8 9 10 11

# 2. Render contact sheet of your story timeline (with validator3d checks)
python3 -u engine3d/render3d.py sheet sheet3d.jpg --validate --scale=0.67 0.6 5.6 10.6 25.4 35.9 40.5 49.6 58.2

# 3. Render resumable H.264 chunks (2 concurrent workers recommended on 4-core CPU SwiftShader)
python3 -u engine3d/render3d.py chunk projects/my_3d_film 0 160 projects/my_3d_film/out/parts3d/c00.mp4 0.67 17
python3 -u engine3d/render3d.py concat projects/my_3d_film projects/my_3d_film/out/parts3d/c00.mp4 ...

# 4. Or render directly on a fast GPU machine (4 parallel workers)
python3 -u engine3d/render3d.py video projects/my_3d_film 4 0.75

# 5. Mix untouched voiceover + sparse spatial SFX/music (-14 LUFS, peak < -1 dBFS, <10 ms sync)
python3 scripts/merge.py projects/my_3d_film/out/final_3d.mp4 projects/my_3d_film --crf 17
```

- **Custom characters, props & scenes for ANY future video:**
  - Start from **`engine3d/template_story3d.js`** (`?project=projects/NAME&scale=0.75` reads `env.json` automatically).
  - Add any custom character via **`defineCharacter('name', { body, top, col, dk, lt, trim, hair, glasses, beard, bindi, ... })`**.
  - Build any custom room/exterior via **`buildCustomRoom({ width, depth, height, floor, wall, outdoor, props: [...] })`**.
  - Optional cinema boost: drop real Blender `.glb` props or Poly Haven `.hdr` skies into `assets/3d/` using **`engine3d/assets3d.js`** (`loadGLBProp` / `loadHDRSky` automatically fall back to procedural assets if offline).
- **CPU vs GPU performance:** On headless CPU SwiftShader (`gl_scale=0.67` upscaled to `1920x1080`), `engine3d/` renders at `~1.3–2.0 s/frame`. On a hardware GPU (Apple Silicon / NVIDIA / AMD), rendering is typically **10–40× faster**. For everyday fast, film-grade output, prefer **`engine25d/`**.
