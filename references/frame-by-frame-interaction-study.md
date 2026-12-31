# Frame-by-Frame Character–Environment Interaction Study (`@toi-histoire` → `toi-style` v10)

> **Verification & Honesty Notice:**
> This study combines **(A) directly observed 1080p reference frames** preserved in `showcase/v8_vs_v7_vs_ref.jpg`, `showcase/v9_cycles_vs_v7_vs_ref.jpg`, and `showcase/v7_vs_v6_vs_ref.jpg` (bedroom rug/phone hand, bedroom CU, backyard `0$`, hallway pizza delivery, bunker headphones + `ABRI 17`, micro-crop eyes/hands/shoes), and **(B) directly measured full-video telemetry** across `63,460` frames (`1,435` shots) in `references/measured-two-videos-analysis.md` and `references/style-analysis.md`. On `Dec 31, 2026`, the two external Google Drive URLs returned HTML auth/scan pages without raw MP4 bytes, so no unseen frame timestamps are fabricated.

---

## 1. Why Previous Renders Looked "Pasted On Top of a Background Image"
| Version | Root Cause | Visible Failure |
|---|---|---|
| **v7 (raw Three.js)** | Had real 3D parallax & depth occlusion, but used balloon-sphere trees, zero indigo crease ink on architecture, flat un-detailed furniture, and blocky low-tap DoF blur. | Looked like low-poly plastic 3D behind crisp cartoon characters. |
| **v8 (static AI plates)** | Used frozen 2D PNGs behind 2D canvas characters. | Zero 3D parallax, zero furniture/doorway occlusion (characters always float *in front* of desks, counters & doors), zero living background animation. |
| **v9 (static Cycles PNGs)** | Pre-rendered **1 frozen frame per room** at 20 CPU samples + OIDN denoiser + wavy `WaveTexture` wood + ceiling leaks + blank saucer clock + zero ink lines. | Literally a Ken Burns slideshow over waxy AI-looking smudges — worst mismatch with crisp `#28066a`-inked characters. |

**Core Rule of `toi-style` v10:** **NO static background plates, NO Blender Cycles stills, NO `generate_image`.** Every shot runs **LIVE inside Three.js `r188` WebGL2 + Motion `15.1`** with real Z-depth occlusion, unified cel-3D shading & indigo crease lines, directional cast shadows, and continuous animated world motion (`0%` frozen backgrounds).

---

## 2. Character–Environment Interaction Rules (Directly Observed)
1. **Multi-Plane Depth Occlusion (3–5 Z-Layers per Shot):**
   - *Hallway Pizza Reference:* `[open wooden door edge]` → `[hero behind door jamb]` → `[rolling chair + pizza box]` → `[delivery driver arms extending across threshold]` → `[corridor wall + baseboard]`.
   - *Bunker Headphones Reference:* `[foreground angled console + cable]` → `[Professor waist occluded behind console]` → `[yellow headphones lifted in front of hero cheek]` → `[hero body]` → `[checkered floor + barred moonlight wall + ABRI 17 door]`.
   - *Backyard `0$` Reference:* `[foreground swaying grass blades occluding bottom of shoes]` → `[hero + friend + shadow-casting 0$ sign ON concrete walkway]` → `[leafy hedge + flowers]` → `[multi-cluster trees]` → `[yellow/cream pitched-roof houses]` → `[blue sky + clouds]`.
   - **v10 Implementation:** Every character is a `depthTest: true`, `castShadow: true` 3D plane (`createChar3D`) placed at true world `(x, 0, z)` inside the scene. Desks, consoles, door jambs, counters, and grass blades naturally cut across legs/waists with **true perspective parallax** during camera moves.
2. **Anchored Ground Contact & Sun-Aligned Cast Shadows:**
   - Never float a dark oval blindly centered under shoes.
   - Cast a **real `PCFSoftShadowMap` alpha-tested silhouette shadow** (`mesh.customDepthMaterial` with `alphaTest: 0.5`) from the scene's single directional key light onto the exact floor/walkway/rug.
   - Add a **soft sky-indigo (`rgba(32,12,78,0.48)`) directional contact ellipse** stretched opposite `lightDir` so shoes always feel heavy on concrete, wood, or tile — **never pure `#000000`**.
3. **Physical Hand-to-Prop Contact:**
   - Hand is drawn **after** sleeve cuff (`cuffEnd < palmStart`) so all plump mitten fingers wrap cleanly *around* phones, mugs, notebooks, zipper pulls, door handles, and headphones.
   - On POV inserts (bedroom rug phone pick-up): hand wrist shows **4 cuff fold ticks**, **pale-blue directional sleeve sheen**, **lavender crescent shadow on palm**, and casts a **matching diagonal shadow onto the wood planks & woven rug**.
4. **Ambient Color Bounce & Dark-Shot Head Halo:**
   - Characters never stay pure flat `#ffffff` inside colored rooms. Tint character `uTint` subtly toward room ambient (`#fff4de` golden morning, `#eef2ff` daylight, `#c6d4ff` bunker night, `#ffd8d0` sunset, `#d8fff0` kindness) and tuck soft directional **`uRimCol` rim-wrap** strictly along the lit border.
   - On dark bunker/night scenes, enable a **feathered lavender-white outer head halo (`~20 px` eq.)** so `#28066a` ink outlines never melt into dark walls!
5. **Interactive Glass, Mirrors & Phones:**
   - Mirrors render a **real secondary `WebGLRenderTarget` camera** reflecting the hero **every frame** as they walk in, look up, wipe condensation (`uWipe` shader), and react to the amber `41` badge.
   - Phone POV displays a **faint acting face reflection** inside the glossy glass reacting *alongside* the sunset wallpaper and notification card.

---

## 3. Character Motion & Fast Animation Tracking (`Motion 15.1` Deterministic Seek)
Measured cadence across `vid1_iq` (`19:48`) and `vid2_steps` (`22:31`):
- **Duplicate frames:** **`0.0%–1.2%`** — **something moves on every single frame!**
- **Anticipation → Strike → Spring Settle:**
  - Wind-up: `6–9` frames (`anticipate` easing).
  - Strike / turn / pop: `3–5` frames (`snappy` cubic-bezier `0.16, 1, 0.3, 1`).
  - Settle: exact analytical damped harmonic oscillator (`mSpring(t, t0, from, to, { stiffness, damping, mass })`) — **zero accumulator drift across parallel render chunks!**
- **Overlapping Secondary Motion:**
  - Head leads torso turns by `2–4` frames.
  - Cyan drawstrings (`string`), hoodie hem (`sway`), and chest breathing (`bob`) trail with damped phase lag.
- **Walk Grounding:**
  - Side walks (`walkSide`) lock the planted foot directly to real world displacement so sneakers **never ice-skate**.
  - Front walks (`walkFront`) alternate `1.9 steps/s` with hip shift, slight lean, and swinging arms.
- **Eyes, Blinks & Lip-Sync:**
  - **Half-lid `deadpan` (`open: 0.44`)** is the hero's default calm expression (makes wide `shock` eyes hit 3× harder!).
  - Micro eye shifts (`mEyeLife`) prevent dead staring during holds.
  - Natural blinks every `2.4–3.9 s` (`mBlink(t, seed)` — **never blink neighboring characters on the exact same frame!**).
  - Mouth flips cleanly every `2–4` frames driven by smoothed `env.json` RMS (`mTalk`).
- **Fear & Impact:**
  - Fear = subtle high-frequency `7 Hz` crouch + `2-unit` tremble + sweat drop (never frantic full-screen shaking).
  - Impact shake = `mImpactShake` decaying cleanly to `0` within `0.4 s`.

---

## 4. Environment Design, Texture Grammar & Consistency Lock
- **Unified Ink Linework (Stylized Cel-3D):**
  - Characters: bold **`#28066a`** dark purple-indigo ink (NEVER pure `#000`).
  - **Near/Midground 3D Architecture & Props:** subtle **`#28066a` / `#220e4a`** crease lines via `PROP.addInkEdges(root, col, 34, 0.28–0.34)` — skipped on spheres, foliage cards, glass, planes, and distant blurred skyline so **far background stays soft and painterly** (matching `REF: Bedroom`!).
- **Crisp Procedural `CanvasTexture` Surfaces (ZERO denoiser mush, ZERO wavy wood):**
  - Planks: crisp straight wood boards with staggered seams + subtle linear grain + tangent-space OpenGL normal map (`NoColorSpace`).
  - Tiles / Terrazzo: crisp square/checkerboard grout lines + speckled terrazzo chips + calibrated roughness (`0.22–0.38`).
  - Plaster: clean warm pastel gradients + ultra-subtle stipple (never blotchy Musgrave clouds!).
  - Foliage: branching `CatmullRomCurve3`/`TubeGeometry` trunks + `InstancedMesh` painted multi-leaf alpha-cutout cards with veins + `customDepthMaterial` (casting real dappled leaf shadows!).
- **Mandatory Lived-In Details (Every Room):**
  - Corridor: lockers w/ louver vents + handles, noticeboard posters, cardboard boxes/plants on top, left sunlit window bays + radiators, exit sign, **live ticking hallway clock**, **distant passing students**, swaying outside trees + clouds!
  - Classroom: green chalkboard w/ crisp math/diagrams + wood tray, **live ticking clock**, **spinning 3-blade ceiling fan**, wall posters, beveled wood/steel desks & chairs, **sunlit outside tree + drifting clouds**!
  - Kitchen: checker tile floor, sage backsplash, cabinets + knobs, teal fridge, stove + steaming pot, spice jars, **live ticking clock**, **swaying pendant lamp**, sunlit window!
  - Bedroom: lavender plaster + white dado/crown molding, rocket poster, **swaying bunting flags**, bed w/ puffy pillow & folded blanket, bookshelf, desk, woven rug, sunlit right window + neighbor house + **swaying tree + clouds**!
  - Bunker: concrete walls + teal tile dado, yellow-framed `ABRI 17` bulkhead door, high barred moonlight windows, **live animated radar + oscilloscope CRT console + blinking LEDs**, pulsing beacon!
  - Bathroom: dark-indigo grout slate tiles, vanity/sink/chrome faucet, **live animated falling water drip**, **rising steam wisps**, soap/toothbrush cup/towel rail/switch, **live `WebGLRenderTarget` mirror reflection + fog-wipe shader**!
  - Backyard: cobblestone walkway, lush lawn + grass blades occluding shoes, trimmed leafy hedge + flowers, **swaying multi-leaf trees**, pitched-roof neighbor houses, **drifting sky clouds**, **shadow-casting `0$` sign**!
  - Rooftop/Street: sunset gradient sky + **drifting twilight clouds** + **blinking red tower beacons** + **spinning AC fan** + warm string lights + street cars & lamps!
- **180° Continuity Lock:**
  - Same room geometry, door positions, poster slots, tile pattern, `keyDir`, and cast outfit states across reverse angles.
  - Character left/right screen positions never swap awkwardly inside the same dialogue beat.

---

## 5. Lighting, Color Grading & Atmosphere (Per Act)
| Act Mood | Key / Fill | Grade (`post3d.js` + `AgX`) | Shadows |
|---|---|---|---|
| `morning` | Warm gold `#ffcf88` sun right/left + cream sky | `contrast 1.12, sat 1.14, warmHi [1.06,1.01,0.90]` | Warm lavender-plum (`#160a34` toe) |
| `daylight` | Balanced sun `#ffe0ad` + sky `#b8d4ff` | `contrast 1.13, sat 1.15` | Soft cool sky indigo |
| `sunset` | Low amber `#ffaa72` + magenta sky | `contrast 1.15, sat 1.18, tone #ff9c66` | Deep violet |
| `betrayal` | Harsh angled key + crimson wash | `contrast 1.24, sat 1.20, tone #5c0c24 (0.16)` | Deep burgundy-indigo |
| `silence` | Cold desaturated drop + calm dust | `sat 0.68, tone #141a50 (0.24), exp 0.84` | Navy indigo |
| `kindness` | Soft warm amber + emerald mint glow | `contrast 1.11, sat 1.16, tone #8ef5c8 (0.03)` | Gentle teal-violet |
| `bunker` / `night` | Cyan-blue moonlight + warm console/bulb accent | `contrast 1.22, tone #18144a, vig 0.42` | Deep electric indigo (NEVER `#000`!) |

- **Volumetric depth:** diagonal additive sunbeams (`godRay`) matching key window angle + drifting dust motes (slowed to `0.14×` during silent shock beats!).
- **Optical DoF Bokeh:** resolution-scaled **24-tap Golden-Angle Vogel Disk** CoC blur reading real `DepthTexture` — foreground guard stops sharp hero edges from bleeding halos into blurred walls!

---

## 6. Camera Language & Things Commonly Forgotten
- **One continuous motivated move per shot (`mCamera`)** — slow push-in, gentle truck, subtle tilt-up/pull-back — **still moving at the cut**, never parked dead.
- **Organic handheld micro-drift (`mNoise`)** reduced to `0.18×` during silent emotional holds.
- **Shot-size rotation (`1.2–1.9 s` median, `32–42 shots/min` in hooks):** `WS → MS → OTS (blurred near shoulder!) → CU (bokeh!) → INSERT (0.9–1.4 s tactile prop!) → LOW POWER → ECU → Deadpan MS`.
- **Match cuts & foreground wipes:** cut cleanly `0.05–0.15 s` before the spoken word; hide location jumps with a passing blurred shoulder/doorjamb/leg wipe.
- **Extra craft details often missed:**
  - **Opening white bloom flash** (`0.0–0.4 s` / hook impact) or instant clickable Frame-1 hero hook.
  - **Blueprint / rule-card / area-chart inserts** with cartoon pointing finger whenever narration explains numbers, plans, or rules.
  - **CCTV timelapse angle** (elevated overhead desaturated teal/amber + `REC` dot) to compress hours into seconds.
  - **Headroom rule:** keep generous space above heads so floating badges (`12`, `100`, `96`, `41`) never clip frame edges.
  - **Automated Motion-Delta Gate (`validator3d.js`):** verify `frame(t)` vs `frame(t + 0.5 s)` differs meaningfully in background pixels so a frozen background can **never** sneak into a final MP4!
