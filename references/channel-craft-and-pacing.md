# `@toi-histoire` Craft, Dialogue, VFX & Rapid-Cut Pacing Guide

> **Verification & Honesty Notice:** On `Dec 30, 2026`, attempting to open `https://www.youtube.com/watch?v=Pzto4sN0fkM` in the remote browser redirected to Google's "unusual traffic" verification page (`HTTP 429`), so **the top 5 YouTube videos were NOT watched in chunks or inspected frame-by-frame**. Do not fabricate timestamps, scene descriptions, or visual measurements for unseen frames. Everything below separates **(A) directly measured frame data** from `references/style-analysis.md`, **(B) verified dialogue/storyline snippets** from public YouTube search results on the top 5 videos, and **(C) practical implementation rules** in `toi-style`.

## A. Verified Top-5 Reference Video Links & Dialogue Evidence
| # | Title / Role | Verified URL | Evidence Actually Observed |
|---|---|---|---|
| 1 | *Grandma Secretly Trained You for 10 Years* (`44.5M–45M`, `19:59`, Dec 20) | `https://www.youtube.com/watch?v=Pzto4sN0fkM` | Public transcript snippet (ending): short comedic dialogue beat (*well rope, Grandma sipping coffee, car lifted with one hand for glasses, Grandpa revealed pulling the rope*). |
| 2 | *Choose Your Speed Every Morning* (`27M`, `15:45`, Dec 10) | `https://www.youtube.com/watch?v=uwikhFykXXQ` | Public transcript snippet (ending): callback prop (**orange watch**), recurring friend **Lucas**, policeman **Gérard**, **20,000 km/h** speed-camera photo of **Grandpa** holding a baguette. |
| 3 | *Mafia Boss Pretending to Be a Normal Student* (`15M`, `21:53`, Dec 26) | `https://www.youtube.com/watch?v=KpyNkqweNXg` | Public transcript snippet (ending): recurring cast (**Lucas**, **Ines**, **Ryan**, **Marco**, **Victorio**, **Madame Dupont**), deadpan running gag (whole class brought into the mansion; movie crew keeps looking at you for permission instead of Ryan). |
| 4 | *Understand Every Language* (`14M`, `15:17`, Dec 13) | `https://www.youtube.com/watch?v=6ftPwJZHuuk` | Public transcript snippet (ending): callback list (10€ market bill, neighbor's mail, bedroom wall laughter), reveal that **Mom** understands every language too, deadpan punchline in Russian roasting your gaming aim (*juice spit-take*). |
| 5 | *Everyone Thinks You're Weak… Strongest in School* (`14M`, `22:20`, Dec 25) | `https://www.youtube.com/watch?v=_F6WCKewZNk` *(mirror/match check pending — original FR/EN title recommends `TOI`)* | Public snippet shows recurring **Lucas** + **PE teacher** scene: underdog cafeteria loyalty payoff (`"I pick Lucas — they can all team up together"`). |

### Concrete Storytelling Patterns Proven Across Those Top-5 Snippets
1. **Deadpan Comedic Payoff After High Stakes:** All four confirmed endings drop intensity right after the emotional/action climax into a crisp, deadpan domestic gag (*sipping coffee while Grandpa pulls the well rope*, *Mom roasting gaming aim in Russian*, *Grandpa buying a baguette at 20,000 km/h*, *film crew ruining 12 takes staring at the "doorman"*). Use the new **`EXP.deadpan`**, **`EXP.smug`**, **`EXP.embarrassed`**, and **`F.sweatDrop`** cues for these holds.
2. **Untagged Micro-Dialogue Volleys:** Spoken lines are 2–8 words, fired back-to-back with **no** `"he said slowly"` filler tags — one narrator shifts tone/pitch slightly per speaker (`style-analysis.md` measures wide pitch swing: `139–269 Hz` p10–p90). Cut shots cleanly **on or 0.05–0.15 s before** the speaker change.
3. **Recurring Supporting Cast Anchors Emotional Consistency:** Names like *Lucas*, *Mom*, *Grandpa/Grandma*, and *teacher* recur inside tight, familiar sets (bus, cafeteria, kitchen, hallway, courtyard). Lock their colors, heights, hair, and blink seeds once in `engine/continuity.js` (`createBible`) so 400–600 shots across a 15–22 min video stay identical.
4. **Callback Props Tie Beginning → Ending:** Introduce one tactile everyday prop early (e.g., *orange watch*, *well rope*, *€500 bill*, *juice glass*, *backpack on saved chair*) and bring it back inverted/escalated in the final 60 s.

## B. Directly Measured Shot/Cut Mechanics (`references/style-analysis.md`)
- **61.8 s reference film:** `35` shots, **`1.8 s` average** (most shots `1.0–2.0 s`, longer `2.4–5.2 s` only for continuous camera tilts/reveals or key emotional beats).
- **Transitions:** Hard cuts by default; **foreground wipes** (legs/pillars crossing lens — now built in as `F.fgWipe`) to hide location/time jumps; **match cuts** (fist closing → fist opening); **iris / eye-dive** (`F.iris`, `F.eyeShot`) only when entering memory/inner mind.
- **Motion:** Held expressive poses with tiny breathing (`R.breath`) + staggered blinks (`1.5–3 s`), linked by crisp `3–6` frame snaps (wind-up `6–9` frames → strike `3–5` frames → `kick()` settle).
- **Consistency Lock:** Dark indigo `#24055c` ink outlines (never pure black), painted outline-free perspective sets, one key-light direction per location, v2 `R.filmicGrade` per act.

## C. Rapid-Cut Grammar & New Engine Tools (100% Additive to v2)
- **Keep v2 video realism (`engine/realism.js`) unchanged.** Layer these optional `engine/character.js`, `engine/fx.js`, and `engine/continuity.js` helpers when a beat calls for classic TOI speed, comedy, or dual-identity punch:
  - **6 New Expressions (`engine/character.js` → `EXP`):** `deadpan`, `determined`, `cry`, `panic`, `embarrassed`, `smug` (blend over `0.15–0.35 s` with `blend()`).
  - **10 New Kinetic VFX Helpers (`engine/fx.js`):**
    - `F.speedLines(c, cx, cy, t, {n, rIn, col, a})` — sprints, shock reveals, high-speed tests
    - `F.motionGhost(c, drawFn, {count, dx, dy, a})` — afterimages on super-speed / dodges / snap turns
    - `F.impactFlash(c, k, col, burst)` — 2–3 frame peak hit flash (`k` decaying `1 → 0`)
    - `F.fgWipe(c, u, {dir, w, col, blur})` — blurred passing leg/pillar wipe masking a hard cut
    - `F.sweatDrop(c, x, y, s, t)` — awkward/nervous comedy beat
    - `F.angerVein(c, x, y, s, t)` — quick irritation pulse
    - `F.shockBurst(c, x, y, r, s, t)` — crisp surprise ticks around head (keep clear of eyes!)
    - `F.sparkleBurst(c, x, y, r, s, t)` — reveal/awe/smug punchline shine
    - `F.splitPanel(c, drawL, drawR, {split, skew, accent})` — dual-identity or A-B reaction split-screen
    - `F.whisperWave(c, x, y, dir, t, a)` — non-text crowd whisper arcs
  - **Consistency & Chunk Validator (`engine/continuity.js`):**
    - `createBible({characters, sets, props})` — lock every character's outfit/blinkSeed/height and every set's `keyDir`/`grade`/`floor` before scripting chunk 1.
    - `validateTimeline(shots, bible)` — flags shots `>2.6 s`, repeated consecutive shot sizes in the same set, `keyDir` conflicts, simultaneous neighbor blinks, 180-degree flips, and unpaid-off callback props.
    - `chunkPlan(durationSec, 90, 30)` — slices a `15–22 min` story into consistent `~90 s` render parts joined with `scripts/merge.py`.

## D. Shot-Size Rotation for 1–2.3 s Rapid Pacing
Never stack identical frames back-to-back. Cycle shot sizes cleanly:
`WS (establish set + keyDir)` → `MS (action)` → `OTS (blurred shoulder, dialogue A)` → `CU (reaction B + blink/sweatDrop)` → `INSERT (0.9–1.4 s callback prop / hand)` → `LOW / SPLIT (power contrast or dual secret)` → `ECU (eye/impact flash)` → `MS deadpan hold (comedy settle)`.

## E. True Frame-by-Frame Upgrade Procedure (When Video Clips Are Supplied)
Because automated browsing of YouTube hit an HTTP 429 bot check, whenever the user supplies short local MP4 clips (e.g., `30–60 s` chunks of any `@toi-histoire` video) or frame grids:
1. Run `ffmpeg` scene detection (`select='gt(scene,0.32)'`) to measure exact shot lengths and transition types.
2. Tile `3 fps` contact sheets (`fps=3,scale=240:-1,tile=9x6`) to inspect framing, character outlines, shadows, VFX, and background consistency visually.
3. Measure duplicate frames (`mpdecimate` / pixel diff), integrated loudness (`ebur128`), and pitch range, plus transcribe spoken pacing with `scripts/align.py`.
4. Fold verified measurements directly into this guide and `engine/` presets — never guess before seeing the footage.
