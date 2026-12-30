# Cinematic Realism Playbook — 12-Pass Pipeline (`toi-style`)

Load `const R = require('../../engine/realism.js')` alongside `world5.js`. Adapted from the **12-step Pandora photorealism progression**—fixing one visible layer at a time and checking each result before moving on—while keeping every character strictly on model (hero: bald white round head, big dark-indigo eyes with two highlights, royal blue hoodie with cyan drawstrings and dashed pocket, dark indigo ink outlines `#24055c`, never pure black).

## The 12-Pass Checklist ("Check Before You Move On")

| # | Pass | `engine/realism.js` helper | What it fixes & check before moving on |
|---|---|---|---|
| 01 | **HDRI Sky** | `R.skyDome(c, x, y, w, h, preset, sunX, sunY)` | Directional sky-dome gradient (`golden`/`day`/`overcast`/`night`) + detailed shaded clouds. Shadows point away from the sun; clouds keep detail, never burnt white. |
| 02 | **Water / Wet Sheen** | `R.wetSheen(c, x, y, w, h, t, o)` | Fresnel depth gradient (dark near, brighter far) + dual-direction scrolling ripples. No visible repeating wave grid. |
| 03 | **Planar Reflection** | `R.planarReflect(c, yLine, drawFn, o)` | Vertically mirrored pass clipped strictly below waterline/floor edge with Fresnel falloff & subtle blur. Reflection touches base right at waterline; nothing below leaks in. |
| 04 | **Surface Textures** | `R.applyTexture(c, x, y, w, h, kind, a, scale)` | Cached procedural micro-textures (`plaster`, `wood`, `tile`, `fabric`, `stone`) killing flat plastic fills at real-world scale. No loud repeating pattern. |
| 05 | **Normal-Map Relief** | `R.reliefBevel(c, x, y, w, h, lx, ly, o)` | Lit edge highlight facing key light + cool opposite shadow groove on grout, frames, louvers, and desks. Bumps read outward, matching key-light side. |
| 06 | **Soft Shadows** | `R.contactShadow(c, x, y, rx, ry, {castX, castY})` | Blue-indigo sky-tinted shadows (`rgba(24,22,74,...)`), **never pure black**, with tight grounded contact core under every shoe, desk, and prop. |
| 07 | **Ambient Occlusion** | `R.cornerAO(c, x, y, w, h, {depth, a, top, bot, left, right})` | Subtle crevice darkening where walls meet floor/ceiling, vanity meets wall, furniture meets floor. Weight in corners, no grey halo around subjects. |
| 08 | **Particles & Mist** | `R.gravityDrops(...)`, `R.mistBank(...)`, `R.motesCalm(...)` | Quadratically accelerated falling drops (`0.5*g*u^2`, stretched by speed) + drifting low-opacity mist (`5–8%`) + dust motes slowing nearly to a stop in silence beats. |
| 09 | **Glass Env Map** | `R.glassPane(c, x, y, w, h, seed, o)`, `R.mirrorFog(...)` | Slightly tilted per-pane reflection angle by `seed` + occasional warm interior lamp hint behind ~1 in 5 panes. Neighbouring panes never look identical. |
| 10 | **Volumetric Light** | `R.lightBeam(...)`, `R.depthHaze(c, yTop, yBot, col, a)` | Quarter-res blurred god-rays from real gaps (windows, sconce, doorway) + distance haze making far ends paler than near subjects. Subtle—noticed when toggled off. |
| 11 | **Bounce Light (GI)** | `R.bounceGlow(c, x, y, r, col, a)`, `R.rimLight(...)` | Soft indirect color bleed: warm red locker spill, golden kitchen bounce, emerald glow on cheeks/shoulders, amber `41` spill illuminating brows in the dark mirror. |
| 12 | **Filmic Color Grade** | `R.filmicGrade(cv, c, f, R.actGrade(name))` | Final pass removing grey veil (darkest shadows near deep indigo-black, whites clean, highlights detailed), split-toned per act (`morning`, `daylight`, `betrayal`, `silence`, `kindness`, `night`), light vignette + fine grain. |

## Pacing, Acting & Tactile Inserts
- **Voiceover is final:** never trim, stretch, or re-time it. Cut `0.05–0.15 s` before the phrase that needs the picture (`1.0–2.3 s` shots, `~1.5–2.0 s` average).
- **Frame 1 = thumbnail:** hero clearly visible with depth, contrast, and hook graphic readable on frame 0.
- **Tactile inserts (`0.9–1.4 s`):** zipper opening, shoe stopping on tile, hand wiping mirror fog before a reveal, notebook page fluttering gently.
- **Micro-motion & physics:** spread `...R.breath(t, seed)` (`bob`/`sway`/`string`) and `...R.eyeLife(t, seed)` (`lookX`/`lookY`/`asym`), stagger blinks every `1.5–3 s`, lip-sync `mo` with `env.json`, match `walkSide` stride to distance travelled, keep hands clear of faces/eyes, and clamp floating badges with `R.safeY(y, 92)`.
- **Camera weight:** one continuous motivated move per shot still moving at the cut; subtle `noise()` drift (calm in silent holds); `kick()` shake only on hard hits (`<0.4 s`, `R.speedLines` strictly on peak frames); respect the 180-degree rule.
- **Foreground depth:** frame key shots with `R.fgFrame(c, { side, w, blur, col, a })` and heavy background bokeh (`blur: 8–12`) on close-ups.

## Full `bathroom3D` Quick Snippet (uses passes 02, 04–11)
```js
const R = require('../../engine/realism.js');

// In SHOTS:
[T.bath, bathShot, R.actGrade('night')]

// In draw(): replace F.grade with R.filmicGrade!
R.filmicGrade(cv, c, f, s[2]);

// Inside bathShot:
const b = R.breath(t, 1), el = R.eyeLife(t, 2);
R.bathroom3D(c, cm, t, {
  wipe: ramp(u, 0.3, 1.3, 'io'),
  flicker: true,
  steam: true,
  bounceCol: '#ffba49',
  bounceAmt: 0.25,
  drawMirror: (mc, mq) => {
    const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 720, by = mq.y1 + 310 * s;
    mc.save(); mc.translate(cx, by); mc.scale(s, s);
    C.figure(mc, 'hero', { exp: 'shock', ...b, ...el }, s);
    mc.restore();
    R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#b8e0ff', 0.45);
    R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.22, 41, s * 1.1, { glow: 0.9, t: 3 });
  },
});
R.fgFrame(c, { side: 1, w: 140, blur: 14, col: '#0c122a', a: 0.45 });
R.motesCalm(c, t, 0.25, 22, '190,225,255', 0.35);
```

## Mandatory Quality Gate
1. Render contact sheets covering **every shot** (plus mid-action, half-blink, fog-wipe, and hit frames) before full render. Fix any clipped badges, overlaps, awkward elbows, floating feet, or blocked faces.
2. When upgrading visuals, render a **before-vs-after still** on a key shot to confirm each pass visibly improves depth/lighting without washing whites out.
3. Run `qc.py` / `merge.py` (`1920x1080`, `30 fps`, exact frame count, `<10 ms` voice sync, `-14 LUFS`, peak `< -1 dBFS`, `0` black frames).
4. Visually inspect `3 fps` tiled film strips across the entire MP4 before delivering, and note in one line that sound was measured (not heard) so the user can flag any timestamp that sounds off.
