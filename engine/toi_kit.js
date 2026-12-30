// toi_kit.js - measured @toi-histoire visual devices (additive; leaves engine/realism.js v2 completely untouched)
const { W, H, INK, clamp, lerp, ease, hash, rgba } = require('./core');

function _ol(c, w = 5) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); }

// 1. Floating world-space value popup (+1 $, 0 $, -1 YR, etc.) beside shoes/hands
function valuePop(c, x, y, text, u = 0.25, o = {}) {
  u = clamp(u); if (u <= 0 || u >= 1) return;
  const rise = (o.rise ?? 86) * ease.out(u);
  const pop = u < 0.16 ? ease.back(u / 0.16) : 1;
  const fade = u > 0.72 ? 1 - (u - 0.72) / 0.28 : 1;
  const col = o.col || (String(text).startsWith('0') ? '#8fa1c7' : String(text).startsWith('-') ? '#ef4d60' : '#4fe070');
  const sz = Math.round((o.size ?? 54) * Math.max(0.05, pop));
  c.save(); c.globalAlpha = clamp(fade) * (o.a ?? 1);
  c.translate(x, y - rise); c.rotate(o.rot ?? -0.04);
  c.font = `900 ${sz}px "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = Math.max(6, sz * 0.24); c.strokeText(text, 0, 0);
  c.fillStyle = col; c.fillText(text, 0, 0);
  c.restore();
}

// 2. First-person cartoon hand holding glossy smartphone with optional faint hero face reflection
function phonePOV(c, o = {}) {
  const x = o.x ?? W * 0.5, y = o.y ?? H * 0.54, s = o.s ?? 1, rot = o.rot ?? -0.05;
  const w = 310, h = 580, screenCol = o.screenBg || '#251a40';
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  // wrist & sleeve entering from bottom-right (tucked seamlessly behind palm)
  c.save(); c.fillStyle = o.sleeveCol || '#0049cf'; c.beginPath();
  c.moveTo(64, h * 0.34); c.lineTo(176, h * 0.31); c.lineTo(298, h * 0.85); c.lineTo(164, h * 0.89); c.closePath();
  c.fill(); _ol(c, 8); c.restore();
  // palm behind phone right edge
  c.beginPath(); c.ellipse(144, 118, 66, 118, 0.1, 0, 7); c.fillStyle = '#f1ebf8'; c.fill(); _ol(c, 7);
  // phone body
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 38); c.fillStyle = '#1b1038'; c.fill(); _ol(c, 10);
  // glossy screen with layered sunset wallpaper (measured in vid2_hand_phone.jpg)
  c.save(); c.beginPath(); c.roundRect(-w / 2 + 16, -h / 2 + 22, w - 32, h - 44, 24);
  const sg = c.createLinearGradient(0, -h / 2, 0, h / 2);
  sg.addColorStop(0, o.topCol || '#433568'); sg.addColorStop(0.58, screenCol); sg.addColorStop(0.76, o.midCol || '#d89b8a'); sg.addColorStop(1, '#3b2c5c');
  c.fillStyle = sg; c.fill(); c.clip();
  if (o.wallpaper !== false) {
    c.fillStyle = 'rgba(255,232,190,0.88)'; c.beginPath(); c.arc(76, 86, 36, 0, 7); c.fill();
    for (const [yy, col] of [[146, '#9c6896'], [196, '#6f487c'], [246, '#462c60']]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(-w, h); c.lineTo(-w, yy);
      c.bezierCurveTo(-w * 0.25, yy - 24, w * 0.25, yy + 26, w, yy - 12); c.lineTo(w, h); c.closePath(); c.fill();
    }
  }
  // hero faint face reflection inside glass with acting brows/eyes (measured in vid2_hand_phone.jpg!)
  if (o.reflectFace !== false) {
    const rAsym = o.reflectAsym ?? 0.22;
    c.save(); c.globalAlpha = o.reflectA ?? 0.16; c.fillStyle = '#e8dfff';
    c.beginPath(); c.arc(0, -112, 82, 0, 7); c.fill();
    c.fillStyle = '#241442'; c.strokeStyle = '#241442'; c.lineCap = 'round';
    // acting brows (left flat, right tilted curious)
    c.lineWidth = 7;
    c.beginPath(); c.moveTo(-42, -138); c.lineTo(-14, -138); c.stroke();
    c.beginPath(); c.moveTo(14, -136); c.lineTo(42, -142 - rAsym * 18); c.stroke();
    // left eye slightly half-lid, right eye open with highlight dot
    c.beginPath(); c.ellipse(-28, -114, 11, 10, 0, 0, Math.PI); c.fill();
    c.beginPath(); c.ellipse(28, -114, 11, 14, 0, 0, 7); c.fill();
    c.fillStyle = '#d9cef5'; c.beginPath(); c.arc(-28, -111, 3, 0, 7); c.arc(28, -110, 3.5, 0, 7); c.fill();
    // tiny mouth dot
    c.fillStyle = '#241442'; c.beginPath(); c.ellipse(0, -82, 8, 5, 0, 0, 7); c.fill();
    c.restore();
  }
  // top speaker notch + tiny signal bars
  c.fillStyle = '#110924'; c.beginPath(); c.roundRect(-48, -h / 2 + 28, 96, 14, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 3; i++) c.fillRect(88 + i * 7, -h / 2 + 39 - i * 3, 4, 4 + i * 3);
  // optional big title/counter & crisp notification banner with coin icon + subText
  if (o.title) {
    c.fillStyle = o.titleCol || '#ffffff'; c.font = '900 62px "DejaVu Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.title, 0, -172);
  }
  if (o.cardText) {
    c.beginPath(); c.roundRect(-124, -64, 248, 86, 18); c.fillStyle = '#f8f8ff'; c.fill(); _ol(c, 4.5);
    c.beginPath(); c.roundRect(-108, -46, 52, 52, 12); c.fillStyle = '#2b2060'; c.fill(); _ol(c, 3);
    c.fillStyle = '#f2c94c'; c.beginPath(); c.arc(-82, -20, 17, 0, 7); c.fill(); _ol(c, 2.5);
    c.fillStyle = '#8b630c'; c.font = '900 19px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', -82, -19);
    if (o.subText) { c.fillStyle = '#6b6588'; c.font = '700 16px "DejaVu Sans", sans-serif'; c.textAlign = 'left'; c.fillText(o.subText, -44, -40); }
    c.fillStyle = o.cardCol || '#29a853'; c.font = '900 36px "DejaVu Sans", sans-serif';
    c.textAlign = 'left'; c.fillText(o.cardText, -44, o.subText ? -10 : -20);
  }
  if (o.drawScreen) o.drawScreen(c, w - 32, h - 44);
  // diagonal glass sheen
  const sh = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  sh.addColorStop(0.28, 'rgba(255,255,255,0)'); sh.addColorStop(0.36, 'rgba(255,255,255,.12)');
  sh.addColorStop(0.45, 'rgba(255,255,255,0)');
  c.fillStyle = sh; c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
  // gripping thumb (right side) & fingers curling left edge
  c.beginPath(); c.ellipse(134, 96, 54, 28, -0.45, 0, 7); c.fillStyle = '#f1ebf8'; c.fill(); _ol(c, 7);
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.ellipse(-w / 2 - 4, -22 + i * 48, 28, 20, 0.12, 0, 7);
    c.fillStyle = '#f1ebf8'; c.fill(); _ol(c, 6.5);
  }
  c.restore();
}

// 3. Cartoon pointing hand tapping a blueprint card, calendar, or checklist item
function pointFinger(c, x, y, ang = -0.6, s = 1, sleeveCol = '#0049cf') {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  c.fillStyle = sleeveCol; c.beginPath(); c.moveTo(-22, 165); c.lineTo(36, 165); c.lineTo(28, 300); c.lineTo(-34, 300); c.closePath(); c.fill(); _ol(c, 6.5);
  // index finger pointing up to (0,0)
  c.beginPath(); c.roundRect(-16, -6, 32, 118, 16); c.fillStyle = '#f1ebf8'; c.fill(); _ol(c, 6);
  // curled palm + folded fingers
  c.beginPath(); c.ellipse(6, 118, 48, 52, 0, 0, 7); c.fillStyle = '#f1ebf8'; c.fill(); _ol(c, 6.5);
  for (const fx of [18, 36]) { c.beginPath(); c.ellipse(fx, 96, 18, 22, 0.15, 0, 7); c.fillStyle = '#f1ebf8'; c.fill(); _ol(c, 5.5); }
  c.restore();
}

// 4. Clean white/cream blueprint explainer card (used whenever explaining rules/math/plans!)
function diagramCard(c, title, drawFn, o = {}) {
  const bg = o.bg || '#e8eef8', paper = o.paper || '#f9f6ee', grid = o.grid || 'rgba(56,92,168,0.12)';
  c.save(); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // card shadow
  const mx = o.mx ?? 120, my = o.my ?? 88, cw = W - mx * 2, ch = H - my * 2;
  c.fillStyle = 'rgba(36,5,92,0.14)'; c.beginPath(); c.roundRect(mx + 14, my + 18, cw, ch, 26); c.fill();
  c.beginPath(); c.roundRect(mx, my, cw, ch, 26); c.fillStyle = paper; c.fill(); _ol(c, 9);
  c.save(); c.clip();
  // blueprint grid
  c.strokeStyle = grid; c.lineWidth = 2;
  for (let x = mx; x < mx + cw; x += 48) { c.beginPath(); c.moveTo(x, my); c.lineTo(x, my + ch); c.stroke(); }
  for (let y = my; y < my + ch; y += 48) { c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + cw, y); c.stroke(); }
  if (title) {
    c.fillStyle = o.accent || '#22469e'; c.fillRect(mx, my, cw, 82);
    c.fillStyle = '#ffffff'; c.font = '900 36px "DejaVu Sans", sans-serif';
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(title, mx + 36, my + 42);
  }
  if (drawFn) drawFn(c, mx + 36, my + (title ? 104 : 36), cw - 72, ch - (title ? 140 : 72));
  c.restore(); c.restore();
}

// 5. Security-camera / night-vision CCTV overlay (desaturated tint + REC dot + running clock)
function cctvOverlay(c, o = {}) {
  const t = o.t ?? 0, camLabel = o.label || 'CAM 03', night = o.night !== false;
  c.save();
  // color wash (cool teal-grey for night vision, amber-olive for bunker hallway)
  c.fillStyle = night ? 'rgba(18, 42, 54, 0.36)' : 'rgba(62, 58, 42, 0.24)'; c.fillRect(0, 0, W, H);
  // subtle scanlines
  c.fillStyle = 'rgba(0,0,0,0.09)';
  for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5);
  // vignette
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.65);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,14,22,0.58)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  // corner brackets
  c.strokeStyle = 'rgba(235,248,255,0.72)'; c.lineWidth = 4; const b = 56, p = 44;
  for (const [cx, cy, dx, dy] of [[p, p, 1, 1], [W - p, p, -1, 1], [p, H - p, 1, -1], [W - p, H - p, -1, -1]]) {
    c.beginPath(); c.moveTo(cx, cy + dy * b); c.lineTo(cx, cy); c.lineTo(cx + dx * b, cy); c.stroke();
  }
  // labels
  c.font = '700 32px "DejaVu Sans Mono", monospace'; c.fillStyle = 'rgba(240,248,255,0.92)';
  c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(camLabel, p + 22, p + 16);
  const blink = Math.floor(t * 2) % 2 === 0;
  c.textAlign = 'right';
  if (blink) { c.fillStyle = '#ff3b4f'; c.beginPath(); c.arc(W - p - 104, p + 31, 11, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(240,248,255,0.92)'; c.fillText('REC', W - p - 24, p + 16);
  // clock HH:MM:SS
  const baseSec = o.startSec ?? (2 * 3600 + 14 * 60 + 8);
  const sTot = Math.floor(baseSec + t * (o.speed ?? 1));
  const hh = String(Math.floor(sTot / 3600) % 24).padStart(2, '0');
  const mm = String(Math.floor(sTot / 60) % 60).padStart(2, '0');
  const ss = String(sTot % 60).padStart(2, '0');
  c.textBaseline = 'bottom'; c.fillText(`${hh}:${mm}:${ss}`, W - p - 24, H - p - 14);
  c.restore();
}

// 6. Soft back-halo separating indigo-outlined white heads from dark bunker/night sets
function headHalo(c, x, y, r, col = '#b8c8ff', a = 0.28) {
  c.save(); const g = c.createRadialGradient(x, y, r * 0.55, x, y, r * 1.65);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.65, 0, 7); c.fill(); c.restore();
}

// 7. Diagonal window-mullion light slats projected across bedroom/living floors
function windowSlats(c, x, y, w, h, o = {}) {
  const col = o.col || '255,224,142', a = o.a ?? 0.34, skew = o.skew ?? 120, n = o.n ?? 3;
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = a;
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    const px = x + i * sw + 8, pw = sw * 0.78;
    const g = c.createLinearGradient(px, y, px + skew, y + h);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0.12)`);
    c.fillStyle = g; c.beginPath();
    c.moveTo(px, y); c.lineTo(px + pw, y); c.lineTo(px + pw + skew, y + h); c.lineTo(px + skew, y + h);
    c.closePath(); c.fill();
  }
  c.restore();
}

// 8. Foreground dark grass blades for instant depth & foot occlusion in night/exterior shots
function fgGrass(c, t = 0, o = {}) {
  const n = o.n ?? 42, col = o.col || '#142438', hMax = o.h ?? 150, a = o.a ?? 0.88;
  c.save(); c.fillStyle = col; c.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const bx = (i / n) * (W + 80) - 40 + (hash(i * 3.1) - 0.5) * 40;
    const bh = hMax * (0.45 + 0.65 * hash(i * 7.7));
    const sway = Math.sin(t * 1.4 + i * 0.7) * 12 + (hash(i * 2.3) - 0.5) * 28;
    const bw = 10 + 12 * hash(i * 5.9);
    c.beginPath(); c.moveTo(bx - bw / 2, H + 10); c.quadraticCurveTo(bx + sway * 0.4, H - bh * 0.55, bx + sway, H - bh);
    c.quadraticCurveTo(bx + sway * 0.4 + bw * 0.45, H - bh * 0.55, bx + bw / 2, H + 10); c.closePath(); c.fill();
  }
  c.restore();
}

// 9. Animated progress/wealth line chart card (e.g. "$500,000 earned")
function stepChart(c, x, y, w, h, pts, title, o = {}) {
  const u = clamp(o.progress ?? 1), accent = o.accent || '#4de07c';
  c.save(); c.translate(x, y);
  c.beginPath(); c.roundRect(0, 0, w, h, 24); c.fillStyle = '#1d1b36'; c.fill(); _ol(c, 8);
  c.fillStyle = '#e8ecf8'; c.font = '700 28px "DejaVu Sans", sans-serif'; c.textAlign = 'left'; c.fillText(title || '', 34, 48);
  if (o.bigText) { c.fillStyle = accent; c.font = '900 48px "DejaVu Sans", sans-serif'; c.fillText(o.bigText, 34, 102); }
  const px0 = 42, py0 = 140, pw = w - 84, ph = h - 180;
  c.strokeStyle = 'rgba(255,255,255,0.1)'; c.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { const gy = py0 + ph * (i / 4); c.beginPath(); c.moveTo(px0, gy); c.lineTo(px0 + pw, gy); c.stroke(); }
  if (pts && pts.length > 1) {
    const mx = Math.max(...pts, 1), count = Math.max(2, Math.round(pts.length * u));
    c.beginPath();
    for (let i = 0; i < count; i++) { const px = px0 + pw * (i / (pts.length - 1)), py = py0 + ph * (1 - pts[i] / mx); i ? c.lineTo(px, py) : c.moveTo(px, py); }
    const lastX = px0 + pw * ((count - 1) / (pts.length - 1));
    c.strokeStyle = accent; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.stroke();
    c.lineTo(lastX, py0 + ph); c.lineTo(px0, py0 + ph); c.closePath();
    const g = c.createLinearGradient(0, py0, 0, py0 + ph); g.addColorStop(0, rgba(accent, 0.36)); g.addColorStop(1, rgba(accent, 0.02));
    c.fillStyle = g; c.fill();
  }
  c.restore();
}

// 10. Dramatic white-bloom opening flash (vid1_iq frame 0.0-1.5s fade-in!)
function bloomFadeIn(c, u, col = '#fffdf5') {
  if (u >= 1) return; const a = Math.pow(clamp(1 - u), 1.8);
  c.save(); c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore();
}

// 11. Subtle vertical grime/rain streaks on glass doors/windows (vid1_iq/key_02.jpg!)
function glassStreaks(c, o = {}) {
  const n = o.n ?? 26, a = o.a ?? 0.14, col = o.col || '#ffffff';
  c.save(); c.strokeStyle = col; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = hash(i * 4.3) * W, w = 1.5 + hash(i * 9.1) * 5.5;
    c.globalAlpha = a * (0.35 + 0.65 * hash(i * 2.7)); c.lineWidth = w;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (hash(i * 6.1) - 0.5) * 14, H); c.stroke();
  }
  c.restore();
}

// 12. Clean warm/cool radial insert void (vid1_iq/key_05.jpg 4-hand key pledge!)
function insertVoid(c, inner = '#f7ebd4', outer = '#bfa074') {
  const g = c.createRadialGradient(W * 0.5, H * 0.48, 80, W * 0.5, H * 0.5, W * 0.68);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

module.exports = { valuePop, phonePOV, pointFinger, diagramCard, cctvOverlay, headHalo, windowSlats, fgGrass, stepChart, bloomFadeIn, glassStreaks, insertVoid };
