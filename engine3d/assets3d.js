// engine3d/assets3d.js (v7) — Optional drop-in GLB/glTF & 4K HDRI loader with zero-error procedural fallback!
// Drop Poly Haven .hdr skies or Blender .glb props into assets/3d/ and load safely; offline machines never crash.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import * as TEX from './textures.js';

const gltfLoader = new GLTFLoader();
const hdrLoader = new HDRLoader();

export async function loadHDRSky(url, scene, pmrem, fallbackPreset = 'daylight') {
  try {
    const tex = await hdrLoader.loadAsync(url);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = tex;
    scene.environment = pmrem.fromEquirectangular(tex).texture;
    return { source: 'hdr', url };
  } catch {
    const sky = TEX.skyEquirect(fallbackPreset);
    scene.background = sky;
    scene.environment = pmrem.fromEquirectangular(sky).texture;
    return { source: 'procedural', preset: fallbackPreset };
  }
}

export async function loadGLBProp(url, fallbackFn, opts = {}) {
  try {
    const gltf = await gltfLoader.loadAsync(url);
    const root = gltf.scene;
    root.traverse(n => {
      if (n.isMesh) {
        n.castShadow = opts.castShadow ?? true;
        n.receiveShadow = opts.receiveShadow ?? true;
      }
    });
    if (opts.scale) root.scale.setScalar(opts.scale);
    if (opts.pos) root.position.set(...opts.pos);
    return root;
  } catch {
    const fb = typeof fallbackFn === 'function' ? fallbackFn() : new THREE.Group();
    if (opts.pos) fb.position.set(...opts.pos);
    return fb;
  }
}
