// engine3d/template_story3d.js (v7) — Reusable starter template for ANY future TOI-style 3D video!
// Load any project via: /engine3d/index.html?project=projects/MY_VIDEO&scale=0.75
// Automatically reads env.json (if present), sets up DepthTexture optical DoF, validator3d, 12 sets, & defineCharacter().
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as TEX from './textures.js';
import { defineCharacter, createChar3D, blink, walkFront } from './character3d.js';
import { buildCorridor, buildBedroom, buildBackyard, buildBunker, buildCustomRoom, animateDust } from './sets3d.js';
import { GRADES, FilmicDoFGradeShader } from './post3d.js';
import { validateSceneState, formatReport } from './validator3d.js';

const W = 1920, H = 1080, FPS = 30, DUR = 12.0;
const qs = new URLSearchParams(window.location.search);
const PROJECT = qs.get('project') || '';
const GL_SCALE = Math.max(0.4, Math.min(1.0, parseFloat(qs.get('scale') || '0.75')));
const GL_W = Math.round(W * GL_SCALE), GL_H = Math.round(H * GL_SCALE);
const glCanvas = document.getElementById('gl'); glCanvas.width = GL_W; glCanvas.height = GL_H;
const outCanvas = document.getElementById('out'); const ctx = outCanvas.getContext('2d');

let renderer, sceneRT, composer, gradePass, cam, pmrem, envData = [];
const SCENES = {}, ACTORS = {};

// Example custom character definition:
defineCharacter('my_hero', { body: 'hero', top: 'hoodie', col: '#0c63f2', dk: '#0540be', lt: '#6eb4ff', trim: '#18c2ff' });

function renderGL(scene, gradeName, dof = {}, f = 0) {
  const g = GRADES[gradeName] || GRADES.daylight;
  renderer.toneMappingExposure = g.exp;
  renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
  const u = gradePass.uniforms;
  u.tDepth.value = sceneRT.depthTexture; u.uHasDepth.value = dof.bokeh > 0 ? 1.0 : 0.0;
  u.uRes.value.set(GL_W, GL_H); u.uFocusDist.value = dof.focus ?? 3.0; u.uBlurRange.value = dof.range ?? 1.8; u.uBokeh.value = dof.bokeh ?? 0.0;
  u.uNear.value = cam.near; u.uFar.value = cam.far; u.uContrast.value = g.contrast; u.uSat.value = g.sat;
  u.uBlackToe.value = g.blackLift; u.uWarmHi.value.set(...g.warmHi); u.uCoolSh.value.set(...g.coolSh);
  u.uToneCol.value.set(g.toneCol); u.uToneAmt.value = g.toneAmt; u.uVig.value = g.vig; u.uSeed.value = (f * 1.37) % 97.1;
  composer.render(); ctx.drawImage(glCanvas, 0, 0, W, H);
}

function actor(key, who, h, scene) {
  if (!ACTORS[key]) { ACTORS[key] = createChar3D(who, h); ACTORS[key].castName = typeof who === 'string' ? who : null; }
  const ch = ACTORS[key];
  if (ch.mesh.parent !== scene) { if (ch.mesh.parent) ch.mesh.parent.remove(ch.mesh); scene.add(ch.mesh); }
  ch.mesh.visible = true; return ch;
}

function renderShot(f) {
  const t = f / FPS;
  for (const k in ACTORS) ACTORS[k].mesh.visible = false;
  const sc = SCENES.bedroom.scene; animateDust(SCENES.bedroom.built.dust, t, 0.7);
  cam.position.set(-0.18, 1.38, 0.65 + t * 0.02); cam.lookAt(0.08, 1.30, 3.8); cam.updateProjectionMatrix();
  const v = envData[Math.min(envData.length - 1, Math.max(0, Math.round(t * FPS)))] || 0;
  const h = actor('hero', 'my_hero', 1.56, sc);
  h.mesh.position.set(-0.04, 0, 2.38); h.mesh.lookAt(cam.position.x, 0, cam.position.z);
  h.update({ exp: { open: 0.92, browY: 0.02, browIn: 0.04, browOut: -0.02, browArc: 0.04, asym: 0, mc: 0.1, mw: 0.1, mo: v * 0.65, pupil: 1 }, blink: blink(t, [1.5, 4.2, 8.0]), ...walkFront(0, 0) }, '#fff8ff', { col: '#ffe2ba', dir: 1.0, amt: 0.4 });
  renderGL(sc, 'daylight', { focus: 1.75, range: 1.55, bokeh: 1.75 }, f);
}

async function init() {
  try {
    if (PROJECT) { try { const r = await fetch(`/${PROJECT}/env.json`); if (r.ok) envData = await r.json(); } catch {} }
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(GL_W, GL_H, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileEquirectangularShader();

    const mk = (b, skyP) => { const s = new THREE.Scene(), sk = TEX.skyEquirect(skyP); s.background = sk; s.environment = pmrem.fromEquirectangular(sk).texture; s.environmentIntensity = 0.55; const built = b(); s.add(built.group); return { scene: s, built }; };
    SCENES.bedroom = mk(buildBedroom, 'daylight');
    SCENES.corridor = mk(buildCorridor, 'daylight');
    SCENES.backyard = mk(buildBackyard, 'daylight');
    SCENES.bunker = mk(buildBunker, 'night');
    SCENES.custom = mk(() => buildCustomRoom({ width: 10, depth: 8, floor: 'wood', wall: 'plaster' }), 'morning');

    cam = new THREE.PerspectiveCamera(44, W / H, 0.1, 80);
    sceneRT = new THREE.WebGLRenderTarget(GL_W, GL_H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    sceneRT.depthTexture = new THREE.DepthTexture(GL_W, GL_H); sceneRT.depthTexture.type = THREE.UnsignedIntType;
    composer = new EffectComposer(renderer); composer.setSize(GL_W, GL_H);
    composer.addPass(new TexturePass(sceneRT.texture)); composer.addPass(new OutputPass());
    gradePass = new ShaderPass(FilmicDoFGradeShader); composer.addPass(gradePass);

    window.DURATION = DUR; window.FPS = FPS;
    window.renderFrame = renderShot;
    window.frameDataURL = (f, fmt = 'image/jpeg', q = 0.94) => { renderShot(f); return outCanvas.toDataURL(fmt, q); };
    window.runValidation = () => formatReport(validateSceneState({ shot: 'template', cam, actors: ACTORS, renderer }));
    renderShot(0); window.__READY = true;
  } catch (err) { window.__ERR = String(err && err.stack ? err.stack : err); console.error(err); }
}
init();
