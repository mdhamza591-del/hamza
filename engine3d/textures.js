// engine3d/textures.js (v7) — Procedural PBR Color + Tangent-Space OpenGL Normal + Roughness CanvasTextures
// Zero external dependencies; every surface has real normal-map relief (NoColorSpace) and SRGB albedo.
import * as THREE from 'three';

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }
function mkCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
function toTex(cv, srgb = true, repX = 1, repY = 1, aniso = 2) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY); t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

// Convert a grayscale height canvas into a true OpenGL tangent-space normal map (NoColorSpace)
export function heightToNormal(heightCv, strength = 2.2) {
  const w = heightCv.width, h = heightCv.height;
  const src = heightCv.getContext('2d').getImageData(0, 0, w, h).data;
  const nv = mkCanvas(w, h), nc = nv.getContext('2d');
  const out = nc.createImageData(w, h), d = out.data;
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      // OpenGL convention (+X right, +Y up)
      let nx = -dx, ny = dy, nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  nc.putImageData(out, 0, 0);
  return nv;
}

function pbrSet(cv, hv, rv, repX = 1, repY = 1, normStrength = 2.2) {
  const nv = heightToNormal(hv, normStrength);
  const res = {
    map: toTex(cv, true, repX, repY),
    normalMap: toTex(nv, false, repX, repY),
  };
  if (rv) res.roughnessMap = toTex(rv, false, repX, repY);
  return res;
}

export function woodPlanks(repX = 2, repY = 2, tint = '#cf9254') {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  c.fillStyle = tint; c.fillRect(0, 0, S, S);
  h.fillStyle = '#c0c0c0'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#989898'; r.fillRect(0, 0, S, S);
  const rows = 6, rh = S / rows;
  for (let row = 0; row < rows; row++) {
    const y0 = row * rh, off = ((row * 173) % S);
    const tone = (hash(row * 17) - 0.5) * 32;
    c.fillStyle = `rgba(${tone > 0 ? '255,235,190' : '82,42,16'},${Math.abs(tone) / 255})`;
    c.fillRect(0, y0, S, rh);
    for (let g = 0; g < 32; g++) {
      const gy = y0 + hash(row * 99 + g) * rh;
      c.strokeStyle = g % 3 ? 'rgba(92,48,18,0.13)' : 'rgba(255,232,182,0.15)';
      c.lineWidth = 1 + hash(g * 7 + row) * 2.4;
      c.beginPath(); c.moveTo(0, gy);
      c.bezierCurveTo(S * 0.3, gy + (hash(g) - 0.5) * 10, S * 0.7, gy + (hash(g + 5) - 0.5) * 10, S, gy);
      c.stroke();
      h.strokeStyle = g % 2 ? 'rgba(155,155,155,0.4)' : 'rgba(215,215,215,0.35)'; h.lineWidth = 1.6; h.stroke();
    }
    const rvVal = 115 + Math.floor(hash(row * 31) * 70);
    r.fillStyle = `rgb(${rvVal},${rvVal},${rvVal})`; r.fillRect(0, y0 + 2, S, rh - 4);
    // Plank bevel seams
    c.fillStyle = 'rgba(58,28,12,0.58)'; c.fillRect(0, y0, S, 4); c.fillRect(off, y0, 4, rh);
    c.fillStyle = 'rgba(255,236,200,0.20)'; c.fillRect(0, y0 + 4, S, 2);
    h.fillStyle = '#181818'; h.fillRect(0, y0, S, 5); h.fillRect(off, y0, 5, rh);
    h.fillStyle = '#606060'; h.fillRect(0, y0 + 5, S, 3);
  }
  return pbrSet(cv, hv, rv, repX, repY, 2.4);
}

// Beveled warm/lavender stone pavers matching @toi-histoire vid2_hero_back.jpg!
export function cobblestone(repX = 3, repY = 3) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  c.fillStyle = '#6e5c78'; c.fillRect(0, 0, S, S);
  h.fillStyle = '#202020'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#dcdcdc'; r.fillRect(0, 0, S, S);
  const cols = ['#d8c9d8', '#e6dcd4', '#c9bfd2', '#d2c2cc', '#e2d2c6'];
  const rows = 8, rh = S / rows, pw = S / 4;
  for (let y = 0; y < rows; y++) {
    const ox = (y % 2) * (pw * 0.5);
    for (let x = -1; x <= 4; x++) {
      const px = x * pw + ox + 4, py = y * rh + 4, w = pw - 8, ht = rh - 8;
      c.fillStyle = cols[Math.floor(hash(x * 13 + y * 31) * cols.length)];
      c.beginPath(); c.roundRect(px, py, w, ht, 10); c.fill();
      c.strokeStyle = 'rgba(255,250,245,0.45)'; c.lineWidth = 3; c.strokeRect(px + 3, py + 3, w - 6, ht - 6);
      c.fillStyle = 'rgba(55,36,75,0.18)'; c.beginPath(); c.roundRect(px, py + ht - 8, w, 8, [0, 0, 10, 10]); c.fill();
      h.fillStyle = '#dcdcdc'; h.beginPath(); h.roundRect(px, py, w, ht, 10); h.fill();
      const rr = 110 + Math.floor(hash(x * 7 + y * 19) * 55);
      r.fillStyle = `rgb(${rr},${rr},${rr})`; r.beginPath(); r.roundRect(px, py, w, ht, 10); r.fill();
    }
  }
  return pbrSet(cv, hv, rv, repX, repY, 3.4);
}

export function brickWall(repX = 3, repY = 2, base = '#b56e58') {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  c.fillStyle = '#9c8f88'; c.fillRect(0, 0, S, S);
  h.fillStyle = '#252525'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#e8e8e8'; r.fillRect(0, 0, S, S);
  const rows = 8, rh = S / rows, bw = S / 4;
  for (let y = 0; y < rows; y++) {
    const ox = (y % 2) * (bw * 0.5);
    for (let x = -1; x <= 4; x++) {
      const px = x * bw + ox + 4, py = y * rh + 4, w = bw - 8, ht = rh - 8;
      c.fillStyle = base; c.fillRect(px, py, w, ht);
      const t = (hash(x * 19 + y * 37) - 0.5) * 0.2;
      c.fillStyle = t > 0 ? `rgba(255,220,190,${t})` : `rgba(40,18,32,${-t})`; c.fillRect(px, py, w, ht);
      h.fillStyle = '#d4d4d4'; h.fillRect(px, py, w, ht);
      r.fillStyle = '#c0c0c0'; r.fillRect(px, py, w, ht);
    }
  }
  return pbrSet(cv, hv, rv, repX, repY, 3.0);
}

export function checkTile(c1 = '#d8dee6', c2 = '#43587a', repX = 4, repY = 4, rough = 0.24) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  const n = 4, ts = S / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    c.fillStyle = (x + y) % 2 === 0 ? c1 : c2; c.fillRect(x * ts, y * ts, ts, ts);
    const v = (hash(x * 13 + y * 29) - 0.5) * 0.08;
    c.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(18,12,48,${-v})`;
    c.fillRect(x * ts + 4, y * ts + 4, ts - 8, ts - 8);
    c.strokeStyle = 'rgba(28,18,62,0.44)'; c.lineWidth = 5; c.strokeRect(x * ts + 1, y * ts + 1, ts - 2, ts - 2);
    c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2; c.strokeRect(x * ts + 5, y * ts + 5, ts - 10, ts - 10);
    h.fillStyle = '#dcdcdc'; h.fillRect(x * ts + 4, y * ts + 4, ts - 8, ts - 8);
    h.strokeStyle = '#202020'; h.lineWidth = 9; h.strokeRect(x * ts, y * ts, ts, ts);
    const rr = Math.floor(255 * rough + (hash(x * 7 + y * 19) - 0.5) * 28);
    r.fillStyle = `rgb(${rr},${rr},${rr})`; r.fillRect(x * ts + 4, y * ts + 4, ts - 8, ts - 8);
    r.strokeStyle = '#e5e5e5'; r.lineWidth = 9; r.strokeRect(x * ts, y * ts, ts, ts);
  }
  return pbrSet(cv, hv, rv, repX, repY, 2.8);
}

export function terrazzoFloor(repX = 3, repY = 10) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  c.fillStyle = '#e4d2be'; c.fillRect(0, 0, S, S);
  h.fillStyle = '#cccccc'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#555555'; r.fillRect(0, 0, S, S);
  const ts = S / 2;
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const shade = (hash(x * 11 + y * 37) - 0.5) * 0.06;
    c.fillStyle = shade > 0 ? `rgba(255,248,236,${shade})` : `rgba(110,75,95,${-shade})`;
    c.fillRect(x * ts, y * ts, ts, ts);
    c.strokeStyle = 'rgba(110,78,102,0.36)'; c.lineWidth = 4; c.strokeRect(x * ts, y * ts, ts, ts);
    h.strokeStyle = '#383838'; h.lineWidth = 6; h.strokeRect(x * ts, y * ts, ts, ts);
    r.strokeStyle = '#d0d0d0'; r.lineWidth = 6; r.strokeRect(x * ts, y * ts, ts, ts);
  }
  const cols = ['#b88472', '#fff7ee', '#8c80a2', '#d2a288', '#6f5c78'];
  for (let i = 0; i < 460; i++) {
    c.fillStyle = cols[i % cols.length]; c.globalAlpha = 0.25 + 0.35 * hash(i * 3.1);
    const px = hash(i * 5.7) * S, py = hash(i * 9.3) * S, rx = 2 + hash(i * 2.1) * 5;
    c.beginPath(); c.ellipse(px, py, rx, rx * 0.65, hash(i) * 3, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  return pbrSet(cv, hv, rv, repX, repY, 1.8);
}

export function plasterWall(base = '#e8d6be', repX = 2, repY = 1) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 2400; i++) {
    const x = hash(i * 3.3) * S, y = hash(i * 7.1) * S, sz = 2 + hash(i * 1.9) * 8;
    const lite = i % 2 === 0;
    c.fillStyle = lite ? 'rgba(255,250,242,0.038)' : 'rgba(42,22,68,0.032)'; c.fillRect(x, y, sz, sz);
    h.fillStyle = lite ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)'; h.fillRect(x, y, sz, sz);
  }
  return pbrSet(cv, hv, null, repX, repY, 1.2);
}

export function concreteBunker(repX = 3, repY = 2) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  c.fillStyle = '#53577a'; c.fillRect(0, 0, S, S);
  h.fillStyle = '#909090'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#c8c8c8'; r.fillRect(0, 0, S, S);
  // Poured panel seams + tie-rod holes
  for (let y = 0; y < S; y += 256) for (let x = 0; x < S; x += 256) {
    c.strokeStyle = 'rgba(20,16,44,0.55)'; c.lineWidth = 6; c.strokeRect(x + 2, y + 2, 252, 252);
    h.strokeStyle = '#202020'; h.lineWidth = 8; h.strokeRect(x + 2, y + 2, 252, 252);
    for (const [dx, dy] of [[24, 24], [232, 24], [24, 232], [232, 232]]) {
      c.fillStyle = '#2b2848'; c.beginPath(); c.arc(x + dx, y + dy, 5, 0, 7); c.fill();
      h.fillStyle = '#181818'; h.beginPath(); h.arc(x + dx, y + dy, 6, 0, 7); h.fill();
    }
  }
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = i % 2 ? 'rgba(200,210,255,0.04)' : 'rgba(18,12,42,0.06)';
    c.fillRect(hash(i * 4.1) * S, hash(i * 8.7) * S, 6, 6);
  }
  return pbrSet(cv, hv, rv, repX, repY, 2.2);
}

export function metalPanel(base = '#5c6684', repX = 2, repY = 2) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  const rv = mkCanvas(S, S), r = rv.getContext('2d');
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  h.fillStyle = '#b0b0b0'; h.fillRect(0, 0, S, S);
  r.fillStyle = '#686868'; r.fillRect(0, 0, S, S);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const px = x * 256 + 6, py = y * 256 + 6;
    c.strokeStyle = 'rgba(20,16,44,0.55)'; c.lineWidth = 4; c.strokeRect(px, py, 244, 244);
    c.strokeStyle = 'rgba(230,240,255,0.22)'; c.lineWidth = 2; c.strokeRect(px + 4, py + 4, 236, 236);
    h.strokeStyle = '#202020'; h.lineWidth = 6; h.strokeRect(px, py, 244, 244);
    for (const [rx, ry] of [[18, 18], [226, 18], [18, 226], [226, 226]]) {
      c.fillStyle = '#d4dcf0'; c.beginPath(); c.arc(px + rx, py + ry, 5, 0, 7); c.fill();
      h.fillStyle = '#ffffff'; h.beginPath(); h.arc(px + rx, py + ry, 6, 0, 7); h.fill();
    }
  }
  return pbrSet(cv, hv, rv, repX, repY, 2.5);
}

export function asphaltRoad(repX = 2, repY = 6) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  c.fillStyle = '#2c3044'; c.fillRect(0, 0, S, S);
  h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) {
    const x = hash(i * 3.1) * S, y = hash(i * 7.7) * S, l = hash(i * 2.3);
    c.fillStyle = l > 0.5 ? 'rgba(190,200,235,0.08)' : 'rgba(10,10,24,0.16)';
    c.fillRect(x, y, 3, 3);
    h.fillStyle = l > 0.5 ? 'rgba(190,190,190,0.4)' : 'rgba(65,65,65,0.4)'; h.fillRect(x, y, 3, 3);
  }
  // Dashed lane center stripe
  c.fillStyle = '#f2d984'; for (let y = 16; y < S; y += 128) c.fillRect(S / 2 - 8, y, 16, 68);
  return pbrSet(cv, hv, null, repX, repY, 1.8);
}

export function grassGround(repX = 6, repY = 6) {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  const hv = mkCanvas(S, S), h = hv.getContext('2d');
  c.fillStyle = '#5eb83c'; c.fillRect(0, 0, S, S);
  h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  const cols = ['#4a9e30', '#70cc44', '#86d852', '#3f8c2b'];
  for (let i = 0; i < 3600; i++) {
    const x = hash(i * 3.7) * S, y = hash(i * 6.9) * S;
    c.fillStyle = cols[i % cols.length]; c.globalAlpha = 0.45;
    c.fillRect(x, y, 3, 8 + hash(i) * 8);
    h.fillStyle = i % 2 ? '#b8b8b8' : '#505050'; h.fillRect(x, y, 3, 8);
  }
  c.globalAlpha = 1;
  // Subtle clover/dandelion flecks
  for (let i = 0; i < 28; i++) {
    c.fillStyle = i % 3 === 0 ? '#fff69e' : '#e8ffe0';
    c.beginPath(); c.arc(hash(i * 19.3) * S, hash(i * 11.7) * S, 3, 0, 7); c.fill();
  }
  return pbrSet(cv, hv, null, repX, repY, 1.6);
}

export function lockerDoor(topCol = '#d82e39', botCol = '#8f1723') {
  const W = 256, H = 512, cv = mkCanvas(W, H), c = cv.getContext('2d');
  const hv = mkCanvas(W, H), h = hv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, topCol); g.addColorStop(1, botCol);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  h.fillStyle = '#a0a0a0'; h.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(42,6,48,0.68)'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
  c.strokeStyle = 'rgba(255,155,150,0.45)'; c.lineWidth = 4; c.strokeRect(18, 18, W - 36, H - 36);
  for (const vy of [58, 396]) for (let i = 0; i < 4; i++) {
    const y = vy + i * 18;
    c.fillStyle = '#5c0c18'; c.beginPath(); c.roundRect(54, y, W - 108, 10, 4); c.fill();
    c.fillStyle = 'rgba(255,140,130,0.48)'; c.fillRect(58, y - 3, W - 116, 3);
    h.fillStyle = '#181818'; h.beginPath(); h.roundRect(54, y, W - 108, 10, 4); h.fill();
  }
  c.fillStyle = '#f2e4cf'; c.strokeStyle = '#480a26'; c.lineWidth = 4;
  c.beginPath(); c.roundRect(76, 152, W - 152, 34, 4); c.fill(); c.stroke();
  const sh = c.createLinearGradient(0, 0, W, 0);
  sh.addColorStop(0.18, 'rgba(255,255,255,0)'); sh.addColorStop(0.32, 'rgba(255,220,210,0.14)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  c.fillStyle = sh; c.fillRect(0, 0, W, H);
  c.fillStyle = '#48081e'; c.beginPath(); c.roundRect(W - 44, 218, 26, 78, 5); c.fill();
  c.fillStyle = '#ece6f2'; c.beginPath(); c.roundRect(W - 39, 226, 16, 62, 3); c.fill();
  c.fillStyle = '#f0a63b'; c.beginPath(); c.arc(W - 31, 206, 7, 0, 7); c.fill();
  return pbrSet(cv, hv, null, 1, 1, 2.8);
}

export function wovenRug() {
  const S = 512, cv = mkCanvas(S, S), c = cv.getContext('2d');
  c.fillStyle = '#c8603a'; c.fillRect(0, 0, S, S);
  c.strokeStyle = '#f4dfb8'; c.lineWidth = 22; c.strokeRect(24, 24, S - 48, S - 48);
  c.strokeStyle = '#8b2f1f'; c.lineWidth = 10; c.strokeRect(52, 52, S - 104, S - 104);
  for (let row = 0; row < 4; row++) {
    const y0 = 110 + row * 82;
    c.strokeStyle = row % 2 === 0 ? '#f6d18a' : '#fff4dd'; c.lineWidth = 16;
    c.beginPath();
    for (let x = 70; x <= S - 70; x += 44) {
      const y = y0 + (((x - 70) / 44) % 2 === 0 ? -24 : 24);
      x === 70 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  }
  for (let y = 0; y < S; y += 4) { c.fillStyle = y % 8 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)'; c.fillRect(0, y, S, 2); }
  return toTex(cv, true, 1, 1);
}

export function chalkboardTex() {
  const W = 1024, H = 512, cv = mkCanvas(W, H), c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#274d3d'); g.addColorStop(0.55, '#1f4234'); g.addColorStop(1, '#1a362c');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 45; i++) {
    c.fillStyle = 'rgba(235,250,242,0.035)';
    c.beginPath(); c.ellipse(hash(i * 3) * W, hash(i * 9) * H, 60 + hash(i) * 140, 18 + hash(i * 5) * 44, hash(i) * 0.5, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(244,250,242,0.72)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(140, 360); c.lineTo(310, 360); c.lineTo(310, 180); c.closePath(); c.stroke();
  c.font = 'italic 38px Georgia, serif'; c.fillStyle = 'rgba(244,250,242,0.78)';
  c.fillText('a² + b² = c²', 130, 130); c.fillText('1 → 100 ?', 640, 220);
  c.beginPath(); c.arc(730, 340, 68, 0, 7); c.stroke();
  return toTex(cv, true, 1, 1);
}

// Upgraded poster set including rocket sunset poster inspired by vid2_steps/key_02.jpg!
export function posterTex(k = 0) {
  const cv = mkCanvas(256, 340), c = cv.getContext('2d');
  if (k % 5 === 0) {
    // Sunset rocket launch!
    const g = c.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, '#362268'); g.addColorStop(0.55, '#8c4284'); g.addColorStop(0.85, '#f09458'); g.addColorStop(1, '#ffd478');
    c.fillStyle = g; c.fillRect(0, 0, 256, 340);
    c.fillStyle = '#fff'; for (let i = 0; i < 18; i++) c.fillRect(hash(i * 3) * 256, hash(i * 7) * 180, 3, 3);
    c.save(); c.translate(128, 175); c.rotate(0.45);
    c.fillStyle = '#ff9838'; c.beginPath(); c.moveTo(-14, 52); c.lineTo(0, 118); c.lineTo(14, 52); c.fill();
    c.fillStyle = '#f8f2ff'; c.beginPath(); c.ellipse(0, 0, 22, 58, 0, 0, 7); c.fill();
    c.fillStyle = '#e03e52'; c.beginPath(); c.moveTo(-20, -28); c.lineTo(0, -68); c.lineTo(20, -28); c.fill();
    c.beginPath(); c.moveTo(-18, 22); c.lineTo(-40, 56); c.lineTo(-10, 46); c.fill();
    c.beginPath(); c.moveTo(18, 22); c.lineTo(40, 56); c.lineTo(10, 46); c.fill();
    c.fillStyle = '#2d1c68'; c.beginPath(); c.arc(0, -12, 10, 0, 7); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,244,230,0.88)';
    for (const cx of [48, 128, 206]) { c.beginPath(); c.arc(cx, 330, 42, 0, 7); c.fill(); }
  } else if (k % 5 === 1) {
    c.fillStyle = '#2c2564'; c.fillRect(0, 0, 256, 340);
    c.fillStyle = '#f2aa5c'; c.beginPath(); c.arc(128, 165, 52, 0, 7); c.fill();
    c.strokeStyle = '#f8e2bd'; c.lineWidth = 10; c.beginPath(); c.ellipse(128, 165, 92, 24, -0.25, 0, 7); c.stroke();
  } else if (k % 5 === 2) {
    c.fillStyle = '#ebb840'; c.fillRect(0, 0, 256, 340);
    c.fillStyle = '#fdf3e2'; c.beginPath(); c.arc(98, 120, 44, 0, 7); c.fill();
    c.fillStyle = '#cf3a3f'; c.beginPath(); c.arc(154, 210, 42, 0, 7); c.fill();
  } else if (k % 5 === 3) {
    c.fillStyle = '#e47644'; c.fillRect(0, 0, 256, 340);
    c.strokeStyle = '#28066a'; c.lineWidth = 18; c.lineCap = 'round';
    c.beginPath(); c.moveTo(74, 240); c.lineTo(128, 120); c.lineTo(186, 220); c.stroke();
  } else {
    c.fillStyle = '#2e8074'; c.fillRect(0, 0, 256, 340);
    c.fillStyle = '#c8ecc8'; c.beginPath(); c.moveTo(52, 240); c.lineTo(128, 92); c.lineTo(204, 240); c.closePath(); c.fill();
  }
  c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.strokeRect(7, 7, 242, 326);
  return toTex(cv, true, 1, 1);
}

export function clockTex(hour = 9, min = 20) {
  const S = 256, cv = mkCanvas(S, S), c = cv.getContext('2d');
  c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill();
  c.strokeStyle = '#28066a'; c.lineWidth = 12; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.strokeStyle = '#28066a'; c.lineWidth = i % 3 === 0 ? 7 : 3;
    c.beginPath(); c.moveTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90);
    c.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106); c.stroke();
  }
  const ha = ((hour + min / 60) / 12) * Math.PI * 2, ma = (min / 60) * Math.PI * 2;
  c.lineCap = 'round'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(ha) * 58, 128 - Math.cos(ha) * 58); c.stroke();
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(ma) * 86, 128 - Math.cos(ma) * 86); c.stroke();
  c.fillStyle = '#e03e52'; c.beginPath(); c.arc(128, 128, 8, 0, 7); c.fill();
  return toTex(cv, true, 1, 1);
}

export function skyEquirect(preset = 'daylight') {
  const W = 512, H = 256, cv = mkCanvas(W, H), c = cv.getContext('2d');
  const P = {
    morning:  ['#4274c8', '#a2c6f4', '#ffe2ac', '#fff4d4'],
    daylight: ['#2e72d4', '#74b8f0', '#cdeafa', '#f4f0e2'],
    sunset:   ['#2b2266', '#883a7c', '#f29054', '#ffd884'],
    betrayal: ['#280a28', '#681a38', '#b83c4c', '#ff9268'],
    silence:  ['#0e1438', '#1c2a60', '#384c8e', '#6c88c4'],
    kindness: ['#3b6ab0', '#8ab8d8', '#ffdca8', '#e0ffe8'],
    night:    ['#060a1e', '#10183a', '#1d2d5c', '#44588a'],
  }[preset] || ['#2e72d4', '#74b8f0', '#cdeafa', '#f4f0e2'];
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, P[0]); g.addColorStop(0.38, P[1]); g.addColorStop(0.56, P[2]); g.addColorStop(1, P[3]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = preset === 'night' ? 'rgba(140,165,225,0.14)' : 'rgba(255,250,242,0.72)';
  for (let i = 0; i < 14; i++) {
    const cx = hash(i * 11) * W, cy = 42 + hash(i * 5) * 58, r = 18 + hash(i) * 28;
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.ellipse(cx + k * r * 0.7, cy + Math.abs(k) * 5, r * (1 - Math.abs(k) * 0.2), r * 0.45, 0, 0, 7); c.fill(); }
  }
  if (preset !== 'night' && preset !== 'silence') {
    const sx = W * 0.25, sy = H * 0.44;
    const sg = c.createRadialGradient(sx, sy, 2, sx, sy, 56);
    sg.addColorStop(0, 'rgba(255,248,218,0.95)'); sg.addColorStop(0.3, 'rgba(255,214,150,0.48)'); sg.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 56, 0, 7); c.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true;
  return t;
}

export function aoStripTex(dark = 0.42) {
  const cv = mkCanvas(4, 128), c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, `rgba(28,12,68,${dark})`); g.addColorStop(0.45, `rgba(28,12,68,${dark * 0.25})`); g.addColorStop(1, 'rgba(28,12,68,0)');
  c.fillStyle = g; c.fillRect(0, 0, 4, 128);
  return toTex(cv, true, 1, 1);
}

export function signTex(text = 'EXIT', bg = '#1fb56f', fg = '#ffffff') {
  const cv = mkCanvas(256, 96), c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 256, 96);
  c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(6, 6, 244, 84);
  c.fillStyle = fg; c.font = '900 40px "DejaVu Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 50);
  return toTex(cv, true, 1, 1);
}
export function exitSignTex() { return signTex('EXIT', '#1fb56f', '#ffffff'); }

export function scorePalette(v) {
  v = Math.max(1, Math.min(100, v));
  if (v <= 5)  return { fill: '#2a0418', edge: '#ff2b4a', glow: '255,43,74', txt: '#ffe8ec' };
  if (v <= 15) return { fill: '#2a0b22', edge: '#ff5268', glow: '255,82,104', txt: '#ffecef' };
  if (v <= 30) return { fill: '#2a181e', edge: '#ff8547', glow: '255,133,71', txt: '#fff2e8' };
  if (v <= 50) return { fill: '#281e18', edge: '#ffba49', glow: '255,186,73', txt: '#fff7e6' };
  if (v <= 79) return { fill: '#12224c', edge: '#59a6ff', glow: '89,166,255', txt: '#eaf4ff' };
  return { fill: '#0b2e28', edge: '#3ef0a4', glow: '62,240,164', txt: '#e6fff4' };
}

export function badgeTex(text, pal) {
  const cv = mkCanvas(384, 256), c = cv.getContext('2d');
  const gg = c.createRadialGradient(192, 118, 22, 192, 118, 126);
  gg.addColorStop(0, `rgba(${pal.glow},0.62)`); gg.addColorStop(1, `rgba(${pal.glow},0)`);
  c.fillStyle = gg; c.fillRect(0, 0, 384, 256);
  c.beginPath(); c.moveTo(168, 168); c.lineTo(192, 204); c.lineTo(216, 168); c.closePath();
  c.fillStyle = pal.fill; c.fill(); c.strokeStyle = '#28066a'; c.lineWidth = 10; c.stroke();
  const s = String(text), w = Math.max(150, s.length * 58 + 56), x0 = 192 - w / 2, y0 = 64, h = 110;
  c.beginPath(); c.roundRect(x0, y0, w, h, 26);
  c.fillStyle = pal.fill; c.fill(); c.strokeStyle = '#28066a'; c.lineWidth = 16; c.stroke();
  c.strokeStyle = pal.edge; c.lineWidth = 6.5; c.stroke();
  c.fillStyle = pal.txt; c.font = '900 72px "DejaVu Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 192, y0 + h / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

export function dustTex() {
  const cv = mkCanvas(64, 64), c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,244,212,1)'); g.addColorStop(0.45, 'rgba(255,232,188,0.45)'); g.addColorStop(1, 'rgba(255,220,160,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
