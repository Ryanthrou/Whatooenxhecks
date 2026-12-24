// CORE — the implosion assembly, cut open. A dull grey Fat Man casing with the
// near quarter removed, thirty-two lens blocks compressed around a plutonium
// core that has just gone white. Real geometry, real shadow, no glow sprites.
import * as THREE from '../../vendor/three.module.js';

const PHI = (1 + Math.sqrt(5)) / 2;

// 12 icosahedron vertices -> the 12 pentagonal lenses
// 20 dodecahedron vertices -> the 20 hexagonal lenses
const DIRS = [];
for (const a of [-1, 1]) for (const b of [-PHI, PHI]) {
  DIRS.push([0, a, b], [a, b, 0], [b, 0, a]);
}
for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) DIRS.push([a, b, c]);
const IP = 1 / PHI;
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  DIRS.push([0, a * IP, b * PHI], [a * IP, b * PHI, 0], [b * PHI, 0, a * IP]);
}

function eggProfile(L = 3.24, R = 0.76, n = 96) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1;          // -1 tail .. +1 nose
    const y = t * (L / 2);
    const k = t < 0 ? 0.72 : 0.50;      // tail tapers faster than the nose
    const r = R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.35)), k);
    pts.push(new THREE.Vector2(Math.max(0.0015, r), y));
  }
  return pts;
}

function gradientEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#B9C0C8');
  g.addColorStop(0.45, '#6E767E');
  g.addColorStop(0.55, '#2A2D31');
  g.addColorStop(1, '#111315');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  return env;
}

export function build(canvas, W, H, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#08090A');
  scene.environment = gradientEnv(renderer);
  scene.environmentIntensity = 1.35;

  const camera = new THREE.PerspectiveCamera(31, W / H, 0.1, 100);
  camera.position.set(2.05, 1.55, 4.35);
  camera.lookAt(0.10, 0.16, 0.10);

  // stage
  const floorGeo = new THREE.CircleGeometry(9, 64);
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({
    color: '#0B0C0D', roughness: 0.72, metalness: 0.0,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.78;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---- casing: the egg, whole, held behind the assembly. No clipping, so the
  // silhouette stays intact and the implosion train can be read in front of it.
  const prof = eggProfile();
  const shellMat = new THREE.MeshStandardMaterial({
    color: '#9BA1A7', metalness: 0.92, roughness: 0.30, envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), shellMat);
  shell.rotation.z = -Math.PI / 2;
  shell.position.set(-0.62, -0.06, -1.05);
  shell.castShadow = true;
  shell.receiveShadow = true;
  scene.add(shell);

  // nose seam and tail ring, so the casing reads as built rather than as a pod
  const bandMat = new THREE.MeshStandardMaterial({ color: '#6C7176', metalness: 0.9, roughness: 0.42 });
  for (const bx of [0.78, -0.86]) {
    const rr = 0.76 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(bx / 1.62), 2.35)), bx < 0 ? 0.72 : 0.50);
    const band = new THREE.Mesh(new THREE.TorusGeometry(rr * 1.005, 0.012, 8, 96), bandMat);
    band.rotation.y = Math.PI / 2;
    band.position.copy(shell.position).add(new THREE.Vector3(bx, 0, 0));
    band.castShadow = true;
    scene.add(band);
  }

  // ---- the assembly inside
  const assembly = new THREE.Group();
  assembly.position.set(0.72, 0.16, 0.62);
  assembly.scale.setScalar(1.25);
  scene.add(assembly);

  const lensMat = new THREE.MeshStandardMaterial({ color: '#6E675A', metalness: 0.28, roughness: 0.72 });
  const pentMat = new THREE.MeshStandardMaterial({ color: '#635C50', metalness: 0.28, roughness: 0.76 });
  const up = new THREE.Vector3(0, 1, 0);

  DIRS.forEach((d, i) => {
    const dir = new THREE.Vector3(...d).normalize();
    const pent = i < 12;
    const rad = pent ? 0.108 : 0.100;
    const h = 0.185;
    const geo = new THREE.CylinderGeometry(rad * 0.42, rad, h, pent ? 5 : 6, 1, false);
    const m = new THREE.Mesh(geo, pent ? pentMat : lensMat);
    m.quaternion.setFromUnitVectors(up, dir.clone().negate());
    m.position.copy(dir).multiplyScalar(0.345);
    m.castShadow = true;
    m.receiveShadow = true;
    assembly.add(m);
  });

  const tamperMat = new THREE.MeshStandardMaterial({ color: '#4A4842', metalness: 0.85, roughness: 0.45 });
  const tamper = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.055, 16, 64), tamperMat);
  tamper.rotation.x = Math.PI / 2;
  tamper.castShadow = true;
  assembly.add(tamper);

  // the core: dull grey metal until the lenses closed, now white
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#F4F1E8', metalness: 0.25, roughness: 0.35,
    emissive: new THREE.Color('#FFF6E2'), emissiveIntensity: 4.2,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.150, 64, 48), coreMat);
  core.castShadow = false;
  assembly.add(core);

  // a faint hot rim on the tamper, where the light comes off the core
  const coreLight = new THREE.PointLight('#FFE9C6', 3.4, 2.4, 2);
  assembly.add(coreLight);

  // ---- light
  const key = new THREE.DirectionalLight('#FFF6E8', 3.2);
  key.position.set(-3.2, 4.2, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -3; key.shadow.camera.right = 3;
  key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
  key.shadow.bias = -0.0006;
  scene.add(key);

  const rim = new THREE.DirectionalLight('#CFE0F2', 2.6);
  rim.position.set(4.2, 1.8, -3.6);
  scene.add(rim);

  const fill = new THREE.DirectionalLight('#8895A6', 0.55);
  fill.position.set(0.5, -1.5, 4.0);
  scene.add(fill);

  return {
    render() { renderer.render(scene, camera); },
    // the light sheet show the object turning as it compresses
    setSpin(a) { assembly.rotation.y = a; },
    core,
    coreMat,
  };
}
