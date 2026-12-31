// engine3d/validator3d.js (v10) — Automated Zero-Error Runtime Scene, Visual & Motion-Delta Validator
// Checks actor names, non-NaN transforms/camera targets, floor clipping, floating actors, badge headroom,
// WebGL errors, contrast/saturation look health, AND flags frozen/still backgrounds via measureMotionDelta()!
import { CAST } from './character3d.js';

export function validateSceneState({ shot = 'unknown', cam, actors = {}, badges = [], renderer = null }) {
  const issues = [];
  if (cam) {
    const p = cam.position;
    if (![p.x, p.y, p.z].every(Number.isFinite)) issues.push(`[${shot}] camera position has NaN/Inf`);
    if (p.y < 0.08) issues.push(`[${shot}] camera clipping floor (y=${p.y.toFixed(3)})`);
  }
  for (const [key, ch] of Object.entries(actors)) {
    if (!ch || !ch.mesh || !ch.mesh.visible) continue;
    const p = ch.mesh.position;
    if (![p.x, p.y, p.z].every(Number.isFinite)) issues.push(`[${shot}] actor "${key}" position has NaN/Inf`);
    if (Math.abs(p.y) > 0.02 && !ch.allowFloat) issues.push(`[${shot}] actor "${key}" floating/sunk (y=${p.y.toFixed(3)})`);
    if (ch.castName && !CAST[ch.castName]) issues.push(`[${shot}] unknown cast member "${ch.castName}"`);
  }
  for (const b of badges) {
    if (!b) continue;
    if (b.y < 52 || b.y > 1030 || b.x < 40 || b.x > 1880) {
      issues.push(`[${shot}] badge "${b.text ?? b.val}" near/outside frame edge (${Math.round(b.x)}, ${Math.round(b.y)})`);
    }
  }
  if (renderer && renderer.getContext) {
    const gl = renderer.getContext();
    const err = gl.getError();
    if (err !== 0) issues.push(`[${shot}] WebGL gl.getError() = ${err}`);
  }
  return issues;
}

// Measures percentage of changed pixels & mean luminance delta between two ImageData buffers
// Used to GUARANTEE no frozen/static Ken Burns background slips into a v10 render!
export function measureMotionDelta(imgA, imgB, threshold = 8) {
  const dA = imgA.data, dB = imgB.data;
  const n = Math.min(dA.length, dB.length) / 4;
  let changed = 0, sumDiff = 0;
  for (let i = 0; i < n; i += 4) { // fast stride-4 sampling
    const k = i * 4;
    const dr = Math.abs(dA[k] - dB[k]);
    const dg = Math.abs(dA[k + 1] - dB[k + 1]);
    const db = Math.abs(dA[k + 2] - dB[k + 2]);
    const diff = (dr + dg + db) / 3;
    sumDiff += diff;
    if (diff >= threshold) changed++;
  }
  const sampled = Math.ceil(n / 4);
  return {
    changedPct: Number(((changed / Math.max(1, sampled)) * 100).toFixed(2)),
    meanDiff: Number((sumDiff / Math.max(1, sampled)).toFixed(2)),
    moving: (changed / Math.max(1, sampled)) >= 0.015,
  };
}

export function checkFrameLook(imgData, shot = 'frame', allowMoody = false) {
  const d = imgData.data;
  let lMin = 255, lMax = 0, satSum = 0, cnt = 0;
  for (let i = 0; i < d.length; i += 64) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = (0.299 * r + 0.587 * g + 0.114 * b) * 255;
    if (l < lMin) lMin = l; if (l > lMax) lMax = l;
    satSum += mx > 0.01 ? (mx - mn) / mx : 0;
    cnt++;
  }
  const contrast = (lMax - lMin) / 255;
  const sat = satSum / Math.max(1, cnt);
  const issues = [];
  if (contrast < 0.25) issues.push(`[${shot}] low contrast (${contrast.toFixed(2)})`);
  if (!allowMoody && sat < 0.12) issues.push(`[${shot}] dull saturation (${sat.toFixed(2)})`);
  return { ok: !issues.length, contrast: Number(contrast.toFixed(2)), sat: Number(sat.toFixed(2)), issues };
}

export function formatReport(allIssues = []) {
  if (!allIssues.length) return { ok: true, count: 0, issues: [] };
  return { ok: false, count: allIssues.length, issues: allIssues.slice(0, 40) };
}
