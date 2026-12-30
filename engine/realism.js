// realism.js - 12-pass cinematic realism toolkit for toi-style 2D-in-3D films.
// Adapted from the 12-step photoreal pipeline (Pandora progression):
//   01 HDRI Sky        02 Water/Wet Sheen   03 Planar Reflection  04 Surface Textures
//   05 Normal Relief   06 Soft Shadows      07 Ambient Occlusion  08 Gravity Particles
//   09 Glass Env Map   10 Volumetric Light  11 Bounce Light (GI)  12 Filmic Color Grade
// All heavy textures/grain are cached once at init so 1080p renders stay fast on CPU.
const { W, H, INK, clamp, lerp, ease, ramp, hash, noise, mix, rgba, poly, seg, clip3, trace, vgrad, layer, createCanvas } = require('./core');
const F = require('./fx');
const TAU = Math.PI * 2;
const ol = F.ol;

// ---------- 12. COLOR GRADE PRESETS (warm highlights, cool sky shadows, clean whites) ----------
const ACT_GRADE = {
  morning:  { bloom: 0.16, vig: 0.30, punch: 0.44, tone: 'rgba(182,114,64,0.22)', shadowTint: 'rgba(42,38,88,0.08)', hiTint: 'rgba(255,222,168,0.08)', contrast: 0.08, grain: 0.09 },
  daylight: { bloom: 0.11, vig: 0.34, punch: 0.42, tone: 'rgba(122,70,104,0.24)', shadowTint: 'rgba(34,44,98,0.06)', hiTint: 'rgba(255,238,205,0.05)', contrast: 0.07, grain: 0.08 },
  betrayal: { bloom: 0.17, vig: 0.50, punch: 0.48, tone: 'rgba(168,26,56,0.34)', shadowTint: 'rgba(54,10,48,0.14)', hiTint: 'rgba(255,140,120,0.08)', contrast: 0.11, grain: 0.11 },
  silence:  { bloom: 0.05, vig: 0.54, punch: 0.40, tone: 'rgba(38,48,132,0.40)', shadowTint: 'rgba(18,22,72,0.24)', hiTint: 'rgba(180,208,255,0.05)', contrast: 0.10, grain: 0.10 },
  kindness: { bloom: 0.18, vig: 0.32, punch: 0.44, tone: 'rgba(150,116,66,0.20)', shadowTint: 'rgba(30,52,78,0.07)', hiTint: 'rgba(225,255,228,0.07)', contrast: 0.07, grain: 0.08 },
  night:    { bloom: 0.12, vig: 0.52, punch: 0.44, tone: 'rgba(42,56,136,0.38)', shadowTint: 'rgba(16,22,68,0.18)', hiTint: 'rgba(195,225,255,0.06)', contrast: 0.12, grain: 0.10 },
};
const actGrade = (name, extra = {}) => ({ ...(ACT_GRADE[name] || ACT_GRADE.daylight), ...extra });

// Headroom safety clamp for floating graphics/badges
const safeY = (y, pad = 96) => clamp(y, pad, H - pad);

// ---------- 01. HDRI SKY DOME (warm/cool directional sky + non-burnt detailed clouds) ----------
function skyDome(c, x, y, w, h, preset = 'golden', sunX = 0.72, sunY = 0.58) {
  const P = {
    golden:   ['#5e8ec4', '#a8bed8', '#f5cfa0', '#ffaa6d', '#fff0ca'],
    day:      ['#4b8dd6', '#8cc2ec', '#d4ebfa', '#eef6fc', '#fffbe6'],
    overcast: ['#5b6a88', '#8391ac', '#b6bfd0', '#d0d5e0', '#eef0f5'],
    night:    ['#0e1538', '#1d2864', '#384688', '#5260a2', '#fff8d6'],
  }[preset] || ['#5e8ec4', '#a8bed8', '#f5cfa0', '#ffaa6d', '#fff0ca'];
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, P[0]); g.addColorStop(0.42, P[1]); g.addColorStop(0.76, P[2]); g.addColorStop(1, P[3]);
  c.fillStyle = g; c.fillRect(x, y, w, h);
  // Soft directional sun/moon radiance (kept below pure white clipping so sky holds detail)
  const sx = x + w * sunX, sy = y + h * sunY, sr = Math.max(w, h) * 0.42;
  const sg = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
  sg.addColorStop(0, rgba(P[4], preset === 'night' ? 0.85 : 0.72));
  sg.addColorStop(0.14, rgba(P[4], 0.42));
  sg.addColorStop(0.45, rgba(P[2], 0.18));
  sg.addColorStop(1, rgba(P[2], 0));
  c.fillStyle = sg; c.fillRect(x, y, w, h);
  // Layered shaded clouds (lit underside toward sun, cool belly away)
  for (let i = 0; i < 6; i++) {
    const cx = x + w * (0.08 + 0.84 * hash(i * 17 + 2)), cy = y + h * (0.18 + 0.42 * hash(i * 29 + 5));
    const rw = w * (0.11 + 0.08 * hash(i * 7 + 3)), rh = rw * 0.32;
    c.fillStyle = preset === 'night' ? 'rgba(90,104,165,0.28)' : 'rgba(130,136,168,0.24)';
    c.beginPath(); c.ellipse(cx, cy + rh * 0.25, rw, rh * 0.85, 0, 0, TAU); c.fill();
    c.fillStyle = preset === 'night' ? 'rgba(195,212,248,0.25)' : 'rgba(255,244,224,0.68)';
    c.beginPath(); c.ellipse(cx + (sunX - 0.5) * rw * 0.22, cy, rw * 0.92, rh * 0.78, 0, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------- 02. WATER / WET-SURFACE SHEEN (dual-frequency scroll + Fresnel horizon lift) ----------
function wetSheen(c, x, y, w, h, t = 0, o = {}) {
  const near = o.near || '#0b3440', far = o.far || '#2f7f80', a = o.a ?? 0.22;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  // Fresnel-style depth gradient fading softly from 0 at horizon to subtle sheen near camera
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba(far, 0));
  g.addColorStop(0.22, rgba(far, a * 0.72));
  g.addColorStop(0.65, rgba(mix(far, near, 0.5), a * 0.42));
  g.addColorStop(1, rgba(near, a * 0.22));
  c.fillStyle = g; c.fillRect(x, y, w, h);
  // Dual-direction scrolling micro-ripples so no grid repeats
  c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 14; i++) {
    const p1 = ((i / 14) + t * 0.035) % 1;
    const p2 = ((i * 0.37) - t * 0.022 + 10) % 1;
    const ry = y + h * lerp(0.08, 0.96, Math.pow(p1, 1.35));
    const rx = x + w * p2;
    const rw = lerp(w * 0.08, w * 0.26, p1), rh = lerp(2, 6, p1);
    c.fillStyle = `rgba(215,242,255,${a * 0.55 * Math.sin(p1 * Math.PI)})`;
    c.beginPath(); c.ellipse(rx, ry, rw, rh, 0, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------- 03. PLANAR REFLECTION (clipped vertically below waterline/glass with optional ripple) ----------
function planarReflect(c, yLine, drawFn, o = {}) {
  const a = o.a ?? 0.24, blur = o.blur ?? 2.5, h = o.h ?? 380, tint = o.tint || '#2d4575';
  const l = layer('prefl');
  const q = l.c;
  q.save();
  q.translate(0, yLine * 2);
  q.scale(1, -1);
  if (o.wave) q.translate(Math.sin((o.t || 0) * 2.2) * o.wave, 0);
  drawFn(q);
  q.restore();
  c.save();
  c.beginPath(); c.rect(o.x ?? 0, yLine, o.w ?? W, h); c.clip();
  c.globalAlpha *= a;
  if (blur > 0.2) c.filter = `blur(${blur}px)`;
  c.drawImage(l.cv, 0, 0);
  c.filter = 'none';
  // Fade reflection out with distance from waterline (Fresnel attenuation)
  const fg = c.createLinearGradient(0, yLine, 0, yLine + h);
  fg.addColorStop(0, rgba(tint, 0.0));
  fg.addColorStop(1, rgba(tint, 0.85));
  c.globalAlpha = 0.65;
  c.fillStyle = fg; c.fillRect(o.x ?? 0, yLine, o.w ?? W, h);
  c.restore();
}

// ---------- 04. PROCEDURAL SURFACE TEXTURES (cached once; no flat plastic surfaces) ----------
const TEX = {};
function surfaceTex(kind = 'plaster') {
  if (TEX[kind]) return TEX[kind];
  const S = 256, cv = createCanvas(S, S), q = cv.getContext('2d');
  if (kind === 'plaster') {
    q.fillStyle = 'rgb(128,128,128)'; q.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const x = hash(i * 13 + 1) * S, y = hash(i * 29 + 3) * S, r = 0.8 + hash(i * 7 + 5) * 2.4;
      const v = 108 + Math.floor(hash(i * 41 + 9) * 40);
      q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(x, y, r, r);
    }
  } else if (kind === 'wood') {
    q.fillStyle = 'rgb(132,126,122)'; q.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 2) {
      const v = 112 + Math.floor(18 * Math.sin(y * 0.14 + noise(y * 0.04, 3) * 2) + 10 * hash(y * 19));
      q.fillStyle = `rgb(${v},${v - 2},${v - 5})`; q.fillRect(0, y, S, 2);
    }
    for (let i = 0; i < 90; i++) {
      const x = hash(i * 11) * S, y = hash(i * 23) * S;
      q.fillStyle = 'rgba(70,55,42,0.28)'; q.fillRect(x, y, 22 + hash(i) * 48, 1.5);
    }
  } else if (kind === 'tile') {
    q.fillStyle = 'rgb(132,134,138)'; q.fillRect(0, 0, S, S);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const v = 118 + Math.floor(hash(r * 17 + k * 5) * 24);
      q.fillStyle = `rgb(${v},${v},${v + 2})`; q.fillRect(k * 64 + 2, r * 64 + 2, 60, 60);
      q.strokeStyle = 'rgba(92,96,112,0.65)'; q.lineWidth = 2; q.strokeRect(k * 64 + 1, r * 64 + 1, 62, 62);
    }
  } else if (kind === 'fabric') {
    q.fillStyle = 'rgb(128,128,128)'; q.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) {
      const v = ((x + y) / 4) % 2 ? 142 : 114;
      q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(x, y, 3, 3);
    }
  } else { // stone
    q.fillStyle = 'rgb(126,126,130)'; q.fillRect(0, 0, S, S);
    for (let i = 0; i < 600; i++) {
      const x = hash(i * 31) * S, y = hash(i * 17) * S, r = 2 + hash(i * 7) * 9;
      const v = 98 + Math.floor(hash(i * 13) * 60);
      q.fillStyle = `rgba(${v},${v},${v + 2},0.35)`;
      q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill();
    }
  }
  TEX[kind] = cv;
  return cv;
}
function applyTexture(c, x, y, w, h, kind = 'plaster', a = 0.08, scale = 1) {
  if (a <= 0.002) return;
  const t = surfaceTex(kind);
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.globalCompositeOperation = 'soft-light';
  c.globalAlpha *= a;
  const pat = c.createPattern(t, 'repeat');
  if (pat) {
    c.scale(scale, scale);
    c.fillStyle = pat;
    c.fillRect(x / scale, y / scale, w / scale, h / scale);
  }
  c.restore();
}

// ---------- 05. NORMAL-MAP RELIEF (directional bevel highlights + opposite shadow grooves) ----------
function reliefBevel(c, x, y, w, h, lightX = -1, lightY = -1, o = {}) {
  const lw = o.lw ?? 2.5, hi = o.hi ?? 0.24, sh = o.sh ?? 0.26;
  c.save();
  c.lineWidth = lw;
  // Lit edge facing sun/lamp
  c.strokeStyle = `rgba(255,250,238,${hi})`;
  c.beginPath();
  if (lightY <= 0) { c.moveTo(x, y); c.lineTo(x + w, y); } else { c.moveTo(x, y + h); c.lineTo(x + w, y + h); }
  if (lightX <= 0) { c.moveTo(x, y); c.lineTo(x, y + h); } else { c.moveTo(x + w, y); c.lineTo(x + w, y + h); }
  c.stroke();
  // Opposite cool shadow groove (never pure black!)
  c.strokeStyle = `rgba(22,18,58,${sh})`;
  c.beginPath();
  if (lightY <= 0) { c.moveTo(x, y + h); c.lineTo(x + w, y + h); } else { c.moveTo(x, y); c.lineTo(x + w, y); }
  if (lightX <= 0) { c.moveTo(x + w, y); c.lineTo(x + w, y + h); } else { c.moveTo(x, y); c.lineTo(x, y + h); }
  c.stroke();
  c.restore();
}

// ---------- 06. SOFT BLUE-TINTED SHADOWS (sky-filled indirect tint, never pure black) ----------
function contactShadow(c, x, y, rx, ry = rx * 0.22, o = {}) {
  const a = o.a ?? 0.44, col = o.col || '24,22,74'; // blue-indigo sky-tinted shadow
  c.save();
  if (o.castX || o.castY) {
    const cx = x + (o.castX || 0), cy = y + (o.castY || 0);
    const crx = Math.max(1, rx * (o.castScale ?? 1.55)), cry = Math.max(1, ry * 1.25);
    const cg = c.createRadialGradient(cx, cy, 0, cx, cy, crx);
    cg.addColorStop(0, `rgba(${col},${a * 0.56})`);
    cg.addColorStop(0.65, `rgba(${col},${a * 0.22})`);
    cg.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = cg;
    c.beginPath(); c.ellipse(cx, cy, crx, cry, o.rot || 0, 0, TAU); c.fill();
  }
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(1, rx));
  g.addColorStop(0, `rgba(${col},${a})`);
  g.addColorStop(0.6, `rgba(${col},${a * 0.46})`);
  g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g;
  c.beginPath(); c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU); c.fill();
  c.restore();
}

// ---------- 07. AMBIENT OCCLUSION (subtle contact crevices where surfaces meet) ----------
function cornerAO(c, x, y, w, h, o = {}) {
  const d = o.depth ?? 42, a = o.a ?? 0.26, col = o.col || '18,14,52';
  c.save();
  const top = o.top ?? false, bot = o.bot ?? true, left = o.left ?? false, right = o.right ?? false;
  if (bot) {
    const g = c.createLinearGradient(0, y + h - d, 0, y + h);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
    c.fillStyle = g; c.fillRect(x, y + h - d, w, d);
  }
  if (top) {
    const g = c.createLinearGradient(0, y, 0, y + d);
    g.addColorStop(0, `rgba(${col},${a * 0.85})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x, y, w, d);
  }
  if (left) {
    const g = c.createLinearGradient(x, 0, x + d, 0);
    g.addColorStop(0, `rgba(${col},${a * 0.8})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x, y, d, h);
  }
  if (right) {
    const g = c.createLinearGradient(x + w - d, 0, x + w, 0);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a * 0.8})`);
    c.fillStyle = g; c.fillRect(x + w - d, y, d, h);
  }
  c.restore();
}

// ---------- 08. GRAVITY PARTICLES & MIST (accelerated falling drops + outward mist bank) ----------
function gravityDrops(c, x, y, fallH, t, o = {}) {
  const n = o.n ?? 10, col = o.col || '165,226,255', g = 9.8, period = o.period ?? 1.15;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = ((t / period) + hash(i * 19 + 3)) % 1;
    const speed = Math.min(1, u * 1.4);
    const dy = fallH * (0.5 * u * u * 2.0); // real quadratic acceleration
    if (dy > fallH) continue;
    const dx = (hash(i * 11 + 1) - 0.5) * (o.spread ?? 12);
    const len = lerp(6, 26, speed) * (o.s ?? 1);
    c.strokeStyle = `rgba(${col},${(o.a ?? 0.72) * (1 - u * 0.35)})`;
    c.lineWidth = Math.max(1.5, 3.2 * (o.s ?? 1) * (1 - speed * 0.35));
    c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx, y + dy + len); c.stroke();
  }
  c.restore();
}
function mistBank(c, x, y, w, t, o = {}) {
  const n = o.n ?? 8, col = o.col || '215,235,255', a = o.a ?? 0.08;
  c.save();
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.14 + i / n) % 1);
    const mx = x + (hash(i * 7 + 1) - 0.5) * w + Math.sin(t * 0.4 + i) * 30;
    const my = y - u * 44;
    const r = (o.r ?? 110) * (0.7 + 0.6 * hash(i * 13));
    const g = c.createRadialGradient(mx, my, 0, mx, my, r);
    g.addColorStop(0, `rgba(${col},${a * Math.sin(u * Math.PI)})`);
    g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill();
  }
  c.restore();
}
function motesCalm(c, t, calm = 1, n = 26, col = '255,240,205', a = 0.5) {
  F.motes(c, t * clamp(calm, 0.05, 1.5), n, col, a);
}

// ---------- 09. ENVIRONMENT-MAPPED GLASS PANE (random panel tilt + occasional warm interior hint) ----------
function glassPane(c, x, y, w, h, seed = 1, o = {}) {
  const tilt = (hash(seed * 23) - 0.5) * 0.25;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  // Base glass tint + faint sky reflection gradient shifted per pane
  const g = c.createLinearGradient(x, y, x + w * (0.5 + tilt), y + h);
  g.addColorStop(0, rgba(o.skyTop || '#a9c9d2', o.a ?? 0.42));
  g.addColorStop(0.55, rgba(o.skyBot || '#6a8ea8', (o.a ?? 0.42) * 0.72));
  g.addColorStop(1, rgba('#1f3056', (o.a ?? 0.42) * 0.9));
  c.fillStyle = g; c.fillRect(x, y, w, h);
  // Warm interior lamp/curtain hint behind ~1 in 5 panes
  if (hash(seed * 37) > 0.78) {
    const ig = c.createRadialGradient(x + w * 0.5, y + h * 0.65, 2, x + w * 0.5, y + h * 0.65, Math.max(w, h) * 0.55);
    ig.addColorStop(0, 'rgba(255,214,140,0.34)'); ig.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = ig; c.fillRect(x, y, w, h);
  }
  // Unique angled sheen stripe so neighbouring panes never look cloned
  c.save();
  c.globalCompositeOperation = 'screen';
  const bx = x + w * (0.2 + 0.55 * hash(seed * 11));
  const sg = c.createLinearGradient(bx - 30, y, bx + 45 + tilt * 100, y + h);
  sg.addColorStop(0, 'rgba(255,255,255,0)');
  sg.addColorStop(0.45, 'rgba(235,248,255,0.18)');
  sg.addColorStop(0.55, 'rgba(255,255,255,0)');
  c.fillStyle = sg; c.fillRect(x, y, w, h);
  c.restore();
  c.restore();
}

// ---------- 10. VOLUMETRIC LIGHT + ATMOSPHERIC DEPTH HAZE ----------
function lightBeam(c, x0, y0, x1, y1, w0, w1, col = '255,236,190', a = 0.22) {
  if (a <= 0.005) return;
  const l = layer('rbeam', W / 4, H / 4), q = l.c;
  q.save(); q.scale(0.25, 0.25);
  const g = q.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, `rgba(${col},${a})`);
  g.addColorStop(0.65, `rgba(${col},${a * 0.36})`);
  g.addColorStop(1, `rgba(${col},0)`);
  q.fillStyle = g;
  q.beginPath();
  q.moveTo(x0 - w0 / 2, y0); q.lineTo(x0 + w0 / 2, y0);
  q.lineTo(x1 + w1 / 2, y1); q.lineTo(x1 - w1 / 2, y1);
  q.closePath(); q.fill(); q.restore();
  const m = layer('rbeamb', W / 4, H / 4);
  m.c.filter = 'blur(8px)'; m.c.drawImage(l.cv, 0, 0); m.c.filter = 'none';
  c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(m.cv, 0, 0, W, H); c.restore();
}
function depthHaze(c, yTop = 0, yBot = H * 0.65, col = '#d8e4ff', a = 0.14) {
  if (a <= 0.002) return;
  c.save();
  c.globalCompositeOperation = 'screen';
  const g = c.createLinearGradient(0, yTop, 0, yBot);
  g.addColorStop(0, rgba(col, a * 0.2));
  g.addColorStop(0.6, rgba(col, a));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, yTop, W, yBot - yTop);
  c.restore();
}

// ---------- 11. BOUNCE LIGHT (indirect GI color bleed onto faces, walls, ceilings) ----------
function bounceGlow(c, x, y, r, col = '#ffd8a0', a = 0.22) {
  if (r <= 2 || a <= 0.005) return;
  c.save();
  c.globalCompositeOperation = 'screen';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(0.55, rgba(col, a * 0.35));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.restore();
}

// Soft directional rim light / light-wrap crescent (no detached hard wire arc!)
function rimLight(c, x, y, r, side = -1, col = '#ffe8b8', a = 0.55) {
  if (r <= 2 || a <= 0.01) return;
  c.save();
  c.globalCompositeOperation = 'screen';
  const mid = side === 0 ? -Math.PI / 2 : side < 0 ? Math.PI : 0;
  const lx = x + Math.cos(mid) * r * 0.52, ly = y + Math.sin(mid) * r * 0.52;
  const g = c.createRadialGradient(lx, ly, r * 0.25, lx, ly, Math.max(1, r * 1.15));
  g.addColorStop(0, rgba(col, a * 0.34));
  g.addColorStop(0.55, rgba(col, a * 0.16));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r * 0.99, 0, TAU); c.fill();
  c.restore();
}

// Blurred foreground framing element (door jamb, locker edge, dark corner pillar)
function fgFrame(c, o = {}) {
  const side = o.side ?? -1, w = o.w ?? 165, blur = o.blur ?? 14, col = o.col || '#160a30', a = o.a ?? 0.62;
  const l = layer('fgfr', W / 2, H / 2), q = l.c;
  q.save(); q.scale(0.5, 0.5);
  q.filter = `blur(${Math.max(1, blur / 2)}px)`;
  q.fillStyle = col;
  const x = side < 0 ? -40 : W - w + 40;
  q.fillRect(x + (o.dx || 0), -60, w, H + 120);
  if (o.edge) {
    q.fillStyle = o.edge;
    q.fillRect(side < 0 ? x + w - 14 + (o.dx || 0) : x + (o.dx || 0), -60, 14, H + 120);
  }
  q.restore();
  c.save(); c.globalAlpha *= a; c.drawImage(l.cv, 0, 0, W, H); c.restore();
}

// ---------- 12. FILMIC GRADE (base bloom/vignette/grain + split-tone + contrast anchor) ----------
function filmicGrade(cv, c, f, o = {}) {
  // Subtle S-curve contrast punch removing grey veil while keeping highlights clean
  if (o.contrast) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = o.contrast * 0.55;
    c.fillStyle = '#0c0820';
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (o.shadowTint) {
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = o.shadowTint;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (o.hiTint) {
    c.save();
    c.globalCompositeOperation = 'screen';
    c.fillStyle = o.hiTint;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  F.grade(cv, c, f, o);
}

// Living micro-motion for eyes + subtle breathing/follow-through
function eyeLife(t, seed = 1, o = {}) {
  const amp = o.amp ?? 0.14;
  return {
    lookX: (o.lookX ?? 0) + noise(t * 0.85, seed * 7 + 1) * amp,
    lookY: (o.lookY ?? 0) + noise(t * 0.65, seed * 7 + 2) * amp * 0.6,
    asym: (o.asym ?? 0) + noise(t * 0.45, seed * 7 + 3) * (o.asymAmp ?? 0.03),
  };
}
function breath(t, seed = 0, amp = 1) {
  return {
    bob: Math.sin(t * 2.1 + seed) * 2.2 * amp,
    sway: Math.sin(t * 1.4 + seed * 0.7) * 2.4 * amp,
    string: Math.sin(t * 1.8 + seed * 1.3) * 0.18 * amp,
  };
}
function speedLines(c, x, y, v, col = '#ff5e78', o = {}) {
  if (v <= 0 || v >= 1) return;
  const count = o.n ?? 10, r0 = lerp(o.r0 ?? 80, o.r1 ?? 185, ease.out(v)), r1 = lerp((o.r0 ?? 80) + 32, (o.r1 ?? 185) + 115, ease.out(Math.min(1, v * 1.3)));
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const an = (i / count) * TAU + (o.rot || 0.22);
    c.globalAlpha = (1 - v) * (o.a ?? 1);
    for (const [lw, cc] of [[15, INK], [7, col]]) {
      c.strokeStyle = cc; c.lineWidth = lw * (1 - v * 0.45);
      c.beginPath(); c.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); c.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); c.stroke();
    }
  }
  c.restore();
}

// Diegetic glowing score badge with auto-headroom clamping
function scorePalette(v) {
  if (v >= 85) return { fill: '#10382d', edge: '#3ef0a4', glow: '62,240,164', txt: '#eafff5' };
  if (v >= 45) return { fill: '#1d2d52', edge: '#7ab8ff', glow: '122,184,255', txt: '#f2f7ff' };
  if (v >= 35) return { fill: '#3d2a16', edge: '#ffba49', glow: '255,186,73', txt: '#fff4df' };
  if (v >= 10) return { fill: '#3d1c1d', edge: '#ff7b47', glow: '255,123,71', txt: '#ffeae0' };
  return { fill: '#450c1e', edge: '#ff2b4a', glow: '255,43,74', txt: '#ffe6ea' };
}
function scoreBadge(c, x, y, val, s = 1, o = {}) {
  const a = o.a ?? 1;
  if (a <= 0.01 || s <= 0.01) return;
  const v = Math.round(clamp(val, 0, 100)), pal = o.col || scorePalette(v), pulse = o.pulse ?? 0;
  const str = o.text ?? String(v), w = (str.length >= 3 ? 116 : str.length === 2 ? 92 : 76) * (o.wMul || 1), h = 62;
  const cy = o.rawY ? y : safeY(y, o.pad ?? 92);
  c.save(); c.globalAlpha *= clamp(a, 0, 1);
  c.translate(x + (o.dx || 0), cy + (o.dy || 0)); c.rotate(o.rot || 0);
  c.scale(s * (1 + pulse * 0.07), s * (1 + pulse * 0.07));
  const gr = Math.max(0, 92 + pulse * 26);
  const g0 = c.createRadialGradient(0, 0, 0, 0, 0, gr);
  g0.addColorStop(0, `rgba(${pal.glow},${(o.glow ?? 0.55) * (0.85 + 0.15 * Math.sin(o.t || 0))})`);
  g0.addColorStop(1, `rgba(${pal.glow},0)`);
  c.fillStyle = g0; c.beginPath(); c.arc(0, 0, gr, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-10, h / 2 - 4); c.lineTo(0, h / 2 + 12); c.lineTo(10, h / 2 - 4); c.closePath();
  c.fillStyle = pal.fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 20);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, mix(pal.fill, '#ffffff', 0.16)); g.addColorStop(1, mix(pal.fill, '#09031c', 0.25));
  c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
  c.beginPath(); c.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 16); c.strokeStyle = pal.edge; c.lineWidth = 3.6; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.roundRect(-w / 2 + 12, -h / 2 + 8, w - 24, 12, 6); c.fill();
  c.fillStyle = pal.txt; c.font = `900 ${o.fontSize || 40}px "Liberation Sans", "DejaVu Sans", sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str, 0, 2);
  c.restore();
}

// Mirror condensation/fog with organic soft mist clearing & droplets (no hard wire oval!)
function mirrorFog(c, x, y, w, h, wipe = 0, t = 0, o = {}) {
  const amt = o.fog ?? 0.34;
  c.save();
  const fg = c.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * (0.22 + 0.14 * wipe), x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
  fg.addColorStop(0, `rgba(210,232,255,${amt * (1 - wipe * 0.92) * 0.42})`);
  fg.addColorStop(1, `rgba(186,216,248,${amt * 0.88})`);
  c.fillStyle = fg; c.fillRect(x, y, w, h);
  for (let i = 0; i < (o.drops ?? 16); i++) {
    const dx = x + w * (0.05 + 0.9 * hash(i * 13 + 3));
    const dy = y + h * (0.12 + 0.8 * hash(i * 19 + 7)) + Math.sin(t * 0.25 + i) * 1.4;
    c.fillStyle = 'rgba(225,242,255,0.30)';
    c.beginPath(); c.arc(dx, dy, 1.4 + 2.8 * hash(i * 11 + 1), 0, TAU); c.fill();
  }
  c.save(); c.globalCompositeOperation = 'screen';
  const sg = c.createLinearGradient(x, y, x + w, y + h * 0.85);
  sg.addColorStop(0, 'rgba(220,240,255,0)'); sg.addColorStop(0.28, 'rgba(220,240,255,0.11)');
  sg.addColorStop(0.35, 'rgba(220,240,255,0)'); sg.addColorStop(0.72, 'rgba(220,240,255,0.07)'); sg.addColorStop(1, 'rgba(220,240,255,0)');
  c.fillStyle = sg; c.fillRect(x, y, w, h); c.restore();
  c.restore();
}

// ---------- FULL 3D PERSPECTIVE BATHROOM (combines passes 02, 04, 05, 06, 07, 08, 09, 10, 11) ----------
function bathroom3D(c, cm, t, o = {}) {
  const L = -2.3, R = 2.3, ZN = -1.2, ZB = o.zb ?? 3.6, HI = 2.95;
  c.fillStyle = '#141c36'; c.fillRect(0, 0, W, H);
  // Ceiling + floor + walls
  poly(c, cm, [[L, HI, ZN], [L, HI, ZB], [R, HI, ZB], [R, HI, ZN]], q => vgrad(c, q, '#1b2442', '#263459'));
  poly(c, cm, [[L, 0, ZN], [L, 0, ZB], [R, 0, ZB], [R, 0, ZN]], q => vgrad(c, q, '#18213d', '#243055'));
  // Subtle ceramic tile texture + wet sheen on floor (02/04)
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
    const x0 = L + i * ((R - L) / 10), z0 = ZN + j * ((ZB - ZN) / 10);
    if ((i + j) % 2) poly(c, cm, [[x0, 0, z0], [x0 + 0.46, 0, z0], [x0 + 0.46, 0, z0 + 0.48], [x0, 0, z0 + 0.48]], 'rgba(130,165,220,0.09)');
  }
  for (let z = ZN; z <= ZB; z += 0.48) seg(c, cm, [L, 0, z], [R, 0, z], 'rgba(120,155,215,0.16)', 0.008, 0.5);
  for (let x = L; x <= R; x += 0.46) seg(c, cm, [x, 0, ZN], [x, 0, ZB], 'rgba(120,155,215,0.16)', 0.008, 0.5);
  // Walls
  poly(c, cm, [[L, 0, ZN], [L, HI, ZN], [L, HI, ZB], [L, 0, ZB]], q => vgrad(c, q, '#222e54', '#18213f'));
  poly(c, cm, [[R, 0, ZN], [R, HI, ZN], [R, HI, ZB], [R, 0, ZB]], q => vgrad(c, q, '#1f2b4e', '#151d38'));
  const bw = poly(c, cm, [[L, 0, ZB], [L, HI, ZB], [R, HI, ZB], [R, 0, ZB]], q => vgrad(c, q, '#314576', '#1f2d52'));
  // Back-wall tile texture variation + directional relief grout lines (04/05)
  for (let r = 0; r < 10; r++) for (let k = 0; k < 14; k++) {
    const x0 = L + k * 0.33, y0 = r * 0.30, v = hash(r * 31 + k * 7);
    if (v > 0.55) poly(c, cm, [[x0, y0, ZB - 0.003], [x0 + 0.32, y0, ZB - 0.003], [x0 + 0.32, y0 + 0.29, ZB - 0.003], [x0, y0 + 0.29, ZB - 0.003]], `rgba(170,205,255,${0.03 + 0.045 * (v - 0.55)})`);
  }
  for (let x = L; x <= R; x += 0.33) seg(c, cm, [x, 0, ZB - 0.004], [x, HI, ZB - 0.004], 'rgba(130,170,235,0.16)', 0.007, 0.5);
  for (let y = 0; y <= HI; y += 0.30) {
    seg(c, cm, [L, y + 0.008, ZB - 0.004], [R, y + 0.008, ZB - 0.004], 'rgba(220,238,255,0.11)', 0.004, 0.5); // lit lip (05)
    seg(c, cm, [L, y, ZB - 0.004], [R, y, ZB - 0.004], 'rgba(18,22,58,0.28)', 0.007, 0.5);                     // grout shadow (05)
  }
  // Surface ceramic micro-texture over walls (04)
  if (bw) applyTexture(c, bw.x0, bw.y0, bw.w, bw.h, 'plaster', 0.09);
  // Corner ambient occlusion where walls meet floor/ceiling (07)
  if (bw) cornerAO(c, bw.x0, bw.y0, bw.w, bw.h, { depth: 56, a: 0.34, top: true, bot: true, left: true, right: true, col: '10,12,42' });
  // Wall light switch + towel rail
  poly(c, cm, [[1.18, 1.18, ZB - 0.01], [1.18, 1.38, ZB - 0.01], [1.32, 1.38, ZB - 0.01], [1.32, 1.18, ZB - 0.01]], '#cfd9ec', INK, 1.6);
  poly(c, cm, [[1.22, 1.24, ZB - 0.015], [1.22, 1.32, ZB - 0.015], [1.28, 1.32, ZB - 0.015], [1.28, 1.24, ZB - 0.015]], '#aebad4', INK, 1);
  seg(c, cm, [L + 0.14, 1.22, 2.2], [L + 0.14, 1.22, 3.05], '#b8cce6', 0.03, 1.5);
  poly(c, cm, [[L + 0.14, 0.72, 2.38], [L + 0.14, 1.22, 2.38], [L + 0.14, 1.22, 2.86], [L + 0.14, 0.72, 2.86]], q => vgrad(c, q, '#6c9ec4', '#40688f'), INK, 2);
  // Overhead sconce fixture + volumetric lamp cone (10) + ceiling bounce glow (11)
  const lp = cm.pt([0, 2.24, ZB - 0.08]), ls = cm.F / Math.max(0.4, lp[2]);
  const flick = o.flicker ? (0.90 + 0.10 * Math.sin(t * 24) * Math.cos(t * 9)) : 1;
  bounceGlow(c, lp[0], lp[1] - ls * 0.12, ls * 1.15, '#c8e4ff', 0.28 * flick);
  poly(c, cm, [[-0.58, 2.22, ZB - 0.04], [-0.58, 2.34, ZB - 0.04], [0.58, 2.34, ZB - 0.04], [0.58, 2.22, ZB - 0.04]], '#eef7ff', INK, 2);
  lightBeam(c, lp[0], lp[1], lp[0], lp[1] + ls * 1.9, ls * 1.25, ls * 3.1, '200,228,255', (o.lamp ?? 0.24) * flick);
  // Mirror outer frame + glass clip (09)
  const fx0 = -0.82, fx1 = 0.82, fy0 = 1.02, fy1 = 2.08;
  poly(c, cm, [[fx0 - 0.06, fy0 - 0.06, ZB - 0.02], [fx0 - 0.06, fy1 + 0.06, ZB - 0.02], [fx1 + 0.06, fy1 + 0.06, ZB - 0.02], [fx1 + 0.06, fy0 - 0.06, ZB - 0.02]], q => vgrad(c, q, '#564d74', '#2a2242'), INK, 3);
  const mq = clip3(cm, [[fx0, fy0, ZB - 0.025], [fx0, fy1, ZB - 0.025], [fx1, fy1, ZB - 0.025], [fx1, fy0, ZB - 0.025]]);
  if (mq) {
    c.save(); trace(c, mq);
    c.fillStyle = vgrad(c, mq, '#364d7e', '#1d294f'); c.fill(); c.clip();
    if (o.bounceCol) bounceGlow(c, (mq.x0 + mq.x1) / 2, mq.y0 + mq.h * 0.28, mq.w * 0.55, o.bounceCol, o.bounceAmt ?? 0.26);
    if (o.drawMirror) o.drawMirror(c, mq);
    mirrorFog(c, mq.x0, mq.y0, mq.w, mq.h, o.wipe ?? 0, t, { fog: o.fog ?? 0.34, drops: o.drops ?? 16 });
    c.restore();
    c.save(); trace(c, mq); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.restore();
    // Subtle relief rim around mirror frame
    reliefBevel(c, mq.x0 - 4, mq.y0 - 4, mq.w + 8, mq.h + 8, 0, -1, { lw: 2, hi: 0.22, sh: 0.28 });
  }
  // Marble vanity shelf & cabinet with texture + AO
  const vt = poly(c, cm, [[-1.12, 0.78, ZB - 0.56], [-1.12, 0.78, ZB], [1.12, 0.78, ZB], [1.12, 0.78, ZB - 0.56]], '#cad4e8', INK, 2);
  if (vt) applyTexture(c, vt.x0, vt.y0, vt.w, vt.h, 'stone', 0.14);
  poly(c, cm, [[-1.12, 0.68, ZB - 0.56], [-1.12, 0.78, ZB - 0.56], [1.12, 0.78, ZB - 0.56], [1.12, 0.68, ZB - 0.56]], '#8a98ba', INK, 2);
  const vc = poly(c, cm, [[-1.02, 0.0, ZB - 0.52], [-1.02, 0.68, ZB - 0.52], [1.02, 0.68, ZB - 0.52], [1.02, 0.0, ZB - 0.52]], q => vgrad(c, q, '#2f3d66', '#1c2444'), INK, 2);
  if (vc) cornerAO(c, vc.x0, vc.y0, vc.w, vc.h, { depth: 34, a: 0.42, top: true, bot: true, col: '8,10,32' });
  // Ceramic sink basin rim + faucet + animated gravity drop + soft mist (08)
  poly(c, cm, [[-0.44, 0.785, ZB - 0.44], [-0.44, 0.785, ZB - 0.14], [0.44, 0.785, ZB - 0.14], [0.44, 0.785, ZB - 0.44]], '#eff5fc', INK, 2);
  poly(c, cm, [[-0.36, 0.79, ZB - 0.40], [-0.36, 0.79, ZB - 0.18], [0.36, 0.79, ZB - 0.18], [0.36, 0.79, ZB - 0.40]], '#b2c4de', INK, 1.4);
  poly(c, cm, [[-0.08, 0.788, ZB - 0.16], [-0.08, 0.788, ZB - 0.08], [0.08, 0.788, ZB - 0.08], [0.08, 0.788, ZB - 0.16]], '#9db2cf', INK, 1.2);
  seg(c, cm, [0, 0.79, ZB - 0.12], [0, 0.98, ZB - 0.12], '#dce8f8', 0.052, 2.5);
  seg(c, cm, [0, 0.98, ZB - 0.12], [0, 0.96, ZB - 0.28], '#e8f2ff', 0.044, 2.5);
  seg(c, cm, [0, 0.96, ZB - 0.28], [0, 0.90, ZB - 0.28], '#b5c8e2', 0.038, 2);
  const drip = cm.pt([0, 0.90, ZB - 0.28]);
  if (o.drip !== false) {
    gravityDrops(c, drip[0], drip[1], ls * 0.12, t, { n: 2, spread: 3, s: Math.max(0.5, ls * 0.002), period: 1.4 });
    if (o.steam) mistBank(c, drip[0], drip[1] + ls * 0.08, ls * 0.9, t, { n: 6, r: ls * 0.28, a: 0.07 });
  }
  // Lived-in props on vanity with blue-tinted contact + directional cast shadows (06)
  const sp = cm.pt([-0.68, 0.785, ZB - 0.30]), ss = cm.F / Math.max(0.4, sp[2]);
  contactShadow(c, sp[0], sp[1] + ss * 0.01, ss * 0.13, ss * 0.035, { castX: -ss * 0.045, a: 0.45 });
  c.save(); c.translate(sp[0], sp[1]); c.scale(ss * 0.004, ss * 0.004);
  c.beginPath(); c.roundRect(-22, -52, 44, 52, 10); c.fillStyle = '#5fb8b0'; c.fill(); ol(c, 5);
  c.fillStyle = '#eef4fa'; c.fillRect(-6, -68, 12, 16); c.fillRect(-16, -72, 26, 7); c.restore();
  const tp = cm.pt([0.66, 0.785, ZB - 0.30]), ts = cm.F / Math.max(0.4, tp[2]);
  contactShadow(c, tp[0], tp[1] + ts * 0.01, ts * 0.12, ts * 0.032, { castX: ts * 0.045, a: 0.45 });
  c.save(); c.translate(tp[0], tp[1]); c.scale(ts * 0.004, ts * 0.004);
  c.strokeStyle = '#ff6b7a'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, -34); c.lineTo(-14, -76); c.stroke();
  c.strokeStyle = '#6ec8ff'; c.beginPath(); c.moveTo(8, -34); c.lineTo(14, -72); c.stroke();
  c.beginPath(); c.roundRect(-20, -40, 40, 40, 6); c.fillStyle = '#f2eef8'; c.fill(); ol(c, 5); c.restore();
  return { mirrorBounds: mq, dripPt: drip };
}

module.exports = {
  ACT_GRADE, actGrade, safeY,
  skyDome, wetSheen, planarReflect,
  surfaceTex, applyTexture, reliefBevel,
  contactShadow, cornerAO,
  gravityDrops, mistBank, motesCalm,
  glassPane, lightBeam, depthHaze, bounceGlow,
  rimLight, fgFrame, filmicGrade,
  eyeLife, breath, speedLines,
  scorePalette, scoreBadge, mirrorFog, bathroom3D,
};
