// engine3d/props3d.js (v7) — Universal beveled 3D prop & sculpted organic foliage library
// Uses RoundedBoxGeometry (never sharp blocky boxes!) so every room, street, bedroom, bunker & backyard reads cinema-grade!
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TEX from './textures.js';

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }
export function rbox(w, h, d, r = 0.03, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.4, h * 0.4, d * 0.4)), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; return m;
}
export function cyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; return m;
}

let _leafCardTex = null;
function makeLeafClusterTex() {
  if (_leafCardTex) return _leafCardTex;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, S, S);
  // Paint 11 overlapping ovate leaves with central veins (100% pure Canvas2D code!)
  const leaves = [
    [128, 128, 0.0, 48, 86], [90, 108, -0.7, 42, 76], [166, 108, 0.7, 42, 76],
    [76, 162, -1.1, 38, 68], [180, 162, 1.1, 38, 68], [128, 68, 0.1, 38, 68],
    [110, 178, -0.4, 34, 62], [150, 176, 0.45, 34, 62], [128, 118, 0.85, 32, 60],
    [68, 76, -0.5, 28, 52], [188, 78, 0.5, 28, 52],
  ];
  leaves.forEach(([x, y, ang, rx, ry], i) => {
    c.save(); c.translate(x, y); c.rotate(ang);
    const g = c.createRadialGradient(-rx * 0.25, -ry * 0.2, 4, 0, 0, ry);
    g.addColorStop(0, i % 2 ? '#e6f5d8' : '#d2ecbe');
    g.addColorStop(1, '#78b062');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, -ry); c.quadraticCurveTo(rx, -ry * 0.2, 0, ry); c.quadraticCurveTo(-rx, -ry * 0.2, 0, -ry); c.fill();
    c.strokeStyle = 'rgba(42,88,36,0.45)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, -ry * 0.85); c.lineTo(0, ry * 0.9); c.stroke();
    c.restore();
  });
  _leafCardTex = new THREE.CanvasTexture(cv);
  _leafCardTex.colorSpace = THREE.SRGBColorSpace;
  return _leafCardTex;
}

// Branching curved TubeGeometry tree + InstancedMesh alpha-cutout leaf cards (ZERO sphere balloons!)
export function tree3D(s = 1, seed = 1, palette = ['#3d8e2e', '#5cb43a', '#78cc48', '#2f7224']) {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: '#6b4932', roughness: 0.90 });
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05 * s, 0),
    new THREE.Vector3((hash(seed) - 0.5) * 0.16 * s, 1.0 * s, (hash(seed + 2) - 0.5) * 0.16 * s),
    new THREE.Vector3((hash(seed + 4) - 0.5) * 0.22 * s, 2.15 * s, (hash(seed + 6) - 0.5) * 0.22 * s),
    new THREE.Vector3((hash(seed + 8) - 0.5) * 0.18 * s, 3.05 * s, (hash(seed + 9) - 0.5) * 0.18 * s),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.14 * s, 8, false), barkMat);
  trunk.castShadow = trunk.receiveShadow = true; g.add(trunk);
  const tips = [trunkCurve.getPoint(1)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed * 1.1;
    const base = trunkCurve.getPoint(0.45 + hash(seed + i * 3) * 0.45);
    const len = (1.1 + hash(seed + i * 7) * 0.65) * s;
    const mid = base.clone().add(new THREE.Vector3(Math.cos(a) * len * 0.55, 0.45 * s, Math.sin(a) * len * 0.55));
    const end = base.clone().add(new THREE.Vector3(Math.cos(a) * len, (0.65 + hash(seed + i * 11) * 0.55) * s, Math.sin(a) * len));
    const br = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, mid, end]), 6, 0.055 * s, 6, false), barkMat);
    br.castShadow = true; g.add(br);
    tips.push(end, mid);
  }
  const tex = makeLeafClusterTex();
  const cardGeo = new THREE.PlaneGeometry(0.95 * s, 0.95 * s);
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.66,
  });
  const count = tips.length * 10;
  const inst = new THREE.InstancedMesh(cardGeo, leafMat, count);
  inst.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42,
  });
  inst.castShadow = true; inst.receiveShadow = true;
  const _o = new THREE.Object3D(), col = new THREE.Color();
  let idx = 0;
  for (let ti = 0; ti < tips.length; ti++) {
    const tp = tips[ti];
    for (let k = 0; k < 10; k++) {
      const n = seed * 31 + ti * 19 + k * 7;
      _o.position.set(
        tp.x + (hash(n) - 0.5) * 1.15 * s,
        tp.y + (hash(n + 1) - 0.35) * 0.85 * s,
        tp.z + (hash(n + 2) - 0.5) * 1.15 * s
      );
      _o.rotation.set(hash(n + 3) * Math.PI, hash(n + 4) * Math.PI * 2, hash(n + 5) * Math.PI);
      const sc = 0.72 + hash(n + 6) * 0.58;
      _o.scale.set(sc, sc, sc);
      _o.updateMatrix(); inst.setMatrixAt(idx, _o.matrix);
      col.set(_o.position.y > 3.1 * s ? palette[2] : _o.position.y > 2.4 * s ? palette[1] : palette[3]);
      inst.setColorAt(idx, col);
      idx++;
    }
  }
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  g.add(inst);
  return g;
}

export function bush3D(s = 1, seed = 3, withFlowers = true) {
  const g = new THREE.Group();
  const tex = makeLeafClusterTex();
  const cardGeo = new THREE.PlaneGeometry(0.68 * s, 0.68 * s);
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.68,
  });
  const count = 24;
  const inst = new THREE.InstancedMesh(cardGeo, leafMat, count);
  inst.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42,
  });
  inst.castShadow = true; inst.receiveShadow = true;
  const _o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = hash(seed * 7 + i * 3.1) * Math.PI * 2;
    const r = (0.12 + hash(seed + i * 5.3) * 0.46) * s;
    _o.position.set(Math.cos(a) * r, (0.20 + hash(seed + i * 9.7) * 0.36) * s, Math.sin(a) * r * 0.85);
    _o.rotation.set(hash(i * 3 + seed) * 2.4, hash(i * 5 + seed) * Math.PI * 2, hash(i * 2) * 1.2);
    const sc = 0.72 + hash(i * 11 + seed) * 0.55;
    _o.scale.set(sc, sc, sc); _o.updateMatrix();
    inst.setMatrixAt(i, _o.matrix);
    col.set(_o.position.y > 0.38 * s ? '#62bc42' : '#358034'); inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  g.add(inst);
  if (withFlowers) {
    const fCols = ['#ffe86c', '#ff92b4', '#b88aff', '#ffffff'];
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 * s, 0), new THREE.MeshStandardMaterial({ color: fCols[i % fCols.length], roughness: 0.55 }));
      f.position.set((hash(i * 3 + seed) - 0.5) * 0.72 * s, (0.36 + hash(i * 7) * 0.18) * s, 0.34 * s); g.add(f);
    }
  }
  return g;
}

export function hedge3D(len = 12, h = 1.15, d = 0.78) {
  const g = new THREE.Group();
  const baseM = new THREE.MeshStandardMaterial({ color: '#2b6e2c', roughness: 0.88 });
  g.add(rbox(len, h, d, 0.18, baseM, 0, h * 0.5, 0, true, true));
  const n = Math.max(4, Math.floor(len * 2.2));
  const geo = new THREE.IcosahedronGeometry(0.28, 1);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 }), n * 2);
  const _o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n * 2; i++) {
    const lx = ((i / (n * 2)) - 0.5) * len;
    const ly = 0.28 + hash(i * 7.3) * (h - 0.25);
    const lz = (i % 2 === 0 ? 1 : -1) * (d * 0.42);
    _o.position.set(lx, ly, lz);
    const sc = 0.7 + hash(i * 3.1) * 0.65; _o.scale.set(sc, sc * 0.8, sc); _o.updateMatrix();
    inst.setMatrixAt(i, _o.matrix);
    col.set(ly > h * 0.68 ? '#68c448' : '#358034'); inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  g.add(inst); return g;
}

// Instanced 3D lawn grass blades for foreground parallax & bright backyard depth (vid2_steps/key_03.jpg!)
export function grassPatch3D(count = 260, w = 14, d = 6, h = 0.24) {
  const geo = new THREE.ConeGeometry(0.025, h, 3); geo.translate(0, h / 2, 0);
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }), count);
  const _o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    _o.position.set((hash(i * 3.7) - 0.5) * w, 0, (hash(i * 9.1) - 0.5) * d);
    _o.rotation.set((hash(i * 2.1) - 0.5) * 0.35, hash(i * 5.3) * Math.PI, (hash(i * 7.7) - 0.5) * 0.35);
    const sc = 0.7 + hash(i * 11.3) * 0.9; _o.scale.set(1, sc, 1); _o.updateMatrix();
    inst.setMatrixAt(i, _o.matrix);
    col.set(i % 3 === 0 ? '#78d448' : i % 3 === 1 ? '#58b838' : '#3e962c'); inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  return inst;
}

export function pottedPlant3D(s = 1) {
  const g = new THREE.Group();
  g.add(cyl(0.14 * s, 0.10 * s, 0.22 * s, 12, new THREE.MeshStandardMaterial({ color: '#c8603c', roughness: 0.78 }), 0, 0.11 * s, 0));
  g.add(cyl(0.13 * s, 0.13 * s, 0.03 * s, 12, new THREE.MeshStandardMaterial({ color: '#463022', roughness: 0.95 }), 0, 0.21 * s, 0));
  const lm = new THREE.MeshStandardMaterial({ color: '#3ea048', roughness: 0.65 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 8, 6), lm);
    lf.scale.set(0.7, 1.35, 0.55); lf.position.set(Math.cos(a) * 0.10 * s, 0.34 * s, Math.sin(a) * 0.10 * s);
    lf.rotation.z = Math.cos(a) * -0.45; g.add(lf);
  }
  return g;
}

export function desk3D(w = 1.18, d = 0.62, topCol = '#c98e52') {
  const g = new THREE.Group();
  const wd = TEX.woodPlanks(1, 1, topCol);
  const topM = new THREE.MeshStandardMaterial({ map: wd.map, normalMap: wd.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.52 });
  const legM = new THREE.MeshStandardMaterial({ color: '#3a4262', roughness: 0.42, metalness: 0.38 });
  g.add(rbox(w, 0.06, d, 0.015, topM, 0, 0.72, 0));
  g.add(rbox(w - 0.18, 0.11, d - 0.12, 0.01, new THREE.MeshStandardMaterial({ color: '#8f5d32', roughness: 0.65 }), 0, 0.64, 0));
  for (const lx of [-w / 2 + 0.08, w / 2 - 0.08]) for (const lz of [-d / 2 + 0.07, d / 2 - 0.07]) g.add(rbox(0.05, 0.72, 0.05, 0.01, legM, lx, 0.36, lz));
  // matching rounded chair
  g.add(rbox(0.46, 0.05, 0.44, 0.015, topM, 0, 0.44, -0.52));
  g.add(rbox(0.46, 0.36, 0.05, 0.015, topM, 0, 0.66, -0.72));
  for (const lx of [-0.19, 0.19]) for (const lz of [-0.70, -0.34]) g.add(rbox(0.035, 0.44, 0.035, 0.008, legM, lx, 0.22, lz));
  return g;
}

// Cozy bedroom bed w/ puffy pillow & folded blanket (vid2_steps/key_02.jpg!)
export function bed3D(blanketCol = '#4a68b8') {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#a87042', roughness: 0.62 });
  g.add(rbox(1.52, 0.28, 2.24, 0.05, wood, 0, 0.22, 0));
  g.add(rbox(1.56, 0.88, 0.12, 0.04, wood, 0, 0.56, 1.08)); // headboard
  g.add(rbox(1.42, 0.26, 2.08, 0.08, new THREE.MeshStandardMaterial({ color: '#f4f0f8', roughness: 0.85 }), 0, 0.44, 0)); // mattress
  g.add(rbox(1.46, 0.28, 1.38, 0.09, new THREE.MeshStandardMaterial({ color: blanketCol, roughness: 0.9 }), 0, 0.46, -0.34)); // blanket
  g.add(rbox(0.92, 0.18, 0.48, 0.08, new THREE.MeshStandardMaterial({ color: '#fff8fe', roughness: 0.88 }), 0, 0.62, 0.72)); // puffy pillow
  return g;
}

export function sofa3D(col = '#4c6296') {
  const g = new THREE.Group();
  const fm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 });
  g.add(rbox(2.1, 0.34, 0.88, 0.09, fm, 0, 0.28, 0));
  g.add(rbox(2.1, 0.62, 0.26, 0.10, fm, 0, 0.58, 0.32));
  for (const ax of [-0.94, 0.94]) g.add(rbox(0.24, 0.52, 0.88, 0.09, fm, ax, 0.42, 0));
  return g;
}

export function bookshelf3D(w = 1.4, h = 2.0) {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ color: '#9c663a', roughness: 0.6 });
  g.add(rbox(w, h, 0.36, 0.02, wm, 0, h / 2, 0));
  const shelfCols = ['#d84654', '#3874cc', '#f0aa38', '#38986c', '#9858c8', '#e86e44'];
  for (let r = 0; r < 4; r++) {
    const y = 0.28 + r * 0.44;
    g.add(rbox(w - 0.12, 0.32, 0.30, 0.008, new THREE.MeshStandardMaterial({ color: '#2b1824', roughness: 0.95 }), 0, y + 0.04, -0.05, false, true));
    for (let b = 0; b < 7; b++) {
      const bw = 0.08 + hash(r * 13 + b) * 0.05, bh = 0.22 + hash(b * 7 + r) * 0.09;
      g.add(rbox(bw, bh, 0.24, 0.01, new THREE.MeshStandardMaterial({ color: shelfCols[(r + b) % shelfCols.length], roughness: 0.65 }), -w * 0.38 + b * 0.16, y - 0.10 + bh / 2, -0.08));
    }
  }
  return g;
}

// Beveled window frame w/ recessed sash + optional side curtains + windowsill plant (vid2_steps/key_02.jpg!)
export function windowFrame3D(w = 1.9, h = 1.5, curtains = true, curtCol = '#d8a642') {
  const g = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: '#f8f0e4', roughness: 0.48 });
  g.add(rbox(w + 0.16, 0.09, 0.26, 0.02, trim, 0, -h / 2, 0));
  g.add(rbox(w + 0.12, 0.08, 0.18, 0.02, trim, 0, h / 2, 0));
  for (const sx of [-w / 2, w / 2]) g.add(rbox(0.08, h + 0.08, 0.18, 0.02, trim, sx, 0, 0));
  g.add(rbox(0.06, h, 0.08, 0.015, trim, 0, 0, 0));
  g.add(rbox(w, 0.06, 0.08, 0.015, trim, 0, 0.12, 0));
  if (curtains) {
    const cm = new THREE.MeshStandardMaterial({ color: curtCol, roughness: 0.88 });
    for (const sd of [-1, 1]) g.add(rbox(0.32, h + 0.25, 0.12, 0.06, cm, sd * (w / 2 + 0.04), -0.04, -0.10));
    g.add(cyl(0.022, 0.022, w + 0.65, 8, new THREE.MeshStandardMaterial({ color: '#70482c', metalness: 0.4 }), 0, h / 2 + 0.12, -0.10).rotateZ(Math.PI / 2));
  }
  const plant = pottedPlant3D(0.75); plant.position.set(-w * 0.34, -h / 2 + 0.04, 0.02); g.add(plant);
  return g;
}

// Triangular bedroom/party bunting banner on a curve (vid2_steps/key_02.jpg!)
export function bunting3D(w = 4.2, n = 9) {
  const g = new THREE.Group();
  const cols = ['#e05248', '#388884', '#f2ba48', '#f8ead0', '#5878d8'];
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-w / 2, 0, 0), new THREE.Vector3(0, -0.34, 0), new THREE.Vector3(w / 2, 0, 0)), 16, 0.012, 6, false), new THREE.MeshBasicMaterial({ color: '#6b4870' }));
  g.add(rope);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = -w / 2 + w * t, y = -4 * 0.34 * t * (1 - t);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 3), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.8 }));
    tri.rotation.z = Math.PI; tri.position.set(x, y - 0.13, 0); g.add(tri);
  }
  return g;
}

// Bunker / Sci-fi lab console w/ angled panel, glowing gauges, knobs, and cables (vid1_iq/key_04.jpg!)
export function bunkerConsole3D() {
  const g = new THREE.Group();
  const metal = TEX.metalPanel('#4a5064', 2, 1);
  const bodyM = new THREE.MeshStandardMaterial({ map: metal.map, normalMap: metal.normalMap, roughness: 0.42, metalness: 0.45 });
  g.add(rbox(1.9, 0.86, 0.92, 0.05, bodyM, 0, 0.43, 0));
  const topGrp = new THREE.Group(); topGrp.position.set(0, 0.90, 0.04); topGrp.rotation.x = 0.28; g.add(topGrp);
  topGrp.add(rbox(1.92, 0.16, 0.94, 0.04, bodyM, 0, 0, 0));
  // Recessed flush analog dial faces & knobs attached to tilted topGrp!
  topGrp.add(rbox(0.56, 0.03, 0.36, 0.01, new THREE.MeshStandardMaterial({ color: '#182a40', emissive: '#3cf0c8', emissiveIntensity: 0.55 }), -0.46, 0.085, 0.0));
  for (let i = 0; i < 3; i++) {
    topGrp.add(rbox(0.24, 0.025, 0.22, 0.01, new THREE.MeshStandardMaterial({ color: '#f4efe2', roughness: 0.3 }), 0.14 + i * 0.28, 0.085, -0.04));
    topGrp.add(cyl(0.05, 0.055, 0.06, 12, new THREE.MeshStandardMaterial({ color: '#1d1c2e', roughness: 0.4 }), 0.14 + i * 0.28, 0.10, 0.20));
  }
  const cab = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.75, 0.90, 0.32), new THREE.Vector3(0.95, 1.04, 0.44), new THREE.Vector3(1.12, 0.72, 0.36), new THREE.Vector3(0.98, 0.18, 0.26)]), 20, 0.028, 8, false), new THREE.MeshStandardMaterial({ color: '#383848', roughness: 0.55 }));
  g.add(cab);
  return g;
}

export function backpack3D(open = true) {
  const g = new THREE.Group();
  const bagM = new THREE.MeshStandardMaterial({ color: '#384aa0', roughness: 0.84 });
  g.add(rbox(1.24, 0.42, 0.92, 0.14, bagM, 0, 0.21, 0));
  g.add(rbox(0.92, 0.20, 0.32, 0.08, new THREE.MeshStandardMaterial({ color: '#4c62be', roughness: 0.82 }), 0, 0.20, 0.42));
  if (open) g.add(rbox(1.06, 0.18, 0.34, 0.05, new THREE.MeshStandardMaterial({ color: '#120a2c', roughness: 0.95 }), 0, 0.38, -0.22));
  // shiny zipper pull
  g.add(rbox(0.18, 0.04, 0.04, 0.015, new THREE.MeshStandardMaterial({ color: '#e2e8f6', metalness: 0.85, roughness: 0.2 }), 0, 0.32, 0.58));
  return g;
}

export function car3D(col = '#d83846') {
  const g = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.2 });
  const gl = new THREE.MeshStandardMaterial({ color: '#9cd2e6', roughness: 0.08, metalness: 0.35 });
  const wh = new THREE.MeshStandardMaterial({ color: '#222030', roughness: 0.85 });
  g.add(rbox(4.2, 0.72, 1.85, 0.18, bm, 0, 0.68, 0));
  g.add(rbox(2.25, 0.68, 1.65, 0.18, bm, -0.2, 1.28, 0));
  g.add(rbox(2.0, 0.48, 1.70, 0.08, gl, -0.2, 1.28, 0));
  for (const wx of [-1.25, 1.25]) for (const wz of [-0.9, 0.9]) {
    const tire = cyl(0.36, 0.36, 0.26, 16, wh, wx, 0.36, wz); tire.rotation.x = Math.PI / 2; g.add(tire);
  }
  return g;
}

export function streetLamp3D() {
  const g = new THREE.Group();
  const pm = new THREE.MeshStandardMaterial({ color: '#2b2c44', metalness: 0.6, roughness: 0.4 });
  g.add(cyl(0.06, 0.10, 4.4, 10, pm, 0, 2.2, 0));
  g.add(rbox(0.8, 0.06, 0.08, 0.02, pm, 0.36, 4.35, 0));
  g.add(rbox(0.36, 0.14, 0.24, 0.05, new THREE.MeshStandardMaterial({ color: '#fff4d4', emissive: '#ffcf78', emissiveIntensity: 1.4 }), 0.66, 4.28, 0, false, false));
  return g;
}

// Extruded 3D beveled diegetic text sign sitting right in world space casting real shadows (vid2_steps/key_03.jpg "0$"!)
export function floatingValue3D(text = '0$', col = '#7a84a8', edge = '#28066a') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.font = '900 185px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 34; c.strokeText(text, 256, 134);
  const gr = c.createLinearGradient(0, 40, 0, 220); gr.addColorStop(0, '#eef2ff'); gr.addColorStop(0.55, col); gr.addColorStop(1, '#3c4068');
  c.fillStyle = gr; c.fillText(text, 256, 134);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 });
  m.castShadow = true; m.position.y = 0.28; return m;
}
