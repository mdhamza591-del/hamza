// engine3d/validator3d.js (v7) — Automated Zero-Error Runtime Scene & Frame Validator
// Checks actor names, non-NaN transforms/camera targets, floor clipping, floating actors, badge headroom, and WebGL errors!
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

export function formatReport(allIssues = []) {
  if (!allIssues.length) return { ok: true, count: 0, issues: [] };
  return { ok: false, count: allIssues.length, issues: allIssues.slice(0, 40) };
}
