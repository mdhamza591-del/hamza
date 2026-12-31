# `toi-style` v8 Production Bible — Any "What If" Topic, Zero Mistakes

## 1. Visual Identity Lock (NEVER Drift)
- **Hero Character Passport (`CAST.hero` in `engine25d/character_v8.js`):**
  - Head: bald round white skull with directional warm-cream → lavender shading + soft lower-cheek crescent opposite key light.
  - Eyes: large close-set vertical `#24045a` plum-indigo pill ovals + inner violet bottom glow + two crisp white specular dots + thick rounded capsule brows.
  - **Hoodie:** **BRIGHT GOLDEN YELLOW** (`#f6c418` primary, `#c68406` shade/cuff/hem, `#fff082` vertical glossy pill highlight), **electric cyan-blue (`#12a8ff`)** drawstrings & dashed front pocket stitch, snug chin-wrapping collar.
  - Legs & Shoes: sleek dark indigo trousers (`#1d1d46`), crisp `#f6f2fc` 3-band sneakers with `#1564c8` royal-blue heel triangle + scalloped lace loops + `#dfd8ee` thick flat sole.
  - **Outline:** unified **`#28066a`** electric purple-indigo ink across torso, hood, limbs, hands, shoes, and props (NEVER pure black `#000`, NEVER mismatched thick-arm/thin-torso!).
  - **Hands:** **ALWAYS drawn AFTER sleeve & cuff** (`cuffEnd = 4 < palmStart = 12`) so 100% of the plump white rounded mitten fingers stay visible.

## 2. Background Plate Prompt Formula (Generate Any New "What If" World!)
Copy this exact structure into your image generator (`16:9` aspect ratio) for **every new location** in any story:

```
Stylized 3D animated background environment plate for a cartoon story video,
[CAMERA: wide-medium / eye-level straight-on / one-point perspective / over-the-counter],
completely EMPTY scene with NO characters, NO people, NO floating numbers, NO readable text, NO watermarks.
[LOCATION & PROPS: exact foreground surface with clean standing space for characters, left/right props, textures (beveled stone, terracotta tile, brushed steel, louvered lockers, pleated curtains, painted individual leaf clusters)].
[LIGHTING: exact key light direction (left/right/overhead), warm/cool chiaroscuro contrast, volumetric sunbeam/sconce cones, royal-indigo tinted soft bounce shadows, zero dead flat black, zero monochrome wash].
[DEPTH: creamy smooth f/1.8 optical lens bokeh on far background (for close-up plates) OR crisp mid-ground readability (for wide plates)].
Stylized high-craft Blender 3D cartoon look, vibrant rich saturated colors, clean global illumination, 16:9.
```

### Ready Example Plate Adaptations (For Any Genre!)
- **Sci-Fi / Time-Freeze City:** busy crosswalk frozen mid-step, sunlit glass skyscrapers, glowing holographic billboards (blank shapes, NO text), teal-and-gold reflections, crisp asphalt foreground.
- **Apocalypse / Deserted Mall:** cracked sunlit atrium tiles, hanging vines with painted leaf clusters, dusty golden roof skylight shafts, empty escalators, warm amber vs cool indigo shadows.
- **Medieval Kingdom / Throne Room:** tall stone arches, stained-glass sunbeams pooling on checkerboard marble, crimson velvet banners (no text), ornate wooden throne, warm torchlight glow vs cool slate depth.
- **Deep Ocean / Underwater Lab:** curved reinforced glass dome revealing vivid turquoise coral reef & god-rays, brushed-steel console w/ analog dial gauges, warm console lamps vs teal ocean haze.
- **Space Station / Mars Base:** round viewport overlooking glowing orange Mars canyon or blue Earth, padded white curved bulkheads, warm ceiling light strips, metallic grated floor.
- **Courtroom / Hospital / Subway / Jungle / Haunted Mansion:** same template — **clear flat standing floor + one strong directional key light + rich surface relief + NO people + NO baked text**.

> **Included starter plates in `assets/plates/`:** `bedroom.jpg`, `backyard.jpg`, `bunker.jpg`, `corridor.jpg`, `rooftop_sunset.jpg`, `bathroom_mirror.jpg`.

## 3. Creating ANY New Character (`defineCharacter()`)
```js
const CH = require('./engine25d/character_v8.js');
CH.defineCharacter('astronaut_maya', {
  body: 'hero',       // hero | tall | kid | short | stout (round belly!) | elder | child
  top: 'armor',       // hoodie | varsity | jacket | labcoat | kurta | sweater | suit | tshirt | armor | dress
  col: '#e8eef8',     // primary garment (MUST contrast background hue!)
  dk: '#a8b6d0',      // shade/cuff/hem
  lt: '#ffffff',      // glossy pill highlight
  trim: '#ff6e38',    // accent/drawstring/panel
  pants: '#2c3858', pantsD: '#1a223a',
  hair: 'helmet',     // short | spiky | bob | long | curly | afro | bun | ponytail | tufts | cap | beanie | helmet | crown
  hairC: '#3c4868',
  glasses: false,     // false | 'round' | true
  sunglasses: false,
  mustache: false,
  beard: false,
  bindi: false,
  scarf: null,
  suspenders: null,   // automatically curves around round belly on stout bodies!
  shoe: '#f6f2fc', heel: '#ff6e38',
});
```
- **Color-Contrast Rule (Anti-Dullness!):** Never dress a character in the same hue & brightness as their plate (e.g., yellow hero pops against lavender bedroom, teal/slate bunker, red lockers, green backyard, blue mirror!).
- **Props in Hand:** pass `prop: 'phone' | 'headphones' | 'notebook' | 'mug'` on `pose.armL` / `pose.armR` with `pose: 'grip'`.

## 4. `engine25d/` Compositing & Anti-Mistake Rules
- **No 8-tap Poisson ghosting:** `P.drawPlate(ctx, img, { blur: 2.2 })` uses progressive high-quality bilinear pyramid blur for silky optical bokeh.
- **Ground & Shadow Sync:** Pass the same `lightDir` (`-1` sun from left, `+1` sun from right) to `P.placeChar(...)` and `P.drawValueSign(...)` so face crescent shadows, rim-light glows, and cast ground shadows always agree!
- **Close-up Shots:** Pass `isCloseUp: true` to `validateShot(...)` when feet sit below the frame edge (`y > H`).
- **Live Bathroom Mirror:** Clip `placeChar` strictly inside the mirror glass rectangle (`ctx.rect(...) -> ctx.clip()`) + diagonal sheen streak + faucet drip.
- **Mandatory `validator_v8.js` Gate:** Every shot must pass with **0 hand occlusion**, **0 NaN/clipping**, **0 badge overlaps**, `contrast >= 0.10`, `sat >= 0.14` (no dull/washed-out frames!), and no extreme monochrome wash unless `allowMoody: true`.
- **Fast Render Speed:** Pure Node `@napi-rs/canvas` renders `1920x1080` plates + crisp rigs **10–40× faster** than CPU WebGL2 SwiftShader!
