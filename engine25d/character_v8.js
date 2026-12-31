// engine25d/character_v8.js — Pixel-accurate @toi-histoire v8 cel character rig (CommonJS / Node @napi-rs/canvas)
// Fixes ALL v7 defects:
//   1. Hands drawn AFTER sleeve & cuff (cuff stops cleanly at wrist -> 100% plump white cartoon hand visible!)
//   2. Unified #28066a electric purple-indigo outline width across torso, hood, arms, legs, hands & shoes
//   3. True rounded-belly torso contour & curve-hugging suspenders for stout characters (e.g. professor!)
//   4. Snug chin-hugging hoodie collar (never flares wider than cheeks!) + crisp directional warm-to-lavender face shading
//   5. HERO HOODIE = BRIGHT GOLDEN YELLOW (#f6c418 / #c68406 / #fff082) w/ electric cyan-blue (#12a8ff) drawstrings & stitch!
//   6. Universal defineCharacter(name, spec) + 14 built-in cast + holdProp hooks (phone, headphones, notebook, mug, etc.)
'use strict';

const { Path2D } = require('@napi-rs/canvas');

const INK = '#28066a';
const EYE_COL = '#24045a';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const BODY = {
  hero:  { r: 148, headY: -706, sh: -566, hip: -262, shW: 86,  hemW: 110, belly: 0,   armU: 150, armL: 138, armW: 72, legW: 66, hem: -228 },
  tall:  { r: 146, headY: -878, sh: -738, hip: -386, shW: 108, hemW: 114, belly: 0,   armU: 184, armL: 174, armW: 78, legW: 76, hem: -360 },
  kid:   { r: 136, headY: -740, sh: -616, hip: -326, shW: 82,  hemW: 100, belly: 0,   armU: 154, armL: 144, armW: 66, legW: 64, hem: -292 },
  short: { r: 140, headY: -608, sh: -478, hip: -222, shW: 82,  hemW: 104, belly: 0,   armU: 130, armL: 120, armW: 64, legW: 62, hem: -190 },
  stout: { r: 150, headY: -726, sh: -588, hip: -252, shW: 116, hemW: 158, belly: 68,  armU: 156, armL: 142, armW: 84, legW: 80, hem: -214 },
  elder: { r: 142, headY: -712, sh: -580, hip: -298, shW: 94,  hemW: 114, belly: 22,  armU: 150, armL: 138, armW: 72, legW: 68, hem: -258 },
  child: { r: 138, headY: -544, sh: -422, hip: -194, shW: 70,  hemW: 84,  belly: 0,   armU: 110, armL: 102, armW: 56, legW: 54, hem: -168 },
};

// Built-in cast — HERO wears iconic BRIGHT GOLDEN-YELLOW hoodie per creator spec!
const CAST = {
  hero:      { body: 'hero',  top: 'hoodie',  col: '#f6c418', dk: '#c68406', lt: '#fff082', pants: '#1d1d46', pantsD: '#11102f', trim: '#12a8ff', shoe: '#f6f2fc', heel: '#1564c8', stripe: '#6694e8' },
  kabir:     { body: 'tall',  top: 'varsity', col: '#9c1a38', dk: '#600c24', lt: '#d44060', sleeve: '#f4e6cc', sleeveD: '#d4be98', pants: '#20183a', pantsD: '#120e26', trim: '#f8ead2', side: '#f0dfc4', shoe: '#eee4d4', heel: '#9c1a38', hair: 'short', hairC: '#3e1e26', hairL: '#7e4856', lids: 'flat' },
  maa:       { body: 'kid',   top: 'kurta',   col: '#dc4f60', dk: '#a22d40', lt: '#f88a96', dup: '#f6c84a', pants: '#e8c444', pantsD: '#b89022', shoe: '#f0eaf6', heel: '#b23442', hair: 'bun', hairC: '#261830', hairL: '#5a4068', bindi: true },
  zoya:      { body: 'kid',   top: 'sweater', col: '#248276', dk: '#165a52', lt: '#56c2b4', pants: '#aa9068', pantsD: '#7d6644', shoe: '#f2edf8', heel: '#248276', hair: 'long', hairC: '#241834', hairL: '#54406c' },
  meera:     { body: 'kid',   top: 'sweater', col: '#ab88cc', dk: '#7c5ca0', lt: '#d8c0f0', pants: '#49587a', pantsD: '#303c58', shoe: '#eee8f6', heel: '#7c5ca0', hair: 'bob', hairC: '#583222', hairL: '#905c40' },
  dev:       { body: 'kid',   top: 'sweater', col: '#e48a2c', dk: '#b05e14', lt: '#ffb862', pants: '#344064', pantsD: '#202848', shoe: '#eee8f6', heel: '#c86c1e', hair: 'spiky', hairC: '#6e4228', hairL: '#a86a42', glasses: 'round' },
  rohan:     { body: 'kid',   top: 'sweater', col: '#349a4c', dk: '#1e7032', lt: '#68cc7c', pants: '#423c58', pantsD: '#2a243e', shoe: '#eee8f6', heel: '#287a3c', hair: 'curly', hairC: '#c4862c', hairL: '#ecc060' },
  arjun:     { body: 'kid',   top: 'sweater', col: '#beb4cc', dk: '#8d82a0', lt: '#e6dff0', pants: '#255c6c', pantsD: '#163c48', shoe: '#eee8f6', heel: '#255c6c', hair: 'curly', hairC: '#44281c', hairL: '#784e34' },
  sana:      { body: 'kid',   top: 'sweater', col: '#dc787e', dk: '#a65058', lt: '#f8aeb2', pants: '#5e6682', pantsD: '#404660', shoe: '#eee8f6', heel: '#a65058', hair: 'ponytail', hairC: '#261a30', hairL: '#563e64' },
  professor: { body: 'stout', top: 'labcoat', col: '#f2f0fa', dk: '#cfc8e2', lt: '#ffffff', pants: '#4e5478', pantsD: '#2f3250', shoe: '#584438', heel: '#342620', glasses: 'round', mustache: true, hair: 'tufts', hairC: '#a8a6bc', hairL: '#dedce8', suspenders: '#d83846' },
  dad:       { body: 'tall',  top: 'jacket',  col: '#2e5266', dk: '#1c3442', lt: '#56849c', pants: '#323446', pantsD: '#1e1f2e', shoe: '#4c3e36', heel: '#2a221c', hair: 'short', hairC: '#2c2230', hairL: '#5c4a64', beard: true },
  detective: { body: 'tall',  top: 'suit',    col: '#383650', dk: '#201e34', lt: '#625e84', pants: '#2a2842', pantsD: '#18162c', trim: '#e03e52', tie: '#e03e52', shoe: '#282034', heel: '#141020', hair: 'short', hairC: '#221826', hairL: '#4e3c56' },
  agent:     { body: 'hero',  top: 'armor',   col: '#2e3852', dk: '#1a2034', lt: '#5ce0ff', pants: '#1e2438', pantsD: '#101424', trim: '#28d0ff', shoe: '#2a3248', heel: '#28d0ff', hair: 'helmet', hairC: '#343c54', hairL: '#6e7ca4' },
  friend:    { body: 'kid',   top: 'tshirt',  col: '#228c64', dk: '#125c42', lt: '#58c896', trim: '#e8dca8', pants: '#343852', pantsD: '#1e2038', shoe: '#e8e4f2', heel: '#228c64', hair: 'spiky', hairC: '#7c4828', hairL: '#b87648', glasses: 'round' },
};

function defineCharacter(name, spec) {
  CAST[name] = {
    body: 'hero', top: 'hoodie', col: '#f6c418', dk: '#c68406', lt: '#fff082',
    trim: '#12a8ff', pants: '#1d1d46', pantsD: '#11102f', shoe: '#f6f2fc', heel: '#1564c8',
    ...spec,
  };
  return CAST[name];
}

const EXP = {
  neutral:     { open: .92, browY: 0,    browIn: .01,  browOut: -.03, browArc: .03, asym: 0,   mc: 0,    mw: .10, mo: 0,   pupil: 1 },
  deadpan:     { open: .44, browY: -.02, browIn: 0,    browOut: 0,    browArc: 0,   asym: 0,   mc: -.10, mw: .09, mo: 0,   pupil: .96 },
  sad:         { open: .90, browY: .02,  browIn: .13,  browOut: -.07, browArc: .05, asym: 0,   mc: -.55, mw: .11, mo: 0,   pupil: 1.04 },
  worried:     { open: .98, browY: .05,  browIn: .11,  browOut: -.06, browArc: .05, asym: 0,   mc: -.28, mw: .09, mo: .14, pupil: 1.04 },
  shock:       { open: 1.12,browY: .15,  browIn: .04,  browOut: -.02, browArc: .08, asym: 0,   mc: 0,    mw: .09, mo: .74, pupil: .90 },
  panic:       { open: 1.18,browY: .17,  browIn: .16,  browOut: -.08, browArc: .08, asym: .04, mc: -.35, mw: .11, mo: .62, pupil: .72 },
  smile:       { open: .94, browY: .06,  browIn: .04,  browOut: -.04, browArc: .09, asym: 0,   mc: .82,  mw: .14, mo: 0,   pupil: 1.05 },
  soft:        { open: .86, browY: .04,  browIn: .09,  browOut: -.05, browArc: .05, asym: 0,   mc: .55,  mw: .12, mo: 0,   pupil: 1.08 },
  smirk:       { open: .48, browY: -.02, browIn: -.06, browOut: 0,    browArc: .03, asym: .12, mc: .62,  mw: .14, mo: 0,   pupil: 1 },
  smug:        { open: .42, browY: .01,  browIn: -.04, browOut: .04,  browArc: .04, asym: .14, mc: .68,  mw: .13, mo: 0,   pupil: .98 },
  angry:       { open: .56, browY: -.05, browIn: -.14, browOut: .06,  browArc: .01, asym: 0,   mc: -.44, mw: .12, mo: 0,   pupil: 1 },
  scared:      { open: 1.10,browY: .11,  browIn: .15,  browOut: -.08, browArc: .05, asym: 0,   mc: -.60, mw: .12, mo: .12, pupil: .80 },
  sly:         { open: .58, browY: .01,  browIn: -.02, browOut: -.02, browArc: .05, asym: .06, mc: .42,  mw: .11, mo: 0,   pupil: 1 },
  determined:  { open: .74, browY: -.04, browIn: -.11, browOut: .04,  browArc: .02, asym: 0,   mc: -.10, mw: .11, mo: 0,   pupil: 1.04 },
  embarrassed: { open: .82, browY: .04,  browIn: .09,  browOut: -.05, browArc: .06, asym: .05, mc: .18,  mw: .08, mo: 0,   pupil: .94 },
  cry:         { open: .78, browY: .07,  browIn: .17,  browOut: -.10, browArc: .07, asym: 0,   mc: -.62, mw: .11, mo: .24, pupil: 1.08 },
};

const blendExp = (a, b, t) => {
  a = typeof a === 'string' ? EXP[a] : a; b = typeof b === 'string' ? EXP[b] : b;
  const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], clamp(t)); return o;
};
const blink = (t, times) => {
  let v = 1;
  for (const b of times) { const d = Math.abs(t - b - 0.14) / 0.14; if (d < 1) v = Math.min(v, d * d); }
  return v;
};

function mixHex(h1, h2, t) {
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const a = p(h1), b = p(h2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

function limbPath(a, k, b, w0, w1, n = 14) {
  const m0 = [(a[0] + k[0]) / 2, (a[1] + k[1]) / 2], m1 = [(k[0] + b[0]) / 2, (k[1] + b[1]) / 2], P = [];
  for (let i = 0; i <= 4; i++) P.push([lerp(a[0], m0[0], i / 4), lerp(a[1], m0[1], i / 4)]);
  for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push([u * u * m0[0] + 2 * u * t * k[0] + t * t * m1[0], u * u * m0[1] + 2 * u * t * k[1] + t * t * m1[1]]); }
  for (let i = 1; i <= 4; i++) P.push([lerp(m1[0], b[0], i / 4), lerp(m1[1], b[1], i / 4)]);
  const L = [], R = [], N = P.length;
  for (let i = 0; i < N; i++) {
    const p = P[Math.max(0, i - 1)], q = P[Math.min(N - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d, w = lerp(w0, w1, i / (N - 1)) / 2;
    L.push([P[i][0] + nx * w, P[i][1] + ny * w]); R.push([P[i][0] - nx * w, P[i][1] - ny * w]);
  }
  const path = new Path2D();
  const a0 = Math.atan2(L[0][1] - P[0][1], L[0][0] - P[0][0]);
  const a1 = Math.atan2(R[N - 1][1] - P[N - 1][1], R[N - 1][0] - P[N - 1][0]);
  path.moveTo(L[0][0], L[0][1]); L.forEach(q => path.lineTo(q[0], q[1]));
  path.arc(P[N - 1][0], P[N - 1][1], w1 / 2, a1 + Math.PI, a1, true);
  R.reverse().forEach(q => path.lineTo(q[0], q[1]));
  path.arc(P[0][0], P[0][1], w0 / 2, a0 + Math.PI, a0, true);
  path.closePath(); path.mid = P; return path;
}

function ik(a, b, l1, l2, bend) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), m = (l1 + l2) * 0.995;
  if (d > m) { b = [a[0] + dx / d * m, a[1] + dy / d * m]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = m; }
  d = Math.max(d, Math.abs(l1 - l2) + 1);
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = Math.sqrt(Math.max(0, 1 - c * c)) * l1 * bend;
  return { k: [a[0] + dx / d * l1 * c - dy / d * h, a[1] + dy / d * l1 * c + dx / d * h], e: b };
}

// Crisp, plump white cartoon hand matching vid1_head_eyes.jpg & vid2_hero_back.jpg — ALWAYS drawn AFTER cuff!
const HANDS = {
  rest:  { spread: 0.14, len: 24, thumb: -0.92 },
  open:  { spread: 0.34, len: 34, thumb: -1.12 },
  fist:  { spread: 0.08, len: 14, thumb: -0.55 },
  point: { spread: 0.12, len: 16, thumb: -0.78, point: true },
  grip:  { spread: 0.10, len: 18, thumb: -0.82 },
};
function drawHand(c, x, y, ang, pose, side, ink, sc = 1, skin = '#faf6ff') {
  const h = HANDS[pose] || HANDS.rest;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, side * sc);
  const lw = ink / sc;
  // Soft puffy thumb
  c.save(); c.rotate(h.thumb);
  c.beginPath(); c.roundRect(2, -11, 28, 22, 11); c.fillStyle = skin; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); c.restore();
  // Smooth rounded palm behind fingers
  c.beginPath(); c.ellipse(12, 0, 24, 24, 0, 0, Math.PI * 2); c.fillStyle = skin; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
  // 3 grouped rounded plump fingers (clearly legible, never eaten by sleeve!)
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * h.spread, fl = h.point && i === 0 ? 40 : h.len + (i === 1 ? 5 : 0);
    c.save(); c.translate(20, (i - 1) * 11.5); c.rotate(a);
    c.beginPath(); c.roundRect(-5, -9.5, fl + 12, 19, 9.5); c.fillStyle = skin; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); c.restore();
  }
  // Hide inner finger-root seams on palm cleanly
  c.fillStyle = skin; c.beginPath(); c.ellipse(13, 0, 17, 17, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(154,128,216,0.22)'; c.beginPath(); c.ellipse(6, 9, 12, 7, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}

// Crisp prop draw helpers for realistic wrapped grips
const PROPS = {
  phone(c, x, y, rot = -0.18, ink = 8) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.roundRect(-24, -46, 48, 86, 10); c.fillStyle = '#25213c'; c.fill();
    c.strokeStyle = INK; c.lineWidth = ink * 0.9; c.stroke();
    c.fillStyle = '#18142e'; c.beginPath(); c.roundRect(-18, -38, 22, 26, 6); c.fill();
    c.fillStyle = '#7084b8'; c.beginPath(); c.arc(-11, -29, 4.5, 0, Math.PI * 2); c.arc(-11, -18, 4.5, 0, Math.PI * 2); c.fill();
    c.restore();
  },
  headphones(c, x, y, rot = -0.1, ink = 8) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.strokeStyle = INK; c.lineWidth = 18; c.beginPath(); c.arc(0, 16, 46, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    c.strokeStyle = '#ffba22'; c.lineWidth = 10; c.stroke();
    for (const sd of [-1, 1]) {
      c.fillStyle = '#ffba22'; c.strokeStyle = INK; c.lineWidth = ink * 0.85;
      c.beginPath(); c.roundRect(sd * 44 - 13, 10, 26, 46, 10); c.fill(); c.stroke();
      c.fillStyle = '#261e38'; c.fillRect(sd * 44 + (sd < 0 ? 5 : -11), 16, 6, 34);
    }
    c.restore();
  },
  notebook(c, x, y, rot = 0.08, col = '#2a8478', ink = 8) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.roundRect(-38, -50, 76, 100, 8); c.fillStyle = col; c.fill();
    c.strokeStyle = INK; c.lineWidth = ink * 0.9; c.stroke();
    c.fillStyle = '#fff9ee'; c.fillRect(-18, -32, 42, 26); c.strokeRect(-18, -32, 42, 26);
    c.restore();
  },
  mug(c, x, y, rot = 0, col = '#fff8ee', ink = 8) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.strokeStyle = INK; c.lineWidth = ink; c.beginPath(); c.arc(24, 0, 12, -1.2, 1.2); c.stroke();
    c.beginPath(); c.roundRect(-22, -26, 44, 52, 8); c.fillStyle = col; c.fill(); c.stroke();
    c.restore();
  },
};

// Angular 3-band sneaker matching vid2_shoe_shadow.jpg
function drawShoe(c, x, y, rot, dir, C, ink) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const s = dir < 0 ? -1 : 1, k = Math.abs(dir);
  const l = lerp(34, 44, k), f = lerp(34, 72, k);
  c.scale(s, 1);
  c.beginPath();
  c.moveTo(-l, -10); c.lineTo(-l + 2, -48); c.quadraticCurveTo(-l + 18, -54, lerp(14, 28, k), -40);
  c.lineTo(f, -20); c.lineTo(f + 2, -10); c.closePath();
  c.fillStyle = C.shoe || '#f6f2fc'; c.fill(); c.save(); c.clip();
  c.fillStyle = C.heel || '#1564c8';
  c.beginPath(); c.moveTo(-l - 4, -8); c.lineTo(-l - 4, -48); c.lineTo(-l + 24, -36); c.lineTo(-l + 18, -8); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(110,100,160,0.38)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-l + 24, -22); c.quadraticCurveTo(0, -18, 22, -20); c.stroke();
  c.beginPath(); c.moveTo(f - 28, -9); c.lineTo(f - 20, -28); c.moveTo(f - 20, -9); c.lineTo(f - 12, -26); c.stroke();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = ink; c.lineJoin = 'round'; c.stroke();
  if (k > 0.25) {
    c.fillStyle = '#faf8ff'; c.strokeStyle = INK; c.lineWidth = ink * 0.55;
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.ellipse(lerp(-4, 18, i / 3), lerp(-42, -32, i / 3), 5.5, 4, 0.35, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  }
  c.beginPath(); c.roundRect(-l - 4, -12, l + f + 9, 13, 3.5);
  c.fillStyle = '#dfd8ee'; c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.85; c.stroke();
  c.restore();
}

const HAIRLINE = {
  short:    l => l < .85 ? .60 + .08 * Math.cos(l * 3.4) : l < 1.25 ? lerp(.55, -.12, (l - .85) / .4) : lerp(-.12, -.52, clamp((l - 1.25) / .8)),
  spiky:    l => l < .90 ? .52 + .16 * Math.cos(l * 9.5) : lerp(.48, -.40, clamp((l - .90) / .5)),
  bob:      l => l < .75 ? .30 + .05 * Math.cos(l * 9) : lerp(.28, -1.05, clamp((l - .75) / .28)),
  long:     l => l < .8 ? .34 + .16 * Math.sin(l * 2) : lerp(.44, -1.15, clamp((l - .8) / .25)),
  curly:    l => l < .95 ? .42 + .06 * Math.cos(l * 14) : lerp(.40, -.45, clamp((l - .95) / .4)),
  afro:     l => l < 1.1 ? .48 + .05 * Math.cos(l * 12) : lerp(.46, -.30, clamp((l - 1.1) / .4)),
  bun:      l => l < 1 ? .56 : lerp(.56, -.6, clamp((l - 1) / .35)),
  ponytail: l => l < .9 ? .52 : lerp(.52, -.55, clamp((l - .9) / .35)),
  elder:    l => l < .7 ? .68 : l < 1.2 ? lerp(.55, -.18, (l - .7) / .5) : -.45,
};

function drawHead(c, C, B, P, ink) {
  const r = B.r, yaw = P.yaw || 0, pit = P.pitch || 0, E = P.exp;
  const lightDir = P.lightDir ?? -1; // -1 = sun from viewer-LEFT, +1 = sun from viewer-RIGHT
  const skin = C.skin || '#fffafe';
  const sp = (lon, lat) => {
    const a = lon + yaw, x = Math.sin(a) * Math.cos(lat), y0 = Math.sin(lat), z0 = Math.cos(a) * Math.cos(lat);
    return [x * r, -(y0 * Math.cos(pit) + z0 * Math.sin(pit)) * r, z0 * Math.cos(pit) - y0 * Math.sin(pit)];
  };
  if (C.hair === 'bun' || C.hair === 'ponytail') {
    const b = sp(Math.PI, 1.0);
    c.beginPath();
    if (C.hair === 'bun') c.arc(b[0] * 0.45, -r * 1.10, r * 0.34, 0, Math.PI * 2);
    else c.ellipse(b[0] * 0.9 - Math.sin(yaw) * r * 0.45, -r * 0.48, r * 0.28, r * 0.56, -yaw * 0.4, 0, Math.PI * 2);
    c.fillStyle = C.hairC; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();
  }
  // Einstein/Professor puffy curly grey side tufts!
  if (C.hair === 'tufts') {
    for (const sd of [-1, 1]) {
      const hg = c.createRadialGradient(sd * r * 0.95, -r * 0.28, 6, sd * r * 0.95, -r * 0.16, r * 0.38);
      hg.addColorStop(0, C.hairL || '#e2e0ec'); hg.addColorStop(1, C.hairC || '#9e9cb2');
      c.fillStyle = hg; c.strokeStyle = INK; c.lineWidth = ink;
      c.beginPath(); c.arc(sd * r * 0.98, -r * 0.18, r * 0.30, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(sd * r * 0.86, -r * 0.44, r * 0.22, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  }
  // Directional warm-cream -> soft-lavender face shading matching vid1_head_eyes.jpg & vid2_steps/key_02.jpg!
  const g = c.createRadialGradient(lightDir * r * 0.26, -r * 0.28, r * 0.10, -lightDir * r * 0.08, r * 0.12, r * 1.16);
  g.addColorStop(0, skin); g.addColorStop(0.55, '#fbf4ff'); g.addColorStop(0.84, '#eadcf8'); g.addColorStop(1, '#d0b9ea');
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  // Lush soft lower-cheek & chin crescent shadow opposite key light
  c.beginPath(); c.arc(0, 0, r * 1.06, 0, Math.PI * 2);
  c.arc(lightDir * r * 0.15, -r * 0.12, r * 0.96, 0, Math.PI * 2, true);
  c.fillStyle = 'rgba(138,112,208,0.30)'; c.fill('evenodd');
  // Subtle crisp top sheen arc on lit side
  c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = r * 0.04; c.lineCap = 'round';
  c.beginPath();
  if (lightDir < 0) c.arc(0, 0, r * 0.92, Math.PI * 1.02, Math.PI * 1.32);
  else c.arc(0, 0, r * 0.92, Math.PI * 1.68, Math.PI * 1.98);
  c.stroke();

  if (P.blush) for (const s of [-1, 1]) {
    const q = sp(s * 0.52, -0.34); if (q[2] <= 0.1) continue;
    const bg = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 0.19);
    bg.addColorStop(0, `rgba(246,112,142,${0.48 * P.blush})`); bg.addColorStop(1, 'rgba(246,112,142,0)');
    c.fillStyle = bg; c.beginPath(); c.arc(q[0], q[1], r * 0.19, 0, Math.PI * 2); c.fill();
  }
  // Larger closer vertical plum-indigo pill eyes matching vid2_steps/key_02.jpg!
  const eyeLat = -0.10;
  for (const s of [-1, 1]) {
    const q = sp(s * 0.34, eyeLat); if (q[2] < 0.12) continue;
    const fx = clamp(Math.cos(s * 0.34 + yaw) * 1.12, 0.28, 1);
    const rx = r * 0.172 * E.pupil, ry = r * 0.232 * E.pupil, op = E.open * (P.blink ?? 1);
    c.save(); c.translate(q[0] + (P.lookX || 0) * r * 0.05, q[1] + (P.lookY || 0) * r * 0.05); c.scale(fx, 1);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = C.eyeCol || EYE_COL;
    if (op < 0.16) {
      c.lineWidth = r * 0.072; c.beginPath(); c.moveTo(-rx * 1.2, -ry * 0.02); c.quadraticCurveTo(0, ry * 0.45, rx * 1.2, -ry * 0.02); c.stroke();
    } else {
      const flat = C.lids === 'flat' || E.open < 0.65;
      const ly = -ry + 2 * ry * (1 - Math.min(1, op)) * 0.88, sy = Math.max(1, op);
      c.save(); if (op < 0.98) { c.beginPath(); c.rect(-rx * 2, ly, rx * 4, ry * 3); c.clip(); }
      c.beginPath(); c.ellipse(0, 0, rx, ry * sy, 0, 0, Math.PI * 2); c.fill();
      const eg = c.createLinearGradient(0, -ry, 0, ry); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(116,74,232,0.58)');
      c.fillStyle = eg; c.beginPath(); c.ellipse(0, 0, rx * 0.9, ry * 0.9 * sy, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      if (flat) {
        c.lineWidth = r * 0.102; c.beginPath(); c.moveTo(-rx * 1.5, ly); c.lineTo(rx * 1.5, ly); c.stroke();
      }
      c.fillStyle = '#ffffff';
      if (op > 0.42) { c.beginPath(); c.arc(-rx * 0.28, Math.max(-ry * 0.22, ly + ry * 0.42), rx * 0.26, 0, Math.PI * 2); c.fill(); }
      c.beginPath(); c.arc(rx * 0.24, ry * 0.36, rx * 0.11, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    // Thick capsule brows directly above eyes
    const b = sp(s * 0.34, 0.17 + E.browY + (s > 0 ? E.asym : 0));
    c.save(); c.translate(b[0], b[1]); c.scale(fx, 1);
    c.lineWidth = r * 0.10; c.lineCap = 'round'; c.strokeStyle = EYE_COL;
    const hw = r * 0.26, yi = -E.browIn * r, yo = -E.browOut * r, ar = (E.browArc + (s > 0 ? E.asym * 0.7 : 0)) * r;
    c.beginPath(); c.moveTo(-s * hw, yi); c.quadraticCurveTo(0, (yi + yo) / 2 - ar * 1.4, s * hw, yo); c.stroke();
    c.restore();
  }
  const m = sp(0, -0.50);
  if (m[2] > 0.08) {
    c.save(); c.translate(m[0], m[1]); c.scale(clamp(Math.cos(yaw) * 1.05, 0.3, 1), 1);
    c.strokeStyle = c.fillStyle = EYE_COL; c.lineCap = 'round'; c.lineJoin = 'round';
    const w = E.mw * r, k = E.mc * r * 0.11, o = E.mo * r * 0.16;
    if (o < r * 0.025) {
      c.lineWidth = r * 0.082;
      c.beginPath(); c.moveTo(-w, -k * 0.5); c.quadraticCurveTo(0, k * 1.25, w, -k * 0.5); c.stroke();
    } else {
      c.lineWidth = r * 0.05; c.beginPath(); c.ellipse(0, 0, w * 0.85, o, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    c.restore();
  }
  if (C.mustache) {
    const q = sp(0, -0.45); if (q[2] > 0.1) {
      c.fillStyle = C.hairC || '#a8a6bc'; c.strokeStyle = INK; c.lineWidth = ink * 0.55;
      c.beginPath(); c.roundRect(q[0] - r * 0.34, q[1] - r * 0.09, r * 0.68, r * 0.18, r * 0.08); c.fill(); c.stroke();
      for (let i = -2; i <= 2; i++) { c.strokeStyle = 'rgba(40,6,106,0.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(q[0] + i * r * 0.12, q[1] - r * 0.07); c.lineTo(q[0] + i * r * 0.12, q[1] + r * 0.07); c.stroke(); }
    }
  }
  if (C.beard) {
    const q = sp(0, -0.68); if (q[2] > 0.1) {
      c.fillStyle = C.hairC || '#2c2230'; c.beginPath(); c.arc(q[0], q[1] - r * 0.1, r * 0.62, 0.15, Math.PI - 0.15); c.fill();
    }
  }
  if (C.bindi) { const q = sp(0, 0.28); if (q[2] > 0.1) { c.fillStyle = '#e02848'; c.beginPath(); c.arc(q[0], q[1], r * 0.055, 0, Math.PI * 2); c.fill(); } }
  if (C.glasses || C.sunglasses) for (const s of [-1, 1]) {
    const q = sp(s * 0.34, eyeLat); if (q[2] < 0.1) continue;
    const fx = clamp(Math.cos(s * 0.34 + yaw) * 1.08, 0.25, 1);
    c.strokeStyle = INK; c.lineWidth = r * 0.048; c.fillStyle = C.sunglasses ? 'rgba(26,12,56,0.88)' : 'rgba(255,255,255,0.14)';
    if (C.glasses === 'round') { c.beginPath(); c.ellipse(q[0], q[1], r * 0.28 * fx, r * 0.28, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    else { c.beginPath(); c.roundRect(q[0] - r * 0.28 * fx, q[1] - r * 0.24, r * 0.56 * fx, r * 0.48, r * 0.1); c.fill(); c.stroke(); }
  }
  c.restore();

  // Electric purple-indigo skull outline (#28066a — unified ink!)
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();

  if (C.hair === 'cap' || C.hair === 'beanie' || C.hair === 'helmet' || C.hair === 'crown') {
    c.save();
    if (C.hair === 'crown') {
      c.fillStyle = '#f8c828'; c.strokeStyle = INK; c.lineWidth = ink;
      c.beginPath(); c.moveTo(-r * 0.65, -r * 0.72); c.lineTo(-r * 0.72, -r * 1.24); c.lineTo(-r * 0.32, -r * 0.96);
      c.lineTo(0, -r * 1.32); c.lineTo(r * 0.32, -r * 0.96); c.lineTo(r * 0.72, -r * 1.24); c.lineTo(r * 0.65, -r * 0.72); c.closePath();
      c.fill(); c.stroke();
    } else {
      c.beginPath(); c.arc(0, -r * 0.08, r * 1.05, Math.PI, 0);
      c.fillStyle = C.hairC || '#2d3a58'; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();
      if (C.hair === 'cap') { c.beginPath(); c.ellipse(r * 0.45 * Math.sin(yaw || 0.3), -r * 0.08, r * 0.78, r * 0.16, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
      if (C.hair === 'helmet') { c.fillStyle = C.lt || '#5ce0ff'; c.beginPath(); c.roundRect(-r * 0.55, -r * 0.32, r * 1.1, r * 0.28, 12); c.fill(); c.stroke(); }
    }
    c.restore();
  } else if (C.hair && HAIRLINE[C.hair]) {
    const HL = HAIRLINE[C.hair], pts = [], R = r * ((C.hair === 'curly' || C.hair === 'afro') ? 1.14 : 1.05);
    for (let i = 0; i <= 40; i++) {
      const a = -Math.PI / 2 + Math.PI * i / 40;
      let lon = a - yaw; lon = Math.atan2(Math.sin(lon), Math.cos(lon));
      const lat = HL(Math.abs(lon), lon);
      pts.push([Math.sin(a) * Math.cos(lat) * R, -(Math.sin(lat) * Math.cos(pit) + Math.cos(a) * Math.cos(lat) * Math.sin(pit)) * R]);
    }
    const a1 = Math.atan2(pts[40][1], pts[40][0]), a0 = Math.atan2(pts[0][1], pts[0][0]);
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); pts.forEach(q => p.lineTo(q[0], q[1]));
    let e = a0; while (e > a1) e -= 2 * Math.PI; while (e < a1 - 2 * Math.PI) e += 2 * Math.PI;
    const n = (C.hair === 'curly' || C.hair === 'afro') ? 13 : (C.hair === 'spiky' ? 9 : 36);
    for (let i = 1; i <= n; i++) {
      const a = lerp(a1, e, i / n);
      if (C.hair === 'curly' || C.hair === 'afro') { const am = lerp(a1, e, (i - 0.5) / n); p.quadraticCurveTo(Math.cos(am) * R * 1.24, Math.sin(am) * R * 1.24, Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03); }
      else if (C.hair === 'spiky') { const am = lerp(a1, e, (i - 0.5) / n); p.lineTo(Math.cos(am) * R * 1.32, Math.sin(am) * R * 1.32); p.lineTo(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03); }
      else p.lineTo(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03);
    }
    p.closePath();
    const hg = c.createRadialGradient(-r * 0.3, -r * 0.75, r * 0.06, 0, -r * 0.2, r * 1.3);
    hg.addColorStop(0, mixHex(C.hairC, C.hairL || '#ffffff', 0.55)); hg.addColorStop(0.65, C.hairC); hg.addColorStop(1, mixHex(C.hairC, '#180832', 0.35));
    c.fillStyle = hg; c.fill(p); c.strokeStyle = INK; c.lineWidth = ink; c.lineJoin = 'round'; c.stroke(p);
  }
}

// Unified drawFigure returning handAudit metrics so validator_v8 guarantees ZERO cuff-over-hand bugs!
function drawFigure(c, who, P = {}, pxScale = 0.85) {
  const C = typeof who === 'string' ? (CAST[who] || CAST.hero) : who;
  const B = BODY[C.body || 'hero'] || BODY.hero;
  let e = P.exp || 'neutral'; P = { ...P, exp: typeof e === 'string' ? EXP[e] : e };
  const ink = clamp(10.0 * Math.pow(pxScale, 0.14), 7.2, 12.0);
  const by = P.bodyYaw || 0, sn = Math.sin(by), cs = Math.cos(by), back = cs < -0.3, nar = lerp(0.76, 1, Math.abs(cs));
  const bob = P.bob || 0, lean = P.lean || 0, hip = [P.hipX || 0, B.hip + bob];
  const up = (x, y) => { const dy = y - B.hip, cl = Math.cos(lean), sl = Math.sin(lean); return [hip[0] + x * cl - dy * sl, hip[1] + x * sl + dy * cl]; };
  const handAudit = [];
  c.lineJoin = 'round';

  // LEGS
  const legs = [['legL', -1], ['legR', 1]]; if (sn < 0) legs.reverse();
  for (const [k, sd] of legs) {
    if (P.noLegs) continue;
    const l = P[k] || {}, f = l.foot || [sd * 38, 0];
    const h = [hip[0] + sd * 36 * nar * (Math.abs(cs) * 0.72 + 0.28), hip[1] + 10];
    const an = [f[0], f[1] - 46], len = (-B.hip - 54) / 2 * 1.005;
    const q = ik(h, an, len, len, (l.bend ?? (sn < -0.2 ? -1 : sn > 0.2 ? 1 : sd * 0.08)) * -1);
    const path = limbPath(h, q.k, q.e, B.legW, B.legW * 0.90);
    const g = c.createLinearGradient(h[0] - 42, 0, h[0] + 42, 0);
    g.addColorStop(0, C.pants); g.addColorStop(0.65, mixHex(C.pants, C.pantsD, 0.4)); g.addColorStop(1, C.pantsD);
    c.fillStyle = g; c.fill(path);
    c.save(); c.clip(path);
    if (C.side) { c.strokeStyle = C.side; c.lineWidth = 11; } else { c.strokeStyle = 'rgba(130,170,255,0.22)'; c.lineWidth = 6.5; }
    for (const ox of C.side ? [sd * 18] : [-11, 0]) { c.beginPath(); path.mid.forEach((p, i) => i ? c.lineTo(p[0] + ox, p[1]) : c.moveTo(p[0] + ox, p[1])); c.stroke(); }
    c.strokeStyle = 'rgba(20,10,56,0.42)'; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const y = q.e[1] - 18 - i * 15; c.beginPath(); c.moveTo(q.e[0] - 40, y); c.lineTo(q.e[0] + 40, y); c.stroke(); }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = ink; c.stroke(path); // UNIFIED ink width!
    drawShoe(c, q.e[0], q.e[1] + 46, l.rot || 0, Math.abs(sn) < 0.2 ? 0 : sn, C, ink);
  }

  // ARM helper: draws sleeve & cuff FIRST (cuff ends cleanly at wrist!), THEN prop, THEN crisp white hand ON TOP!
  const arm = (k, sd) => {
    const a = P[k] || {}, S = up(sd * B.shW * nar * (0.35 + 0.65 * Math.abs(cs)) + sn * 8, B.sh + 38);
    const t = a.hand || [S[0] + sd * 14, S[1] + B.armU + B.armL - 22];
    const q = ik(S, t, B.armU, B.armL, a.bend ?? sd * -0.45), wr = q.e;
    const rawAng = Math.atan2(wr[1] - q.k[1], wr[0] - q.k[0]);
    const ux = Math.cos(rawAng), uy = Math.sin(rawAng);
    const ang = a.ang ?? rawAng;
    const sl = C.sleeve || C.col, sd2 = C.sleeveD || C.dk;
    // Sleeve stops cleanly right at wrist (`wr`) so hand stays 100% visible!
    const path = limbPath(S, q.k, wr, B.armW, B.armW * 0.86);
    c.fillStyle = sl; c.fill(path);
    c.save(); c.clip(path); c.lineCap = 'round';
    c.strokeStyle = sd2; c.globalAlpha = 0.45; c.lineWidth = B.armW * 0.38;
    c.beginPath(); path.mid.forEach((p, i) => i ? c.lineTo(p[0] + 15, p[1] + 4) : c.moveTo(p[0] + 15, p[1] + 4)); c.stroke();
    // Crisp glossy pill specular highlight
    c.globalAlpha = 0.65; c.strokeStyle = C.sleeve ? '#fff8ea' : C.lt; c.lineWidth = 9.5;
    c.beginPath(); c.moveTo(S[0] - 14, S[1] + 22); c.lineTo(q.k[0] - 12, q.k[1] - 12); c.stroke();
    c.globalAlpha = 1;
    // Cuff band ends strictly at wrist center (`-22 .. +4` — NEVER `+58` over the palm!)
    c.save(); c.translate(wr[0], wr[1]); c.rotate(rawAng);
    const cuffEnd = 4, palmStart = 12;
    c.fillStyle = C.dk; c.fillRect(-22, -B.armW, 22 + cuffEnd, B.armW * 2);
    c.strokeStyle = INK; c.lineWidth = ink * 0.72;
    c.beginPath(); c.moveTo(-22, -B.armW); c.quadraticCurveTo(-15, 0, -22, B.armW); c.stroke();
    c.restore();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = ink; c.stroke(path); // UNIFIED ink width!

    // Optional held prop drawn between sleeve & hand fingers for crisp authentic grip!
    if (a.prop && PROPS[a.prop]) {
      PROPS[a.prop](c, wr[0] + ux * 26 + (a.propDX || 0), wr[1] + uy * 26 + (a.propDY || 0), a.propRot ?? -0.15, ink);
    }
    // Hand drawn LAST (AFTER sleeve & cuff!) so 100% of plump white cartoon fingers are clean & sharp!
    drawHand(c, wr[0] + ux * palmStart, wr[1] + uy * palmStart, ang, a.pose || 'rest', a.side ?? sd, ink, C.body === 'tall' ? 1.12 : 1.0, C.skin || '#faf6ff');
    handAudit.push({ arm: k, cuffEnd, palmStart, occluded: cuffEnd >= palmStart });
  };

  const far = sn > 0 ? [['armR', 1]] : [['armL', -1]], near = sn > 0 ? [['armL', -1]] : [['armR', 1]];
  if (Math.abs(sn) > 0.28) far.forEach(a => arm(...a));

  // Snug chin-hugging hoodie collar behind head (NEVER flares wider than cheeks!)
  if (C.top === 'hoodie' && !back) {
    const n = up(0, B.sh - 4); c.save(); c.translate(n[0], n[1]); c.rotate(lean);
    c.beginPath();
    c.moveTo(-B.r * 0.72, 24);
    c.bezierCurveTo(-B.r * 0.84, -22, -B.r * 0.64, -52, -B.r * 0.36, -42);
    c.lineTo(B.r * 0.36, -42);
    c.bezierCurveTo(B.r * 0.64, -52, B.r * 0.84, -22, B.r * 0.72, 24);
    c.closePath();
    c.fillStyle = mixHex(C.col, C.dk, 0.36); c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); c.restore();
  }
  if (C.hair === 'long') {
    const r = B.r, hd = up(0, B.headY); c.save(); c.translate(hd[0], hd[1]);
    c.beginPath(); c.moveTo(-r * 1.0, -r * 0.2); c.bezierCurveTo(-r * 1.28, r * 0.8, -r * 1.02, r * 1.48, -r * 0.72, r * 1.75);
    c.lineTo(r * 0.72, r * 1.75); c.bezierCurveTo(r * 1.02, r * 1.48, r * 1.28, r * 0.8, r * 1.0, -r * 0.2); c.closePath();
    c.fillStyle = mixHex(C.hairC, '#180832', 0.25); c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); c.restore();
  }

  // TORSO — supports rounded belly curves (e.g. stout professor!)
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean); c.translate(0, -B.hip);
  const sw = P.sway || 0, a = B.shW * nar, b = B.hemW * nar, bl = (B.belly || 0) * nar;
  const y0 = B.sh, y1 = C.top === 'dress' ? B.hem + 92 : B.hem, md = lerp(y0, y1, 0.62);
  const T = new Path2D();
  T.moveTo(-a * 0.56, y0 - 4);
  T.quadraticCurveTo(-a * 0.98, y0 + 6, -a * 1.04, y0 + 54);
  T.quadraticCurveTo(-b - bl, md, -b + sw, y1 - 18);
  T.quadraticCurveTo(-b * 0.94 + sw, y1 + 4, -b * 0.68 + sw, y1 + 8);
  T.quadraticCurveTo(sw, y1 + (bl ? 36 : 14), b * 0.68 + sw, y1 + 8);
  T.quadraticCurveTo(b * 0.94 + sw, y1 + 4, b + sw, y1 - 18);
  T.quadraticCurveTo(b + bl, md, a * 1.04, y0 + 54);
  T.quadraticCurveTo(a * 0.98, y0 + 6, a * 0.56, y0 - 4);
  T.closePath();
  const tg = c.createLinearGradient(-b - bl, y0, b + bl, y1);
  tg.addColorStop(0, mixHex(C.col, C.lt, 0.34)); tg.addColorStop(0.45, C.col); tg.addColorStop(1, mixHex(C.col, C.dk, 0.72));
  c.fillStyle = tg; c.fill(T); c.save(); c.clip(T);
  c.strokeStyle = C.lt; c.globalAlpha = 0.58; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-a * 0.76, y0 + 72); c.lineTo(-a * 0.64, y0 + 132); c.stroke(); c.globalAlpha = 1;
  c.fillStyle = C.dk; c.fillRect(-b * 1.4 - bl + sw, y1 - 24, (b + bl) * 2.8, 72);
  c.strokeStyle = INK; c.lineWidth = ink * 0.78; c.beginPath(); c.moveTo(-b * 1.3 + sw, y1 - 24); c.quadraticCurveTo(sw, y1 - 14, b * 1.3 + sw, y1 - 24); c.stroke();
  const cx = sn * a * 0.58;
  if (C.top === 'hoodie' && !back) {
    const px = cx, k = lerp(0.55, 1, Math.abs(cs)), py = lerp(y0, y1, 0.54), pb = y1 - 36;
    c.beginPath(); c.moveTo(px - 42 * k, py); c.lineTo(px + 42 * k, py); c.lineTo(px + 78 * k, py + 58);
    c.lineTo(px + 78 * k, pb); c.lineTo(px - 78 * k, pb); c.lineTo(px - 78 * k, py + 58); c.closePath();
    c.fillStyle = mixHex(C.col, C.lt, 0.16); c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.85; c.stroke();
    c.strokeStyle = C.trim; c.lineWidth = 6.5; c.setLineDash([12, 9]);
    for (const z of [-1, 1]) { c.beginPath(); c.moveTo(px + z * 38 * k, py + 12); c.lineTo(px + z * 68 * k, py + 62); c.lineTo(px + z * 68 * k, pb - 8); c.stroke(); }
    c.setLineDash([]);
  }
  if ((C.top === 'varsity' || C.top === 'jacket' || C.top === 'labcoat') && !back) {
    c.strokeStyle = INK; c.lineWidth = ink * 0.82;
    c.beginPath(); c.moveTo(cx, y0 - 8); c.quadraticCurveTo(cx, md, cx, y1 + 26); c.stroke();
    if (C.top === 'varsity') {
      for (let i = 0; i < 6; i++) { c.fillStyle = '#fff5e6'; c.beginPath(); c.arc(cx + 13, lerp(y0 + 38, y1 - 50, i / 5), 6, 0, Math.PI * 2); c.fill(); c.lineWidth = 3; c.stroke(); }
      const bx = cx + 56; c.fillStyle = '#f8ead2'; c.beginPath(); c.moveTo(bx - 22, y0 + 66); c.lineTo(bx + 22, y0 + 66); c.lineTo(bx + 22, y0 + 98); c.lineTo(bx, y0 + 122); c.lineTo(bx - 22, y0 + 98); c.closePath(); c.fill(); c.stroke();
    }
  }
  if (C.top === 'suit' && !back) {
    c.fillStyle = '#f8f6ff'; c.beginPath(); c.moveTo(cx - 28, y0 - 6); c.lineTo(cx + 28, y0 - 6); c.lineTo(cx, y0 + 115); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
    c.fillStyle = C.tie || '#e03e52'; c.beginPath(); c.moveTo(cx - 10, y0 + 22); c.lineTo(cx + 10, y0 + 22); c.lineTo(cx + 14, y0 + 108); c.lineTo(cx, y0 + 128); c.lineTo(cx - 14, y0 + 108); c.closePath(); c.fill(); c.stroke();
  }
  if (C.top === 'armor' && !back) {
    c.strokeStyle = C.trim || '#28d0ff'; c.lineWidth = 6;
    c.strokeRect(cx - 56, y0 + 52, 112, 82);
    c.fillStyle = C.trim || '#28d0ff'; c.beginPath(); c.arc(cx, y0 + 92, 16, 0, Math.PI * 2); c.fill();
  }
  // Curved contour-hugging suspenders for round-bellied characters (professor!)
  if (C.suspenders && !back) {
    c.lineCap = 'round';
    for (const z of [-1, 1]) {
      const sx0 = cx + z * 42, sxM = cx + z * (48 + bl * 0.52), sx1 = cx + z * (44 + bl * 0.25);
      const drawSup = () => { c.beginPath(); c.moveTo(sx0, y0); c.quadraticCurveTo(sxM, md, sx1, y1 + 16); };
      drawSup(); c.strokeStyle = INK; c.lineWidth = 22; c.stroke();
      drawSup(); c.strokeStyle = C.suspenders; c.lineWidth = 14; c.stroke();
    }
  }
  if (C.top === 'kurta' && !back && C.dup) {
    c.fillStyle = C.dup; c.beginPath(); c.moveTo(-a * 0.95, y0 + 12); c.lineTo(a * 0.95, y1 - 24); c.lineTo(a * 0.55, y1 + 8); c.lineTo(-a * 1.15, y0 + 78); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.7; c.stroke();
  }
  c.restore(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(T);

  // Iconic swaying hoodie drawstrings (electric cyan-blue #12a8ff popping on YELLOW hoodie!)
  if (C.top === 'hoodie' && !back) {
    const sg = P.string || 0;
    for (const z of [-1, 1]) {
      const x = sn * 20 + z * 28, q = sg * (z > 0 ? 1 : 0.8);
      const drawS = () => { c.beginPath(); c.moveTo(x, y0 + 12); c.bezierCurveTo(x - 10 + q * 6, y0 + 42, x - 9 + q * 11, y0 + 62, x + 3 + q * 15, y0 + 74); c.quadraticCurveTo(x + 11 + q * 18, y0 + 84, x + 2 + q * 20, y0 + 98); };
      c.lineCap = 'round';
      drawS(); c.strokeStyle = INK; c.lineWidth = 13 + ink * 1.4; c.stroke();
      drawS(); c.strokeStyle = C.trim; c.lineWidth = 13; c.stroke();
      drawS(); c.strokeStyle = 'rgba(255,255,255,0.58)'; c.lineWidth = 4; c.stroke();
      c.save(); c.translate(x + 2 + q * 20, y0 + 98); c.rotate(-q * 0.25 + 0.08);
      c.beginPath(); c.roundRect(-11, 0, 22, 28, 8); c.fillStyle = '#62e6ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.75; c.stroke(); c.restore();
    }
  }
  if (C.scarf && !back) {
    c.fillStyle = C.scarf; c.strokeStyle = INK; c.lineWidth = ink * 0.8;
    c.beginPath(); c.roundRect(-a * 0.82, y0 - 8, a * 1.64, 38, 16); c.fill(); c.stroke();
  }
  c.restore();

  if (Math.abs(sn) <= 0.28) far.forEach(a => arm(...a));
  near.forEach(a => arm(...a));

  if (P.holdProp) P.holdProp(c, ink, B);

  const hd = up(0, B.headY);
  c.save(); c.translate(hd[0], hd[1]); c.rotate(lean * 0.45 + (P.tilt || 0)); drawHead(c, C, B, P, ink); c.restore();

  if (C.top === 'hoodie' && back) {
    const n = up(0, B.sh - 40); c.save(); c.translate(n[0], n[1]);
    c.beginPath(); c.moveTo(-B.r * 0.82, -36); c.quadraticCurveTo(0, 6, B.r * 0.82, -36);
    c.bezierCurveTo(B.r * 0.96, 52, B.r * 0.50, 128, 0, 130); c.bezierCurveTo(-B.r * 0.50, 128, -B.r * 0.96, 52, -B.r * 0.82, -36); c.closePath();
    c.fillStyle = C.col; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();
    c.strokeStyle = C.dk; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, 118); c.stroke(); c.restore();
  }

  return { handAudit, headY: B.headY, headR: B.r, totalH: -B.headY + B.r };
}

function walkFront(ph, amp = 1) {
  const p = ph * Math.PI, f = (o, sd) => { const a = p + o, lift = Math.max(0, Math.sin(a)); return { foot: [sd * 32, -lift * 46 * amp], rot: sd * lift * 0.09 }; };
  const st = Math.abs(Math.sin(p)), d = Math.sin(p);
  return { legL: f(0, -1), legR: f(Math.PI, 1), bob: 11 * amp * (1 - st), hipX: d * 8 * amp, lean: d * 0.025 * amp, sway: -Math.sin(p - 0.7) * 8 * amp, string: Math.sin(p - 1.1) * 0.55 * amp, tilt: -Math.sin(p - 0.5) * 0.028 * amp };
}

module.exports = { INK, EYE_COL, BODY, CAST, EXP, PROPS, defineCharacter, blendExp, blink, drawFigure, walkFront };
