// engine3d/showcase3d.js (v10) — 100% Pure-Code Three.js r188 + Motion 15.1 Interactive Proof Suite
// ZERO static background PNGs, ZERO Blender Cycles, ZERO generate_image!
// Exercises ALL 12 live animated 3D sets, cohesive #28066a indigo crease ink, true character-behind-furniture
// occlusion, directional cast shadows, dark-shot head halo, live mirror reflection, optical DoF, and Motion JS
// continuous camera parallax + living clocks/fans/trees/clouds/steam/radar/beacons/walkers!
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as TEX from './textures.js';
import { INK, CAST, defineCharacter, createChar3D, walkFront } from './character3d.js';
import {
  buildCorridor, buildBedroom, buildBackyard, buildBunker, buildKitchen,
  buildClassroom, buildCanteen, buildBathroom, buildStreet, buildRooftop,
  buildVoid, buildDeskInsert, buildCustomRoom, animateSet,
} from './sets3d.js';
import { GRADES, FilmicDoFGradeShader } from './post3d.js';
import { mCamera, mBreath, mBlink, mEyeLife, mSpring, mStagger } from './motion3d.js';
import { validateSceneState, measureMotionDelta, checkFrameLook, formatReport } from './validator3d.js';

const W = 1920, H = 1080, FPS = 30;
const qs = new URLSearchParams(window.location.search);
const GL_SCALE = Math.max(0.4, Math.min(1.0, parseFloat(qs.get('scale') || '0.75')));
const GL_W = Math.round(W * GL_SCALE), GL_H = Math.round(H * GL_SCALE);

const glCanvas = document.getElementById('gl'); glCanvas.width = GL_W; glCanvas.height = GL_H;
const outCanvas = document.getElementById('out');
const ctx = outCanvas.getContext('2d');

let renderer, sceneRT, composer, texPass, gradePass, cam, pmrem, mirrorCam, mirrorBadge;
const SCENES = {};
const ACTORS = {};
const ISSUES = [];

defineCharacter('custom_hero', {
  body: 'hero', top: 'hoodie', col: '#1888e8', dk: '#0b52a4', lt: '#70c8ff',
  trim: '#ffe066', pants: '#201a44', pantsD: '#120e2c', hair: 'cap', hairC: '#2b2448',
});

function mkBundle(builder, skyPreset, fogCol, fogNear, fogFar, useRenderer = false) {
  const scene = new THREE.Scene();
  const sky = TEX.skyEquirect(skyPreset);
  scene.background = sky;
  scene.environment = pmrem.fromEquirectangular(sky).texture;
  scene.environmentIntensity = 0.44;
  if (fogCol) scene.fog = new THREE.Fog(fogCol, fogNear, fogFar);
  const built = useRenderer ? builder(renderer) : builder();
  scene.add(built.group);
  return { scene, built, skyPreset };
}

function actor(key, who, hMeters, scene) {
  if (!ACTORS[key]) {
    const ch = createChar3D(who, hMeters);
    ch.mesh.renderOrder = 2;
    ch.castName = typeof who === 'string' ? who : null;
    ACTORS[key] = ch;
  }
  const ch = ACTORS[key];
  if (ch.mesh.parent !== scene) {
    if (ch.mesh.parent) ch.mesh.parent.remove(ch.mesh);
    scene.add(ch.mesh);
  }
  ch.mesh.visible = true;
  return ch;
}
function hideAll() { for (const k in ACTORS) ACTORS[k].mesh.visible = false; }
function place(key, who, scene, x, z, h, pose, tint = '#ffffff', rim = null, camObj = cam, t = 0, seed = 1) {
  const ch = actor(key, who, h, scene);
  ch.mesh.position.set(x, 0, z);
  ch.mesh.lookAt(camObj.position.x, 0, camObj.position.z);
  const fullPose = {
    ...pose,
    bob: (pose.bob || 0) + mBreath(t, seed).bob,
    sway: (pose.sway || 0) + mBreath(t, seed).sway,
    string: (pose.string || 0) + mBreath(t, seed).string,
    blink: pose.blink ?? mBlink(t, seed),
    lookX: (pose.lookX || 0) + mEyeLife(t, seed).lookX,
    lookY: (pose.lookY || 0) + mEyeLife(t, seed).lookY,
  };
  ch.update(fullPose, tint, rim);
  return ch;
}
function project3D(vec, c = cam) {
  const p = vec.clone().project(c);
  if (p.z < -1 || p.z > 1) return null;
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H };
}
function drawBadge(x, y, text, pal, sc = 1.0) {
  if (sc <= 0.02) return;
  ctx.save(); ctx.translate(x, Math.max(92, Math.min(H - 92, y))); ctx.scale(sc, sc);
  const gg = ctx.createRadialGradient(0, -10, 10, 0, -10, 118);
  gg.addColorStop(0, `rgba(${pal.glow},0.55)`); gg.addColorStop(1, `rgba(${pal.glow},0)`);
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, -10, 118, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, 30); ctx.lineTo(0, 56); ctx.lineTo(14, 30); ctx.closePath();
  ctx.fillStyle = pal.fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  const bw = Math.max(96, String(text).length * 42 + 40), bh = 74;
  ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2 - 4, bw, bh, 18);
  ctx.fillStyle = pal.fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.stroke();
  ctx.strokeStyle = pal.edge; ctx.lineWidth = 4.6; ctx.stroke();
  ctx.fillStyle = pal.txt; ctx.font = '900 50px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(text), 0, -2);
  ctx.restore();
}
function renderGL(scene, gradeName, dof = {}, f = 0) {
  const g = GRADES[gradeName] || GRADES.daylight;
  renderer.toneMappingExposure = g.exp;
  renderer.setRenderTarget(sceneRT);
  renderer.clear();
  renderer.render(scene, cam);
  renderer.setRenderTarget(null);
  const u = gradePass.uniforms;
  u.tDepth.value = sceneRT.depthTexture;
  u.uHasDepth.value = dof.bokeh > 0 ? 1.0 : 0.0;
  u.uRes.value.set(GL_W, GL_H);
  u.uFocusDist.value = dof.focus ?? 3.0;
  u.uBlurRange.value = dof.range ?? 1.8;
  u.uBokeh.value = dof.bokeh ?? 0.0;
  u.uNear.value = cam.near;
  u.uFar.value = cam.far;
  u.uContrast.value = g.contrast;
  u.uSat.value = g.sat;
  if (u.uVib) u.uVib.value = g.vib ?? 0.25;
  if (u.uGamma) u.uGamma.value = g.gamma ?? 1.0;
  if (u.uGain) u.uGain.value = g.gain ?? 1.0;
  u.uBlackToe.value = g.blackLift;
  u.uWarmHi.value.set(...g.warmHi);
  u.uCoolSh.value.set(...g.coolSh);
  u.uToneCol.value.set(g.toneCol);
  u.uToneAmt.value = g.toneAmt;
  u.uVig.value = g.vig;
  u.uSeed.value = (f * 1.37) % 97.1;
  composer.render();
  ctx.drawImage(glCanvas, 0, 0, W, H);
}
function drawLabel(text) {
  ctx.save(); ctx.fillStyle = 'rgba(20,10,48,0.82)';
  ctx.beginPath(); ctx.roundRect(24, H - 72, Math.max(300, text.length * 14.5 + 44), 48, 12); ctx.fill();
  ctx.strokeStyle = '#68d4ff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff8ec'; ctx.font = '700 21px "DejaVu Sans", sans-serif';
  ctx.textBaseline = 'middle'; ctx.fillText(text, 44, H - 48); ctx.restore();
}

const SHOTS = [
  'bedroom', 'backyard', 'bunker', 'corridor',
  'kitchen', 'classroom', 'canteen', 'bathroom',
  'street', 'rooftop', 'deskInsert', 'castLineup',
];

function renderSceneAt(name, lt = 0.45, f = 0, showHud = true) {
  const t = lt;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  hideAll();
  if (mirrorBadge) mirrorBadge.visible = false;
  const badges = [];
  const DUR = 1.6;

  if (name === 'bedroom') {
    const B = SCENES.bedroom; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.22, 1.36, 0.38], target: [0.0, 1.34, 4.4], fov: 42 }, { pos: [0.22, 1.40, 0.72], target: [0.0, 1.38, 4.4], fov: 41 });
    place('hero', 'hero', B.scene, 0.04, 2.38, 1.56, {
      exp: 'worried', yaw: -0.06, pitch: -0.03,
      armR: { hand: [52, -412], bend: -0.65, pose: 'grip', prop: 'phone', propDY: -16 },
    }, '#fff7ef', { col: '#ffe2ba', dir: -1.0, amt: 0.34, halo: 0.0 }, cam, t, 1.1);
    renderGL(B.scene, 'bedroom', { focus: 1.9, range: 2.2, bokeh: 1.18 }, f);
    if (showHud) drawLabel('01 BEDROOM — Motion dolly + swaying bunting/tree + DoF');
  } else if (name === 'backyard') {
    const B = SCENES.backyard; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.36, 1.32, -1.82], target: [0.0, 1.24, 4.4], fov: 44 }, { pos: [0.34, 1.38, -1.42], target: [0.0, 1.26, 4.4], fov: 43 });
    place('hero', 'hero', B.scene, 0.28, 2.75, 1.56, {
      exp: 'determined', yaw: -1.15, bodyYaw: -1.05, lean: -0.04,
      legL: { foot: [-38, 0] }, legR: { foot: [42, 0] },
      armL: { hand: [-95, -240], bend: 0.4, pose: 'fist' },
    }, '#fff8ec', { col: '#fff2cc', dir: 1.0, amt: 0.28, halo: 0.0 }, cam, t, 1.3);
    place('friend', 'friend', B.scene, -1.32, 4.25, 1.50, {
      exp: 'deadpan', yaw: 0.18, armL: { hand: [-50, -405], bend: 0.6, pose: 'grip' }, armR: { hand: [50, -405], bend: -0.6, pose: 'grip' },
    }, '#f8fff2', { col: '#fff2cc', dir: 1.0, amt: 0.24, halo: 0.0 }, cam, t, 2.8);
    renderGL(B.scene, 'backyard', { focus: 4.5, range: 4.8, bokeh: 0.28 }, f);
    if (showHud) drawLabel('02 BACKYARD — grass occlusion + swaying leaf trees + clouds + 0$');
  } else if (name === 'bunker') {
    const B = SCENES.bunker; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [0.36, 1.54, -0.32], target: [-0.12, 1.18, 4.2], fov: 46 }, { pos: [-0.10, 1.48, 0.14], target: [-0.10, 1.22, 4.2], fov: 45 });
    // TRUE 3D OCCLUSION: Both Professor & yellow-hoodie hero frame cleanly beside live CRT radar console!
    place('professor', 'professor', B.scene, 0.06, 3.12, 1.58, {
      exp: 'deadpan', yaw: -0.18, armL: { hand: [-120, -420], bend: 0.45, pose: 'open' }, armR: { hand: [128, -488], bend: -0.68, pose: 'grip', prop: 'headphones' },
    }, '#fff2dc', { col: '#ffd898', dir: 1.0, amt: 0.44, halo: 0.45, haloCol: '#ffe2ba' }, cam, t, 4.1);
    place('hero', 'hero', B.scene, 1.06, 2.98, 1.56, { exp: 'worried', yaw: -0.22 }, '#fff2e4', { col: '#9cc4ff', dir: -1.0, amt: 0.42, halo: 0.45, haloCol: '#c6d4ff' }, cam, t, 1.5);
    renderGL(B.scene, 'bunker', { focus: 3.1, range: 3.4, bokeh: 0.42 }, f);
    if (showHud) drawLabel('03 BUNKER — live CRT radar + waist behind console + head halo');
  } else if (name === 'corridor') {
    const B = SCENES.corridor; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.34, 1.08, -0.08], target: [0.12, 1.18, 4.8], fov: 46 }, { pos: [0.06, 1.14, 0.56], target: [0.14, 1.20, 5.2], fov: 45 });
    const sx = -1.35 + (t / DUR) * 0.72;
    place('sana', 'sana', B.scene, sx, 7.2, 1.50, { exp: 'smile', yaw: 0.45, ...walkFront(t * 3.8, 0.45) }, '#ffeede', { col: '#ffebc2', dir: -1.0, amt: 0.22 }, cam, t, 5.2);
    const KX = place('kabir', 'kabir', B.scene, 0.92, 4.15, 1.78, { exp: 'smug', yaw: -0.22, armL: { hand: [-122, -372], bend: 0.42, pose: 'fist' }, armR: { hand: [122, -372], bend: -0.42, pose: 'fist' } }, '#fff2df', { col: '#ffebc2', dir: -1.0, amt: 0.30 }, cam, t, 2.4);
    place('hero', 'hero', B.scene, -0.26, 2.75, 1.56, { exp: 'worried', yaw: 0.25, ...walkFront(t * 3.2, 0.32) }, '#fff8ee', { col: '#ffebc2', dir: -1.0, amt: 0.32 }, cam, t, 1.2);
    renderGL(B.scene, 'daylight', { focus: 2.9, range: 4.0, bokeh: 0.36 }, f);
    const kp = project3D(new THREE.Vector3(KX.mesh.position.x, KX.height + 0.26, KX.mesh.position.z));
    if (kp) { const sc = mSpring(t, 0.0, 0.2, 1.08, { stiffness: 240, damping: 16 }); drawBadge(kp.x, kp.y, 12, TEX.scorePalette(12), sc); badges.push({ x: kp.x, y: kp.y, val: 12 }); }
    if (showHud) drawLabel('04 CORRIDOR — Motion push-in + walking background + live clock + ink');
  } else if (name === 'kitchen') {
    const B = SCENES.kitchen; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.46, 1.38, 0.34], target: [0.22, 1.32, 3.8], fov: 46 }, { pos: [0.02, 1.40, 0.68], target: [0.28, 1.32, 3.8], fov: 45 });
    const MX = place('maa', 'maa', B.scene, 0.42, 3.55, 1.56, { exp: 'smile', yaw: -0.18, armL: { hand: [-110, -490], bend: 0.45, pose: 'open' } }, '#fff2da', { col: '#ffdca0', dir: 1.0, amt: 0.30 }, cam, t, 3.3);
    renderGL(B.scene, 'morning', { focus: 3.1, range: 3.0, bokeh: 0.38 }, f);
    const mp = project3D(new THREE.Vector3(MX.mesh.position.x, MX.height + 0.38, MX.mesh.position.z));
    if (mp) { const sc = mSpring(t, 0.0, 0.25, 1.12, { stiffness: 230, damping: 17 }); drawBadge(mp.x, mp.y, 100, TEX.scorePalette(100), sc); badges.push({ x: mp.x, y: mp.y, val: 100 }); }
    if (showHud) drawLabel('05 KITCHEN — live clock + rising pot steam + swaying pendant');
  } else if (name === 'classroom') {
    const B = SCENES.classroom; animateSet(B.built, t, { fanSpeed: 3.4 });
    mCamera(cam, t, 0, DUR, { pos: [0.58, 1.50, -0.58], target: [0.02, 1.22, 3.8], fov: 46 }, { pos: [-0.14, 1.44, -0.10], target: [0.05, 1.22, 3.8], fov: 45 });
    // TRUE 3D OCCLUSION: hero & zoya stand behind foreground row of wood desks (z=3.65 > z=2.95)!
    place('hero', 'hero', B.scene, -0.88, 3.65, 1.56, { exp: 'soft', yaw: 0.42 }, '#fff8ee', { col: '#ffebb8', dir: -1.0, amt: 0.28 }, cam, t, 1.7);
    place('zoya', 'zoya', B.scene, 0.92, 3.68, 1.50, { exp: 'smile', yaw: -0.35, blush: 0.45 }, '#fff8ee', { col: '#ffebb8', dir: -1.0, amt: 0.26 }, cam, t, 3.9);
    renderGL(B.scene, 'kindness', { focus: 4.1, range: 4.2, bokeh: 0.34 }, f);
    if (showHud) drawLabel('06 CLASSROOM — desk occlusion + spinning fan + ticking clock');
  } else if (name === 'canteen') {
    const B = SCENES.canteen; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-2.75, 2.75, 0.35], target: [0.65, 1.05, 4.4], fov: 48 }, { pos: [-2.15, 2.65, 0.72], target: [0.68, 1.08, 4.4], fov: 47 });
    place('meera', 'meera', B.scene, 1.45, 4.2, 1.50, { exp: 'smile', yaw: -0.6 }, '#e4ecd8', null, cam, t, 2.2);
    place('rohan', 'rohan', B.scene, -0.25, 4.4, 1.50, { exp: 'smile', yaw: 0.7 }, '#e4ecd8', null, cam, t, 4.7);
    place('kabir', 'kabir', B.scene, 0.55, 3.85, 1.78, { exp: 'smug', yaw: -0.15 }, '#e4ecd8', null, cam, t, 6.1);
    renderGL(B.scene, 'daylight', {}, f);
    if (showHud) drawLabel('07 CANTEEN — CCTV angle + live clock + table occlusion');
  } else if (name === 'bathroom') {
    const B = SCENES.bathroom; animateSet(B.built, t);
    B.built.mirrorMat.uniforms.uFog.value = 0.34;
    B.built.mirrorMat.uniforms.uWipe.value = Math.min(0.92, 0.52 + t * 0.25);
    B.built.mirrorMat.uniforms.uGlow.value = 0.85;
    mirrorCam.position.set(0, 1.58, 4.00); mirrorCam.lookAt(0, 1.48, 2.35); mirrorCam.updateProjectionMatrix();
    const rh = place('hero_refl', 'hero', B.scene, 0, 2.55, 1.56, { exp: 'shock', pitch: 0.16, lookY: -0.5 }, '#eef2ff', { col: '#ffba49', dir: 0.0, amt: 0.40, halo: 0.72 }, mirrorCam, t, 1.9);
    if (rh.shadowDecal) rh.shadowDecal.visible = false;
    mirrorBadge.visible = true; mirrorBadge.position.set(0, 1.84, 2.59);
    B.built.mirrorPlane.visible = false;
    const prevT = renderer.getRenderTarget(), prevSh = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(B.built.mirrorRT); renderer.clear(); renderer.render(B.scene, mirrorCam);
    renderer.setRenderTarget(prevT); renderer.shadowMap.autoUpdate = prevSh;
    B.built.mirrorPlane.visible = true; rh.mesh.visible = false; mirrorBadge.visible = false;
    mCamera(cam, t, 0, DUR, { pos: [0.16, 1.66, 1.95], target: [0.0, 1.76, 4.04], fov: 39 }, { pos: [-0.04, 1.68, 2.32], target: [0.0, 1.80, 4.04], fov: 38 });
    renderGL(B.scene, 'night', {}, f);
    if (showHud) drawLabel('08 BATHROOM — live mirror reflection + animated drip + steam');
  } else if (name === 'street') {
    const B = SCENES.street; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.55, 1.52, -0.75], target: [0.25, 1.25, 8.2], fov: 46 }, { pos: [0.05, 1.50, -0.25], target: [0.25, 1.28, 8.2], fov: 45 });
    place('detective', 'detective', B.scene, -0.82, 4.1, 1.78, { exp: 'determined', yaw: 0.22 }, '#ffe8dc', { col: '#ffbe88', dir: -1.0, amt: 0.42, halo: 0.35 }, cam, t, 7.2);
    place('agent', 'agent', B.scene, 0.85, 4.5, 1.56, { exp: 'neutral', yaw: -0.2 }, '#e6e8ff', { col: '#6ce0ff', dir: 1.0, amt: 0.38, halo: 0.45 }, cam, t, 8.3);
    renderGL(B.scene, 'sunset', { focus: 4.8, range: 5.5, bokeh: 0.45 }, f);
    if (showHud) drawLabel('09 STREET — sunset cars + swaying trees + drifting clouds');
  } else if (name === 'rooftop') {
    const B = SCENES.rooftop; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [0.32, 1.48, -0.72], target: [0.0, 1.55, 7.6], fov: 48 }, { pos: [-0.14, 1.52, -0.22], target: [0.0, 1.58, 7.6], fov: 47 });
    place('dad', 'dad', B.scene, -0.95, 3.85, 1.78, { exp: 'soft', yaw: 0.35 }, '#ffe8d8', { col: '#ffb878', dir: -1.0, amt: 0.44, halo: 0.4 }, cam, t, 6.4);
    place('custom_hero', 'custom_hero', B.scene, 0.72, 3.65, 1.56, { exp: 'smile', yaw: -0.3 }, '#fff2e4', { col: '#ffb878', dir: -1.0, amt: 0.44, halo: 0.4 }, cam, t, 3.1);
    renderGL(B.scene, 'sunset', { focus: 4.4, range: 5.0, bokeh: 0.35 }, f);
    if (showHud) drawLabel('10 ROOFTOP — blinking beacons + spinning AC + drifting clouds');
  } else if (name === 'deskInsert') {
    const B = SCENES.deskInsert; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.32, 2.04, 1.88], target: [0, 0.25, 0], fov: 42 }, { pos: [0.14, 1.88, 1.66], target: [0, 0.28, 0], fov: 41 });
    renderGL(B.scene, 'daylight', { focus: 2.2, range: 1.8, bokeh: 0.55 }, f);
    if (showHud) drawLabel('11 DESK INSERT — sunlit slats + beveled backpack + ink edges');
  } else if (name === 'castLineup') {
    const B = SCENES.custom; animateSet(B.built, t);
    mCamera(cam, t, 0, DUR, { pos: [-0.28, 1.38, -5.9], target: [0.0, 1.05, 2.8], fov: 44 }, { pos: [0.28, 1.40, -5.65], target: [0.0, 1.05, 2.8], fov: 44 });
    const names = Object.keys(CAST).filter(n => n !== 'custom_hero');
    names.forEach((n, i) => {
      const row = i < 7 ? 0 : 1, col = i % 7;
      const xx = (col - 3) * 1.18, zz = row === 0 ? 1.4 : 3.2;
      const ent = mStagger(i, t, 0.0, 0.28, 0.02, 'pop');
      place('cast_' + n, n, B.scene, xx, zz, (CAST[n].body === 'tall' ? 1.72 : 1.50) * Math.max(0.92, ent), {
        exp: i % 3 === 0 ? 'smile' : i % 3 === 1 ? 'deadpan' : 'determined',
        yaw: (col - 3) * -0.06,
      }, '#fff8ff', { col: '#ffe2ba', dir: -1.0, amt: 0.32 }, cam, t, 1 + i * 0.7);
    });
    renderGL(B.scene, 'daylight', {}, f);
    if (showHud) drawLabel(`12 CAST LINEUP (${names.length}) + buildCustomRoom()`);
  }

  const shotIssues = validateSceneState({ shot: name, cam, actors: ACTORS, badges, renderer });
  if (shotIssues.length) ISSUES.push(...shotIssues);
  return name;
}

function renderShot(f) {
  const idx = Math.max(0, Math.min(SHOTS.length - 1, Math.floor(f / FPS)));
  const lt = ((f % FPS) / FPS) * 1.4 + 0.15;
  return renderSceneAt(SHOTS[idx], lt, f, true);
}

async function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.setSize(GL_W, GL_H, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 0.96;

    pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileEquirectangularShader();

    SCENES.corridor = mkBundle(buildCorridor, 'daylight', '#ffd9ba', 28, 72);
    SCENES.bedroom = mkBundle(buildBedroom, 'daylight', '#dfd2f0', 26, 65);
    SCENES.backyard = mkBundle(buildBackyard, 'daylight', '#9ed8ff', 36, 95);
    SCENES.bunker = mkBundle(buildBunker, 'night', '#141840', 18, 48);
    SCENES.kitchen = mkBundle(buildKitchen, 'morning', '#ffdca8', 24, 62);
    SCENES.classroom = mkBundle(buildClassroom, 'daylight', '#f2dec0', 26, 68);
    SCENES.canteen = mkBundle(buildCanteen, 'daylight', '#dfd0be', 28, 70);
    SCENES.bathroom = mkBundle(buildBathroom, 'night', '#0c142a', 14, 38, true);
    SCENES.street = mkBundle(buildStreet, 'sunset', '#b86c92', 26, 74);
    SCENES.rooftop = mkBundle(buildRooftop, 'sunset', '#a85e88', 28, 80);
    SCENES.void = mkBundle(buildVoid, 'night', '#101644', 22, 54);
    SCENES.deskInsert = mkBundle(buildDeskInsert, 'daylight', null, 10, 30);
    SCENES.custom = mkBundle(() => buildCustomRoom({
      width: 12, depth: 8, height: 3.8, floor: 'terrazzo', wall: 'plaster', wallColor: '#e2d8ee', ceilColor: '#f6f2fc',
      props: [
        { type: 'sofa', pos: [-4.0, 0, 5.8], rotY: 0.25, col: '#4a64a2' },
        { type: 'bookshelf', pos: [4.2, 0, 6.2], rotY: -0.25 },
        { type: 'clock', pos: [0, 2.55, 6.82], rotY: Math.PI },
        { type: 'plant', pos: [-5.2, 0, 4.4], s: 1.25 },
        { type: 'plant', pos: [5.2, 0, 4.4], s: 1.25 },
      ],
    }), 'daylight', '#eae2f5', 14, 32);

    mirrorCam = new THREE.PerspectiveCamera(48, 1.78 / 1.18, 0.1, 20);
    const mTex = TEX.badgeTex('41', TEX.scorePalette(41));
    mTex.wrapS = THREE.RepeatWrapping; mTex.repeat.x = -1; mTex.offset.x = 1; mTex.needsUpdate = true;
    mirrorBadge = new THREE.Sprite(new THREE.SpriteMaterial({ map: mTex, transparent: true, depthTest: false }));
    mirrorBadge.scale.set(0.48 * 1.5, 0.48, 1); mirrorBadge.renderOrder = 5; mirrorBadge.visible = false;
    SCENES.bathroom.scene.add(mirrorBadge);

    cam = new THREE.PerspectiveCamera(44, W / H, 0.1, 80);

    sceneRT = new THREE.WebGLRenderTarget(GL_W, GL_H, {
      type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
    });
    sceneRT.depthTexture = new THREE.DepthTexture(GL_W, GL_H);
    sceneRT.depthTexture.type = THREE.UnsignedIntType;

    composer = new EffectComposer(renderer);
    composer.setSize(GL_W, GL_H);
    texPass = new TexturePass(sceneRT.texture);
    composer.addPass(texPass);
    composer.addPass(new OutputPass());
    gradePass = new ShaderPass(FilmicDoFGradeShader);
    composer.addPass(gradePass);

    window.DURATION = SHOTS.length;
    window.FPS = FPS;
    window.SHOTS = SHOTS;
    window.renderFrame = renderShot;
    window.renderSceneAt = (name, lt = 0.45, showHud = true) => {
      renderSceneAt(name, lt, Math.round(lt * FPS), showHud);
      return outCanvas.toDataURL('image/jpeg', 0.94);
    };
    window.measureMotion = (names = ['corridor', 'classroom', 'bunker', 'backyard']) => {
      const results = {};
      for (const n of names) {
        renderSceneAt(n, 0.1, 3, false);
        const a = ctx.getImageData(0, 0, W, H);
        renderSceneAt(n, 1.3, 39, false);
        const b = ctx.getImageData(0, 0, W, H);
        const delta = measureMotionDelta(a, b, 6);
        const look = checkFrameLook(b, n, n === 'bunker' || n === 'bathroom');
        results[n] = { ...delta, ...look };
      }
      return results;
    };
    window.frameDataURL = (f, fmt = 'image/jpeg', q = 0.94) => { renderShot(f); return outCanvas.toDataURL(fmt, q); };
    window.runValidation = () => {
      ISSUES.length = 0;
      for (let i = 0; i < SHOTS.length; i++) renderShot(i * FPS);
      return formatReport(ISSUES);
    };
    renderShot(0);
    window.__READY = true;
  } catch (err) {
    window.__ERR = String(err && err.stack ? err.stack : err);
    console.error(err);
  }
}

init();
