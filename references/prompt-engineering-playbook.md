# Prompt Engineering Playbook (Deep Research — Verified 2025–2026)

Grounded in official guides from **Anthropic** (Context Engineering & XML Prompting), **Google** (Gemini / Imagen Image Generation Best Practices), **OpenAI** (GPT-5/5.5/5.6 Outcome-Driven Prompting & Structured Outputs), and **AI Video Character Consistency** workflows. Use this whenever prompting **scripts, characters, background plates, shot plans, or code fixes** in `toi-style`.

---

## 1. The 6 Golden Laws of Exact-Match Prompting

### Law 1 — Write Acceptance Criteria, NOT Vague Adjectives
- ❌ **Weak:** *"Make it look realistic and match the reference video."*
- ✅ **Exact:** *"Output 16:9 empty room plate with zero text, zero people, bright golden window on viewer-right, soft lavender plaster walls, cream-to-indigo shadow falloff, smooth f/1.8 optical bokeh on far wall."*
- **Rule:** If you cannot verify a requirement by looking at the rendered image or answer, it is still too vague.

### Law 2 — Separate Sections With XML Tags (Zero Prompt Clash)
Models attend sharply when instructions, immutable identity locks, scene data, negatives, and verification rules live in clean semantic tags:
```xml
<role>You are a stylized 3D cartoon background art director.</role>
<style_lock>Pixar-meets-stylized-Blender 3D look, rich saturated colors, soft global illumination, royal-indigo tinted shadows (never pure flat black), zero dull grey veil.</style_lock>
<scene_plate>...</scene_plate>
<camera_and_lighting>...</camera_and_lighting>
<restrictions>NO people, NO characters, NO floating numbers, NO readable text, NO watermarks.</restrictions>
<acceptance_check>Check empty ground plane, crisp foliage leaves (no spheres), balanced shadows.</acceptance_check>
```

### Law 3 — Character Passport + Immutable Identity Block
The **#1 cause of character drift** across shots is re-describing the character with slightly different words each time.
- Define **ONE verbatim Identity Passport** per character (and pass it unchanged into every shot or `defineCharacter()` call).
- Separate **`<identity_lock>`** (never changes) from **`<shot_action>`** (pose, expression, camera, light wrap).

### Law 4 — Reference-Image Role Locking & Delta Edits (Never Start Over)
When refining an image or plate:
1. State what each reference controls (*"Reference A controls art style & lighting only; do not copy its layout."*).
2. Fix one defect with a **targeted delta edit**: *"Keep everything identical except move the doorway 15% right and make the concrete slightly warmer."* Never rewrite a working prompt from scratch.

### Law 5 — Context Engineering (Kill Split-Brain Rules!)
Research shows long/conflicting contexts cause **"context clash"** and **"context rot"** long before token limits:
- Keep **ONE primary default pipeline** (`engine25d/` v8 illustrated plates + redrawn crisp yellow-hoodie rig).
- Keep immutable rules static at the top (cache-friendly!), dynamic shot data at the bottom.
- **Keep failed defect notes in view** while revising so the AI doesn't repeat the same mistake (e.g., `"cuff overwrote hand in v7 -> draw cuff [-22..+4] and drawHand() AFTER sleeve"`).

### Law 6 — Automated Critique-Revise Loop (`CRITIC`)
Never trust *"looks good"* or math-only checks:
1. Render stills / contact sheets.
2. Run **`validator_v8.js`** (checks hand occlusion, badge collisions, headroom, luminance, contrast stddev, saturation, monochrome wash).
3. Visually inspect **every** full 1080p frame next to the reference.
4. Fix **exact named defects**, re-render, and re-verify before export.

---

## 2. Exact Master Template — "What If" Video Prompt (Copy-Paste)

```xml
<project>
  <topic>[e.g. What If You Could Freeze Time For 10 Seconds Every Hour?]</topic>
  <duration>[30s – 20min]</duration>
  <language>[Hinglish Devanagari w/ तुम/तुम्हें/तुम्हारा + standard digits 1,2,3 | OR English]</language>
  <engine>toi-style v8 (engine25d/ illustrated 16:9 plates + crisp #28066a yellow-hoodie character rig)</engine>
</project>
<hero_lock>
  Keep hero EXACTLY on model: bald white round head, directional warm-cream-to-lavender shading, large vertical plum-indigo #24045a pill eyes with two white catchlights, thick rounded capsule brows, BRIGHT GOLDEN-YELLOW hoodie (#f6c418 primary, #c68406 fold/cuff, #fff082 pill highlight), electric cyan-blue (#12a8ff) drawstrings & dashed front pocket, dark indigo pants (#1d1d46), crisp white 3-band sneakers w/ royal blue heel triangle, plump 100% visible white cartoon hands drawn AFTER cuffs, unified #28066a electric purple-indigo outline.
</hero_lock>
<visual_rules>
  - Generate dedicated 16:9 EMPTY illustrated 3D plates per location (NO people, NO baked text/scores).
  - Rich vibrant colors, smooth f/1.8 optical bokeh on close-ups (NO 8-tap ghosting), royal-indigo tinted shadows (never pure black or monochrome washes).
  - Match each plate's key light direction on every character (contact shadow + cast shadow + rim-light wrap).
  - Create any new story characters via defineCharacter() with distinct silhouette, body curve, hair, and outfit contrasting background hue.
  - Fast pacing: 1.0–2.3 s per shot, tactile inserts, NO captions/subtitles/logos.
</visual_rules>
<audio_rules>
  Voiceover untouched. Sparse diegetic spatial SFX (10–15/min, 2–4 in first 20 s), music 20%, SFX 30%, 5 s fade-in/out, -14 LUFS, peak < -1 dBFS, hard_stop before peak twist, hear cue strictly for mind/score reading.
</audio_rules>
<acceptance_gate>
  1. validator_v8.js passes 100% (0 hand occlusion, 0 clipping/overlap, contrast >= 0.10, sat >= 0.14).
  2. Visually inspect all 1080p key frames + 3 fps strips across the full MP4.
</acceptance_gate>
```
