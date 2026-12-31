# toi-style (v9) — 100% Pure-Code Blender 4.2 Cycles + Three.js r188 (Zero Image Gen)

Complete upgraded **`toi-style` v9** skill package for creating hyper-detailed, `@toi-histoire`-matching **"What If"** animated story videos (`1920x1080`, `30 fps`, MP4) **100% in code** — **ZERO `generate_image`, ZERO external photos, ZERO downloaded `.glb`/`.hdr` files** — starring the **golden-yellow hoodie hero (`#f6c418`)** with electric cyan-blue drawstrings (`#12a8ff`) and unified `#28066a` electric purple-indigo ink outlines.

- **`engine_cycles/` (v9 PRIMARY — 100% Pure-Code Blender 4.2.3 LTS Cycles `bpy` + `AgX - Punchy` + OpenImageDenoise 2.x!):**
  - `materials_bpy.py` — Procedural `Principled BSDF v2` shader nodes (Noise, Voronoi, Wave, Brick, Bump, `Coat Weight`, `Sheen Weight`, `Subsurface Weight`, `samples=1` crease AO, architectural shadow-bypass glass, pure-math packed `rocket`/`radar`/`scope` textures).
  - `assets_bpy.py` & `props_bpy.py` — `BOOLEAN EXACT` recessed window/door cutouts, pleated sine-wave curtains, **recursive branching `CURVE` trees + 6-vertex ovate 3D leaf blades** (NO spheres/icosahedrons — casts real dappled leaf shadows!), **3D scalloped terracotta roof rows**, rolling hills, `3,200` curved grass blades, crimson beveled lockers, CRT bunker console (flush radar/oscilloscope + brass knobs + glowing buttons + coiled cable), blast door w/ red torus wheel lock, and **flat undistorted real Cycles bathroom mirror**.
  - `sets_bpy.py` — `6` hero benchmark sets (`bedroom`, `backyard`, `bunker`, `corridor`, `rooftop`, `bathroom`) + JSON **`build_custom_set(spec)`** for ANY future "What If" room/exterior using **Nishita physical sky** & **`AgX - Punchy`**.
  - `render_cycles.py` — Headless Blender runner outputting plates + `meta.json`.
  - `composite_v9.js` — Composites crisp supersampled `#28066a` cel characters (`engine25d/character_v8.js`) over pure-code Cycles plates + grounded contact/cast shadows + `0$` shadow signs + `validator_v8.js` real pixel gate (**`6/6 PASS` in `14 s`!**).
- **`assets/cycles_plates/`** — `6` included pure-code Blender Cycles plates (`1280x720`, `20` adaptive samples + OIDN 2.x, `meta.json`).
- **`engine3d/` (v9-Upgraded Live Three.js `r188` + WebGL2):** Upgraded to **`THREE.AgXToneMapping`**, **24-tap Golden-Angle Vogel Disk CoC bokeh** (foreground bleed guard, zero 8-tap ghosting!), and **branching `TubeGeometry` + painted alpha-cutout leaf cards (`alphaTest: 0.42`, `customDepthMaterial` dappled shadows)** on `tree3D` & `bush3D`.
- **`engine25d/`** — Zero-bug golden-yellow hoodie cel rig (`hand-over-cuff` fix, `14` built-in cast + `defineCharacter()`), `plate25d.js`, and real pixel `validator_v8.js`.
- **`engine/`** — Untouched 2D Canvas v2 fallback (`realism.js`, `toi_kit.js`, `fx.js`, `continuity.js`).

## Quick Start
See **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** and **[references/pure-code-cycles-guide.md](./references/pure-code-cycles-guide.md)**.

```bash
# Composite yellow-hoodie hero + custom cast over the 6 included pure-code Cycles plates (6/6 PASS!)
node engine_cycles/composite_v9.js

# Re-render or add custom pure-code Blender 4.2 Cycles sets (zero AI image gen!)
python3 -u engine_cycles/render_cycles.py --scenes bedroom,backyard,bunker,corridor,rooftop,bathroom --res 1280x720 --samples 20 --out assets/cycles_plates
```

## Showcase (100% Pure Code — ZERO Image Generation)
![v9 Cycles 6-scene showcase](./showcase/v9_cycles_sheet.jpg)
![v9 Cycles vs v7 vs reference](./showcase/v9_cycles_vs_v7_vs_ref.jpg)
