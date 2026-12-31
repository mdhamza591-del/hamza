// engine3d/character3d.js (v7) — Pixel-accurate @toi-histoire cel rig + Universal Declarative Character Factory
// Exact measured colors: electric purple-indigo ink #28066a (NEVER pure black!), #0c63f2/#0546d6 royal hoodie,
// warm-cream-to-lavender airbrushed skull, large vertical plum-indigo #24045a pill eyes, thick capsule brows,
// sleek L-bent arms, puffy rounded mitten-grouped hands, angular 3-band sneakers, 960x1260 crisp supersampling,
// directional rim-wrap lighting shader, sun-aligned ground contact shadow decal, & ANY character via defineCharacter()!
import * as THREE from 'three';

export const INK = '#28066a';
export const EYE_COL = '#24045a';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = d => d * Math.PI / 180;

export const BODY = {
  hero:  { r: 144, headY: -664, sh: -522, hip: -186, shW: 88,  hemW: 112, armU: 152, armL: 140, armW: 76, legW: 72, hem: -152 },
  tall:  { r: 144, headY: -888, sh: -740, hip: -386, shW: 112, hemW: 116, armU: 186, armL: 178, armW: 82, legW: 80, hem: -362 },
  kid:   { r: 134, headY: -748, sh: -618, hip: -328, shW: 84,  hemW: 102, armU: 156, armL: 148, armW: 68, legW: 68, hem: -292 },
  short: { r: 138, headY: -612, sh: -478, hip: -222, shW: 84,  hemW: 104, armU: 132, armL: 122, armW: 66, legW: 66, hem: -190 },
  stout: { r: 148, headY: -742, sh: -600, hip: -272, shW: 118, hemW: 156, armU: 162, armL: 150, armW: 88, legW: 84, hem: -228 },
  elder: { r: 140, headY: -718, sh: -582, hip: -298, shW: 96,  hemW: 114, armU: 152, armL: 142, armW: 74, legW: 72, hem: -258 },
  child: { r: 136, headY: -548, sh: -422, hip: -194, shW: 72,  hemW: 86,  armU: 112, armL: 104, armW: 58, legW: 56, hem: -168 },
};

// Built-in cast + universal defineCharacter(name, spec) registry for ANY future story!
export const CAST = {
  hero:      { body: 'hero',  top: 'hoodie',  col: '#f6c418', dk: '#c68406', lt: '#fff082', pants: '#1d1d46', pantsD: '#11102f', trim: '#12a8ff', shoe: '#f6f2fc', heel: '#1564c8', stripe: '#6694e8' },
  kabir:     { body: 'tall',  top: 'varsity', col: '#921836', dk: '#5c0c24', lt: '#ca3a58', sleeve: '#f4e4c8', sleeveD: '#d4be98', pants: '#20183a', pantsD: '#120e26', trim: '#f8ead2', side: '#f0dfc4', shoe: '#eee4d4', heel: '#921836', hair: 'short', hairC: '#3e1e26', hairL: '#7e4856', lids: 'flat' },
  maa:       { body: 'kid',   top: 'kurta',   col: '#dc4f60', dk: '#a22d40', lt: '#f88a96', dup: '#f6c84a', pants: '#e8c444', pantsD: '#b89022', shoe: '#f0eaf6', heel: '#b23442', hair: 'bun', hairC: '#261830', hairL: '#5a4068', bindi: true },
  zoya:      { body: 'kid',   top: 'sweater', col: '#248276', dk: '#165a52', lt: '#56c2b4', pants: '#aa9068', pantsD: '#7d6644', shoe: '#f2edf8', heel: '#248276', hair: 'long', hairC: '#241834', hairL: '#54406c' },
  meera:     { body: 'kid',   top: 'sweater', col: '#ab88cc', dk: '#7c5ca0', lt: '#d8c0f0', pants: '#49587a', pantsD: '#303c58', shoe: '#eee8f6', heel: '#7c5ca0', hair: 'bob', hairC: '#583222', hairL: '#905c40' },
  dev:       { body: 'kid',   top: 'sweater', col: '#e48a2c', dk: '#b05e14', lt: '#ffb862', pants: '#344064', pantsD: '#202848', shoe: '#eee8f6', heel: '#c86c1e', hair: 'spiky', hairC: '#6e4228', hairL: '#a86a42', glasses: 'round' },
  rohan:     { body: 'kid',   top: 'sweater', col: '#349a4c', dk: '#1e7032', lt: '#68cc7c', pants: '#423c58', pantsD: '#2a243e', shoe: '#eee8f6', heel: '#287a3c', hair: 'curly', hairC: '#c4862c', hairL: '#ecc060' },
  arjun:     { body: 'kid',   top: 'sweater', col: '#beb4cc', dk: '#8d82a0', lt: '#e6dff0', pants: '#255c6c', pantsD: '#163c48', shoe: '#eee8f6', heel: '#255c6c', hair: 'curly', hairC: '#44281c', hairL: '#784e34' },
  sana:      { body: 'kid',   top: 'sweater', col: '#dc787e', dk: '#a65058', lt: '#f8aeb2', pants: '#5e6682', pantsD: '#404660', shoe: '#eee8f6', heel: '#a65058', hair: 'ponytail', hairC: '#261a30', hairL: '#563e64' },
  professor: { body: 'stout', top: 'labcoat', col: '#f2f0fa', dk: '#cfc8e2', lt: '#ffffff', pants: '#3a3a58', pantsD: '#24223c', shoe: '#584438', heel: '#342620', glasses: 'round', mustache: true, hair: 'elder', hairC: '#b8b6c8', hairL: '#e8e6f2', suspenders: '#d83846' },
  dad:       { body: 'tall',  top: 'jacket',  col: '#2e5266', dk: '#1c3442', lt: '#56849c', pants: '#323446', pantsD: '#1e1f2e', shoe: '#4c3e36', heel: '#2a221c', hair: 'short', hairC: '#2c2230', hairL: '#5c4a64', beard: true },
  detective: { body: 'tall',  top: 'suit',    col: '#383650', dk: '#201e34', lt: '#625e84', pants: '#2a2842', pantsD: '#18162c', trim: '#e03e52', tie: '#e03e52', shoe: '#282034', heel: '#141020', hair: 'short', hairC: '#221826', hairL: '#4e3c56', sunglasses: false },
  agent:     { body: 'hero',  top: 'armor',   col: '#2e3852', dk: '#1a2034', lt: '#5ce0ff', pants: '#1e2438', pantsD: '#101424', trim: '#28d0ff', shoe: '#2a3248', heel: '#28d0ff', hair: 'helmet', hairC: '#343c54', hairL: '#6e7ca4' },
  friend:    { body: 'kid',   top: 'tshirt',  col: '#228c64', dk: '#125c42', lt: '#58c896', trim: '#e8dca8', pants: '#343852', pantsD: '#1e2038', shoe: '#e8e4f2', heel: '#228c64', hair: 'spiky', hairC: '#7c4828', hairL: '#b87648', glasses: 'round' },
};

export function defineCharacter(name, spec) {
  CAST[name] = { body: 'hero', top: 'hoodie', col: '#0c63f2', dk: '#0540be', lt: '#6eb4ff', pants: '#1d1d46', pantsD: '#11102f', shoe: '#f4f0fa', heel: '#1564c8', ...spec };
  return CAST[name];
}

export const EXP = {
  neutral:     { open: .92, browY: 0,    browIn: .01,  browOut: -.03, browArc: .03, asym: 0,   mc: 0,    mw: .11, mo: 0,   pupil: 1 },
  deadpan:     { open: .44, browY: -.02, browIn: 0,    browOut: 0,    browArc: 0,   asym: 0,   mc: -.10, mw: .10, mo: 0,   pupil: .96 },
  sad:         { open: .92, browY: .02,  browIn: .13,  browOut: -.08, browArc: .05, asym: 0,   mc: -.55, mw: .12, mo: 0,   pupil: 1.04 },
  worried:     { open: 1.0, browY: .06,  browIn: .12,  browOut: -.07, browArc: .06, asym: 0,   mc: -.30, mw: .09, mo: .14, pupil: 1.04 },
  shock:       { open: 1.12,browY: .15,  browIn: .04,  browOut: -.02, browArc: .08, asym: 0,   mc: 0,    mw: .09, mo: .74, pupil: .90 },
  panic:       { open: 1.18,browY: .17,  browIn: .16,  browOut: -.08, browArc: .08, asym: .04, mc: -.35, mw: .11, mo: .62, pupil: .72 },
  smile:       { open: .94, browY: .06,  browIn: .04,  browOut: -.04, browArc: .09, asym: 0,   mc: .82,  mw: .15, mo: 0,   pupil: 1.05 },
  soft:        { open: .86, browY: .04,  browIn: .10,  browOut: -.06, browArc: .05, asym: 0,   mc: .55,  mw: .13, mo: 0,   pupil: 1.08 },
  smirk:       { open: .48, browY: -.02, browIn: -.06, browOut: 0,    browArc: .03, asym: .12, mc: .62,  mw: .15, mo: 0,   pupil: 1 },
  smug:        { open: .42, browY: .01,  browIn: -.04, browOut: .04,  browArc: .04, asym: .14, mc: .68,  mw: .14, mo: 0,   pupil: .98 },
  angry:       { open: .56, browY: -.05, browIn: -.14, browOut: .06,  browArc: .01, asym: 0,   mc: -.44, mw: .13, mo: 0,   pupil: 1 },
  scared:      { open: 1.10,browY: .11,  browIn: .15,  browOut: -.08, browArc: .05, asym: 0,   mc: -.60, mw: .13, mo: .12, pupil: .80 },
  sly:         { open: .58, browY: .01,  browIn: -.02, browOut: -.02, browArc: .05, asym: .06, mc: .42,  mw: .11, mo: 0,   pupil: 1 },
  determined:  { open: .74, browY: -.04, browIn: -.11, browOut: .04,  browArc: .02, asym: 0,   mc: -.10, mw: .11, mo: 0,   pupil: 1.04 },
  embarrassed: { open: .82, browY: .04,  browIn: .09,  browOut: -.05, browArc: .06, asym: .05, mc: .18,  mw: .08, mo: 0,   pupil: .94 },
  cry:         { open: .78, browY: .07,  browIn: .17,  browOut: -.10, browArc: .07, asym: 0,   mc: -.62, mw: .12, mo: .24, pupil: 1.08 },
};

export const blendExp = (a, b, t) => {
  a = typeof a === 'string' ? EXP[a] : a; b = typeof b === 'string' ? EXP[b] : b;
  const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], clamp(t)); return o;
};
export const blink = (t, times) => {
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

// Puffy rounded mitten-grouped cartoon hand matching vid2_hero_back.jpg & vid2_steps/key_02.jpg!
const HANDS = {
  rest:  { spread: 0.14, len: 22, thumb: -0.95 },
  open:  { spread: 0.34, len: 34, thumb: -1.15 },
  fist:  { spread: 0.08, len: 10, thumb: -0.55 },
  point: { spread: 0.12, len: 14, thumb: -0.75, point: true },
  grip:  { spread: 0.10, len: 16, thumb: -0.82 },
};
function drawHand(c, x, y, ang, pose, side, ink, sc = 1, skin = '#f7f1fc') {
  const h = HANDS[pose] || HANDS.rest;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(sc, side * sc); ink /= sc;
  // Soft puffy thumb
  c.save(); c.rotate(h.thumb);
  c.beginPath(); c.roundRect(0, -10, 26, 20, 10); c.fillStyle = skin; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); c.restore();
  // Grouped rounded mitten fingers (NEVER skinny separated hanging sticks!)
  const fCount = 3;
  for (let i = 0; i < fCount; i++) {
    const a = (i - 1) * h.spread, fl = h.point && i === 0 ? 40 : h.len + (i === 1 ? 4 : 0);
    c.save(); c.translate(16, (i - 1) * 11); c.rotate(a);
    c.beginPath(); c.roundRect(-4, -9.5, fl + 12, 19, 9.5); c.fillStyle = skin; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); c.restore();
  }
  // Smooth round palm
  c.beginPath(); c.ellipse(10, 0, 22, 23, 0, 0, 7); c.fillStyle = skin; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();
  c.fillStyle = 'rgba(170,145,220,0.28)'; c.beginPath(); c.ellipse(5, 9, 13, 8, 0, 0, 7); c.fill();
  c.restore();
}

// Angular crisp 3-band sneaker matching vid2_shoe_shadow.jpg!
function drawShoe(c, x, y, rot, dir, C, ink) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const s = dir < 0 ? -1 : 1, k = Math.abs(dir);
  const l = lerp(34, 44, k), f = lerp(34, 72, k);
  c.scale(s, 1);
  c.beginPath();
  c.moveTo(-l, -10); c.lineTo(-l + 2, -48); c.quadraticCurveTo(-l + 18, -54, lerp(14, 28, k), -40);
  c.lineTo(f, -20); c.lineTo(f + 2, -10); c.closePath();
  c.fillStyle = C.shoe || '#f4f0fa'; c.fill(); c.save(); c.clip();
  // crisp royal blue heel triangle wedge
  c.fillStyle = C.heel || '#1564c8';
  c.beginPath(); c.moveTo(-l - 4, -8); c.lineTo(-l - 4, -48); c.lineTo(-l + 24, -36); c.lineTo(-l + 18, -8); c.closePath(); c.fill();
  // angled side stripe + 2 toe stitch ticks
  c.strokeStyle = 'rgba(120,108,160,0.42)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-l + 24, -22); c.quadraticCurveTo(0, -18, 22, -20); c.stroke();
  c.beginPath(); c.moveTo(f - 28, -9); c.lineTo(f - 20, -28); c.moveTo(f - 20, -9); c.lineTo(f - 12, -26); c.stroke();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = ink; c.lineJoin = 'round'; c.stroke();
  if (k > 0.25) {
    c.fillStyle = '#faf8ff'; c.strokeStyle = INK; c.lineWidth = ink * 0.55;
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.ellipse(lerp(-4, 18, i / 3), lerp(-42, -32, i / 3), 5.5, 4, 0.35, 0, 7); c.fill(); c.stroke();
    }
  }
  c.beginPath(); c.roundRect(-l - 4, -12, l + f + 9, 13, 3.5);
  c.fillStyle = '#ded8ec'; c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.9; c.stroke();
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
  const skin = C.skin || '#fffafe';
  const sp = (lon, lat) => {
    const a = lon + yaw, x = Math.sin(a) * Math.cos(lat), y0 = Math.sin(lat), z0 = Math.cos(a) * Math.cos(lat);
    return [x * r, -(y0 * Math.cos(pit) + z0 * Math.sin(pit)) * r, z0 * Math.cos(pit) - y0 * Math.sin(pit)];
  };
  if (C.hair === 'bun' || C.hair === 'ponytail') {
    const b = sp(Math.PI, 1.0);
    c.beginPath();
    if (C.hair === 'bun') c.arc(b[0] * 0.45, -r * 1.10, r * 0.34, 0, 7);
    else c.ellipse(b[0] * 0.9 - Math.sin(yaw) * r * 0.45, -r * 0.48, r * 0.28, r * 0.56, -yaw * 0.4, 0, 7);
    c.fillStyle = C.hairC; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();
  }
  // Warm-cream center -> smooth lavender airbrush rim crescent (vid1_head_eyes.jpg / vid2_steps/key_02.jpg!)
  const g = c.createRadialGradient(-r * 0.08, -r * 0.20, r * 0.10, 0, 0, r * 1.04);
  g.addColorStop(0, skin); g.addColorStop(0.56, '#fbf4ff'); g.addColorStop(0.86, '#eadcf8'); g.addColorStop(1, '#d6c2ee');
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  // Smooth crescent rim shadow opposite top-left key
  c.beginPath(); c.arc(0, 0, r * 1.05, 0, 7);
  c.arc(r * 0.11, -r * 0.05, r * 0.96, 0, 7, true);
  c.fillStyle = 'rgba(154,128,216,0.34)'; c.fill('evenodd');
  // Subtle crisp top-left white airbrush sheen
  c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = r * 0.036; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r * 0.92, Math.PI * 1.04, Math.PI * 1.28); c.stroke();

  if (P.blush) for (const s of [-1, 1]) {
    const q = sp(s * 0.54, -0.36); if (q[2] <= 0.1) continue;
    const bg = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], r * 0.18);
    bg.addColorStop(0, `rgba(246,112,142,${0.48 * P.blush})`); bg.addColorStop(1, 'rgba(246,112,142,0)');
    c.fillStyle = bg; c.beginPath(); c.arc(q[0], q[1], r * 0.18, 0, 7); c.fill();
  }
  // Larger, closer-together vertical plum-indigo pill eyes matching vid2_steps/key_02.jpg!
  const eyeLat = -0.14;
  for (const s of [-1, 1]) {
    const q = sp(s * 0.34, eyeLat); if (q[2] < 0.12) continue;
    const fx = clamp(Math.cos(s * 0.34 + yaw) * 1.12, 0.28, 1);
    const rx = r * 0.165 * E.pupil, ry = r * 0.225 * E.pupil, op = E.open * (P.blink ?? 1);
    c.save(); c.translate(q[0] + (P.lookX || 0) * r * 0.05, q[1] + (P.lookY || 0) * r * 0.05); c.scale(fx, 1);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = C.eyeCol || EYE_COL;
    if (op < 0.16) {
      c.lineWidth = r * 0.068; c.beginPath(); c.moveTo(-rx * 1.2, -ry * 0.02); c.quadraticCurveTo(0, ry * 0.45, rx * 1.2, -ry * 0.02); c.stroke();
    } else {
      const flat = C.lids === 'flat' || E.open < 0.65;
      const ly = -ry + 2 * ry * (1 - Math.min(1, op)) * 0.88, sy = Math.max(1, op);
      c.save(); if (op < 0.98) { c.beginPath(); c.rect(-rx * 2, ly, rx * 4, ry * 3); c.clip(); }
      c.beginPath(); c.ellipse(0, 0, rx, ry * sy, 0, 0, 7); c.fill();
      const eg = c.createLinearGradient(0, -ry, 0, ry); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(116,74,232,0.58)');
      c.fillStyle = eg; c.beginPath(); c.ellipse(0, 0, rx * 0.9, ry * 0.9 * sy, 0, 0, 7); c.fill();
      c.restore();
      if (flat) {
        c.lineWidth = r * 0.095; c.beginPath(); c.moveTo(-rx * 1.48, ly); c.lineTo(rx * 1.48, ly); c.stroke();
      }
      c.fillStyle = '#ffffff';
      if (op > 0.45) { c.beginPath(); c.arc(-rx * 0.28, Math.max(-ry * 0.25, ly + ry * 0.42), rx * 0.24, 0, 7); c.fill(); }
      c.beginPath(); c.arc(rx * 0.24, ry * 0.36, rx * 0.10, 0, 7); c.fill();
    }
    c.restore();
    // Thick rounded capsule brows right above eyes!
    const b = sp(s * 0.34, 0.12 + E.browY + (s > 0 ? E.asym : 0));
    c.save(); c.translate(b[0], b[1]); c.scale(fx, 1);
    c.lineWidth = r * 0.096; c.lineCap = 'round'; c.strokeStyle = EYE_COL;
    const hw = r * 0.25, yi = -E.browIn * r, yo = -E.browOut * r, ar = (E.browArc + (s > 0 ? E.asym * 0.7 : 0)) * r;
    c.beginPath(); c.moveTo(-s * hw, yi); c.quadraticCurveTo(0, (yi + yo) / 2 - ar * 1.4, s * hw, yo); c.stroke();
    c.restore();
  }
  // Tiny crisp expressive mouth (vid2_steps/key_02.jpg!)
  const m = sp(0, -0.52);
  if (m[2] > 0.08) {
    c.save(); c.translate(m[0], m[1]); c.scale(clamp(Math.cos(yaw) * 1.05, 0.3, 1), 1);
    c.strokeStyle = c.fillStyle = EYE_COL; c.lineCap = 'round'; c.lineJoin = 'round';
    const w = E.mw * r, k = E.mc * r * 0.11, o = E.mo * r * 0.16;
    if (o < r * 0.025) {
      c.lineWidth = r * 0.078;
      c.beginPath(); c.moveTo(-w, -k * 0.5); c.quadraticCurveTo(0, k * 1.25, w, -k * 0.5); c.stroke();
    } else {
      c.lineWidth = r * 0.05; c.beginPath(); c.ellipse(0, 0, w * 0.85, o, 0, 0, 7); c.fill(); c.stroke();
    }
    c.restore();
  }
  if (C.mustache) {
    const q = sp(0, -0.40); if (q[2] > 0.1) {
      c.fillStyle = C.hairC || '#9e9ab0'; c.strokeStyle = INK; c.lineWidth = ink * 0.55;
      for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(q[0] + sd * r * 0.16, q[1], r * 0.2, r * 0.08, sd * 0.2, 0, 7); c.fill(); c.stroke(); }
    }
  }
  if (C.beard) {
    const q = sp(0, -0.68); if (q[2] > 0.1) {
      c.fillStyle = C.hairC || '#2c2230'; c.beginPath(); c.arc(q[0], q[1] - r * 0.1, r * 0.62, 0.15, Math.PI - 0.15); c.fill();
    }
  }
  if (C.bindi) { const q = sp(0, 0.26); if (q[2] > 0.1) { c.fillStyle = '#e02848'; c.beginPath(); c.arc(q[0], q[1], r * 0.055, 0, 7); c.fill(); } }
  if (C.glasses || C.sunglasses) for (const s of [-1, 1]) {
    const q = sp(s * 0.34, eyeLat); if (q[2] < 0.1) continue;
    const fx = clamp(Math.cos(s * 0.34 + yaw) * 1.08, 0.25, 1);
    c.strokeStyle = INK; c.lineWidth = r * 0.05; c.fillStyle = C.sunglasses ? 'rgba(26,12,56,0.88)' : 'rgba(255,255,255,0.16)';
    if (C.glasses === 'round') { c.beginPath(); c.ellipse(q[0], q[1], r * 0.28 * fx, r * 0.28, 0, 0, 7); c.fill(); c.stroke(); }
    else { c.beginPath(); c.roundRect(q[0] - r * 0.28 * fx, q[1] - r * 0.24, r * 0.56 * fx, r * 0.48, r * 0.1); c.fill(); c.stroke(); }
  }
  c.restore();

  // Electric purple-indigo skull outline (#28066a!)
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();

  if (C.hair === 'cap' || C.hair === 'beanie' || C.hair === 'helmet') {
    c.save(); c.beginPath(); c.arc(0, -r * 0.08, r * 1.05, Math.PI, 0);
    c.fillStyle = C.hairC || '#2d3a58'; c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke();
    if (C.hair === 'cap') { c.beginPath(); c.ellipse(r * 0.45 * Math.sin(yaw || 0.3), -r * 0.08, r * 0.78, r * 0.16, 0, 0, 7); c.fill(); c.stroke(); }
    if (C.hair === 'helmet') { c.fillStyle = C.lt || '#5ce0ff'; c.beginPath(); c.roundRect(-r * 0.55, -r * 0.32, r * 1.1, r * 0.28, 12); c.fill(); c.stroke(); }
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
  if (C.headphones) {
    c.strokeStyle = '#ffba28'; c.lineWidth = ink * 1.4;
    c.beginPath(); c.arc(0, -r * 0.08, r * 1.06, Math.PI * 1.06, Math.PI * 1.94); c.stroke();
    c.fillStyle = '#ffba28'; c.strokeStyle = INK; c.lineWidth = ink * 0.7;
    for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(sd * r * 1.02 - 16, -34, 32, 68, 12); c.fill(); c.stroke(); }
  }
}

export function drawFigure(c, who, P = {}, pxScale = 0.85) {
  const C = typeof who === 'string' ? (CAST[who] || CAST.hero) : who;
  const B = BODY[C.body || 'hero'] || BODY.hero;
  let e = P.exp || 'neutral'; P = { ...P, exp: typeof e === 'string' ? EXP[e] : e };
  // Crisp uniform #28066a outline matched to vid1_head_eyes.jpg (~1.9% of head diameter)
  const ink = clamp(9.8 * Math.pow(pxScale, 0.18), 6.5, 13.0);
  const by = P.bodyYaw || 0, sn = Math.sin(by), cs = Math.cos(by), back = cs < -0.3, nar = lerp(0.76, 1, Math.abs(cs));
  const bob = P.bob || 0, lean = P.lean || 0, hip = [P.hipX || 0, B.hip + bob];
  const up = (x, y) => { const dy = y - B.hip, cl = Math.cos(lean), sl = Math.sin(lean); return [hip[0] + x * cl - dy * sl, hip[1] + x * sl + dy * cl]; };
  c.lineJoin = 'round';

  const legs = [['legL', -1], ['legR', 1]]; if (sn < 0) legs.reverse();
  for (const [k, sd] of legs) {
    if (P.noLegs) continue;
    const l = P[k] || {}, f = l.foot || [sd * 40, 0];
    const h = [hip[0] + sd * 38 * nar * (Math.abs(cs) * 0.72 + 0.28), hip[1] + 10];
    const an = [f[0], f[1] - 46], len = (-B.hip - 54) / 2 * 1.005;
    const q = ik(h, an, len, len, (l.bend ?? (sn < -0.2 ? -1 : sn > 0.2 ? 1 : sd * 0.08)) * -1);
    const path = limbPath(h, q.k, q.e, B.legW, B.legW * 0.90);
    const g = c.createLinearGradient(h[0] - 42, 0, h[0] + 42, 0);
    g.addColorStop(0, C.pants); g.addColorStop(0.65, mixHex(C.pants, C.pantsD, 0.4)); g.addColorStop(1, C.pantsD);
    c.strokeStyle = INK; c.lineWidth = ink * 1.9; c.stroke(path); c.fillStyle = g; c.fill(path);
    c.save(); c.clip(path);
    if (C.side) { c.strokeStyle = C.side; c.lineWidth = 12; } else { c.strokeStyle = 'rgba(130,170,255,0.22)'; c.lineWidth = 6.5; }
    for (const ox of C.side ? [sd * 20] : [-12, -1]) { c.beginPath(); path.mid.forEach((p, i) => i ? c.lineTo(p[0] + ox, p[1]) : c.moveTo(p[0] + ox, p[1])); c.stroke(); }
    c.strokeStyle = 'rgba(20,10,56,0.45)'; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const y = q.e[1] - 18 - i * 15; c.beginPath(); c.moveTo(q.e[0] - 40, y); c.lineTo(q.e[0] + 40, y); c.stroke(); }
    c.restore();
    drawShoe(c, q.e[0], q.e[1] + 46, l.rot || 0, Math.abs(sn) < 0.2 ? 0 : sn, C, ink);
  }

  const arm = (k, sd) => {
    const a = P[k] || {}, S = up(sd * B.shW * nar * (0.35 + 0.65 * Math.abs(cs)) + sn * 8, B.sh + 42);
    const t = a.hand || [S[0] + sd * 14, S[1] + B.armU + B.armL - 16];
    const q = ik(S, t, B.armU, B.armL, a.bend ?? sd * -0.45), wr = q.e;
    const rawAng = Math.atan2(wr[1] - q.k[1], wr[0] - q.k[0]);
    const ux = Math.cos(rawAng), uy = Math.sin(rawAng);
    const ang = a.ang ?? rawAng;
    const sl = C.sleeve || C.col, sd2 = C.sleeveD || C.dk;
    const path = limbPath(S, q.k, wr, B.armW, B.armW * 0.86);
    c.fillStyle = sl; c.fill(path);
    c.save(); c.clip(path); c.lineCap = 'round';
    c.strokeStyle = sd2; c.globalAlpha = 0.45; c.lineWidth = B.armW * 0.38;
    c.beginPath(); path.mid.forEach((p, i) => i ? c.lineTo(p[0] + 15, p[1] + 4) : c.moveTo(p[0] + 15, p[1] + 4)); c.stroke();
    c.globalAlpha = 0.58; c.strokeStyle = C.sleeve ? '#fff8ea' : C.lt; c.lineWidth = 9.5;
    c.beginPath(); c.moveTo(S[0] - 14, S[1] + 22); c.lineTo(q.k[0] - 12, q.k[1] - 12); c.stroke();
    c.globalAlpha = 1;
    c.translate(wr[0], wr[1]); c.rotate(rawAng);
    c.fillStyle = C.dk; c.fillRect(-22, -B.armW, 26, B.armW * 2);
    c.strokeStyle = INK; c.lineWidth = ink * 0.72;
    c.beginPath(); c.moveTo(-22, -B.armW); c.quadraticCurveTo(-15, 0, -22, B.armW); c.stroke();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = ink; c.stroke(path);
    drawHand(c, wr[0] + ux * 12, wr[1] + uy * 12, ang, a.pose || 'rest', a.side ?? sd, ink, C.body === 'tall' ? 1.12 : 1.0, C.skin || '#faf6ff');
  };
  const far = sn > 0 ? [['armR', 1]] : [['armL', -1]], near = sn > 0 ? [['armL', -1]] : [['armR', 1]];
  if (Math.abs(sn) > 0.28) far.forEach(a => arm(...a));

  if (C.top === 'hoodie' && !back) {
    const n = up(0, B.sh - 8); c.save(); c.translate(n[0], n[1]); c.rotate(lean);
    c.beginPath(); c.moveTo(-B.r * 0.88, 22); c.bezierCurveTo(-B.r * 1.12, -40, -B.r * 0.82, -88, -B.r * 0.45, -66);
    c.lineTo(B.r * 0.45, -66); c.bezierCurveTo(B.r * 0.82, -88, B.r * 1.12, -40, B.r * 0.88, 22); c.closePath();
    c.fillStyle = mixHex(C.col, C.dk, 0.45); c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); c.restore();
  }
  if (C.hair === 'long') {
    const r = B.r, hd = up(0, B.headY); c.save(); c.translate(hd[0], hd[1]);
    c.beginPath(); c.moveTo(-r * 1.0, -r * 0.2); c.bezierCurveTo(-r * 1.28, r * 0.8, -r * 1.02, r * 1.48, -r * 0.72, r * 1.75);
    c.lineTo(r * 0.72, r * 1.75); c.bezierCurveTo(r * 1.02, r * 1.48, r * 1.28, r * 0.8, r * 1.0, -r * 0.2); c.closePath();
    c.fillStyle = mixHex(C.hairC, '#180832', 0.25); c.fill(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); c.restore();
  }
  // Torso (tapered @toi-histoire silhouette!)
  c.save(); c.translate(hip[0], hip[1]); c.rotate(lean); c.translate(0, -B.hip);
  const sw = P.sway || 0, a = B.shW * nar, b = B.hemW * nar, y0 = B.sh, y1 = C.top === 'dress' ? B.hem + 92 : B.hem, md = lerp(y0, y1, 0.62);
  const T = new Path2D();
  T.moveTo(-a * 0.56, y0 - 4); T.quadraticCurveTo(-a * 1.0, y0 + 4, -a * 1.08, y0 + 56);
  T.quadraticCurveTo(-b * 1.10, md, -b + sw, y1 - 20); T.quadraticCurveTo(-b * 0.94 + sw, y1 + 2, -b * 0.68 + sw, y1 + 6);
  T.quadraticCurveTo(sw, y1 + 14, b * 0.68 + sw, y1 + 6); T.quadraticCurveTo(b * 0.94 + sw, y1 + 2, b + sw, y1 - 20);
  T.quadraticCurveTo(b * 1.10, md, a * 1.08, y0 + 56); T.quadraticCurveTo(a * 1.0, y0 + 4, a * 0.56, y0 - 4); T.closePath();
  const tg = c.createLinearGradient(-b, y0, b, y1);
  tg.addColorStop(0, mixHex(C.col, C.lt, 0.28)); tg.addColorStop(0.45, C.col); tg.addColorStop(1, mixHex(C.col, C.dk, 0.72));
  c.fillStyle = tg; c.fill(T); c.save(); c.clip(T);
  c.strokeStyle = C.lt; c.globalAlpha = 0.52; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-a * 0.78, y0 + 80); c.lineTo(-a * 0.68, y0 + 132); c.stroke(); c.globalAlpha = 1;
  c.fillStyle = C.dk; c.fillRect(-b * 1.3 + sw, y1 - 26, b * 2.6, 60);
  c.strokeStyle = INK; c.lineWidth = ink * 0.78; c.beginPath(); c.moveTo(-b * 1.2 + sw, y1 - 26); c.quadraticCurveTo(sw, y1 - 16, b * 1.2 + sw, y1 - 26); c.stroke();
  const cx = sn * a * 0.58;
  if (C.top === 'hoodie' && !back) {
    const px = cx, k = lerp(0.55, 1, Math.abs(cs)), py = lerp(y0, y1, 0.54), pb = y1 - 40;
    c.beginPath(); c.moveTo(px - 42 * k, py); c.lineTo(px + 42 * k, py); c.lineTo(px + 78 * k, py + 58);
    c.lineTo(px + 78 * k, pb); c.lineTo(px - 78 * k, pb); c.lineTo(px - 78 * k, py + 58); c.closePath();
    c.fillStyle = mixHex(C.col, C.lt, 0.14); c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.85; c.stroke();
    c.strokeStyle = C.trim; c.lineWidth = 6; c.setLineDash([12, 9]);
    for (const z of [-1, 1]) { c.beginPath(); c.moveTo(px + z * 38 * k, py + 12); c.lineTo(px + z * 68 * k, py + 62); c.lineTo(px + z * 68 * k, pb - 8); c.stroke(); }
    c.setLineDash([]);
  }
  if ((C.top === 'varsity' || C.top === 'jacket' || C.top === 'labcoat') && !back) {
    c.strokeStyle = INK; c.lineWidth = ink * 0.85; c.beginPath(); c.moveTo(cx, y0 - 8); c.lineTo(cx, y1 + 12); c.stroke();
    if (C.top === 'varsity') {
      for (let i = 0; i < 6; i++) { c.fillStyle = '#fff5e6'; c.beginPath(); c.arc(cx + 13, lerp(y0 + 38, y1 - 50, i / 5), 6, 0, 7); c.fill(); c.lineWidth = 3; c.stroke(); }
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
    c.fillStyle = C.trim || '#28d0ff'; c.beginPath(); c.arc(cx, y0 + 92, 16, 0, 7); c.fill();
  }
  if (C.suspenders && !back) {
    c.fillStyle = C.suspenders; c.strokeStyle = INK; c.lineWidth = 4;
    for (const z of [-1, 1]) { c.fillRect(cx + z * 42 - 8, y0, 16, y1 - y0); c.strokeRect(cx + z * 42 - 8, y0, 16, y1 - y0); }
  }
  if (C.top === 'kurta' && !back && C.dup) {
    c.fillStyle = C.dup; c.beginPath(); c.moveTo(-a * 0.95, y0 + 12); c.lineTo(a * 0.95, y1 - 24); c.lineTo(a * 0.55, y1 + 8); c.lineTo(-a * 1.15, y0 + 78); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.7; c.stroke();
  }
  c.restore(); c.strokeStyle = INK; c.lineWidth = ink; c.stroke(T);

  if (C.top === 'hoodie' && !back) {
    const sg = P.string || 0;
    for (const z of [-1, 1]) {
      const x = sn * 20 + z * 26, q = sg * (z > 0 ? 1 : 0.8);
      const drawS = () => { c.beginPath(); c.moveTo(x, y0 + 14); c.bezierCurveTo(x - 12 + q * 6, y0 + 42, x - 11 + q * 11, y0 + 60, x + 3 + q * 15, y0 + 72); c.quadraticCurveTo(x + 11 + q * 18, y0 + 82, x + 2 + q * 20, y0 + 98); };
      c.lineCap = 'round';
      drawS(); c.strokeStyle = INK; c.lineWidth = 13 + ink * 1.5; c.stroke();
      drawS(); c.strokeStyle = C.trim; c.lineWidth = 13; c.stroke();
      drawS(); c.strokeStyle = 'rgba(255,255,255,0.52)'; c.lineWidth = 4; c.stroke();
      c.save(); c.translate(x + 2 + q * 20, y0 + 98); c.rotate(-q * 0.25 + 0.08);
      c.beginPath(); c.roundRect(-11, 0, 22, 28, 8); c.fillStyle = '#5ce6ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = ink * 0.75; c.stroke(); c.restore();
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
}

export function walkFront(ph, amp = 1) {
  const p = ph * Math.PI, f = (o, sd) => { const a = p + o, lift = Math.max(0, Math.sin(a)); return { foot: [sd * 32, -lift * 46 * amp], rot: sd * lift * 0.09 }; };
  const st = Math.abs(Math.sin(p)), d = Math.sin(p);
  return { legL: f(0, -1), legR: f(Math.PI, 1), bob: 11 * amp * (1 - st), hipX: d * 8 * amp, lean: d * 0.025 * amp, sway: -Math.sin(p - 0.7) * 8 * amp, string: Math.sin(p - 1.1) * 0.55 * amp, tilt: -Math.sin(p - 0.5) * 0.028 * amp, aL: d * 18 * amp, aR: -d * 18 * amp };
}

export function walkSide(dist, dir, stride = 220) {
  const cyc = dist / (stride * 2);
  const f = o => {
    const u = ((cyc + o) % 1 + 1) % 1;
    if (u < 0.5) return { foot: [dir * stride * (0.5 - 2 * u), 0], rot: 0 };
    const v = (u - 0.5) * 2, e = v * v * (3 - 2 * v);
    return { foot: [dir * stride * (-0.5 + e), -Math.sin(v * Math.PI) * 62], rot: dir * lerp(0.32, -0.20, v) };
  };
  const a = cyc * 2 * Math.PI;
  return { legL: f(0), legR: f(0.5), bob: -Math.abs(Math.sin(a + 0.4)) * 13 + 6, swing: Math.sin(a), sway: Math.sin(a * 2) * 4, lean: dir * 0.05 };
}

// Scene-integrated cel-character ShaderMaterial (ambient tint + edge rim-wrap + optional dark-shot head halo!)
function makeCelMaterial(tex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: tex },
      uTint: { value: new THREE.Color('#ffffff') },
      uRimCol: { value: new THREE.Color('#ffe8be') },
      uRimDir: { value: -1.0 },
      uRimAmt: { value: 0.32 },
      uHalo: { value: 0.0 },
      uHaloCol: { value: new THREE.Color('#bcc8ff') },
      uAlphaTest: { value: 0.35 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uTint, uRimCol, uHaloCol;
      uniform float uRimDir, uRimAmt, uHalo, uAlphaTest;
      varying vec2 vUv;
      void main(){
        vec4 s = texture2D(uMap, vUv);
        if (s.a < uAlphaTest) {
          if (uHalo > 0.01 && vUv.y > 0.55) {
            // Soft 8-tap feathered lavender-white halo on dark scenes (never a harsh double outline!)
            float sum = 0.0;
            for (int r = 1; r <= 2; r++) {
              float rr = float(r) * 0.013;
              float wt = r == 1 ? 0.65 : 0.35;
              sum += texture2D(uMap, clamp(vUv + vec2( rr, 0.0), 0.0, 1.0)).a * wt;
              sum += texture2D(uMap, clamp(vUv + vec2(-rr, 0.0), 0.0, 1.0)).a * wt;
              sum += texture2D(uMap, clamp(vUv + vec2(0.0,  rr * 0.78), 0.0, 1.0)).a * wt;
              sum += texture2D(uMap, clamp(vUv + vec2(0.0, -rr * 0.78), 0.0, 1.0)).a * wt;
            }
            float h = clamp(sum * 0.14, 0.0, 1.0) * uHalo * 0.38 * smoothstep(0.55, 0.74, vUv.y);
            if (h > 0.015) { gl_FragColor = vec4(uHaloCol, h); return; }
          }
          discard;
        }
        // Subtle edge-detect rim-wrap tucked softly along the lit border (never a harsh sticker halo!)
        vec2 off = vec2(uRimDir * 0.008, 0.004);
        float neighborA = texture2D(uMap, clamp(vUv + off, 0.0, 1.0)).a;
        float rimMask = clamp((1.0 - neighborA) * 1.1, 0.0, 1.0) * smoothstep(0.22, 0.78, vUv.y);
        float groundShade = mix(0.88, 1.0, smoothstep(0.0, 0.44, vUv.y));
        vec3 col = s.rgb * uTint * groundShade;
        col = mix(col, uRimCol, rimMask * uRimAmt * 0.56);
        gl_FragColor = vec4(col, s.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

// Create high-res 960x1260 shadow-casting 3D billboard with rim-wrap shader + sun-aligned ground shadow!
export function createChar3D(who, hMeters = 1.56) {
  const CW = 960, CH = 1260;
  const C = typeof who === 'string' ? (CAST[who] || CAST.hero) : who;
  const B = BODY[C.body || 'hero'] || BODY.hero;
  const totalU = -B.headY + B.r;
  const drawScale = 1050 / totalU; // feet at y=1188, crown strictly at y=138!
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  const pxSpan = hMeters / 1050;
  const planeH = CH * pxSpan, planeW = CW * pxSpan;
  const geo = new THREE.PlaneGeometry(planeW, planeH);
  geo.translate(0, planeH * 0.5 - 72 * pxSpan, 0);
  const mat = makeCelMaterial(tex);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  mesh.castShadow = true; mesh.receiveShadow = false;

  // Blue-indigo sky-tinted grounded contact shadow decal (shifts opposite lightDir, NEVER pure black!)
  const scv = document.createElement('canvas'); scv.width = 128; scv.height = 128;
  const sc = scv.getContext('2d');
  const sg = sc.createRadialGradient(64, 64, 6, 64, 64, 60);
  sg.addColorStop(0, 'rgba(32,12,78,0.56)'); sg.addColorStop(0.55, 'rgba(32,12,78,0.24)'); sg.addColorStop(1, 'rgba(32,12,78,0)');
  sc.fillStyle = sg; sc.fillRect(0, 0, 128, 128);
  const shPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(hMeters * 0.52, hMeters * 0.26),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(scv), transparent: true, depthWrite: false })
  );
  shPlane.rotation.x = -Math.PI / 2; shPlane.position.y = 0.012;
  mesh.add(shPlane);

  const headCenterY = hMeters * (-B.headY) / totalU;
  const headR = hMeters * B.r / totalU;
  let lastKey = '';
  const update = (pose = {}, tint = '#ffffff', rim = null) => {
    if (rim) {
      if (rim.col) mat.uniforms.uRimCol.value.set(rim.col);
      if (rim.dir !== undefined) {
        mat.uniforms.uRimDir.value = rim.dir;
        shPlane.position.x = -rim.dir * hMeters * 0.08;
        shPlane.scale.x = 1.0 + Math.abs(rim.dir) * 0.22;
      }
      if (rim.amt !== undefined) mat.uniforms.uRimAmt.value = rim.amt;
      if (rim.halo !== undefined) mat.uniforms.uHalo.value = rim.halo;
      if (rim.haloCol) mat.uniforms.uHaloCol.value.set(rim.haloCol);
    }
    const key = JSON.stringify(pose) + tint;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, CW, CH);
    ctx.save(); ctx.translate(CW / 2, CH - 72); ctx.scale(drawScale, drawScale);
    drawFigure(ctx, C, pose, drawScale);
    ctx.restore();
    tex.needsUpdate = true;
    mat.uniforms.uTint.value.set(tint);
  };
  update({ exp: 'neutral' });
  return { mesh, update, tex, height: hMeters, headCenterY, headR, shadowDecal: shPlane, material: mat };
}
