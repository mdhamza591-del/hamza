// "Secret Score" v5 — 61.9 s (1857 frames @ 30 fps) TOI-style demo using the FULL upgraded skill:
// v2 12-Pass Realism Engine (engine/realism.js, untouched) + measured @toi-histoire visual kit
// (engine/toi_kit.js) + v4 expressions & kinetic VFX (character.js / fx.js) + continuity bible validator (continuity.js).
// 37 shots (~35.9 shots/min, 1.67 s mean / 1.60 s median) timed to untouched 1-min ElevenLabs voiceover (vo.wav).
const E = '../../engine/', Q = require('../../library/world5.js'), R = require(E + 'realism');
const TK = require(E + 'toi_kit'), CT = require(E + 'continuity');
const { W, H, INK, Camera, clamp, lerp, ease, ramp, kf, kick, noise, hash, mix, rgba, layer } = require(E + 'core');
const C = require(E + 'character'), S = require(E + 'sets'), F = require(E + 'fx');
const { place, blend, blink, walkFront, walkSide, toScreen, UNIT, EXP, figure } = C;
const env = require('./env.json');
const PI = Math.PI, TAU = PI * 2;
const DUR = 61.9;
const voice = t => env[clamp(Math.round(t * 30), 0, env.length - 1)] || 0;

// 37-shot rapid-cut timeline (cut 0.05-0.15 s ahead of spoken beats in timings.json)
const T = {
  open: 0.00,        // 1.55s WS  - bloomFadeIn + hero deadpan walk + Kabir 12
  kabirHero: 1.55,   // 1.60s LOW - Kabir power shot + fgWipe lead-out
  kabirSplit: 3.15,  // 1.91s SPLIT - Kabir smirk 12 vs whispering crowd
  maaKitchen: 5.06,  // 1.16s MS  - golden kitchen + windowSlats + Maa 100
  maaHeroCU: 6.22,   // 1.40s CU  - warm reverse CU hero soft smile
  crowdTruck: 7.62,  // 1.83s MS  - corridor pan Meera(18), Dev(9), Rohan(24)
  crowdLook: 9.45,   // 2.23s MCU - Arjun(31), Sana(52) + whisperWave + valuePop
  scaleVoid: 11.68,  // 2.16s MS  - 1 to 100 glowing spectrum void
  iqPhone: 13.84,    // 1.20s INSERT - phonePOV w/ acting face reflection ("IQ?")
  iqBlueprint: 15.04,// 1.12s INSERT - diagramCard + pointFinger crossing out IQ
  eye: 16.16,        // 2.06s ECU - extreme eye close-up reflecting 12 & 100
  maskRule: 18.22,   // 2.08s CU  - smiling mask slides w/ motionGhost (88 -> 19)
  realSplit: 20.30,  // 1.70s SPLIT - Fake brokenHeart(12) vs Real heart(100)
  classWide: 22.00,  // 1.45s WS  - classroom establishing, Kabir waving
  heroSeat: 23.45,   // 1.19s MCU - reverse hero walking smiling toward seat
  classTalk: 24.64,  // 1.60s MS  - two-shot env.json lip-sync + staggered blink
  drop6: 26.24,      // 1.54s CU  - Kabir smug, 12 -> 6 + valuePop('-6')
  heroReact6: 27.78, // 1.74s CU  - hero panic + shockBurst ticks clear of eyes
  bagEmpty: 29.52,   // 2.08s INSERT - tactile open zipper bag + ?
  lunchCCTV: 31.60,  // 1.32s WS  - cctvOverlay CAM 02 CANTEEN peeking at Kabir
  cornerLaugh: 32.92,// 1.54s OTS - corridor corner Kabir laughing w/ blue notebook
  kabirPre: 34.46,   // 1.34s LOW - tight menacing push on 6 turning crimson
  drop3Hit: 35.80,   // 1.28s LOW - impactFlash + speedLines + 3 + valuePop('-3')
  silenceHero: 37.08,// 1.27s CU  - deadpan->sad + headHalo + frozen motes
  silenceWide: 38.35,// 1.49s WS  - lonely cold blue corridor, bystanders away
  turnVoice: 39.84,  // 1.64s MS  - golden sunbeam cuts cold corridor as hero turns
  notesOffer: 41.48, // 1.34s INSERT - clean insertVoid hand-off of green notebook
  zoyaCU: 42.82,     // 1.38s CU  - quiet Zoya soft smile + sparkleBurst
  heroWarmCU: 44.20, // 1.14s CU  - hero embarrassed shy relief
  zoyaGlow: 45.34,   // 1.68s MS  - emerald glow building above Zoya
  zoya96: 47.02,     // 1.78s OTS - 96 emerald reveal + sparkles
  bathWalk: 48.80,   // 2.10s WS  - R.bathroom3D walk-in + headHalo + glassStreaks
  mirrorWide: 50.90, // 2.34s OTS - bathroom mirror reflection + blurred shoulder
  lookUp: 53.24,     // 2.34s CU  - mirror eyes slowly lift upward
  aboveHead: 55.58,  // 2.34s CU  - hand wipes condensation fog + ? / ??
  reveal41: 57.92,   // 1.34s CU  - impactFlash + amber 41 + shock
  endMirror: 59.26,  // 2.64s MS  - slow haunting pullback, shock->deadpan hold
};

const HIT_DROP6 = 27.15;
const HIT_DROP3 = 35.85;
const HIT_41 = 58.04;
const hand = (t, k = 1) => ({ sx: noise(t * 0.9, 1) * 5 * k, sy: noise(t * 0.8, 2) * 4 * k, roll: noise(t * 0.5, 3) * 0.004 * k });
const cam = o => new Camera(o);
const wash = (c, col, a) => { if (a <= 0.002) return; c.save(); c.fillStyle = rgba(col, a); c.fillRect(0, 0, W, H); c.restore(); };
const ol = F.ol;

// Continuity Bible locked across the entire film (validated before render)
const BIBLE = CT.createBible({
  title: 'secret_score_v5',
  characters: {
    hero: { body: 'hero', outfit: 'royal-blue-hoodie', blinkSeed: 0 },
    kabir: { body: 'tall', outfit: 'varsity-maroon', blinkSeed: 4 },
    maa: { body: 'kid', outfit: 'morning-kitchen', blinkSeed: 5 },
    zoya: { body: 'kid', outfit: 'teal-sweater', blinkSeed: 7 },
    meera: { body: 'kid', outfit: 'lavender-sweater', blinkSeed: 2 },
    dev: { body: 'kid', outfit: 'orange-sweater-glasses', blinkSeed: 6 },
    rohan: { body: 'kid', outfit: 'green-sweater', blinkSeed: 1 },
    arjun: { body: 'kid', outfit: 'grey-sweater', blinkSeed: 3 },
    sana: { body: 'kid', outfit: 'rose-sweater', blinkSeed: 8 },
  },
  sets: {
    corridor: { keyDir: 'left', grade: 'daylight', floor: 'reflective-tile' },
    kitchen: { keyDir: 'right', grade: 'morning', floor: 'plaster-tile' },
    classroom: { keyDir: 'left', grade: 'daylight', floor: 'plaster-wood' },
    bathroom: { keyDir: 'top-left', grade: 'night', floor: 'slate-tile' },
    void: { keyDir: 'top', grade: 'night', floor: 'none' },
    insert: { keyDir: 'left', grade: 'daylight', floor: 'wood' },
  },
  props: ['notes_notebook', 'score_badge'],
});

function badgePos(X, who, extraY = 0) {
  const b = C.BODY[C.CAST[who]?.body || 'kid'];
  return [X.x, X.y + (b.headY - b.r * 1.48 - extraY) * X.s, X.s];
}
function headPos(X, who) {
  const b = C.BODY[C.CAST[who]?.body || 'kid'];
  return [X.x, X.y + b.headY * X.s, b.r * X.s];
}
function cu(c, who, x, y, s, pose) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const b = C.BODY[C.CAST[who]?.body || 'kid'];
  c.translate(0, -b.headY); figure(c, who, pose, s); c.restore();
}
function notebook(c, x, y, s = 1, rot = 0, o = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.shadowColor = 'rgba(20,16,58,0.38)'; c.shadowBlur = 18; c.shadowOffsetY = 10;
  const w = o.w || 150, h = o.h || 195;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 12);
  c.fillStyle = o.col || '#2c6fe0'; c.fill();
  c.shadowColor = 'transparent'; ol(c, o.ink || 8);
  R.applyTexture(c, -w / 2, -h / 2, w, h, 'fabric', 0.14);
  R.reliefBevel(c, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, -1, -1, { lw: 3, hi: 0.25, sh: 0.22 });
  c.beginPath(); c.roundRect(w / 2 - 14, -h / 2 + 8, 12, h - 16, 4);
  c.fillStyle = '#fff9ee'; c.fill(); ol(c, 4);
  c.fillStyle = o.spine || '#1c4294'; c.fillRect(-w / 2 + 4, -h / 2 + 6, 22, h - 12);
  c.beginPath(); c.roundRect(-w / 2 + 40, -h / 2 + 34, w - 72, 48, 6);
  c.fillStyle = '#fdf8ef'; c.fill(); ol(c, 4);
  c.strokeStyle = '#7f93c4'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-w / 2 + 52, -h / 2 + 52); c.lineTo(w / 2 - 44, -h / 2 + 52);
  c.moveTo(-w / 2 + 52, -h / 2 + 66); c.lineTo(w / 2 - 58, -h / 2 + 66); c.stroke();
  c.restore();
}

// ---------- 1. OPEN WALK: HOOK FRAME 1 + BLOOM FADE-IN (0.00 - 1.55) ----------
function openShot(c, t) {
  const k = ramp(t, 0, 1.55, 'lin');
  const cm = cam({ x: lerp(-0.18, 0.02, k), y: lerp(0.46, 0.84, ramp(t, 0.2, 1.5)), z: lerp(0.18, 0.04, k), yaw: lerp(0.05, 0.02, k), pitch: lerp(0.15, 0.06, k), f: 1.0, ...hand(t) });
  S.corridor(c, cm, { farR: 380 });
  R.depthHaze(c, 120, H * 0.62, '#ffe9cc', 0.14);
  R.lightBeam(c, 120, 140, 1180, 980, 260, 620, '255,232,188', 0.16);
  place(c, cm, 'sana', { x: -1.35, z: 5.7, blur: 1.4 }, { exp: 'smile', yaw: 0.7, bodyYaw: 0.5, ...R.breath(t, 1), ...R.eyeLife(t, 1), blink: blink(t, [0.95]) }, { shade: 0.22, sun: 0.35 });
  place(c, cm, 'meera', { x: 1.48, z: 4.95, blur: 0.6 }, { exp: 'smile', yaw: -0.65, bodyYaw: -0.45, ...R.breath(t, 2), blink: blink(t, [1.3]) }, { shade: 0.2, sun: 0.35 });
  place(c, cm, 'arjun', { x: 1.65, z: 4.15 }, { exp: 'smile', yaw: -0.9, bodyYaw: -0.5, ...R.breath(t, 3), blink: blink(t, [0.4]) }, { shade: 0.22, sun: 0.3 });
  const KX = place(c, cm, 'kabir', { x: 0.92, z: 4.42 - 0.15 * t }, { exp: 'smug', yaw: -0.22, bodyYaw: -0.2, ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }), blink: blink(t, [1.05]), armL: { hand: [-126, -395], bend: 1, pose: 'fist' }, armR: { hand: [126, -395], bend: -1, pose: 'fist' } }, { sun: 0.5, shade: 0.2, sunY: 0.3 });
  const kh = headPos(KX, 'kabir'); R.rimLight(c, kh[0], kh[1], kh[2], -1, '#ffe4b4', 0.44);
  R.bounceGlow(c, kh[0] + kh[2] * 0.9, kh[1] + kh[2] * 1.4, kh[2] * 2.1, '#ff5e62', 0.12);
  const kp = badgePos(KX, 'kabir', 16);
  R.scoreBadge(c, kp[0], kp[1] + 5 * Math.sin(t * 3), 12, kp[2] * 1.6, { a: 1, glow: 0.74, t: t * 3 });
  const w = walkFront(t * 1.9 + 0.2), b = R.breath(t, 0, 0.7);
  const HX = place(c, cm, 'hero', { x: -0.18, z: 3.0 - 0.58 * t }, { exp: blend('deadpan', 'worried', ramp(t, 0.75, 1.45)), ...w, ...R.eyeLife(t, 0), armL: { hand: [-128 + w.aL * 0.3, -196 + w.bob + w.aL * 0.4] }, armR: { hand: [128 + w.aR * 0.3, -196 + w.bob + w.aR * 0.4] }, headY: -w.bob * 0.35, sway: b.sway, string: b.string + w.aL * 0.008, pack: 1, yaw: lerp(0.05, 0.34, ramp(t, 0.55, 1.45)), blink: blink(t, [0.7]) }, { sun: 0.9, shade: 0.16 });
  const hh = headPos(HX, 'hero'); R.rimLight(c, hh[0], hh[1], hh[2], -1, '#ffebc2', 0.48);
  R.wetSheen(c, 0, H * 0.68, W, H * 0.32, t, { a: 0.06, far: '#ffe8d0', near: '#3a2248' });
  R.cornerAO(c, 0, 0, W, H, { depth: 48, a: 0.16, top: true, bot: false });
  R.motesCalm(c, t, 1, 24);
  TK.bloomFadeIn(c, t / 0.38, '#fffdf4'); // crisp opening flash from vid1_iq!
}

// ---------- 2. KABIR POWER SHOT + FGWIPE EXIT (1.55 - 3.15) ----------
function kabirHero(c, t) {
  const u = t - T.kabirHero, k = ramp(u, 0, 1.6);
  const cm = cam({ x: lerp(0.32, 0.18, k), y: lerp(0.82, 0.94, k), z: lerp(0.02, 0.36, k), yaw: lerp(0.12, 0.18, k), pitch: lerp(0.24, 0.20, k), roll: lerp(-0.04, -0.012, k), f: 1.28, ...hand(t, 0.7) });
  S.corridor(c, cm, { blur: 2.4 });
  R.depthHaze(c, 0, H * 0.6, '#ffe4be', 0.12);
  R.lightBeam(c, 160, 80, 1260, 1080, 280, 740, '255,228,184', 0.18);
  place(c, cm, 'rohan', { x: -0.45, z: 3.9, blur: 2.2 }, { exp: 'smile', yaw: 0.85, bodyYaw: 0.5, ...R.breath(t, 1), blink: blink(u, [0.85]) }, { shade: 0.24, sun: 0.22 });
  place(c, cm, 'meera', { x: 1.62, z: 3.45, blur: 1.4 }, { exp: 'smile', yaw: -0.8, bodyYaw: -0.5, ...R.breath(t, 2), blink: blink(u, [1.25]) }, { shade: 0.22, sun: 0.25 });
  const KX = place(c, cm, 'kabir', { x: 0.68, z: 2.45 }, { exp: blend('smile', 'smug', ramp(u, 0.3, 0.9)), yaw: lerp(-0.26, 0.08, ramp(u, 0.15, 0.8)), bodyYaw: -0.1, ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.10 }), blink: blink(u, [0.45]), armL: { hand: [-130, -408], bend: 1, pose: 'fist' }, armR: { hand: [130, -408], bend: -1, pose: 'fist' } }, { sun: 0.52, shade: 0.2, sunY: 0.3 });
  const kh = headPos(KX, 'kabir'); R.rimLight(c, kh[0], kh[1], kh[2], -1, '#ffe6b8', 0.55);
  R.bounceGlow(c, kh[0] + kh[2], kh[1] + kh[2] * 1.1, kh[2] * 2.4, '#e04248', 0.18);
  const kp = badgePos(KX, 'kabir', 18), pop = ramp(u, 0.08, 0.45, 'back');
  R.scoreBadge(c, kp[0], kp[1] + 5 * Math.sin(t * 2.8), 12, kp[2] * 1.54 * Math.max(0.01, pop), { pulse: kick(u, 0.7, 1, 2.5, 4), glow: 0.76, t: t * 3 });
  F.sparkleBurst(c, kh[0] + kh[2] * 1.15, kh[1] - kh[2] * 0.7, 56, 0.9, u);
  R.fgFrame(c, { side: 1, w: 120, blur: 14, col: '#4a0d1c', a: 0.32 });
  if (u > 1.38) F.fgWipe(c, (u - 1.38) / 0.22, { dir: -1, w: 460, col: '#3a0e22', blur: 20, a: 0.94 });
  R.motesCalm(c, t, 1, 22);
}

// ---------- 3. SPLIT PANEL: KABIR "12" VS WHISPERS (3.15 - 5.06) ----------
function kabirSplit(c, t) {
  const u = t - T.kabirSplit;
  F.splitPanel(c, lc => {
    const cm = cam({ x: 0.1, y: 1.12, z: lerp(0.5, 0.8, ramp(u, 0, 1.9)), yaw: 0.04, pitch: 0.08, f: 1.25 });
    S.corridor(lc, cm, { blur: 8 }); wash(lc, '#3a0c24', 0.25);
    cu(lc, 'kabir', 520, 620, 0.92, { exp: 'smug', yaw: 0.18, ...R.breath(t, 4), blink: blink(u, [1.1]) });
    R.rimLight(lc, 520, 620, 130, 1, '#ff7a6e', 0.5);
    R.scoreBadge(lc, 520, R.safeY(310, 130), 12, 1.48, { pulse: kick(u, 0.5, 0.9, 3, 5), glow: 0.88, t: t * 4, rawY: true });
  }, rc => {
    const g = rc.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2a2052'); g.addColorStop(1, '#141130');
    rc.fillStyle = g; rc.fillRect(0, 0, W, H);
    F.speedLines(rc, 1400, 560, t, { n: 26, rIn: 140, rOut: 780, col: '#8fa6ff', a: 0.12, speed: 6 });
    cu(rc, 'meera', 1240, 660, 0.72, { exp: 'sly', yaw: 0.35, ...R.breath(t, 2), blink: blink(u, [0.45]) });
    cu(rc, 'rohan', 1550, 680, 0.72, { exp: 'smirk', yaw: -0.35, ...R.breath(t, 1), blink: blink(u, [1.45]) });
    F.whisperWave(rc, 1360, 620, 1, t, 0.85, '#94b8ff');
    F.whisperWave(rc, 1435, 635, -1, t + 0.35, 0.85, '#94b8ff');
    TK.valuePop(rc, 1390, 410, '12?', clamp((u - 0.3) / 1.5), { size: 62, col: '#ff6e7e', rise: 45 });
  }, { split: 0.52, skew: 75, barW: 24, accent: '#5fe0f5' });
}

// ---------- 4. GOLDEN KITCHEN: MUMMY "100" (5.06 - 6.22) ----------
function maaKitchen(c, t) {
  const u = t - T.maaKitchen, k = ramp(u, 0, 1.16);
  const cm = cam({ x: lerp(-0.22, -0.08, k), y: lerp(1.22, 1.28, k), z: lerp(0.55, 0.96, k), yaw: lerp(0.06, 0.02, k), pitch: lerp(-0.04, 0.02, k), f: 1.25, ...hand(t, 0.6) });
  Q.kitchen(c, cm, t);
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.06);
  TK.windowSlats(c, 320, 600, 1180, 480, { col: '255,226,150', a: 0.28, skew: -140, n: 3 }); // golden floor slats!
  R.lightBeam(c, 1340, 80, 760, 1080, 260, 720, '255,222,158', 0.24);
  R.mistBank(c, 740, 480, 280, t, { n: 6, r: 90, a: 0.06, col: '255,244,220' });
  const turn = ramp(u, 0.1, 0.75, 'io');
  const MX = place(c, cm, 'maa', { x: 0.45, z: 3.35 }, { exp: blend('soft', 'smile', ramp(u, 0.2, 0.8)), yaw: lerp(-0.4, -0.18, turn), bodyYaw: lerp(-0.5, -0.22, turn), ...R.breath(t, 5), ...R.eyeLife(t, 5, { amp: 0.08 }), blink: blink(u, [0.75]), armL: { hand: [-110, -490], bend: 1, pose: 'open' }, armR: { hand: [120, -445], bend: -1, pose: 'rest' } }, { sun: 0.88, shade: 0.10, tint: '#ffe3b0', amt: 0.12 });
  const mh = headPos(MX, 'maa'); R.rimLight(c, mh[0], mh[1], mh[2], 1, '#fff0c4', 0.58);
  const mp = badgePos(MX, 'maa', 20), pop = ramp(u, 0.18, 0.58, 'back');
  R.bounceGlow(c, mh[0], mh[1] - mh[2] * 0.9, mh[2] * 1.9, '#5cf2b2', 0.24 * clamp(pop, 0, 1));
  R.scoreBadge(c, mp[0], mp[1] + 5 * Math.sin(t * 2.6), 100, mp[2] * 1.52 * Math.max(0.01, pop), { pulse: Math.max(0, Math.sin(u * 3.5)) * 0.45, glow: 0.88, t: t * 3 });
  place(c, cm, 'hero', { x: -0.62, z: 2.15, blur: 1.8 }, { exp: 'soft', yaw: 0.85, bodyYaw: 0.7, pitch: 0.1, pack: 1, ...R.breath(t, 0) }, { sun: 0.75, shade: 0.12 });
  R.fgFrame(c, { side: -1, w: 110, blur: 14, col: '#5a3622', a: 0.28 });
  R.motesCalm(c, t, 0.85, 30, '255,238,180', 0.72);
}

// ---------- 5. WARM REVERSE CU: HERO SEES 100 (6.22 - 7.62) ----------
function maaHeroCU(c, t) {
  const u = t - T.maaHeroCU;
  const cm = cam({ x: -0.06, y: 1.04, z: 2.0 - lerp(1.48, 1.24, ramp(u, 0, 1.4)), yaw: -0.06, pitch: 0.04, f: 1.38, ...hand(t, 0.5) });
  Q.kitchen(c, cm, t); R.depthHaze(c, 0, H, '#ffe3ad', 0.18); wash(c, '#ffdca0', 0.12);
  const HX = place(c, cm, 'hero', { x: -0.06, z: 2.0 }, { exp: blend('neutral', 'soft', ramp(u, 0.15, 0.7)), yaw: 0.22, tilt: 0.04, ...R.breath(t, 0), ...R.eyeLife(t, 0), blink: blink(u, [0.85]) }, { sun: 0.9, shade: 0.08, tint: '#ffe8bc', amt: 0.14 });
  const hh = headPos(HX, 'hero'); R.rimLight(c, hh[0], hh[1], hh[2], 1, '#fff2c8', 0.58);
  R.bounceGlow(c, hh[0] + hh[2] * 0.6, hh[1] - hh[2] * 0.5, hh[2] * 2.2, '#4cf0b2', 0.18);
  F.sparkleBurst(c, hh[0] + hh[2] * 1.15, hh[1] - hh[2] * 0.6, 52, 0.85, u);
  R.motesCalm(c, t, 0.8, 26, '255,244,196', 0.76);
}

// ---------- 6. CORRIDOR TRUCK: MEERA, DEV, ROHAN (7.62 - 9.45) ----------
function crowdTruck(c, t) {
  const u = t - T.crowdTruck, z = lerp(2.15, 3.65, ramp(u, -0.1, 1.9, 'io'));
  const cm = cam({ x: 0.65, y: 1.24, z, yaw: -1.48 - 0.03 * u, pitch: 0.075, roll: -0.01, f: 1.22, ...hand(t, 0.75) });
  S.corridor(c, cm, { blur: 3.0 }); R.depthHaze(c, 0, H * 0.55, '#c8e4ff', 0.14);
  R.lightBeam(c, W * 0.35, 0, W * 0.55, H, 420, 920, '255,244,218', 0.14);
  const P = [['meera', 2.45, 'smile', 18, 0.08, 1], ['dev', 3.25, 'worried', 9, 0.55, -1], ['rohan', 4.05, 'sly', 24, 1.05, 1]];
  for (const [n, zz, e, sc, d, s] of P) {
    const p = ramp(u, d, d + 0.32, 'back');
    const X = place(c, cm, n, { x: -1.68, z: zz }, { exp: e, yaw: -0.1 * s, bodyYaw: 0.18 * s, ...R.breath(t, zz), ...R.eyeLife(t, zz, { amp: 0.08 }), blink: blink(u, [d + 0.55]) }, { shade: 0.2, sun: 0.22 });
    const hh = headPos(X, n); R.rimLight(c, hh[0], hh[1], hh[2], 0, '#e8f4ff', 0.32);
    const bp = badgePos(X, n, 18); R.scoreBadge(c, bp[0], bp[1] + 5 * Math.sin(t * 2.5 + zz), sc, bp[2] * 1.48 * Math.max(0.01, p), { a: clamp(p, 0, 1), t: t * 2.5 + zz });
  }
  R.motesCalm(c, t, 1, 26, '190,235,255', 0.62);
}

// ---------- 7. CORRIDOR REVERSE: ARJUN(31), SANA(52) + VALUE POPS (9.45 - 11.68) ----------
function crowdLook(c, t) {
  const u = t - T.crowdLook, z = lerp(3.85, 5.15, ramp(u, 0, 2.23, 'io'));
  const cm = cam({ x: 0.55, y: 1.24, z, yaw: -1.42, pitch: 0.07, f: 1.26, ...hand(t, 0.7) });
  S.corridor(c, cm, { blur: 3.4 }); R.depthHaze(c, 0, H * 0.55, '#c8e4ff', 0.14);
  for (const [n, zz, e, sc, d, s] of [['arjun', 4.85, 'deadpan', 31, 0.15, -1], ['sana', 5.75, 'soft', 52, 0.65, 1]]) {
    const p = ramp(u, d, d + 0.34, 'back');
    const X = place(c, cm, n, { x: -1.68, z: zz }, { exp: e, yaw: -0.1 * s, bodyYaw: 0.16 * s, ...R.breath(t, zz), blink: blink(u, [d + 0.9]) }, { shade: 0.2, sun: 0.22 });
    const bp = badgePos(X, n, 18); R.scoreBadge(c, bp[0], bp[1] + 5 * Math.sin(t * 2.5 + zz), sc, bp[2] * 1.48 * Math.max(0.01, p), { a: clamp(p, 0, 1), t: t * 2.5 + zz });
    TK.valuePop(c, bp[0] + 135 * s, bp[1] + 58, `+${sc}`, clamp((u - d) / 1.4), { size: 42, rise: 36, col: sc > 40 ? '#55eb8e' : '#ffba49' });
  }
  F.whisperWave(c, 680, 460, 1, t, 0.65, '#bfe2ff');
  R.motesCalm(c, t, 1, 24, '190,235,255', 0.6);
}

// ---------- 8. VOID SPECTRUM: 1 TO 100 (11.68 - 13.84) ----------
function scaleVoid(c, t) {
  const u = t - T.scaleVoid;
  Q.voidBg(c, t, '#3556b0', '#1d2870', '#0e0738', '#8ad8ff');
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.05);
  const k = ramp(u, 0.08, 1.65, 'io');
  c.save(); const z = lerp(0.98, 1.07, ramp(u, 0, 2.16));
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  const mx = lerp(330, 1590, k), val = lerp(1, 100, k), pal = R.scorePalette(val);
  R.bounceGlow(c, mx, 520, 420, pal.edge, 0.28);
  TK.headHalo(c, 960, 740, 150, pal.edge, 0.28);
  cu(c, 'hero', 960, 740, 1.08, { exp: blend('shock', 'determined', ramp(u, 1.1, 1.9)), pitch: 0.14, yaw: lerp(-0.2, 0.2, ramp(u, 0.2, 1.7)), ...R.breath(t, 0), ...R.eyeLife(t, 0, { amp: 0.08 }), blink: blink(u, [1.2]) });
  R.rimLight(c, 960, 740, 148, 0, pal.edge, 0.45);
  const x0 = 310, x1 = 1610, y = 370, h = 42;
  c.beginPath(); c.roundRect(x0 - 8, y - h / 2 - 8, x1 - x0 + 16, h + 16, 28); c.fillStyle = '#0c082c'; c.fill(); ol(c, 8);
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#ff2b4a'); g.addColorStop(0.32, '#ff7b47'); g.addColorStop(0.55, '#ffba49'); g.addColorStop(0.8, '#55d8b8'); g.addColorStop(1, '#3ef0a4');
  c.beginPath(); c.roundRect(x0, y - h / 2, (x1 - x0) * k, h, 21); c.fillStyle = g; c.fill();
  R.scoreBadge(c, mx, y - 92, val, 1.28, { glow: 0.78, t: t * 3 });
  R.scoreBadge(c, x0, y + 86, 1, 0.92, { a: ramp(u, 0.05, 0.3), glow: 0.45 });
  R.scoreBadge(c, x1, y + 86, 100, 0.92, { a: ramp(u, 1.0, 1.4), glow: 0.65 });
  c.restore(); R.motesCalm(c, t, 1, 28, '175,230,255', 0.65);
}

// ---------- 9. PHONE POV: "PEHLE LAGA YE IQ HAI" (13.84 - 15.04) ----------
function iqPhone(c, t) {
  const u = t - T.iqPhone, k = ramp(u, 0, 1.2);
  const cm = cam({ x: -0.04, y: 1.15, z: 0.6, yaw: 0.05, pitch: 0.02, f: 1.22 });
  S.corridor(c, cm, { blur: 12 }); wash(c, '#1c2668', 0.24);
  TK.phonePOV(c, {
    x: lerp(990, 950, k), y: lerp(585, 535, k), s: lerp(1.18, 1.28, k), rot: lerp(-0.07, -0.02, k),
    subText: 'Pattern check', cardText: 'IQ?', cardCol: '#2e6fe6', reflectAsym: 0.35, reflectA: 0.22,
  });
  R.motesCalm(c, t, 0.85, 18, '190,220,255', 0.5);
}

// ---------- 10. BLUEPRINT CARD: CROSS OUT IQ (15.04 - 16.16) ----------
function iqBlueprint(c, t) {
  const u = t - T.iqBlueprint, strike = ramp(u, 0.45, 0.85, 'out');
  TK.diagramCard(c, 'HYPOTHESIS #1 — FLOATING NUMBER', (ctx, x, y, w, h) => {
    // left box: Brain + IQ?
    ctx.strokeStyle = '#22469e'; ctx.lineWidth = 6; ctx.strokeRect(x + 90, y + 110, 440, 400);
    ctx.save(); ctx.translate(x + 310, y + 290); Q.brain(ctx, 0, 0, 1.35, 1); ctx.restore();
    ctx.fillStyle = '#22469e'; ctx.font = '900 72px "DejaVu Sans", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('IQ?', x + 310, y + 585);
    // red X crossing out IQ?
    if (strike > 0.02) {
      ctx.strokeStyle = '#e5394f'; ctx.lineWidth = 22; ctx.lineCap = 'round';
      const e1 = clamp(strike * 2);
      ctx.beginPath(); ctx.moveTo(x + 120, y + 140); ctx.lineTo(lerp(x + 120, x + 500, e1), lerp(y + 140, y + 480, e1)); ctx.stroke();
      if (strike > 0.5) {
        const e2 = clamp((strike - 0.5) * 2);
        ctx.beginPath(); ctx.moveTo(x + 500, y + 140); ctx.lineTo(lerp(x + 500, x + 120, e2), lerp(y + 140, y + 480, e2)); ctx.stroke();
      }
    }
    // arrow -> REALNESS?
    ctx.strokeStyle = '#24055c'; ctx.lineWidth = 10; ctx.setLineDash([18, 12]);
    ctx.beginPath(); ctx.moveTo(x + 580, y + 310); ctx.lineTo(x + 880, y + 310); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#22469e'; ctx.lineWidth = 6; ctx.strokeRect(x + 930, y + 110, 520, 400);
    ctx.fillStyle = '#1b8e5a'; ctx.font = '900 58px "DejaVu Sans", sans-serif';
    ctx.fillText('1  —  100', x + 1190, y + 290);
    ctx.fillStyle = '#24055c'; ctx.font = '900 44px "DejaVu Sans", sans-serif';
    ctx.fillText('REALNESS', x + 1190, y + 375);
    // cartoon pointing finger tapping REALNESS box!
    const fy = lerp(y + 520, y + 420, ramp(u, 0.25, 0.7, 'out'));
    TK.pointFinger(ctx, x + 1200, fy, -0.35, 1.05);
  });
}

// ---------- 11. EYE CLOSE-UP: "PHIR SACH PATA CHALA" (16.16 - 18.22) ----------
function eyeShot(c, t) {
  const u = t - T.eye;
  const z = kf(u, [[0, 0.98], [1.4, 1.28, 'io'], [2.06, 1.42, 'io']]);
  const op = kf(u, [[0, 0.92], [0.16, 0.25, 'io'], [0.34, 1.06, 'out'], [1.9, 1.02, 'io']]);
  F.eyeShot(c, { zoom: z, open: op, brow: ramp(u, 0.2, 0.9), rot: lerp(0.012, -0.012, ramp(u, 0, 2)), reflect: q => {
    q.save(); q.globalAlpha = 0.88;
    R.scoreBadge(q, -16, -34, 12, 0.92, { glow: 0.6, rawY: true });
    R.scoreBadge(q, 24, 96, 100, 0.72, { glow: 0.72, rawY: true }); q.restore();
  } });
  for (let i = 0; i < 3; i++) {
    const v = (u - 0.35 - i * 0.48);
    if (v > 0 && v < 0.75) {
      c.save(); c.globalAlpha = 0.55 * (1 - v / 0.75); c.strokeStyle = '#5fd8f2'; c.lineWidth = Math.max(1, 14 * (1 - v));
      c.beginPath(); c.ellipse(W / 2, H * 0.52, Math.max(0, 240 + v * 1200), Math.max(0, 300 + v * 900), 0, 0, TAU); c.stroke(); c.restore();
    }
  }
}

// ---------- 12. MASK RULE + MOTION GHOST (18.22 - 20.30) ----------
function maskRule(c, t) {
  const u = t - T.maskRule, slide = ramp(u, 0.35, 1.45, 'io');
  Q.voidBg(c, t, '#42367c', '#231954', '#0e072e', '#d2a8ff');
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.05);
  const cx = 960, cy = 545, sc = lerp(88, 19, slide), pal = R.scorePalette(sc);
  R.bounceGlow(c, cx, 420, 360, pal.edge, 0.25);
  TK.headHalo(c, cx, cy + 50, 175, pal.edge, 0.28);
  cu(c, 'dev', cx, cy + 50, 1.38, { exp: blend('neutral', 'angry', slide), yaw: -0.05, ...R.breath(t, 6), ...R.eyeLife(t, 6, { amp: 0.06 }), blink: blink(u, [1.2]) });
  R.rimLight(c, cx, cy + 50, 175, 0, pal.edge, 0.42);
  const drawMask = (mc, ox, al) => {
    mc.save(); mc.translate(cx + ox, cy - 18 * slide); mc.rotate(0.22 * slide); mc.globalAlpha = al;
    mc.beginPath(); mc.arc(0, 0, 185, 0, TAU); mc.fillStyle = '#fff9f2'; mc.fill(); ol(mc, 12);
    mc.fillStyle = INK; mc.beginPath(); mc.arc(-62, -26, 20, 0, TAU); mc.arc(62, -26, 20, 0, TAU); mc.fill();
    mc.strokeStyle = INK; mc.lineWidth = 14; mc.lineCap = 'round'; mc.beginPath(); mc.arc(0, 16, 62, 0.25, PI - 0.25); mc.stroke();
    mc.restore();
  };
  F.motionGhost(c, i => drawMask(c, 250 * slide - i * 36 * slide, 0.22), { count: 2, dx: 0, a: 0.22 });
  drawMask(c, 250 * slide, lerp(0.92, 0.65, slide));
  R.scoreBadge(c, cx, 240 + 6 * Math.sin(t * 3), sc, 1.48, { pulse: kick(u, 0.45, 0.8, 3, 5), glow: 0.78, t: t * 4 });
  R.motesCalm(c, t, 0.8, 22, '220,190,255', 0.55);
}

// ---------- 13. SPLIT PANEL: FAKE 12 VS REAL 100 (20.30 - 22.00) ----------
function realSplit(c, t) {
  const u = t - T.realSplit, p = ramp(u, 0.08, 0.52, 'back'), p2 = ramp(u, 0.36, 0.82, 'back');
  F.splitPanel(c, lc => {
    const g = lc.createLinearGradient(0, 0, W * 0.55, H); g.addColorStop(0, '#44132b'); g.addColorStop(1, '#1a071c');
    lc.fillStyle = g; lc.fillRect(0, 0, W, H);
    lc.save(); lc.translate(540, 560); lc.scale(Math.max(0.01, p), Math.max(0.01, p));
    R.bounceGlow(lc, 0, 0, 260, '#ff3c50', 0.34);
    Q.brokenHeart(lc, 0, 10, 1.35, 0.88, t);
    R.scoreBadge(lc, 0, -210, 12, 1.32, { glow: 0.68, rawY: true }); lc.restore();
    F.speedLines(lc, 540, 560, t, { n: 22, rIn: 200, rOut: 620, col: '#ff526a', a: 0.16, speed: 8 });
  }, rc => {
    const g = rc.createLinearGradient(W * 0.45, 0, W, H); g.addColorStop(0, '#12423d'); g.addColorStop(1, '#091b2e');
    rc.fillStyle = g; rc.fillRect(0, 0, W, H);
    rc.save(); rc.translate(1380, 560); rc.scale(Math.max(0.01, p2), Math.max(0.01, p2));
    R.bounceGlow(rc, 0, 0, 300, '#3ef0a4', 0.4);
    Q.heart(rc, 0, 10, 1.38 + 0.06 * Math.sin(t * 5), 1, 0);
    R.scoreBadge(rc, 0, -210, 100, 1.32, { glow: 0.88, rawY: true }); lcSparkle(rc, 0, -20, u); rc.restore();
  }, { split: 0.5, skew: 80, barW: 24, accent: '#5fe0f5' });
}
const lcSparkle = (c, x, y, t) => F.sparkleBurst(c, x + 135, y - 95, 65, 1, t);

// ---------- 14. CLASSROOM WIDE: KABIR WAVING (22.00 - 23.45) ----------
function classWide(c, t) {
  const u = t - T.classWide, k = ramp(u, 0, 1.45);
  const cm = cam({ x: lerp(0.45, 0.15, k), y: 1.48, z: lerp(-0.65, -0.1, k), yaw: lerp(-0.08, -0.02, k), pitch: -0.03, f: 1.15, ...hand(t, 0.6) });
  Q.classroom(c, cm, t); R.depthHaze(c, 0, H * 0.56, '#fff0d4', 0.12);
  Q.seats(c, cm, t, { r0: 1, r1: 5, filter: s => !(s.r === 1 && (s.k === 2 || s.k === 3)), pose: s => (s.r === 1 && s.k === 1) ? { exp: 'soft', yaw: 0.2 } : { exp: 'neutral', yaw: 0 } });
  Q.beam(c, cm, 0.32);
  const wave = Math.sin(t * 8) * 28;
  const KX = place(c, cm, 'kabir', { x: 1.15, z: 1.85 }, { exp: 'smile', yaw: -0.35, bodyYaw: -0.2, ...R.breath(t, 4), blink: blink(u, [0.9]), armL: { hand: [-270 + wave, -880], bend: -1, pose: 'open', ang: -1.4 }, armR: { hand: [130, -395], bend: -1, pose: 'rest' } }, { sun: 0.6, shade: 0.16 });
  const kp = badgePos(KX, 'kabir', 18); R.scoreBadge(c, kp[0], kp[1] + 5 * Math.sin(t * 2.8), 12, kp[2] * 1.28, { glow: 0.64 });
  place(c, cm, 'hero', { x: -0.45, z: 1.55 }, { exp: 'soft', pack: 1, yaw: 0.55, bodyYaw: 0.35, ...R.breath(t, 0), blink: blink(u, [0.45]) }, { sun: 0.72, shade: 0.12 });
  R.motesCalm(c, t, 1, 22);
}

// ---------- 15. HERO WALKING TO SEAT MCU (23.45 - 24.64) ----------
function heroSeat(c, t) {
  const u = t - T.heroSeat, k = ramp(u, 0, 1.19);
  const cm = cam({ x: -0.1, y: 1.18, z: lerp(0.1, 0.35, k), yaw: 0.12, pitch: 0.05, f: 1.32, ...hand(t, 0.55) });
  Q.classroom(c, cm, t); Q.seats(c, cm, t, { r0: 2, r1: 5 });
  Q.beam(c, cm, 0.35);
  const HX = place(c, cm, 'hero', { x: lerp(-0.35, -0.05, k), z: 1.95 }, { exp: blend('neutral', 'smile', ramp(u, 0.1, 0.6)), pack: 1, yaw: 0.32, bodyYaw: 0.2, ...R.breath(t, 0), blink: blink(u, [0.75]) }, { sun: 0.82, shade: 0.12 });
  const hh = headPos(HX, 'hero'); R.rimLight(c, hh[0], hh[1], hh[2], -1, '#fff0c8', 0.52);
  R.motesCalm(c, t, 0.9, 20);
}

// ---------- 16. CLASSROOM TWO-SHOT: LIP-SYNC (24.64 - 26.24) ----------
function classTalk(c, t) {
  const u = t - T.classTalk, k = ramp(u, 0, 1.6);
  const cm = cam({ x: lerp(0.15, 0.32, k), y: 1.22, z: lerp(0.15, 0.48, k), yaw: 0.08, pitch: 0.06, f: 1.28, ...hand(t, 0.65) });
  Q.classroom(c, cm, t); Q.seats(c, cm, t, { r0: 2, r1: 5 });
  R.lightBeam(c, 120, 60, 1180, H, 320, 740, '255,240,198', 0.18);
  const v = voice(t);
  const KX = place(c, cm, 'kabir', { x: 0.85, z: 2.35 }, { exp: { ...EXP.smile, mo: clamp(v * 0.85, 0, 0.85), mc: 0.72 }, yaw: -0.45, bodyYaw: -0.25, tilt: 0.05 * Math.sin(t * 4), ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }), blink: blink(u, [0.95]), armL: { hand: [-275, -520], bend: -1, pose: 'open', ang: -2.4 }, armR: { hand: [128, -395], bend: -1, pose: 'rest' } }, { sun: 0.62, shade: 0.16 });
  const kp = badgePos(KX, 'kabir', 16); R.scoreBadge(c, kp[0], kp[1] + 4 * Math.sin(t * 3), 12, kp[2] * 1.38, { glow: 0.66 });
  place(c, cm, 'hero', { x: -0.22, z: 2.05 }, { exp: 'soft', pack: 1, yaw: 0.65, bodyYaw: 0.5, ...R.breath(t, 0), blink: blink(u, [0.3]) }, { sun: 0.72, shade: 0.12 });
  R.motesCalm(c, t, 1, 20);
}

// ---------- 17. SCORE DROP: 12 -> 6 + SMUG + VALUEPOP (26.24 - 27.78) ----------
function drop6(c, t) {
  const u = t - T.drop6, k = ramp(u, 0, 1.54), drop = ramp(u, 0.35, 1.05, 'io');
  const cm = cam({ x: 0.12, y: 1.24, z: lerp(0.18, 0.52, k), yaw: 0.04, pitch: 0.14, f: 1.22, ...hand(t, 0.7), sx: kick(t, HIT_DROP6, 1, 9, 8) * 14, sy: kick(t, HIT_DROP6, 1, 10, 8) * 10 });
  Q.classroom(c, cm, t); Q.seats(c, cm, t, { r0: 3, r1: 5 });
  wash(c, '#1c185a', 0.32 * drop);
  const KX = place(c, cm, 'kabir', { x: 0.24, z: 2.55 }, { exp: blend('smile', 'smug', drop), yaw: lerp(-0.18, 0.14, drop), tilt: lerp(0.03, -0.05, drop), ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }), blink: blink(u, [1.2]) }, { sun: 0.35 * (1 - drop), tint: '#6f78c8', amt: 0.22 * drop });
  const val = drop < 0.25 ? 12 : drop < 0.5 ? 11 : drop < 0.72 ? 9 : drop < 0.9 ? 7 : 6;
  const shake = kick(t, HIT_DROP6, 14, 14, 7), kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 24);
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.7, kh[2] * 2.3, '#ff4848', 0.30 * drop);
  R.rimLight(c, kh[0], kh[1], kh[2], 0, '#ff6a5c', 0.48 * drop);
  R.scoreBadge(c, bp[0] + shake, R.safeY(bp[1] + lerp(0, 14, drop), 145), val, bp[2] * 1.92, { pulse: kick(t, HIT_DROP6, 1.4, 3, 5), glow: 0.86 + 0.14 * drop, t: t * 5 });
  if (t >= HIT_DROP6 - 0.1) TK.valuePop(c, bp[0] + 150, bp[1] + 40, '-6', clamp((t - HIT_DROP6 + 0.1) / 0.9), { size: 60, col: '#ff4d61', rise: 72 });
  R.fgFrame(c, { side: -1, w: 115, blur: 14, col: '#181038', a: 0.36 });
  R.motesCalm(c, t, 0.7, 20, '255,140,120', 0.52 * drop);
}

// ---------- 18. HERO REACT TO "6": PANIC + SHOCKBURST (27.78 - 29.52) ----------
function heroReact6(c, t) {
  const u = t - T.heroReact6, k = ramp(u, 0, 1.74);
  const cm = cam({ x: 0.42, y: 0.94, z: 2.0 - lerp(1.52, 1.28, k), yaw: -0.28, pitch: 0.08, f: 1.38, ...hand(t, 0.65) });
  Q.classroom(c, cm, t); R.depthHaze(c, 0, H, '#1b1a56', 0.36); wash(c, '#1c144a', 0.28);
  const HX = place(c, cm, 'hero', { x: 0.04, z: 2.0 }, { exp: blend('worried', 'panic', ramp(u, 0.1, 0.55)), yaw: 0.15, pack: 1, bob: Math.sin(t * 44) * 2.5 * ramp(u, 0.1, 0.4), ...R.breath(t, 0), blink: blink(u, [1.3]) }, { shade: 0.2, tint: '#9cb0ff', amt: 0.14 });
  const hh = headPos(HX, 'hero');
  TK.headHalo(c, hh[0], hh[1], hh[2], '#ff7a8a', 0.25);
  R.rimLight(c, hh[0], hh[1], hh[2], 1, '#ff9aa8', 0.45);
  F.shockBurst(c, hh[0], hh[1], hh[2] * 1.18, ramp(u, 0.06, 0.32, 'out'), t);
  F.sweatDrop(c, hh[0] - hh[2] * 0.92, hh[1] - hh[2] * 0.45, 0.95, t);
  R.motesCalm(c, t, 0.25, 22, '255,150,150', 0.42);
}

// ---------- 19. LUNCH: EMPTY BAG INSERT (29.52 - 31.60) ----------
function bagEmpty(c, t) {
  const u = t - T.bagEmpty, k = ramp(u, 0, 2.0);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#4d3e62'); g.addColorStop(0.5, '#3b2f4e'); g.addColorStop(1, '#261d3a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const d = c.createLinearGradient(0, 120, 0, H); d.addColorStop(0, '#d8a166'); d.addColorStop(1, '#a9703d');
  c.fillStyle = d; c.fillRect(0, 210, W, H);
  R.applyTexture(c, 0, 210, W, H - 210, 'wood', 0.18, 1.2);
  R.cornerAO(c, 0, 210, W, H - 210, { depth: 62, a: 0.34, top: true, bot: false });
  c.save(); const z = lerp(1.0, 1.07, k); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  R.contactShadow(c, 960, 745, 265, 58, { castX: 48, castY: 14, a: 0.48 });
  R.contactShadow(c, 470, 765, 95, 26, { castX: 18, a: 0.34, rot: 0.42 });
  c.save(); c.translate(960, 560);
  c.beginPath(); c.roundRect(-220, -170, 440, 355, 62);
  const bg = c.createLinearGradient(-220, -170, 220, 185); bg.addColorStop(0, '#5a63a8'); bg.addColorStop(1, '#282d5e');
  c.fillStyle = bg; c.fill(); ol(c, 12); R.applyTexture(c, -220, -170, 440, 355, 'fabric', 0.14);
  R.reliefBevel(c, -210, -160, 420, 335, -1, -1, { lw: 4, hi: 0.22, sh: 0.24 });
  const openAmt = ramp(u, 0.0, 0.45, 'out');
  c.beginPath(); c.ellipse(0, -120, 185, 58 + 38 * openAmt, 0, 0, TAU); c.fillStyle = '#0e0b24'; c.fill(); ol(c, 10);
  c.strokeStyle = '#6f79c4'; c.lineWidth = 6; c.setLineDash([12, 10]);
  c.beginPath(); c.ellipse(0, -120, 174, 48 + 32 * openAmt, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.roundRect(-165, 25, 330, 130, 26); c.fillStyle = '#404785'; c.fill(); ol(c, 9);
  c.beginPath(); c.moveTo(-140, 58); c.quadraticCurveTo(0, 82, 140, 58); ol(c, 6); c.restore();
  const qp = ramp(u, 0.35, 0.78, 'back');
  if (qp > 0.02) {
    c.save(); c.translate(1410, 415 + 6 * Math.sin(t * 3)); c.scale(qp, qp);
    c.setLineDash([16, 12]); c.strokeStyle = '#fff5dc'; c.lineWidth = 8; c.strokeRect(-75, -96, 150, 192); c.setLineDash([]);
    c.fillStyle = '#ffdf78'; c.font = '900 100px "Liberation Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 4); c.restore();
  }
  const pull = Math.sin(u * 4.5) * 18 * ramp(u, 0.1, 0.5);
  Q.hand2(c, 745 - pull, 455, 240, 1140, '#0049cf', { pose: 'grip', ang: -0.45, hs: 2.25, w0: 195, w1: 160 });
  Q.hand2(c, 1175 + pull, 455, 1680, 1140, '#0049cf', { pose: 'grip', ang: -2.7, hs: 2.25, w0: 195, w1: 160 });
  Q.pen(c, 450, 740, 1.35, 0.42); c.restore();
}

// ---------- 20. CCTV PEEK: CAM 02 CORNER LAUGHING (31.60 - 32.92) ----------
function lunchCCTV(c, t) {
  const u = t - T.lunchCCTV, k = ramp(u, 0, 1.32);
  const cm = cam({ x: -1.15, y: 2.45, z: 0.65, yaw: lerp(0.32, 0.36, k), pitch: -0.34, f: 1.08 });
  S.corridor(c, cm, { blur: 1.5 });
  const j = Math.abs(Math.sin(t * 9)) * 10;
  place(c, cm, 'meera', { x: 1.48, z: 4.55 }, { exp: 'smile', yaw: -0.6, bodyYaw: -0.4, bob: -j }, { shade: 0.28, sun: 0.15 });
  place(c, cm, 'rohan', { x: -0.15, z: 4.65 }, { exp: 'smile', yaw: 0.7, bodyYaw: 0.45, bob: -j * 0.8 }, { shade: 0.28, sun: 0.15 });
  const KX = place(c, cm, 'kabir', { x: 0.65, z: 3.95 }, { exp: { ...EXP.smile, mo: 0.65 }, yaw: -0.15, bob: -j * 0.6, armL: { hand: [-205, -650 + j], bend: 1, pose: 'grip', ang: -0.3 }, prop: (cc, ink, w) => { if (w === 'mid') notebook(cc, -210, -685 + j, 0.82, -0.22, { ink: ink * 0.9 }); } }, { shade: 0.26, sun: 0.2 });
  const bp = badgePos(KX, 'kabir', 22); R.scoreBadge(c, bp[0], R.safeY(bp[1], 145), 6, bp[2] * 2.05, { glow: 0.85, t: t * 4 });
  TK.cctvOverlay(c, { t: u, label: 'CAM 02 — HALL CORNER', night: false, startSec: 12 * 3600 + 34 * 60 + 18 });
}

// ---------- 21. CORRIDOR OTS: LAUGHING WITH NOTES (32.92 - 34.46) ----------
function cornerLaugh(c, t) {
  const u = t - T.cornerLaugh, k = ramp(u, 0, 1.54);
  const cm = cam({ x: lerp(-0.52, -0.3, k), y: 1.05, z: lerp(0.55, 1.25, k), yaw: lerp(0.09, 0.12, k), pitch: 0.03, f: 1.28, ...hand(t, 0.75) });
  S.corridor(c, cm, { blur: 2.8 }); R.depthHaze(c, 0, H * 0.62, '#622854', 0.16); wash(c, '#2d1545', 0.18);
  const j = Math.abs(Math.sin(t * 9)) * 10;
  place(c, cm, 'meera', { x: 1.48, z: 4.55 }, { exp: 'smile', yaw: -0.6, bodyYaw: -0.4, bob: -j, tilt: 0.06 * Math.sin(t * 7), blink: blink(u, [0.9]) }, { shade: 0.25, sun: 0.2 });
  place(c, cm, 'rohan', { x: -0.15, z: 4.65 }, { exp: 'smile', yaw: 0.7, bodyYaw: 0.45, bob: -j * 0.8, tilt: -0.06 * Math.sin(t * 6.5), blink: blink(u, [0.4]) }, { shade: 0.25, sun: 0.2 });
  const KX = place(c, cm, 'kabir', { x: 0.65, z: 3.95 }, { exp: { ...EXP.smile, mo: 0.55 + 0.25 * Math.sin(t * 10), mc: 0.8 }, yaw: -0.15, bodyYaw: -0.1, bob: -j * 0.6, armL: { hand: [-205, -650 + j], bend: 1, pose: 'grip', ang: -0.3 }, armR: { hand: [128, -395], bend: -1, pose: 'fist' }, prop: (cc, ink, w) => { if (w === 'mid') notebook(cc, -210, -685 + j, 0.82, -0.22, { ink: ink * 0.9 }); } }, { shade: 0.24, sun: 0.28 });
  const kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 18);
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.8, kh[2] * 2.2, '#ff5050', 0.22);
  R.scoreBadge(c, bp[0], bp[1] + 5 * Math.sin(t * 3), 6, bp[2] * 1.48, { glow: 0.78, t: t * 4 });
  F.whisperWave(c, kh[0] + kh[2] * 1.4, kh[1], 1, t, 0.72, '#ff8e9c');
  place(c, cm, 'hero', { x: -0.95, z: 2.05, blur: 7, reflect: false, shadow: false }, { exp: 'worried', yaw: 1.05, bodyYaw: 1.0, pack: 1 }, { shade: 0.44, tint: '#2a164a', amt: 0.28 });
  R.motesCalm(c, t, 0.8, 18, '255,150,150', 0.45);
}

// ---------- 22. MENACING BUILD BEFORE HIT (34.46 - 35.80) ----------
function kabirPre(c, t) {
  const u = t - T.kabirPre, k = ramp(u, 0, 1.34);
  const cm = cam({ x: 0.1, y: 1.18, z: lerp(1.25, 1.56, k), yaw: 0.04, pitch: 0.16, roll: -0.02, f: 1.22, ...hand(t, 0.7) });
  S.corridor(c, cm, { blur: 8 }); wash(c, '#560a20', 0.24 + 0.1 * k);
  const KX = place(c, cm, 'kabir', { x: 0.2, z: 3.9 }, { exp: 'smug', yaw: -0.1, tilt: -0.04, ...R.breath(t, 4) }, { tint: '#ff5268', amt: 0.16, shade: 0.22 });
  const kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 24);
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.4, kh[2] * 2.8, '#ff2b4a', 0.30);
  R.rimLight(c, kh[0], kh[1], kh[2], 0, '#ff687c', 0.56);
  R.scoreBadge(c, bp[0], R.safeY(bp[1], 155), 6, bp[2] * lerp(1.65, 1.88, k), { pulse: 0.35 * Math.sin(t * 10), glow: 0.85, t: t * 8 });
  R.fgFrame(c, { side: 1, w: 120, blur: 15, col: '#2b0614', a: 0.42 });
}

// ---------- 23. CRIMINAL RED "3" HIT + IMPACT FLASH (35.80 - 37.08) ----------
function drop3Hit(c, t) {
  const hitK = ramp(t, HIT_DROP3 - 0.04, HIT_DROP3 + 0.12, 'out');
  const sx = kick(t, HIT_DROP3, 24, 14, 7), sy = kick(t, HIT_DROP3, 18, 12, 8);
  const cm = cam({ x: 0.1, y: 1.18, z: lerp(1.56, 1.88, ramp(t, T.drop3Hit, 37.08)), yaw: 0.04, pitch: 0.18, roll: -0.032, f: 1.24, sx, sy });
  S.corridor(c, cm, { blur: 9.5 }); wash(c, '#6b0a22', 0.40 + 0.18 * hitK);
  const KX = place(c, cm, 'kabir', { x: 0.2, z: 3.9 }, { exp: { ...EXP.smug, mo: 0.45 }, yaw: -0.1, bob: -Math.abs(Math.sin(t * 9)) * 7, tilt: -0.05 }, { tint: '#ff5268', amt: 0.26, shade: 0.22 });
  const kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 26), by = R.safeY(bp[1] - 10 * hitK, 155);
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.4, kh[2] * 3.1, '#ff2b4a', 0.56);
  R.rimLight(c, kh[0], kh[1], kh[2], 0, '#ff687c', 0.76);
  R.scoreBadge(c, bp[0], by, 3, bp[2] * lerp(1.88, 2.38, hitK), { pulse: kick(t, HIT_DROP3, 2.2, 4, 5), glow: 1.0, t: t * 8 });
  TK.valuePop(c, bp[0] + 160, by + 24, '-3', clamp((t - HIT_DROP3) / 1.05), { size: 62, col: '#ff5068', rise: 68 });
  if (t >= HIT_DROP3 && t < HIT_DROP3 + 0.42) F.speedLines(c, bp[0], by, t, { n: 40, rIn: 140, col: '#ff5e78', a: 0.65 * (1 - (t - HIT_DROP3) / 0.42) });
  if (t >= HIT_DROP3 && t < HIT_DROP3 + 0.18) F.impactFlash(c, 1 - (t - HIT_DROP3) / 0.18, '#ffdae0', true);
  R.fgFrame(c, { side: 1, w: 125, blur: 16, col: '#2b0614', a: 0.44 });
}

// ---------- 24. TOTAL SILENCE CU: DEADPAN -> SAD (37.08 - 38.35) ----------
function silenceHero(c, t) {
  const u = t - T.silenceHero, k = ramp(u, 0, 1.27);
  const cm = cam({ x: -0.02, y: 1.0, z: 2 - lerp(1.56, 1.34, k), yaw: 0.02, pitch: 0.02, f: 1.34, ...hand(t, 0.2) });
  S.corridor(c, cm, { blur: 11 }); R.depthHaze(c, 0, H * 0.72, '#222b6e', 0.32); wash(c, '#12184a', 0.46);
  const HX = place(c, cm, 'hero', { x: 0.02, z: 2.0 }, { exp: blend('deadpan', 'sad', ramp(u, 0.25, 1.0)), pack: 1, pitch: lerp(0.0, -0.14, k), ...R.breath(t, 0, 0.45), ...R.eyeLife(t, 0, { amp: 0.05 }), blink: blink(u, [0.7]), lookY: 0.35 }, { tint: '#8094d8', amt: 0.16, shade: 0.2, sun: 0.08 });
  const hh = headPos(HX, 'hero');
  TK.headHalo(c, hh[0], hh[1], hh[2], '#9bb8ff', 0.36);
  R.rimLight(c, hh[0], hh[1], hh[2], 0, '#96b4ff', 0.42);
  R.motesCalm(c, t, 0.1, 26, '170,190,255', 0.45);
}

// ---------- 25. LONELY WIDE CORRIDOR SILENCE (38.35 - 39.84) ----------
function silenceWide(c, t) {
  const u = t - T.silenceWide, k = ramp(u, 0, 1.49);
  const cm = cam({ x: 0.0, y: 1.15, z: lerp(-0.35, -0.05, k), yaw: 0, pitch: 0.02, f: 1.02, ...hand(t, 0.15) });
  S.corridor(c, cm, { blur: 2.4 }); R.depthHaze(c, 0, H * 0.72, '#1d2666', 0.38); wash(c, '#101644', 0.42);
  place(c, cm, 'dev', { x: -1.15, z: 5.5, blur: 3, reflect: false }, { exp: 'neutral', yaw: 2.6, bodyYaw: 2.6 }, { shade: 0.5, tint: '#1b2260', amt: 0.5 });
  place(c, cm, 'meera', { x: 1.25, z: 5.2, blur: 3, reflect: false }, { exp: 'neutral', yaw: -2.6, bodyYaw: -2.6 }, { shade: 0.5, tint: '#1b2260', amt: 0.5 });
  const HX = place(c, cm, 'hero', { x: 0.02, z: 3.1 }, { exp: 'sad', pack: 1, pitch: -0.18, ...R.breath(t, 0, 0.4) }, { tint: '#8094d8', amt: 0.2, shade: 0.22 });
  const hh = headPos(HX, 'hero'); TK.headHalo(c, hh[0], hh[1], hh[2], '#9bb8ff', 0.3);
  R.motesCalm(c, t, 0.08, 28, '170,190,255', 0.42);
}

// ---------- 26. TURN TO VOICE (39.84 - 41.48) ----------
function turnVoice(c, t) {
  const u = t - T.turnVoice, turn = ramp(u, 0.25, 1.25, 'io');
  const cm = cam({ x: -0.1, y: 1.08, z: lerp(0.35, 0.65, ramp(u, 0, 1.6)), yaw: lerp(0.0, 0.16, turn), pitch: 0.04, f: 1.32, ...hand(t, 0.5) });
  S.corridor(c, cm, { blur: 6.5 });
  const wg = c.createLinearGradient(0, 0, W, 0);
  wg.addColorStop(0, rgba('#1b2260', 0.36 * (1 - turn * 0.7))); wg.addColorStop(1, rgba('#ffe2a8', 0.32 * turn));
  c.fillStyle = wg; c.fillRect(0, 0, W, H);
  R.lightBeam(c, W * 0.85, 40, W * 0.45, H, 280, 740, '255,232,178', 0.22 * turn);
  place(c, cm, 'zoya', { x: 0.92, z: 3.45, blur: lerp(4, 1.5, turn) }, { exp: 'soft', yaw: -0.35, bodyYaw: -0.2, blink: blink(u, [1.1]), ...R.breath(t, 7) }, { sun: 0.88, shade: 0.1 });
  const HX = place(c, cm, 'hero', { x: -0.22, z: 1.95 }, { exp: blend('sad', 'neutral', turn), pack: 1, yaw: lerp(-0.1, 0.85, turn), bodyYaw: lerp(0.0, 0.45, turn), pitch: lerp(-0.12, 0.04, turn), ...R.breath(t, 0), blink: blink(u, [0.45]) }, { sun: 0.68, shade: 0.14 });
  const hh = headPos(HX, 'hero'); R.rimLight(c, hh[0], hh[1], hh[2], 1, '#ffe4a8', 0.55 * turn);
  R.fgFrame(c, { side: -1, w: 110, blur: 14, col: '#181442', a: 0.38 * (1 - turn * 0.5) });
  R.motesCalm(c, t, lerp(0.2, 0.9, turn), 26, '255,236,185', 0.6 * turn + 0.2);
}

// ---------- 27. CLEAN RADIAL VOID INSERT: NOTES HAND-OFF (41.48 - 42.82) ----------
function notesOffer(c, t) {
  const u = t - T.notesOffer, k = ramp(u, 0, 1.15, 'out');
  TK.insertVoid(c, '#fff0d4', '#c99e72'); // clean clutter-free vid1_iq key_05 radial void!
  R.lightBeam(c, 1520, -40, 820, H, 420, 920, '255,246,205', 0.24);
  c.save(); const z = lerp(1.0, 1.08, ramp(u, 0, 1.35)); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  const nx = lerp(1380, 980, k), ny = lerp(520, 500, k);
  R.bounceGlow(c, nx, ny, 380, '#ffefd0', 0.34);
  Q.hand2(c, nx + 140, ny + 45, 2020, 780, '#2b7a70', { pose: 'grip', ang: 2.9, hs: 2.4, w0: 210, w1: 165 });
  notebook(c, nx, ny, 2.05, lerp(0.18, -0.06, k), { col: '#329684', spine: '#1f6458', ink: 11 });
  const hx = lerp(260, 755, ramp(u, 0.25, 1.1, 'out'));
  Q.hand2(c, hx, ny + 80, -100, 920, '#0049cf', { pose: 'open', ang: -0.1, hs: 2.4, w0: 210, w1: 170 });
  c.restore(); R.motesCalm(c, t, 0.85, 28, '255,248,215', 0.8);
}

// ---------- 28. ZOYA CU: QUIET GIRL (42.82 - 44.20) ----------
function zoyaCU(c, t) {
  const u = t - T.zoyaCU, k = ramp(u, 0, 1.38);
  const cm = cam({ x: 0.04, y: 1.06, z: 2.2 - lerp(1.94, 1.66, k), yaw: 0.03, pitch: 0.01, f: 1.25, ...hand(t, 0.5) });
  Q.classroom(c, cm, t); Q.beam(c, cm, 0.42); R.depthHaze(c, 0, H * 0.62, '#fff0c8', 0.16); wash(c, '#ffe7bc', 0.12);
  const ZX = place(c, cm, 'zoya', { x: 0.06, z: 2.2 }, { exp: blend('neutral', 'soft', ramp(u, 0.15, 0.8)), yaw: lerp(-0.18, 0.06, ramp(u, 0.15, 0.9)), tilt: 0.06 * ramp(u, 0.25, 0.9), blush: 0.5 * ramp(u, 0.3, 1.0), ...R.breath(t, 7), ...R.eyeLife(t, 7, { amp: 0.08 }), blink: blink(u, [0.75]), armL: { hand: [-75, -395], bend: 1, pose: 'grip' }, armR: { hand: [75, -395], bend: -1, pose: 'grip' }, prop: (cc, ink, w) => { if (w === 'mid') notebook(cc, 0, -405, 0.85, 0.06, { col: '#329684', spine: '#1f6458', ink }); } }, { sun: 0.88, shade: 0.08, tint: '#ffe5b0', amt: 0.12 });
  const zh = headPos(ZX, 'zoya'); R.rimLight(c, zh[0], zh[1], zh[2], -1, '#fff2c8', 0.56);
  F.sparkleBurst(c, zh[0] + zh[2] * 1.15, zh[1] - zh[2] * 0.65, 58, 0.95, u);
  R.motesCalm(c, t, 0.85, 28, '255,244,200', 0.82);
}

// ---------- 29. HERO SHY RELIEF CU: EMBARRASSED (44.20 - 45.34) ----------
function heroWarmCU(c, t) {
  const u = t - T.heroWarmCU, k = ramp(u, 0, 1.14);
  const cm = cam({ x: -0.34, y: 1.02, z: 2.0 - lerp(1.52, 1.32, k), yaw: 0.22, pitch: 0.02, f: 1.36, ...hand(t, 0.45) });
  Q.classroom(c, cm, t); Q.beam(c, cm, 0.36); wash(c, '#ffe7c4', 0.16);
  const HX = place(c, cm, 'hero', { x: 0.0, z: 2.0 }, { exp: blend('sad', 'embarrassed', ramp(u, 0.08, 0.55)), blush: 0.42, yaw: 0.2, tilt: 0.04, pack: 1, ...R.breath(t, 0), blink: blink(u, [0.55]) }, { sun: 0.85, shade: 0.08, tint: '#fff0d0', amt: 0.14 });
  const hh = headPos(HX, 'hero'); R.rimLight(c, hh[0], hh[1], hh[2], 1, '#fff2c8', 0.55);
  F.sweatDrop(c, hh[0] - hh[2] * 0.9, hh[1] - hh[2] * 0.45, 0.72, t);
  R.motesCalm(c, t, 0.8, 24, '255,244,205', 0.72);
}

// ---------- 30. ZOYA GLOW BUILD (45.34 - 47.02) ----------
function zoyaGlow(c, t) {
  const u = t - T.zoyaGlow, k = ramp(u, 0, 1.68);
  const cm = cam({ x: 0.28, y: lerp(1.08, 1.22, k), z: lerp(0.55, 0.85, k), yaw: -0.18, pitch: lerp(0.06, 0.18, k), f: 1.34, ...hand(t, 0.55) });
  Q.classroom(c, cm, t); Q.beam(c, cm, 0.44); wash(c, '#c4ffe2', 0.08 * k);
  const ZX = place(c, cm, 'zoya', { x: 0.0, z: 2.35 }, { exp: 'soft', yaw: 0.04, blush: 0.55, tilt: 0.05, ...R.breath(t, 7), ...R.eyeLife(t, 7, { amp: 0.07 }), blink: blink(u, [0.9]) }, { sun: 0.9, shade: 0.08, tint: '#e4fff0', amt: 0.12 * k });
  const zh = headPos(ZX, 'zoya'), bp = badgePos(ZX, 'zoya', 22);
  R.bounceGlow(c, bp[0], bp[1], 195 * k + 35, '#3ef0a4', 0.34 * k);
  R.rimLight(c, zh[0], zh[1], zh[2], 0, '#96ffce', 0.45 * k);
  for (let i = 0; i < 6; i++) Q.spark(c, bp[0] + Math.cos(i * 1.05 + t * 2) * 85, bp[1] + Math.sin(i * 1.05 + t * 2) * 42, 24 * k * Math.max(0, Math.sin(t * 5 + i)), t);
  R.motesCalm(c, t, 0.85, 28, '180,255,220', 0.8);
}

// ---------- 31. ZOYA "96" REVEAL (47.02 - 48.80) ----------
function zoya96(c, t) {
  const u = t - T.zoya96, pop = ramp(u, 0.04, 0.42, 'back');
  const cm = cam({ x: -0.02, y: 1.24, z: lerp(0.85, 1.05, ramp(u, 0, 1.75)), yaw: 0.02, pitch: 0.13, f: 1.38, ...hand(t, 0.45) });
  Q.classroom(c, cm, t); Q.beam(c, cm, 0.46); wash(c, '#d8ffe8', 0.10);
  const ZX = place(c, cm, 'zoya', { x: 0.05, z: 2.35 }, { exp: blend('soft', 'smile', ramp(u, 0.15, 0.65)), yaw: 0.02, blush: 0.65, tilt: 0.06, ...R.breath(t, 7), ...R.eyeLife(t, 7, { amp: 0.08 }), blink: blink(u, [1.1]) }, { sun: 0.9, shade: 0.06, tint: '#dcffea', amt: 0.14 });
  const zh = headPos(ZX, 'zoya'), bp = badgePos(ZX, 'zoya', 24);
  R.bounceGlow(c, zh[0], zh[1] - zh[2] * 0.6, zh[2] * 2.8, '#3ef0a4', 0.34);
  R.rimLight(c, zh[0], zh[1], zh[2], 0, '#b8ffe0', 0.58);
  R.scoreBadge(c, bp[0], R.safeY(bp[1] + 5 * Math.sin(t * 2.8), 150), 96, bp[2] * 1.68 * Math.max(0.01, pop), { pulse: kick(u, 0.12, 1.0, 2.8, 4.5), glow: 0.95, t: t * 3.5 });
  F.sparkleBurst(c, bp[0] + 155, bp[1] - 20, 62, 1, u);
  place(c, cm, 'hero', { x: -0.92, z: 1.55, blur: 10, reflect: false, shadow: false }, { exp: 'smile', yaw: 1.15, bodyYaw: 1.1, pack: 1 }, { shade: 0.25, tint: '#fff0d0', amt: 0.18 });
  R.motesCalm(c, t, 0.9, 30, '190,255,225', 0.85);
}

// ---------- 32. 3D BATHROOM WALK-IN (48.80 - 50.90) ----------
function bathWalk(c, t) {
  const u = t - T.bathWalk, k = ramp(u, 0, 2.1);
  const cm = cam({ x: lerp(-0.48, -0.15, k), y: 1.15, z: lerp(-0.55, -0.12, k), yaw: lerp(0.12, 0.03, k), pitch: -0.02, f: 0.98, ...hand(t, 0.45) });
  R.bathroom3D(c, cm, t, { fog: 0.42, wipe: 0, flicker: true, steam: true });
  const hx = lerp(-1.12, 0.0, ramp(u, 0, 1.85, 'io')), stop = ramp(u, 1.65, 2.0);
  const w = walkSide((hx + 1.12) / (UNIT * 1.0), 1, 120, C.BODY.hero);
  const HX = place(c, cm, 'hero', { x: hx, z: 2.65, reflect: false, shadow: false }, {
    exp: 'deadpan', yaw: lerp(1.15, PI, stop), bodyYaw: lerp(1.2, PI, stop),
    bob: w.bob * (1 - stop), lean: w.lean * (1 - stop),
    legL: { foot: [lerp(w.legL.foot[0], -42, stop), w.legL.foot[1] * (1 - stop)], rot: w.legL.rot * (1 - stop) },
    legR: { foot: [lerp(w.legR.foot[0], 42, stop), w.legR.foot[1] * (1 - stop)], rot: w.legR.rot * (1 - stop) },
    armL: { hand: [-70 + w.swing * 35 * (1 - stop), -210] }, armR: { hand: [70 - w.swing * 35 * (1 - stop), -210] }, pack: 1,
  }, { shade: 0.28, tint: '#7fa8ee', amt: 0.22 });
  const hh = headPos(HX, 'hero'); TK.headHalo(c, hh[0], hh[1], hh[2], '#a8c8ff', 0.26);
  R.contactShadow(c, HX.x, HX.y + 4, 108 * HX.s, 22 * HX.s, { castX: -48 * HX.s, a: 0.56 });
  TK.glassStreaks(c, { n: 18, a: 0.06, col: '#b8dcff' });
  R.fgFrame(c, { side: -1, w: 120, blur: 16, col: '#0c1026', a: 0.48 });
  R.motesCalm(c, t, 0.3, 18, '180,215,255', 0.38);
}

// ---------- 33. 3D BATHROOM OTS INTO MIRROR (50.90 - 53.24) ----------
function mirrorWide(c, t) {
  const u = t - T.mirrorWide, k = ramp(u, 0, 2.34);
  const cm = cam({ x: lerp(0.32, 0.22, k), y: 1.38, z: lerp(0.55, 0.92, k), yaw: lerp(-0.08, -0.04, k), pitch: 0.04, f: 1.15, ...hand(t, 0.35) });
  R.bathroom3D(c, cm, t, { fog: 0.42, wipe: 0.0, flicker: true, steam: true, drawMirror: (mc, mq) => {
    const cx = (mq.x0 + mq.x1) / 2 - mq.w * 0.06, s = mq.h / 720, by = mq.y1 + 310 * s;
    TK.headHalo(mc, cx, by - 662 * s, 138 * s, '#a8c8ff', 0.26);
    mc.save(); mc.translate(cx, by); mc.scale(s, s);
    figure(mc, 'hero', { exp: 'deadpan', yaw: 0.06, bodyYaw: 0.05, pitch: -0.06, ...R.breath(t, 0, 0.8), ...R.eyeLife(t, 0, { amp: 0.06 }), blink: blink(u, [1.25]) }, s);
    mc.restore(); R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#c8e4ff', 0.48);
  } });
  TK.glassStreaks(c, { n: 16, a: 0.05, col: '#c8e4ff' });
  const bl = layer('hback');
  bl.c.save(); bl.c.translate(1480, 1520); bl.c.scale(1.62, 1.62);
  figure(bl.c, 'hero', { yaw: PI - 0.38, bodyYaw: PI - 0.38, ...R.breath(t, 0, 0.7) }, 1.62); bl.c.restore();
  c.save(); c.filter = 'blur(8px)'; c.globalAlpha = 0.92; c.drawImage(bl.cv, 0, 0); c.restore();
  R.fgFrame(c, { side: 1, w: 120, blur: 16, col: '#090d22', a: 0.48 });
  R.motesCalm(c, t, 0.25, 18, '180,215,255', 0.35);
}

// ---------- 34. MIRROR CU: SLOWLY LOOKING UP (53.24 - 55.58) ----------
function lookUp(c, t) {
  const u = t - T.lookUp, k = ramp(u, 0.25, 2.0, 'io');
  const cm = cam({ x: 0.08, y: 1.48, z: lerp(1.25, 1.56, ramp(u, 0, 2.34)), yaw: -0.02, pitch: lerp(0.02, 0.08, k), f: 1.24, ...hand(t, 0.3) });
  R.bathroom3D(c, cm, t, { fog: 0.42, wipe: 0.15 * k, flicker: true, bounceCol: '#ffba49', bounceAmt: 0.14 * k, drawMirror: (mc, mq) => {
    const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 660, by = mq.y1 + lerp(320, 360, k) * s;
    TK.headHalo(mc, cx, by - 662 * s, 138 * s, '#d8e4ff', 0.28);
    mc.save(); mc.translate(cx, by); mc.scale(s, s);
    figure(mc, 'hero', { exp: blend('deadpan', 'worried', k), pitch: lerp(-0.18, 0.28, k), lookY: lerp(0.4, -0.78, k), ...R.breath(t, 0, 0.6), blink: blink(u, [0.55]) }, s);
    mc.restore(); R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffe0a0', 0.24 + 0.22 * k);
  } });
  R.fgFrame(c, { side: 1, w: 110, blur: 16, col: '#090c20', a: 0.42 });
  R.motesCalm(c, t, 0.22, 18, '200,220,255', 0.32);
}

// ---------- 35. HAND WIPES FOG + FLICKERING "??" (55.58 - 57.92) ----------
function aboveHead(c, t) {
  const u = t - T.aboveHead, k = ramp(u, 0, 2.34), wipe = ramp(u, 0.2, 1.35, 'io');
  const cm = cam({ x: 0.02, y: 1.54, z: lerp(1.52, 1.72, k), yaw: 0.0, pitch: lerp(0.08, 0.13, k), f: 1.28, ...hand(t, 0.25) });
  R.bathroom3D(c, cm, t, { fog: 0.46, wipe, flicker: true, bounceCol: '#ffba49', bounceAmt: 0.24 + 0.16 * wipe, drawMirror: (mc, mq) => {
    const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 660, by = mq.y1 + 430 * s;
    mc.save(); mc.translate(cx, by); mc.scale(s, s);
    figure(mc, 'hero', { exp: 'worried', pitch: 0.32, lookY: -0.9, ...R.breath(t, 0, 0.65), blink: blink(u, [0.85]) }, s);
    mc.restore();
    const f = 0.5 + 0.5 * Math.sin(t * 18) * Math.cos(t * 7);
    R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffca6b', 0.35 + 0.3 * f * wipe);
    if (u > 0.35) R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.24, 0, s * 1.18, { text: u > 1.5 ? '??' : '?', col: { fill: '#3a2414', edge: '#ffba49', glow: '255,186,73', txt: '#ffeac0' }, a: ramp(u, 0.35, 1.4) * (0.45 + 0.5 * f), glow: 0.78, t: t * 9, rawY: true });
  } });
  if (u > 0.15 && u < 1.55) {
    const wp = ramp(u, 0.15, 1.35, 'io'), wx = lerp(790, 1180, wp), wy = lerp(475, 425, Math.sin(wp * PI));
    c.save(); c.globalAlpha = 0.68 * Math.sin(clamp((u - 0.15) / 1.4) * PI);
    Q.hand2(c, wx, wy, 1740, 1220, '#0049cf', { pose: 'flat', ang: -0.9, hs: 2.0, w0: 180, w1: 145 }); c.restore();
  }
  TK.glassStreaks(c, { n: 18, a: 0.06, col: '#e2f0ff' });
  R.motesCalm(c, t, 0.18, 18, '255,215,150', 0.32);
}

// ---------- 36. HARD REVEAL: "41" IN MIRROR + FLASH (57.92 - 59.26) ----------
function reveal41(c, t) {
  const k = ramp(t, HIT_41 - 0.04, HIT_41 + 0.14, 'out');
  const sx = kick(t, HIT_41, 20, 13, 8), sy = kick(t, HIT_41, 14, 11, 8);
  const cm = cam({ x: 0.02, y: 1.54, z: 1.72, yaw: 0.0, pitch: 0.11, f: 1.28, sx, sy });
  R.bathroom3D(c, cm, t, { fog: 0.38, wipe: 0.88, flicker: false, bounceCol: '#ffba49', bounceAmt: 0.44, drawMirror: (mc, mq) => {
    const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 660, rec = ramp(t, HIT_41, HIT_41 + 0.22, 'out');
    const by = mq.y1 + lerp(430, 395, rec) * s;
    TK.headHalo(mc, cx, by - 662 * s, 138 * s, '#ffcf78', 0.38);
    mc.save(); mc.translate(cx, by); mc.scale(s, s);
    figure(mc, 'hero', { exp: blend('worried', 'shock', rec), pitch: 0.24, lookY: -0.7, bob: kick(t, HIT_41, 6, 4, 7) }, s);
    mc.restore();
    R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffcb6e', 0.72);
    R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.24, 41, s * lerp(1.0, 1.38, k), { pulse: kick(t, HIT_41, 1.6, 3.6, 5), glow: 0.98, t: t * 5, rawY: true });
  } });
  if (t >= HIT_41 && t < HIT_41 + 0.15) F.impactFlash(c, 1 - (t - HIT_41) / 0.15, '#ffefd0', false);
  wash(c, '#120836', 0.12 * k);
}

// ---------- 37. FINAL PULLBACK: SHOCK -> DEADPAN ACCEPTANCE (59.26 - 61.90) ----------
function endMirror(c, t) {
  const u = t - T.endMirror, k = ramp(u, 0, 2.64, 'io');
  const cm = cam({ x: lerp(0.02, 0.22, k), y: lerp(1.52, 1.40, k), z: lerp(1.70, 0.85, k), yaw: lerp(0, -0.05, k), pitch: lerp(0.10, 0.04, k), f: lerp(1.28, 1.15, k), ...hand(t, 0.2) });
  R.bathroom3D(c, cm, t, { fog: 0.42, wipe: 0.86, lamp: lerp(0.24, 0.14, k), bounceCol: '#ffba49', bounceAmt: lerp(0.38, 0.22, k), drawMirror: (mc, mq) => {
    const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 700, by = mq.y1 + 335 * s;
    TK.headHalo(mc, cx, by - 662 * s, 138 * s, '#ffd080', lerp(0.34, 0.22, k));
    mc.save(); mc.translate(cx, by); mc.scale(s, s);
    figure(mc, 'hero', { exp: blend('shock', 'deadpan', ramp(u, 0.25, 1.35)), pitch: lerp(0.18, -0.04, ramp(u, 0.3, 1.6)), lookY: lerp(-0.55, 0.0, ramp(u, 0.3, 1.4)), ...R.breath(t, 0, 0.6), blink: blink(u, [1.7]) }, s);
    mc.restore();
    R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffca72', lerp(0.58, 0.35, k));
    R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.22 + 4 * Math.sin(t * 2.0), 41, s * 1.14, { pulse: 0.2 * Math.sin(t * 3.0), glow: lerp(0.88, 0.56, k), t: t * 3, rawY: true });
  } });
  TK.glassStreaks(c, { n: 16, a: 0.05, col: '#c8e4ff' });
  R.fgFrame(c, { side: 1, w: 145, blur: 18, col: '#080b1f', a: 0.52 });
  wash(c, '#0e0a2c', 0.22 * k);
  R.motesCalm(c, t, 0.16, 22, '255,215,150', 0.35);
}

// Act-graded 37-shot table using v2 R.actGrade presets
const SHOTS = [
  [T.open, openShot, R.actGrade('daylight')],
  [T.kabirHero, kabirHero, R.actGrade('daylight')],
  [T.kabirSplit, kabirSplit, R.actGrade('betrayal', { vig: 0.36 })],
  [T.maaKitchen, maaKitchen, R.actGrade('morning')],
  [T.maaHeroCU, maaHeroCU, R.actGrade('morning', { bloom: 0.14 })],
  [T.crowdTruck, crowdTruck, R.actGrade('daylight')],
  [T.crowdLook, crowdLook, R.actGrade('daylight')],
  [T.scaleVoid, scaleVoid, R.actGrade('night', { bloom: 0.15, vig: 0.42 })],
  [T.iqPhone, iqPhone, R.actGrade('night', { bloom: 0.12 })],
  [T.iqBlueprint, iqBlueprint, R.actGrade('daylight', { bloom: 0.05, vig: 0.18 })],
  [T.eye, eyeShot, R.actGrade('daylight', { bloom: 0.13 })],
  [T.maskRule, maskRule, R.actGrade('night', { bloom: 0.11, vig: 0.44 })],
  [T.realSplit, realSplit, R.actGrade('night', { bloom: 0.14, vig: 0.4 })],
  [T.classWide, classWide, R.actGrade('daylight')],
  [T.heroSeat, heroSeat, R.actGrade('daylight')],
  [T.classTalk, classTalk, R.actGrade('daylight')],
  [T.drop6, drop6, R.actGrade('betrayal', { vig: 0.44, tone: 'rgba(130,36,78,0.28)' })],
  [T.heroReact6, heroReact6, R.actGrade('betrayal', { vig: 0.46 })],
  [T.bagEmpty, bagEmpty, R.actGrade('daylight', { bloom: 0.08 })],
  [T.lunchCCTV, lunchCCTV, R.actGrade('daylight', { vig: 0.32, bloom: 0.04 })],
  [T.cornerLaugh, cornerLaugh, R.actGrade('betrayal', { vig: 0.44, tone: 'rgba(120,30,68,0.30)' })],
  [T.kabirPre, kabirPre, R.actGrade('betrayal')],
  [T.drop3Hit, drop3Hit, R.actGrade('betrayal', { bloom: 0.16 })],
  [T.silenceHero, silenceHero, R.actGrade('silence')],
  [T.silenceWide, silenceWide, R.actGrade('silence')],
  [T.turnVoice, turnVoice, R.actGrade('kindness', { bloom: 0.13 })],
  [T.notesOffer, notesOffer, R.actGrade('morning', { bloom: 0.15 })],
  [T.zoyaCU, zoyaCU, R.actGrade('kindness')],
  [T.heroWarmCU, heroWarmCU, R.actGrade('kindness', { bloom: 0.12 })],
  [T.zoyaGlow, zoyaGlow, R.actGrade('kindness', { bloom: 0.18 })],
  [T.zoya96, zoya96, R.actGrade('kindness', { bloom: 0.20 })],
  [T.bathWalk, bathWalk, R.actGrade('night')],
  [T.mirrorWide, mirrorWide, R.actGrade('night')],
  [T.lookUp, lookUp, R.actGrade('night')],
  [T.aboveHead, aboveHead, R.actGrade('night', { bloom: 0.13 })],
  [T.reveal41, reveal41, R.actGrade('night', { bloom: 0.17, tone: 'rgba(92,46,112,0.36)' })],
  [T.endMirror, endMirror, R.actGrade('night', { bloom: 0.13, vig: 0.56 })],
];

// Metadata array validated by engine/continuity.js
const META = [
  { id: 'open', start: T.open, end: T.kabirHero, set: 'corridor', size: 'WS', props: ['score_badge'], chars: [{ id: 'hero', side: 'L', blinkAt: 0.7 }, { id: 'kabir', side: 'R', blinkAt: 1.05 }] },
  { id: 'kabirHero', start: T.kabirHero, end: T.kabirSplit, set: 'corridor', size: 'LOW', props: ['score_badge'], chars: [{ id: 'kabir', side: 'R', blinkAt: 2.0 }] },
  { id: 'kabirSplit', start: T.kabirSplit, end: T.maaKitchen, set: 'corridor', size: 'SPLIT', allowGradeShift: true },
  { id: 'maaKitchen', start: T.maaKitchen, end: T.maaHeroCU, set: 'kitchen', size: 'MS', chars: [{ id: 'maa', side: 'R' }] },
  { id: 'maaHeroCU', start: T.maaHeroCU, end: T.crowdTruck, set: 'kitchen', size: 'CU', chars: [{ id: 'hero', side: 'L' }] },
  { id: 'crowdTruck', start: T.crowdTruck, end: T.crowdLook, set: 'corridor', size: 'MS' },
  { id: 'crowdLook', start: T.crowdLook, end: T.scaleVoid, set: 'corridor', size: 'MCU' },
  { id: 'scaleVoid', start: T.scaleVoid, end: T.iqPhone, set: 'void', size: 'MS' },
  { id: 'iqPhone', start: T.iqPhone, end: T.iqBlueprint, set: 'insert', size: 'INSERT', allowGradeShift: true },
  { id: 'iqBlueprint', start: T.iqBlueprint, end: T.eye, set: 'insert', size: 'INSERT', matchCut: true },
  { id: 'eye', start: T.eye, end: T.maskRule, set: 'insert', size: 'ECU' },
  { id: 'maskRule', start: T.maskRule, end: T.realSplit, set: 'void', size: 'CU' },
  { id: 'realSplit', start: T.realSplit, end: T.classWide, set: 'void', size: 'SPLIT' },
  { id: 'classWide', start: T.classWide, end: T.heroSeat, set: 'classroom', size: 'WS', chars: [{ id: 'hero', side: 'L' }, { id: 'kabir', side: 'R' }] },
  { id: 'heroSeat', start: T.heroSeat, end: T.classTalk, set: 'classroom', size: 'MCU', chars: [{ id: 'hero', side: 'L' }] },
  { id: 'classTalk', start: T.classTalk, end: T.drop6, set: 'classroom', size: 'MS', chars: [{ id: 'hero', side: 'L', blinkAt: 24.94 }, { id: 'kabir', side: 'R', blinkAt: 25.59 }] },
  { id: 'drop6', start: T.drop6, end: T.heroReact6, set: 'classroom', size: 'CU', allowGradeShift: true, chars: [{ id: 'kabir', side: 'R' }] },
  { id: 'heroReact6', start: T.heroReact6, end: T.bagEmpty, set: 'classroom', size: 'CU', matchCut: true, allowGradeShift: true, chars: [{ id: 'hero', side: 'L' }] },
  { id: 'bagEmpty', start: T.bagEmpty, end: T.lunchCCTV, set: 'insert', size: 'INSERT' },
  { id: 'lunchCCTV', start: T.lunchCCTV, end: T.cornerLaugh, set: 'corridor', size: 'WS', props: ['notes_notebook'] },
  { id: 'cornerLaugh', start: T.cornerLaugh, end: T.kabirPre, set: 'corridor', size: 'OTS', allowGradeShift: true, props: ['notes_notebook'] },
  { id: 'kabirPre', start: T.kabirPre, end: T.drop3Hit, set: 'corridor', size: 'LOW', allowGradeShift: true },
  { id: 'drop3Hit', start: T.drop3Hit, end: T.silenceHero, set: 'corridor', size: 'LOW', matchCut: true, allowGradeShift: true },
  { id: 'silenceHero', start: T.silenceHero, end: T.silenceWide, set: 'corridor', size: 'CU', allowGradeShift: true },
  { id: 'silenceWide', start: T.silenceWide, end: T.turnVoice, set: 'corridor', size: 'WS', allowGradeShift: true },
  { id: 'turnVoice', start: T.turnVoice, end: T.notesOffer, set: 'corridor', size: 'MS', allowGradeShift: true },
  { id: 'notesOffer', start: T.notesOffer, end: T.zoyaCU, set: 'insert', size: 'INSERT', allowGradeShift: true, props: ['notes_notebook'] },
  { id: 'zoyaCU', start: T.zoyaCU, end: T.heroWarmCU, set: 'classroom', size: 'CU', allowGradeShift: true, props: ['notes_notebook'] },
  { id: 'heroWarmCU', start: T.heroWarmCU, end: T.zoyaGlow, set: 'classroom', size: 'CU', matchCut: true, allowGradeShift: true },
  { id: 'zoyaGlow', start: T.zoyaGlow, end: T.zoya96, set: 'classroom', size: 'MS', allowGradeShift: true },
  { id: 'zoya96', start: T.zoya96, end: T.bathWalk, set: 'classroom', size: 'OTS', allowGradeShift: true },
  { id: 'bathWalk', start: T.bathWalk, end: T.mirrorWide, set: 'bathroom', size: 'WS' },
  { id: 'mirrorWide', start: T.mirrorWide, end: T.lookUp, set: 'bathroom', size: 'OTS' },
  { id: 'lookUp', start: T.lookUp, end: T.aboveHead, set: 'bathroom', size: 'CU' },
  { id: 'aboveHead', start: T.aboveHead, end: T.reveal41, set: 'bathroom', size: 'CU', matchCut: true },
  { id: 'reveal41', start: T.reveal41, end: T.endMirror, set: 'bathroom', size: 'CU', matchCut: true },
  { id: 'endMirror', start: T.endMirror, end: DUR, set: 'bathroom', size: 'MS', hold: true },
];

function draw(cv, c, f) {
  const t = f / 30;
  let s = SHOTS[0];
  for (const q of SHOTS) if (t >= q[0] - 1e-6) s = q;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.clearRect(0, 0, W, H);
  s[1](c, t);
  R.filmicGrade(cv, c, f, s[2]);
}

module.exports = { DUR, T, HIT_DROP6, HIT_DROP3, HIT_41, BIBLE, META, SHOTS, draw };
