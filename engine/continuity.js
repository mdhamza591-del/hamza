// continuity.js - long-form character/background consistency & rapid-cut timeline validator (pure Node, zero deps)
const SHOT_SIZES = new Set(['ECU', 'CU', 'MCU', 'MS', 'MWS', 'WS', 'OTS', 'LOW', 'INSERT', 'SPLIT']);

function createBible(spec = {}) {
  const characters = Object.assign({
    hero: { body: 'hero', outfit: 'royal-blue-hoodie', trim: '#49cbe8', blinkSeed: 1.0, heightM: 1.30 },
  }, spec.characters || {});
  const sets = Object.assign({
    corridor: { keyDir: 'left', grade: 'daylight', floor: 'reflective-tile' },
    classroom: { keyDir: 'left', grade: 'daylight', floor: 'plaster-wood' },
    kitchen: { keyDir: 'left', grade: 'morning', floor: 'tile' },
    bathroom: { keyDir: 'top-left', grade: 'night', floor: 'slate-tile' },
  }, spec.sets || {});
  return { title: spec.title || 'untitled', characters, sets, props: spec.props || [] };
}

function lockLight(bible, setName) {
  const s = bible && bible.sets && bible.sets[setName];
  if (!s) return { keyDir: 'left', grade: 'daylight' };
  return { keyDir: s.keyDir, grade: s.grade, floor: s.floor };
}

/**
 * Validate a shot list for TOI-style pacing, consistency, 180-degree rule, and blink collisions.
 * Each shot: { id, start, end, set, size, keyDir?, grade?, chars?: [{id, side:'L'|'R', blinkAt?}], hold?: bool }
 */
function validateTimeline(shots, bible = createBible(), opts = {}) {
  const maxShot = opts.maxShot ?? 2.6;
  const hardMax = opts.hardMax ?? 3.6;
  const minShot = opts.minShot ?? 0.65;
  const warnings = [];
  const errors = [];
  const propSeen = new Set();

  for (let i = 0; i < shots.length; i++) {
    const sh = shots[i];
    const dur = Number((sh.end - sh.start).toFixed(3));
    if (dur <= 0) { errors.push(`${sh.id}: non-positive duration ${dur}s`); continue; }
    if (dur < minShot) warnings.push(`${sh.id}: very short (${dur}s < ${minShot}s) — verify readable action`);
    if (dur > hardMax && !sh.hold) warnings.push(`${sh.id}: long hold (${dur}s > ${hardMax}s) — consider splitting or marking hold:true`);
    else if (dur > maxShot && !sh.hold) warnings.push(`${sh.id}: slightly slow (${dur}s > ${maxShot}s) for rapid TOI-style cadence`);

    if (sh.size && !SHOT_SIZES.has(sh.size)) warnings.push(`${sh.id}: unknown shot size "${sh.size}"`);
    if (i > 0 && sh.size && shots[i - 1].size === sh.size && sh.set === shots[i - 1].set && !sh.matchCut) {
      warnings.push(`${sh.id}: consecutive ${sh.size} in same set "${sh.set}" — vary shot size for visual energy`);
    }

    const setDef = bible.sets && bible.sets[sh.set];
    if (setDef) {
      if (sh.keyDir && sh.keyDir !== setDef.keyDir) {
        errors.push(`${sh.id}: keyDir "${sh.keyDir}" conflicts with locked set "${sh.set}" keyDir "${setDef.keyDir}"`);
      }
      if (sh.grade && sh.allowGradeShift !== true && sh.grade !== setDef.grade) {
        warnings.push(`${sh.id}: grade "${sh.grade}" differs from set default "${setDef.grade}" — mark allowGradeShift:true if intentional act turn`);
      }
    }

    if (Array.isArray(sh.chars)) {
      const seenBlinks = new Map();
      for (const ch of sh.chars) {
        if (!bible.characters[ch.id]) warnings.push(`${sh.id}: unregistered character "${ch.id}" — add to bible for cross-chunk consistency`);
        if (ch.blinkAt !== undefined) {
          const bucket = Math.round(ch.blinkAt * 15);
          if (seenBlinks.has(bucket)) warnings.push(`${sh.id}: simultaneous blink between "${seenBlinks.get(bucket)}" and "${ch.id}" at ~${ch.blinkAt}s`);
          seenBlinks.set(bucket, ch.id);
        }
      }
      // 180-degree check across adjacent shots sharing the same set & pair
      if (i > 0 && shots[i - 1].set === sh.set && Array.isArray(shots[i - 1].chars) && !sh.axisReset) {
        const prevPos = new Map(shots[i - 1].chars.filter(c => c.side).map(c => [c.id, c.side]));
        for (const ch of sh.chars) {
          if (ch.side && prevPos.has(ch.id) && prevPos.get(ch.id) !== ch.side) {
            warnings.push(`${sh.id}: possible 180-degree flip — "${ch.id}" moved ${prevPos.get(ch.id)} -> ${ch.side} in "${sh.set}"`);
          }
        }
      }
    }
    if (Array.isArray(sh.props)) sh.props.forEach(p => propSeen.add(p));
  }

  for (const p of (bible.props || [])) {
    if (!propSeen.has(p)) warnings.push(`bible prop "${p}" never appears — consider removing or paying it off`);
  }

  const totalDur = shots.length ? Number((shots[shots.length - 1].end - shots[0].start).toFixed(2)) : 0;
  const avgDur = shots.length ? Number((totalDur / shots.length).toFixed(2)) : 0;
  return { ok: errors.length === 0, totalShots: shots.length, totalDur, avgDur, errors, warnings };
}

/**
 * Split a long episode (e.g., 15–22 min) into consistent renderable chunks (~90 s each) aligned to frame boundaries.
 */
function chunkPlan(durationSec, chunkSec = 90, fps = 30) {
  const totalFrames = Math.round(durationSec * fps);
  const perChunk = Math.max(fps * 10, Math.round(chunkSec * fps));
  const chunks = [];
  for (let i = 0, f = 0; f < totalFrames; i++, f += perChunk) {
    const endF = Math.min(totalFrames, f + perChunk);
    chunks.push({ index: i + 1, name: `part${i + 1}`, startFrame: f, endFrame: endF, startSec: Number((f / fps).toFixed(3)), endSec: Number((endF / fps).toFixed(3)), durSec: Number(((endF - f) / fps).toFixed(3)) });
  }
  return chunks;
}

module.exports = { createBible, lockLight, validateTimeline, chunkPlan, SHOT_SIZES };
