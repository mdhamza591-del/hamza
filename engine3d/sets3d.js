// engine3d/sets3d.js (v7) — Universal PBR + Normal-Mapped 3D Set Library (12 ready sets + buildCustomRoom)
// Every surface uses OpenGL tangent-space normalMap (NoColorSpace), roughnessMap, RoundedBoxGeometry furniture,
// sculpted multi-cluster organic trees/hedges/grass, corner AO strips, volumetric shafts, and zero-error lighting!
import * as THREE from 'three';
import * as TEX from './textures.js';
import * as PROP from './props3d.js';

const { rbox, cyl } = PROP;
function normScale(s = 0.7) { return new THREE.Vector2(s, s); }
function pbrMat(texSet, opts = {}) {
  const m = { map: texSet.map, roughness: opts.roughness ?? 0.78, metalness: opts.metalness ?? 0.0 };
  if (texSet.normalMap) { m.normalMap = texSet.normalMap; m.normalScale = normScale(opts.normalScale ?? 0.75); }
  if (texSet.roughnessMap) { m.roughnessMap = texSet.roughnessMap; m.roughness = opts.roughness ?? 1.0; }
  return new THREE.MeshStandardMaterial(m);
}
function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; return m;
}
function aoEdge(w, h, x, y, z, rx, ry, rz, dark = 0.36) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: TEX.aoStripTex(dark), transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  m.rotation.order = 'YXZ';
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m;
}
function godRay(w, h, x, y, z, col = '#ffebb8', op = 0.09) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.2, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(cv);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  m.position.set(x, y, z); return m;
}
export function makeDust(n = 80, span = [5, 3.0, 12], col = '#fff0cb', size = 0.05) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * span[0];
    pos[i * 3 + 1] = 0.25 + Math.random() * span[1];
    pos[i * 3 + 2] = Math.random() * span[2] - 1.5;
    seed[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: TEX.dustTex(), color: col, size, transparent: true, opacity: 0.52, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.userData = { base: pos.slice(), seed }; return pts;
}
export function animateDust(pts, t, calm = 1) {
  if (!pts) return;
  const attr = pts.geometry.attributes.position, b = pts.userData.base, sd = pts.userData.seed;
  for (let i = 0; i < sd.length; i++) {
    const s = sd[i];
    attr.setXYZ(i, b[i * 3] + Math.sin(t * 0.45 * calm + s) * 0.14, b[i * 3 + 1] + Math.sin(t * 0.3 * calm + s * 1.3) * 0.1, b[i * 3 + 2] + Math.cos(t * 0.25 * calm + s) * 0.1);
  }
  attr.needsUpdate = true;
}

// Universal v10 living-world animator: NOTHING in any Three.js background is ever frozen!
export function animateSet(built, t, opts = {}) {
  if (!built) return;
  const calm = opts.silent ? 0.14 : (opts.calm ?? 1.0);
  if (built.dust) animateDust(built.dust, t, calm);
  if (built.fan) built.fan.rotation.y = t * (opts.fanSpeed ?? 2.6) * (opts.silent ? 0.35 : 1.0);
  if (built.acFan) built.acFan.rotation.x = t * 5.2;
  if (built.clocks) {
    for (const clk of built.clocks) if (clk.userData?.updateClock) clk.userData.updateClock(t);
  }
  if (built.trees) {
    built.trees.forEach((tr, i) => {
      tr.rotation.z = Math.sin(t * 0.95 + i * 1.7) * 0.024 * calm;
      tr.rotation.x = Math.cos(t * 0.72 + i * 2.3) * 0.012 * calm;
    });
  }
  if (built.clouds) {
    for (const cl of built.clouds) if (cl.userData?.updateClouds) cl.userData.updateClouds(t);
  }
  if (built.steam) {
    for (const st of built.steam) if (st.userData?.updateSteam) st.userData.updateSteam(t);
  }
  if (built.pendant) {
    built.pendant.rotation.z = Math.sin(t * 1.1) * 0.032 * calm;
    built.pendant.rotation.x = Math.cos(t * 0.85) * 0.014 * calm;
  }
  if (built.bunting) {
    built.bunting.rotation.x = Math.sin(t * 1.65) * 0.045 * calm;
  }
  if (built.consoleObj?.userData?.updateCRT) built.consoleObj.userData.updateCRT(t);
  if (built.drip) {
    const ph = (t * 0.78) % 1;
    built.drip.position.y = 1.08 - ph * ph * 0.18;
    built.drip.scale.setScalar(ph < 0.15 ? ph / 0.15 : (ph > 0.92 ? 0.2 : 1.0));
  }
  if (built.beacons) {
    built.beacons.forEach((b, i) => {
      const on = Math.sin(t * 2.8 + i * 1.9) > 0.2;
      b.material.emissiveIntensity = on ? 1.8 : 0.2;
      b.material.color.set(on ? '#ff4e64' : '#4a1828');
    });
  }
  if (built.bulbLight) {
    const base = built.bulbLight.userData.baseInt ?? built.bulbLight.intensity;
    built.bulbLight.userData.baseInt = base;
    built.bulbLight.intensity = base * (0.94 + 0.06 * Math.sin(t * 2.3));
  }
  if (built.bgWalkers) {
    built.bgWalkers.forEach((w) => {
      const u = (((t * w.speed + w.phase) % 1) + 1) % 1;
      w.mesh.position.set(w.x0 + (w.x1 - w.x0) * u, w.y ?? 0, w.z0 + (w.z1 - w.z0) * u);
    });
  }
}

function makeLightRig(g, sunPos, sunTarget, sunCol, sunInt, hemiSky, hemiGnd, hemiInt, shadowBox = 8) {
  const hemi = new THREE.HemisphereLight(hemiSky, hemiGnd, hemiInt); g.add(hemi);
  const sun = new THREE.DirectionalLight(sunCol, sunInt);
  sun.position.set(...sunPos); sun.target.position.set(...sunTarget);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 42;
  sun.shadow.camera.left = -shadowBox; sun.shadow.camera.right = shadowBox;
  sun.shadow.camera.top = shadowBox; sun.shadow.camera.bottom = -shadowBox;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  g.add(sun); g.add(sun.target);
  return { sun, hemi };
}

function pitchedHouse(w, h, d, wallCol, roofCol, winCol = '#d8eef8') {
  const hg = new THREE.Group();
  const wT = TEX.plasterWall(wallCol, 2, 1);
  hg.add(rbox(w, h, d, 0.05, pbrMat(wT, { roughness: 0.85, normalScale: 0.4 }), 0, h / 2, 0, true, true));
  // Triangular pitched gable roof (2 sloped boxes + central gable prism)
  const rT = TEX.brickWall(3, 2, roofCol);
  const rMat = pbrMat(rT, { roughness: 0.78, normalScale: 0.7 });
  const slopeW = Math.hypot(w * 0.56, h * 0.44);
  const ang = Math.atan2(h * 0.42, w * 0.52);
  for (const sd of [-1, 1]) {
    const sl = rbox(slopeW, 0.22, d + 0.55, 0.03, rMat, sd * w * 0.27, h + h * 0.19, 0, true, true);
    sl.rotation.z = -sd * ang; hg.add(sl);
  }
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w * 0.5, 0); gableShape.lineTo(w * 0.5, 0); gableShape.lineTo(0, h * 0.42); gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d - 0.04, bevelEnabled: false });
  gableGeo.translate(0, h - 0.02, -(d - 0.04) / 2);
  hg.add(new THREE.Mesh(gableGeo, pbrMat(wT, { roughness: 0.85, normalScale: 0.4 })));
  // Chimney
  hg.add(rbox(0.55, 1.15, 0.55, 0.03, new THREE.MeshStandardMaterial({ color: '#c46a4a', roughness: 0.85 }), -w * 0.26, h + h * 0.36, -d * 0.18));
  // Crisp white-framed windows on front (-Z) and side
  const trim = new THREE.MeshStandardMaterial({ color: '#fbf6ee', roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: winCol, roughness: 0.12, metalness: 0.25 });
  for (const wx of [-w * 0.24, w * 0.24]) {
    hg.add(rbox(0.92, 1.05, 0.08, 0.02, trim, wx, h * 0.52, -d / 2 - 0.01, false, true));
    hg.add(box(0.76, 0.88, 0.1, glass, wx, h * 0.52, -d / 2 - 0.01, false, false));
    hg.add(box(0.05, 0.88, 0.12, trim, wx, h * 0.52, -d / 2 - 0.01, false, false));
    hg.add(box(0.76, 0.05, 0.12, trim, wx, h * 0.52, -d / 2 - 0.01, false, false));
  }
  return hg;
}

// ---------- 1. CORRIDOR 3D (normal-mapped lockers, terrazzo, organic outside trees, sunbeams) ----------
export function buildCorridor() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 26), pbrMat(TEX.terrazzoFloor(3, 11), { roughness: 0.28, metalness: 0.05, normalScale: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 9); floor.receiveShadow = true; g.add(floor);

  const wallMat = pbrMat(TEX.plasterWall('#ead9c4', 3, 1), { roughness: 0.88, normalScale: 0.45 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 26), new THREE.MeshStandardMaterial({ color: '#f0e4d2', roughness: 0.92 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.25, 9); ceil.receiveShadow = true; g.add(ceil);
  const lm = new THREE.MeshBasicMaterial({ color: '#fff8ea' });
  for (let z = -1; z < 21; z += 3.2) g.add(rbox(1.18, 0.06, 1.55, 0.02, lm, 0.1, 3.22, z, false, false));

  // Right wall + instanced crimson lockers w/ OpenGL normal maps!
  g.add(box(0.25, 3.25, 26, wallMat, 2.75, 1.625, 9, false, true));
  const lckMat = pbrMat(TEX.lockerDoor('#d62d39', '#8c1421'), { roughness: 0.34, metalness: 0.18, normalScale: 0.95 });
  const sideMat = new THREE.MeshStandardMaterial({ color: '#6b101b', roughness: 0.45 });
  g.add(rbox(0.45, 0.12, 24, 0.02, new THREE.MeshStandardMaterial({ color: '#381022', roughness: 0.8 }), 2.4, 0.06, 8, true, true));
  const zList = []; for (let z = -2; z < 19.5; z += 0.5) zList.push(z);
  const bodyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.95, 0.48), sideMat, zList.length * 2);
  const doorInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.92, 0.46), lckMat, zList.length * 2);
  bodyInst.castShadow = bodyInst.receiveShadow = true; doorInst.castShadow = doorInst.receiveShadow = true;
  const _dm = new THREE.Object3D();
  zList.forEach((z, idx) => {
    for (let row = 0; row < 2; row++) {
      const k = idx * 2 + row, yy = row === 0 ? 0.60 : 1.56;
      _dm.position.set(2.42, yy, z); _dm.updateMatrix(); bodyInst.setMatrixAt(k, _dm.matrix);
      _dm.position.set(2.20, yy, z); _dm.updateMatrix(); doorInst.setMatrixAt(k, _dm.matrix);
    }
  });
  bodyInst.instanceMatrix.needsUpdate = true; doorInst.instanceMatrix.needsUpdate = true;
  g.add(bodyInst, doorInst);
  g.add(rbox(0.48, 0.06, 24, 0.015, sideMat, 2.4, 2.06, 8, true, true));

  const boxMat = new THREE.MeshStandardMaterial({ color: '#bc8850', roughness: 0.82 });
  for (let i = 0; i < 8; i++) {
    const z = 0.5 + i * 2.4;
    if (i % 3 === 1) {
      const pl = PROP.pottedPlant3D(0.95); pl.position.set(2.38, 2.09, z); g.add(pl);
    } else g.add(rbox(0.36, 0.24 + (i % 2) * 0.12, 0.48, 0.02, boxMat, 2.38, 2.21, z));
    if (i < 6) {
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.78), new THREE.MeshStandardMaterial({ map: TEX.posterTex(i), roughness: 0.6 }));
      pm.position.set(2.61, 2.66, 0.2 + i * 2.8); pm.rotation.y = -Math.PI / 2; g.add(pm);
    }
  }

  // Left wall w/ open bays, beveled mullions, radiators & sunbeams
  const woodTrim = new THREE.MeshStandardMaterial({ color: '#f4eadc', roughness: 0.56 });
  const wainscot = new THREE.MeshStandardMaterial({ color: '#b87f4d', roughness: 0.74 });
  const radMat = new THREE.MeshStandardMaterial({ color: '#ece6f0', roughness: 0.45 });
  g.add(box(0.22, 0.96, 26, wainscot, -2.62, 0.48, 9, true, true));
  g.add(box(0.22, 0.56, 26, wallMat, -2.62, 2.97, 9, true, true));
  for (let z = -3; z < 20; z += 3.0) {
    g.add(box(0.26, 1.85, 0.92, wallMat, -2.62, 1.84, z, true, true));
    const bz = z + 1.5;
    g.add(rbox(0.08, 1.76, 0.07, 0.015, woodTrim, -2.56, 1.84, bz, true, true));
    g.add(rbox(0.08, 0.07, 2.15, 0.015, woodTrim, -2.56, 2.12, bz, true, true));
    g.add(rbox(0.26, 0.08, 2.25, 0.02, woodTrim, -2.5, 0.96, bz, true, true));
    g.add(rbox(0.18, 0.56, 1.65, 0.03, radMat, -2.42, 0.44, bz, true, true));
    const ray = godRay(1.9, 4.4, -0.5, 1.45, bz + 0.55, '#ffe5b0', 0.036);
    ray.rotation.z = 0.88; ray.rotation.y = 0.16; g.add(ray);
  }
  // End double doors + EXIT sign
  g.add(box(5.8, 3.25, 0.25, wallMat, 0, 1.625, 21.5, false, true));
  const doorWood = new THREE.MeshStandardMaterial({ color: '#b57438', roughness: 0.65 });
  const glassM = new THREE.MeshStandardMaterial({ color: '#c4e6ea', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55 });
  for (const dx of [-0.72, 0.72]) {
    g.add(rbox(1.36, 2.32, 0.08, 0.02, doorWood, dx, 1.16, 21.32, true, true));
    g.add(box(1.06, 1.6, 0.10, glassM, dx, 1.28, 21.30, false, false));
  }
  const ex = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.28), new THREE.MeshBasicMaterial({ map: TEX.exitSignTex() }));
  ex.position.set(0, 2.68, 21.30); ex.rotation.y = Math.PI; g.add(ex);

  // Sculpted organic trees, drifting clouds & pitched-roof houses outside left windows!
  const extGnd = new THREE.Mesh(new THREE.PlaneGeometry(40, 48), pbrMat(TEX.grassGround(6, 7), { roughness: 0.9, normalScale: 0.45 }));
  extGnd.rotation.x = -Math.PI / 2; extGnd.position.set(-20, -0.08, 9); g.add(extGnd);
  const trees = [];
  for (let i = 0; i < 6; i++) {
    const tr = PROP.tree3D(0.95 + (i % 3) * 0.14, i + 2);
    tr.position.set(-6.5 - (i % 2) * 3.2, -0.08, -1 + i * 4.2); g.add(tr); trees.push(tr);
  }
  const clouds = PROP.cloudBand3D(7.5, -16, 48, 6, '#fff8f0', 0.85); clouds.rotation.y = Math.PI / 2; clouds.position.x = -26; g.add(clouds);
  const hCols = ['#f0d6be', '#e9c8aa', '#f4e2ca'];
  for (let i = 0; i < 3; i++) {
    const hh = pitchedHouse(5.5, 4.2, 5.2, hCols[i], '#c45e48');
    hh.rotation.y = -Math.PI / 2; hh.position.set(-18, -0.08, 1 + i * 8.5); g.add(hh);
  }
  // Live hallway wall clock over far end doorway
  const hallClk = PROP.clock3D(0.26, 10, 42, '#d83846');
  hallClk.position.set(-1.75, 2.52, 21.34); hallClk.rotation.y = Math.PI; g.add(hallClk);

  PROP.addInkEdges(g, '#28066a', 34, 0.30);
  g.add(aoEdge(26, 0.42, 2.18, 0.01, 9, -Math.PI / 2, -Math.PI / 2, 0, 0.34));
  g.add(aoEdge(26, 0.42, -2.50, 0.01, 9, -Math.PI / 2, Math.PI / 2, 0, 0.28));
  const dust = makeDust(85, [4.6, 2.8, 12], '#fff0c8', 0.05); g.add(dust);
  const lights = makeLightRig(g, [-11, 6.2, -1.5], [1.6, 0.5, 5.5], '#ffdca6', 3.4, '#b8d4ff', '#6b4858', 0.88, 11);
  return { group: g, dust, lights, trees, clouds: [clouds], clocks: [hallClk] };
}

// ---------- 2. BEDROOM 3D (matches @toi-histoire vid2_steps/key_02.jpg!) ----------
export function buildBedroom() {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), pbrMat(TEX.woodPlanks(3, 3, '#c89262'), { roughness: 0.52, normalScale: 0.65 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 2.8); fl.receiveShadow = true; g.add(fl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshStandardMaterial({ map: TEX.wovenRug(), roughness: 0.92 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.15, 0.008, 2.5); rug.receiveShadow = true; g.add(rug);

  // Lavender-violet cozy plaster walls + crisp white crown molding & chair rail!
  const wallM = pbrMat(TEX.plasterWall('#8574aa', 2, 1), { roughness: 0.88, normalScale: 0.38 });
  const dadoM = new THREE.MeshStandardMaterial({ color: '#6b5b92', roughness: 0.85 });
  const trimM = new THREE.MeshStandardMaterial({ color: '#f8f2fc', roughness: 0.48 });
  // Back wall (z=5.6) with open window bay on viewer-RIGHT (-X: x=-2.35..-0.35, y=1.05..2.55)
  g.add(box(7.4, 1.05, 0.24, wallM, 0, 0.525, 5.6, false, true));
  g.add(box(7.4, 0.65, 0.24, wallM, 0, 2.875, 5.6, false, true));
  g.add(box(4.0, 1.5, 0.24, wallM, 1.65, 1.80, 5.6, false, true));
  g.add(box(1.35, 1.5, 0.24, wallM, -3.02, 1.80, 5.6, false, true));
  // Lower dado + crisp white chair rail + crown molding
  g.add(box(7.2, 0.92, 0.06, dadoM, 0, 0.46, 5.46, false, true));
  g.add(rbox(7.2, 0.07, 0.09, 0.015, trimM, 0, 0.94, 5.46, false, true));
  g.add(rbox(7.2, 0.14, 0.14, 0.025, trimM, 0, 3.12, 5.46, false, true));
  // Left & right walls + ceiling
  g.add(box(0.24, 3.2, 7.2, wallM, -3.5, 1.6, 2.8, false, true));
  g.add(box(0.24, 3.2, 7.2, wallM, 3.5, 1.6, 2.8, false, true));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.2), new THREE.MeshStandardMaterial({ color: '#ece6f8', roughness: 0.92 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.2, 2.8); g.add(ceil);

  // Beveled window w/ curtains facing INSIDE (-Z) on viewer-RIGHT + windowsill plant!
  const win = PROP.windowFrame3D(2.0, 1.5, true, '#d8a642');
  win.position.set(-1.35, 1.80, 5.52); g.add(win);
  // Sunset rocket poster + triangular bunting banner on viewer-LEFT (+X)!
  const rocketFrame = rbox(0.92, 1.18, 0.05, 0.015, trimM, 1.62, 1.98, 5.46, false, true); g.add(rocketFrame);
  const rocketArt = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.08), new THREE.MeshStandardMaterial({ map: TEX.posterTex(0), roughness: 0.5 }));
  rocketArt.position.set(1.62, 1.98, 5.43); rocketArt.rotation.y = Math.PI; g.add(rocketArt);
  const bunt = PROP.bunting3D(3.8, 8); bunt.position.set(1.45, 2.86, 5.38); g.add(bunt);

  // Bed w/ puffy white pillow & coral-orange bolster on viewer-LEFT + bedside desk on viewer-RIGHT
  const bed = PROP.bed3D('#e26244'); bed.position.set(1.85, 0, 4.15); bed.rotation.y = -Math.PI * 0.5; g.add(bed);
  const shelf = PROP.bookshelf3D(1.3, 1.95); shelf.position.set(-2.92, 0, 3.6); shelf.rotation.y = Math.PI / 2; g.add(shelf);
  const desk = PROP.desk3D(1.15, 0.62, '#d89b5e'); desk.position.set(-2.15, 0, 4.7); desk.rotation.y = Math.PI; g.add(desk);

  // Neighbor house with pitched roof & glowing warm sky outside RIGHT window!
  const extGnd = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), pbrMat(TEX.grassGround(5, 4), { roughness: 0.9 }));
  extGnd.rotation.x = -Math.PI / 2; extGnd.position.set(-1.5, -0.05, 13); g.add(extGnd);
  const neigh = pitchedHouse(5.8, 3.8, 4.2, '#f2e4ce', '#d87a4e', '#8ec4e2');
  neigh.position.set(-2.0, -0.05, 12.6); g.add(neigh);
  const outTree = PROP.tree3D(1.05, 5); outTree.position.set(1.8, -0.05, 11.8); g.add(outTree);
  const bClouds = PROP.cloudBand3D(5.8, 22, 34, 5, '#fff8f2', 0.88); g.add(bClouds);

  PROP.addInkEdges(g, '#28066a', 34, 0.30);
  const ray = godRay(2.1, 4.0, -0.85, 1.35, 3.8, '#ffe2b4', 0.065); ray.rotation.z = 0.62; g.add(ray);
  g.add(aoEdge(7.2, 0.45, 0, 0.01, 5.42, -Math.PI / 2, Math.PI, 0, 0.34));
  const dust = makeDust(55, [4.6, 2.5, 4.2], '#fff0d8', 0.045); dust.position.set(0, 0, 2.8); g.add(dust);
  const lights = makeLightRig(g, [-5.5, 5.0, 9.5], [0.4, 1.0, 2.8], '#ffe2ba', 3.4, '#d0dcff', '#5e4678', 1.02, 7.5);
  return { group: g, dust, lights, bunting: bunt, trees: [outTree], clouds: [bClouds] };
}

// ---------- 3. BACKYARD 3D (matches @toi-histoire vid2_steps/key_03.jpg!) ----------
export function buildBackyard() {
  const g = new THREE.Group();
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), pbrMat(TEX.grassGround(10, 9), { roughness: 0.9, normalScale: 0.55 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0, 6); lawn.receiveShadow = true; g.add(lawn);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(24, 1.85), pbrMat(TEX.cobblestone(10, 1), { roughness: 0.72, normalScale: 0.9 }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.012, 2.8); walk.receiveShadow = true; g.add(walk);
  const gNear = PROP.grassPatch3D(280, 14, 1.6, 0.28); gNear.position.set(0, 0, 1.2); g.add(gNear);
  const gMid = PROP.grassPatch3D(280, 16, 4.2, 0.22); gMid.position.set(0, 0, 6.2); g.add(gMid);

  // Trimmed leafy hedge with small flowers behind lawn
  const hedge = PROP.hedge3D(24, 1.18, 0.85); hedge.position.set(0, 0, 7.8); g.add(hedge);
  for (let i = -3; i <= 3; i++) {
    const b = PROP.bush3D(0.68, i + 7, true); b.position.set(i * 2.6, 0, 7.25); g.add(b);
  }
  // Clustered organic multi-puff trees framed left/right so yellow pitched house shines cleanly between them!
  const trees = [];
  [[-4.9, 8.8, 1.48, 2], [-2.1, 9.6, 1.22, 5], [2.45, 9.0, 1.38, 9], [5.4, 8.9, 1.52, 13], [-8.0, 10.2, 1.55, 17]].forEach(([tx, tz, ts, sd]) => {
    const tr = PROP.tree3D(ts, sd); tr.position.set(tx, 0, tz); g.add(tr); trees.push(tr);
  });
  const clouds = PROP.cloudBand3D(9.2, 22, 48, 7, '#ffffff', 0.90); g.add(clouds);
  // Cream & yellow pitched-roof neighbor houses rising prominently behind the hedge
  const h1 = pitchedHouse(6.4, 4.4, 5.2, '#f5e898', '#c85e46'); h1.position.set(-0.2, 0, 11.4); g.add(h1);
  const h2 = pitchedHouse(5.8, 3.8, 4.8, '#f4ebd4', '#d86650'); h2.position.set(-6.0, 0, 11.8); g.add(h2);
  const h3 = pitchedHouse(5.6, 4.0, 5.0, '#eddcc8', '#a85a48'); h3.position.set(6.2, 0, 11.8); g.add(h3);

  // World-space shadow-casting 3D value sign "0$" facing camera (-Z) right beside hero on walkway!
  const valSign = PROP.floatingValue3D('0$', '#8c94b8', '#28066a');
  valSign.position.set(-0.48, 0.30, 2.75);
  valSign.rotation.y = Math.PI;
  g.add(valSign);

  PROP.addInkEdges(g, '#28066a', 34, 0.28);
  const dust = makeDust(45, [10, 3.2, 7], '#fff8dc', 0.04); dust.position.set(0, 0, 3); g.add(dust);
  const lights = makeLightRig(g, [-8.5, 10.5, 3.5], [0, 0.5, 3.5], '#fff0ce', 3.4, '#88c6ff', '#5e8842', 0.92, 10);
  return { group: g, dust, valSign, lights, trees, clouds: [clouds] };
}

// ---------- 4. BUNKER / SCI-FI LAB 3D (matches @toi-histoire vid1_iq/key_04.jpg!) ----------
export function buildBunker() {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), pbrMat(TEX.checkTile('#7894b8', '#485c82', 5, 5, 0.34), { roughness: 0.40, normalScale: 0.72 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 3.5); fl.receiveShadow = true; g.add(fl);
  const wallM = pbrMat(TEX.concreteBunker(3, 2), { roughness: 0.82, normalScale: 0.85 });
  const dadoM = pbrMat(TEX.checkTile('#244a6e', '#183654', 6, 2, 0.36), { roughness: 0.45, normalScale: 0.75 });
  g.add(box(10.2, 3.6, 0.25, wallM, 0, 1.8, 7.6, false, true));
  g.add(box(10.0, 1.25, 0.08, dadoM, 0, 0.625, 7.46, false, true));
  g.add(box(0.25, 3.6, 10, wallM, -4.6, 1.8, 3.5, false, true));
  g.add(box(0.25, 3.6, 10, wallM, 4.6, 1.8, 3.5, false, true));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 10), new THREE.MeshStandardMaterial({ color: '#333b64', roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.6, 3.5); g.add(ceil);

  // Yellow-framed bulkhead doorway + "ABRI 17" sign (viewer-RIGHT = -X)
  const frameY = new THREE.MeshStandardMaterial({ color: '#f0b832', roughness: 0.45 });
  g.add(rbox(1.75, 2.38, 0.14, 0.03, frameY, -1.95, 1.19, 7.42, true, true));
  g.add(box(1.42, 2.15, 0.16, new THREE.MeshStandardMaterial({ color: '#141830', roughness: 0.85 }), -1.95, 1.08, 7.41, false, true));
  const abri = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.34), new THREE.MeshBasicMaterial({ map: TEX.signTex('ABRI 17', '#1a2042', '#ffd258') }));
  abri.position.set(-1.95, 2.66, 7.42); abri.rotation.y = Math.PI; g.add(abri);

  // High barred windows casting blue moonlight grid strips!
  const barM = new THREE.MeshStandardMaterial({ color: '#1e223c', roughness: 0.5 });
  const moonGlass = new THREE.MeshBasicMaterial({ color: '#3862aa' });
  for (const wx of [0.3, 2.4]) {
    g.add(box(1.15, 1.05, 0.08, moonGlass, wx, 2.65, 7.44, false, false));
    for (let i = -2; i <= 2; i++) g.add(box(0.05, 1.08, 0.12, barM, wx + i * 0.22, 2.65, 7.40, false, false));
  }
  const bw = new THREE.MeshStandardMaterial({ color: '#8a5934', roughness: 0.65 });
  for (const bx of [-3.4, 3.8]) {
    g.add(rbox(0.75, 0.08, 2.4, 0.02, bw, bx, 0.52, 4.6));
    g.add(rbox(0.08, 0.50, 0.08, 0.01, barM, bx - 0.25, 0.25, 3.6));
    g.add(rbox(0.08, 0.50, 0.08, 0.01, barM, bx + 0.25, 0.25, 5.6));
  }
  // Foreground sci-fi console on viewer-LEFT (+X) facing camera (-Z) so CRT, gauges & cable shine!
  const consoleObj = PROP.bunkerConsole3D();
  consoleObj.position.set(-1.18, 0, 2.18);
  consoleObj.rotation.y = -0.58;
  g.add(consoleObj);

  const beaconMat = new THREE.MeshStandardMaterial({ color: '#ff4e64', emissive: '#ff344c', emissiveIntensity: 1.5, roughness: 0.2 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), beaconMat);
  beacon.position.set(-1.95, 2.98, 7.36); g.add(beacon);

  g.add(cyl(0.03, 0.03, 0.55, 6, barM, 0.2, 3.32, 3.5, false, false));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: '#fff8d4' })).translateX(0.2).translateY(3.04).translateZ(3.5));
  const pt = new THREE.PointLight('#ffd488', 9.5, 16, 1.2); pt.position.set(0.35, 2.75, 2.65); g.add(pt);

  PROP.addInkEdges(g, '#220e4a', 34, 0.34);
  g.add(aoEdge(10, 0.45, 0, 0.01, 7.38, -Math.PI / 2, Math.PI, 0, 0.40));
  const dust = makeDust(65, [6.5, 3.0, 5.5], '#ffe8b8', 0.048); dust.position.set(0, 0, 3.5); g.add(dust);
  const lights = makeLightRig(g, [-4.5, 5.2, 1.0], [0.4, 0.6, 3.8], '#d8e4ff', 3.8, '#5f7ec8', '#222048', 0.85, 7.5);
  return { group: g, dust, consoleObj, lights, beacons: [beacon], bulbLight: pt };
}

// ---------- 5. KITCHEN 3D (normal-mapped checker tiles + beveled cabinets + morning sunbeam) ----------
export function buildKitchen() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), pbrMat(TEX.checkTile('#f4ead6', '#5e9682', 5, 5, 0.28), { normalScale: 0.72 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 3); floor.receiveShadow = true; g.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshStandardMaterial({ map: TEX.wovenRug(), roughness: 0.92 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(-0.2, 0.008, 2.2); rug.receiveShadow = true; g.add(rug);

  const wallM = pbrMat(TEX.plasterWall('#f8e4c2', 2, 1), { roughness: 0.85, normalScale: 0.4 });
  const tileWall = pbrMat(TEX.checkTile('#dff0ea', '#cde4de', 6, 2, 0.2), { normalScale: 0.55 });
  g.add(box(8.2, 3.2, 0.25, wallM, 0, 1.6, 5.6, false, true));
  g.add(box(8.0, 0.9, 0.06, tileWall, 0, 1.38, 5.45, false, true));
  g.add(box(0.25, 3.2, 8, wallM, -3.4, 1.6, 3, false, true));
  // Right wall w/ sunny window
  g.add(box(0.25, 1.0, 8, wallM, 3.2, 0.5, 3, true, true));
  g.add(box(0.25, 0.6, 8, wallM, 3.2, 2.9, 3, true, true));
  g.add(box(0.25, 1.6, 3.0, wallM, 3.2, 1.8, 0.8, true, true));
  g.add(box(0.25, 1.6, 2.2, wallM, 3.2, 1.8, 4.9, true, true));
  const win = PROP.windowFrame3D(1.65, 1.55, false); win.rotation.y = -Math.PI / 2; win.position.set(3.12, 1.8, 3.05); g.add(win);
  const kTree = PROP.tree3D(0.95, 14); kTree.position.set(6.5, -0.05, 3.2); g.add(kTree);
  const kClouds = PROP.cloudBand3D(5.5, 12, 28, 4, '#fff8e8', 0.86); kClouds.rotation.y = -Math.PI / 2; kClouds.position.x = 14; g.add(kClouds);
  const kRay = godRay(2.6, 4.2, 1.35, 1.4, 3.1, '#ffd98f', 0.12); kRay.rotation.z = -0.68; g.add(kRay);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8), new THREE.MeshStandardMaterial({ color: '#fff0d8', roughness: 0.92 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.2, 3); g.add(ceil);

  // Beveled cabinets, counter, fridge, stove, pot, spice jars, live clock & swaying pendant!
  const cabWood = new THREE.MeshStandardMaterial({ color: '#cf823f', roughness: 0.52 });
  const cabTrim = new THREE.MeshStandardMaterial({ color: '#8f4f1f', roughness: 0.65 });
  const knobM = new THREE.MeshStandardMaterial({ color: '#dce4f0', metalness: 0.85, roughness: 0.25 });
  const counterTop = new THREE.MeshStandardMaterial({ color: '#fdf5e8', roughness: 0.25 });
  g.add(rbox(4.8, 0.88, 0.72, 0.03, cabWood, 0.35, 0.44, 5.1));
  g.add(rbox(4.94, 0.07, 0.80, 0.02, counterTop, 0.35, 0.91, 5.1));
  for (let i = 0; i < 6; i++) {
    const bx = -1.6 + i * 0.78;
    g.add(box(0.03, 0.72, 0.03, cabTrim, bx + 0.39, 0.44, 4.73, false, true));
    g.add(rbox(0.14, 0.03, 0.04, 0.01, knobM, bx, 0.68, 4.72, false, false));
  }
  for (const cx of [-1.2, 1.75]) {
    g.add(rbox(1.15, 0.82, 0.42, 0.03, cabWood, cx, 2.38, 5.26));
    g.add(box(0.03, 0.72, 0.03, cabTrim, cx, 2.38, 5.04, false, true));
    g.add(rbox(0.03, 0.14, 0.04, 0.01, knobM, cx - 0.12, 2.18, 5.03, false, false));
    g.add(rbox(0.03, 0.14, 0.04, 0.01, knobM, cx + 0.12, 2.18, 5.03, false, false));
  }
  g.add(rbox(0.95, 1.98, 0.82, 0.08, new THREE.MeshStandardMaterial({ color: '#8ac0cc', roughness: 0.32, metalness: 0.15 }), -2.48, 0.99, 5.05));
  g.add(rbox(0.92, 0.05, 0.62, 0.015, new THREE.MeshStandardMaterial({ color: '#2b2d3c', roughness: 0.35, metalness: 0.5 }), 0.25, 0.96, 5.08));
  g.add(cyl(0.18, 0.16, 0.22, 16, new THREE.MeshStandardMaterial({ color: '#d4dce6', metalness: 0.85, roughness: 0.22 }), 0.12, 1.09, 5.05));
  const steam = PROP.steamWisps3D(0.12, 1.24, 5.05, '#fffaf0', 6); g.add(steam);
  ['#e0503e', '#e8aa38', '#4fa054', '#c85a2c'].forEach((jc, i) => g.add(cyl(0.05, 0.05, 0.16, 10, new THREE.MeshStandardMaterial({ color: jc, roughness: 0.3 }), 1.2 + i * 0.18, 1.02, 5.18)));
  const kClk = PROP.clock3D(0.28, 7, 45, '#e07a3c');
  kClk.position.set(0.35, 2.18, 5.44); kClk.rotation.y = Math.PI; g.add(kClk);
  const pendant = new THREE.Group(); pendant.position.set(0.1, 3.2, 3.0);
  pendant.add(cyl(0.015, 0.015, 0.85, 6, new THREE.MeshBasicMaterial({ color: '#2b2030' }), 0, -0.42, 0, false, false));
  pendant.add(cyl(0.08, 0.26, 0.18, 16, new THREE.MeshStandardMaterial({ color: '#f2c468', emissive: '#ffba52', emissiveIntensity: 0.55, roughness: 0.3 }), 0, -0.88, 0, false, false));
  g.add(pendant);

  PROP.addInkEdges(g, '#28066a', 34, 0.30);
  g.add(aoEdge(8.2, 0.48, 0, 0.01, 4.72, -Math.PI / 2, Math.PI, 0, 0.35));
  const dust = makeDust(60, [5, 2.6, 5], '#ffe8a8', 0.055); dust.position.set(0, 0, 2); g.add(dust);
  const lights = makeLightRig(g, [9.5, 4.8, 3.1], [-0.5, 0.4, 3.0], '#ffcf88', 3.6, '#fff0d0', '#8c563a', 0.95, 6.5);
  return { group: g, dust, lights, clocks: [kClk], pendant, steam: [steam], trees: [kTree], clouds: [kClouds] };
}

// ---------- 6. CLASSROOM 3D (normal-mapped wood planks + beveled desk3D sets + outside organic trees!) ----------
export function buildClassroom() {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 10), pbrMat(TEX.woodPlanks(3, 4, '#c9935e'), { normalScale: 0.65 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 3.5); fl.receiveShadow = true; g.add(fl);
  const wallM = pbrMat(TEX.plasterWall('#f2e2c4', 2, 1), { roughness: 0.88, normalScale: 0.4 });
  const dado = new THREE.MeshStandardMaterial({ color: '#5c9c8c', roughness: 0.78 });
  g.add(box(9.2, 3.4, 0.25, wallM, 0, 1.7, 7.6, false, true));
  g.add(box(9.2, 1.0, 0.28, dado, 0, 0.5, 7.56, false, true));
  const cb = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.5), new THREE.MeshStandardMaterial({ map: TEX.chalkboardTex(), roughness: 0.9 }));
  cb.position.set(-0.2, 1.82, 7.42); cb.rotation.y = Math.PI; g.add(cb);
  g.add(rbox(4.4, 0.08, 0.14, 0.015, new THREE.MeshStandardMaterial({ color: '#8f5932', roughness: 0.65 }), -0.2, 1.05, 7.38));
  const clk = PROP.clock3D(0.24, 10, 15, '#d83846');
  clk.position.set(-2.95, 2.55, 7.44); clk.rotation.y = Math.PI; g.add(clk);
  g.add(box(0.25, 3.4, 10, wallM, 4.1, 1.7, 3.5, false, true));
  g.add(box(0.28, 1.0, 10, dado, 4.06, 0.5, 3.5, false, true));
  for (let i = 0; i < 3; i++) {
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.98), new THREE.MeshStandardMaterial({ map: TEX.posterTex(i + 1), roughness: 0.6 }));
    pm.position.set(3.92, 1.9, 2.2 + i * 1.9); pm.rotation.y = -Math.PI / 2; g.add(pm);
  }
  g.add(box(0.25, 1.0, 10, dado, -3.9, 0.5, 3.5, true, true));
  g.add(box(0.25, 0.55, 10, wallM, -3.9, 3.12, 3.5, true, true));
  for (let z = 0; z <= 7.2; z += 3.0) g.add(box(0.28, 1.9, 0.8, wallM, -3.9, 1.95, z, true, true));
  const extT = PROP.tree3D(1.15, 3); extT.position.set(-7.5, -0.1, 3.5); g.add(extT);
  const cClouds = PROP.cloudBand3D(5.8, -14, 30, 5, '#fff8f0', 0.86); cClouds.rotation.y = Math.PI / 2; cClouds.position.x = -15; g.add(cClouds);
  g.add(godRay(2.5, 4.4, -1.2, 1.4, 3.2, '#ffebb8', 0.08));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 10), new THREE.MeshStandardMaterial({ color: '#f6ebd6', roughness: 0.94 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.4, 3.5); g.add(ceil);

  const fan = new THREE.Group(); fan.position.set(0, 3.18, 3.4);
  const fanM = new THREE.MeshStandardMaterial({ color: '#ded4c2', roughness: 0.45 });
  fan.add(cyl(0.03, 0.03, 0.25, 8, fanM, 0, 0.12, 0));
  fan.add(cyl(0.14, 0.14, 0.07, 14, fanM));
  for (let i = 0; i < 3; i++) {
    const b = rbox(1.1, 0.025, 0.18, 0.01, fanM, 0, 0, 0); b.position.set(Math.cos(i * 2.094) * 0.58, 0, Math.sin(i * 2.094) * 0.58); b.rotation.y = -i * 2.094; fan.add(b);
  }
  g.add(fan);

  for (let r = 0; r < 3; r++) for (let k = -1; k <= 1; k++) {
    const dk = PROP.desk3D(1.18, 0.62, '#c88c4e'); dk.position.set(k * 1.95, 0, 2.95 + r * 1.45); g.add(dk);
  }
  PROP.addInkEdges(g, '#28066a', 34, 0.30);
  const dust = makeDust(70, [6, 2.8, 7], '#fff2cc', 0.05); dust.position.set(0, 0, 3); g.add(dust);
  const lights = makeLightRig(g, [-10, 5.8, 0.5], [1.2, 0.3, 4.2], '#ffe0ad', 3.2, '#cce2ff', '#6c5a4e', 0.9, 8.5);
  return { group: g, dust, fan, lights, clocks: [clk], trees: [extT], clouds: [cClouds] };
}

// ---------- 7. CANTEEN 3D ----------
export function buildCanteen() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 14), pbrMat(TEX.checkTile('#e8dfd0', '#c4b8a6', 6, 8, 0.28), { normalScale: 0.6 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 4); floor.receiveShadow = true; g.add(floor);
  const wallM = pbrMat(TEX.plasterWall('#c8b8a4', 3, 1), { roughness: 0.85, normalScale: 0.4 });
  g.add(box(12, 3.6, 0.25, wallM, 0, 1.8, 9.5, false, true));
  g.add(box(0.25, 3.6, 14, wallM, 5.2, 1.8, 4, false, true));
  g.add(box(0.25, 3.6, 14, wallM, -5.2, 1.8, 4, false, true));
  const tM = new THREE.MeshStandardMaterial({ color: '#b87642', roughness: 0.55 });
  const lM = new THREE.MeshStandardMaterial({ color: '#303448', roughness: 0.4 });
  for (const tx of [-2.4, 1.8]) for (const tz of [2.5, 5.4]) {
    g.add(rbox(2.8, 0.08, 0.95, 0.02, tM, tx, 0.74, tz));
    for (const bx of [-1.1, 1.1]) g.add(rbox(0.08, 0.72, 0.72, 0.015, lM, tx + bx, 0.36, tz));
    for (const bz of [-0.68, 0.68]) g.add(rbox(2.6, 0.06, 0.30, 0.015, tM, tx, 0.44, tz + bz));
  }
  const canteenClk = PROP.clock3D(0.28, 12, 30, '#3878a8');
  canteenClk.position.set(0, 2.55, 9.35); canteenClk.rotation.y = Math.PI; g.add(canteenClk);
  PROP.addInkEdges(g, '#28066a', 34, 0.30);
  const dust = makeDust(55, [8, 3.0, 8], '#fff2d8', 0.045); dust.position.set(0, 0, 4); g.add(dust);
  const lights = makeLightRig(g, [-4, 7.5, 1.0], [0, 0, 4.5], '#fff0d4', 2.4, '#d8e4ee', '#505868', 0.95, 9);
  return { group: g, lights, dust, clocks: [canteenClk] };
}

// ---------- 8. BATHROOM 3D (normal-mapped slate tiles + live mirror + animated drip + steam!) ----------
export function buildBathroom(renderer) {
  const g = new THREE.Group();
  const tMat = pbrMat(TEX.checkTile('#1d3258', '#152544', 5, 4, 0.16), { metalness: 0.14, normalScale: 0.85 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.8), pbrMat(TEX.checkTile('#1a2a48', '#101b32', 4, 4, 0.12), { metalness: 0.18, normalScale: 0.75 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 2.2); fl.receiveShadow = true; g.add(fl);
  g.add(box(5.6, 3.1, 0.2, tMat, 0, 1.55, 4.2, false, true));
  g.add(box(0.2, 3.1, 5.8, tMat, -2.6, 1.55, 2.2, false, true));
  g.add(box(0.2, 3.1, 5.8, tMat, 2.6, 1.55, 2.2, false, true));
  // Rear wall & solid door flush with floor (no jarring cream light slit leaking into mirror!)
  g.add(box(5.6, 3.1, 0.2, tMat, 0, 1.55, -0.7, false, true));
  g.add(rbox(1.06, 2.22, 0.08, 0.02, new THREE.MeshStandardMaterial({ color: '#3b251e', roughness: 0.65 }), -0.72, 1.11, -0.58, false, true));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), new THREE.MeshStandardMaterial({ color: '#d8b46c', metalness: 0.85, roughness: 0.25 })).translateX(-0.32).translateY(1.02).translateZ(-0.52));
  g.add(box(0.92, 0.014, 0.02, new THREE.MeshBasicMaterial({ color: '#42362a' }), -0.72, 0.008, -0.55, false, false));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.8), new THREE.MeshStandardMaterial({ color: '#10172e', roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.1, 2.2); g.add(ceil);

  const counterM = new THREE.MeshStandardMaterial({ color: '#cad8ea', roughness: 0.2, metalness: 0.08 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#dce6f5', metalness: 0.92, roughness: 0.15 });
  g.add(rbox(2.5, 0.12, 0.72, 0.025, counterM, 0, 0.86, 3.74));
  g.add(rbox(2.38, 0.82, 0.66, 0.02, new THREE.MeshStandardMaterial({ color: '#1a2744', roughness: 0.5 }), 0, 0.41, 3.77));
  g.add(rbox(0.78, 0.08, 0.48, 0.03, new THREE.MeshStandardMaterial({ color: '#ecf2fa', roughness: 0.14 }), 0, 0.91, 3.68));
  g.add(cyl(0.025, 0.032, 0.22, 12, chrome, 0, 1.02, 3.92));
  g.add(rbox(0.035, 0.035, 0.18, 0.01, chrome, 0, 1.12, 3.84));
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), new THREE.MeshStandardMaterial({ color: '#a8e2ff', emissive: '#6cc8ff', emissiveIntensity: 0.6, roughness: 0.05 }));
  drip.position.set(0, 1.08, 3.76); g.add(drip);
  const bSteam = PROP.steamWisps3D(0, 1.02, 3.72, '#cfe4ff', 5); g.add(bSteam);
  g.add(cyl(0.06, 0.065, 0.22, 12, new THREE.MeshStandardMaterial({ color: '#2ea89c', roughness: 0.25 }), -0.78, 1.03, 3.68));
  g.add(cyl(0.05, 0.046, 0.16, 12, new THREE.MeshStandardMaterial({ color: '#eef4fc', roughness: 0.2 }), 0.78, 1.00, 3.68));
  g.add(cyl(0.012, 0.012, 0.24, 6, new THREE.MeshStandardMaterial({ color: '#e85060' }), 0.76, 1.09, 3.68));
  g.add(cyl(0.012, 0.012, 0.24, 6, new THREE.MeshStandardMaterial({ color: '#4690e8' }), 0.80, 1.08, 3.67));
  g.add(rbox(0.9, 0.03, 0.06, 0.01, chrome, -1.65, 1.32, 4.02));
  g.add(rbox(0.56, 0.68, 0.07, 0.03, new THREE.MeshStandardMaterial({ color: '#3b649c', roughness: 0.92 }), -1.65, 0.98, 3.98));
  g.add(rbox(0.14, 0.22, 0.03, 0.01, new THREE.MeshStandardMaterial({ color: '#dde5f4', roughness: 0.3 }), 1.55, 1.38, 4.09));

  const frameM = new THREE.MeshStandardMaterial({ color: '#2c3c62', metalness: 0.45, roughness: 0.35 });
  g.add(rbox(1.94, 1.32, 0.07, 0.025, frameM, 0, 1.82, 4.08));
  const sconce = rbox(1.38, 0.09, 0.12, 0.03, new THREE.MeshStandardMaterial({ color: '#e6f2ff', emissive: '#a8d4ff', emissiveIntensity: 1.6 }), 0, 2.60, 4.01, false, false);
  g.add(sconce);

  const mirrorRT = new THREE.WebGLRenderTarget(640, 480, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const mirrorMat = new THREE.ShaderMaterial({
    uniforms: { tRefl: { value: mirrorRT.texture }, uFog: { value: 0.46 }, uWipe: { value: 0.0 }, uGlow: { value: 0.0 }, uGlowCol: { value: new THREE.Color('#ffba49') } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D tRefl; uniform float uFog; uniform float uWipe; uniform float uGlow; uniform vec3 uGlowCol; varying vec2 vUv;
      void main(){
        vec2 uv = vec2(1.0 - vUv.x, vUv.y);
        vec3 col = texture2D(tRefl, uv).rgb;
        float dEdge = length((vUv - vec2(0.5, 0.48)) * vec2(1.15, 1.0));
        float wipeR = mix(0.0, 0.72, uWipe);
        float fogMask = smoothstep(wipeR - 0.12, wipeR + 0.18, dEdge) * uFog;
        vec3 fogCol = vec3(0.42, 0.52, 0.68);
        float sheen = smoothstep(0.02, 0.0, abs(vUv.x * 0.8 + vUv.y * 0.6 - 0.72)) * 0.10 + smoothstep(0.015, 0.0, abs(vUv.x * 0.8 + vUv.y * 0.6 - 0.92)) * 0.06;
        vec3 outC = mix(col, fogCol, clamp(fogMask, 0.0, 0.72)) + vec3(sheen);
        outC += uGlowCol * uGlow * smoothstep(0.65, 0.1, length(vUv - vec2(0.5, 0.68))) * 0.28;
        gl_FragColor = vec4(outC, 1.0);
      }
    `,
  });
  const mirrorPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.18), mirrorMat);
  mirrorPlane.position.set(0, 1.82, 4.035); mirrorPlane.rotation.y = Math.PI; mirrorPlane.userData.noInk = true; g.add(mirrorPlane);

  PROP.addInkEdges(g, '#160d38', 34, 0.34);
  const hemi = new THREE.HemisphereLight('#6f96d8', '#141e38', 0.82); g.add(hemi);
  const lamp = new THREE.PointLight('#c4e0ff', 7.2, 10, 1.5); lamp.position.set(0, 2.48, 3.65); lamp.castShadow = false; g.add(lamp);
  const key = new THREE.DirectionalLight('#a6ceff', 1.45); key.position.set(-3.5, 4.5, 0.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); g.add(key);
  const dust = makeDust(45, [3.8, 2.2, 3.2], '#a8d4ff', 0.04); dust.position.set(0, 0, 2.2); g.add(dust);
  return { group: g, mirrorRT, mirrorMat, mirrorPlane, lamp, bulbLight: lamp, drip, steam: [bSteam], dust };
}

// ---------- 9. STREET 3D (asphalt, sidewalks, car3D, streetLamp3D, swaying trees, drifting clouds) ----------
export function buildStreet() {
  const g = new THREE.Group();
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 36), pbrMat(TEX.asphaltRoad(1, 7), { roughness: 0.82, normalScale: 0.72 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 10); road.receiveShadow = true; g.add(road);
  const curbM = new THREE.MeshStandardMaterial({ color: '#c4bcc8', roughness: 0.75 });
  const swMat = pbrMat(TEX.cobblestone(2, 10), { roughness: 0.72, normalScale: 0.7 });
  const trees = [];
  for (const sd of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 36), swMat);
    sw.rotation.x = -Math.PI / 2; sw.position.set(sd * 6.3, 0.14, 10); sw.receiveShadow = true; g.add(sw);
    g.add(rbox(0.28, 0.16, 36, 0.03, curbM, sd * 4.25, 0.08, 10));
    const lamp = PROP.streetLamp3D(); lamp.position.set(sd * 4.7, 0.14, 6.2); lamp.rotation.y = sd < 0 ? 0 : Math.PI; g.add(lamp);
    const tr = PROP.tree3D(1.15, sd < 0 ? 4 : 8); tr.position.set(sd * 6.6, 0.14, 10.5); g.add(tr); trees.push(tr);
  }
  const car = PROP.car3D('#d83846'); car.position.set(1.85, 0, 6.8); car.rotation.y = Math.PI / 2; g.add(car);
  const car2 = PROP.car3D('#3c78d8'); car2.position.set(-2.05, 0, 14.5); car2.rotation.y = -Math.PI / 2; g.add(car2);

  // Buildings flanking both sides w/ warm glowing sunset windows
  const bCols = ['#d8b298', '#a292b8', '#e6c8a8', '#8a92b0'];
  const winGlow = new THREE.MeshBasicMaterial({ color: '#ffd98c' });
  const winDark = new THREE.MeshStandardMaterial({ color: '#3b4a72', roughness: 0.18, metalness: 0.4 });
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
    const bh = 6.5 + (i % 2) * 3.2, bz = 2.0 + i * 7.4;
    g.add(rbox(5.6, bh, 6.4, 0.08, new THREE.MeshStandardMaterial({ color: bCols[(i + (sd > 0 ? 1 : 0)) % 4], roughness: 0.85 }), sd * 11.2, bh / 2, bz, false, true));
    for (let ry = 0; ry < 2; ry++) for (let rz = -1; rz <= 1; rz++) {
      g.add(box(0.12, 1.25, 0.95, (i + ry + rz) % 2 === 0 ? winGlow : winDark, sd * 8.38, 2.6 + ry * 2.5, bz + rz * 1.8, false, false));
    }
  }
  const sClouds = PROP.cloudBand3D(11.5, 28, 48, 6, '#ffd8c4', 0.78); g.add(sClouds);
  PROP.addInkEdges(g, '#28066a', 34, 0.28);
  const dust = makeDust(55, [9, 3.8, 12], '#ffdfc0', 0.045); g.add(dust);
  const lights = makeLightRig(g, [-10, 7.2, 2.5], [0, 0.8, 7.5], '#ffc086', 3.4, '#8894d8', '#483458', 0.88, 12);
  return { group: g, dust, car, lights, trees, clouds: [sClouds] };
}

// ---------- 10. ROOFTOP 3D (sunset skyline, parapet, water tank, spinning AC fan, blinking beacons, clouds!) ----------
export function buildRooftop() {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), pbrMat(TEX.concreteBunker(5, 5), { roughness: 0.86, normalScale: 0.72 }));
  deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, 3); deck.receiveShadow = true; g.add(deck);
  const parM = pbrMat(TEX.brickWall(6, 1, '#987274'), { roughness: 0.86, normalScale: 0.65 });
  g.add(rbox(14.4, 1.1, 0.45, 0.05, parM, 0, 0.55, 9.8));
  g.add(rbox(0.45, 1.1, 14, 0.05, parM, -6.9, 0.55, 3));
  g.add(rbox(0.45, 1.1, 14, 0.05, parM, 6.9, 0.55, 3));
  // Water tank + AC unit w/ spinning fan + warm glowing roof string lights
  const wtM = new THREE.MeshStandardMaterial({ color: '#6b5446', roughness: 0.82 });
  g.add(cyl(0.95, 0.98, 1.8, 14, wtM, -3.9, 2.2, 7.2));
  for (const lx of [-0.6, 0.6]) for (const lz of [-0.6, 0.6]) g.add(cyl(0.06, 0.06, 1.35, 6, new THREE.MeshStandardMaterial({ color: '#2b2438' }), -3.9 + lx, 0.67, 7.2 + lz));
  g.add(rbox(1.5, 0.9, 1.0, 0.05, pbrMat(TEX.metalPanel('#646c8a', 1, 1), { roughness: 0.48 }), 3.2, 0.45, 6.8));
  const acFan = new THREE.Group(); acFan.position.set(3.2, 0.45, 6.28);
  const blM = new THREE.MeshStandardMaterial({ color: '#1f2438', roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const bl = rbox(0.58, 0.11, 0.03, 0.008, blM, 0, 0, 0, false, false);
    bl.rotation.z = (i / 4) * Math.PI * 2; acFan.add(bl);
  }
  acFan.rotation.y = Math.PI / 2; g.add(acFan);

  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-4.2, 2.78, 4.9), new THREE.Vector3(0, 2.28, 4.9), new THREE.Vector3(4.2, 2.78, 4.9)), 20, 0.015, 6, false), new THREE.MeshBasicMaterial({ color: '#28183c' }));
  g.add(rope);
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9, bx = -4.2 + 8.4 * t, by = 2.78 - 4 * 0.50 * t * (1 - t);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffe49e' })).translateX(bx).translateY(by - 0.08).translateZ(4.9));
  }
  PROP.addInkEdges(g, '#28066a', 34, 0.28);

  // Distant sunset city skyline silhouettes (noInk so distance stays painterly!) + blinking aviation beacons!
  const skyM = new THREE.MeshStandardMaterial({ color: '#2d2458', roughness: 0.8 });
  const winGlow = new THREE.MeshBasicMaterial({ color: '#ffca78' });
  const beacons = [];
  [[-12, 9, 26], [-7.5, 13, 28], [-2.5, 11, 30], [2.8, 16, 27], [8.5, 10, 25], [14, 14, 29]].forEach(([bx, bh, bz], idx) => {
    const tw = box(4.4, bh, 4.2, skyM, bx, bh / 2 - 4, bz, false, false); tw.userData.noInk = true; g.add(tw);
    for (let r = 0; r < 4; r++) if ((r + idx) % 2 === 0) g.add(box(0.55, 0.45, 0.1, winGlow, bx + (r - 1.5) * 0.85, bh - 6 - r * 1.4, bz - 2.12, false, false));
    if (idx % 2 === 1) {
      const bm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color: '#ff4e64', emissive: '#ff344c', emissiveIntensity: 1.5 }));
      bm.position.set(bx, bh - 3.7, bz); g.add(bm); beacons.push(bm);
    }
  });
  const rClouds = PROP.cloudBand3D(9.5, 34, 58, 7, '#ffc6a8', 0.72); g.add(rClouds);
  const dust = makeDust(55, [8, 3.0, 6], '#ffd4a0', 0.045); dust.position.set(0, 0, 3); g.add(dust);
  const lights = makeLightRig(g, [-6, 4.2, 16], [0, 0.8, 2.5], '#ffaa72', 3.6, '#8c6ab8', '#422854', 0.9, 10);
  return { group: g, dust, lights, acFan, beacons, clouds: [rClouds] };
}

// ---------- 11. VOID 3D ----------
export function buildVoid() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(24, 24, 16), new THREE.MeshBasicMaterial({ color: '#141a48', side: THREE.BackSide })));
  const dust = makeDust(110, [9, 6, 8], '#9ad8ff', 0.075); dust.position.set(0, -1, 3); g.add(dust);
  g.add(new THREE.HemisphereLight('#688cff', '#100830', 1.2));
  const dl = new THREE.DirectionalLight('#c4e0ff', 1.8); dl.position.set(-2, 4, 2); g.add(dl);
  return { group: g, dust };
}

// ---------- 12. DESK INSERT 3D (beveled backpack3D + sunlit wood + window slat shadow!) ----------
export function buildDeskInsert() {
  const g = new THREE.Group();
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), pbrMat(TEX.woodPlanks(2, 2, '#d89b5e'), { normalScale: 0.72 }));
  desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; g.add(desk);
  const bag = PROP.backpack3D(true); g.add(bag);
  const pen = cyl(0.032, 0.032, 0.65, 10, new THREE.MeshStandardMaterial({ color: '#2662d8', roughness: 0.25, metalness: 0.3 }), -1.15, 0.035, 0.25);
  pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.55; g.add(pen);
  const slatM = new THREE.MeshBasicMaterial({ color: '#000' });
  const mull = box(0.18, 0.08, 6.0, slatM, -0.9, 2.2, 0, true, false); mull.userData.noInk = true;
  const mull2 = box(6.0, 0.08, 0.18, slatM, 0, 2.2, -0.6, true, false); mull2.userData.noInk = true;
  g.add(mull, mull2);
  PROP.addInkEdges(g, '#28066a', 34, 0.34);
  const dust = makeDust(36, [4, 1.5, 3], '#ffe8b4', 0.035); g.add(dust);
  makeLightRig(g, [-3.8, 4.2, -1.8], [0, 0, 0], '#ffdca0', 3.4, '#ffe8c8', '#523426', 0.9, 4.5);
  return { group: g, bag, dust };
}

// ---------- DATA-DRIVEN UNIVERSAL ROOM COMPOSER: buildCustomRoom(spec) ----------
// Generate ANY new interior/exterior scene for future scripts with zero boilerplate + unified ink edges!
export function buildCustomRoom(spec = {}) {
  const g = new THREE.Group();
  const W = spec.width ?? 8, D = spec.depth ?? 8, H = spec.height ?? 3.2;
  const floorSets = {
    wood: () => TEX.woodPlanks(Math.ceil(W / 2.5), Math.ceil(D / 2.5), spec.floorColor || '#c8925e'),
    tile: () => TEX.checkTile(spec.floorColor || '#e4dcd0', spec.floorAlt || '#4a6080', Math.ceil(W / 2), Math.ceil(D / 2), 0.26),
    terrazzo: () => TEX.terrazzoFloor(Math.ceil(W / 2.5), Math.ceil(D / 2.5)),
    concrete: () => TEX.concreteBunker(Math.ceil(W / 2.5), Math.ceil(D / 2.5)),
    grass: () => TEX.grassGround(Math.ceil(W / 3), Math.ceil(D / 3)),
    cobble: () => TEX.cobblestone(Math.ceil(W / 2.5), Math.ceil(D / 2.5)),
    asphalt: () => TEX.asphaltRoad(2, Math.ceil(D / 4)),
  };
  const wallSets = {
    plaster: () => TEX.plasterWall(spec.wallColor || '#ead9c4', 2, 1),
    brick: () => TEX.brickWall(3, 2, spec.wallColor || '#b56e58'),
    concrete: () => TEX.concreteBunker(3, 2),
    metal: () => TEX.metalPanel(spec.wallColor || '#5c6684', 2, 2),
    tile: () => TEX.checkTile(spec.wallColor || '#d8dee6', spec.wallAlt || '#284068', 5, 3, 0.2),
  };
  const flTex = (floorSets[spec.floor] || floorSets.wood)();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), pbrMat(flTex, { normalScale: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, D / 2 - 1); floor.receiveShadow = true; g.add(floor);
  if (!spec.outdoor) {
    const wlTex = (wallSets[spec.wall] || wallSets.plaster)();
    const wMat = pbrMat(wlTex, { roughness: 0.86, normalScale: 0.55 });
    g.add(box(W, H, 0.24, wMat, 0, H / 2, D - 1, false, true));
    g.add(box(0.24, H, D, wMat, -W / 2, H / 2, D / 2 - 1, false, true));
    g.add(box(0.24, H, D, wMat, W / 2, H / 2, D / 2 - 1, false, true));
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: spec.ceilColor || '#f2eae0', roughness: 0.92 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, D / 2 - 1); g.add(ceil);
    g.add(aoEdge(W, 0.42, 0, 0.01, D - 1.15, -Math.PI / 2, Math.PI, 0, 0.34));
  }
  const clocks = [], trees = [], steam = [], clouds = [];
  const propFns = {
    desk: p => PROP.desk3D(p.w, p.d, p.col),
    bed: p => PROP.bed3D(p.col),
    sofa: p => PROP.sofa3D(p.col),
    bookshelf: p => PROP.bookshelf3D(p.w, p.h),
    window: p => PROP.windowFrame3D(p.w, p.h, p.curtains ?? true, p.col),
    bunting: p => PROP.bunting3D(p.w, p.n),
    console: () => PROP.bunkerConsole3D(),
    backpack: p => PROP.backpack3D(p.open ?? true),
    tree: p => { const t = PROP.tree3D(p.s ?? 1, p.seed ?? 1); trees.push(t); return t; },
    bush: p => PROP.bush3D(p.s ?? 1, p.seed ?? 2, p.flowers ?? true),
    hedge: p => PROP.hedge3D(p.len ?? 8, p.h ?? 1.2, p.d ?? 0.8),
    plant: p => PROP.pottedPlant3D(p.s ?? 1),
    car: p => PROP.car3D(p.col),
    lamp: () => PROP.streetLamp3D(),
    value: p => PROP.floatingValue3D(p.text || '0$', p.col, p.edge),
    clock: p => { const c = PROP.clock3D(p.r ?? 0.26, p.h0 ?? 9, p.m0 ?? 0, p.rimCol); clocks.push(c); return c; },
    steam: p => { const s = PROP.steamWisps3D(0, 0, 0, p.col, p.count ?? 5); steam.push(s); return s; },
    clouds: p => { const c = PROP.cloudBand3D(p.y ?? 8, p.z ?? 20, p.span ?? 40, p.count ?? 5, p.tint, p.op); clouds.push(c); return c; },
  };
  for (const item of (spec.props || [])) {
    const fn = propFns[item.type]; if (!fn) continue;
    const obj = fn(item);
    if (item.pos) obj.position.set(...item.pos);
    if (item.rotY) obj.rotation.y = item.rotY;
    if (item.scale) obj.scale.setScalar(item.scale);
    g.add(obj);
  }
  PROP.addInkEdges(g, spec.inkColor || '#28066a', 34, spec.inkOpacity ?? 0.30);
  const dust = makeDust(spec.dustCount ?? 60, [W * 0.7, H * 0.85, D * 0.7], spec.dustColor || '#fff0cb', 0.045);
  dust.position.set(0, 0, D / 2 - 1); g.add(dust);
  const lights = makeLightRig(
    g, spec.sunPos || [-6, 5.5, 1.5], spec.sunTarget || [0, 0.6, D / 2 - 1],
    spec.sunCol || '#ffdfa8', spec.sunInt ?? 3.2, spec.hemiSky || '#b8d4ff', spec.hemiGnd || '#584468', spec.hemiInt ?? 0.9, Math.max(W, D)
  );
  return { group: g, dust, lights, clocks, trees, steam, clouds };
}
