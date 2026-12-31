// engine3d/story3d.js (v7) — Hybrid 3D Three.js + @toi-histoire cel-character 37-shot film ("Secret Score" 61.9s @ 30fps)
// Real normal-mapped PBR 3D sets, beveled props3d, PCFSoftShadowMap, live mirror shader, DepthTexture optical DoF,
// lifted electric-indigo blacks, validator3d checks, and crisp 1080p 2D FX/HUD overlay.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as TEX from './textures.js';
import { INK, BODY, CAST, EXP, blendExp, blink, walkFront, walkSide, createChar3D, drawFigure } from './character3d.js';
import { buildCorridor, buildKitchen, buildClassroom, buildCanteen, buildBathroom, buildVoid, buildDeskInsert, animateDust, animateSet } from './sets3d.js';
import { GRADES, FilmicDoFGradeShader } from './post3d.js';
import { mCamera, mImpactShake, mBreath, mEyeLife, mBlink, mRamp, mSpring } from './motion3d.js';
import { validateSceneState, formatReport } from './validator3d.js';

const W = 1920, H = 1080, FPS = 30, DUR = 61.9;
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); };
const ease = {
  lin: t => t,
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  io: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
const ramp = (t, a, b, fn = 'io') => ease[fn](clamp((t - a) / Math.max(1e-5, b - a)));
const kick = (t, t0, amp = 1, dec = 9, frq = 12) => (t < t0 ? 0 : amp * Math.exp(-(t - t0) * dec) * Math.sin((t - t0) * frq * PI * 0.5));
const noise = (t, s = 0) => Math.sin(t * 1.7 + s * 3.1) * 0.55 + Math.sin(t * 3.9 + s * 7.3) * 0.3 + Math.sin(t * 7.1 + s * 11.7) * 0.15;
const breath = (t, seed = 0, amp = 1) => ({ bob: Math.sin(t * 1.9 + seed) * 5 * amp, sway: Math.sin(t * 1.3 + seed * 1.7) * 4 * amp, string: Math.sin(t * 1.6 + seed * 2.1) * 0.25 * amp });
const eyeLife = (t, seed = 0, amp = 0.09) => ({ lookX: noise(t * 0.75, seed + 2) * amp, lookY: noise(t * 0.62, seed + 5) * amp * 0.7 });
const rgba = (hex, a = 1) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const ol = (c, w = 6) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };

// Shot timestamps (37 shots, cut 0.05-0.15 s before spoken beats in timings.json)
const T = {
  open: 0.00, kabirHero: 1.55, kabirSplit: 3.15, maaKitchen: 5.06, maaHeroCU: 6.22,
  crowdTruck: 7.62, crowdLook: 9.45, scaleVoid: 11.68, iqPhone: 13.84, iqBlueprint: 15.04,
  eye: 16.16, maskRule: 18.22, realSplit: 20.30, classWide: 22.00, heroSeat: 23.45,
  classTalk: 24.64, drop6: 26.24, heroReact6: 27.78, bagEmpty: 29.52, lunchCCTV: 31.60,
  cornerLaugh: 32.92, kabirPre: 34.46, drop3Hit: 35.80, silenceHero: 37.08, silenceWide: 38.35,
  turnVoice: 39.84, notesOffer: 41.48, zoyaCU: 42.82, heroWarmCU: 44.20, zoyaGlow: 45.34,
  zoya96: 47.02, bathWalk: 48.80, mirrorWide: 50.90, lookUp: 53.24, aboveHead: 55.58,
  reveal41: 57.92, endMirror: 59.26,
};
const HIT_DROP6 = 27.15, HIT_DROP3 = 35.85, HIT_41 = 58.04;

// GRADES and FilmicDoFGradeShader imported from ./post3d.js

// Shared 2D overlay helpers (zero Node require!)
function safeY(y, pad = 112) { return Math.max(pad, Math.min(H - pad, y)); }
function project3D(vec, cam) {
  const p = vec.clone().project(cam);
  if (p.z < -1 || p.z > 1) return null;
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z };
}
function drawScoreBadge(c, x, y, val, sc = 1, o = {}) {
  const a = o.a ?? 1; if (a <= 0.01 || sc <= 0.02) return;
  const pal = o.col || TEX.scorePalette(Math.round(val));
  const txt = o.text ?? String(Math.round(val));
  const by = o.rawY ? y : safeY(y, 92 * sc);
  const pulse = 1 + 0.055 * (o.pulse || 0);
  const glow = o.glow ?? 0.72;
  c.save(); c.globalAlpha = clamp(a); c.translate(x, by); c.scale(sc * pulse, sc * pulse);
  // soft radial halo
  const gg = c.createRadialGradient(0, -10, 10, 0, -10, 118);
  gg.addColorStop(0, `rgba(${pal.glow},${0.58 * glow})`); gg.addColorStop(1, `rgba(${pal.glow},0)`);
  c.fillStyle = gg; c.beginPath(); c.arc(0, -10, 118, 0, TAU); c.fill();
  // pointer tail
  c.beginPath(); c.moveTo(-14, 30); c.lineTo(0, 56); c.lineTo(14, 30); c.closePath();
  c.fillStyle = pal.fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
  const bw = Math.max(96, txt.length * 42 + 40), bh = 74;
  c.beginPath(); c.roundRect(-bw / 2, -bh / 2 - 4, bw, bh, 18);
  c.fillStyle = pal.fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 11; c.stroke();
  c.strokeStyle = pal.edge; c.lineWidth = 4.6; c.stroke();
  c.fillStyle = pal.txt; c.font = '900 50px "DejaVu Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, -2);
  c.restore();
}
function valuePop(c, x, y, text, u, o = {}) {
  u = clamp(u); if (u <= 0 || u >= 1) return;
  const rise = (o.rise ?? 82) * ease.out(u);
  const pop = u < 0.16 ? ease.back(u / 0.16) : 1;
  const fade = u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1;
  const sz = Math.round((o.size ?? 54) * Math.max(0.05, pop));
  c.save(); c.globalAlpha = clamp(fade); c.translate(x, y - rise); c.rotate(o.rot ?? -0.04);
  c.font = `900 ${sz}px "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = Math.max(6, sz * 0.24); c.strokeText(text, 0, 0);
  c.fillStyle = o.col || '#ff4d61'; c.fillText(text, 0, 0); c.restore();
}
function headHalo(c, x, y, r, col = '#b8c8ff', a = 0.28) {
  c.save(); const g = c.createRadialGradient(x, y, r * 0.88, x, y, r * 1.85);
  g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.22, rgba(col, a * 0.85)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.85, 0, TAU); c.fill(); c.restore();
}
function rimGlow(c, x, y, r, side = -1, col = '#ffe8b8', a = 0.42) {
  c.save(); c.globalCompositeOperation = 'screen'; c.strokeStyle = rgba(col, a); c.lineWidth = Math.max(4, r * 0.08); c.lineCap = 'round';
  const a0 = side < 0 ? PI * 0.85 : side > 0 ? -PI * 0.35 : -PI * 0.9;
  const a1 = side < 0 ? PI * 1.48 : side > 0 ? PI * 0.25 : PI * 0.1;
  c.beginPath(); c.arc(x, y, r * 1.02, a0, a1); c.stroke(); c.restore();
}
function sparkleBurst(c, x, y, r = 56, a = 1, t = 0) {
  c.save(); c.globalAlpha = clamp(a); c.translate(x, y);
  for (let i = 0; i < 4; i++) {
    const ang = i * 1.57 + 0.3 + t * 0.5, d = r * (0.45 + 0.35 * ((i % 2) ? 0.8 : 1.0));
    const px = Math.cos(ang) * d, py = Math.sin(ang) * d, sz = (i % 2 ? 12 : 20) * (0.65 + 0.35 * Math.abs(Math.sin(t * 5 + i)));
    c.fillStyle = i % 2 ? '#e6fff4' : '#fff8d4'; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px, py - sz); c.quadraticCurveTo(px, py, px + sz, py); c.quadraticCurveTo(px, py, px, py + sz);
    c.quadraticCurveTo(px, py, px - sz, py); c.quadraticCurveTo(px, py, px, py - sz); c.fill(); c.stroke();
  }
  c.restore();
}
function shockBurst(c, x, y, r, u, t = 0) {
  if (u <= 0.01) return;
  c.save(); c.translate(x, y); c.strokeStyle = '#ff6b7c'; c.lineWidth = 8; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -PI * 0.85 + (i / 6) * PI * 0.7;
    const r0 = r * 1.08, r1 = r * (1.28 + 0.16 * u + 0.05 * Math.sin(t * 25 + i));
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke();
  }
  c.restore();
}
function sweatDrop(c, x, y, s = 1, t = 0) {
  const dy = (t * 28) % 24;
  c.save(); c.translate(x, y + dy); c.scale(s, s);
  c.beginPath(); c.moveTo(0, -24); c.bezierCurveTo(18, 0, 20, 26, 0, 28); c.bezierCurveTo(-20, 26, -18, 0, 0, -24);
  c.fillStyle = '#9fe2ff'; c.fill(); ol(c, 5);
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-6, 6, 4, 8, -0.2, 0, TAU); c.fill(); c.restore();
}
function whisperWave(c, x, y, dir = 1, t = 0, a = 0.7, col = '#94b8ff') {
  c.save(); c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 1.8 + i * 0.33) % 1);
    c.globalAlpha = a * (1 - ph);
    const rr = 26 + ph * 86;
    c.beginPath(); c.arc(x, y, rr, dir > 0 ? -0.55 : PI - 0.55, dir > 0 ? 0.55 : PI + 0.55); c.stroke();
  }
  c.restore();
}
function speedLines(c, cx, cy, t, o = {}) {
  const n = o.n ?? 32, rIn = o.rIn ?? 160, rOut = o.rOut ?? 1200, col = o.col || '#ff687c', a = o.a ?? 0.5;
  c.save(); c.translate(cx, cy); c.strokeStyle = col; c.globalAlpha = a; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * TAU + Math.floor(t * 24) * 0.08 + hash(i) * 0.1;
    const w = 3 + hash(i * 3 + Math.floor(t * 20)) * 9;
    c.lineWidth = w;
    c.beginPath(); c.moveTo(Math.cos(ang) * (rIn + hash(i) * 70), Math.sin(ang) * (rIn + hash(i) * 70));
    c.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut); c.stroke();
  }
  c.restore();
}
function impactFlash(c, a, col = '#fff5f0', invert = false) {
  if (a <= 0.01) return;
  c.save();
  if (invert) { c.globalCompositeOperation = 'screen'; }
  c.globalAlpha = clamp(a); c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore();
}
function fgWipe(c, u, col = '#3a0e22', dir = -1, w = 480) {
  u = clamp(u); if (u <= 0 || u >= 1) return;
  const x = dir < 0 ? lerp(W + 60, -w - 60, ease.io(u)) : lerp(-w - 60, W + 60, ease.io(u));
  c.save();
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.28, rgba(col, 0.96)); g.addColorStop(0.72, rgba(col, 0.96)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(x, 0, w, H); c.restore();
}
function glassStreaks(c, n = 16, a = 0.06, col = '#c8e4ff') {
  c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = hash(i * 4.3) * W; c.globalAlpha = a * (0.35 + 0.65 * hash(i * 2.7)); c.lineWidth = 1.5 + hash(i * 9.1) * 5;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (hash(i * 6.1) - 0.5) * 14, H); c.stroke();
  }
  c.restore();
}
function drawHand2(c, x, y, sx, sy, sleeve, o = {}) {
  c.save(); c.strokeStyle = INK; c.lineCap = 'round';
  c.lineWidth = (o.w0 || 180) + 22; c.beginPath(); c.moveTo(sx, sy); c.lineTo(x, y); c.stroke();
  c.strokeStyle = sleeve; c.lineWidth = o.w0 || 180; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 18;
  c.beginPath(); c.moveTo(lerp(sx, x, 0.15) - 24, lerp(sy, y, 0.15)); c.lineTo(lerp(sx, x, 0.85) - 24, lerp(sy, y, 0.85)); c.stroke();
  c.translate(x, y); c.rotate(o.ang || 0); const hs = o.hs || 2.0; c.scale(hs, hs);
  c.fillStyle = '#f4effa';
  c.beginPath(); c.ellipse(0, 0, 38, 32, 0, 0, TAU); c.fill(); ol(c, 5.5);
  for (let i = -1; i <= 1; i++) {
    c.beginPath(); c.roundRect(14, i * 16 - 9, o.pose === 'open' ? 42 : 28, 18, 9); c.fill(); ol(c, 5);
  }
  c.restore();
}
function drawNotebook2D(c, x, y, s = 1, rot = 0, o = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const w = o.w || 150, h = o.h || 195;
  c.shadowColor = 'rgba(18,14,48,0.42)'; c.shadowBlur = 22; c.shadowOffsetY = 12;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 12); c.fillStyle = o.col || '#2c6fe0'; c.fill();
  c.shadowColor = 'transparent'; ol(c, o.ink || 8);
  c.fillStyle = '#fff9ee'; c.beginPath(); c.roundRect(w / 2 - 14, -h / 2 + 8, 12, h - 16, 4); c.fill(); ol(c, 4);
  c.fillStyle = o.spine || '#1c4294'; c.fillRect(-w / 2 + 4, -h / 2 + 6, 22, h - 12);
  c.fillStyle = '#fdf8ef'; c.beginPath(); c.roundRect(-w / 2 + 40, -h / 2 + 34, w - 72, 48, 6); c.fill(); ol(c, 4);
  c.strokeStyle = '#7f93c4'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-w / 2 + 52, -h / 2 + 52); c.lineTo(w / 2 - 44, -h / 2 + 52);
  c.moveTo(-w / 2 + 52, -h / 2 + 66); c.lineTo(w / 2 - 58, -h / 2 + 66); c.stroke();
  c.restore();
}
function drawPhonePOV(c, o = {}) {
  const x = o.x ?? W * 0.5, y = o.y ?? H * 0.54, s = o.s ?? 1, rot = o.rot ?? -0.05;
  const w = 310, h = 580;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.fillStyle = '#f6c418'; c.beginPath(); c.moveTo(64, h * 0.34); c.lineTo(176, h * 0.31); c.lineTo(310, h * 0.88); c.lineTo(164, h * 0.92); c.closePath(); c.fill(); ol(c, 8);
  c.beginPath(); c.ellipse(144, 118, 66, 118, 0.1, 0, TAU); c.fillStyle = '#f4effa'; c.fill(); ol(c, 7);
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 38); c.fillStyle = '#191233'; c.fill(); ol(c, 10);
  c.save(); c.beginPath(); c.roundRect(-w / 2 + 16, -h / 2 + 22, w - 32, h - 44, 24);
  const sg = c.createLinearGradient(0, -h / 2, 0, h / 2);
  sg.addColorStop(0, '#433568'); sg.addColorStop(0.58, '#251a40'); sg.addColorStop(0.76, '#d89b8a'); sg.addColorStop(1, '#3b2c5c');
  c.fillStyle = sg; c.fill(); c.clip();
  c.fillStyle = 'rgba(255,232,190,0.88)'; c.beginPath(); c.arc(76, 86, 36, 0, TAU); c.fill();
  for (const [yy, col] of [[146, '#9c6896'], [196, '#6f487c'], [246, '#462c60']]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-w, h); c.lineTo(-w, yy);
    c.bezierCurveTo(-w * 0.25, yy - 24, w * 0.25, yy + 26, w, yy - 12); c.lineTo(w, h); c.closePath(); c.fill();
  }
  // faint acting hero reflection on glass
  c.save(); c.globalAlpha = 0.22; c.fillStyle = '#e8dfff'; c.beginPath(); c.arc(0, -112, 82, 0, TAU); c.fill();
  c.fillStyle = c.strokeStyle = '#200452'; c.lineCap = 'round'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(-42, -138); c.lineTo(-14, -138); c.moveTo(14, -136); c.lineTo(42, -148); c.stroke();
  c.beginPath(); c.ellipse(-28, -114, 11, 10, 0, 0, PI); c.fill();
  c.beginPath(); c.ellipse(28, -114, 11, 14, 0, 0, TAU); c.fill();
  c.fillStyle = '#d9cef5'; c.beginPath(); c.arc(28, -110, 3.5, 0, TAU); c.fill(); c.restore();
  c.fillStyle = '#110924'; c.beginPath(); c.roundRect(-48, -h / 2 + 28, 96, 14, 7); c.fill();
  c.beginPath(); c.roundRect(-124, -64, 248, 86, 18); c.fillStyle = '#f8f8ff'; c.fill(); ol(c, 5);
  c.beginPath(); c.roundRect(-108, -46, 52, 52, 12); c.fillStyle = '#2b2060'; c.fill(); ol(c, 3);
  c.fillStyle = '#f2c94c'; c.beginPath(); c.arc(-82, -20, 17, 0, TAU); c.fill(); ol(c, 2.5);
  c.fillStyle = '#8b630c'; c.font = '900 19px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', -82, -19);
  c.fillStyle = '#6b6588'; c.font = '700 16px "DejaVu Sans", sans-serif'; c.textAlign = 'left'; c.fillText(o.subText || 'Pattern check', -44, -40);
  c.fillStyle = o.cardCol || '#2e6fe6'; c.font = '900 36px "DejaVu Sans", sans-serif'; c.fillText(o.cardText || 'IQ?', -44, -10);
  const sh = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  sh.addColorStop(0.28, 'rgba(255,255,255,0)'); sh.addColorStop(0.36, 'rgba(255,255,255,.15)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)');
  c.fillStyle = sh; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  c.beginPath(); c.ellipse(134, 96, 54, 28, -0.45, 0, TAU); c.fillStyle = '#f4effa'; c.fill(); ol(c, 7);
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-w / 2 - 4, -22 + i * 48, 28, 20, 0.12, 0, TAU); c.fill(); ol(c, 6.5); }
  c.restore();
}
function drawBlueprint(c, u) {
  const strike = ramp(u, 0.45, 0.85, 'out');
  c.fillStyle = '#e6ecf6'; c.fillRect(0, 0, W, H);
  const mx = 120, my = 88, cw = W - 240, ch = H - 176;
  c.fillStyle = 'rgba(25,25,51,0.16)'; c.beginPath(); c.roundRect(mx + 14, my + 18, cw, ch, 26); c.fill();
  c.beginPath(); c.roundRect(mx, my, cw, ch, 26); c.fillStyle = '#f9f6ee'; c.fill(); ol(c, 9);
  c.save(); c.clip();
  c.strokeStyle = 'rgba(56,92,168,0.12)'; c.lineWidth = 2;
  for (let x = mx; x < mx + cw; x += 48) { c.beginPath(); c.moveTo(x, my); c.lineTo(x, my + ch); c.stroke(); }
  for (let y = my; y < my + ch; y += 48) { c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + cw, y); c.stroke(); }
  c.fillStyle = '#22469e'; c.fillRect(mx, my, cw, 82);
  c.fillStyle = '#fff'; c.font = '900 36px "DejaVu Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('HYPOTHESIS #1 — FLOATING NUMBER', mx + 36, my + 42);
  const x = mx + 36, y = my + 104;
  c.strokeStyle = '#22469e'; c.lineWidth = 6; c.strokeRect(x + 90, y + 110, 440, 400);
  // Stylized brain silhouette
  c.save(); c.translate(x + 310, y + 290); c.fillStyle = '#f4a2b8';
  for (const [bx, by, br] of [[-52, -20, 56], [52, -20, 56], [-48, 36, 46], [48, 36, 46], [0, -34, 62], [0, 26, 52]]) {
    c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill(); ol(c, 6);
  }
  c.fillStyle = '#f4a2b8'; c.beginPath(); c.ellipse(0, 6, 86, 62, 0, 0, TAU); c.fill();
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -64); c.lineTo(0, 62); c.stroke(); c.restore();
  c.fillStyle = '#22469e'; c.font = '900 72px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.fillText('IQ?', x + 310, y + 585);
  if (strike > 0.02) {
    c.strokeStyle = '#e5394f'; c.lineWidth = 22; c.lineCap = 'round';
    const e1 = clamp(strike * 2); c.beginPath(); c.moveTo(x + 120, y + 140); c.lineTo(lerp(x + 120, x + 500, e1), lerp(y + 140, y + 480, e1)); c.stroke();
    if (strike > 0.5) { const e2 = clamp((strike - 0.5) * 2); c.beginPath(); c.moveTo(x + 500, y + 140); c.lineTo(lerp(x + 500, x + 120, e2), lerp(y + 140, y + 480, e2)); c.stroke(); }
  }
  c.strokeStyle = INK; c.lineWidth = 10; c.setLineDash([18, 12]); c.beginPath(); c.moveTo(x + 580, y + 310); c.lineTo(x + 880, y + 310); c.stroke(); c.setLineDash([]);
  c.strokeStyle = '#22469e'; c.lineWidth = 6; c.strokeRect(x + 930, y + 110, 520, 400);
  c.fillStyle = '#1b8e5a'; c.font = '900 58px "DejaVu Sans", sans-serif'; c.fillText('1  —  100', x + 1190, y + 290);
  c.fillStyle = INK; c.font = '900 44px "DejaVu Sans", sans-serif'; c.fillText('REALNESS', x + 1190, y + 375);
  // pointing cartoon finger
  const fy = lerp(y + 530, y + 430, ramp(u, 0.25, 0.7, 'out'));
  c.save(); c.translate(x + 1200, fy); c.rotate(-0.35);
  c.fillStyle = '#f6c418'; c.beginPath(); c.moveTo(-22, 165); c.lineTo(36, 165); c.lineTo(28, 300); c.lineTo(-34, 300); c.closePath(); c.fill(); ol(c, 6.5);
  c.fillStyle = '#f4effa'; c.beginPath(); c.roundRect(-16, -6, 32, 118, 16); c.fill(); ol(c, 6);
  c.beginPath(); c.ellipse(6, 118, 48, 52, 0, 0, TAU); c.fill(); ol(c, 6.5); c.restore();
  c.restore();
}
function drawEyeECU(c, u) {
  const z = lerp(1.0, 1.38, ramp(u, 0, 2.06, 'io'));
  const op = u < 0.16 ? lerp(0.92, 0.24, ramp(u, 0, 0.16)) : lerp(0.24, 1.06, ramp(u, 0.16, 0.36, 'out'));
  const bg = c.createRadialGradient(W / 2, H * 0.52, 80, W / 2, H * 0.52, W * 0.65);
  bg.addColorStop(0, '#fcfaff'); bg.addColorStop(0.62, '#ebe4f5'); bg.addColorStop(1, '#cfc2e6');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H * 0.54); c.scale(z, z); c.rotate(lerp(0.015, -0.015, ramp(u, 0, 2)));
  // brow
  c.strokeStyle = '#200452'; c.lineWidth = 48; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-290, -290 - ramp(u, 0.2, 0.9) * 32); c.quadraticCurveTo(0, -355 - ramp(u, 0.2, 0.9) * 42, 290, -270); c.stroke();
  // eye opening
  c.save(); c.beginPath(); c.ellipse(0, 0, 255, Math.max(12, 290 * op), 0, 0, TAU); c.clip();
  const eg = c.createLinearGradient(0, -300, 0, 300); eg.addColorStop(0, '#130238'); eg.addColorStop(0.55, '#2b0b7a'); eg.addColorStop(1, '#7c56e8');
  c.fillStyle = eg; c.fillRect(-300, -340, 600, 680);
  // reflecting 12 & 100 badges inside iris!
  c.save(); c.globalAlpha = 0.88;
  drawScoreBadge(c, -26, -34, 12, 0.96, { glow: 0.7, rawY: true });
  drawScoreBadge(c, 36, 98, 100, 0.74, { glow: 0.82, rawY: true }); c.restore();
  c.fillStyle = 'rgba(255,255,255,0.96)'; c.beginPath(); c.arc(-92, -110, 48, 0, TAU); c.fill();
  c.beginPath(); c.arc(96, 132, 20, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = INK; c.lineWidth = 28; c.beginPath(); c.ellipse(0, 0, 255, Math.max(12, 290 * op), 0, 0, TAU); c.stroke(); c.restore();
  for (let i = 0; i < 3; i++) {
    const v = u - 0.35 - i * 0.48;
    if (v > 0 && v < 0.75) {
      c.save(); c.globalAlpha = 0.55 * (1 - v / 0.75); c.strokeStyle = '#5fd8f2'; c.lineWidth = Math.max(1, 14 * (1 - v));
      c.beginPath(); c.ellipse(W / 2, H * 0.52, 240 + v * 1200, 300 + v * 900, 0, 0, TAU); c.stroke(); c.restore();
    }
  }
}
function drawHeart(c, x, y, s = 1, broken = false, t = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (!broken) {
    c.beginPath(); c.moveTo(0, 95); c.bezierCurveTo(-150, -10, -140, -135, -60, -135); c.bezierCurveTo(-15, -135, 0, -90, 0, -70);
    c.bezierCurveTo(0, -90, 15, -135, 60, -135); c.bezierCurveTo(140, -135, 150, -10, 0, 95); c.closePath();
    c.fillStyle = '#3ef0a4'; c.fill(); ol(c, 12);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(-55, -72, 22, 12, -0.5, 0, TAU); c.fill();
  } else {
    const sp = 14 + 5 * Math.sin(t * 7);
    for (const sd of [-1, 1]) {
      c.save(); c.translate(sd * sp, 0); c.rotate(sd * 0.14);
      c.beginPath(); c.moveTo(0, -68); c.lineTo(-sd * 14, -18); c.lineTo(sd * 10, 22); c.lineTo(0, 92);
      c.bezierCurveTo(sd * 145, -10, sd * 135, -135, sd * 56, -135); c.bezierCurveTo(sd * 16, -135, 0, -90, 0, -68);
      c.closePath(); c.fillStyle = '#ff3858'; c.fill(); ol(c, 11); c.restore();
    }
  }
  c.restore();
}
function drawCCTVOverlay(c, u, label = 'CAM 02 — HALL CORNER', startSec = 12 * 3600 + 34 * 60 + 18) {
  c.save();
  c.fillStyle = 'rgba(32, 42, 34, 0.24)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(0,0,0,0.09)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5);
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.65);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,14,22,0.58)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(235,248,255,0.78)'; c.lineWidth = 4; const b = 56, p = 44;
  for (const [cx, cy, dx, dy] of [[p, p, 1, 1], [W - p, p, -1, 1], [p, H - p, 1, -1], [W - p, H - p, -1, -1]]) {
    c.beginPath(); c.moveTo(cx, cy + dy * b); c.lineTo(cx, cy); c.lineTo(cx + dx * b, cy); c.stroke();
  }
  c.font = '700 32px "DejaVu Sans Mono", monospace'; c.fillStyle = 'rgba(240,248,255,0.92)';
  c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(label, p + 22, p + 16);
  c.textAlign = 'right';
  if (Math.floor(u * 2) % 2 === 0) { c.fillStyle = '#ff3b4f'; c.beginPath(); c.arc(W - p - 104, p + 31, 11, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(240,248,255,0.92)'; c.fillText('REC', W - p - 24, p + 16);
  const sTot = Math.floor(startSec + u);
  const pad = n => String(n).padStart(2, '0');
  c.textBaseline = 'bottom'; c.fillText(`${pad(Math.floor(sTot / 3600) % 24)}:${pad(Math.floor(sTot / 60) % 60)}:${pad(sTot % 60)}`, W - p - 24, H - p - 14);
  c.restore();
}
function drawFgVignette(c, side = 1, w = 130, col = '#140b24', a = 0.42) {
  const g = side > 0 ? c.createLinearGradient(W, 0, W - w * 1.4, 0) : c.createLinearGradient(0, 0, w * 1.4, 0);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.55, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(side > 0 ? W - w * 1.4 : 0, 0, w * 1.4, H);
}

// =========================================================================
// INITIALIZATION
// =========================================================================
const qs = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(parseFloat(qs.get('scale') || '1.0'), 0.4, 1.0);
const GL_W = Math.round(W * GL_SCALE), GL_H = Math.round(H * GL_SCALE);

const glCanvas = document.getElementById('gl');
glCanvas.width = GL_W; glCanvas.height = GL_H;
const outCanvas = document.getElementById('out');
const ctx = outCanvas.getContext('2d');
const splitCanvas = document.createElement('canvas'); splitCanvas.width = W; splitCanvas.height = H;
const sctx = splitCanvas.getContext('2d');
const blurCanvas = document.createElement('canvas'); blurCanvas.width = 640; blurCanvas.height = 360;
const bctx = blurCanvas.getContext('2d');
const dsCanvas = document.createElement('canvas'); dsCanvas.width = 80; dsCanvas.height = 45;
const dctx = dsCanvas.getContext('2d');
const otsCanvas = document.createElement('canvas'); otsCanvas.width = 640; otsCanvas.height = 360;
const octx = otsCanvas.getContext('2d');
function fastBlurDraw(src, dstCtx, w, h, amt = 80) {
  const sw = Math.max(24, Math.round(amt)), sh = Math.max(14, Math.round(sw * 9 / 16));
  if (dsCanvas.width !== sw || dsCanvas.height !== sh) { dsCanvas.width = sw; dsCanvas.height = sh; }
  dctx.clearRect(0, 0, sw, sh); dctx.drawImage(src, 0, 0, sw, sh);
  dstCtx.clearRect(0, 0, w, h); dstCtx.drawImage(dsCanvas, 0, 0, w, h);
}

let renderer, composer, bloomPass, gradePass, cam;
let envData = [];
const SCENES = {};
const ACTORS = {};
let mirrorCam, mirrorBadgeSprite, mirrorBadgeKey = '';

function makeSceneBundle(builder, bgPreset, fogCol, fogNear, fogFar, pmrem, useRenderer = false) {
  const scene = new THREE.Scene();
  const sky = TEX.skyEquirect(bgPreset);
  scene.background = sky;
  scene.environment = pmrem.fromEquirectangular(sky).texture;
  scene.environmentIntensity = 0.55;
  if (fogCol) scene.fog = new THREE.Fog(fogCol, fogNear, fogFar);
  const built = useRenderer ? builder(renderer) : builder();
  scene.add(built.group);
  return { scene, built, skyPreset: bgPreset };
}

function actor(key, who, hMeters, scene) {
  if (!ACTORS[key]) {
    const ch = createChar3D(who, hMeters);
    ch.mesh.renderOrder = 2;
    ACTORS[key] = ch;
  }
  const ch = ACTORS[key];
  if (ch.mesh.parent !== scene) {
    if (ch.mesh.parent) ch.mesh.parent.remove(ch.mesh);
    scene.add(ch.mesh);
  }
  ch.mesh.visible = true;
  return ch;
}
function hideAllActors() { for (const k in ACTORS) ACTORS[k].mesh.visible = false; }
function place3D(key, who, scene, x, z, h, pose, tint = '#ffffff', camObj = cam, y = 0) {
  const ch = actor(key, who, h, scene);
  ch.mesh.position.set(x, y, z);
  ch.mesh.lookAt(camObj.position.x, ch.mesh.position.y, camObj.position.z);
  ch.update(pose, tint);
  return ch;
}
function headScreen(ch, camObj) {
  const cy = ch.headCenterY ?? ch.height * 0.82;
  const r3 = ch.headR ?? ch.height * 0.16;
  const c = project3D(new THREE.Vector3(ch.mesh.position.x, ch.mesh.position.y + cy, ch.mesh.position.z), camObj);
  const top = project3D(new THREE.Vector3(ch.mesh.position.x, ch.mesh.position.y + cy + r3, ch.mesh.position.z), camObj);
  if (!c) return null;
  return { x: c.x, y: c.y, z: c.z, r: top ? Math.max(12, Math.abs(c.y - top.y)) : 64 };
}
function badgeScreen(ch, camObj, extra = 0.18) {
  return project3D(new THREE.Vector3(ch.mesh.position.x, ch.mesh.position.y + ch.height + extra, ch.mesh.position.z), camObj);
}
function setGrade(presetName, overrides = {}, f = 0, dof = null) {
  const g = { ...GRADES[presetName], ...overrides };
  renderer.toneMappingExposure = g.exp;
  if (bloomPass) bloomPass.strength = g.bloom;
  const u = gradePass.uniforms;
  u.uContrast.value = g.contrast;
  u.uSat.value = g.sat;
  u.uBlackToe.value = g.blackLift ?? g.blackToe ?? 0.03;
  u.uWarmHi.value.set(...g.warmHi);
  u.uCoolSh.value.set(...g.coolSh);
  u.uToneCol.value.set(g.toneCol);
  u.uToneAmt.value = g.toneAmt;
  u.uVig.value = g.vig;
  u.uSeed.value = (f * 1.37) % 97.1;
  u.tDepth.value = window.__sceneRT.depthTexture;
  u.uRes.value.set(GL_W, GL_H);
  u.uNear.value = cam.near;
  u.uFar.value = cam.far;
  if (dof && dof.bokeh > 0) {
    u.uHasDepth.value = 1.0;
    u.uFocusDist.value = dof.focus ?? 2.6;
    u.uBlurRange.value = dof.range ?? 2.2;
    u.uBokeh.value = dof.bokeh;
  } else {
    u.uHasDepth.value = 0.0;
    u.uBokeh.value = 0.0;
  }
  return g;
}
function renderGL(scene, camObj, presetName, overrides = {}, f = 0, dof = null) {
  for (const k in SCENES) {
    if (SCENES[k]?.scene === scene) {
      animateSet(SCENES[k].built, f / FPS, { silent: presetName === 'silence' });
      break;
    }
  }
  setGrade(presetName, overrides, f, dof);
  renderer.setRenderTarget(window.__sceneRT);
  renderer.clear();
  renderer.render(scene, camObj);
  renderer.setRenderTarget(null);
  composer.render();
  ctx.drawImage(glCanvas, 0, 0, W, H);
}
function renderGLBlurred(scene, camObj, presetName, overrides, f, blurPx = 10) {
  setGrade(presetName, overrides, f, null);
  renderer.setRenderTarget(window.__sceneRT);
  renderer.clear();
  renderer.render(scene, camObj);
  renderer.setRenderTarget(null);
  composer.render();
  fastBlurDraw(glCanvas, bctx, 640, 360, Math.max(48, 180 - blurPx * 8));
  ctx.drawImage(blurCanvas, 0, 0, W, H);
}
function setCam(x, y, z, tx, ty, tz, fov = 44, roll = 0) {
  cam.fov = fov; cam.position.set(x, y, z); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix();
}
function voice(t) { return envData[clamp(Math.round(t * 30), 0, envData.length - 1)] || 0; }
function setSceneMood(bundle, sunCol, sunInt, hemiInt, fogCol) {
  const L = bundle.built.lights;
  if (L) { L.sun.color.set(sunCol); L.sun.intensity = sunInt; L.hemi.intensity = hemiInt; }
  if (bundle.scene.fog && fogCol) bundle.scene.fog.color.set(fogCol);
}

// Render real bathroom secondary reflection pass into mirrorRT!
function renderBathroomMirror(t, u, o = {}) {
  const B = SCENES.bathroom.built, sc = SCENES.bathroom.scene;
  B.mirrorMat.uniforms.uFog.value = o.fog ?? 0.42;
  B.mirrorMat.uniforms.uWipe.value = o.wipe ?? 0.0;
  B.mirrorMat.uniforms.uGlow.value = o.glow ?? 0.0;
  if (o.glowCol) B.mirrorMat.uniforms.uGlowCol.value.set(o.glowCol);
  B.lamp.intensity = (o.lamp ?? 7.8) * (o.flicker ? (0.86 + 0.14 * Math.sin(t * 23) * Math.cos(t * 11)) : 1.0);
  // Animated gravity drip from faucet
  const dt = (t * 0.72) % 1;
  B.drip.position.y = 1.08 - dt * dt * 0.22;
  B.drip.scale.setScalar(dt < 0.18 ? 0.5 + dt * 3.0 : 1.0);
  animateDust(B.dust, t, o.dustCalm ?? 0.25);

  // Place mirror camera inside mirror glass looking straight back at hero (full head + hoodie + badge framed cleanly!)
  mirrorCam.fov = o.mfov ?? 46;
  mirrorCam.position.set(o.mcx ?? 0.0, o.mcy ?? 1.54, 4.00);
  mirrorCam.lookAt(o.mtx ?? 0.0, o.mty ?? 1.46, 2.35);
  mirrorCam.updateProjectionMatrix();

  const reflHero = place3D('hero_refl', 'hero', sc, o.hx ?? 0.0, o.hz ?? 2.65, 1.56, o.reflPose || { exp: 'deadpan' }, o.reflTint || '#e0ebff', mirrorCam, o.hy ?? 0);
  if (reflHero.shadowDecal) reflHero.shadowDecal.visible = false;
  // Mirror-space 3D badge (clips automatically inside mirror glass + fog shader!)
  if (o.badgeText) {
    const key = `${o.badgeText}_${o.badgeFill || ''}`;
    if (key !== mirrorBadgeKey) {
      mirrorBadgeKey = key;
      const pal = o.badgePal || TEX.scorePalette(parseInt(o.badgeText) || 41);
      if (mirrorBadgeSprite.material.map) mirrorBadgeSprite.material.map.dispose();
      const tex = TEX.badgeTex(o.badgeText, pal);
      tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1; tex.needsUpdate = true;
      mirrorBadgeSprite.material.map = tex;
      mirrorBadgeSprite.material.needsUpdate = true;
    }
    mirrorBadgeSprite.visible = true;
    mirrorBadgeSprite.position.set(o.hx ?? 0.0, (o.hy ?? 0) + 1.78 + (o.badgeDY ?? 0), (o.hz ?? 2.65) + 0.04);
    const bs = o.badgeScale ?? 0.42;
    mirrorBadgeSprite.scale.set(bs * 1.5, bs, 1);
    mirrorBadgeSprite.material.opacity = o.badgeAlpha ?? 1.0;
  } else {
    mirrorBadgeSprite.visible = false;
  }
  // Hide mirror plane & any OTS foreground back hero during reflection pass
  B.mirrorPlane.visible = false;
  if (ACTORS.hero_ots) ACTORS.hero_ots.mesh.visible = false;
  const prevTarget = renderer.getRenderTarget();
  const prevTone = renderer.toneMapping;
  const prevAutoSh = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(B.mirrorRT);
  renderer.clear();
  renderer.render(sc, mirrorCam);
  renderer.setRenderTarget(prevTarget);
  renderer.toneMapping = prevTone;
  renderer.shadowMap.autoUpdate = prevAutoSh;
  B.mirrorPlane.visible = true;
  reflHero.mesh.visible = false;
  mirrorBadgeSprite.visible = false;
}

// =========================================================================
// 37-SHOT 3D TIMELINE
// =========================================================================
function renderShot(f) {
  const t = f / FPS;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.clearRect(0, 0, W, H);
  hideAllActors();
  if (mirrorBadgeSprite) mirrorBadgeSprite.visible = false;

  const hDrift = (k = 1) => [noise(t * 0.85, 1) * 0.025 * k, noise(t * 0.72, 2) * 0.018 * k, noise(t * 0.5, 3) * 0.004 * k];

  // 1. OPEN WALK: HOOK FRAME 1 + BLOOM FADE-IN (0.00 - 1.55)
  if (t < T.kabirHero) {
    const u = t - T.open, k = ramp(u, 0, 1.55, 'lin'), [dx, dy, rl] = hDrift(0.8);
    const sc = SCENES.corridor.scene, B = SCENES.corridor.built;
    setSceneMood(SCENES.corridor, '#ffdea6', 4.1, 0.56, '#d8c8ba');
    animateDust(B.dust, t, 1);
    setCam(lerp(-0.18, 0.04, k) + dx, lerp(0.86, 1.15, ramp(u, 0.15, 1.5)) + dy, lerp(0.0, 0.45, k), 0.12, 1.12, 4.6, 46, rl);
    place3D('sana', 'sana', sc, -1.32, 5.75, 1.50, { exp: 'smile', yaw: 0.5, bodyYaw: 0.3, ...breath(t, 1), blink: blink(t, [0.95]) }, '#ffeede');
    place3D('meera', 'meera', sc, -0.58, 6.25, 1.50, { exp: 'smile', yaw: 0.35, bodyYaw: 0.25, ...breath(t, 2), blink: blink(t, [1.3]) }, '#ffeede');
    const KX = place3D('kabir', 'kabir', sc, 0.92, 4.35 - 0.18 * t, 1.78, { exp: 'smug', yaw: -0.22, bodyYaw: -0.15, ...breath(t, 4), ...eyeLife(t, 4), blink: blink(t, [1.05]), armL: { hand: [-122, -372], bend: 0.42, pose: 'fist' }, armR: { hand: [122, -372], bend: -0.42, pose: 'fist' } }, '#fff2df');
    const w = walkFront(t * 1.9 + 0.2), br = breath(t, 0, 0.7);
    const HX = place3D('hero', 'hero', sc, -0.22, 2.85 - 0.26 * t, 1.56, { exp: blendExp('deadpan', 'worried', ramp(t, 0.75, 1.45)), ...w, ...eyeLife(t, 0), sway: br.sway, string: br.string + w.aL * 0.008, yaw: lerp(0.05, 0.32, ramp(t, 0.55, 1.45)), blink: blink(t, [0.7]) }, '#fff8ee');
    renderGL(sc, cam, 'daylight', {}, f);
    const kp = badgeScreen(KX, cam, 0.22); if (kp) drawScoreBadge(ctx, kp.x, kp.y + 4 * Math.sin(t * 3), 12, 1.08, { glow: 0.82 });
    const hh = headScreen(HX, cam); if (hh) rimGlow(ctx, hh.x, hh.y, hh.r, -1, '#ffebc2', 0.52);
    if (t < 0.38) { ctx.save(); ctx.globalAlpha = Math.pow(clamp(1 - t / 0.38), 1.8); ctx.fillStyle = '#fffdf4'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    return;
  }

  // 2. KABIR POWER SHOT + FGWIPE (1.55 - 3.15)
  if (t < T.kabirSplit) {
    const u = t - T.kabirHero, k = ramp(u, 0, 1.6), [dx, dy, rl] = hDrift(0.6);
    const sc = SCENES.corridor.scene, B = SCENES.corridor.built;
    setSceneMood(SCENES.corridor, '#ffdea6', 4.2, 0.54, '#d8c8ba'); animateDust(B.dust, t, 1);
    setCam(lerp(0.28, 0.16, k) + dx, lerp(0.92, 1.05, k) + dy, lerp(0.65, 1.05, k), 0.56, 1.38, 3.05, 44, -0.025 + rl);
    place3D('rohan', 'rohan', sc, -0.58, 4.5, 1.50, { exp: 'smile', yaw: 0.6, bodyYaw: 0.35, ...breath(t, 1), blink: blink(u, [0.85]) }, '#eedfd8');
    place3D('meera', 'meera', sc, 1.54, 4.05, 1.50, { exp: 'smile', yaw: -0.55, bodyYaw: -0.35, ...breath(t, 2), blink: blink(u, [1.25]) }, '#eedfd8');
    const KX = place3D('kabir', 'kabir', sc, 0.56, 3.05, 1.78, { exp: blendExp('smile', 'smug', ramp(u, 0.3, 0.9)), yaw: lerp(-0.24, 0.08, ramp(u, 0.15, 0.8)), ...breath(t, 4), ...eyeLife(t, 4), blink: blink(u, [0.45]), armL: { hand: [-126, -372], bend: 0.45, pose: 'fist' }, armR: { hand: [126, -372], bend: -0.45, pose: 'fist' } }, '#fff2df');
    renderGL(sc, cam, 'daylight', {}, f);
    const kp = badgeScreen(KX, cam, 0.24), kh = headScreen(KX, cam), pop = ramp(u, 0.08, 0.45, 'back');
    if (kp) drawScoreBadge(ctx, kp.x, kp.y + 4 * Math.sin(t * 2.8), 12, 1.24 * Math.max(0.01, pop), { pulse: kick(u, 0.7, 1, 2.5, 4), glow: 0.84 });
    if (kh) { rimGlow(ctx, kh.x, kh.y, kh.r, -1, '#ffe6b8', 0.55); sparkleBurst(ctx, kh.x + kh.r * 1.15, kh.y - kh.r * 0.65, 56, 0.9, u); }
    drawFgVignette(ctx, 1, 120, '#3a0a16', 0.34);
    if (u > 1.38) fgWipe(ctx, (u - 1.38) / 0.22, '#3a0e22', -1, 460);
    return;
  }

  // 3. SPLIT PANEL: KABIR 12 VS WHISPERS (3.15 - 5.06)
  if (t < T.maaKitchen) {
    const u = t - T.kabirSplit;
    const sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#ff7878', 2.8, 0.48, '#3b152a');
    setCam(0.05, 1.44, 1.05 + 0.22 * ramp(u, 0, 1.9), -0.15, 1.42, 3.0, 44);
    const KX = place3D('kabir', 'kabir', sc, 0.48, 3.0, 1.78, { exp: 'smug', yaw: 0.16, ...breath(t, 4), blink: blink(u, [1.1]) }, '#ffe0e4');
    renderGL(sc, cam, 'betrayal', { vig: 0.30, toneAmt: 0.16 }, f);
    // Right diagonal panel: whispering crowd in dark indigo void
    ctx.save(); ctx.beginPath(); ctx.moveTo(W * 0.52 + 75, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.52 - 75, H); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2a2052'); g.addColorStop(1, '#120e2c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    speedLines(ctx, 1420, 560, t, { n: 24, rIn: 140, rOut: 780, col: '#8fa6ff', a: 0.14 });
    ctx.save(); ctx.translate(1250, 790); ctx.scale(0.68, 0.68); drawFigure(ctx, 'meera', { exp: 'sly', yaw: 0.35, ...breath(t, 2), blink: blink(u, [0.45]) }, 0.72); ctx.restore();
    ctx.save(); ctx.translate(1560, 800); ctx.scale(0.68, 0.68); drawFigure(ctx, 'rohan', { exp: 'smirk', yaw: -0.35, ...breath(t, 1), blink: blink(u, [1.45]) }, 0.72); ctx.restore();
    whisperWave(ctx, 1365, 420, 1, t, 0.8, '#94b8ff'); whisperWave(ctx, 1440, 435, -1, t + 0.35, 0.8, '#94b8ff');
    valuePop(ctx, 1395, 290, '12?', clamp((u - 0.3) / 1.5), { size: 66, col: '#ff6e7e', rise: 42 });
    ctx.restore();
    // Glowing cyan split divider
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 28; ctx.beginPath(); ctx.moveTo(W * 0.52 + 75, -10); ctx.lineTo(W * 0.52 - 75, H + 10); ctx.stroke();
    ctx.strokeStyle = '#5fe0f5'; ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
    const bp = badgeScreen(KX, cam, 0.22);
    drawScoreBadge(ctx, bp ? Math.min(620, bp.x) : 515, bp ? safeY(bp.y, 110) : 220, 12, 1.32, { pulse: kick(u, 0.5, 0.9, 3, 5), glow: 0.9, rawY: true });
    return;
  }

  // 4. GOLDEN KITCHEN: MUMMY "100" (5.06 - 6.22)
  if (t < T.maaHeroCU) {
    const u = t - T.maaKitchen, k = ramp(u, 0, 1.16), [dx, dy, rl] = hDrift(0.5);
    const sc = SCENES.kitchen.scene, B = SCENES.kitchen.built; animateDust(B.dust, t, 0.85);
    setCam(lerp(-0.42, -0.18, k) + dx, 1.38 + dy, lerp(0.45, 0.95, k), 0.36, 1.24, 3.55, 46, rl);
    const turn = ramp(u, 0.1, 0.75, 'io');
    const MX = place3D('maa', 'maa', sc, 0.42, 3.55, 1.56, { exp: blendExp('soft', 'smile', ramp(u, 0.2, 0.8)), yaw: lerp(-0.4, -0.14, turn), ...breath(t, 5), ...eyeLife(t, 5), blink: blink(u, [0.75]), armL: { hand: [-110, -490], bend: 0.45, pose: 'open' } }, '#fff2da');
    place3D('hero_back', 'hero', sc, -0.82, 2.05, 1.56, { exp: 'soft', yaw: PI - 0.55, bodyYaw: PI - 0.55, ...breath(t, 0) }, '#ffe8cc');
    renderGL(sc, cam, 'morning', {}, f);
    const mp = badgeScreen(MX, cam, 0.22), pop = ramp(u, 0.18, 0.58, 'back');
    if (mp) drawScoreBadge(ctx, mp.x, mp.y + 4 * Math.sin(t * 2.6), 100, 1.22 * Math.max(0.01, pop), { pulse: Math.max(0, Math.sin(u * 3.5)) * 0.45, glow: 0.9 });
    drawFgVignette(ctx, -1, 110, '#4a2614', 0.26);
    return;
  }

  // 5. WARM REVERSE CU: HERO IN KITCHEN (6.22 - 7.62)
  if (t < T.crowdTruck) {
    const u = t - T.maaHeroCU, k = ramp(u, 0, 1.4);
    const sc = SCENES.kitchen.scene; animateDust(SCENES.kitchen.built.dust, t, 0.8);
    setCam(-0.18, 1.30, lerp(1.05, 1.32, k), 0.0, 1.28, 2.55, 40);
    const HX = place3D('hero', 'hero', sc, 0.0, 2.55, 1.56, { exp: blendExp('neutral', 'soft', ramp(u, 0.15, 0.7)), yaw: 0.2, tilt: 0.04, ...breath(t, 0), ...eyeLife(t, 0), blink: blink(u, [0.85]) }, '#fff0d8');
    renderGL(sc, cam, 'morning', { bloom: 0.09, vig: 0.2 }, f);
    const hh = headScreen(HX, cam); if (hh) { rimGlow(ctx, hh.x, hh.y, hh.r, 1, '#fff2c8', 0.62); sparkleBurst(ctx, hh.x + hh.r * 1.15, hh.y - hh.r * 0.6, 56, 0.85, u); }
    return;
  }

  // 6. CORRIDOR TRUCK: MEERA(18), DEV(9), ROHAN(24) (7.62 - 9.45)
  if (t < T.crowdLook) {
    const u = t - T.crowdTruck, z = lerp(2.0, 3.6, ramp(u, -0.1, 1.9, 'io'));
    const sc = SCENES.corridor.scene; setSceneMood(SCENES.corridor, '#ffe4b4', 3.8, 0.58, '#d4e2f5'); animateDust(SCENES.corridor.built.dust, t, 1);
    setCam(0.95, 1.28, z - 0.55, -1.35, 1.22, z + 1.45, 46);
    const items = [['meera', 2.45, 'smile', 18, 0.08, 1], ['dev', 3.35, 'worried', 9, 0.55, -1], ['rohan', 4.25, 'sly', 24, 1.05, 1]];
    const placed = items.map(([n, zz, e, num, d, s]) => [place3D(n, n, sc, -1.25, zz, 1.50, { exp: e, yaw: 0.25 * s, ...breath(t, zz), blink: blink(u, [d + 0.55]) }, '#f5f8ff'), num, d]);
    renderGL(sc, cam, 'daylight', {}, f);
    for (const [ch, num, d] of placed) {
      const bp = badgeScreen(ch, cam, 0.22), p = ramp(u, d, d + 0.32, 'back');
      if (bp) drawScoreBadge(ctx, bp.x, bp.y + 4 * Math.sin(t * 2.5), num, 1.08 * Math.max(0.01, p), { a: clamp(p) });
    }
    return;
  }

  // 7. CORRIDOR REVERSE: ARJUN(31), SANA(52) + VALUE POPS (9.45 - 11.68)
  if (t < T.scaleVoid) {
    const u = t - T.crowdLook, z = lerp(3.4, 4.75, ramp(u, 0, 2.23, 'io'));
    const sc = SCENES.corridor.scene; setSceneMood(SCENES.corridor, '#ffe4b4', 3.8, 0.58, '#d4e2f5'); animateDust(SCENES.corridor.built.dust, t, 1);
    setCam(0.95, 1.28, z - 0.5, -1.25, 1.24, z + 1.55, 44);
    const items = [['arjun', 4.65, 'deadpan', 31, 0.15, 1], ['sana', 5.65, 'soft', 52, 0.65, -1]];
    const placed = items.map(([n, zz, e, num, d, s]) => [place3D(n, n, sc, -1.22, zz, 1.50, { exp: e, yaw: 0.2 * s, ...breath(t, zz), blink: blink(u, [d + 0.9]) }, '#f5f8ff'), num, d, s]);
    renderGL(sc, cam, 'daylight', {}, f);
    for (const [ch, num, d, s] of placed) {
      const bp = badgeScreen(ch, cam, 0.22), p = ramp(u, d, d + 0.34, 'back');
      if (bp) {
        drawScoreBadge(ctx, bp.x, bp.y + 4 * Math.sin(t * 2.5), num, 1.14 * Math.max(0.01, p), { a: clamp(p) });
        valuePop(ctx, bp.x + 210 * s, bp.y - 24, `+${num}`, clamp((u - d) / 1.4), { size: 46, rise: 44, col: num > 40 ? '#55eb8e' : '#ffba49' });
      }
    }
    whisperWave(ctx, 680, 480, 1, t, 0.62, '#bfe2ff');
    return;
  }

  // 8. VOID SPECTRUM: 1 TO 100 (11.68 - 13.84)
  if (t < T.iqPhone) {
    const u = t - T.scaleVoid, k = ramp(u, 0.08, 1.65, 'io');
    const sc = SCENES.void.scene; animateDust(SCENES.void.built.dust, t, 1);
    setCam(0, 1.28, lerp(0.45, 0.85, ramp(u, 0, 2.16)), 0, 1.26, 2.6, 42);
    const val = lerp(1, 100, k), pal = TEX.scorePalette(Math.round(val));
    const HX = place3D('hero', 'hero', sc, 0, 2.6, 1.56, { exp: blendExp('shock', 'determined', ramp(u, 1.1, 1.9)), pitch: 0.14, yaw: lerp(-0.2, 0.2, ramp(u, 0.2, 1.7)), ...breath(t, 0), blink: blink(u, [1.2]) }, '#eef2ff');
    renderGL(sc, cam, 'night', { toneCol: pal.edge, toneAmt: 0.08, vig: 0.36 }, f);
    const hh = headScreen(HX, cam); if (hh) { headHalo(ctx, hh.x, hh.y, hh.r * 1.12, pal.edge, 0.34); rimGlow(ctx, hh.x, hh.y, hh.r, 0, pal.edge, 0.56); }
    const x0 = 310, x1 = 1610, y = 240, h = 42, mx = lerp(x0, x1, k);
    ctx.beginPath(); ctx.roundRect(x0 - 8, y - h / 2 - 8, x1 - x0 + 16, h + 16, 28); ctx.fillStyle = '#0c082c'; ctx.fill(); ol(ctx, 8);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#ff2b4a'); g.addColorStop(0.32, '#ff7b47'); g.addColorStop(0.55, '#ffba49'); g.addColorStop(0.8, '#55d8b8'); g.addColorStop(1, '#3ef0a4');
    ctx.beginPath(); ctx.roundRect(x0, y - h / 2, Math.max(12, (x1 - x0) * k), h, 21); ctx.fillStyle = g; ctx.fill();
    drawScoreBadge(ctx, mx, y - 84, val, 1.24, { glow: 0.85, rawY: true });
    drawScoreBadge(ctx, x0, y + 78, 1, 0.9, { a: ramp(u, 0.05, 0.3), glow: 0.45, rawY: true });
    drawScoreBadge(ctx, x1, y + 78, 100, 0.9, { a: ramp(u, 1.0, 1.4), glow: 0.65, rawY: true });
    return;
  }

  // 9. PHONE POV: "IQ?" (13.84 - 15.04)
  if (t < T.iqBlueprint) {
    const u = t - T.iqPhone, k = ramp(u, 0, 1.2);
    setCam(0, 1.25, 0.8, 0, 1.2, 5.0, 46);
    renderGLBlurred(SCENES.corridor.scene, cam, 'night', { toneAmt: 0.16, vig: 0.38 }, f, 14);
    drawPhonePOV(ctx, { x: lerp(990, 950, k), y: lerp(585, 535, k), s: lerp(1.18, 1.28, k), rot: lerp(-0.07, -0.02, k) });
    return;
  }

  // 10. BLUEPRINT CARD: CROSS OUT IQ (15.04 - 16.16)
  if (t < T.eye) { drawBlueprint(ctx, t - T.iqBlueprint); return; }

  // 11. EYE CLOSE-UP (16.16 - 18.22)
  if (t < T.maskRule) { drawEyeECU(ctx, t - T.eye); return; }

  // 12. MASK RULE + MOTION GHOST (18.22 - 20.30)
  if (t < T.realSplit) {
    const u = t - T.maskRule, slide = ramp(u, 0.35, 1.45, 'io');
    const sc = SCENES.void.scene; animateDust(SCENES.void.built.dust, t, 0.8);
    setCam(0, 1.26, 0.95, 0, 1.24, 2.5, 42);
    const val = lerp(88, 19, slide), pal = TEX.scorePalette(Math.round(val));
    const DX = place3D('dev', 'dev', sc, 0, 2.5, 1.50, { exp: blendExp('neutral', 'angry', slide), yaw: -0.05, ...breath(t, 6), blink: blink(u, [1.2]) }, '#eef2ff');
    renderGL(sc, cam, 'night', { toneCol: '#24144c', toneAmt: 0.18, vig: 0.42 }, f);
    const dh = headScreen(DX, cam);
    if (dh) {
      headHalo(ctx, dh.x, dh.y, dh.r * 1.15, pal.edge, 0.32);
      const drawMask = (ox, al) => {
        ctx.save(); ctx.translate(dh.x + ox, dh.y - 12 * slide); ctx.rotate(0.22 * slide); ctx.globalAlpha = al;
        ctx.beginPath(); ctx.arc(0, 0, dh.r * 1.05, 0, TAU); ctx.fillStyle = '#fff9f2'; ctx.fill(); ol(ctx, 11);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-dh.r * 0.34, -dh.r * 0.14, 16, 0, TAU); ctx.arc(dh.r * 0.34, -dh.r * 0.14, 16, 0, TAU); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, dh.r * 0.1, dh.r * 0.34, 0.25, PI - 0.25); ctx.stroke(); ctx.restore();
      };
      drawMask(250 * slide - 70 * slide, 0.18); drawMask(250 * slide - 35 * slide, 0.28); drawMask(250 * slide, lerp(0.95, 0.72, slide));
      drawScoreBadge(ctx, dh.x, safeY(dh.y - dh.r * 1.75, 100), val, 1.38, { pulse: kick(u, 0.45, 0.8, 3, 5), glow: 0.82, rawY: true });
    }
    return;
  }

  // 13. SPLIT PANEL: FAKE 12 VS REAL 100 (20.30 - 22.00)
  if (t < T.classWide) {
    const u = t - T.realSplit, p = ramp(u, 0.08, 0.52, 'back'), p2 = ramp(u, 0.36, 0.82, 'back');
    const gL = ctx.createLinearGradient(0, 0, W * 0.55, H); gL.addColorStop(0, '#44132b'); gL.addColorStop(1, '#1a071c');
    ctx.fillStyle = gL; ctx.fillRect(0, 0, W, H);
    speedLines(ctx, 520, 560, t, { n: 22, rIn: 200, rOut: 620, col: '#ff526a', a: 0.16 });
    ctx.save(); ctx.translate(520, 580); ctx.scale(Math.max(0.01, p), Math.max(0.01, p)); drawHeart(ctx, 0, 0, 1.35, true, t); drawScoreBadge(ctx, 0, -225, 12, 1.32, { glow: 0.75, rawY: true }); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(W * 0.5 + 80, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.5 - 80, H); ctx.closePath(); ctx.clip();
    const gR = ctx.createLinearGradient(W * 0.45, 0, W, H); gR.addColorStop(0, '#12423d'); gR.addColorStop(1, '#091b2e'); ctx.fillStyle = gR; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(1400, 580); ctx.scale(Math.max(0.01, p2), Math.max(0.01, p2)); drawHeart(ctx, 0, 0, 1.38 + 0.06 * Math.sin(t * 5), false, t); drawScoreBadge(ctx, 0, -225, 100, 1.32, { glow: 0.9, rawY: true }); sparkleBurst(ctx, 135, -95, 65, 1, u); ctx.restore();
    ctx.restore();
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 28; ctx.beginPath(); ctx.moveTo(W * 0.5 + 80, -10); ctx.lineTo(W * 0.5 - 80, H + 10); ctx.stroke(); ctx.strokeStyle = '#5fe0f5'; ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
    return;
  }

  // 14. CLASSROOM WIDE: KABIR WAVING (22.00 - 23.45)
  if (t < T.heroSeat) {
    const u = t - T.classWide, k = ramp(u, 0, 1.45), sc = SCENES.classroom.scene, B = SCENES.classroom.built;
    B.fan.rotation.y = t * 1.4; animateDust(B.dust, t, 1); setSceneMood(SCENES.classroom, '#ffe0ad', 3.8, 0.62, '#e8dcc6');
    setCam(lerp(0.65, 0.25, k), 1.62, lerp(0.15, 0.65, k), 0.1, 1.24, 4.3, 46);
    const wave = Math.sin(t * 8) * 28;
    const KX = place3D('kabir', 'kabir', sc, 1.05, 3.65, 1.78, { exp: 'smile', yaw: -0.35, ...breath(t, 4), blink: blink(u, [0.9]), armL: { hand: [-270 + wave, -880], bend: -1, pose: 'open', ang: -1.4 } }, '#fff8ee');
    place3D('hero', 'hero', sc, -0.62, 3.25, 1.56, { exp: 'soft', yaw: 0.55, ...breath(t, 0), blink: blink(u, [0.45]) }, '#fff8ee');
    place3D('sana', 'sana', sc, -1.95, 5.1, 1.50, { exp: 'neutral', yaw: 0.1, ...breath(t, 2) }, '#f0eadf');
    renderGL(sc, cam, 'daylight', {}, f);
    const kp = badgeScreen(KX, cam, 0.22); if (kp) drawScoreBadge(ctx, kp.x, kp.y + 4 * Math.sin(t * 2.8), 12, 1.08, { glow: 0.72 });
    return;
  }

  // 15. HERO WALKING TO SEAT MCU (23.45 - 24.64)
  if (t < T.classTalk) {
    const u = t - T.heroSeat, k = ramp(u, 0, 1.19), sc = SCENES.classroom.scene, B = SCENES.classroom.built;
    B.fan.rotation.y = t * 1.4; animateDust(B.dust, t, 0.9); setSceneMood(SCENES.classroom, '#ffe0ad', 3.8, 0.62, '#e8dcc6');
    setCam(-0.18, 1.38, lerp(1.25, 1.55, k), lerp(-0.35, 0.0, k), 1.28, 3.15, 42);
    const HX = place3D('hero', 'hero', sc, lerp(-0.35, 0.0, k), 3.15, 1.56, { exp: blendExp('neutral', 'smile', ramp(u, 0.1, 0.6)), yaw: 0.3, ...breath(t, 0), blink: blink(u, [0.75]) }, '#fff8ee');
    renderGL(sc, cam, 'daylight', {}, f);
    const hh = headScreen(HX, cam); if (hh) rimGlow(ctx, hh.x, hh.y, hh.r, -1, '#fff0c8', 0.55);
    return;
  }

  // 16. CLASSROOM TWO-SHOT: ENV.JSON LIP-SYNC (24.64 - 26.24)
  if (t < T.drop6) {
    const u = t - T.classTalk, k = ramp(u, 0, 1.6), sc = SCENES.classroom.scene, B = SCENES.classroom.built;
    B.fan.rotation.y = t * 1.4; animateDust(B.dust, t, 1); setSceneMood(SCENES.classroom, '#ffe0ad', 3.8, 0.62, '#e8dcc6');
    setCam(lerp(0.18, 0.32, k), 1.44, lerp(1.42, 1.72, k), 0.22, 1.32, 3.6, 44);
    const v = voice(t);
    const KX = place3D('kabir', 'kabir', sc, 0.88, 3.65, 1.78, { exp: { ...EXP.smile, mo: clamp(v * 0.85, 0, 0.85), mc: 0.72 }, yaw: -0.42, tilt: 0.05 * Math.sin(t * 4), ...breath(t, 4), ...eyeLife(t, 4), blink: blink(u, [0.95]), armL: { hand: [-275, -520], bend: -0.6, pose: 'open', ang: -2.4 } }, '#fff8ee');
    place3D('hero', 'hero', sc, -0.42, 3.45, 1.56, { exp: 'soft', yaw: 0.6, ...breath(t, 0), blink: blink(u, [0.3]) }, '#fff8ee');
    renderGL(sc, cam, 'daylight', {}, f);
    const kp = badgeScreen(KX, cam, 0.22); if (kp) drawScoreBadge(ctx, kp.x, kp.y + 4 * Math.sin(t * 3), 12, 1.10, { glow: 0.72 });
    return;
  }

  // 17. SCORE DROP: 12 -> 6 + SMUG + VALUEPOP (26.24 - 27.78)
  if (t < T.heroReact6) {
    const u = t - T.drop6, k = ramp(u, 0, 1.54), drop = ramp(u, 0.35, 1.05, 'io'), sc = SCENES.classroom.scene;
    SCENES.classroom.built.fan.rotation.y = t * 1.4;
    setSceneMood(SCENES.classroom, '#ff6870', lerp(3.4, 2.2, drop), lerp(0.65, 0.42, drop), '#3a1a42');
    const sx = kick(t, HIT_DROP6, 0.08, 9, 8), sy = kick(t, HIT_DROP6, 0.06, 10, 8);
    setCam(0.15 + sx, 1.42 + sy, lerp(1.55, 1.92, k), 0.25, 1.46, 3.55, 42);
    const KX = place3D('kabir', 'kabir', sc, 0.25, 3.55, 1.78, { exp: blendExp('smile', 'smug', drop), yaw: lerp(-0.18, 0.14, drop), tilt: lerp(0.03, -0.05, drop), ...breath(t, 4), blink: blink(u, [1.2]) }, drop > 0.4 ? '#ffd4dc' : '#fff8ee');
    renderGL(sc, cam, 'betrayal', { vig: 0.38, toneAmt: 0.16 * drop }, f);
    const val = drop < 0.25 ? 12 : drop < 0.5 ? 11 : drop < 0.72 ? 9 : drop < 0.9 ? 7 : 6;
    const bp = badgeScreen(KX, cam, 0.22), kh = headScreen(KX, cam);
    if (kh) rimGlow(ctx, kh.x, kh.y, kh.r, 0, '#ff6a5c', 0.55 * drop);
    if (bp) {
      drawScoreBadge(ctx, bp.x + kick(t, HIT_DROP6, 12, 14, 7), safeY(bp.y, 105), val, 1.38, { pulse: kick(t, HIT_DROP6, 1.4, 3, 5), glow: 0.92, rawY: true });
      if (t >= HIT_DROP6 - 0.1) valuePop(ctx, bp.x + 150, bp.y + 40, '-6', clamp((t - HIT_DROP6 + 0.1) / 0.9), { size: 62, col: '#ff4d61', rise: 72 });
    }
    drawFgVignette(ctx, -1, 115, '#180c2c', 0.38);
    return;
  }

  // 18. HERO REACT TO "6": PANIC + SHOCKBURST (27.78 - 29.52)
  if (t < T.bagEmpty) {
    const u = t - T.heroReact6, k = ramp(u, 0, 1.74), sc = SCENES.classroom.scene;
    setSceneMood(SCENES.classroom, '#ff6870', 2.0, 0.45, '#2b143c');
    setCam(0.32, 1.32, lerp(1.38, 1.65, k), 0.0, 1.28, 3.05, 40);
    const HX = place3D('hero', 'hero', sc, 0.0, 3.05, 1.56, { exp: blendExp('worried', 'panic', ramp(u, 0.1, 0.55)), yaw: 0.15, bob: Math.sin(t * 44) * 2.5 * ramp(u, 0.1, 0.4), ...breath(t, 0), blink: blink(u, [1.3]) }, '#e4d8ff');
    renderGL(sc, cam, 'betrayal', { vig: 0.42, toneAmt: 0.18 }, f);
    const hh = headScreen(HX, cam);
    if (hh) { headHalo(ctx, hh.x, hh.y, hh.r * 1.12, '#ff7a8a', 0.28); shockBurst(ctx, hh.x, hh.y, hh.r * 1.08, ramp(u, 0.06, 0.32, 'out'), t); sweatDrop(ctx, hh.x - hh.r * 0.95, hh.y - hh.r * 0.45, 1.0, t); }
    return;
  }

  // 19. LUNCH: REAL 3D EMPTY BAG INSERT (29.52 - 31.60)
  if (t < T.lunchCCTV) {
    const u = t - T.bagEmpty, k = ramp(u, 0, 2.0);
    const sc = SCENES.deskInsert.scene;
    setCam(lerp(-0.25, -0.05, k), lerp(2.15, 1.75, k), lerp(1.95, 1.55, k), 0, 0.25, 0, 42);
    renderGL(sc, cam, 'daylight', { vig: 0.28, bloom: 0.12 }, f);
    const pull = Math.sin(u * 4.5) * 18 * ramp(u, 0.1, 0.5);
    drawHand2(ctx, 640 - pull, 490, 160, 1140, '#f6c418', { pose: 'open', ang: -0.45, hs: 2.2, w0: 185 });
    drawHand2(ctx, 1280 + pull, 490, 1760, 1140, '#f6c418', { pose: 'open', ang: -2.7, hs: 2.2, w0: 185 });
    const qp = ramp(u, 0.35, 0.78, 'back');
    if (qp > 0.02) {
      ctx.save(); ctx.translate(1420, 390 + 6 * Math.sin(t * 3)); ctx.scale(qp, qp);
      ctx.setLineDash([16, 12]); ctx.strokeStyle = '#fff5dc'; ctx.lineWidth = 8; ctx.strokeRect(-75, -96, 150, 192); ctx.setLineDash([]);
      ctx.fillStyle = '#ffdf78'; ctx.font = '900 100px "DejaVu Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 4); ctx.restore();
    }
    return;
  }

  // 20. CCTV PEEK: REAL ELEVATED 3D CANTEEN (31.60 - 32.92)
  if (t < T.cornerLaugh) {
    const u = t - T.lunchCCTV, k = ramp(u, 0, 1.32), sc = SCENES.canteen.scene;
    setCam(-2.6, 2.75, 0.45, 0.65, 1.05, lerp(4.2, 4.5, k), 48);
    const j = Math.abs(Math.sin(t * 9)) * 10;
    place3D('meera', 'meera', sc, 1.45, 4.2, 1.50, { exp: 'smile', yaw: -0.6, bob: -j }, '#e4ecd8');
    place3D('rohan', 'rohan', sc, -0.25, 4.4, 1.50, { exp: 'smile', yaw: 0.7, bob: -j * 0.8 }, '#e4ecd8');
    const KX = place3D('kabir', 'kabir', sc, 0.55, 3.85, 1.78, { exp: { ...EXP.smile, mo: 0.65 }, yaw: -0.15, bob: -j * 0.6 }, '#e4ecd8');
    renderGL(sc, cam, 'daylight', { sat: 0.62, vig: 0.34, bloom: 0.05 }, f);
    const bp = badgeScreen(KX, cam, 0.24); if (bp) drawScoreBadge(ctx, bp.x, safeY(bp.y, 110), 6, 1.25, { glow: 0.85, rawY: true });
    drawCCTVOverlay(ctx, u, 'CAM 02 — CANTEEN');
    return;
  }

  // 21. CORRIDOR OTS: LAUGHING WITH NOTES (32.92 - 34.46)
  if (t < T.kabirPre) {
    const u = t - T.cornerLaugh, k = ramp(u, 0, 1.54), sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#ff8070', 2.8, 0.48, '#421936');
    setCam(lerp(-0.55, -0.32, k), 1.32, lerp(0.95, 1.45, k), 0.55, 1.32, 4.0, 42);
    const j = Math.abs(Math.sin(t * 9)) * 10;
    place3D('meera', 'meera', sc, 1.45, 4.55, 1.50, { exp: 'smile', yaw: -0.6, bob: -j, blink: blink(u, [0.9]) }, '#ffe0e0');
    place3D('rohan', 'rohan', sc, -0.18, 4.65, 1.50, { exp: 'smile', yaw: 0.7, bob: -j * 0.8, blink: blink(u, [0.4]) }, '#ffe0e0');
    const KX = place3D('kabir', 'kabir', sc, 0.62, 3.95, 1.78, { exp: { ...EXP.smile, mo: 0.55 + 0.25 * Math.sin(t * 10), mc: 0.8 }, yaw: -0.15, bob: -j * 0.6 }, '#ffe8e8');
    renderGL(sc, cam, 'betrayal', { vig: 0.4, toneAmt: 0.14 }, f);
    const kh = headScreen(KX, cam), bp = badgeScreen(KX, cam, 0.22);
    if (kh) { drawNotebook2D(ctx, kh.x - 125, kh.y + 72, 0.65, -0.22, { ink: 6 }); whisperWave(ctx, kh.x + 110, kh.y, 1, t, 0.75, '#ff8e9c'); }
    if (bp) drawScoreBadge(ctx, bp.x, bp.y + 4 * Math.sin(t * 3), 6, 1.15, { glow: 0.84 });
    // Soft blurred hero foreground shoulder (fast downsample bokeh!)
    octx.clearRect(0, 0, 640, 360); octx.save(); octx.translate(95, 470); octx.scale(0.65, 0.65);
    drawFigure(octx, 'hero', { yaw: PI - 0.5, bodyYaw: PI - 0.5 }, 0.72); octx.restore();
    fastBlurDraw(otsCanvas, bctx, 640, 360, 88);
    ctx.drawImage(blurCanvas, 0, 0, W, H);
    return;
  }

  // 22. MENACING BUILD BEFORE HIT (34.46 - 35.80)
  if (t < T.drop3Hit) {
    const u = t - T.kabirPre, k = ramp(u, 0, 1.34), sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#ff3a54', 3.0, 0.38, '#3a0818');
    setCam(0.18, 1.32, lerp(1.6, 2.0, k), 0.2, 1.48, 3.85, 40, -0.02);
    const KX = place3D('kabir', 'kabir', sc, 0.2, 3.85, 1.78, { exp: 'smug', yaw: -0.1, tilt: -0.04, ...breath(t, 4) }, '#ffccd4');
    renderGL(sc, cam, 'betrayal', { vig: 0.46, toneAmt: 0.22 + 0.08 * k }, f);
    const bp = badgeScreen(KX, cam, 0.24); if (bp) drawScoreBadge(ctx, bp.x, safeY(bp.y, 115), 6, lerp(1.28, 1.48, k), { pulse: 0.35 * Math.sin(t * 10), glow: 0.9, rawY: true });
    drawFgVignette(ctx, 1, 125, '#240510', 0.46);
    return;
  }

  // 23. CRIMINAL RED "3" HIT + IMPACT FLASH (35.80 - 37.08)
  if (t < T.silenceHero) {
    const hitK = ramp(t, HIT_DROP3 - 0.04, HIT_DROP3 + 0.12, 'out'), sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#ff2644', 3.4, 0.35, '#460818');
    const sx = kick(t, HIT_DROP3, 0.12, 14, 7), sy = kick(t, HIT_DROP3, 0.09, 12, 8);
    setCam(0.18 + sx, 1.32 + sy, lerp(2.0, 2.28, ramp(t, T.drop3Hit, 37.08)), 0.2, 1.48, 3.85, 40, -0.032);
    const KX = place3D('kabir', 'kabir', sc, 0.2, 3.85, 1.78, { exp: { ...EXP.smug, mo: 0.45 }, yaw: -0.1, bob: -Math.abs(Math.sin(t * 9)) * 7, tilt: -0.05 }, '#ffb8c4');
    renderGL(sc, cam, 'betrayal', { vig: 0.48, toneAmt: 0.22, bloom: 0.12 }, f);
    const bp = badgeScreen(KX, cam, 0.24), kh = headScreen(KX, cam);
    if (kh) rimGlow(ctx, kh.x, kh.y, kh.r, 0, '#ff687c', 0.78);
    if (bp) {
      const by = safeY(bp.y - 10 * hitK, 118);
      drawScoreBadge(ctx, bp.x, by, 3, lerp(1.48, 1.85, hitK), { pulse: kick(t, HIT_DROP3, 2.2, 4, 5), glow: 1.0, rawY: true });
      valuePop(ctx, bp.x + 150, by + 24, '-3', clamp((t - HIT_DROP3) / 1.05), { size: 64, col: '#ff5068', rise: 68 });
      if (t >= HIT_DROP3 && t < HIT_DROP3 + 0.42) speedLines(ctx, bp.x, by, t, { n: 38, rIn: 140, col: '#ff5e78', a: 0.65 * (1 - (t - HIT_DROP3) / 0.42) });
    }
    if (t >= HIT_DROP3 && t < HIT_DROP3 + 0.12) impactFlash(ctx, 0.38 * (1 - (t - HIT_DROP3) / 0.12), '#ffccd6', true);
    return;
  }

  // 24. TOTAL SILENCE CU: DEADPAN -> SAD (37.08 - 38.35)
  if (t < T.silenceWide) {
    const u = t - T.silenceHero, k = ramp(u, 0, 1.27), sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#6c88d8', 1.4, 0.45, '#12184a'); animateDust(SCENES.corridor.built.dust, t, 0.08);
    setCam(0.0, 1.26, lerp(1.25, 1.5, k), 0.0, 1.28, 2.75, 38);
    const HX = place3D('hero', 'hero', sc, 0.0, 2.75, 1.56, { exp: blendExp('deadpan', 'sad', ramp(u, 0.25, 1.0)), pitch: lerp(0.0, -0.14, k), ...breath(t, 0, 0.4), blink: blink(u, [0.7]), lookY: 0.35 }, '#b8c8ff');
    renderGL(sc, cam, 'silence', {}, f);
    const hh = headScreen(HX, cam); if (hh) { headHalo(ctx, hh.x, hh.y, hh.r * 1.15, '#9bb8ff', 0.4); rimGlow(ctx, hh.x, hh.y, hh.r, 0, '#96b4ff', 0.45); }
    return;
  }

  // 25. LONELY WIDE CORRIDOR SILENCE (38.35 - 39.84)
  if (t < T.turnVoice) {
    const u = t - T.silenceWide, k = ramp(u, 0, 1.49), sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#6c88d8', 1.4, 0.42, '#101644'); animateDust(SCENES.corridor.built.dust, t, 0.06);
    setCam(0.0, 1.26, lerp(0.0, 0.4, k), 0.0, 1.15, 4.2, 46);
    place3D('dev', 'dev', sc, -1.18, 5.6, 1.50, { exp: 'neutral', yaw: 2.6, bodyYaw: 2.6 }, '#5e6ca8');
    place3D('meera', 'meera', sc, 1.25, 5.3, 1.50, { exp: 'neutral', yaw: -2.6, bodyYaw: -2.6 }, '#5e6ca8');
    const HX = place3D('hero', 'hero', sc, 0.0, 3.1, 1.56, { exp: 'sad', pitch: -0.18, ...breath(t, 0, 0.35) }, '#b8c8ff');
    renderGL(sc, cam, 'silence', {}, f);
    const hh = headScreen(HX, cam); if (hh) headHalo(ctx, hh.x, hh.y, hh.r * 1.18, '#9bb8ff', 0.35);
    return;
  }

  // 26. TURN TO VOICE: WARM LIGHT BREAKS SILENCE (39.84 - 41.48)
  if (t < T.notesOffer) {
    const u = t - T.turnVoice, turn = ramp(u, 0.25, 1.25, 'io'), sc = SCENES.corridor.scene;
    setSceneMood(SCENES.corridor, '#ffe4a8', lerp(1.4, 3.8, turn), lerp(0.45, 0.65, turn), turn > 0.5 ? '#d6ceb8' : '#2a2e5c');
    setCam(-0.18, 1.28, lerp(0.95, 1.32, ramp(u, 0, 1.6)), lerp(0.05, 0.32, turn), 1.26, 3.2, 42);
    place3D('zoya', 'zoya', sc, 0.92, 3.65, 1.50, { exp: 'soft', yaw: -0.35, blink: blink(u, [1.1]), ...breath(t, 7) }, '#fff6e4');
    const HX = place3D('hero', 'hero', sc, -0.25, 2.55, 1.56, { exp: blendExp('sad', 'neutral', turn), yaw: lerp(0.1, -0.82, turn), pitch: lerp(-0.12, 0.04, turn), ...breath(t, 0), blink: blink(u, [0.45]) }, '#fff6e4');
    renderGL(sc, cam, turn > 0.4 ? 'kindness' : 'silence', { vig: lerp(0.44, 0.24, turn) }, f);
    const hh = headScreen(HX, cam); if (hh) rimGlow(ctx, hh.x, hh.y, hh.r, 1, '#ffe4a8', 0.58 * turn);
    return;
  }

  // 27. CLEAN RADIAL VOID INSERT: NOTES HAND-OFF (41.48 - 42.82)
  if (t < T.zoyaCU) {
    const u = t - T.notesOffer, k = ramp(u, 0, 1.15, 'out');
    const g = ctx.createRadialGradient(W * 0.5, H * 0.48, 80, W * 0.5, H * 0.5, W * 0.68);
    g.addColorStop(0, '#fff0d4'); g.addColorStop(1, '#c99e72'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); const z = lerp(1.0, 1.08, ramp(u, 0, 1.35)); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    const nx = lerp(1380, 980, k), ny = lerp(520, 500, k);
    drawHand2(ctx, nx + 145, ny + 45, 2020, 780, '#247c70', { pose: 'open', ang: 2.9, hs: 2.4, w0: 205 });
    drawNotebook2D(ctx, nx, ny, 2.05, lerp(0.18, -0.06, k), { col: '#329684', spine: '#1f6458', ink: 11 });
    drawHand2(ctx, lerp(260, 755, ramp(u, 0.25, 1.1, 'out')), ny + 80, -100, 920, '#f6c418', { pose: 'open', ang: -0.1, hs: 2.4, w0: 205 });
    ctx.restore();
    return;
  }

  // 28. ZOYA CU: QUIET GIRL (42.82 - 44.20)
  if (t < T.heroWarmCU) {
    const u = t - T.zoyaCU, k = ramp(u, 0, 1.38), sc = SCENES.classroom.scene;
    SCENES.classroom.built.fan.rotation.y = t * 1.1; setSceneMood(SCENES.classroom, '#ffeaad', 3.8, 0.68, '#e8e6d2');
    setCam(0.08, 1.32, lerp(1.38, 1.66, k), 0.06, 1.28, 3.2, 40);
    const ZX = place3D('zoya', 'zoya', sc, 0.06, 3.2, 1.50, { exp: blendExp('neutral', 'soft', ramp(u, 0.15, 0.8)), yaw: lerp(-0.18, 0.06, ramp(u, 0.15, 0.9)), tilt: 0.06 * ramp(u, 0.25, 0.9), blush: 0.5 * ramp(u, 0.3, 1.0), ...breath(t, 7), blink: blink(u, [0.75]), armL: { hand: [-75, -395], bend: 0.45, pose: 'grip' }, armR: { hand: [75, -395], bend: -0.45, pose: 'grip' } }, '#fff8ee');
    renderGL(sc, cam, 'kindness', {}, f);
    const zh = headScreen(ZX, cam); if (zh) { rimGlow(ctx, zh.x, zh.y, zh.r, -1, '#fff2c8', 0.56); sparkleBurst(ctx, zh.x + zh.r * 1.15, zh.y - zh.r * 0.6, 58, 0.95, u); }
    return;
  }

  // 29. HERO SHY RELIEF CU (44.20 - 45.34)
  if (t < T.zoyaGlow) {
    const u = t - T.heroWarmCU, k = ramp(u, 0, 1.14), sc = SCENES.classroom.scene;
    SCENES.classroom.built.fan.rotation.y = t * 1.1; setSceneMood(SCENES.classroom, '#ffeaad', 3.8, 0.68, '#e8e6d2');
    setCam(-0.34, 1.32, lerp(1.32, 1.56, k), 0.0, 1.28, 3.1, 40);
    const HX = place3D('hero', 'hero', sc, 0.0, 3.1, 1.56, { exp: blendExp('sad', 'embarrassed', ramp(u, 0.08, 0.55)), blush: 0.42, yaw: 0.2, tilt: 0.04, ...breath(t, 0), blink: blink(u, [0.55]) }, '#fff8ee');
    renderGL(sc, cam, 'kindness', {}, f);
    const hh = headScreen(HX, cam); if (hh) { rimGlow(ctx, hh.x, hh.y, hh.r, 1, '#fff2c8', 0.55); sweatDrop(ctx, hh.x - hh.r * 0.92, hh.y - hh.r * 0.45, 0.72, t); }
    return;
  }

  // 30. ZOYA GLOW BUILD (45.34 - 47.02)
  if (t < T.zoya96) {
    const u = t - T.zoyaGlow, k = ramp(u, 0, 1.68), sc = SCENES.classroom.scene;
    SCENES.classroom.built.fan.rotation.y = t * 1.1; setSceneMood(SCENES.classroom, '#d8ffe8', 3.8, 0.68, '#d8eee2');
    setCam(0.28, lerp(1.26, 1.40, k), lerp(1.38, 1.68, k), 0.0, lerp(1.28, 1.42, k), 3.35, 42);
    const ZX = place3D('zoya', 'zoya', sc, 0.0, 3.35, 1.50, { exp: 'soft', yaw: 0.04, blush: 0.55, tilt: 0.05, ...breath(t, 7), blink: blink(u, [0.9]) }, '#f2fff6');
    renderGL(sc, cam, 'kindness', { bloom: 0.11 }, f);
    const bp = badgeScreen(ZX, cam, 0.22), zh = headScreen(ZX, cam);
    if (zh) rimGlow(ctx, zh.x, zh.y, zh.r, 0, '#96ffce', 0.48 * k);
    if (bp) sparkleBurst(ctx, bp.x, bp.y, 82 * k, k, t);
    return;
  }

  // 31. ZOYA "96" REVEAL (47.02 - 48.80)
  if (t < T.bathWalk) {
    const u = t - T.zoya96, pop = ramp(u, 0.04, 0.42, 'back'), sc = SCENES.classroom.scene;
    SCENES.classroom.built.fan.rotation.y = t * 1.1; setSceneMood(SCENES.classroom, '#c8ffdc', 3.8, 0.68, '#d4f0e0');
    setCam(-0.04, 1.38, lerp(1.55, 1.78, ramp(u, 0, 1.75)), 0.04, 1.40, 3.35, 40);
    const ZX = place3D('zoya', 'zoya', sc, 0.05, 3.35, 1.50, { exp: blendExp('soft', 'smile', ramp(u, 0.15, 0.65)), yaw: 0.02, blush: 0.65, tilt: 0.06, ...breath(t, 7), blink: blink(u, [1.1]) }, '#ecfff4');
    renderGL(sc, cam, 'kindness', { bloom: 0.12 }, f);
    const bp = badgeScreen(ZX, cam, 0.22), zh = headScreen(ZX, cam);
    if (zh) rimGlow(ctx, zh.x, zh.y, zh.r, 0, '#b8ffe0', 0.62);
    if (bp) { drawScoreBadge(ctx, bp.x, safeY(bp.y + 4 * Math.sin(t * 2.8), 112), 96, 1.38 * Math.max(0.01, pop), { pulse: kick(u, 0.12, 1.0, 2.8, 4.5), glow: 0.98, rawY: true }); sparkleBurst(ctx, bp.x + 145, bp.y - 16, 62, 1, u); }
    return;
  }

  // 32. REAL 3D BATHROOM WALK-IN (48.80 - 50.90)
  if (t < T.mirrorWide) {
    const u = t - T.bathWalk, k = ramp(u, 0, 2.1), sc = SCENES.bathroom.scene;
    const hx = lerp(-1.18, 0.0, ramp(u, 0, 1.85, 'io')), stop = ramp(u, 1.65, 2.0);
    renderBathroomMirror(t, u, { fog: 0.44, wipe: 0.0, flicker: true, hx, hz: 2.55, reflPose: { exp: 'deadpan', yaw: lerp(-0.55, 0.0, stop), bodyYaw: lerp(-0.5, 0.0, stop) } });
    setCam(lerp(-0.68, -0.22, k), 1.32, lerp(0.15, 0.68, k), 0.0, 1.38, 3.4, 48);
    const w = walkSide((hx + 1.18) * 180, 1, 160);
    const HX = place3D('hero', 'hero', sc, hx, 2.65, 1.56, {
      exp: 'deadpan', yaw: lerp(1.15, PI, stop), bodyYaw: lerp(1.2, PI, stop),
      bob: w.bob * (1 - stop), lean: w.lean * (1 - stop),
      legL: { foot: [lerp(w.legL.foot[0], -42, stop), w.legL.foot[1] * (1 - stop)], rot: w.legL.rot * (1 - stop) },
      legR: { foot: [lerp(w.legR.foot[0], 42, stop), w.legR.foot[1] * (1 - stop)], rot: w.legR.rot * (1 - stop) },
    }, '#b8d0ff');
    renderGL(sc, cam, 'night', { vig: 0.42 }, f);
    const hh = headScreen(HX, cam); if (hh) headHalo(ctx, hh.x, hh.y, hh.r * 1.15, '#a8c8ff', 0.28);
    glassStreaks(ctx, 14, 0.05);
    return;
  }

  // 33. 3D BATHROOM OTS INTO LIVE MIRROR (50.90 - 53.24)
  if (t < T.lookUp) {
    const u = t - T.mirrorWide, k = ramp(u, 0, 2.34), sc = SCENES.bathroom.scene;
    renderBathroomMirror(t, u, { fog: 0.44, wipe: 0.0, flicker: true, hx: 0.0, hz: 2.55, mfov: 44, mcy: 1.56, mty: 1.40, reflPose: { exp: 'deadpan', yaw: 0.06, pitch: -0.06, ...breath(t, 0, 0.8), blink: blink(u, [1.25]) } });
    setCam(lerp(0.62, 0.48, k), 1.58, lerp(1.05, 1.42, k), -0.05, 1.68, 4.04, 42);
    renderGL(sc, cam, 'night', { vig: 0.42 }, f);
    // Soft blurred hero foreground back silhouette on far right edge (fast downsample bokeh!)
    octx.clearRect(0, 0, 640, 360); octx.save(); octx.translate(585, 515); octx.scale(0.66, 0.66);
    drawFigure(octx, 'hero', { yaw: PI - 0.35, bodyYaw: PI - 0.35, ...breath(t, 0, 0.7) }, 0.72); octx.restore();
    fastBlurDraw(otsCanvas, bctx, 640, 360, 84);
    ctx.save(); ctx.globalAlpha = 0.88; ctx.drawImage(blurCanvas, 0, 0, W, H); ctx.restore();
    glassStreaks(ctx, 14, 0.05);
    return;
  }

  // 34. MIRROR CU: SLOWLY LOOKING UP (53.24 - 55.58)
  if (t < T.aboveHead) {
    const u = t - T.lookUp, k = ramp(u, 0.25, 2.0, 'io'), sc = SCENES.bathroom.scene;
    renderBathroomMirror(t, u, { fog: 0.44, wipe: 0.14 * k, flicker: true, glow: 0.45 * k, glowCol: '#ffba49', hx: 0.0, hz: 2.55, mfov: 44, mcy: 1.56, mty: 1.42, reflPose: { exp: blendExp('deadpan', 'worried', k), pitch: lerp(-0.18, 0.28, k), lookY: lerp(0.4, -0.78, k), ...breath(t, 0, 0.6), blink: blink(u, [0.55]) }, reflTint: '#eef2ff' });
    setCam(0.06, 1.66, lerp(1.88, 2.25, ramp(u, 0, 2.34)), 0.0, lerp(1.72, 1.82, k), 4.04, 38);
    renderGL(sc, cam, 'night', { vig: 0.42 }, f);
    drawFgVignette(ctx, 1, 110, '#090c20', 0.42);
    return;
  }

  // 35. HAND WIPES CONDENSATION FOG + FLICKERING "??" (55.58 - 57.92)
  if (t < T.reveal41) {
    const u = t - T.aboveHead, k = ramp(u, 0, 2.34), wipe = ramp(u, 0.2, 1.35, 'io'), sc = SCENES.bathroom.scene;
    const flick = 0.5 + 0.5 * Math.sin(t * 18) * Math.cos(t * 7);
    renderBathroomMirror(t, u, {
      fog: 0.52, wipe, flicker: true, glow: 0.65 + 0.4 * wipe, glowCol: '#ffba49', hx: 0.0, hz: 2.55, mfov: 48, mcy: 1.58, mty: 1.48,
      reflPose: { exp: 'worried', pitch: 0.32, lookY: -0.9, ...breath(t, 0, 0.65), blink: blink(u, [0.85]) }, reflTint: '#fff2d8',
      badgeText: u > 0.35 ? (u > 1.5 ? '??' : '?') : '',
      badgePal: { fill: '#3a2414', edge: '#ffba49', glow: '255,186,73', txt: '#ffeac0' },
      badgeAlpha: u > 0.35 ? ramp(u, 0.35, 1.4) * (0.45 + 0.5 * flick) : 0, badgeScale: 0.42, badgeDY: 0.04,
    });
    setCam(0.02, 1.70, lerp(2.22, 2.48, k), 0.0, lerp(1.76, 1.84, k), 4.04, 36);
    renderGL(sc, cam, 'night', { bloom: 0.12, vig: 0.44 }, f);
    if (u > 0.15 && u < 1.55) {
      const wp = ramp(u, 0.15, 1.35, 'io'), wx = lerp(760, 1220, wp), wy = lerp(330, 265, Math.sin(wp * PI));
      ctx.save(); ctx.globalAlpha = 0.62 * Math.sin(clamp((u - 0.15) / 1.4) * PI);
      drawHand2(ctx, wx, wy, 1780, 1220, '#f6c418', { pose: 'open', ang: -1.15, hs: 1.9, w0: 145 }); ctx.restore();
    }
    glassStreaks(ctx, 16, 0.05);
    return;
  }

  // 36. HARD REVEAL: AMBER "41" IN MIRROR + FLASH (57.92 - 59.26)
  if (t < T.endMirror) {
    const k = ramp(t, HIT_41 - 0.04, HIT_41 + 0.14, 'out'), rec = ramp(t, HIT_41, HIT_41 + 0.22, 'out'), sc = SCENES.bathroom.scene;
    renderBathroomMirror(t, t - T.reveal41, {
      fog: 0.34, wipe: 0.92, flicker: false, glow: 0.95, glowCol: '#ffba49', hx: 0.0, hz: 2.55, mfov: 48, mcy: 1.58, mty: 1.48,
      reflPose: { exp: blendExp('worried', 'shock', rec), pitch: 0.24, lookY: -0.7, bob: kick(t, HIT_41, 6, 4, 7) }, reflTint: '#fff0d0',
      badgeText: '41', badgeScale: lerp(0.38, 0.56, k), badgeAlpha: 1.0, badgeDY: 0.05,
    });
    const sx = kick(t, HIT_41, 0.06, 13, 8), sy = kick(t, HIT_41, 0.045, 11, 8);
    setCam(0.02 + sx, 1.70 + sy, 2.48, 0.0, 1.82, 4.04, 36);
    renderGL(sc, cam, 'night', { bloom: 0.14, toneCol: '#482458', toneAmt: 0.14, vig: 0.44 }, f);
    if (t >= HIT_41 && t < HIT_41 + 0.13) impactFlash(ctx, 0.36 * (1 - (t - HIT_41) / 0.13), '#ffefd0', false);
    return;
  }

  // 37. FINAL PULLBACK: SHOCK -> DEADPAN ACCEPTANCE (59.26 - 61.90)
  {
    const u = t - T.endMirror, k = ramp(u, 0, 2.64, 'io'), sc = SCENES.bathroom.scene;
    renderBathroomMirror(t, u, {
      fog: 0.40, wipe: 0.88, lamp: lerp(7.8, 4.2, k), glow: lerp(0.85, 0.45, k), glowCol: '#ffba49', hx: 0.0, hz: 2.55, mfov: 48, mcy: 1.58, mty: 1.48,
      reflPose: { exp: blendExp('shock', 'deadpan', ramp(u, 0.25, 1.35)), pitch: lerp(0.18, -0.04, ramp(u, 0.3, 1.6)), lookY: lerp(-0.55, 0.0, ramp(u, 0.3, 1.4)), ...breath(t, 0, 0.6), blink: blink(u, [1.7]) }, reflTint: '#e8e4ff',
      badgeText: '41', badgeScale: 0.48, badgeAlpha: lerp(1.0, 0.82, k), badgeDY: 0.05 + Math.sin(t * 2.0) * 0.015,
    });
    setCam(lerp(0.02, 0.32, k), lerp(1.70, 1.58, k), lerp(2.45, 1.38, k), 0.0, lerp(1.82, 1.68, k), 4.04, lerp(36, 42, k));
    renderGL(sc, cam, 'night', { vig: 0.54, toneCol: '#0e0a2c', toneAmt: 0.14 + 0.14 * k }, f);
    glassStreaks(ctx, 14, 0.05);
    drawFgVignette(ctx, 1, 145, '#080b1f', 0.52);
  }
}

async function init() {
  try {
    const res = await fetch('/projects/secret_score/env.json');
    envData = await res.json();

    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.setSize(GL_W, GL_H, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 0.96;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    SCENES.corridor = makeSceneBundle(buildCorridor, 'daylight', '#ffd9ba', 28, 72, pmrem);
    SCENES.kitchen = makeSceneBundle(buildKitchen, 'morning', '#ffdca8', 24, 62, pmrem);
    SCENES.classroom = makeSceneBundle(buildClassroom, 'daylight', '#f2dec0', 26, 68, pmrem);
    SCENES.canteen = makeSceneBundle(buildCanteen, 'daylight', '#dfd0be', 28, 70, pmrem);
    SCENES.bathroom = makeSceneBundle(buildBathroom, 'night', '#0c142a', 14, 38, pmrem, true);
    SCENES.void = makeSceneBundle(buildVoid, 'night', '#101644', 22, 54, pmrem);
    SCENES.deskInsert = makeSceneBundle(buildDeskInsert, 'daylight', null, 10, 30, pmrem);

    // Mirror secondary camera (aspect matched to mirror plane 1.78 / 1.18)
    mirrorCam = new THREE.PerspectiveCamera(46, 1.78 / 1.18, 0.1, 20);
    mirrorBadgeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
    mirrorBadgeSprite.renderOrder = 5; mirrorBadgeSprite.visible = false;
    SCENES.bathroom.scene.add(mirrorBadgeSprite);

    cam = new THREE.PerspectiveCamera(44, W / H, 0.1, 80);
    window.__sceneRT = new THREE.WebGLRenderTarget(GL_W, GL_H, {
      type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
    });
    window.__sceneRT.depthTexture = new THREE.DepthTexture(GL_W, GL_H);
    window.__sceneRT.depthTexture.type = THREE.UnsignedIntType;
    composer = new EffectComposer(renderer);
    composer.setSize(GL_W, GL_H);
    composer.addPass(new TexturePass(window.__sceneRT.texture));
    if (qs.get('bloom') === '1') {
      bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.max(1, GL_W >> 1), Math.max(1, GL_H >> 1)), 0.06, 0.30, 0.94);
      composer.addPass(bloomPass);
    }
    composer.addPass(new OutputPass());
    gradePass = new ShaderPass(FilmicDoFGradeShader);
    composer.addPass(gradePass);

    window.DURATION = DUR;
    window.FPS = FPS;
    window.renderFrame = renderShot;
    window.runValidation = () => {
      const issues = [];
      for (const ts of Object.values(T)) {
        renderShot(Math.round(ts * FPS));
        issues.push(...validateSceneState({ shot: `t=${ts}`, cam, actors: ACTORS, renderer }));
      }
      return formatReport(issues);
    };
    window.frameDataURL = (f, fmt = 'image/jpeg', q = 0.94) => {
      renderShot(f);
      return outCanvas.toDataURL(fmt, q);
    };
    renderShot(18);
    window.__READY = true;
  } catch (err) {
    window.__ERR = String(err && err.stack ? err.stack : err);
    console.error(err);
  }
}

init();
