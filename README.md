# toi-style (v7) — Universal Hybrid 3D + 2D Cinematic Story Video Skill

Complete upgraded **`toi-style` v7** skill package with both:
- **`engine3d/` (v7 — Universal Composable Three.js + WebGL2):** OpenGL tangent-space normal maps (`textures.js`), `#28066a` electric purple-indigo cel character rig with `14` built-in characters + `defineCharacter()` (`character3d.js`), beveled `RoundedBoxGeometry` props & organic clustered trees/hedges/grass + shadow-casting `0$` text (`props3d.js`), `12` complete sets including `bedroom`, `backyard`, `bunker`, `corridor`, `kitchen`, `classroom`, `canteen`, `bathroom` (live mirror + condensation fog wipe), `street`, `rooftop`, `void`, `deskInsert` + data-driven `buildCustomRoom(spec)` (`sets3d.js`), optional `.glb`/`.hdr` drop-in loader (`assets3d.js`), `DepthTexture` optical DoF & lifted `#160a34` indigo blacks (`post3d.js`), zero-error validator (`validator3d.js`), reusable starter (`template_story3d.js`), 12-scene showcase (`showcase3d.{html,js}`), 37-shot demo timeline (`story3d.js`), and Playwright renderer (`render3d.py`).
- **`engine/` (v2 — Fast 2D Canvas Engine):** Untouched 2D renderer, 12-pass cinematic realism (`realism.js`), `toi_kit.js`, `fx.js`, `continuity.js`, and `library/world1–5.js`.

## Structure
- `SKILL.md` — Main skill definition & workflow rules (locked Welcome notice preserved verbatim)
- `SETUP_GUIDE.md` — Full cross-platform setup guide (Linux, macOS, Windows)
- `INSTALL.md` — Original quick install guide
- `engine3d/` — Universal Hybrid 3D Three.js engine (v7)
- `engine/` — 2D Canvas + 12-pass realism engine (v2)
- `library/` — 2D sets, props, and cast (`world1.js`–`world5.js`)
- `references/` — Channel research, two-video frame-by-frame analysis, realism, sound, camera, and library docs
- `scripts/` — Setup, Whisper alignment, TTS, audio mixing, merging, and QC scripts
- `assets/` — Visual style references & CC0 SFX library
- `projects/` — `_template`, `demo_mann_ki_awaaz`, `example_mind_reader`, plus `secret_score` (`v1`, `v5`, `3d`) project sources & audio
- `showcase/` — v7 12-scene proof sheet, `v7_vs_v6_vs_ref.jpg` comparison, and `1080p` stills
- `dist/` — Ready-to-import `toi-style-upgraded-v7.zip` and `toi-style-upgraded-v7.skill` archives

## Quick Start
See **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** for full instructions.

```bash
# Install 2D + audio deps
bash scripts/setup.sh novoice

# Install 3D deps (optional, for engine3d/)
npm install --no-audit --no-fund three
pip install playwright pillow

# Validate & render the 12-scene + 14-cast v7 showcase
python3 -u engine3d/render3d.py sheet showcase.jpg --page=/engine3d/showcase3d.html --validate --scale=0.75 0 1 2 3 4 5 6 7 8 9 10 11
```

## Showcase
![v7 12-scene showcase](./showcase/v7_showcase_sheet.jpg)
![v7 vs v6 vs reference](./showcase/v7_vs_v6_vs_ref.jpg)
