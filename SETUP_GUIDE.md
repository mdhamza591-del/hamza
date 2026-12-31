# `toi-style` v10 Setup Guide — Live Interactive `Three.js r188` + `Motion 15.1`

This guide sets up **`toi-style` v10** on any Linux, macOS, or Windows (WSL2 recommended) machine with **zero image generation**, **zero static background plates**, and **zero Blender dependency**.

## 1. Prerequisites
- **Node.js 20+** & `npm`
- **Python 3.10+** & `pip`
- **FFmpeg & FFprobe** on `PATH`
- **Google Chrome / Chromium** (Playwright can install Chromium automatically if absent)

## 2. Install Dependencies
From inside the extracted `toi-style` folder:
```bash
npm install
pip install -r requirements.txt
pip install playwright pillow
playwright install chromium   # skip if google-chrome is already installed
```
Verify installed versions:
```bash
node -e "console.log('three', require('./node_modules/three/package.json').version, '| motion', require('./node_modules/motion/package.json').version)"
ffmpeg -version | head -n 1
```
Expected: `three 0.188.0 | motion 15.1.0` (or compatible newer patch).

### Optional Voice/Alignment Tools
- If you **supply your own voiceover MP3/WAV**:
  ```bash
  bash scripts/setup.sh novoice
  ```
- If you want **built-in Whisper alignment + free Hindi TTS**:
  ```bash
  bash scripts/setup.sh
  ```

## 3. Verify the Live 3D + Motion Engine
```bash
python3 -u engine3d/render3d.py sheet showcase.jpg \
  --page=/engine3d/showcase3d.html --validate --scale=0.67 \
  0 1 2 3 4 5 6 7 8 9 10 11
```
You should see:
- `errors=0` (zero console/page errors — confirms native ES `importmap` resolved `three`, `motion`, `motion/three`, `framer-motion/dom`, `motion-dom`, `motion-utils` cleanly)
- `{"ok": true, "count": 0, "issues": []}`
- A 12-tile contact sheet showing **all 12 live 3D sets** (`bedroom`, `backyard`, `bunker`, `corridor`, `kitchen`, `classroom`, `canteen`, `bathroom`, `street`, `rooftop`, `deskInsert`, `castLineup`) with indigo `#28066a` crease ink, golden-yellow hoodie hero (`#f6c418`), true desk/console/grass occlusion, live mirror reflection, optical DoF bokeh, and live CRT radar.

## 4. Render a Video (Zero Static Plates!)
1. Align your untouched voiceover:
   ```bash
   python3 scripts/align.py projects/MY_VIDEO voice.mp3 hi
   ```
2. Copy `engine3d/template_story3d.js` → build shots using:
   - `mCamera(...)`, `mSpring(...)`, `mTrack(...)`, `mStagger(...)`, `mBreath(...)`, `mEyeLife(...)`, `mBlink(...)`, `mTalk(...)` from `./motion3d.js`
   - `animateSet(built, t, { silent })` from `./sets3d.js` (animates clocks, fans, trees, clouds, steam, radar CRT, beacons, drip, lamps, and dust every frame!)
   - `buildCustomRoom(spec)` + `defineCharacter(name, spec)` for any new location or character
3. Render contact sheets first & inspect EVERY shot + motion-delta pairs (`t`, `t+0.7s`, `t+1.3s`) before committing to full chunk rendering.
4. Render resumable H.264 chunks:
   ```bash
   python3 -u engine3d/render3d.py chunk projects/MY_VIDEO 0 160 projects/MY_VIDEO/out/parts3d/c00.mp4 0.67 17
   python3 -u engine3d/render3d.py concat projects/MY_VIDEO projects/MY_VIDEO/out/parts3d/c00.mp4 ...
   python3 scripts/merge.py out/final.mp4 projects/MY_VIDEO --crf 17
   ```
5. Verify QC: `1920x1080`, `30 fps`, exact frame count, `-14 LUFS`, peak `< -1 dBFS`, `0` black frames, `< 10 ms` voice sync, **`measureMotionDelta` `moving: true` on every shot**, and visually inspect `3 fps` film strips across the entire MP4.

## 5. Key Files
- `SKILL.md` — master rules (keep `Welcome to Zero Cost AI YouTube Channel` lock block intact)
- `engine3d/motion3d.js` — Motion `15.1` + deterministic seek-by-`t` physics
- `engine3d/sets3d.js` — 12 live sets + `buildCustomRoom()` + `animateSet()`
- `engine3d/props3d.js` — leaf-card trees, `clock3D`, `cloudBand3D`, `steamWisps3D`, live CRT `bunkerConsole3D`, `addInkEdges()`
- `engine3d/character3d.js` — golden-yellow hoodie `#f6c418` rig + directional contact shadow + 8-tap dark-shot head halo
- `engine3d/post3d.js` — 24-tap Golden-Angle Vogel optical DoF + `AgX` act color grades
- `engine3d/validator3d.js` — runtime checks + `measureMotionDelta()` + `checkFrameLook()`
- `references/frame-by-frame-interaction-study.md` — full verified `@toi-histoire` interaction & motion bible
