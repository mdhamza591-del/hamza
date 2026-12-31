// engine3d/motion3d.js (v10) — Official Motion 15.1 + Deterministic Frame-Seek Engine for Three.js r188
// Zero static plates, zero React, zero build step: combines real `motion` curves/interpolators + `motion/three`
// (`threeEffect`) with analytically solved spring physics so BOTH live browser preview AND headless frame-by-frame
// `render3d.py` export produce identical, butter-smooth, beat-synced 30 fps 3D motion!
import {
  animate,
  anticipate,
  backOut,
  circOut,
  clamp,
  cubicBezier,
  easeIn,
  easeInOut,
  easeOut,
  interpolate,
  mix,
  mixColor,
  motionValue,
  stagger,
  wrap,
} from 'motion';
import { threeEffect } from 'motion/three';

// Register Three.js property/uniform binding effect inside Motion JS (used for live interactive previews)
if (typeof animate?.addEffect === 'function') {
  try { animate.addEffect(threeEffect); } catch (_) { /* ignore if already registered */ }
}

// Curated @toi-histoire Motion easing curves
export const EASE = {
  lin: t => t,
  smooth: easeInOut,
  out: easeOut,
  in: easeIn,
  circ: circOut,
  pop: backOut,
  anticipate,
  cinematic: cubicBezier(0.22, 1.0, 0.36, 1.0),
  snappy: cubicBezier(0.16, 1.0, 0.3, 1.0),
  whip: cubicBezier(0.82, 0.0, 0.18, 1.0),
  gentle: cubicBezier(0.37, 0.0, 0.63, 1.0),
};

export const mClamp = clamp;
export const mWrap = wrap;
export const mMix = mix;
export const mMixColor = mixColor;
export const mInterpolate = interpolate;
export const mStaggerDef = stagger;
export const mValue = motionValue;
export const mAnimate = animate;
export const mBindThree = threeEffect;

// Progress ramp helper using any Motion curve (name or function)
export function mRamp(t, t0, t1, ease = 'cinematic') {
  const fn = typeof ease === 'function' ? ease : (EASE[ease] || EASE.cinematic);
  const u = clamp(0, 1, (t - t0) / Math.max(1e-5, t1 - t0));
  return fn(u);
}

// Exact analytically solved damped harmonic oscillator matching Motion's spring physics model.
// Instant seek at ANY timestamp `t` (zero stateful accumulator drift across parallel render chunks!).
export function mSpring(t, t0 = 0, from = 0, to = 1, opts = {}) {
  const dt = t - t0;
  if (dt <= 0) return from;
  const k = Math.max(1, opts.stiffness ?? 260);
  const c = Math.max(0.01, opts.damping ?? 20);
  const m = Math.max(0.05, opts.mass ?? 1.0);
  const v0 = opts.velocity ?? 0;

  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const x0 = from - to;
  if (dt > 8 && zeta > 0.05) return to;

  if (zeta < 0.999) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const env = Math.exp(-zeta * w0 * dt);
    const B = (v0 + zeta * w0 * x0) / wd;
    return to + env * (x0 * Math.cos(wd * dt) + B * Math.sin(wd * dt));
  }
  if (zeta <= 1.001) {
    const env = Math.exp(-w0 * dt);
    return to + env * (x0 + (v0 + w0 * x0) * dt);
  }
  const r = Math.sqrt(zeta * zeta - 1);
  const r1 = -w0 * (zeta - r);
  const r2 = -w0 * (zeta + r);
  const c2 = (v0 - r1 * x0) / (r2 - r1);
  const c1 = x0 - c2;
  return to + c1 * Math.exp(r1 * dt) + c2 * Math.exp(r2 * dt);
}

// Decaying impact shake impulse (always settles cleanly to 0 within ~0.4 s!)
export function mImpactShake(t, t0, amp = 0.06, opts = {}) {
  if (t < t0 || t > t0 + (opts.maxDur ?? 0.65)) return 0;
  const dt = t - t0;
  const dec = opts.decay ?? 11.5;
  const freq = opts.freq ?? 28.0;
  return amp * Math.exp(-dt * dec) * Math.sin(dt * freq);
}

// Multi-keyframe Motion track: keys = [[t0, val0, easeToNext?], [t1, val1], ...]
// Supports numbers, arrays ([x,y,z]), and '#rrggbb' hex strings!
export function mTrack(t, keys, defaultEase = 'cinematic') {
  if (!keys || !keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0, segEase] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t <= t1) {
      const fn = typeof segEase === 'function' ? segEase : (EASE[segEase || defaultEase] || EASE.cinematic);
      const u = fn(clamp(0, 1, (t - t0) / Math.max(1e-5, t1 - t0)));
      if (typeof v0 === 'number') return v0 + (v1 - v0) * u;
      if (Array.isArray(v0)) return v0.map((a, idx) => a + (v1[idx] - a) * u);
      if (typeof v0 === 'string' && v0.startsWith('#')) return mixColor(v0, v1)(u);
      return v0;
    }
  }
  return keys[keys.length - 1][1];
}

// Staggered Motion entrance progress for badges, crowds, props, lockers, cards
export function mStagger(index, t, t0 = 0, dur = 0.42, each = 0.06, ease = 'pop') {
  const start = t0 + index * each;
  return mRamp(t, start, start + dur, ease);
}

// Continuous smooth organic handheld noise (deterministic sum of non-harmonic sines)
export function mNoise(t, seed = 0) {
  return (
    Math.sin(t * 1.63 + seed * 3.17) * 0.52 +
    Math.sin(t * 3.71 + seed * 7.31) * 0.30 +
    Math.sin(t * 6.89 + seed * 11.43) * 0.18
  );
}

// Living character secondary-motion presets (driven cleanly by timestamp `t`)
export const mBreath = (t, seed = 0, amp = 1.0) => ({
  bob: Math.sin(t * 1.95 + seed) * 5.2 * amp,
  sway: Math.sin(t * 1.28 + seed * 1.7) * 4.2 * amp,
  string: Math.sin(t * 1.65 + seed * 2.1) * 0.28 * amp,
});
export const mEyeLife = (t, seed = 0, amp = 0.085) => ({
  lookX: mNoise(t * 0.72, seed + 2.3) * amp,
  lookY: mNoise(t * 0.58, seed + 5.7) * amp * 0.72,
});
export function mBlink(t, seed = 0) {
  const period = 2.4 + ((Math.abs(Math.round(seed * 13)) % 5) * 0.38);
  const ph = ((t + seed * 1.37) % period + period) % period;
  if (ph > 0.15) return 1.0;
  return 0.08 + 0.92 * Math.abs(ph / 0.075 - 1);
}
export function mLoop(t, period = 1.0, phase = 0.0) {
  return (((t / Math.max(1e-5, period)) + phase) % 1 + 1) % 1;
}
export function mSway(t, speed = 1.2, amp = 0.06, seed = 0) {
  return Math.sin(t * speed + seed) * amp + Math.sin(t * speed * 0.47 + seed * 2.1) * amp * 0.35;
}
export function mTalk(envArr, fps, t, gain = 1.35) {
  if (!envArr || !envArr.length) return 0;
  const f = Math.max(0, Math.min(envArr.length - 1, Math.round(t * fps)));
  const prev = envArr[Math.max(0, f - 1)] ?? 0;
  const cur = envArr[f] ?? 0;
  const next = envArr[Math.min(envArr.length - 1, f + 1)] ?? 0;
  return clamp(0, 1, (prev * 0.2 + cur * 0.6 + next * 0.2) * gain);
}

// Continuous motivated 3D camera rig: NEVER frozen!
// Combines Motion curve dolly/truck/tilt/FOV + organic handheld drift + optional impact spring shake.
export function mCamera(cam, t, t0, t1, fromPose, toPose, opts = {}) {
  const k = mRamp(t, t0, t1, opts.ease || 'gentle');
  const drift = opts.drift ?? 0.024;
  const calm = opts.silent ? 0.18 : 1.0;
  const dx = mNoise(t * 0.85, 1.1) * drift * calm;
  const dy = mNoise(t * 0.72, 4.7) * drift * 0.7 * calm;
  let sx = 0, sy = 0;
  if (opts.hitAt != null) {
    sx = mImpactShake(t, opts.hitAt, opts.hitAmp ?? 0.065, opts.hitOpts);
    sy = mImpactShake(t, opts.hitAt, (opts.hitAmp ?? 0.065) * 0.72, { decay: 13, freq: 31 });
  }
  const px = fromPose.pos[0] + (toPose.pos[0] - fromPose.pos[0]) * k + dx + sx;
  const py = fromPose.pos[1] + (toPose.pos[1] - fromPose.pos[1]) * k + dy + sy;
  const pz = fromPose.pos[2] + (toPose.pos[2] - fromPose.pos[2]) * k;
  const tx = fromPose.target[0] + (toPose.target[0] - fromPose.target[0]) * k + dx * 0.35;
  const ty = fromPose.target[1] + (toPose.target[1] - fromPose.target[1]) * k + dy * 0.35;
  const tz = fromPose.target[2] + (toPose.target[2] - fromPose.target[2]) * k;
  const fA = fromPose.fov ?? 44, fB = toPose.fov ?? fA;

  cam.fov = fA + (fB - fA) * k;
  cam.position.set(px, py, pz);
  cam.up.set(0, 1, 0);
  cam.lookAt(tx, ty, tz);
  cam.updateProjectionMatrix();
  return k;
}

// Helper for live interactive browser playback (uses Motion `animate` + `threeEffect` directly!)
export function mLiveOrbit(mesh, axis = 'rotation.y', to = Math.PI * 2, duration = 6) {
  const mv = motionValue(0);
  const [objKey, prop] = axis.includes('.') ? axis.split('.') : [axis, null];
  if (prop && mesh[objKey]) {
    threeEffect(mesh[objKey], { [prop]: mv });
  } else {
    threeEffect(mesh, { [axis]: mv });
  }
  return animate(mv, to, { duration, repeat: Infinity, ease: 'linear' });
}
