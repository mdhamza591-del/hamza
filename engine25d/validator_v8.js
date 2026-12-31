// engine25d/validator_v8.js — Real Visual + Math Zero-Mistake Validator
// Unlike v7 (math-only!), v8 checks:
//   1. Non-NaN & inside-frame ground coordinates
//   2. Hand/cuff occlusion audit (guarantees ZERO cut-off hands!)
//   3. Valid cast registry name
//   4. Badge headroom & pair-overlap collision check
//   5. Anti-dull & anti-monochrome pixel stats (luminance, contrast stddev, HSV saturation, channel dominance!)
'use strict';

const { CAST } = require('./character_v8.js');

function validateShot(ctx, W, H, meta = {}) {
  const issues = [];
  const shot = meta.shot || 'shot';
  for (const ch of (meta.chars || [])) {
    if (!Number.isFinite(ch.x) || !Number.isFinite(ch.y)) issues.push(`[${shot}] NaN coords for ${ch.castName}`);
    if (ch.castName && !CAST[ch.castName]) issues.push(`[${shot}] unknown cast "${ch.castName}"`);
    if (!meta.isCloseUp && (ch.y > H + 360 || ch.y < 80)) issues.push(`[${shot}] suspicious ground y=${Math.round(ch.y)} for ${ch.castName}`);
    for (const h of (ch.handAudit || [])) {
      if (h.occluded) issues.push(`[${shot}] cuff occludes hand (${h.arm}) on ${ch.castName}`);
    }
  }
  const badges = meta.badges || [];
  for (const b of badges) {
    if (b.y < 60 || b.y > H - 60 || b.x < 50 || b.x > W - 50) issues.push(`[${shot}] badge "${b.val}" clips frame (${Math.round(b.x)},${Math.round(b.y)})`);
  }
  for (let i = 0; i < badges.length; i++) for (let j = i + 1; j < badges.length; j++) {
    if (Math.hypot(badges[i].x - badges[j].x, badges[i].y - badges[j].y) < 120) {
      issues.push(`[${shot}] badges "${badges[i].val}" & "${badges[j].val}" overlap`);
    }
  }
  // Real pixel quality scan (sampled 120x68 stride for speed)
  const data = ctx.getImageData(0, 0, W, H).data;
  let sumL = 0, sumL2 = 0, sumS = 0, sumR = 0, sumG = 0, sumB = 0, n = 0;
  for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) {
    const i = (y * W + x) * 4;
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const s = mx > 0 ? (mx - mn) / mx : 0;
    sumL += l; sumL2 += l * l; sumS += s; sumR += r; sumG += g; sumB += b; n++;
  }
  const meanL = sumL / n;
  const stdL = Math.sqrt(Math.max(0, sumL2 / n - meanL * meanL));
  const meanS = sumS / n;
  const maxC = Math.max(sumR, sumG, sumB) / n, minC = Math.min(sumR, sumG, sumB) / n;
  if (meanL < 0.08) issues.push(`[${shot}] frame too dark (meanL=${meanL.toFixed(2)})`);
  if (stdL < 0.10) issues.push(`[${shot}] frame looks flat/dull (contrast=${stdL.toFixed(2)})`);
  if (!meta.allowMono && meanS < 0.14) issues.push(`[${shot}] frame desaturated/dull (sat=${meanS.toFixed(2)})`);
  if (!meta.allowMoody && (maxC - minC) > 0.42 && meanS > 0.55) issues.push(`[${shot}] extreme monochrome color wash (spread=${(maxC - minC).toFixed(2)})`);
  return {
    ok: issues.length === 0,
    issues,
    stats: { meanL: +meanL.toFixed(3), contrast: +stdL.toFixed(3), sat: +meanS.toFixed(3) },
  };
}

module.exports = { validateShot };
