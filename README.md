# toi-style (v8) — Hybrid Illustrated 2.5D Plates + Crisp Yellow-Hoodie Rig

Complete upgraded **`toi-style` v8** skill package for creating hyper-detailed, `@toi-histoire`-matching **"What If"** animated story videos (`1920x1080`, `30 fps`, MP4) with the **golden-yellow hoodie hero (`#f6c418`)**, electric cyan-blue drawstrings (`#12a8ff`), and unified `#28066a` electric purple-indigo ink outlines.

- **`engine25d/` (v8 PRIMARY DEFAULT — Pure Node `@napi-rs/canvas`, 10–40× faster than CPU WebGL2!):**
  - `character_v8.js` — Zero-bug cel rig: **golden-yellow hoodie hero** (`#f6c418` / `#c68406` / `#fff082`), **hand-over-cuff draw order fix** (`cuffEnd=4 < palmStart=12`, zero erased palms!), unified `#28066a` ink widths, rounded `stout` belly contour + curve-hugging suspenders (`professor`), snug chin-hugging collar, directional warm-cream-to-lavender face shading, props (`phone`, `headphones`, `notebook`, `mug`), `crown` headwear, `14` built-in cast + **`defineCharacter(name, spec)`** for any future character.
  - `plate25d.js` — Ken Burns zoom/pan/drift, **silky progressive bilinear pyramid bokeh** (zero 8-tap Poisson ghosting!), sky-indigo contact + directional cast shadows, soft rim-light wrap, volumetric dust motes, swaying foreground grass, extruded shadow-casting `0$` signs, headroom-clamped score badges, lifted `#160a34` indigo blacks.
  - `validator_v8.js` — Math **+ real pixel** zero-mistake gate (`NaN`, floor grounding w/ `isCloseUp`, hand-occlusion audit, badge overlap/headroom, `meanL`, `contrast >= 0.10`, `sat >= 0.14`, anti-monochrome wash).
  - `showcase_v8.js` — Renders all 6 plates + `16`-cast lineup + `v8_vs_v7_vs_ref.jpg` (`7/7 PASS` in ~`19 s`).
- **`assets/plates/` (6 included `16:9` high-craft stylized 3D empty plates, ~`4.0 MB`):** `bedroom.jpg`, `backyard.jpg`, `bunker.jpg`, `corridor.jpg`, `rooftop_sunset.jpg`, `bathroom_mirror.jpg` (zero people, zero baked text). Generate new empty plates for ANY "What If" location using `references/v8-production-bible.md`.
- **`engine3d/` (v8-patched Optional Three.js + WebGL2 Fallback):** `character3d.js` (patched w/ golden-yellow hero hoodie, hand-over-cuff fix, unified `#28066a` ink), `props3d.js` (patched flush recessed `bunkerConsole3D`), `textures.js`, `sets3d.js` (`12` sets + `buildCustomRoom()`), `assets3d.js`, `post3d.js`, `validator3d.js`, `template_story3d.js`, `showcase3d.{html,js}`, `story3d.js`, `render3d.py`.
- **`engine/` (v2 — Untouched 2D Canvas Fallback):** Fast 2D renderer, 12-pass cinematic realism (`realism.js`), `toi_kit.js`, `fx.js`, `continuity.js`, and `library/world1–5.js`.

## Structure
- `SKILL.md` — Main skill definition & workflow rules (locked Welcome notice preserved verbatim)
- `SETUP_GUIDE.md` — Full cross-platform setup guide (Linux, macOS, Windows) + v8 XML prompt template
- `INSTALL.md` — Original quick install guide
- `engine25d/` — **v8 Primary Hybrid Illustrated 2.5D engine**
- `assets/plates/` — **6 included `16:9` empty stylized 3D illustrated background plates**
- `engine3d/` — v8-patched optional Three.js + WebGL2 3D engine
- `engine/` — 2D Canvas + 12-pass realism fallback engine
- `library/` — 2D sets, props, and cast (`world1.js`–`world5.js`)
- `references/` — **`prompt-engineering-playbook.md`** (verified 2025–2026 exact-match prompting research), **`v8-production-bible.md`**, channel research, two-video frame-by-frame analysis, realism, sound, camera, and library docs
- `scripts/` — Setup, Whisper alignment, TTS, audio mixing, merging, and QC scripts
- `assets/` — Visual style references, `plates/`, & CC0 SFX library
- `projects/` — `_template`, `demo_mann_ki_awaaz`, `example_mind_reader`, plus `secret_score` project sources & audio
- `showcase/` — **v8 showcase sheet, `v8_vs_v7_vs_ref.jpg`, `16`-cast lineup, and all `1080p` frames** (plus v7 archive)
- `dist/` — Ready-to-import **`toi-style-upgraded-v8.zip`** and **`toi-style-upgraded-v8.skill`** archives

## Quick Start
See **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** for full cross-platform instructions.

```bash
# Install 2D/2.5D + audio deps
bash scripts/setup.sh novoice

# Run the v8 showcase & validator_v8 pixel audit (7/7 PASS in ~19 s)
node engine25d/showcase_v8.js
```

## Showcase
![v8 7-scene showcase](./showcase/v8_showcase_sheet.jpg)
![v8 vs v7 vs reference](./showcase/v8_vs_v7_vs_ref.jpg)
![v8 16-character cast lineup](./showcase/v8_cast_lineup.png)
