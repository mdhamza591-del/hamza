// "Secret Score" v2 — 61.9 s (1857 frames @ 30 fps) TOI-style film with 12-Pass Cinematic Realism.
// Uses engine/realism.js (Pandora 12-pass pipeline): HDRI sky, Fresnel sheen, planar reflection,
// procedural surface textures, directional relief, blue-tinted soft shadows, ambient occlusion,
// gravity particles/mist, glass env/fog wipe, volumetric beams + depth haze, bounce GI, and filmic grade.
const E = '../../engine/', Q = require('../../library/world5.js'), R = require(E + 'realism');
const { W, H, INK, Camera, clamp, lerp, ease, ramp, kf, kick, noise, hash, mix, rgba, poly, seg, vgrad, layer } = require(E + 'core');
const C = require(E + 'character'), S = require(E + 'sets'), F = require(E + 'fx');
const { place, blend, blink, walkFront, walkSide, xform, toScreen, UNIT, EXP, figure } = C;
const env = require('./env.json');
const PI = Math.PI, TAU = PI * 2;
const DUR = 61.9;
const voice = t => env[clamp(Math.round(t * 30), 0, env.length - 1)] || 0;

// Exact shot start times, cut 0.05-0.15 s before key voice phrases from timings.json (untouched 1min vo.wav)
const T = {
  open: 0.00,
  kabirHero: 2.38,
  maa: 5.06,
  crowd: 7.62,
  scale: 11.68,
  iqGuess: 13.84,
  eye: 16.16,
  maskRule: 18.22,
  realRule: 20.30,
  classWide: 22.00,
  classTalk: 24.64,
  drop6: 26.24,
  bagEmpty: 29.52,
  cornerLaugh: 31.60,
  drop3: 34.46,
  silence: 37.08,
  turnVoice: 39.84,
  notesOffer: 41.48,
  zoyaCU: 42.82,
  zoyaGlow: 45.34,
  zoya96: 47.02,
  bathWalk: 48.80,
  mirrorWide: 50.90,
  lookUp: 53.24,
  aboveHead: 55.58,
  reveal41: 57.92,
  endMirror: 59.26,
};

const HIT_DROP3 = 35.85;
const HIT_41 = 58.04;
const hand = (t, k = 1) => ({ sx: noise(t * 0.9, 1) * 5 * k, sy: noise(t * 0.8, 2) * 4 * k, roll: noise(t * 0.5, 3) * 0.004 * k });
const cam = o => new Camera(o);
const wash = (c, col, a) => { if (a <= 0.002) return; c.save(); c.fillStyle = rgba(col, a); c.fillRect(0, 0, W, H); c.restore(); };
const ol = F.ol;

// Compute screen position just above a placed 3D character's head
function badgePos(X, who, extraY = 0) {
  const b = C.BODY[C.CAST[who]?.body || 'kid'];
  return [X.x, X.y + (b.headY - b.r * 1.48 - extraY) * X.s, X.s];
}

// Crisp rim-lit head position in screen coords
function headPos(X, who) {
  const b = C.BODY[C.CAST[who]?.body || 'kid'];
  return [X.x, X.y + b.headY * X.s, b.r * X.s];
}

// Helper for crisp 2D close-up figures
function cu(c, who, x, y, s, pose) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const b = C.BODY[C.CAST[who]?.body || 'kid'];
  c.translate(0, -b.headY);
  figure(c, who, pose, s);
  c.restore();
}

// Crisp notebook prop with paper edges & subtle directional bevel (Pass 05)
function notebook(c, x, y, s = 1, rot = 0, o = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.shadowColor = 'rgba(20,16,58,0.38)'; c.shadowBlur = 18; c.shadowOffsetY = 10;
  const w = o.w || 150, h = o.h || 195;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 12);
  c.fillStyle = o.col || '#2c6fe0'; c.fill();
  c.shadowColor = 'transparent'; ol(c, o.ink || 8);
  // Subtle fabric cover grain + bevel highlight
  R.applyTexture(c, -w / 2, -h / 2, w, h, 'fabric', 0.14);
  R.reliefBevel(c, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, -1, -1, { lw: 3, hi: 0.25, sh: 0.22 });
  // Pages on right edge
  c.beginPath(); c.roundRect(w / 2 - 14, -h / 2 + 8, 12, h - 16, 4);
  c.fillStyle = '#fff9ee'; c.fill(); ol(c, 4);
  c.fillStyle = o.spine || '#1c4294'; c.fillRect(-w / 2 + 4, -h / 2 + 6, 22, h - 12);
  // Label patch
  c.beginPath(); c.roundRect(-w / 2 + 40, -h / 2 + 34, w - 72, 48, 6);
  c.fillStyle = '#fdf8ef'; c.fill(); ol(c, 4);
  c.strokeStyle = '#7f93c4'; c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(-w / 2 + 52, -h / 2 + 52); c.lineTo(w / 2 - 44, -h / 2 + 52);
  c.moveTo(-w / 2 + 52, -h / 2 + 66); c.lineTo(w / 2 - 58, -h / 2 + 66);
  c.stroke(); c.restore();
}

// ---------- 1. OPENING WALK: HOOK FRAME 1 (0.00 - 2.38) ----------
function openShot(c, t) {
  const k = ramp(t, 0, 2.5, 'lin');
  const cm = cam({ x: lerp(-0.18, 0.02, k), y: lerp(0.46, 0.88, ramp(t, 0.4, 2.4)), z: lerp(0.18, 0.05, k), yaw: lerp(0.05, 0.02, k), pitch: lerp(0.16, 0.05, k), f: 1.0, ...hand(t) });
  S.corridor(c, cm, { farR: 380 });
  // Pass 10: Atmospheric depth haze + volumetric sunbeams from left windows
  R.depthHaze(c, 120, H * 0.62, '#ffe9cc', 0.14);
  R.lightBeam(c, 120, 140, 1180, 980, 260, 620, '255,232,188', 0.16);
  // Background admirers (far to near)
  place(c, cm, 'sana', { x: -1.35, z: 5.7, blur: 1.4 }, { exp: 'smile', yaw: 0.7, bodyYaw: 0.5, ...R.breath(t, 1), ...R.eyeLife(t, 1), blink: blink(t, [0.9]) }, { shade: 0.22, sun: 0.35 });
  place(c, cm, 'meera', { x: 1.48, z: 4.95, blur: 0.6 }, { exp: 'smile', yaw: -0.65, bodyYaw: -0.45, ...R.breath(t, 2), blink: blink(t, [1.5]) }, { shade: 0.2, sun: 0.35 });
  place(c, cm, 'arjun', { x: 1.65, z: 4.15 }, { exp: 'smile', yaw: -0.9, bodyYaw: -0.5, ...R.breath(t, 3), blink: blink(t, [0.5, 2.0]) }, { shade: 0.22, sun: 0.3 });
  // Kabir with glowing 12 already readable on Frame 0!
  const kZ = 4.45 - 0.14 * t;
  const KX = place(c, cm, 'kabir', { x: 0.92, z: kZ }, { exp: 'smirk', yaw: -0.22, bodyYaw: -0.2, ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }), blink: blink(t, [1.2]), armL: { hand: [-126, -395], bend: 1, pose: 'fist' }, armR: { hand: [126, -395], bend: -1, pose: 'fist' } }, { sun: 0.5, shade: 0.2, sunY: 0.3 });
  const kh = headPos(KX, 'kabir');
  R.rimLight(c, kh[0], kh[1], kh[2], -1, '#ffe4b4', 0.42);
  R.bounceGlow(c, kh[0] + kh[2] * 0.9, kh[1] + kh[2] * 1.4, kh[2] * 2.1, '#ff5e62', 0.12); // red locker bounce (11)
  const kp = badgePos(KX, 'kabir', 14);
  R.scoreBadge(c, kp[0], kp[1] + 5 * Math.sin(t * 3), 12, kp[2] * 1.58, { a: 1, glow: 0.72, t: t * 3 });
  // Hero walks forward cleanly in Frame 1 with window rim + red locker bounce
  const z = 3.05 - 0.58 * t, w = walkFront(t * 1.85 + 0.2), b = R.breath(t, 0, 0.7);
  const HX = place(c, cm, 'hero', { x: -0.18, z }, { exp: blend('neutral', 'worried', ramp(t, 0.8, 1.8)), ...w, ...R.eyeLife(t, 0), armL: { hand: [-128 + w.aL * 0.3, -196 + w.bob + w.aL * 0.4] }, armR: { hand: [128 + w.aR * 0.3, -196 + w.bob + w.aR * 0.4] }, headY: -w.bob * 0.35, sway: b.sway, string: b.string + w.aL * 0.008, pack: 1, yaw: lerp(0.05, 0.32, ramp(t, 0.7, 1.9)), blink: blink(t, [1.15]) }, { sun: 0.9, shade: 0.16 });
  const hh = headPos(HX, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], -1, '#ffebc2', 0.48);
  // Subtle wet floor sheen + corner AO (02/07)
  R.wetSheen(c, 0, H * 0.68, W, H * 0.32, t, { a: 0.06, far: '#ffe8d0', near: '#3a2248' });
  R.cornerAO(c, 0, 0, W, H, { depth: 48, a: 0.16, top: true, bot: false });
  R.motesCalm(c, t, 1, 24);
}

// ---------- 2. KABIR POWER SHOT: "12" (2.38 - 5.06) ----------
function kabirHero(c, t) {
  const u = t - T.kabirHero, k = ramp(u, 0, 2.5);
  const cm = cam({ x: lerp(0.32, 0.18, k), y: lerp(0.84, 0.94, k), z: lerp(0.02, 0.34, k), yaw: lerp(0.12, 0.18, k), pitch: lerp(0.24, 0.20, k), roll: lerp(-0.04, -0.012, k), f: 1.28, ...hand(t, 0.7) });
  S.corridor(c, cm, { blur: 2.4 });
  R.depthHaze(c, 0, H * 0.6, '#ffe4be', 0.12);
  R.lightBeam(c, 160, 80, 1260, 1080, 280, 740, '255,228,184', 0.18);
  place(c, cm, 'rohan', { x: -0.45, z: 3.9, blur: 2.2 }, { exp: 'smile', yaw: 0.85, bodyYaw: 0.5, ...R.breath(t, 1), blink: blink(u, [0.9]) }, { shade: 0.24, sun: 0.22 });
  place(c, cm, 'meera', { x: 1.62, z: 3.45, blur: 1.4 }, { exp: 'smile', yaw: -0.8, bodyYaw: -0.5, ...R.breath(t, 2), blink: blink(u, [1.6]) }, { shade: 0.22, sun: 0.25 });
  const KX = place(c, cm, 'kabir', { x: 0.68, z: 2.45 }, { exp: blend('smile', 'smirk', ramp(u, 0.4, 1.0)), yaw: lerp(-0.3, 0.08, ramp(u, 0.2, 0.9)), bodyYaw: -0.1, ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.10 }), blink: blink(u, [0.6, 2.1]), armL: { hand: [-130, -408], bend: 1, pose: 'fist' }, armR: { hand: [130, -408], bend: -1, pose: 'fist' } }, { sun: 0.52, shade: 0.2, sunY: 0.3 });
  const kh = headPos(KX, 'kabir');
  R.rimLight(c, kh[0], kh[1], kh[2], -1, '#ffe6b8', 0.55);
  R.bounceGlow(c, kh[0] + kh[2], kh[1] + kh[2] * 1.1, kh[2] * 2.4, '#e04248', 0.18);
  const kp = badgePos(KX, 'kabir', 18), pop = ramp(u, 0.15, 0.55, 'back');
  R.scoreBadge(c, kp[0], kp[1] + 6 * Math.sin(t * 2.8), 12, kp[2] * 1.48 * Math.max(0.01, pop), { pulse: kick(u, 0.9, 1, 2.5, 4), glow: 0.72, t: t * 3 });
  R.fgFrame(c, { side: 1, w: 120, blur: 14, col: '#4a0d1c', a: 0.32 }); // blurred red locker edge parallax
  R.motesCalm(c, t, 1, 22);
}

// ---------- 3. KITCHEN: MUMMY "100" (5.06 - 7.62) ----------
function maaShot(c, t) {
  const u = t - T.maa, k = ramp(u, 0, 2.5);
  const cm = cam({ x: lerp(-0.22, -0.05, k), y: lerp(1.22, 1.28, k), z: lerp(0.55, 1.05, k), yaw: lerp(0.06, 0.01, k), pitch: lerp(-0.04, 0.02, k), f: 1.25, ...hand(t, 0.6) });
  Q.kitchen(c, cm, t);
  // Pass 04/10/11: Warm morning plaster texture, golden volumetric sun shaft, cooking steam mist, golden bounce
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.06);
  R.lightBeam(c, 1340, 80, 760, 1080, 260, 720, '255,222,158', 0.24);
  R.mistBank(c, 740, 480, 280, t, { n: 6, r: 90, a: 0.06, col: '255,244,220' }); // gentle stove steam (08)
  const turn = ramp(u, 0.15, 0.85, 'io');
  const MX = place(c, cm, 'maa', { x: 0.45, z: 3.35 }, {
    exp: blend('soft', 'smile', ramp(u, 0.3, 0.9)),
    yaw: lerp(-0.4, -0.18, turn), bodyYaw: lerp(-0.5, -0.22, turn),
    ...R.breath(t, 5), ...R.eyeLife(t, 5, { amp: 0.08 }),
    blink: blink(u, [0.9, 2.1]),
    armL: { hand: [-110, -490], bend: 1, pose: 'open' },
    armR: { hand: [120, -445], bend: -1, pose: 'rest' },
  }, { sun: 0.88, shade: 0.10, tint: '#ffe3b0', amt: 0.12 });
  const mh = headPos(MX, 'maa');
  R.rimLight(c, mh[0], mh[1], mh[2], 1, '#fff0c4', 0.58);
  const mp = badgePos(MX, 'maa', 20), pop = ramp(u, 0.28, 0.72, 'back');
  // Pass 11: soft emerald-gold bounce glow illuminating maa's hair top
  R.bounceGlow(c, mh[0], mh[1] - mh[2] * 0.9, mh[2] * 1.9, '#5cf2b2', 0.22 * clamp(pop, 0, 1));
  R.scoreBadge(c, mp[0], mp[1] + 5 * Math.sin(t * 2.6), 100, mp[2] * 1.48 * Math.max(0.01, pop), { pulse: Math.max(0, Math.sin(u * 3.5)) * 0.45, glow: 0.86, t: t * 3 });
  const HX = place(c, cm, 'hero', { x: -0.62, z: 2.15, blur: 1.8 }, { exp: 'soft', yaw: 0.85, bodyYaw: 0.7, pitch: 0.1, pack: 1, ...R.breath(t, 0), blink: blink(u, [1.5]) }, { sun: 0.75, shade: 0.12 });
  const hh = headPos(HX, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], 1, '#ffe4a8', 0.42);
  R.fgFrame(c, { side: -1, w: 110, blur: 14, col: '#5a3622', a: 0.28 });
  R.motesCalm(c, t, 0.85, 30, '255,238,180', 0.72);
}

// ---------- 4. CORRIDOR CROWD: SCORES EVERYWHERE (7.62 - 11.68) ----------
function crowdShot(c, t) {
  const u = t - T.crowd, z = lerp(2.25, 4.95, ramp(u, -0.2, 4.2, 'io'));
  const cm = cam({ x: 0.65, y: 1.24, z, yaw: -1.48 - 0.03 * u, pitch: 0.075, roll: -0.01, f: 1.22, ...hand(t, 0.75) });
  S.corridor(c, cm, { blur: 3.0 });
  R.depthHaze(c, 0, H * 0.55, '#c8e4ff', 0.14);
  R.lightBeam(c, W * 0.35, 0, W * 0.55, H, 420, 920, '255,244,218', 0.14);
  const P = [
    ['meera', 2.45, 'smile', 18, 0.15, 1],
    ['dev', 3.25, 'worried', 9, 0.75, -1],
    ['rohan', 4.05, 'sly', 24, 1.35, 1],
    ['arjun', 4.85, 'neutral', 31, 1.95, -1],
    ['sana', 5.65, 'soft', 52, 2.55, 1],
  ];
  for (const [n, zz, e, sc, d, s] of P) {
    const p = ramp(u, d, d + 0.35, 'back');
    const X = place(c, cm, n, { x: -1.68, z: zz }, { exp: e, yaw: -0.1 * s, bodyYaw: 0.18 * s, ...R.breath(t, zz), ...R.eyeLife(t, zz, { amp: 0.08 }), blink: blink(u, [d + 0.8, d + 2.3]) }, { shade: 0.2, sun: 0.22 });
    const hh = headPos(X, n);
    R.rimLight(c, hh[0], hh[1], hh[2], 0, '#e8f4ff', 0.32);
    const bp = badgePos(X, n, 18);
    R.scoreBadge(c, bp[0], bp[1] + 5 * Math.sin(t * 2.5 + zz), sc, bp[2] * 1.45 * Math.max(0.01, p), { a: clamp(p, 0, 1), t: t * 2.5 + zz });
  }
  R.motesCalm(c, t, 1, 26, '190,235,255', 0.62);
}

// ---------- 5. VOID SPECTRUM: 1 TO 100 (11.68 - 13.84) ----------
function scaleShot(c, t) {
  const u = t - T.scale;
  Q.voidBg(c, t, '#3556b0', '#1d2870', '#0e0738', '#8ad8ff');
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.05);
  const k = ramp(u, 0.08, 1.65, 'io');
  c.save();
  const z = lerp(0.98, 1.07, ramp(u, 0, 2.2));
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  const mx = lerp(330, 1590, k), val = lerp(1, 100, k), pal = R.scorePalette(val);
  // Indirect colored GI bounce spilling down onto hero's face from the spectrum bar (11)
  R.bounceGlow(c, mx, 520, 420, pal.edge, 0.28);
  cu(c, 'hero', 960, 740, 1.08, { exp: 'shock', pitch: 0.14, yaw: lerp(-0.2, 0.2, ramp(u, 0.2, 1.7)), ...R.breath(t, 0), ...R.eyeLife(t, 0, { amp: 0.08 }), blink: blink(u, [1.3]) });
  R.rimLight(c, 960, 740, 148, 0, pal.edge, 0.45);
  const x0 = 310, x1 = 1610, y = 370, h = 42;
  c.beginPath(); c.roundRect(x0 - 8, y - h / 2 - 8, x1 - x0 + 16, h + 16, 28);
  c.fillStyle = '#0c082c'; c.fill(); ol(c, 8);
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#ff2b4a'); g.addColorStop(0.32, '#ff7b47'); g.addColorStop(0.55, '#ffba49'); g.addColorStop(0.8, '#55d8b8'); g.addColorStop(1, '#3ef0a4');
  c.beginPath(); c.roundRect(x0, y - h / 2, (x1 - x0) * k, h, 21); c.fillStyle = g; c.fill();
  R.scoreBadge(c, mx, y - 92, val, 1.28, { glow: 0.78, t: t * 3 });
  R.scoreBadge(c, x0, y + 86, 1, 0.92, { a: ramp(u, 0.05, 0.3), glow: 0.45 });
  R.scoreBadge(c, x1, y + 86, 100, 0.92, { a: ramp(u, 1.0, 1.4), glow: 0.65 });
  c.restore();
  R.motesCalm(c, t, 1, 28, '175,230,255', 0.65);
}

// ---------- 6. "PEHLE LAGA YE IQ HAI" (13.84 - 16.16) ----------
function iqGuess(c, t) {
  const u = t - T.iqGuess;
  const cm = cam({ x: -0.04, y: 1.02, z: 2 - lerp(1.52, 1.28, ramp(u, 0, 2.3)), yaw: 0.08, pitch: 0.03, f: 1.38, ...hand(t, 0.7) });
  S.corridor(c, cm, { blur: 10 });
  R.depthHaze(c, 0, H * 0.65, '#9ab8ff', 0.14);
  wash(c, '#1c2a7a', 0.14);
  const X = place(c, cm, 'hero', { x: 0.08, z: 2.0 }, { exp: blend('neutral', 'worried', ramp(u, 0.4, 1.2)), pack: 1, yaw: lerp(-0.15, 0.18, ramp(u, 0.2, 1.4)), tilt: 0.08, ...R.breath(t, 0), ...R.eyeLife(t, 0), blink: blink(u, [0.55, 1.7]) }, { sun: 0.5, tint: '#a8c8ff', amt: 0.08 });
  const hh = headPos(X, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], -1, '#c8e4ff', 0.46);
  const p = ramp(u, 0.12, 0.5, 'back'), q = toScreen(X, [240, -790]);
  if (p > 0.02) {
    c.save(); c.translate(q[0], q[1] + 6 * Math.sin(t * 2.6)); c.scale(p, p);
    c.beginPath(); c.arc(0, 0, 128, 0, TAU); c.fillStyle = '#f2f0fc'; c.fill(); ol(c, 10);
    Q.brain(c, 0, 4, 1.15, 1);
    R.scoreBadge(c, 138, -108, 0, 1.06, { text: 'IQ?', col: { fill: '#22285a', edge: '#89b4ff', glow: '137,180,255', txt: '#eef4ff' }, glow: 0.6, rawY: true });
    c.restore();
  }
  R.motesCalm(c, t, 0.9, 20, '180,220,255', 0.6);
}

// ---------- 7. EYE CLOSE-UP: "PHIR SACH PATA CHALA" (16.16 - 18.22) ----------
function eyeShot(c, t) {
  const u = t - T.eye;
  const z = kf(u, [[0, 0.98], [1.4, 1.28, 'io'], [2.06, 1.42, 'io']]);
  const op = kf(u, [[0, 0.92], [0.16, 0.25, 'io'], [0.34, 1.06, 'out'], [1.9, 1.02, 'io']]);
  F.eyeShot(c, {
    zoom: z, open: op, brow: ramp(u, 0.2, 0.9), rot: lerp(0.012, -0.012, ramp(u, 0, 2)),
    reflect: q => {
      q.save(); q.globalAlpha = 0.88;
      R.scoreBadge(q, -16, -34, 12, 0.92, { glow: 0.6, rawY: true });
      R.scoreBadge(q, 24, 96, 100, 0.72, { glow: 0.72, rawY: true });
      q.restore();
    },
  });
  for (let i = 0; i < 3; i++) {
    const v = (u - 0.35 - i * 0.48);
    if (v > 0 && v < 0.75) {
      c.save(); c.globalAlpha = 0.55 * (1 - v / 0.75); c.strokeStyle = '#5fd8f2'; c.lineWidth = Math.max(1, 14 * (1 - v));
      c.beginPath(); c.ellipse(W / 2, H * 0.52, Math.max(0, 240 + v * 1200), Math.max(0, 300 + v * 900), 0, 0, TAU); c.stroke(); c.restore();
    }
  }
}

// ---------- 8. MASK RULE (18.22 - 20.30) ----------
function maskRule(c, t) {
  const u = t - T.maskRule, slide = ramp(u, 0.35, 1.45, 'io');
  Q.voidBg(c, t, '#42367c', '#231954', '#0e072e', '#d2a8ff');
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.05);
  const cx = 960, cy = 545, sc = lerp(88, 19, slide), pal = R.scorePalette(sc);
  R.bounceGlow(c, cx, 420, 360, pal.edge, 0.25);
  cu(c, 'dev', cx, cy + 50, 1.38, { exp: blend('neutral', 'angry', slide), yaw: -0.05, ...R.breath(t, 6), ...R.eyeLife(t, 6, { amp: 0.06 }), blink: blink(u, [1.2]) });
  R.rimLight(c, cx, cy + 50, 175, 0, pal.edge, 0.42);
  c.save(); c.translate(cx + 250 * slide, cy - 18 * slide); c.rotate(0.22 * slide); c.globalAlpha = lerp(0.92, 0.62, slide);
  c.beginPath(); c.arc(0, 0, 185, 0, TAU); c.fillStyle = '#fff9f2'; c.fill(); ol(c, 12);
  R.applyTexture(c, -185, -185, 370, 370, 'plaster', 0.08);
  c.fillStyle = INK; c.beginPath(); c.arc(-62, -26, 20, 0, TAU); c.arc(62, -26, 20, 0, TAU); c.fill();
  c.strokeStyle = INK; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.arc(0, 16, 62, 0.25, PI - 0.25); c.stroke();
  c.restore();
  R.scoreBadge(c, cx, 240 + 6 * Math.sin(t * 3), sc, 1.48, { pulse: kick(u, 0.45, 0.8, 3, 5), glow: 0.78, t: t * 4 });
  R.motesCalm(c, t, 0.8, 22, '220,190,255', 0.55);
}

// ---------- 9. REAL RULE: FAKE VS REAL (20.30 - 22.00) ----------
function realRule(c, t) {
  const u = t - T.realRule, p = ramp(u, 0.1, 0.65, 'back');
  Q.voidBg(c, t, '#2f458c', '#1a235e', '#0c082e', '#7fe0e0');
  R.applyTexture(c, 0, 0, W, H, 'plaster', 0.05);
  c.save(); c.translate(580, 520); c.scale(Math.max(0.01, p), Math.max(0.01, p));
  R.bounceGlow(c, 0, 0, 260, '#ff3c50', 0.28);
  Q.brokenHeart(c, 0, 10, 1.3, 0.85, t);
  R.scoreBadge(c, 0, -195, 12, 1.28, { glow: 0.62, rawY: true });
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 4; c.setLineDash([16, 14]);
  c.beginPath(); c.moveTo(960, 160); c.lineTo(960, 920); c.stroke(); c.setLineDash([]);
  const p2 = ramp(u, 0.42, 0.92, 'back');
  c.save(); c.translate(1340, 520); c.scale(Math.max(0.01, p2), Math.max(0.01, p2));
  R.bounceGlow(c, 0, 0, 300, '#3ef0a4', 0.36);
  Q.heart(c, 0, 10, 1.35 + 0.05 * Math.sin(t * 5), 1, 0);
  R.scoreBadge(c, 0, -195, 100, 1.28, { glow: 0.84, rawY: true });
  c.restore();
  R.motesCalm(c, t, 0.9, 26, '180,255,220', 0.6);
}

// ---------- 10. CLASSROOM WIDE: BEST FRIEND SMILES (22.00 - 24.64) ----------
function classWide(c, t) {
  const u = t - T.classWide, k = ramp(u, 0, 2.6);
  const cm = cam({ x: lerp(0.45, 0.12, k), y: 1.48, z: lerp(-0.65, 0.0, k), yaw: lerp(-0.08, -0.02, k), pitch: -0.03, f: 1.15, ...hand(t, 0.6) });
  Q.classroom(c, cm, t);
  R.depthHaze(c, 0, H * 0.56, '#fff0d4', 0.12);
  Q.seats(c, cm, t, {
    r0: 1, r1: 5,
    filter: s => !(s.r === 1 && (s.k === 2 || s.k === 3)),
    pose: s => (s.r === 1 && s.k === 1) ? { exp: 'soft', yaw: 0.2 } : { exp: 'neutral', yaw: 0 },
  });
  Q.beam(c, cm, 0.32);
  const wave = Math.sin(t * 8) * 28;
  const KX = place(c, cm, 'kabir', { x: 1.15, z: 1.85 }, {
    exp: 'smile', yaw: -0.35, bodyYaw: -0.2, ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }), blink: blink(u, [1.1]),
    armL: { hand: [-270 + wave, -880], bend: -1, pose: 'open', ang: -1.4 },
    armR: { hand: [130, -395], bend: -1, pose: 'rest' },
  }, { sun: 0.6, shade: 0.16 });
  const kh = headPos(KX, 'kabir');
  R.rimLight(c, kh[0], kh[1], kh[2], -1, '#ffecc2', 0.45);
  const kp = badgePos(KX, 'kabir', 18);
  R.scoreBadge(c, kp[0], kp[1] + 5 * Math.sin(t * 2.8), 12, kp[2] * 1.28, { glow: 0.64 });
  const HX = place(c, cm, 'hero', { x: -0.45, z: 1.55 }, { exp: 'soft', pack: 1, yaw: 0.55, bodyYaw: 0.35, ...R.breath(t, 0), blink: blink(u, [0.7, 2.0]) }, { sun: 0.72, shade: 0.12 });
  const hh = headPos(HX, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], -1, '#fff0c8', 0.52);
  R.motesCalm(c, t, 1, 22);
}

// ---------- 11. CLASSROOM TWO-SHOT: "AAJ BHI SAATH BAITHTE HAIN" (24.64 - 26.24) ----------
function classTalk(c, t) {
  const u = t - T.classTalk, k = ramp(u, 0, 1.6);
  const cm = cam({ x: lerp(0.15, 0.32, k), y: 1.22, z: lerp(0.15, 0.48, k), yaw: 0.08, pitch: 0.06, f: 1.28, ...hand(t, 0.65) });
  Q.classroom(c, cm, t);
  Q.seats(c, cm, t, { r0: 2, r1: 5 });
  R.lightBeam(c, 120, 60, 1180, H, 320, 740, '255,240,198', 0.18);
  const v = voice(t);
  const KX = place(c, cm, 'kabir', { x: 0.85, z: 2.35 }, {
    exp: { ...EXP.smile, mo: clamp(v * 0.85, 0, 0.85), mc: 0.72 },
    yaw: -0.45, bodyYaw: -0.25, tilt: 0.05 * Math.sin(t * 4), ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }),
    blink: blink(u, [0.85]),
    armL: { hand: [-275, -520], bend: -1, pose: 'open', ang: -2.4 },
    armR: { hand: [128, -395], bend: -1, pose: 'rest' },
  }, { sun: 0.62, shade: 0.16 });
  const kh = headPos(KX, 'kabir');
  R.rimLight(c, kh[0], kh[1], kh[2], -1, '#ffeec4', 0.48);
  const kp = badgePos(KX, 'kabir', 16);
  R.scoreBadge(c, kp[0], kp[1] + 4 * Math.sin(t * 3), 12, kp[2] * 1.38, { glow: 0.66 });
  const HX = place(c, cm, 'hero', { x: -0.22, z: 2.05 }, { exp: 'soft', pack: 1, yaw: 0.65, bodyYaw: 0.5, ...R.breath(t, 0), blink: blink(u, [0.4]) }, { sun: 0.72, shade: 0.12 });
  const hh = headPos(HX, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], -1, '#fff0c8', 0.5);
  R.motesCalm(c, t, 1, 20);
}

// ---------- 12. SCORE DROP: 12 -> 6 (26.24 - 29.52) ----------
function drop6(c, t) {
  const u = t - T.drop6, k = ramp(u, 0, 3.2), drop = ramp(u, 0.8, 1.9, 'io');
  const cm = cam({ x: 0.12, y: 1.24, z: lerp(0.18, 0.56, k), yaw: 0.04, pitch: 0.14, f: 1.22, ...hand(t, 0.7), sx: kick(u, 1.8, 1, 9, 8) * 14, sy: kick(u, 1.8, 1, 10, 8) * 10 });
  Q.classroom(c, cm, t);
  Q.seats(c, cm, t, { r0: 3, r1: 5 });
  wash(c, '#1c185a', 0.30 * drop);
  const KX = place(c, cm, 'kabir', { x: 0.24, z: 2.55 }, {
    exp: blend('smile', 'sly', drop),
    yaw: lerp(-0.18, 0.14, drop), tilt: lerp(0.03, -0.05, drop),
    ...R.breath(t, 4), ...R.eyeLife(t, 4, { amp: 0.08 }),
    blink: blink(u, [0.5, 2.2]),
  }, { sun: 0.35 * (1 - drop), tint: '#6f78c8', amt: 0.20 * drop });
  const val = drop < 0.25 ? 12 : drop < 0.5 ? 11 : drop < 0.72 ? 9 : drop < 0.9 ? 7 : 6;
  const shake = kick(u, 1.8, 14, 14, 7), kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 24);
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.7, kh[2] * 2.3, '#ff4848', 0.28 * drop); // crimson GI bleed (11)
  R.rimLight(c, kh[0], kh[1], kh[2], 0, '#ff6a5c', 0.45 * drop);
  R.scoreBadge(c, bp[0] + shake, bp[1] + lerp(0, 14, drop), val, bp[2] * 1.95, { pulse: kick(u, 1.8, 1.4, 3, 5), glow: 0.84 + 0.16 * drop, t: t * 5 });
  R.fgFrame(c, { side: -1, w: 115, blur: 14, col: '#181038', a: 0.36 });
  R.motesCalm(c, t, 0.7, 20, '255,140,120', 0.52 * drop);
}

// ---------- 13. LUNCH: EMPTY BAG INSERT (29.52 - 31.60) ----------
function bagEmpty(c, t) {
  const u = t - T.bagEmpty, k = ramp(u, 0, 2.0);
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#4d3e62'); g.addColorStop(0.5, '#3b2f4e'); g.addColorStop(1, '#261d3a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const d = c.createLinearGradient(0, 120, 0, H);
  d.addColorStop(0, '#d8a166'); d.addColorStop(1, '#a9703d');
  c.fillStyle = d; c.fillRect(0, 210, W, H);
  // Pass 04 & 07: procedural wood grain texture + wall-desk crease AO!
  R.applyTexture(c, 0, 210, W, H - 210, 'wood', 0.18, 1.2);
  R.cornerAO(c, 0, 210, W, H - 210, { depth: 62, a: 0.34, top: true, bot: false });
  c.save();
  const z = lerp(1.0, 1.07, k);
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  // Blue-tinted soft cast + contact shadow under bag & pen (06)
  R.contactShadow(c, 960, 745, 265, 58, { castX: 48, castY: 14, a: 0.48 });
  R.contactShadow(c, 470, 765, 95, 26, { castX: 18, a: 0.34, rot: 0.42 });
  c.save(); c.translate(960, 560);
  c.beginPath(); c.roundRect(-220, -170, 440, 355, 62);
  const bg = c.createLinearGradient(-220, -170, 220, 185);
  bg.addColorStop(0, '#5a63a8'); bg.addColorStop(1, '#282d5e');
  c.fillStyle = bg; c.fill(); ol(c, 12);
  R.applyTexture(c, -220, -170, 440, 355, 'fabric', 0.14); // fabric weave on bag (04)
  R.reliefBevel(c, -210, -160, 420, 335, -1, -1, { lw: 4, hi: 0.22, sh: 0.24 }); // directional relief (05)
  const openAmt = ramp(u, 0.0, 0.45, 'out');
  c.beginPath(); c.ellipse(0, -120, 185, 58 + 38 * openAmt, 0, 0, TAU);
  c.fillStyle = '#0e0b24'; c.fill(); ol(c, 10);
  c.strokeStyle = '#6f79c4'; c.lineWidth = 6; c.setLineDash([12, 10]);
  c.beginPath(); c.ellipse(0, -120, 174, 48 + 32 * openAmt, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.roundRect(-165, 25, 330, 130, 26); c.fillStyle = '#404785'; c.fill(); ol(c, 9);
  c.beginPath(); c.moveTo(-140, 58); c.quadraticCurveTo(0, 82, 140, 58); ol(c, 6);
  c.restore();
  const qp = ramp(u, 0.4, 0.85, 'back');
  if (qp > 0.02) {
    c.save(); c.translate(1410, 415 + 6 * Math.sin(t * 3)); c.scale(qp, qp);
    c.setLineDash([16, 12]); c.strokeStyle = '#fff5dc'; c.lineWidth = 8; c.strokeRect(-75, -96, 150, 192);
    c.setLineDash([]); c.fillStyle = '#ffdf78'; c.font = '900 100px "Liberation Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 4); c.restore();
  }
  const pull = Math.sin(u * 4.5) * 18 * ramp(u, 0.1, 0.5);
  Q.hand2(c, 745 - pull, 455, 240, 1140, '#0049cf', { pose: 'grip', ang: -0.45, hs: 2.25, w0: 195, w1: 160 });
  Q.hand2(c, 1175 + pull, 455, 1680, 1140, '#0049cf', { pose: 'grip', ang: -2.7, hs: 2.25, w0: 195, w1: 160 });
  Q.pen(c, 450, 740, 1.35, 0.42);
  c.restore();
}

// ---------- 14. CORNER LAUGHING WITH NOTES (31.60 - 34.46) ----------
function cornerLaugh(c, t) {
  const u = t - T.cornerLaugh, k = ramp(u, 0, 2.8);
  const cm = cam({ x: lerp(-0.55, -0.3, k), y: 1.05, z: lerp(0.5, 1.25, k), yaw: lerp(0.09, 0.12, k), pitch: 0.03, f: 1.28, ...hand(t, 0.75) });
  S.corridor(c, cm, { blur: 2.8 });
  R.depthHaze(c, 0, H * 0.62, '#622854', 0.16);
  wash(c, '#2d1545', 0.18);
  const j = Math.abs(Math.sin(t * 9)) * 10;
  place(c, cm, 'meera', { x: 1.48, z: 4.55 }, { exp: 'smile', yaw: -0.6, bodyYaw: -0.4, bob: -j, tilt: 0.06 * Math.sin(t * 7), blink: blink(u, [1.2]) }, { shade: 0.25, sun: 0.2 });
  place(c, cm, 'rohan', { x: -0.15, z: 4.65 }, { exp: 'smile', yaw: 0.7, bodyYaw: 0.45, bob: -j * 0.8, tilt: -0.06 * Math.sin(t * 6.5), blink: blink(u, [0.8, 2.1]) }, { shade: 0.25, sun: 0.2 });
  const KX = place(c, cm, 'kabir', { x: 0.65, z: 3.95 }, {
    exp: { ...EXP.smile, mo: 0.55 + 0.25 * Math.sin(t * 10), mc: 0.8 },
    yaw: -0.15, bodyYaw: -0.1, bob: -j * 0.6,
    armL: { hand: [-205, -650 + j], bend: 1, pose: 'grip', ang: -0.3 },
    armR: { hand: [128, -395], bend: -1, pose: 'fist' },
    prop: (cc, ink, w) => { if (w === 'mid') notebook(cc, -210, -685 + j, 0.82, -0.22, { ink: ink * 0.9 }); },
  }, { shade: 0.24, sun: 0.28 });
  const kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 18);
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.8, kh[2] * 2.2, '#ff5050', 0.22);
  R.scoreBadge(c, bp[0], bp[1] + 5 * Math.sin(t * 3), 6, bp[2] * 1.48, { glow: 0.78, t: t * 4 });
  place(c, cm, 'hero', { x: -0.95, z: 2.05, blur: 7, reflect: false, shadow: false }, { exp: 'worried', yaw: 1.05, bodyYaw: 1.0, pack: 1 }, { shade: 0.44, tint: '#2a164a', amt: 0.28 });
  R.motesCalm(c, t, 0.8, 18, '255,150,150', 0.45);
}

// ---------- 15. CRIMINAL RED "3" HIT (34.46 - 37.08) ----------
function drop3(c, t) {
  const u = t - T.drop3, isHit = t >= HIT_DROP3, hitK = ramp(t, HIT_DROP3 - 0.08, HIT_DROP3 + 0.14, 'out');
  const shakeX = kick(t, HIT_DROP3, 24, 14, 7), shakeY = kick(t, HIT_DROP3, 18, 12, 8);
  const cm = cam({ x: 0.1, y: 1.18, z: lerp(1.38, 1.82, ramp(u, 0, 2.6)), yaw: 0.04, pitch: 0.17, roll: -0.028, f: 1.22, ...hand(t, 0.8), sx: shakeX, sy: shakeY });
  S.corridor(c, cm, { blur: 9 });
  wash(c, '#6b0a22', 0.28 + 0.24 * hitK);
  const KX = place(c, cm, 'kabir', { x: 0.2, z: 3.9 }, {
    exp: { ...EXP.smirk, mo: isHit ? 0.45 : 0.65 },
    yaw: -0.1, bob: -Math.abs(Math.sin(t * 9)) * 7, tilt: -0.04, blink: blink(u, [0.9]),
  }, { tint: '#ff5268', amt: 0.16 + 0.12 * hitK, shade: 0.22 });
  const kh = headPos(KX, 'kabir'), bp = badgePos(KX, 'kabir', 26), by = R.safeY(bp[1] - 10 * hitK, 155);
  // Crimson GI bounce light pouring down onto kabir's brow & shoulders (11)
  R.bounceGlow(c, kh[0], kh[1] - kh[2] * 0.4, kh[2] * 3.1, '#ff2b4a', 0.34 + 0.26 * hitK);
  R.rimLight(c, kh[0], kh[1], kh[2], 0, '#ff687c', 0.58 + 0.24 * hitK);
  const val = t < HIT_DROP3 ? 6 : 3, sc = lerp(1.75, 2.38, hitK);
  R.scoreBadge(c, bp[0], by, val, bp[2] * sc, { pulse: isHit ? kick(t, HIT_DROP3, 2.2, 4, 5) : 0.3 * Math.sin(t * 10), glow: isHit ? 1.0 : 0.8, t: t * 8 });
  if (t >= HIT_DROP3 && t < HIT_DROP3 + 0.42) R.speedLines(c, bp[0], by, (t - HIT_DROP3) / 0.42, '#ff5e78');
  R.fgFrame(c, { side: 1, w: 125, blur: 16, col: '#2b0614', a: 0.44 });
}

// ---------- 16. TOTAL SILENCE (37.08 - 39.84) ----------
function silenceShot(c, t) {
  const u = t - T.silence, k = ramp(u, 0, 2.7);
  const cm = cam({ x: -0.02, y: 1.0, z: 2 - lerp(1.58, 1.38, k), yaw: 0.02, pitch: 0.02, f: 1.34, ...hand(t, 0.22) });
  S.corridor(c, cm, { blur: 11 });
  R.depthHaze(c, 0, H * 0.72, '#222b6e', 0.32);
  wash(c, '#12184a', 0.44);
  place(c, cm, 'dev', { x: -1.1, z: 4.5, blur: 7, reflect: false, shadow: false }, { exp: 'neutral', yaw: 0.5 }, { shade: 0.55, tint: '#1b2260', amt: 0.55 });
  place(c, cm, 'meera', { x: 1.15, z: 4.4, blur: 7, reflect: false, shadow: false }, { exp: 'neutral', yaw: -0.5 }, { shade: 0.55, tint: '#1b2260', amt: 0.55 });
  const HX = place(c, cm, 'hero', { x: 0.02, z: 2.0 }, {
    exp: blend('shock', 'sad', ramp(u, 0.2, 1.2)),
    pack: 1, pitch: lerp(0.0, -0.18, ramp(u, 0.5, 2.0)),
    ...R.breath(t, 0, 0.45), ...R.eyeLife(t, 0, { amp: 0.06 }),
    blink: blink(u, [1.55]), lookY: 0.4,
  }, { tint: '#8094d8', amt: 0.16, shade: 0.2, sun: 0.08 });
  const hh = headPos(HX, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], 0, '#96b4ff', 0.38);
  R.motesCalm(c, t, 0.12, 26, '170,190,255', 0.45); // dust almost frozen in silence (08)
}

// ---------- 17. TURN TO VOICE (39.84 - 41.48) ----------
function turnVoice(c, t) {
  const u = t - T.turnVoice, turn = ramp(u, 0.25, 1.25, 'io');
  const cm = cam({ x: -0.1, y: 1.08, z: lerp(0.35, 0.65, ramp(u, 0, 1.6)), yaw: lerp(0.0, 0.16, turn), pitch: 0.04, f: 1.32, ...hand(t, 0.5) });
  S.corridor(c, cm, { blur: 6.5 });
  const wg = c.createLinearGradient(0, 0, W, 0);
  wg.addColorStop(0, rgba('#1b2260', 0.36 * (1 - turn * 0.7)));
  wg.addColorStop(1, rgba('#ffe2a8', 0.32 * turn));
  c.fillStyle = wg; c.fillRect(0, 0, W, H);
  R.lightBeam(c, W * 0.85, 40, W * 0.45, H, 280, 740, '255,232,178', 0.22 * turn);
  place(c, cm, 'zoya', { x: 0.92, z: 3.45, blur: lerp(4, 1.5, turn) }, { exp: 'soft', yaw: -0.35, bodyYaw: -0.2, blink: blink(u, [1.1]), ...R.breath(t, 7) }, { sun: 0.88, shade: 0.1 });
  const HX = place(c, cm, 'hero', { x: -0.22, z: 1.95 }, {
    exp: blend('sad', 'neutral', turn), pack: 1,
    yaw: lerp(-0.1, 0.85, turn), bodyYaw: lerp(0.0, 0.45, turn),
    pitch: lerp(-0.12, 0.04, turn), ...R.breath(t, 0), blink: blink(u, [0.45]),
  }, { sun: 0.68, shade: 0.14 });
  const hh = headPos(HX, 'hero');
  R.rimLight(c, hh[0], hh[1], hh[2], 1, '#ffe4a8', 0.55 * turn);
  R.fgFrame(c, { side: -1, w: 110, blur: 14, col: '#181442', a: 0.38 * (1 - turn * 0.5) });
  R.motesCalm(c, t, lerp(0.2, 0.9, turn), 26, '255,236,185', 0.6 * turn + 0.2);
}

// ---------- 18. INSERT: "MERE NOTES LE LO" (41.48 - 42.82) ----------
function notesOffer(c, t) {
  const u = t - T.notesOffer, k = ramp(u, 0, 1.15, 'out');
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#f3d2a4'); g.addColorStop(1, '#c89b78');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  R.applyTexture(c, 0, 0, W, H, 'wood', 0.10, 1.3);
  R.lightBeam(c, 1520, -40, 820, H, 420, 920, '255,244,200', 0.28);
  c.save();
  const z = lerp(1.0, 1.08, ramp(u, 0, 1.35));
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  const nx = lerp(1380, 980, k), ny = lerp(520, 500, k);
  R.bounceGlow(c, nx, ny, 380, '#ffefd0', 0.32);
  Q.hand2(c, nx + 140, ny + 45, 2020, 780, '#2b7a70', { pose: 'grip', ang: 2.9, hs: 2.4, w0: 210, w1: 165 });
  notebook(c, nx, ny, 2.05, lerp(0.18, -0.06, k), { col: '#329684', spine: '#1f6458', ink: 11 });
  const hx = lerp(260, 755, ramp(u, 0.25, 1.1, 'out'));
  Q.hand2(c, hx, ny + 80, -100, 920, '#0049cf', { pose: 'open', ang: -0.1, hs: 2.4, w0: 210, w1: 170 });
  c.restore();
  R.motesCalm(c, t, 0.85, 28, '255,248,215', 0.8);
}

// ---------- 19. ZOYA CLOSE-UP: QUIET GIRL (42.82 - 45.34) ----------
function zoyaCU(c, t) {
  const u = t - T.zoyaCU, k = ramp(u, 0, 2.5);
  const cm = cam({ x: 0.04, y: 1.06, z: 2.2 - lerp(1.92, 1.62, k), yaw: 0.03, pitch: 0.01, f: 1.28, ...hand(t, 0.5) });
  Q.classroom(c, cm, t);
  Q.beam(c, cm, 0.42);
  R.depthHaze(c, 0, H * 0.62, '#fff0c8', 0.16);
  wash(c, '#ffe7bc', 0.12);
  const ZX = place(c, cm, 'zoya', { x: 0.06, z: 2.2 }, {
    exp: blend('neutral', 'soft', ramp(u, 0.2, 0.9)),
    yaw: lerp(-0.18, 0.06, ramp(u, 0.2, 1.1)), tilt: 0.06 * ramp(u, 0.3, 1.0), blush: 0.5 * ramp(u, 0.4, 1.2),
    ...R.breath(t, 7), ...R.eyeLife(t, 7, { amp: 0.08 }),
    blink: blink(u, [0.75, 2.0]),
    armL: { hand: [-75, -395], bend: 1, pose: 'grip' },
    armR: { hand: [75, -395], bend: -1, pose: 'grip' },
    prop: (cc, ink, w) => { if (w === 'mid') notebook(cc, 0, -405, 0.85, 0.06, { col: '#329684', spine: '#1f6458', ink }); },
  }, { sun: 0.88, shade: 0.08, tint: '#ffe5b0', amt: 0.12 });
  const zh = headPos(ZX, 'zoya');
  R.rimLight(c, zh[0], zh[1], zh[2], -1, '#fff2c8', 0.56);
  R.motesCalm(c, t, 0.85, 28, '255,244,200', 0.82);
}

// ---------- 20. ZOYA GLOW BUILD (45.34 - 47.02) ----------
function zoyaGlow(c, t) {
  const u = t - T.zoyaGlow, k = ramp(u, 0, 1.68);
  const cm = cam({ x: -0.04, y: lerp(1.08, 1.22, k), z: lerp(0.55, 0.85, k), yaw: 0.0, pitch: lerp(0.06, 0.18, k), f: 1.34, ...hand(t, 0.55) });
  Q.classroom(c, cm, t);
  Q.beam(c, cm, 0.44);
  wash(c, '#c4ffe2', 0.08 * k);
  const ZX = place(c, cm, 'zoya', { x: 0.0, z: 2.35 }, { exp: 'soft', yaw: 0.04, blush: 0.55, tilt: 0.05, ...R.breath(t, 7), ...R.eyeLife(t, 7, { amp: 0.07 }), blink: blink(u, [0.9]) }, { sun: 0.9, shade: 0.08, tint: '#e4fff0', amt: 0.12 * k });
  const zh = headPos(ZX, 'zoya'), bp = badgePos(ZX, 'zoya', 22);
  R.bounceGlow(c, bp[0], bp[1], 195 * k + 35, '#3ef0a4', 0.34 * k);
  R.rimLight(c, zh[0], zh[1], zh[2], 0, '#96ffce', 0.45 * k);
  for (let i = 0; i < 6; i++) Q.spark(c, bp[0] + Math.cos(i * 1.05 + t * 2) * 85, bp[1] + Math.sin(i * 1.05 + t * 2) * 42, 24 * k * Math.max(0, Math.sin(t * 5 + i)), t);
  R.motesCalm(c, t, 0.85, 28, '180,255,220', 0.8);
}

// ---------- 21. ZOYA "96" REVEAL (47.02 - 48.80) ----------
function zoya96(c, t) {
  const u = t - T.zoya96, pop = ramp(u, 0.04, 0.42, 'back');
  const cm = cam({ x: -0.02, y: 1.24, z: lerp(0.85, 1.05, ramp(u, 0, 1.75)), yaw: 0.02, pitch: 0.13, f: 1.38, ...hand(t, 0.45) });
  Q.classroom(c, cm, t);
  Q.beam(c, cm, 0.46);
  wash(c, '#d8ffe8', 0.10);
  const ZX = place(c, cm, 'zoya', { x: 0.05, z: 2.35 }, { exp: blend('soft', 'smile', ramp(u, 0.15, 0.65)), yaw: 0.02, blush: 0.65, tilt: 0.06, ...R.breath(t, 7), ...R.eyeLife(t, 7, { amp: 0.08 }), blink: blink(u, [1.1]) }, { sun: 0.9, shade: 0.06, tint: '#dcffea', amt: 0.14 });
  const zh = headPos(ZX, 'zoya'), bp = badgePos(ZX, 'zoya', 24);
  // Emerald indirect GI bounce onto zoya's hair & shoulders (11)
  R.bounceGlow(c, zh[0], zh[1] - zh[2] * 0.6, zh[2] * 2.8, '#3ef0a4', 0.34);
  R.rimLight(c, zh[0], zh[1], zh[2], 0, '#b8ffe0', 0.58);
  R.scoreBadge(c, bp[0], bp[1] + 5 * Math.sin(t * 2.8), 96, bp[2] * 1.68 * Math.max(0.01, pop), { pulse: kick(u, 0.12, 1.0, 2.8, 4.5), glow: 0.95, t: t * 3.5 });
  for (let i = 0; i < 7; i++) Q.spark(c, bp[0] + Math.cos(i * 0.9 + t * 1.5) * 160, bp[1] + Math.sin(i * 0.9 + t * 1.5) * 85, 32 * Math.max(0, Math.sin(t * 4.5 + i * 1.3)), t * 0.5);
  place(c, cm, 'hero', { x: -0.92, z: 1.55, blur: 10, reflect: false, shadow: false }, { exp: 'smile', yaw: 1.15, bodyYaw: 1.1, pack: 1 }, { shade: 0.25, tint: '#fff0d0', amt: 0.18 });
  R.motesCalm(c, t, 0.9, 30, '190,255,225', 0.85);
}

// ---------- 22. 3D BATHROOM WALK-IN (48.80 - 50.90) ----------
function bathWalk(c, t) {
  const u = t - T.bathWalk, k = ramp(u, 0, 2.1);
  const cm = cam({ x: lerp(-0.48, -0.15, k), y: 1.15, z: lerp(-0.55, -0.12, k), yaw: lerp(0.12, 0.03, k), pitch: -0.02, f: 0.98, ...hand(t, 0.45) });
  R.bathroom3D(c, cm, t, { fog: 0.42, wipe: 0, flicker: true, steam: true });
  const hx = lerp(-1.12, 0.0, ramp(u, 0, 1.85, 'io')), stop = ramp(u, 1.65, 2.0);
  const w = walkSide((hx + 1.12) / (UNIT * 1.0), 1, 120, C.BODY.hero);
  const HX = place(c, cm, 'hero', { x: hx, z: 2.65, reflect: false, shadow: false }, {
    exp: 'sad', yaw: lerp(1.15, PI, stop), bodyYaw: lerp(1.2, PI, stop),
    bob: w.bob * (1 - stop), lean: w.lean * (1 - stop),
    legL: { foot: [lerp(w.legL.foot[0], -42, stop), w.legL.foot[1] * (1 - stop)], rot: w.legL.rot * (1 - stop) },
    legR: { foot: [lerp(w.legR.foot[0], 42, stop), w.legR.foot[1] * (1 - stop)], rot: w.legR.rot * (1 - stop) },
    armL: { hand: [-70 + w.swing * 35 * (1 - stop), -210] },
    armR: { hand: [70 - w.swing * 35 * (1 - stop), -210] },
    pack: 1,
  }, { shade: 0.28, tint: '#7fa8ee', amt: 0.22 });
  // Pass 06: grounded blue-tinted contact + directional cast shadow on bathroom tile floor!
  R.contactShadow(c, HX.x, HX.y + 4, 108 * HX.s, 22 * HX.s, { castX: -48 * HX.s, a: 0.56 });
  R.fgFrame(c, { side: -1, w: 120, blur: 16, col: '#0c1026', a: 0.48 });
  R.motesCalm(c, t, 0.3, 18, '180,215,255', 0.38);
}

// ---------- 23. 3D BATHROOM OTS INTO MIRROR (50.90 - 53.24) ----------
function mirrorWide(c, t) {
  const u = t - T.mirrorWide, k = ramp(u, 0, 2.34);
  const cm = cam({ x: lerp(0.32, 0.22, k), y: 1.38, z: lerp(0.55, 0.92, k), yaw: lerp(-0.08, -0.04, k), pitch: 0.04, f: 1.15, ...hand(t, 0.35) });
  R.bathroom3D(c, cm, t, {
    fog: 0.42, wipe: 0.0, flicker: true, steam: true,
    drawMirror: (mc, mq) => {
      const cx = (mq.x0 + mq.x1) / 2 - mq.w * 0.06, s = mq.h / 720, by = mq.y1 + 310 * s;
      mc.save(); mc.translate(cx, by); mc.scale(s, s);
      figure(mc, 'hero', { exp: 'sad', yaw: 0.06, bodyYaw: 0.05, pitch: -0.06, ...R.breath(t, 0, 0.8), ...R.eyeLife(t, 0, { amp: 0.06 }), blink: blink(u, [1.25]) }, s);
      mc.restore();
      R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#c8e4ff', 0.48);
    },
  });
  // Blurred real hero shoulder bottom-right (180-deg clean over-the-shoulder separation!)
  const bl = layer('hback');
  bl.c.save(); bl.c.translate(1480, 1520); bl.c.scale(1.62, 1.62);
  figure(bl.c, 'hero', { yaw: PI - 0.38, bodyYaw: PI - 0.38, ...R.breath(t, 0, 0.7) }, 1.62);
  bl.c.restore();
  c.save(); c.filter = 'blur(8px)'; c.globalAlpha = 0.92; c.drawImage(bl.cv, 0, 0); c.restore();
  R.fgFrame(c, { side: 1, w: 120, blur: 16, col: '#090d22', a: 0.48 });
  R.motesCalm(c, t, 0.25, 18, '180,215,255', 0.35);
}

// ---------- 24. MIRROR CLOSE-UP: SLOWLY LOOKING UP (53.24 - 55.58) ----------
function lookUp(c, t) {
  const u = t - T.lookUp, k = ramp(u, 0.25, 2.0, 'io');
  const cm = cam({ x: 0.08, y: 1.48, z: lerp(1.25, 1.56, ramp(u, 0, 2.34)), yaw: -0.02, pitch: lerp(0.02, 0.08, k), f: 1.24, ...hand(t, 0.3) });
  R.bathroom3D(c, cm, t, {
    fog: 0.42, wipe: 0.15 * k, flicker: true,
    bounceCol: '#ffba49', bounceAmt: 0.14 * k,
    drawMirror: (mc, mq) => {
      const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 660, by = mq.y1 + lerp(320, 360, k) * s;
      mc.save(); mc.translate(cx, by); mc.scale(s, s);
      figure(mc, 'hero', { exp: blend('sad', 'worried', k), pitch: lerp(-0.18, 0.28, k), lookY: lerp(0.4, -0.78, k), ...R.breath(t, 0, 0.6), blink: blink(u, [0.55]) }, s);
      mc.restore();
      R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffe0a0', 0.24 + 0.22 * k);
    },
  });
  R.fgFrame(c, { side: 1, w: 110, blur: 16, col: '#090c20', a: 0.42 });
  R.motesCalm(c, t, 0.22, 18, '200,220,255', 0.32);
}

// ---------- 25. HAND WIPES FOG + FLICKERING "??" (55.58 - 57.92) ----------
function aboveHead(c, t) {
  const u = t - T.aboveHead, k = ramp(u, 0, 2.34), wipe = ramp(u, 0.2, 1.35, 'io');
  const cm = cam({ x: 0.02, y: 1.54, z: lerp(1.52, 1.72, k), yaw: 0.0, pitch: lerp(0.08, 0.13, k), f: 1.28, ...hand(t, 0.25) });
  R.bathroom3D(c, cm, t, {
    fog: 0.46, wipe, flicker: true,
    bounceCol: '#ffba49', bounceAmt: 0.24 + 0.16 * wipe,
    drawMirror: (mc, mq) => {
      const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 660, by = mq.y1 + 430 * s;
      mc.save(); mc.translate(cx, by); mc.scale(s, s);
      figure(mc, 'hero', { exp: 'worried', pitch: 0.32, lookY: -0.9, ...R.breath(t, 0, 0.65), blink: blink(u, [0.85]) }, s);
      mc.restore();
      const f = 0.5 + 0.5 * Math.sin(t * 18) * Math.cos(t * 7);
      R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffca6b', 0.35 + 0.3 * f * wipe);
      if (u > 0.35) {
        R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.24, 0, s * 1.18, {
          text: u > 1.5 ? '??' : '?',
          col: { fill: '#3a2414', edge: '#ffba49', glow: '255,186,73', txt: '#ffeac0' },
          a: ramp(u, 0.35, 1.4) * (0.45 + 0.5 * f), glow: 0.78, t: t * 9, rawY: true,
        });
      }
    },
  });
  // Tactile foreground hand wiping condensation mist off the mirror glass!
  if (u > 0.15 && u < 1.55) {
    const wp = ramp(u, 0.15, 1.35, 'io');
    const wx = lerp(790, 1180, wp), wy = lerp(475, 425, Math.sin(wp * PI));
    c.save(); c.globalAlpha = 0.68 * Math.sin(clamp((u - 0.15) / 1.4) * PI);
    Q.hand2(c, wx, wy, 1740, 1220, '#0049cf', { pose: 'flat', ang: -0.9, hs: 2.0, w0: 180, w1: 145 });
    c.restore();
  }
  R.motesCalm(c, t, 0.18, 18, '255,215,150', 0.32);
}

// ---------- 26. HARD REVEAL: "41" IN MIRROR (57.92 - 59.26) ----------
function reveal41(c, t) {
  const k = ramp(t, HIT_41 - 0.04, HIT_41 + 0.14, 'out');
  const sx = kick(t, HIT_41, 20, 13, 8), sy = kick(t, HIT_41, 14, 11, 8);
  const cm = cam({ x: 0.02, y: 1.54, z: 1.72, yaw: 0.0, pitch: 0.11, f: 1.28, sx, sy });
  R.bathroom3D(c, cm, t, {
    fog: 0.38, wipe: 0.88, flicker: false, bounceCol: '#ffba49', bounceAmt: 0.44,
    drawMirror: (mc, mq) => {
      const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 660, rec = ramp(t, HIT_41, HIT_41 + 0.22, 'out');
      const by = mq.y1 + lerp(430, 395, rec) * s;
      mc.save(); mc.translate(cx, by); mc.scale(s, s);
      figure(mc, 'hero', { exp: blend('worried', 'shock', rec), pitch: 0.24, lookY: -0.7, bob: kick(t, HIT_41, 6, 4, 7) }, s);
      mc.restore();
      // Amber 41 indirect GI bleed onto forehead & brows! (11)
      R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffcb6e', 0.72);
      R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.24, 41, s * lerp(1.0, 1.38, k), {
        pulse: kick(t, HIT_41, 1.6, 3.6, 5), glow: 0.98, t: t * 5, rawY: true,
      });
    },
  });
  wash(c, '#120836', 0.12 * k);
}

// ---------- 27. FINAL HAUNTING PULLBACK (59.26 - 61.90) ----------
function endMirror(c, t) {
  const u = t - T.endMirror, k = ramp(u, 0, 2.64, 'io');
  const cm = cam({ x: lerp(0.02, 0.22, k), y: lerp(1.52, 1.40, k), z: lerp(1.70, 0.85, k), yaw: lerp(0, -0.05, k), pitch: lerp(0.10, 0.04, k), f: lerp(1.28, 1.15, k), ...hand(t, 0.2) });
  R.bathroom3D(c, cm, t, {
    fog: 0.42, wipe: 0.86, lamp: lerp(0.24, 0.14, k), bounceCol: '#ffba49', bounceAmt: lerp(0.38, 0.22, k),
    drawMirror: (mc, mq) => {
      const cx = (mq.x0 + mq.x1) / 2, s = mq.h / 700, by = mq.y1 + 335 * s;
      mc.save(); mc.translate(cx, by); mc.scale(s, s);
      figure(mc, 'hero', { exp: blend('shock', 'sad', ramp(u, 0.15, 1.1)), pitch: lerp(0.18, -0.04, ramp(u, 0.3, 1.6)), lookY: lerp(-0.55, 0.0, ramp(u, 0.3, 1.4)), ...R.breath(t, 0, 0.6), blink: blink(u, [1.7]) }, s);
      mc.restore();
      R.rimLight(mc, cx, by - 662 * s, 138 * s, 0, '#ffca72', lerp(0.58, 0.35, k));
      R.scoreBadge(mc, cx, mq.y0 + mq.h * 0.22 + 4 * Math.sin(t * 2.0), 41, s * 1.14, { pulse: 0.2 * Math.sin(t * 3.0), glow: lerp(0.88, 0.56, k), t: t * 3, rawY: true });
    },
  });
  R.fgFrame(c, { side: 1, w: 145, blur: 18, col: '#080b1f', a: 0.52 });
  wash(c, '#0e0a2c', 0.22 * k);
  R.motesCalm(c, t, 0.16, 22, '255,215,150', 0.35);
}

// Act-graded shot table using Pass 12 R.actGrade presets
const SHOTS = [
  [T.open, openShot, R.actGrade('daylight')],
  [T.kabirHero, kabirHero, R.actGrade('daylight')],
  [T.maa, maaShot, R.actGrade('morning')],
  [T.crowd, crowdShot, R.actGrade('daylight')],
  [T.scale, scaleShot, R.actGrade('night', { bloom: 0.15, vig: 0.42 })],
  [T.iqGuess, iqGuess, R.actGrade('daylight')],
  [T.eye, eyeShot, R.actGrade('daylight', { bloom: 0.13 })],
  [T.maskRule, maskRule, R.actGrade('night', { bloom: 0.11, vig: 0.44 })],
  [T.realRule, realRule, R.actGrade('night', { bloom: 0.14, vig: 0.42 })],
  [T.classWide, classWide, R.actGrade('daylight')],
  [T.classTalk, classTalk, R.actGrade('daylight')],
  [T.drop6, drop6, R.actGrade('betrayal', { vig: 0.44, tone: 'rgba(130,36,78,0.28)' })],
  [T.bagEmpty, bagEmpty, R.actGrade('daylight', { bloom: 0.08 })],
  [T.cornerLaugh, cornerLaugh, R.actGrade('betrayal', { vig: 0.44, tone: 'rgba(120,30,68,0.30)' })],
  [T.drop3, drop3, R.actGrade('betrayal')],
  [T.silence, silenceShot, R.actGrade('silence')],
  [T.turnVoice, turnVoice, R.actGrade('kindness', { bloom: 0.13 })],
  [T.notesOffer, notesOffer, R.actGrade('morning', { bloom: 0.15 })],
  [T.zoyaCU, zoyaCU, R.actGrade('kindness')],
  [T.zoyaGlow, zoyaGlow, R.actGrade('kindness', { bloom: 0.18 })],
  [T.zoya96, zoya96, R.actGrade('kindness', { bloom: 0.20 })],
  [T.bathWalk, bathWalk, R.actGrade('night')],
  [T.mirrorWide, mirrorWide, R.actGrade('night')],
  [T.lookUp, lookUp, R.actGrade('night')],
  [T.aboveHead, aboveHead, R.actGrade('night', { bloom: 0.13 })],
  [T.reveal41, reveal41, R.actGrade('night', { bloom: 0.17, tone: 'rgba(92,46,112,0.36)' })],
  [T.endMirror, endMirror, R.actGrade('night', { bloom: 0.13, vig: 0.56 })],
];

// Pass 12: Filmic grade replaces plain F.grade across every frame!
function draw(cv, c, f) {
  const t = f / 30;
  let s = SHOTS[0];
  for (const q of SHOTS) if (t >= q[0] - 1e-6) s = q;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.filter = 'none';
  c.clearRect(0, 0, W, H);
  s[1](c, t);
  R.filmicGrade(cv, c, f, s[2]);
}

module.exports = { DUR, T, HIT_DROP3, HIT_41, SHOTS, draw };
