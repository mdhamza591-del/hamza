// engine3d/post3d.js (v10 Calibrated) — Optical 24-tap Vogel DoF Bokeh + Exact @toi-histoire Color Grade!
// Calibrated mathematically against measured REF frames (kills BOTH milky grey veil AND highlight blowout!):
//   REF Bedroom:  p5=0.074, p50=0.455, p95=0.946, std=0.272, sat=0.343
//   REF Backyard: p5=0.168, p50=0.564, p95=0.899, std=0.235, sat=0.525
//   REF Bunker:   p5=0.057, p50=0.207, p95=0.988, std=0.273, sat=0.523
import * as THREE from 'three';

export const GRADES = {
  morning:  { contrast: 1.20, sat: 1.24, vib: 0.24, gamma: 1.14, gain: 1.02, blackLift: 0.008, warmHi: [1.07, 1.01, 0.88], coolSh: [0.90, 0.86, 1.10], toneCol: '#ffd080', toneAmt: 0.02, vig: 0.20, exp: 0.96, bloom: 0.06, sky: 'morning' },
  daylight: { contrast: 1.22, sat: 1.28, vib: 0.26, gamma: 1.16, gain: 1.03, blackLift: 0.008, warmHi: [1.05, 1.01, 0.92], coolSh: [0.88, 0.90, 1.12], toneCol: '#ffe6c0', toneAmt: 0.01, vig: 0.18, exp: 0.96, bloom: 0.05, sky: 'daylight' },
  backyard: { contrast: 1.22, sat: 1.30, vib: 0.28, gamma: 1.12, gain: 1.04, blackLift: 0.008, warmHi: [1.08, 1.03, 0.86], coolSh: [0.86, 0.92, 1.14], toneCol: '#fff0c0', toneAmt: 0.01, vig: 0.16, exp: 0.98, bloom: 0.05, sky: 'daylight' },
  bedroom:  { contrast: 1.24, sat: 1.22, vib: 0.24, gamma: 1.20, gain: 1.05, blackLift: 0.006, warmHi: [1.08, 1.00, 0.88], coolSh: [0.90, 0.82, 1.16], toneCol: '#ffd2a8', toneAmt: 0.015, vig: 0.24, exp: 0.94, bloom: 0.06, sky: 'daylight' },
  sunset:   { contrast: 1.24, sat: 1.30, vib: 0.28, gamma: 1.12, gain: 1.04, blackLift: 0.008, warmHi: [1.10, 0.96, 0.84], coolSh: [0.84, 0.76, 1.18], toneCol: '#ff9658', toneAmt: 0.04, vig: 0.28, exp: 0.98, bloom: 0.08, sky: 'sunset' },
  betrayal: { contrast: 1.28, sat: 1.28, vib: 0.20, gamma: 1.18, gain: 1.02, blackLift: 0.006, warmHi: [1.12, 0.86, 0.88], coolSh: [0.82, 0.72, 1.12], toneCol: '#6e0a24', toneAmt: 0.14, vig: 0.42, exp: 0.92, bloom: 0.08, sky: 'betrayal' },
  silence:  { contrast: 1.22, sat: 0.65, vib: 0.00, gamma: 1.22, gain: 0.96, blackLift: 0.008, warmHi: [0.94, 0.98, 1.10], coolSh: [0.74, 0.82, 1.20], toneCol: '#141a50', toneAmt: 0.22, vig: 0.44, exp: 0.86, bloom: 0.04, sky: 'silence' },
  kindness: { contrast: 1.20, sat: 1.26, vib: 0.26, gamma: 1.14, gain: 1.02, blackLift: 0.008, warmHi: [1.05, 1.04, 0.92], coolSh: [0.86, 1.00, 1.04], toneCol: '#8ef5c8', toneAmt: 0.02, vig: 0.18, exp: 0.96, bloom: 0.06, sky: 'kindness' },
  bunker:   { contrast: 1.28, sat: 1.18, vib: 0.16, gamma: 1.26, gain: 1.10, blackLift: 0.005, warmHi: [1.18, 1.06, 0.86], coolSh: [0.76, 0.80, 1.22], toneCol: '#16143e', toneAmt: 0.04, vig: 0.38, exp: 0.96, bloom: 0.08, sky: 'night' },
  night:    { contrast: 1.26, sat: 1.22, vib: 0.20, gamma: 1.16, gain: 1.06, blackLift: 0.006, warmHi: [1.06, 1.02, 1.04], coolSh: [0.76, 0.84, 1.22], toneCol: '#0f1842', toneAmt: 0.05, vig: 0.38, exp: 0.96, bloom: 0.06, sky: 'night' },
};

// True depth-aware optical Bokeh + Exact @toi-histoire Color Grade Shader (zero blowout, zero milky haze!)
export const FilmicDoFGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uHasDepth: { value: 0.0 },
    uRes: { value: new THREE.Vector2(1280, 720) },
    uFocusDist: { value: 3.0 },
    uBlurRange: { value: 2.2 },
    uBokeh: { value: 0.0 },
    uNear: { value: 0.1 },
    uFar: { value: 80.0 },
    uContrast: { value: 1.22 },
    uSat: { value: 1.28 },
    uVib: { value: 0.26 },
    uGamma: { value: 1.16 },
    uGain: { value: 1.03 },
    uBlackToe: { value: 0.008 },
    uBlackTint: { value: new THREE.Color('#14082e') },
    uWarmHi: { value: new THREE.Vector3(1.05, 1.01, 0.92) },
    uCoolSh: { value: new THREE.Vector3(0.88, 0.90, 1.12) },
    uToneCol: { value: new THREE.Color('#000000') },
    uToneAmt: { value: 0.0 },
    uVig: { value: 0.20 },
    uGrain: { value: 0.007 },
    uSeed: { value: 0.0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth;
    uniform vec2 uRes;
    uniform float uHasDepth, uFocusDist, uBlurRange, uBokeh, uNear, uFar;
    uniform float uContrast, uSat, uVib, uGamma, uGain, uBlackToe, uToneAmt, uVig, uGrain, uSeed;
    uniform vec3 uWarmHi, uCoolSh, uToneCol, uBlackTint;
    varying vec2 vUv;
    float linearZ(float d){
      float z_n = 2.0 * d - 1.0;
      return (2.0 * uNear * uFar) / max(0.001, uFar + uNear - z_n * (uFar - uNear));
    }
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uHasDepth > 0.5 && uBokeh > 0.01) {
        float dist = linearZ(texture2D(tDepth, vUv).x);
        float coc = clamp((abs(dist - uFocusDist) - 0.30) / max(0.3, uBlurRange), 0.0, 1.0) * uBokeh;
        if (coc > 0.03) {
          float ang0 = rnd(vUv * uRes) * 6.2831853;
          float radPx = coc * 8.5 * max(0.75, uRes.y / 720.0);
          vec3 acc = c; float wt = 1.0;
          const float GOLDEN = 2.39996323;
          for (int i = 1; i <= 24; i++) {
            float fi = float(i);
            float rr = sqrt(fi / 24.0) * radPx;
            float th = fi * GOLDEN + ang0;
            vec2 suv = clamp(vUv + vec2(cos(th), sin(th)) * (rr / uRes), 0.0, 1.0);
            float sd = linearZ(texture2D(tDepth, suv).x);
            float scoc = clamp((abs(sd - uFocusDist) - 0.22) / max(0.3, uBlurRange), 0.0, 1.0);
            float bgOK = (sd < dist - 0.35 && scoc < 0.25) ? 0.08 : 1.0;
            float w = mix(0.18, 1.0, scoc) * bgOK;
            acc += texture2D(tDiffuse, suv).rgb * w; wt += w;
          }
          c = acc / max(0.001, wt);
        }
      }
      // 1) Crisp black-toe removal (keeps shadows deep without grey veil)
      c = max(vec3(0.0), (c - uBlackToe) / max(0.001, 1.0 - uBlackToe));
      // 2) Rich midtone density (gamma > 1 prevents pastel wash!) + gentle gain
      c = pow(max(c, vec3(0.0)), vec3(uGamma)) * uGain;
      // 3) Smooth S-curve contrast centered at 0.48 (preserves golden hoodie #f6c418 chroma!)
      c = clamp((c - 0.48) * uContrast + 0.48, 0.0, 1.0);
      // 4) Deep royal-indigo shadow floor ONLY below 0.08 luma (never greys out walls!)
      vec3 blackLift = pow(max(uBlackTint, vec3(0.0)), vec3(1.0 / 2.2)) * 0.42;
      c = mix(blackLift, c, smoothstep(0.0, 0.08, max(c.r, max(c.g, c.b))));
      // 5) Split tone warm golden highlights / cool indigo shadows
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c *= mix(uCoolSh, uWarmHi, smoothstep(0.20, 0.85, l));
      // 6) Vibrance + saturation tuned so yellow hoodie & green leaves sing cleanly
      float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
      float curSat = mx > 0.01 ? (mx - mn) / mx : 0.0;
      float vibBoost = 1.0 + uVib * (1.0 - curSat) * smoothstep(0.05, 0.25, mx);
      float l2 = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l2), c, uSat * vibBoost);
      // 7) Act wash + subtle vignette + fine grain
      vec3 toneSRGB = pow(max(uToneCol, vec3(0.0)), vec3(1.0 / 2.2));
      c = mix(c, toneSRGB, uToneAmt);
      float d = length((vUv - 0.5) * vec2(1.04, 1.0));
      c *= 1.0 - uVig * smoothstep(0.42, 0.96, d);
      c += (rnd(vUv * uRes * 0.5) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
};
