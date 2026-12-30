// engine3d/showcase3d.js (v7) — Universal proof showcase exercising ALL 12 sets, ALL 14 cast rigs,
// OpenGL normal maps, RoundedBoxGeometry furniture, organic clustered trees/grass, optical DepthTexture DoF,
// live RenderTarget mirror, rim-wrap cel shader, buildCustomRoom(spec), and automated validator3d checks!
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as TEX from './textures.js';
import { INK, CAST, defineCharacter, createChar3D } from './character3d.js';
import {
  buildCorridor, buildBedroom, buildBackyard, buildBunker, buildKitchen,
  buildClassroom, buildCanteen, buildBathroom, buildStreet, buildRooftop,
  buildVoid, buildDeskInsert, buildCustomRoom, animateDust,
} from './sets3d.js';
import { GRADES, FilmicDoFGradeShader } from './post3d.js';
import { validateSceneState, formatReport } from './validator3d.js';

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

// Verify custom runtime character creation works cleanly alongside built-in CAST
defineCharacter('custom_hero', {
  body: 'hero', top: 'hoodie', col: '#1888e8', dk: '#0b52a4', lt: '#70c8ff',
  trim: '#ffe066', pants: '#201a44', pantsD: '#120e2c', hair: 'cap', hairC: '#2b2448',
});

function mkBundle(builder, skyPreset, fogCol, fogNear, fogFar, useRenderer = false) {
  const scene = new THREE.Scene();
  const sky = TEX.skyEquirect(skyPreset);
  scene.background = sky;
  scene.environment = pmrem.fromEquirectangular(sky).texture;
  scene.environmentIntensity = 0.55;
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
function place(key, who, scene, x, z, h, pose, tint = '#ffffff', rim = null, camObj = cam) {
  const ch = actor(key, who, h, scene);
  ch.mesh.position.set(x, 0, z);
  ch.mesh.lookAt(camObj.position.x, 0, camObj.position.z);
  ch.update(pose, tint, rim);
  return ch;
}
function setCam(x, y, z, tx, ty, tz, fov = 44) {
  cam.fov = fov; cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix();
}
function project3D(vec, c = cam) {
  const p = vec.clone().project(c);
  if (p.z < -1 || p.z > 1) return null;
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H };
}
function drawBadge(x, y, text, pal, sc = 1.0) {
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
  ctx.save(); ctx.fillStyle = 'rgba(20,10,48,0.78)';
  ctx.beginPath(); ctx.roundRect(24, H - 72, Math.max(260, text.length * 16 + 44), 48, 12); ctx.fill();
  ctx.strokeStyle = '#68d4ff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff8ec'; ctx.font = '700 22px "DejaVu Sans", sans-serif';
  ctx.textBaseline = 'middle'; ctx.fillText(text, 44, H - 48); ctx.restore();
}

// 12 showcase shots (t = 0..11 seconds @ 1 shot/sec)
const SHOTS = [
  'bedroom', 'backyard', 'bunker', 'corridor',
  'kitchen', 'classroom', 'canteen', 'bathroom',
  'street', 'rooftop', 'deskInsert', 'castLineup',
];

function renderShot(f) {
  const idx = Math.max(0, Math.min(SHOTS.length - 1, Math.floor(f / FPS)));
  const name = SHOTS[idx];
  const t = f / FPS;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  hideAll();
  if (mirrorBadge) mirrorBadge.visible = false;
  const badges = [];

  if (name === 'bedroom') {
    const sc = SCENES.bedroom.scene; animateDust(SCENES.bedroom.built.dust, t, 0.7);
    setCam(0.05, 1.38, 0.55, 0.0, 1.36, 4.4, 42);
    place('hero', 'hero', sc, 0.04, 2.38, 1.56, {
      exp: 'worried', yaw: -0.06, pitch: -0.03, lookY: -0.08,
      armR: { hand: [52, -405], bend: -0.65, pose: 'grip' },
    }, '#fff8ff', { col: '#ffe2ba', dir: -1.0, amt: 0.25 });
    renderGL(sc, 'daylight', { focus: 1.85, range: 1.35, bokeh: 2.35 }, f);
    drawLabel('01 BEDROOM — optical DoF + #28066a rig');
  } else if (name === 'backyard') {
    const sc = SCENES.backyard.scene; animateDust(SCENES.backyard.built.dust, t, 0.8);
    setCam(0.0, 1.34, -1.65, 0.0, 1.24, 4.4, 44);
    place('hero', 'hero', sc, 0.28, 2.75, 1.56, {
      exp: 'determined', yaw: -1.35, bodyYaw: -1.25, lean: -0.05,
      legL: { foot: [-38, 0] }, legR: { foot: [42, 0] },
      armL: { hand: [-95, -240], bend: 0.4, pose: 'fist' },
    }, '#fff8ec', { col: '#fff2cc', dir: 1.0, amt: 0.24 });
    place('friend', 'friend', sc, -1.32, 4.25, 1.50, {
      exp: 'deadpan', yaw: 0.18, armL: { hand: [-50, -405], bend: 0.6, pose: 'grip' }, armR: { hand: [50, -405], bend: -0.6, pose: 'grip' },
    }, '#f8fff2', { col: '#fff2cc', dir: 1.0, amt: 0.22 });
    renderGL(sc, 'daylight', { focus: 4.4, range: 4.2, bokeh: 0.35 }, f);
    drawLabel('02 BACKYARD — organic trees + grass + 0$');
  } else if (name === 'bunker') {
    const sc = SCENES.bunker.scene; animateDust(SCENES.bunker.built.dust, t, 0.6);
    setCam(-0.18, 1.48, 0.05, 0.05, 1.18, 4.2, 46);
    place('professor', 'professor', sc, 0.38, 2.95, 1.56, {
      exp: 'deadpan', yaw: -0.14, armL: { hand: [-120, -420], bend: 0.45, pose: 'open' }, armR: { hand: [125, -490], bend: -0.7, pose: 'grip' },
    }, '#f6f6ff', { col: '#ffdba0', dir: 1.0, amt: 0.25 });
    place('hero', 'hero', sc, -0.78, 3.25, 1.56, { exp: 'sad', yaw: 0.24 }, '#f0f2ff', { col: '#a4c8ff', dir: -1.0, amt: 0.28 });
    renderGL(sc, 'bunker', { focus: 3.1, range: 2.8, bokeh: 0.65 }, f);
    drawLabel('03 BUNKER — concrete normal maps + console');
  } else if (name === 'corridor') {
    const sc = SCENES.corridor.scene; animateDust(SCENES.corridor.built.dust, t, 0.9);
    setCam(-0.18, 1.05, 0.1, 0.12, 1.18, 4.8, 46);
    place('sana', 'sana', sc, -1.28, 5.65, 1.50, { exp: 'smile', yaw: 0.45 }, '#ffeede');
    const KX = place('kabir', 'kabir', sc, 0.92, 4.15, 1.78, { exp: 'smug', yaw: -0.22, armL: { hand: [-122, -372], bend: 0.42, pose: 'fist' }, armR: { hand: [122, -372], bend: -0.42, pose: 'fist' } }, '#fff2df', { col: '#ffebc2', dir: -1.0, amt: 0.26 });
    place('hero', 'hero', sc, -0.26, 2.75, 1.56, { exp: 'worried', yaw: 0.25 }, '#fff8ee', { col: '#ffebc2', dir: -1.0, amt: 0.28 });
    renderGL(sc, 'daylight', { focus: 2.8, range: 3.5, bokeh: 0.45 }, f);
    const kp = project3D(new THREE.Vector3(KX.mesh.position.x, KX.height + 0.24, KX.mesh.position.z));
    if (kp) { drawBadge(kp.x, kp.y, 12, TEX.scorePalette(12), 1.08); badges.push({ x: kp.x, y: kp.y, val: 12 }); }
    drawLabel('04 CORRIDOR — terrazzo + lockers normalMap');
  } else if (name === 'kitchen') {
    const sc = SCENES.kitchen.scene; animateDust(SCENES.kitchen.built.dust, t, 0.8);
    setCam(-0.32, 1.38, 0.45, 0.26, 1.30, 3.8, 46);
    const MX = place('maa', 'maa', sc, 0.42, 3.55, 1.56, { exp: 'smile', yaw: -0.18, armL: { hand: [-110, -490], bend: 0.45, pose: 'open' } }, '#fff2da', { col: '#ffdca0', dir: 1.0, amt: 0.26 });
    renderGL(sc, 'morning', { focus: 3.0, range: 2.6, bokeh: 0.5 }, f);
    const mp = project3D(new THREE.Vector3(MX.mesh.position.x, MX.height + 0.24, MX.mesh.position.z));
    if (mp) { drawBadge(mp.x, mp.y, 100, TEX.scorePalette(100), 1.15); badges.push({ x: mp.x, y: mp.y, val: 100 }); }
    drawLabel('05 KITCHEN — warm morning + beveled cabs');
  } else if (name === 'classroom') {
    const sc = SCENES.classroom.scene; SCENES.classroom.built.fan.rotation.y = 0.7;
    animateDust(SCENES.classroom.built.dust, t, 0.9);
    setCam(0.35, 1.52, -0.35, 0.05, 1.18, 3.6, 46);
    place('hero', 'hero', sc, -0.88, 2.25, 1.56, { exp: 'soft', yaw: 0.48 }, '#fff8ee', { col: '#ffebb8', dir: -1.0, amt: 0.24 });
    place('zoya', 'zoya', sc, 0.92, 2.30, 1.50, { exp: 'smile', yaw: -0.35, blush: 0.45 }, '#fff8ee', { col: '#ffebb8', dir: -1.0, amt: 0.22 });
    renderGL(sc, 'kindness', { focus: 2.7, range: 3.4, bokeh: 0.45 }, f);
    drawLabel('06 CLASSROOM — beveled desks + outside tree');
  } else if (name === 'canteen') {
    const sc = SCENES.canteen.scene;
    setCam(-2.6, 2.75, 0.45, 0.65, 1.05, 4.4, 48);
    place('meera', 'meera', sc, 1.45, 4.2, 1.50, { exp: 'smile', yaw: -0.6 }, '#e4ecd8');
    place('rohan', 'rohan', sc, -0.25, 4.4, 1.50, { exp: 'smile', yaw: 0.7 }, '#e4ecd8');
    place('kabir', 'kabir', sc, 0.55, 3.85, 1.78, { exp: 'smug', yaw: -0.15 }, '#e4ecd8');
    renderGL(sc, 'daylight', {}, f);
    drawLabel('07 CANTEEN — elevated CCTV angle');
  } else if (name === 'bathroom') {
    const B = SCENES.bathroom.built, sc = SCENES.bathroom.scene;
    B.mirrorMat.uniforms.uFog.value = 0.34; B.mirrorMat.uniforms.uWipe.value = 0.88; B.mirrorMat.uniforms.uGlow.value = 0.85;
    mirrorCam.position.set(0, 1.58, 4.00); mirrorCam.lookAt(0, 1.48, 2.35); mirrorCam.updateProjectionMatrix();
    const rh = place('hero_refl', 'hero', sc, 0, 2.55, 1.56, { exp: 'shock', pitch: 0.16, lookY: -0.5 }, '#fff0d8', { col: '#ffba49', dir: 0.0, amt: 0.35 }, mirrorCam);
    if (rh.shadowDecal) rh.shadowDecal.visible = false;
    mirrorBadge.visible = true; mirrorBadge.position.set(0, 1.84, 2.59);
    B.mirrorPlane.visible = false;
    const prevT = renderer.getRenderTarget(), prevSh = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(B.mirrorRT); renderer.clear(); renderer.render(sc, mirrorCam);
    renderer.setRenderTarget(prevT); renderer.shadowMap.autoUpdate = prevSh;
    B.mirrorPlane.visible = true; rh.mesh.visible = false; mirrorBadge.visible = false;
    setCam(0.06, 1.66, 2.15, 0.0, 1.78, 4.04, 38);
    renderGL(sc, 'night', {}, f);
    drawLabel('08 BATHROOM — live mirror (door leak fixed)');
  } else if (name === 'street') {
    const sc = SCENES.street.scene; animateDust(SCENES.street.built.dust, t, 0.8);
    setCam(-0.4, 1.52, -0.6, 0.25, 1.25, 8.2, 46);
    place('detective', 'detective', sc, -0.82, 4.1, 1.78, { exp: 'determined', yaw: 0.22 }, '#ffe8dc', { col: '#ffbe88', dir: -1.0, amt: 0.42 });
    place('agent', 'agent', sc, 0.85, 4.5, 1.56, { exp: 'neutral', yaw: -0.2 }, '#e6e8ff', { col: '#6ce0ff', dir: 1.0, amt: 0.38 });
    renderGL(sc, 'sunset', { focus: 4.8, range: 5.5, bokeh: 0.5 }, f);
    drawLabel('09 STREET — sunset + car3D + streetLamp3D');
  } else if (name === 'rooftop') {
    const sc = SCENES.rooftop.scene; animateDust(SCENES.rooftop.built.dust, t, 0.7);
    setCam(0.2, 1.48, -0.6, 0.0, 1.55, 7.6, 48);
    place('dad', 'dad', sc, -0.95, 3.85, 1.78, { exp: 'soft', yaw: 0.35 }, '#ffe8d8', { col: '#ffb878', dir: -1.0, amt: 0.42 });
    place('custom_hero', 'custom_hero', sc, 0.72, 3.65, 1.56, { exp: 'smile', yaw: -0.3 }, '#fff2e4', { col: '#ffb878', dir: -1.0, amt: 0.42 });
    renderGL(sc, 'sunset', { focus: 4.4, range: 5.0, bokeh: 0.4 }, f);
    drawLabel('10 ROOFTOP — skyline + string lights + custom cast');
  } else if (name === 'deskInsert') {
    const sc = SCENES.deskInsert.scene;
    setCam(-0.18, 2.02, 1.82, 0, 0.25, 0, 42);
    renderGL(sc, 'daylight', { focus: 2.3, range: 1.8, bokeh: 0.65 }, f);
    drawLabel('11 DESK INSERT — RoundedBox backpack + slats');
  } else if (name === 'castLineup') {
    // Showcase buildCustomRoom(spec) + ALL 14 built-in characters!
    const sc = SCENES.custom.scene; animateDust(SCENES.custom.built.dust, t, 0.5);
    setCam(0.0, 1.38, -5.8, 0.0, 1.05, 2.8, 44);
    const names = Object.keys(CAST).filter(n => n !== 'custom_hero');
    names.forEach((n, i) => {
      const row = i < 7 ? 0 : 1, col = i % 7;
      const xx = (col - 3) * 1.18, zz = row === 0 ? 1.4 : 3.2;
      place('cast_' + n, n, sc, xx, zz, CAST[n].body === 'tall' ? 1.72 : 1.50, {
        exp: i % 3 === 0 ? 'smile' : i % 3 === 1 ? 'deadpan' : 'determined',
        yaw: (col - 3) * -0.06,
      }, '#fff8ff', { col: '#ffe2ba', dir: -1.0, amt: 0.34 });
    });
    renderGL(sc, 'daylight', {}, f);
    drawLabel(`12 CAST LINEUP (${names.length}) + buildCustomRoom()`);
  }

  const shotIssues = validateSceneState({ shot: name, cam, actors: ACTORS, badges, renderer });
  if (shotIssues.length) ISSUES.push(...shotIssues);
  return name;
}

async function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.setSize(GL_W, GL_H, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;

    pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileEquirectangularShader();

    SCENES.corridor = mkBundle(buildCorridor, 'daylight', '#d8c8ba', 17, 42);
    SCENES.bedroom = mkBundle(buildBedroom, 'daylight', '#e8dcf4', 12, 30);
    SCENES.backyard = mkBundle(buildBackyard, 'daylight', '#cbe8fa', 20, 48);
    SCENES.bunker = mkBundle(buildBunker, 'night', '#181e46', 9, 24);
    SCENES.kitchen = mkBundle(buildKitchen, 'morning', '#f5deb8', 11, 28);
    SCENES.classroom = mkBundle(buildClassroom, 'daylight', '#e8dcc6', 12, 30);
    SCENES.canteen = mkBundle(buildCanteen, 'daylight', '#c8c0b4', 14, 34);
    SCENES.bathroom = mkBundle(buildBathroom, 'night', '#101830', 8, 20, true);
    SCENES.street = mkBundle(buildStreet, 'sunset', '#b4789c', 18, 48);
    SCENES.rooftop = mkBundle(buildRooftop, 'sunset', '#a86c92', 20, 56);
    SCENES.void = mkBundle(buildVoid, 'night', '#141a48', 14, 36);
    SCENES.deskInsert = mkBundle(buildDeskInsert, 'daylight', null, 10, 30);
    SCENES.custom = mkBundle(() => buildCustomRoom({
      width: 12, depth: 8, height: 3.8, floor: 'terrazzo', wall: 'plaster', wallColor: '#e2d8ee', ceilColor: '#f6f2fc',
      props: [
        { type: 'sofa', pos: [-4.0, 0, 5.8], rotY: 0.25, col: '#4a64a2' },
        { type: 'bookshelf', pos: [4.2, 0, 6.2], rotY: -0.25 },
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

    // Bulletproof single-render DepthTexture target for optical DoF!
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
