# `toi-style` v10 — 100% Pure-Code Live Interactive `Three.js r188` + `Motion 15.1`

Make hyper-detailed, cinematic 16:9 (`1920x1080`, `30 fps`) **yellow-hoodie `@toi-histoire`-style** story videos **100% in code** — **ZERO image generation, ZERO static background PNGs, ZERO frozen Blender Cycles plates!**

## What Changed in v10
- **Live Interactive `Three.js r188` + `Motion 15.1` ONLY (`engine3d/`):** Every background moves and breathes on every frame (`42%–86%` verified pixel motion across `1.2 s` — zero Ken Burns slides!).
- **New `engine3d/motion3d.js`:** Official `motion@15.1.0` + `motion/three` (`threeEffect`) paired with deterministic analytically solved spring physics (`mSpring`, `mTrack`, `mStagger`, `mCamera`, `mImpactShake`, `mBreath`, `mEyeLife`, `mBlink`, `mTalk`) so live previews and parallel headless chunk renders match frame-for-frame.
- **Unified `#28066a` Indigo Crease Ink (`PROP.addInkEdges`):** Subtle dark-indigo architectural lines unify lockers, desks, chairs, cabinets, windows, doors, and props directly with cartoon characters (while skipping spheres, foliage, glass, planes & distant skylines so depth stays painterly).
- **True 3D Character-in-World Occlusion & Grounding:** Characters (`depthTest: true`, `castShadow: true`, `customDepthMaterial`) stand *behind* classroom desks, bunker consoles, and foreground grass, cast sun-aligned directional shadows, and carry a soft 8-tap feathered lavender-white outer head halo on dark scenes.
- **Living Animated World Props (`animateSet`):**
  - Live numbered `clock3D` (hour, minute & ticking second hands)
  - Spinning ceiling fan (`classroom`) & rooftop AC fan (`rooftop`)
  - Branching `CatmullRomCurve3` / `TubeGeometry` trees with painted alpha-cutout leaf cards swaying in the wind
  - Drifting `cloudBand3D` across windows, backyard, street & rooftop skies
  - Rising `steamWisps3D` (`kitchen` pot & `bathroom` sink)
  - Live animated `bunkerConsole3D()` (rotating green radar sweep + scrolling oscilloscope CRT + blinking LEDs!)
  - Live `WebGLRenderTarget` bathroom mirror reflection + fog-wipe shader + animated falling water drip
  - Blinking red tower beacons (`rooftop`), swaying bunting (`bedroom`), swaying pendant (`kitchen`), distant walking student (`corridor`)
- **24-Tap Golden-Angle Vogel Optical DoF Bokeh (`post3d.js`)** + **`AgX` Tone Mapping** + **`validator3d.js`** (`measureMotionDelta` + `checkFrameLook` + scene/NaN/badge/WebGL error checks).
- **Deep Verified Reference Study:** See `references/frame-by-frame-interaction-study.md`.

## Quick Start
```bash
npm install                   # installs three@0.188.0, motion@15.1.0, @napi-rs/canvas
pip install playwright pillow # headless WebGL2 capture
bash scripts/setup.sh         # audio/Whisper tools (pass `novoice` if using own VO)

# Verify all 12 live 3D sets + 14 cast + automated validator
python3 -u engine3d/render3d.py sheet showcase.jpg --page=/engine3d/showcase3d.html --validate --scale=0.67 0 1 2 3 4 5 6 7 8 9 10 11
```

## Locked Branding
Read `SKILL.md` — the `Welcome to Zero Cost AI YouTube Channel` greeting and lock block are preserved verbatim.
