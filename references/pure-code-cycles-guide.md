# Pure-Code Cinema Engine Guide (v9 — ZERO Image Generation)

Built 100% in code using **Blender 4.2.3 LTS Cycles (`bpy`)** + **Three.js `r188` WebGL2** + **`@napi-rs/canvas`**.
**Zero `generate_image`, zero external photos, zero downloaded `.hdr`/`.glb` files.**

---

## 1. Architecture Overview

| Layer | Module | Engine / Technique |
|---|---|---|
| **Procedural PBR Materials** | `engine_cycles/materials_bpy.py` | Blender 4.2 `Principled BSDF v2` node trees: Noise, Voronoi, Wave, Brick, Bump, `Coat Weight`, `Sheen Weight`, `Subsurface Weight`, `samples=1` crease AO, thin architectural glass (`Is Shadow Ray` bypass), pure-math packed Python textures (`rocket`, `radar`, `scope`). |
| **Beveled Architecture & Foliage** | `engine_cycles/assets_bpy.py` | `BOOLEAN EXACT` window/door cutouts, beveled sills & mullions, pleated sine-wave curtains, **recursive branching `CURVE` trees + 6-vertex ovate 3D leaf blades** (ZERO spheres/icosahedrons — casts real dappled leaf shadows!), rolling hills, **3D scalloped terracotta roof rows**, curved grass clumps. |
| **Hero Props** | `engine_cycles/props_bpy.py` | Chamfered red school lockers w/ louvers & chrome handles, angled bunker CRT console (radar + oscilloscope + 3D knobs + glowing buttons + coiled cable), blast door w/ torus wheel lock & rivets, porcelain bathroom vanity w/ curved chrome gooseneck faucet & **real metallic Cycles mirror**, stylized 18-building city skyline. |
| **6 Hero Sets + Custom Builder** | `engine_cycles/sets_bpy.py` | `bedroom`, `backyard`, `bunker`, `corridor`, `rooftop`, `bathroom` + JSON **`build_custom_set(spec)`** for any future "What If" room/exterior. Uses **Nishita physical sky**, `AgX - Punchy`, and **OpenImageDenoise (OIDN 2.x)**. |
| **Headless Cycles Runner** | `engine_cycles/render_cycles.py` | Auto-detects `blender42` or system `blender`, renders PNG plates + `meta.json` (`keySide`, `rimColor`, `exposure`, timing). |
| **Crisp Yellow-Hoodie Compositor** | `engine_cycles/composite_v9.js` | Composites supersampled `#28066a` cel rig (`character_v8.js`, golden-yellow hoodie `#f6c418`, zero cuff-over-hand occlusion) over Cycles plates + grounded contact/cast shadows + `0$` shadow signs + `validator_v8.js` real pixel audit. |
| **Live Three.js WebGL2 Upgrades** | `engine3d/{post3d,props3d,showcase3d}.js` | Upgraded from `ACESFilmic` -> **`AgXToneMapping`**, 8-tap Poisson -> **24-tap Golden-Angle Vogel Disk CoC bokeh** (foreground bleed guard), and icosahedron trees/bushes -> **branching `TubeGeometry` + painted alpha-cutout leaf cards (`alphaTest: 0.42`, `customDepthMaterial`)**. |

---

## 2. Quick Commands

```bash
# 1. Install official Blender 4.2.3 LTS (includes Cycles + OpenImageDenoise + AgX - Punchy)
#    (Linux x64 — extract into ~/tools/blender42; macOS/Windows: install Blender 4.2 LTS normally)
curl -sL https://download.blender.org/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz -o /tmp/b42.tar.xz
mkdir -p ~/tools && tar -xf /tmp/b42.tar.xz -C ~/tools && mv ~/tools/blender-4.2.3-linux-x64 ~/tools/blender42

# 2. Render all 6 pure-code Cycles benchmark plates (1280x720 @ 20-32 samples + OIDN)
python3 -u engine_cycles/render_cycles.py --scenes bedroom,backyard,bunker,corridor,rooftop,bathroom --res 1280x720 --samples 20 --out assets/cycles_plates

# 3. Render a custom "What If" room from JSON
python3 -u engine_cycles/render_cycles.py --custom my_room.json --res 1920x1080 --samples 36 --out assets/cycles_plates

# 4. Composite yellow-hoodie hero + 16-cast support + pixel validation + comparison sheet
node engine_cycles/composite_v9.js
```

---

## 3. Why `AgX - Punchy` Beats `ACESFilmic` for Yellow-Hoodie Cartoons
- **ACESFilmic** skews saturated golden-yellows toward orange/desaturated pastel in bright sun.
- **AgX - Punchy** (both Blender 4.2 Cycles and Three.js `r188` `THREE.AgXToneMapping`) preserves clean white walls, natural highlight roll-off, rich indigo shadows, and vibrant `#f6c418` golden-yellow hoodie chroma.

## 4. Honest Performance Note (CPU vs GPU)
- On a **4-core CPU VM** (`1280x720`, `20` adaptive samples + OIDN 2.x, `ao.samples = 1`): expect ~`35–90 s/plate` depending on leaf/glass complexity.
- On a **hardware GPU** (RTX / Apple Silicon Metal): identical plates at `1920x1080`, `48–64` samples render in **~1–4 seconds** — fast enough for animated multi-angle camera pans and full pure-code movies!
- **Workflow Tip:** Render **one master Cycles plate per camera angle** (since backgrounds are mostly static per 1.5–2.3 s cut!), then composite animated `30 fps` character acting, lip-sync, Ken Burns push-in, dust motes, and `0$` props at **~25–40 fps** via `@napi-rs/canvas`!
