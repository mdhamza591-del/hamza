// engine_cycles/composite_v9.js — Pure-Code Blender Cycles + Yellow-Hoodie Hero Compositor & Validator!
// ZERO generate_image / ZERO external photos: composites crisp #28066a cel characters directly over
// Blender 4.2.3 Cycles AgX - Punchy path-traced plates rendered from pure Python bpy math!
'use strict';
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { defineCharacter } = require('../engine25d/character_v8.js');
const {
  drawPlate, placeChar, drawValueSign, drawScoreBadge,
  drawDust, drawFgGrass, applyGrade, drawLabel,
} = require('../engine25d/plate25d.js');
const { validateShot } = require('../engine25d/validator_v8.js');

const ROOT = path.resolve(__dirname, '..');
const PLATES = path.join(ROOT, 'assets', 'cycles_plates');
const OUT = process.env.OUT_DIR || '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b5944135-4fc8-4733-b6da-c612379f4dd9/scratch';
const W = 1920, H = 1080;

// Custom characters proving ANY "What If" story works seamlessly!
defineCharacter('nova', {
  body: 'hero', top: 'armor', col: '#2b4068', dk: '#172440', lt: '#68e2ff', trim: '#ffd84d',
  pants: '#1a2038', pantsD: '#101424', hair: 'ponytail', hairC: '#582048', hairL: '#a44882', shoe: '#e8eef8', heel: '#28d0ff',
});
defineCharacter('king', {
  body: 'stout', top: 'jacket', col: '#9e1b32', dk: '#640d1c', lt: '#de4c62', trim: '#f8c828',
  pants: '#2c1e3c', pantsD: '#181024', hair: 'crown', beard: true, hairC: '#3c2418', shoe: '#422c20', heel: '#f8c828',
});

async function renderScene(name, plateFile, opts) {
  const plate = await loadImage(path.join(PLATES, plateFile));
  const cv = createCanvas(W, H), c = cv.getContext('2d');
  drawPlate(c, plate, opts.cam || { zoom: 1.0, blur: 0 });
  if (opts.pre) opts.pre(c);

  const chars = [];
  for (const a of (opts.actors || [])) {
    chars.push(placeChar(c, a.who, a));
  }
  if (opts.fg) opts.fg(c);
  if (opts.grade) applyGrade(c, opts.grade);
  if (opts.label) drawLabel(c, opts.label);

  const audit = validateShot(c, W, H, {
    shot: `v9_${name}`,
    chars,
    badges: opts.badges || [],
    isCloseUp: !!opts.isCloseUp,
    allowMoody: !!opts.allowMoody,
  });
  const outPng = path.join(OUT, `v9_${name}_1080.png`);
  fs.writeFileSync(outPng, cv.toBuffer('image/png'));
  console.log(`[${audit.ok ? 'PASS' : 'FAIL'}] v9_${name}: ${JSON.stringify(audit.stats)} ${audit.issues.length ? audit.issues.join(' | ') : ''}`);
  return { name, cv, outPng, audit };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const available = fs.readdirSync(PLATES).filter(f => f.endsWith('.png')).sort();
  console.log('Cycles plates found:', available);
  const results = [];

  if (available.includes('bedroom.png')) {
    results.push(await renderScene('bedroom', 'bedroom.png', {
      cam: { zoom: 1.02, blur: 0 }, // real Cycles f/2.4 optical DoF already baked!
      isCloseUp: true,
      actors: [{
        who: 'hero', x: 960, y: 1585, hPx: 1440, shadow: false,
        lightDir: 1, rimCol: '#ffe6a4', rimAmt: 0.38, tintCol: '#fff0d6', tintAmt: 0.05,
        pose: {
          exp: 'worried', yaw: 0.04, lookY: -0.05,
          armL: { hand: [-106, -325], bend: 0.42, pose: 'rest' },
          armR: { hand: [52, -420], bend: -0.68, pose: 'grip', ang: -1.6, prop: 'phone', propDX: -2, propDY: -18, propRot: -0.14 },
        },
      }],
      fg: c => drawDust(c, 0.4, 22, '#ffecc2', 0.36),
      grade: { vig: 0.16, lift: 0.015 },
      label: '01 BEDROOM — Blender 4.2 Cycles AgX (100% CODE) + yellow hoodie + phone',
    }));
  }

  if (available.includes('backyard.png')) {
    results.push(await renderScene('backyard', 'backyard.png', {
      cam: { zoom: 1.0, blur: 0 },
      actors: [
        {
          who: 'hero', x: 740, y: 975, hPx: 615,
          lightDir: -1, castDX: 120, rimCol: '#fff0b8', rimAmt: 0.36,
          pose: {
            exp: 'determined', yaw: 0.85, bodyYaw: 0.72, lean: 0.05,
            legL: { foot: [-34, 0] }, legR: { foot: [34, 0] },
            armR: { hand: [92, -325], bend: -0.38, pose: 'fist' },
          },
        },
        {
          who: 'nova', x: 1220, y: 970, hPx: 590,
          lightDir: -1, castDX: 115, rimCol: '#fff0b8', rimAmt: 0.34,
          pose: {
            exp: 'smile', yaw: -0.22,
            armL: { hand: [-96, -330], bend: 0.35, pose: 'rest' },
            armR: { hand: [62, -385], bend: -0.52, pose: 'grip', prop: 'notebook', propDX: 4, propDY: -12, propRot: 0.08 },
          },
        },
      ],
      fg: c => {
        drawValueSign(c, '0$', 980, 880, 134, { lightDir: -1 });
        drawFgGrass(c, 0.3);
      },
      grade: { vig: 0.12, lift: 0.012 },
      label: '02 BACKYARD — Cycles 3D branching leaf trees + Nishita sky + 0$',
    }));
  }

  if (available.includes('bunker.png')) {
    results.push(await renderScene('bunker', 'bunker.png', {
      cam: { zoom: 1.0, blur: 0 },
      allowMoody: true,
      actors: [
        {
          who: 'professor', x: 630, y: 992, hPx: 645,
          lightDir: -1, castDX: 105, rimCol: '#58dcff', rimAmt: 0.42, tintCol: '#84b8ff', tintAmt: 0.10,
          pose: {
            exp: 'determined', yaw: 0.18,
            armL: { hand: [-122, -310], bend: 0.32, pose: 'rest' },
            armR: { hand: [122, -380], bend: -0.55, pose: 'grip', prop: 'headphones', propDY: 8 },
          },
        },
        {
          who: 'hero', x: 1235, y: 982, hPx: 620,
          lightDir: 1, castDX: -85, rimCol: '#ffd088', rimAmt: 0.40, tintCol: '#94c0ff', tintAmt: 0.08,
          pose: {
            exp: 'worried', yaw: -0.22,
            armL: { hand: [-86, -345], bend: 0.40, pose: 'rest' },
            armR: { hand: [92, -315], bend: -0.28, pose: 'rest' },
          },
        },
      ],
      fg: c => drawDust(c, 0.5, 18, '#90e4ff', 0.35),
      grade: { vig: 0.22, lift: 0.025 },
      label: '03 BUNKER — Cycles CRT radar/scope + blast door + amber/cyan GI',
    }));
  }

  if (available.includes('corridor.png')) {
    const badges = [{ val: '99', x: 750, y: 265 }, { val: '12', x: 1185, y: 255 }];
    results.push(await renderScene('corridor', 'corridor.png', {
      cam: { zoom: 1.0, blur: 0 },
      actors: [
        {
          who: 'hero', x: 750, y: 965, hPx: 600,
          lightDir: -1, castDX: 130, rimCol: '#ffe6ae', rimAmt: 0.38,
          pose: {
            exp: 'deadpan', yaw: 0.14,
            legL: { foot: [-32, 0] }, legR: { foot: [34, -8] },
            armL: { hand: [-88, -325], bend: 0.36, pose: 'rest' },
            armR: { hand: [92, -345], bend: -0.40, pose: 'rest' },
          },
        },
        {
          who: 'kabir', x: 1185, y: 955, hPx: 620,
          lightDir: -1, castDX: 130, rimCol: '#ffe6ae', rimAmt: 0.35,
          pose: {
            exp: 'smug', yaw: -0.18,
            armL: { hand: [-96, -340], bend: 0.42, pose: 'fist' },
            armR: { hand: [92, -320], bend: -0.25, pose: 'rest' },
          },
        },
      ],
      fg: c => {
        drawScoreBadge(c, 750, 265, 99, 0.96);
        drawScoreBadge(c, 1185, 255, 12, 0.96);
      },
      badges,
      grade: { vig: 0.14, lift: 0.014 },
      label: '04 CORRIDOR — Cycles terrazzo reflections + CSG sunlit windows',
    }));
  }

  if (available.includes('rooftop.png')) {
    results.push(await renderScene('rooftop', 'rooftop.png', {
      cam: { zoom: 1.0, blur: 0 },
      allowMoody: true,
      actors: [{
        who: 'hero', x: 960, y: 1005, hPx: 690,
        lightDir: -1, castDX: 115, rimCol: '#ffaa5e', rimAmt: 0.48, tintCol: '#ffa478', tintAmt: 0.10,
        pose: {
          exp: 'determined', yaw: -0.12, lookX: -0.15,
          armL: { hand: [-95, -335], bend: 0.35, pose: 'fist' },
          armR: { hand: [95, -335], bend: -0.35, pose: 'fist' },
        },
      }],
      fg: c => drawDust(c, 0.2, 18, '#ffd2a8', 0.32),
      grade: { vig: 0.20, lift: 0.022 },
      label: '05 ROOFTOP — Cycles sunset skyline + twilight indigo bounce',
    }));
  }

  if (available.includes('bathroom.png')) {
    results.push(await renderScene('bathroom', 'bathroom.png', {
      cam: { zoom: 1.0, blur: 0 },
      isCloseUp: true,
      allowMoody: true,
      actors: [{
        who: 'hero', x: 540, y: 1500, hPx: 1290, shadow: false,
        lightDir: 1, rimCol: '#9ad0ff', rimAmt: 0.44, tintCol: '#92b6ff', tintAmt: 0.10,
        pose: {
          exp: 'shock', yaw: 0.28, lookX: 0.32, lookY: -0.04,
          armL: { hand: [-102, -330], bend: 0.38, pose: 'rest' },
          armR: { hand: [108, -360], bend: -0.46, pose: 'rest' },
        },
      }],
      fg: c => drawDust(c, 0.6, 12, '#c8e4ff', 0.28),
      grade: { vig: 0.24, lift: 0.026 },
      label: '06 BATHROOM — Cycles FLAT mirror + royal-blue beveled tiles',
    }));
  }

  // 3x2 showcase grid
  if (results.length >= 2) {
    const cols = 3, rows = Math.ceil(results.length / 3);
    const tw = 640, th = 360;
    const sc = createCanvas(cols * tw, rows * th), sctx = sc.getContext('2d');
    sctx.fillStyle = '#0e0a24'; sctx.fillRect(0, 0, sc.width, sc.height);
    results.forEach((r, i) => sctx.drawImage(r.cv, (i % cols) * tw, Math.floor(i / cols) * th, tw, th));
    const sheetPath = path.join(OUT, 'v9_cycles_sheet.jpg');
    fs.writeFileSync(sheetPath, sc.toBuffer('image/jpeg', 92));
    console.log('Saved sheet ->', sheetPath);
  }

  // Side-by-side: Reference vs v7 (old Three.js) vs v9 (100% pure-code Blender Cycles!)
  const refDir = path.join(OUT, 'ref_videos/analysis/vid2_steps');
  const v7Dir = '/home/antigravity/mdhamza591-del/hamza/showcase';
  const pairs = [
    { key: 'bedroom', ref: 'key_01.jpg', v7: 'v7_bedroom_1080.png' },
    { key: 'backyard', ref: 'key_03.jpg', v7: 'v7_backyard_1080.png' },
    { key: 'bunker', ref: 'key_05.jpg', v7: 'v7_bunker_1080.png' },
    { key: 'corridor', ref: 'key_02.jpg', v7: 'v7_corridor_1080.png' },
  ].filter(p => results.some(r => r.name === p.key) && fs.existsSync(path.join(v7Dir, p.v7)));

  if (pairs.length > 0) {
    const cw = 640, ch = 360;
    const cmp = createCanvas(cw * 3, ch * pairs.length), cx = cmp.getContext('2d');
    cx.fillStyle = '#120a2e'; cx.fillRect(0, 0, cmp.width, cmp.height);
    for (let i = 0; i < pairs.length; i++) {
      const p = pairs[i], ry = i * ch;
      const rPath = path.join(refDir, p.ref);
      if (fs.existsSync(rPath)) cx.drawImage(await loadImage(rPath), 0, ry, cw, ch);
      cx.drawImage(await loadImage(path.join(v7Dir, p.v7)), cw, ry, cw, ch);
      cx.drawImage(results.find(r => r.name === p.key).cv, cw * 2, ry, cw, ch);
      if (i === 0) {
        for (const [col, txt] of [[0, 'REFERENCE (@toi-histoire)'], [1, 'v7 (old procedural 3D)'], [2, 'v9 (100% CODE Blender Cycles AgX)']]) {
          cx.fillStyle = 'rgba(18,10,46,0.86)'; cx.fillRect(col * cw + 12, 10, 440, 32);
          cx.fillStyle = col === 2 ? '#ffe44d' : '#fff'; cx.font = 'bold 18px sans-serif';
          cx.fillText(txt, col * cw + 22, 32);
        }
      }
    }
    const cmpPath = path.join(OUT, 'v9_cycles_vs_v7_vs_ref.jpg');
    fs.writeFileSync(cmpPath, cmp.toBuffer('image/jpeg', 92));
    console.log('Saved comparison ->', cmpPath);
  }

  const allOk = results.every(r => r.audit.ok);
  console.log(`\n=== CYCLES v9 SUMMARY: ${results.filter(r => r.audit.ok).length}/${results.length} PASS | ALL OK: ${allOk} ===`);
  if (!allOk) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
