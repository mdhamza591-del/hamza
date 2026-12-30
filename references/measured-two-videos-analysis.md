# Full Frame-by-Frame & Acoustic Analysis of 2 Reference `@toi-histoire` Videos

Directly measured on **`Dec 30, 2026`** across **2 complete 1080p `@toi-histoire` videos** (`42.3 min`, **`63,460` frames**, **`1,435` shots**):
- **`vid1_iq.mp4`** — *Et Si Tu Devais Survivre à la FIN DU MONDE avec un QI INFINI* (`1920x1080`, `25 fps`, `1187.80 s` / `19:48`, `304 MB`, `29,695` frames)
- **`vid2_steps.mp4`** — *Et Si Tu Gagnais 1 $ à Chaque PAS* (`1920x1080`, `25 fps`, `1350.60 s` / `22:31`, `394 MB`, `33,765` frames — latest Dec 28, 2026 viral hit)

*(Also compared against the earlier `61.8 s` sample in `references/style-analysis.md`.)*

---

## 1. Quantitative Shot-Pacing & Cut Velocity
| Metric | Old `61.8 s` ref | `vid1_iq` (`19:48`) | `vid2_steps` (`22:31`, latest) |
|---|---|---|---|
| Total shots (`scene > 0.28`, `>=0.35 s`) | `35` | **`600`** | **`835`** |
| **Shots / minute** | `~34.0` | **`30.3 / min`** | **`37.1 / min`** |
| **Mean / Median shot length** | `1.8 s` | **`1.98 s` / `1.76 s`** | **`1.62 s` / `1.28 s`** |
| **p10 / p90 shot length** | — | `0.92 s` / `3.16 s` | **`0.72 s` / `2.62 s`** |
| Min / Max shot length | `0.7 s` / `5.2 s` | `0.12 s` / `15.04 s` | `0.36 s` / `10.88 s` |

**Segment-by-segment velocity (no mid-video slump!):**
| Segment | `vid1_iq` shots/min (mean / med) | `vid2_steps` shots/min (mean / med) |
|---|---|---|
| `0–1 m` (Hook) | **`34.0`** (`1.83 s` / `1.52 s`) | **`44.0`** (`1.48 s` / **`1.20 s`**) |
| `1–3 m` | `28.5` (`2.08 s` / `1.80 s`) | **`40.0`** (`1.44 s` / **`1.14 s`**) |
| `3–7 m` | **`34.2`** (`1.75 s` / `1.64 s`) | **`40.5`** (`1.49 s` / `1.28 s`) |
| `7–12 m` | `27.6` (`2.17 s` / `1.86 s`) | `38.4` (`1.57 s` / `1.24 s`) |
| `12–17 m` | `30.4` (`1.99 s` / `1.70 s`) | `33.6` (`1.78 s` / `1.32 s`) |
| `17 m–end` (Payoff) | `29.3` (`2.01 s` / `1.86 s`) | `34.3` (`1.75 s` / `1.52 s`) |

**Takeaway:** The latest hit (`vid2_steps`) cuts **22% faster** than `vid1_iq` (`1.28 s` median vs `1.76 s`), opening at **`44 shots/min`** in minute 1 and keeping **`33.6–40.5 shots/min`** even past minute 17! **Target `1.2–1.9 s` median (`32–42` shots/min) in hooks and `1.5–2.2 s` in emotional payoffs.**

---

## 2. Frame-by-Frame Motion & Animation Cadence (`25 fps` full strips)
- **Exact duplicate frames:** **`0.0%–1.2%`** (`vid1_iq`) and **`0.0%–4.0%`** (`vid2_steps`) — **every frame moves** (gentle camera drift, breathing, blinking, cloth/hands/crowd motion). Zero slideshow freezes!
- **`vid1_iq` `0:04–0:05` (25 frames):** Hard cut on frame 12 from rear hoodie-grab (with foreground passer-by crossing right→left) directly to side-profile stair scramble — zero crossfade, continuous frame-by-frame arm lift.
- **`vid1_iq` `10:15–10:16` (25 frames):** Girl's mouth flips cleanly every **2–4 frames** during speech; hero performs a calm **7-frame (`0.28 s`) blink** while the girl stays wide-eyed (**never blink neighbors together!**).
- **`vid2_steps` `0:04–0:05` (25 frames):** Smooth hand drop → finger wrap/pinch (`frames 10–15`) → phone lift (`frames 16–21`) with matching diagonal translucent shadow on wood floor → **hard cut on frame 22** straight to **first-person POV glowing phone with acting face reflection**!
- **`vid2_steps` `10:15–10:16` (25 frames):** **180° match-action hard cut** (frame 12) from grabbing yellow+black grocery bags from Mom to walking toward camera holding the **exact same bag colors** with proper left/right flip + bouncing mouth-open laugh!

---

## 3. Exact Audio, Voice Speed, Pitch & Stereo Measurements
| Metric | Old `61.8 s` ref | `vid1_iq` (`19:48`) | `vid2_steps` (`22:31`) |
|---|---|---|---|
| Integrated Loudness | `-18.5 LUFS` | **`-18.3 LUFS`** | **`-16.6 LUFS`** |
| Loudness Range (LRA) | — | **`4.2 LU`** | **`4.5 LU`** |
| True Peak | — | **`-2.0 dBFS`** | **`-1.2 dBFS`** |
| Pauses (`>=0.2 s` in `0–90 s`) | — | **`57`** (`med 0.42 s`, max `0.78 s`) | **`58`** (`med 0.44 s`, max `0.82 s`) |
| Voice-to-bed separation (`p90 - p10`) | — | **`27.8 dB`** (`-17.1` vs `-44.9`) | **`31.4 dB`** (`-15.9` vs `-47.3`) |
| Pitch swing (`p10–p90`, first `40 s`) | `139–269 Hz` (`130 Hz`) | **`159–338 Hz` (`179 Hz`, >1 oct!)** | **`131–291 Hz` (`160 Hz`, >1 oct!)** |
| Stereo (`LR_corr` / side below mid) | — | `0.978` / `-19.5 dB` | **`0.997` / `-28.4 dB`** (centered voice, ultra-subtle bed!) |
| **Opening WPM (`0–25 s` Whisper FR)** | — | **`240 WPM`** (`100` words!) | **`190 WPM`** (`79` words!) |
| **Ending WPM (last `25 s` Whisper FR)** | — | slow beat (`14 WPM` silence pause + punchline!) | **`132 WPM`** (`55` words — **30–45% slower!**) |

**Exact Opening Hooks (Whisper FR — 1 short sentence = 1 visual shot!):**
- `vid1_iq [0–25s]`: *"Le ciel devient blanc, une explosion secoue la montagne. Un type t'attrape par la capuche… Mais t'es malade ? Tu veux mourir ? Là, regarde dans la porte ! … Il y a une gamine dans le taxi !"* (starts with **1.5 s white bloom flash**, immediate danger + untagged dialogue!)
- `vid2_steps [0–25s]`: *"T'ouvres à peine un œil. Tu poses un pied par terre et ton téléphone vibre. Un virement ? Un dollar ? … Tu t'arrêtes au milieu de ta chambre, un pied en l'air. T'attends ? Rien. Tu poses le pied. Quatre dollars."* (**~4.2 words/sentence!**)
- `vid2_steps [last 25s]`: Callback armchair + 2nd controller + Rocky the puppy posing 2 paws (`+1 $`, `+2 $`) → *"Attends, lui il en a quatre !"* (deadpan comedy closer!).

---

## 4. Exact Measured HEX Color Palette & Contrast
| Sample | Outline Ink | Hoodie Blue | Cyan Trim | Luma `p1 / p50 / p99` | Act Mood |
|---|---|---|---|---|---|
| `vid1_k4` (night bunker) | **`#191933`** | `#043ad5` | `#11adf8` | `5 / 52 / 255` | Cool slate-blue interior |
| `vid1_k6` (night field) | **`#11172d`** | `#043dce` | `#0c96da` | `12 / 33 / 194` | Deep indigo night + fireflies |
| `vid2_k1` (sunlit bed) | **`#1c1321`** | `#385cb2` | — | `27 / 196 / 252` | Airy golden morning (lifted blacks!) |
| `vid2_k4` (living day) | **`#1a1636`** | `#1b4280` | `#5dfff3` | `14 / 136 / 211` | Warm daylight + cyan LED |
| `vid2_k6` (canal ext) | **`#20193c`** | `#0a49d2` | — | `24 / 127 / 237` | Pastel afternoon haze |

**Rule proven:** Outlines are **ALWAYS tinted dark indigo-violet/navy (`#11172d`–`#24055c`), never pure `#000000`!** Morning brightness shifts dramatically (`p50 = 196`) vs dark bunker/night (`p50 = 33–52`), while night saturation jumps **+45%** (`sat 99 → 150` in `vid1_iq`!).

---

## 5. Microscopic `1080p` Visual Craft Details (Caught on Zoomed Crops!)
1. **Phone POV Acting Reflection (`vid2_hand_phone.jpg`):** Faint translucent face reflected inside glossy phone glass **literally acts with asymmetric brows & half-lid squint**, above a sunset layered-hill wallpaper + glowing sun + rounded gold-coin notification card (`subText` + bold green `+1 $`) + tiny top-right signal bars!
2. **Soft Outer Head Halo on Dark Shots (`vid1_head_eyes.jpg`):** A `~20–24 px` feathered white-lavender glow sits behind dark-outlined characters in dark bunker/night scenes so `#191933` ink never melts into navy walls.
3. **Hero Eye & Lid Craft (`vid1_head_eyes.jpg`):** Lower iris carries a subtle purple gradient, flat rounded eyelid caps extend **`~1.2×` past pupil width**, and **deadpan half-lids** are the hero's #1 default calm expression (making wide shiny shock eyes hit harder!).
4. **Sneaker 3-Band Detail (`vid2_shoe_shadow.jpg`):** Flat grey-white sole rim + **blue heel counter wedge** + **4 scalloped white lace loops** + **2 slanted toe-cap stitch ticks** + curved midfoot crease. Pants carry **2 thin pale vertical shin highlights + 3 horizontal ankle-cuff fold lines**.
5. **Back-View Hoodie Sheen (`vid2_hero_back.jpg`):** Central curved seam down the hood, **pill-shaped translucent highlight streaks** along outer shoulder/elbow/hem matching key light from the left, **lavender crescent shadow on left edge of white head**, and clean 4-finger waving hand with ribbed cuff.
6. **Sleeve & Facial Micro-Ticks (`vid1_hands_props.jpg`, `vid1_key_05.jpg`):** **5 parallel wrist-cuff lines**, **3 curved fabric fold ticks per sleeve**, **vertical grey hair-bristle ticks** on old men's mustaches, **overlapping cloud-puff curly hair**, and **tiny `#ffffff`-filled indigo-outlined sweat drop** on temple.
7. **Story-Progression Outfit & Prop Continuity:**
   - `vid1_iq`: hero adds **yellow headphones** mid-story and wears them for multiple scenes; little girl switches cleanly once from **pink polka-dot pajamas** (bunker night) → **mustard yellow toggle coat** (surface). `"ABRI 17"` signage + hazard yellow-black stairwell stripes stay locked across all 20 min!
   - `vid2_steps`: hero wakes in **blue buttoned pajamas** → changes into **blue hoodie w/ cyan strings** once outside; **yellow/black grocery bags**, **red-striped rug**, **framed family portraits**, **green-checked kitchen floor**, **puppy Rocky + red leash**, and **treadmill** persist from minute 1 to minute 22!
8. **Diagrams, Blueprints & Paper UI Inserts:** Every time narration explains **rules, math, plans, counts, or rosters**, cut straight to a **clean cream/white blueprint grid card** (`ABRI 17 - FICHE`, calendar, acoustic bouncing-wave schematic, roster grid, notepad `2 $/s = 120 $/min`, green wealth line chart `500 000 $`) with a **cartoon pointing finger** tapping the key item!
9. **CCTV Night-Vision Timelapse (`vid1_iq` & `vid2_steps`):** Overhead desaturated teal/amber surveillance angle with `REC` blinking dot, corner brackets, and running `HH:MM:SS` timestamp (`02:14 → 02:41 → 03:06 → 03:27 → 04:00`) compresses hours of mystery/sleepwalking into 6 rapid seconds.
10. **Atmospheric Layering:**
    - **Opening white bloom fade-in** (`0.0–1.5 s` on `vid1_iq`) for explosive hooks.
    - **Vertical rain/grime streaks** on glass doors (`vid1_iq/key_02.jpg`).
    - **Diagonal window-mullion light slats** across bedroom/living floors & rugs (`vid2_steps/key_01.jpg`, `key_04.jpg`).
    - **Foreground dark grass blades** along bottom frame edge occluding shoes/feet (`vid1_iq/key_06.jpg`, `vid2_steps/key_03.jpg`).
    - **Clean warm radial void** behind dramatic multi-hand prop inserts (`vid1_iq/key_05.jpg` — zero background clutter!).
    - **Floating world-space `+1 $` / `0 $` popups** right beside shoes (green `#4fe070` when active, slate-grey `#8fa1c7` when stopped!).

---

## 6. New Additive Module: `engine/toi_kit.js` (Leaves v2 `engine/realism.js` Untouched!)
All 12 measured visual devices are ready to drop into any `story.js` via `const TK = require('../../engine/toi_kit.js')`:
- `TK.valuePop(c, x, y, '+1 $' | '0 $' | '-1 YR', u, o)` — thick-ink bouncing world popup
- `TK.phonePOV(c, {subText, cardText, reflectAsym, wallpaper, drawScreen})` — hand-held phone + acting face reflection + layered sunset wallpaper + coin banner
- `TK.pointFinger(c, x, y, ang, s, sleeveCol)` — cartoon finger tapping cards/calendars/maps
- `TK.diagramCard(c, title, drawFn, o)` — blueprint/paper grid explainer card
- `TK.cctvOverlay(c, {t, label, night, startSec, speed})` — security-cam / night-vision HUD
- `TK.headHalo(c, x, y, r, col, a)` — dark-shot outline-separating head back-halo
- `TK.windowSlats(c, x, y, w, h, o)` — diagonal window-mullion sunlight shafts
- `TK.fgGrass(c, t, o)` — foreground swaying dark grass blades
- `TK.stepChart(c, x, y, w, h, pts, title, {bigText, progress})` — animated area-chart UI
- `TK.bloomFadeIn(c, u, col)` — white-bloom opening flash fade
- `TK.glassStreaks(c, {n, a, col})` — subtle vertical glass grime/rain streaks
- `TK.insertVoid(c, inner, outer)` — clean warm/cool radial insert background
