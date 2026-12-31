// engine3d/post3d.js (v7) — True optical Depth-of-Field Bokeh shader + @toi-histoire FilmicColorGrade pass!
// Matches vid2_steps/key_02.jpg: hero stays razor-sharp while far 3D backgrounds melt into smooth lens bokeh.
// Fast enough for CPU SwiftShader (no heavy multi-pass BokehPass required; real GPU can opt in via ?bloom=1!).
import * as THREE from 'three';

export const GRADES = {
  morning:  { contrast: 1.12, sat: 1.14, blackLift: 0.035, warmHi: [1.06, 1.01, 0.90], coolSh: [0.94, 0.92, 1.05], toneCol: '#ffcb7e', toneAmt: 0.03, vig: 0.22, exp: 1.03, bloom: 0.06, sky: 'morning' },
  daylight: { contrast: 1.13, sat: 1.15, blackLift: 0.030, warmHi: [1.04, 1.01, 0.95], coolSh: [0.92, 0.94, 1.10], toneCol: '#ffe6c4', toneAmt: 0.01, vig: 0.20, exp: 1.02, bloom: 0.05, sky: 'daylight' },
  sunset:   { contrast: 1.15, sat: 1.18, blackLift: 0.038, warmHi: [1.10, 0.98, 0.86], coolSh: [0.90, 0.82, 1.14], toneCol: '#ff9c66', toneAmt: 0.06, vig: 0.28, exp: 1.00, bloom: 0.08, sky: 'sunset' },
  betrayal: { contrast: 1.24, sat: 1.20, blackLift: 0.025, warmHi: [1.10, 0.88, 0.90], coolSh: [0.86, 0.76, 1.10], toneCol: '#5c0c24', toneAmt: 0.16, vig: 0.42, exp: 0.92, bloom: 0.09, sky: 'betrayal' },
  silence:  { contrast: 1.18, sat: 0.68, blackLift: 0.032, warmHi: [0.92, 0.98, 1.10], coolSh: [0.74, 0.82, 1.20], toneCol: '#141a50', toneAmt: 0.24, vig: 0.44, exp: 0.84, bloom: 0.05, sky: 'silence' },
  kindness: { contrast: 1.11, sat: 1.16, blackLift: 0.030, warmHi: [1.05, 1.04, 0.95], coolSh: [0.90, 1.04, 1.02], toneCol: '#8ef5c8', toneAmt: 0.03, vig: 0.20, exp: 1.03, bloom: 0.07, sky: 'kindness' },
  bunker:   { contrast: 1.22, sat: 1.16, blackLift: 0.036, warmHi: [1.02, 0.98, 1.08], coolSh: [0.76, 0.82, 1.24], toneCol: '#18144a', toneAmt: 0.10, vig: 0.42, exp: 0.96, bloom: 0.08, sky: 'night' },
  night:    { contrast: 1.20, sat: 1.14, blackLift: 0.036, warmHi: [1.02, 1.00, 1.08], coolSh: [0.76, 0.86, 1.22], toneCol: '#0f1842', toneAmt: 0.08, vig: 0.40, exp: 1.00, bloom: 0.08, sky: 'night' },
};

// True depth-aware optical Bokeh + Filmic Indigo-Black Color Grade Shader (single ultra-fast pass!)
export const FilmicDoFGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uHasDepth: { value: 0.0 },
    uRes: { value: new THREE.Vector2(1280, 720) },
    uFocusDist: { value: 3.0 },
    uBlurRange: { value: 2.2 },
    uBokeh: { value: 0.0 }, // 0 = sharp wide shot, 1.0..2.2 = creamy f/1.8 CU bokeh!
    uNear: { value: 0.1 },
    uFar: { value: 80.0 },
    uContrast: { value: 1.13 },
    uSat: { value: 1.15 },
    uBlackToe: { value: 0.035 },
    uBlackTint: { value: new THREE.Color('#160a34') }, // lifted electric-indigo shadows (NEVER flat black!)
    uWarmHi: { value: new THREE.Vector3(1.04, 1.01, 0.95) },
    uCoolSh: { value: new THREE.Vector3(0.92, 0.94, 1.10) },
    uToneCol: { value: new THREE.Color('#000000') },
    uToneAmt: { value: 0.0 },
    uVig: { value: 0.22 },
    uGrain: { value: 0.012 },
    uSeed: { value: 0.0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth;
    uniform vec2 uRes;
    uniform float uHasDepth, uFocusDist, uBlurRange, uBokeh, uNear, uFar;
    uniform float uContrast, uSat, uBlackToe, uToneAmt, uVig, uGrain, uSeed;
    uniform vec3 uWarmHi, uCoolSh, uToneCol, uBlackTint;
    varying vec2 vUv;
    float linearZ(float d){
      float z_n = 2.0 * d - 1.0;
      return (2.0 * uNear * uFar) / max(0.001, uFar + uNear - z_n * (uFar - uNear));
    }
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // 24-tap Golden-Angle Vogel Disk optical CoC bokeh (zero 8-tap Poisson ghosting!)
      if (uHasDepth > 0.5 && uBokeh > 0.01) {
        float dist = linearZ(texture2D(tDepth, vUv).x);
        float coc = clamp((abs(dist - uFocusDist) - 0.30) / max(0.3, uBlurRange), 0.0, 1.0) * uBokeh;
        if (coc > 0.03) {
          float ang0 = rnd(vUv * uRes) * 6.2831853;
          float radPx = coc * 7.5;
          vec3 acc = c; float wt = 1.0;
          const float GOLDEN = 2.39996323;
          for (int i = 1; i <= 24; i++) {
            float fi = float(i);
            float rr = sqrt(fi / 24.0) * radPx;
            float th = fi * GOLDEN + ang0;
            vec2 suv = clamp(vUv + vec2(cos(th), sin(th)) * (rr / uRes), 0.0, 1.0);
            float sd = linearZ(texture2D(tDepth, suv).x);
            float scoc = clamp((abs(sd - uFocusDist) - 0.22) / max(0.3, uBlurRange), 0.0, 1.0);
            // Foreground guard: sharp hero never bleeds halo into blurred far background!
            float bgOK = (sd < dist - 0.35 && scoc < 0.25) ? 0.08 : 1.0;
            float w = mix(0.18, 1.0, scoc) * bgOK;
            acc += texture2D(tDiffuse, suv).rgb * w; wt += w;
          }
          c = acc / max(0.001, wt);
        }
      }
      // Subtle filmic toe + lifted royal-indigo darks matching @toi-histoire!
      vec3 blackLift = pow(max(uBlackTint, vec3(0.0)), vec3(1.0 / 2.2));
      vec3 toneSRGB = pow(max(uToneCol, vec3(0.0)), vec3(1.0 / 2.2));
      c = max(vec3(0.0), (c - uBlackToe) / max(0.001, 1.0 - uBlackToe));
      c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);
      c = mix(blackLift, c, smoothstep(0.0, 0.16, max(c.r, max(c.g, c.b))));
      // Split tone warm highlights / cool violet-blue shadows
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c *= mix(uCoolSh, uWarmHi, smoothstep(0.20, 0.86, l));
      float l2 = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l2), c, uSat);
      c = mix(c, toneSRGB, uToneAmt);
      float d = length((vUv - 0.5) * vec2(1.04, 1.0));
      c *= 1.0 - uVig * smoothstep(0.36, 0.94, d);
      c += (rnd(vUv * uRes * 0.5) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
};
