// fx.js - finishing, graphic marks, props and story inserts
const { W, H, INK, clamp, lerp, ease, ramp, hash, noise, mix, rgba, layer, blurInto, createCanvas, Path2D } = require('./core');
let GR; function grain() { if (GR) return GR; GR = []; for (let k = 0; k < 3; k++) { const n = 480, cv = createCanvas(n, 270), c = cv.getContext('2d'), d = c.createImageData(n, 270); for (let i = 0; i < n * 270; i++) { const v = 128 + (hash(i + k * 9e4) - .5) * 60; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } c.putImageData(d, 0, 0); GR.push(cv); } return GR; }
// grade: bloom + warm/cool balance + vignette + faint paper grain
function grade(cv, c, f, o = {}) {
  const b = layer('bl', W / 4, H / 4); b.c.filter = 'blur(9px)'; b.c.drawImage(cv, 0, 0, W / 4, H / 4); b.c.filter = 'none'; c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = o.punch ?? .42; c.drawImage(b.cv, 0, 0, W, H); c.globalCompositeOperation = 'screen'; c.globalAlpha = o.bloom ?? .10; c.drawImage(b.cv, 0, 0, W, H); c.restore();
  c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = o.tone || 'rgba(120,64,96,.30)'; c.fillRect(0, 0, W, H); c.restore(); if (o.wash) { c.fillStyle = o.wash; c.fillRect(0, 0, W, H); } const v = c.createRadialGradient(W / 2, H * .47, H * .55, W / 2, H * .5, H * 1.12); v.addColorStop(0, 'rgba(30,8,50,0)'); v.addColorStop(1, `rgba(30,8,50,${o.vig ?? .34})`); c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .10; c.drawImage(grain()[f >> 1 & 1 ? 1 : f % 3], 0, 0, W, H); c.restore();
}
function motes(c, t, n = 26, col = '255,240,205', a = .5) { for (let i = 0; i < n; i++) { const x = (hash(i) * W + t * (14 + 22 * hash(i + 3)) + 24 * Math.sin(t * .7 + i)) % W, y = (hash(i + 50) * H - t * (8 + 16 * hash(i + 7)) + H * 4) % H, r = 1.6 + 4.2 * hash(i + 20); const g = c.createRadialGradient(x, y, 0, x, y, r * 2.4); const k = a * (.4 + .6 * Math.abs(Math.sin(t * .9 + i * 2))); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); } }
// sound arcs that travel INTO the listener from both sides
function hearing(c, x, y, r, t, a = 1, col = '#5fe0f5') { c.save(); c.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = ((t * .85 + i / 4) % 1), R = lerp(r * 2.5, r * 1.12, ease.io(u)), al = Math.sin(u * Math.PI) * a; if (al < .02) continue; const w = lerp(.34, .52, u); c.beginPath(); const mid = s > 0 ? 0 : Math.PI; c.arc(x, y, R, mid - w, mid + w); c.globalAlpha = al * .9; c.strokeStyle = INK; c.lineWidth = lerp(16, 30, u); c.stroke(); c.strokeStyle = col; c.lineWidth = lerp(8, 18, u); c.stroke(); } c.restore(); }
// ---------- icons (centred, about 100 units wide) ----------
const ol = (c, w = 5) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const ICON = {
  heart(c) { c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-74, -4, -46, -62, 0, -26); c.bezierCurveTo(46, -62, 74, -4, 0, 44); c.fillStyle = '#ee4a62'; c.fill(); ol(c); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-24, -20, 8, 12, .6, 0, 7); c.fill(); },
  samosa(c) { const g = c.createLinearGradient(-40, -40, 40, 40); g.addColorStop(0, '#f7c566'); g.addColorStop(1, '#c97d26'); c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(14, -40, 54, 32); c.quadraticCurveTo(52, 46, 34, 44); c.quadraticCurveTo(0, 50, -36, 44); c.quadraticCurveTo(-54, 44, -52, 30); c.quadraticCurveTo(-14, -42, 0, -48); c.fillStyle = g; c.fill(); ol(c); c.strokeStyle = '#a45e1b'; c.lineWidth = 4; c.beginPath(); c.moveTo(6, -32); c.quadraticCurveTo(6, 6, -14, 36); c.moveTo(-34, 40); c.lineTo(-30, 28); c.moveTo(20, 40); c.lineTo(18, 28); c.stroke(); },
  zero(c) { c.save(); c.rotate(-.08); c.beginPath(); c.roundRect(-38, -48, 76, 96, 6); c.fillStyle = '#fffaf0'; c.fill(); ol(c); c.strokeStyle = '#b9c6e2'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-27, 6 + i * 11); c.lineTo(27, 6 + i * 11); c.stroke(); } c.strokeStyle = '#e0364a'; c.lineWidth = 8; c.beginPath(); c.ellipse(6, -20, 14, 18, .1, 0, 7); c.stroke(); c.restore(); },
  music(c) { c.strokeStyle = INK; c.lineWidth = 20; c.lineCap = c.lineJoin = 'round'; const P = () => { c.beginPath(); c.moveTo(-22, 28); c.lineTo(-22, -34); c.lineTo(34, -44); c.lineTo(34, 18); }; P(); c.stroke(); for (const [x, y] of [[-34, 30], [22, 20]]) { c.beginPath(); c.ellipse(x, y, 17, 13, -.3, 0, 7); c.fillStyle = '#8b5be0'; c.fill(); ol(c); } P(); c.strokeStyle = '#8b5be0'; c.lineWidth = 11; c.stroke(); },
};
function bubble(c, x, y, s, pop, icon, dir = 1, t = 0) { // thought bubble, pop 0..1
  if (pop <= 0) return; c.save(); c.translate(x, y); for (const [dx, dy, r, d] of [[-34 * dir, 118, 8, 0], [-22 * dir, 96, 13, .15]]) { const k = clamp((pop - d) * 3); c.beginPath(); c.arc(dx * s, dy * s, r * s * k, 0, 7); c.fillStyle = '#fff'; c.fill(); ol(c, 4.5); }
  const k = ease.back(clamp((pop - .15) / .85)); c.scale(s * k, s * k * (1 + .02 * Math.sin(t * 5))); c.rotate(.02 * Math.sin(t * 3.1)); const P = new Path2D(), N = 9; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x1 = Math.cos(a) * 92, y1 = Math.sin(a) * 66; if (!i) P.moveTo(x1, y1); else { const m = (i - .5) / N * Math.PI * 2; P.quadraticCurveTo(Math.cos(m) * 122, Math.sin(m) * 92, x1, y1); } } P.closePath(); const g = c.createLinearGradient(0, -80, 0, 80); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9e2f6'); c.fillStyle = g; c.fill(P); c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(P); ICON[icon](c); c.restore();
}
// steel tiffin box. open 0..1 lifts the lid
function tiffin(c, x, y, s, ink, open = 0, t = 0, steam = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); ink /= s; const g = c.createLinearGradient(-82, 0, 82, 0); g.addColorStop(0, '#8f8fae'); g.addColorStop(.2, '#f3f3fa'); g.addColorStop(.45, '#b9b8d0'); g.addColorStop(.7, '#ffffff'); g.addColorStop(1, '#7f7fa2'); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = ink;
  c.beginPath(); c.moveTo(-80, -30); c.lineTo(-76, 34); c.quadraticCurveTo(0, 62, 76, 34); c.lineTo(80, -30); c.closePath(); c.fillStyle = g; c.fill(); c.stroke(); c.lineWidth = ink * .7; c.beginPath(); c.moveTo(-79, -8); c.quadraticCurveTo(0, 20, 79, -8); c.stroke(); c.lineWidth = ink;
  c.beginPath(); c.ellipse(0, -30, 80, 24, 0, 0, 7); c.fillStyle = open > .02 ? '#6d6a90' : g; c.fill(); c.stroke();
  if (open > .02) { c.save(); c.beginPath(); c.rect(-90, -120, 180, 92); c.ellipse(0, -30, 78, 22, 0, 0, 7); c.clip(); c.fillStyle = '#d9562f'; c.beginPath(); c.ellipse(52, -36, 24, 13, 0, 0, 7); c.fill(); c.lineWidth = ink * .7; c.stroke(); c.fillStyle = '#6fae3e'; for (const [q, w] of [[44, -41], [58, -35], [50, -31]]) { c.beginPath(); c.ellipse(q, w, 6, 4, .4, 0, 7); c.fill(); }
    for (let i = 0; i < 3; i++) { c.save(); c.translate(-20 + i * 5, -33 - i * 9); c.rotate(-.05 + i * .05); const r = c.createLinearGradient(-50, -16, 50, 18); r.addColorStop(0, '#fbe6b6'); r.addColorStop(1, '#dba75c'); c.beginPath(); c.ellipse(0, 0, 52, 17, 0, 0, 7); c.fillStyle = r; c.fill(); c.lineWidth = ink * .7; c.stroke(); if (i === 2) { c.fillStyle = 'rgba(158,92,34,.8)'; for (const [q, w, z] of [[-26, -3, 7], [-6, -8, 5], [10, 3, 8], [28, -4, 6], [-12, 7, 5], [34, 5, 4]]) { c.beginPath(); c.ellipse(q, w, z, z * .45, .1, 0, 7); c.fill(); } } c.restore(); } c.restore(); c.lineWidth = ink; c.beginPath(); c.ellipse(0, -30, 80, 24, 0, 0, Math.PI); c.stroke();
    c.save(); if (steam) c.strokeStyle = '#fff'; c.lineCap = 'round'; if (steam) for (let i = -1; i < 2; i++) { const p = (t * .5 + i * .33 + 1) % 1; c.globalAlpha = open * .7 * Math.sin(p * Math.PI); c.lineWidth = 8; c.beginPath(); for (let k = 0; k <= 10; k++) c.lineTo(i * 34 + Math.sin(k * .7 + t * 3 + i) * 9, -58 - p * 62 - k * 6); c.stroke(); } c.restore(); }
  c.save(); c.translate(-open * 8, -34 - open * 92); c.rotate(-open * .28); if (open < .98) { c.beginPath(); c.moveTo(-84, 2); c.lineTo(-82, -14); c.quadraticCurveTo(0, -46, 82, -14); c.lineTo(84, 2); c.quadraticCurveTo(0, 30, -84, 2); c.closePath(); c.fillStyle = g; c.globalAlpha = 1 - ramp(open, .8, .98); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-13, -44, 26, 14, 6); c.fill(); c.stroke(); } c.restore(); c.restore();
}
// extreme close-up of the hero's eye with a reflection painter
function eyeShot(c, o) { // o: zoom, open, t, brow, reflect(c)
  const g = c.createRadialGradient(W * .5, H * .4, 80, W * .5, H * .5, W * .72); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#f3ecfa'); g.addColorStop(1, '#c9b9e2'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H * .52); c.scale(o.zoom, o.zoom); c.rotate(o.rot || 0); const D = '#24025c'; c.lineCap = c.lineJoin = 'round';
  for (const [ex, k] of [[-760, 0], [0, 1]]) { const rx = 176, ry = 262 * Math.min(1.08, o.open), ly = -262 * o.open; c.save(); c.translate(ex, 0); const eg = c.createLinearGradient(0, -260, 0, 260); eg.addColorStop(0, '#1b0050'); eg.addColorStop(.55, '#2c0a78'); eg.addColorStop(1, '#6a45cf'); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fillStyle = eg; c.fill(); c.save(); c.clip(); const ig = c.createRadialGradient(0, 120, 10, 0, 90, 220); ig.addColorStop(0, 'rgba(150,112,255,.65)'); ig.addColorStop(1, 'rgba(150,112,255,0)'); c.fillStyle = ig; c.fillRect(-200, -280, 400, 560); if (k && o.reflect) o.reflect(c); c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-78, -128, 38, 0, 7); c.fill(); c.beginPath(); c.arc(46, 140, 17, 0, 7); c.fill();
    c.strokeStyle = D; c.lineWidth = 46; c.beginPath(); c.moveTo(-250, ly + 78); c.quadraticCurveTo(-140, ly - 4, 0, ly - 6); c.quadraticCurveTo(140, ly - 4, 250, ly + 78); c.stroke(); c.lineWidth = 50; c.beginPath(); const by = ly - 150 - o.brow * 60; c.moveTo(-230, by + 66); c.quadraticCurveTo(0, by - 42, 230, by + 40); c.stroke(); c.restore(); }
  c.restore();
}
function iris(c, x, y, r, col = '#160040') { c.beginPath(); c.rect(-20, -20, W + 40, H + 40); c.moveTo(x + Math.max(0, r), y); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2, true); c.closePath(); c.fillStyle = col; c.fill('evenodd'); }

// ---------- additive TOI-style kinetic VFX & transition helpers ----------
function speedLines(c, cx = W / 2, cy = H / 2, t = 0, o = {}) {
  const n = o.n ?? 42, rIn = Math.max(40, o.rIn ?? H * .34), rOut = o.rOut ?? W * .9, col = o.col || '#ffffff', a = o.a ?? .72, spd = o.speed ?? 14;
  c.save(); c.translate(cx, cy); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + (hash(i * 3.7) - .5) * .09 + Math.floor(t * spd) * .031;
    const j = hash(i * 11.3 + Math.floor(t * spd) * 7.1), len = rIn * (1 + j * .45), w = (o.w ?? 6) * (.45 + j * 1.15);
    c.globalAlpha = a * (.45 + j * .55); c.lineWidth = w;
    c.beginPath(); c.moveTo(Math.cos(ang) * len, Math.sin(ang) * len); c.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut); c.stroke();
  }
  c.restore();
}
function motionGhost(c, drawFn, o = {}) {
  const count = o.count ?? 3, dx = o.dx ?? -28, dy = o.dy ?? 0, baseA = o.a ?? .28;
  for (let i = count; i >= 1; i--) { c.save(); c.globalAlpha = baseA * (1 - (i - 1) / (count + .4)); c.translate(dx * i, dy * i); drawFn(i); c.restore(); }
}
function impactFlash(c, k, col = '#ffffff', burst = true) {
  k = clamp(k); if (k <= .01) return;
  c.save(); c.globalAlpha = k * .82; c.fillStyle = col; c.fillRect(0, 0, W, H);
  if (burst) { c.translate(W / 2, H / 2); c.strokeStyle = INK; c.globalAlpha = k * .5; c.lineWidth = 10 * k; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .12, r0 = lerp(H * .65, H * .22, k), r1 = H * 1.2; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } }
  c.restore();
}
function fgWipe(c, u, o = {}) { // u in 0..1 sweeps a soft blurred foreground shape across the cut
  if (u <= 0 || u >= 1) return;
  const dir = o.dir ?? 1, w = o.w ?? 520, col = o.col || '#241438', tilt = o.tilt ?? -.08;
  const x = dir > 0 ? lerp(-w - 220, W + 220, ease.io(u)) : lerp(W + 220, -w - 220, ease.io(u));
  c.save(); c.filter = `blur(${Math.max(0, o.blur ?? 22)}px)`; c.globalAlpha = o.a ?? .96; c.fillStyle = col;
  c.translate(x + w / 2, H / 2); c.rotate(tilt); c.fillRect(-w / 2, -H * .75, w, H * 1.5); c.restore();
}
function sweatDrop(c, x, y, s = 1, t = 0) {
  const drop = (Math.sin(t * 2.2) * .5 + .5) * 10; c.save(); c.translate(x, y + drop * s); c.scale(s, s);
  const g = c.createLinearGradient(0, -32, 0, 22); g.addColorStop(0, '#c8f1ff'); g.addColorStop(1, '#58b4e8');
  c.beginPath(); c.moveTo(0, -32); c.bezierCurveTo(20, -6, 22, 18, 0, 22); c.bezierCurveTo(-22, 18, -20, -6, 0, -32); c.closePath();
  c.fillStyle = g; c.fill(); ol(c, 4.5); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-6, -4, 4, 8, .3, 0, 7); c.fill(); c.restore();
}
function angerVein(c, x, y, s = 1, t = 0) {
  const p = 1 + .1 * Math.sin(t * 14); c.save(); c.translate(x, y); c.scale(s * p, s * p); c.lineCap = 'round';
  for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2 + .25); c.beginPath(); c.moveTo(6, -24); c.quadraticCurveTo(6, -6, 24, -6); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.strokeStyle = '#e83e56'; c.lineWidth = 6.5; c.stroke(); c.restore(); }
  c.restore();
}
function shockBurst(c, x, y, r = 95, s = 1, t = 0) {
  const p = Math.max(0, s * (1 + .08 * Math.sin(t * 18))); if (p < .02) return;
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = -Math.PI * .82 + i * .36; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 34 * p), Math.sin(a) * (r + 34 * p)); c.strokeStyle = INK; c.lineWidth = 13; c.stroke(); c.strokeStyle = '#ffd55c'; c.lineWidth = 6.5; c.stroke(); }
  c.restore();
}
function sparkleBurst(c, x, y, r = 72, s = 1, t = 0) {
  c.save(); c.translate(x, y); c.fillStyle = '#fff9d6'; c.strokeStyle = INK; c.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    const u = (t * 1.4 + i * .33) % 1, k = Math.max(0, Math.sin(u * Math.PI) * s * (i === 0 ? 1 : .68)); if (k < .04) continue;
    const ox = (i - 1) * r * .72, oy = (i === 1 ? -r * .5 : r * .18), sz = 24 * k;
    c.save(); c.translate(ox, oy); c.beginPath(); c.moveTo(0, -sz); c.quadraticCurveTo(0, 0, sz, 0); c.quadraticCurveTo(0, 0, 0, sz); c.quadraticCurveTo(0, 0, -sz, 0); c.quadraticCurveTo(0, 0, 0, -sz); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  c.restore();
}
function splitPanel(c, drawL, drawR, o = {}) {
  const split = clamp(o.split ?? .5, .2, .8), skew = o.skew ?? 90, x0 = W * split + skew, x1 = W * split - skew;
  c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(x0, 0); c.lineTo(x1, H); c.lineTo(0, H); c.closePath(); c.clip(); drawL(c); c.restore();
  c.save(); c.beginPath(); c.moveTo(x0, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(x1, H); c.closePath(); c.clip(); drawR(c); c.restore();
  c.save(); c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, H); c.strokeStyle = INK; c.lineWidth = o.barW ?? 22; c.stroke(); c.strokeStyle = o.accent || '#5fe0f5'; c.lineWidth = Math.max(2, (o.barW ?? 22) * .28); c.stroke(); c.restore();
}
function whisperWave(c, x, y, dir = 1, t = 0, a = .8, col = '#6f89c9') {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3) % 1, R = lerp(24, 96, u), al = Math.sin(u * Math.PI) * a; if (al < .03) continue; c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lerp(8, 3, u); c.beginPath(); const mid = dir >= 0 ? 0 : Math.PI; c.arc(0, 0, R, mid - .48, mid + .48); c.stroke(); }
  c.restore();
}
module.exports = { grade, motes, hearing, bubble, tiffin, eyeShot, iris, speedLines, motionGhost, impactFlash, fgWipe, sweatDrop, angerVein, shockBurst, sparkleBurst, splitPanel, whisperWave, ICON, ol };
