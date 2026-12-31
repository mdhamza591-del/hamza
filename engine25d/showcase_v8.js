// engine25d/showcase_v8.js — Renders full 1080p v8 showcase stills, 16-cast lineup, contact sheet & v8 vs v7 vs ref!
'use strict';

const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const CH = require('./character_v8.js');
const P = require('./plate25d.js');
const { validateShot } = require('./validator_v8.js');

const ROOT = path.resolve(__dirname, '..');
const PLATES = path.join(ROOT, 'assets', 'plates');
const OUT = process.argv[2] || '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b5944135-4fc8-4733-b6da-c612379f4dd9/scratch';
fs.mkdirSync(OUT, { recursive: true });

// Demonstrate prompt-driven custom "What If" characters on the fly via defineCharacter()!
CH.defineCharacter('nova', {
  body: 'hero', top: 'armor', col: '#2b4068', dk: '#172440', lt: '#68e2ff', trim: '#ffd84d',
  pants: '#1a2038', pantsD: '#101424', hair: 'ponytail', hairC: '#582048', hairL: '#a44882', shoe: '#e8eef8', heel: '#28d0ff',
});
CH.defineCharacter('king', {
  body: 'stout', top: 'jacket', col: '#9e1b32', dk: '#640d1c', lt: '#de4c62', trim: '#f8c828',
  pants: '#2c1e3c', pantsD: '#181024', hair: 'crown', beard: true, hairC: '#3c2418', shoe: '#422c20', heel: '#f8c828',
});

const { W, H } = P;
function savePNG(cv, name) {
  const dst = path.join(OUT, name);
  fs.writeFileSync(dst, cv.toBuffer('image/png'));
  return dst;
}
function saveJPG(cv, name, q = 92) {
  const dst = path.join(OUT, name);
  fs.writeFileSync(dst, cv.toBuffer('image/jpeg', q));
  return dst;
}

async function main() {
  const bedImg = await P.getPlate(path.join(PLATES, 'bedroom.jpg'));
  const backImg = await P.getPlate(path.join(PLATES, 'backyard.jpg'));
  const bunkImg = await P.getPlate(path.join(PLATES, 'bunker.jpg'));
  const corrImg = await P.getPlate(path.join(PLATES, 'corridor.jpg'));
  const roofImg = await P.getPlate(path.join(PLATES, 'rooftop_sunset.jpg'));
  const bathImg = await P.getPlate(path.join(PLATES, 'bathroom_mirror.jpg'));

  const tiles = [];
  let allOk = true;
  const check = (shot, cv, ctx, meta) => {
    const rep = validateShot(ctx, W, H, { shot, ...meta });
    console.log(`${rep.ok ? 'PASS' : 'FAIL'} [${shot}]`, JSON.stringify(rep.stats), rep.issues.length ? rep.issues : '');
    if (!rep.ok) allOk = false;
  };

  // 1. BEDROOM — Yellow-Hoodie Hero MCU holding phone + smooth optical Gaussian bokeh!
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    P.drawPlate(c, bedImg, { zoom: 1.04, panX: -14, blur: 2.2 });
    const h = P.placeChar(c, 'hero', {
      x: 940, y: 1620, hPx: 1460, lightDir: 1, rimCol: '#ffe6ae', rimAmt: 0.34, shadow: false,
      pose: {
        exp: 'worried', yaw: 0.04, pitch: -0.02, lookY: -0.05,
        armL: { hand: [-106, -325], bend: 0.42, pose: 'rest' },
        armR: { hand: [52, -420], bend: -0.68, pose: 'grip', ang: -1.6, prop: 'phone', propDX: -2, propDY: -18, propRot: -0.14 },
      },
    });
    P.drawDust(c, 1.2, 34, '#fff2c8', 0.42);
    P.applyGrade(c, { vig: 0.22, tint: '#ffe2b0', tintA: 0.06 });
    check('01_bedroom', cv, c, { chars: [h], badges: [], isCloseUp: true });
    P.drawLabel(c, '01 BEDROOM — yellow hoodie + phone + smooth bokeh');
    savePNG(cv, 'v8_bedroom_1080.png');
    tiles.push(['01 BEDROOM', cv]);
  }

  // 2. BACKYARD — Hero side profile + friend + shadow-casting 0$ + swaying foreground grass!
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    P.drawPlate(c, backImg, { zoom: 1.0 });
    const f = P.placeChar(c, 'friend', {
      x: 1365, y: 785, hPx: 410, lightDir: -1, rimCol: '#fff4c8', rimAmt: 0.26, shadowA: 0.36,
      pose: {
        exp: 'deadpan', yaw: -0.12,
        armL: { hand: [-36, -395], bend: 0.58, pose: 'grip' },
        armR: { hand: [36, -395], bend: -0.58, pose: 'grip', prop: 'phone', propDX: -36, propDY: -22, propRot: 0.06 },
      },
    });
    const h = P.placeChar(c, 'hero', {
      x: 960, y: 892, hPx: 555, lightDir: -1, rimCol: '#fff4c8', rimAmt: 0.32, shadowA: 0.44,
      pose: {
        exp: 'determined', yaw: 1.26, bodyYaw: 1.18, lean: 0.06,
        legL: { foot: [-34, 0] }, legR: { foot: [34, 0] },
        armR: { hand: [92, -315], bend: -0.38, pose: 'fist' },
      },
    });
    P.drawValueSign(c, '0$', 1152, 882, 126, { lightDir: -1 });
    P.drawFgGrass(c, 0.8, '#368a24', '#6ec438', 78);
    P.applyGrade(c, { vig: 0.14 });
    check('02_backyard', cv, c, { chars: [h, f], badges: [] });
    P.drawLabel(c, '02 BACKYARD — painted leaves + 0$ shadow + grass');
    savePNG(cv, 'v8_backyard_1080.png');
    tiles.push(['02 BACKYARD', cv]);
  }

  // 3. BUNKER — Professor (round belly + contour suspenders + yellow headphones!) + Yellow Hero + ABRI 17!
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    P.drawPlate(c, bunkImg, { zoom: 1.02 });
    // Stencil "ABRI 17" right inside the real blank steel plaque above the yellow bulkhead doorway!
    c.save(); c.translate(1414, 290); c.rotate(0.015);
    c.font = '900 22px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(20,16,18,0.88)'; c.fillText('ABRI 17', 1, 1);
    c.fillStyle = '#3a2e22'; c.fillText('ABRI 17', 0, 0); c.restore();

    const p = P.placeChar(c, 'professor', {
      x: 910, y: 955, hPx: 660, lightDir: -1, rimCol: '#ffdca0', rimAmt: 0.30, tintCol: '#1e2850', tintAmt: 0.06,
      pose: {
        exp: 'deadpan', yaw: 0.08,
        armL: { hand: [-152, -368], bend: 0.48, pose: 'open', ang: 2.3 },
        armR: { hand: [150, -520], bend: -0.78, pose: 'grip', ang: -1.45, prop: 'headphones', propDX: 4, propDY: 8, propRot: 0.04 },
      },
    });
    const h = P.placeChar(c, 'hero', {
      x: 1270, y: 938, hPx: 625, lightDir: -1, rimCol: '#b8d4ff', rimAmt: 0.28, tintCol: '#1e2850', tintAmt: 0.06,
      pose: {
        exp: 'sad', yaw: -0.22,
        armL: { hand: [-96, -305], bend: 0.42, pose: 'rest' },
        armR: { hand: [96, -305], bend: -0.42, pose: 'rest' },
      },
    });
    P.drawDust(c, 2.4, 38, '#ffdca8', 0.32);
    P.applyGrade(c, { vig: 0.30 });
    check('03_bunker', cv, c, { chars: [p, h], badges: [], allowMoody: true });
    P.drawLabel(c, '03 BUNKER — real console + round belly professor');
    savePNG(cv, 'v8_bunker_1080.png');
    tiles.push(['03 BUNKER', cv]);
  }

  // 4. CORRIDOR — Yellow Hero + smug Kabir (12) + Sana + crisp hands + golden sunbeams!
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    P.drawPlate(c, corrImg, { zoom: 1.0, blur: 0.4 });
    const s = P.placeChar(c, 'sana', {
      x: 1245, y: 745, hPx: 340, lightDir: 1, rimCol: '#ffe6b0', rimAmt: 0.28, shadowA: 0.32,
      pose: { exp: 'smile', yaw: -0.35 },
    });
    const k = P.placeChar(c, 'kabir', {
      x: 685, y: 905, hPx: 605, lightDir: 1, rimCol: '#ffe6b0', rimAmt: 0.30, shadowA: 0.42,
      pose: {
        exp: 'smug', yaw: 0.18,
        armL: { hand: [-122, -370], bend: 0.46, pose: 'fist' },
        armR: { hand: [122, -370], bend: -0.46, pose: 'fist' },
      },
    });
    const h = P.placeChar(c, 'hero', {
      x: 1020, y: 985, hPx: 635, lightDir: 1, rimCol: '#ffe8b4', rimAmt: 0.34, shadowA: 0.44,
      pose: {
        exp: 'worried', yaw: -0.18,
        armL: { hand: [-102, -308], bend: 0.44, pose: 'rest' },
        armR: { hand: [102, -308], bend: -0.44, pose: 'rest' },
      },
    });
    const b1 = P.drawScoreBadge(c, k.x, k.headY - k.headR - 68, 12, 1.05);
    P.drawDust(c, 0.7, 36, '#fff0c8', 0.46);
    P.applyGrade(c, { vig: 0.18, tint: '#ffe6b8', tintA: 0.04 });
    check('04_corridor', cv, c, { chars: [s, k, h], badges: [b1] });
    P.drawLabel(c, '04 CORRIDOR — crimson lockers + fixed hands + yellow hero');
    savePNG(cv, 'v8_corridor_1080.png');
    tiles.push(['04 CORRIDOR', cv]);
  }

  // 5. ROOFTOP SUNSET — Dad + custom prompt character "nova" + fairy lights!
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    P.drawPlate(c, roofImg, { zoom: 1.0 });
    const d = P.placeChar(c, 'dad', {
      x: 760, y: 920, hPx: 595, lightDir: -1, rimCol: '#ffbe78', rimAmt: 0.40, tintCol: '#422058', tintAmt: 0.08,
      pose: { exp: 'soft', yaw: 0.28, armR: { hand: [110, -455], bend: -0.65, pose: 'open', ang: -0.5 } },
    });
    const n = P.placeChar(c, 'nova', {
      x: 1140, y: 920, hPx: 540, lightDir: -1, rimCol: '#ffbe78', rimAmt: 0.40, tintCol: '#422058', tintAmt: 0.08,
      pose: { exp: 'determined', yaw: -0.26, armL: { hand: [-96, -310], bend: 0.4, pose: 'fist' } },
    });
    P.drawDust(c, 3.1, 36, '#ffd28e', 0.36);
    P.applyGrade(c, { vig: 0.24, tint: '#ff9668', tintA: 0.06 });
    check('05_rooftop', cv, c, { chars: [d, n], badges: [], allowMoody: true });
    P.drawLabel(c, '05 ROOFTOP — custom "What If" character (nova)');
    savePNG(cv, 'v8_rooftop_1080.png');
    tiles.push(['05 ROOFTOP', cv]);
  }

  // 6. BATHROOM MIRROR — Reflection strictly clipped inside mirror glass + glowing 41 + condensation sheen!
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    P.drawPlate(c, bathImg, { zoom: 1.0 });
    c.save();
    c.beginPath(); c.rect(498, 206, 922, 502); c.clip();
    c.globalAlpha = 0.90;
    const h = P.placeChar(c, 'hero', {
      x: 960, y: 1290, hPx: 940, lightDir: 0, rimCol: '#98e0ff', rimAmt: 0.38, tintCol: '#1b3c58', tintAmt: 0.14, shadow: false,
      pose: { exp: 'shock', pitch: 0.08, lookY: -0.3 },
    });
    const b1 = P.drawScoreBadge(c, 960, 326, 41, 1.15);
    const sh = c.createLinearGradient(500, 206, 1300, 708);
    sh.addColorStop(0.28, 'rgba(180,225,255,0)'); sh.addColorStop(0.36, 'rgba(190,235,255,0.14)'); sh.addColorStop(0.42, 'rgba(180,225,255,0)');
    c.fillStyle = sh; c.fillRect(498, 206, 922, 502);
    c.restore();
    const dg = c.createRadialGradient(958, 728, 1, 958, 728, 11);
    dg.addColorStop(0, '#eefaff'); dg.addColorStop(0.5, '#72c8ff'); dg.addColorStop(1, 'rgba(100,200,255,0)');
    c.fillStyle = dg; c.beginPath(); c.arc(958, 728, 11, 0, Math.PI * 2); c.fill();
    P.applyGrade(c, { vig: 0.32 });
    check('06_bathroom', cv, c, { chars: [h], badges: [b1], allowMoody: true, isCloseUp: true });
    P.drawLabel(c, '06 BATHROOM — clipped mirror reflection + "41"');
    savePNG(cv, 'v8_bathroom_1080.png');
    tiles.push(['06 BATHROOM', cv]);
  }

  // 7. CAST LINEUP (16 diverse characters — 14 built-in + 2 custom "What If" roles!)
  {
    const cv = createCanvas(W, H), c = cv.getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#f4f0fa'); bg.addColorStop(0.75, '#e6dff4'); bg.addColorStop(1, '#d2c8e8');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // Title banner cleanly at TOP so ZERO lower row labels get overlapped!
    c.fillStyle = '#200e4a'; c.beginPath(); c.roundRect(24, 22, 920, 48, 12); c.fill();
    c.strokeStyle = '#ffcf38'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#fff9ee'; c.font = '700 22px "DejaVu Sans", sans-serif'; c.textBaseline = 'middle';
    c.fillText(`CAST LINEUP (${Object.keys(CH.CAST).length}) — yellow hero + fixed hands + belly curve`, 46, 46);
    const names = Object.keys(CH.CAST);
    const chars = [];
    names.forEach((n, i) => {
      const row = i < 8 ? 0 : 1, col = i % 8;
      const x = 165 + col * 226, y = row === 0 ? 520 : 985;
      const hPx = CH.CAST[n].body === 'tall' ? 375 : CH.CAST[n].body === 'stout' ? 360 : 348;
      chars.push(P.placeChar(c, n, {
        x, y, hPx, shadowA: 0.25, rimAmt: 0,
        pose: {
          exp: i % 4 === 0 ? 'smile' : i % 4 === 1 ? 'deadpan' : i % 4 === 2 ? 'determined' : 'soft',
          armL: n === 'professor' ? { hand: [-130, -420], bend: 0.48, pose: 'open' } : undefined,
          armR: n === 'hero' ? { hand: [96, -370], bend: -0.55, pose: 'open' } : undefined,
        },
      }));
      c.fillStyle = CH.INK; c.font = '700 22px "DejaVu Sans", sans-serif'; c.textAlign = 'center';
      c.fillText(n, x, y + 36);
    });
    check('07_cast_lineup', cv, c, { chars, badges: [], allowMono: true });
    savePNG(cv, 'v8_cast_lineup.png');
  }

  // Build 3x2 Showcase Sheet
  {
    const TW = 640, TH = 360;
    const sh = createCanvas(TW * 3, TH * 2), sc = sh.getContext('2d');
    tiles.forEach(([, cv], i) => {
      sc.drawImage(cv, (i % 3) * TW, Math.floor(i / 3) * TH, TW, TH);
    });
    saveJPG(sh, 'v8_showcase_sheet.jpg', 92);
  }

  // Build v8 vs v7 vs Reference comparison sheet!
  {
    const refDir = path.join(OUT, 'ref_videos', 'analysis');
    const pairs = [
      ['Bedroom',  `${refDir}/vid2_steps/key_02.jpg`, `${OUT}/v7_bedroom_1080.png`,  `${OUT}/v8_bedroom_1080.png`],
      ['Backyard', `${refDir}/vid2_steps/key_03.jpg`, `${OUT}/v7_backyard_1080.png`, `${OUT}/v8_backyard_1080.png`],
      ['Bunker',   `${refDir}/vid1_iq/key_04.jpg`,    `${OUT}/v7_bunker_1080.png`,   `${OUT}/v8_bunker_1080.png`],
      ['Corridor', `${refDir}/micro/vid1_head_eyes.jpg`, `${OUT}/v7_corridor_1080.png`, `${OUT}/v8_corridor_1080.png`],
    ];
    const TW = 640, TH = 360, HH = 52;
    const cm = createCanvas(TW * 3, HH + TH * pairs.length), cc = cm.getContext('2d');
    cc.fillStyle = '#140a2e'; cc.fillRect(0, 0, cm.width, cm.height);
    cc.font = '700 26px "DejaVu Sans", sans-serif'; cc.fillStyle = '#fff0b8'; cc.textBaseline = 'middle';
    ['@toi-histoire Reference (1080p)', 'Previous v7 (procedural 3D)', 'Upgraded v8 (plates + yellow hero)'].forEach((h, i) => cc.fillText(h, i * TW + 20, HH / 2));
    for (let r = 0; r < pairs.length; r++) {
      const [lbl, rp, v7p, v8p] = pairs[r];
      for (let col = 0; col < 3; col++) {
        const src = [rp, v7p, v8p][col];
        if (!fs.existsSync(src)) continue;
        const im = await loadImage(src);
        const x0 = col * TW, y0 = HH + r * TH;
        const iw = im.width, ih = im.height;
        if (Math.abs(iw / ih - TW / TH) > 0.12) {
          cc.fillStyle = '#1c103c'; cc.fillRect(x0, y0, TW, TH);
          const sc = Math.min(TW / iw, TH / ih);
          cc.drawImage(im, x0 + (TW - iw * sc) / 2, y0 + (TH - ih * sc) / 2, iw * sc, ih * sc);
        } else cc.drawImage(im, x0, y0, TW, TH);
        cc.fillStyle = 'rgba(20,10,48,0.82)'; cc.fillRect(x0 + 8, y0 + 8, 220, 32);
        cc.font = '700 18px "DejaVu Sans", sans-serif'; cc.fillStyle = col === 2 ? '#ffe04d' : '#fff6dc';
        cc.fillText(`${['REF', 'v7', 'v8'][col]}: ${lbl}`, x0 + 16, y0 + 24);
      }
    }
    saveJPG(cm, 'v8_vs_v7_vs_ref.jpg', 92);
  }

  console.log(`\nALL VALIDATIONS OK: ${allOk}`);
  process.exit(allOk ? 0 : 1);
}

main().catch(err => { console.error(err); process.exit(1); });
