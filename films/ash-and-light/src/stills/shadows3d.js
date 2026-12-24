// SHADOWS — the moment after the flash. One life-size figure and one bicycle
// against a plank wall, one high light from camera left. Everything you see as
// shadow is cast by real geometry through a shadow map. The wall is bleached by
// the flash; only what the figures protected keeps its wood. The bicycle has
// been thrown clear — its geometry is still there, invisible, still casting.
import * as THREE from '../../vendor/three.module.js';

const TEX = {};
function loadTex(loader, url, repeat) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

function makePerson(tex) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#6B6055', roughness: 0.92, metalness: 0 });
  const cloth = new THREE.MeshStandardMaterial({ map: tex, color: '#8A8375', roughness: 0.96, metalness: 0 });
  const trouser = new THREE.MeshStandardMaterial({ map: tex, color: '#4E4B44', roughness: 0.97, metalness: 0 });

  const add = (geo, mat, pos, rot, scale) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // legs, hip to ankle, feet flat on the ground
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.079, 0.80, 8, 16), trouser, [s * 0.105, 0.50, 0]);
    add(new THREE.BoxGeometry(0.115, 0.075, 0.27), skin, [s * 0.105, 0.038, 0.045]);
  }
  // hips and torso
  add(new THREE.SphereGeometry(0.155, 24, 18), trouser, [0, 0.94, 0], null, [1.15, 0.78, 0.86]);
  add(new THREE.CapsuleGeometry(0.150, 0.46, 12, 24), cloth, [0, 1.20, 0], null, [1.28, 1, 0.78]);
  add(new THREE.SphereGeometry(0.175, 24, 18), cloth, [0, 1.42, 0], null, [1.18, 0.62, 0.80]);
  // arms
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.055, 0.60, 8, 14), cloth, [s * 0.235, 1.10, 0.005], [0, 0, s * 0.045]);
    add(new THREE.SphereGeometry(0.052, 14, 12), skin, [s * 0.255, 0.775, 0.01]);
  }
  // neck and head
  add(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 14), skin, [0, 1.515, 0]);
  add(new THREE.SphereGeometry(0.104, 28, 22), skin, [0, 1.615, 0.004], null, [1, 1.12, 1.04]);
  add(new THREE.SphereGeometry(0.108, 24, 18), cloth, [0, 1.648, -0.004], null, [1.01, 0.72, 1.02]);
  return g;
}

// geometry only: no colour, no depth, so it writes nothing to the frame but is
// still drawn into the shadow map
function makeBicycle() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#22251F', roughness: 0.8, metalness: 0.4 });
  mat.colorWrite = false;
  mat.depthWrite = false;
  mat.transparent = false;

  const add = (geo, pos, rot) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = false;
    g.add(m);
    return m;
  };

  for (const x of [-0.56, 0.56]) {
    add(new THREE.TorusGeometry(0.335, 0.021, 8, 40), [x, 0.335, 0], [0, 0, 0]);
    add(new THREE.TorusGeometry(0.315, 0.012, 6, 32), [x, 0.335, 0], [0, 0, 0]);
  }
  const tube = (a, b, r = 0.019) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    m.castShadow = true;
    m.receiveShadow = false;
    g.add(m);
  };
  tube([-0.56, 0.335, 0], [-0.02, 0.80, 0]);
  tube([-0.02, 0.80, 0], [0.44, 0.82, 0]);
  tube([-0.02, 0.80, 0], [0.18, 0.335, 0]);
  tube([-0.56, 0.335, 0], [0.18, 0.335, 0]);
  tube([0.44, 0.82, 0], [0.56, 0.335, 0]);
  tube([0.44, 0.82, 0], [0.50, 1.02, 0], 0.016);
  tube([0.50, 1.02, -0.17], [0.50, 1.02, 0.17], 0.014);
  // saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.045, 0.09), mat);
  saddle.position.set(-0.06, 0.845, 0);
  saddle.castShadow = true;
  g.add(saddle);
  return g;
}

export function build(canvas, W, H) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9EA6AE');

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 120);
  camera.position.set(0.15, 1.42, 4.45);
  camera.lookAt(0.1, 1.16, 0);

  const loader = new THREE.TextureLoader();
  TEX.wood = loadTex(loader, 'tex/wood.jpg', [3.2, 1.9]);
  TEX.concrete = loadTex(loader, 'tex/concrete.jpg', [7, 7]);
  TEX.fabric = loadTex(loader, 'tex/fabric.jpg', [3, 3]);

  // ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ map: TEX.concrete, color: '#8C867B', roughness: 0.95, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // the wall
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 4.2),
    new THREE.MeshStandardMaterial({ map: TEX.wood, color: '#C8BBA2', roughness: 0.9, metalness: 0 })
  );
  wall.position.set(0, 2.1, 0);
  wall.receiveShadow = true;
  scene.add(wall);

  // figure
  const person = makePerson(TEX.fabric);
  person.position.set(-1.02, 0, 0.62);
  person.rotation.y = 0.26;
  scene.add(person);

  // the bicycle that is no longer there
  const bike = makeBicycle();
  bike.position.set(1.16, 0, 0.52);
  bike.rotation.y = -0.12;
  scene.add(bike);

  // one high light, camera left — the flash
  const key = new THREE.DirectionalLight('#FFFDF6', 120);
  key.position.set(-6.0, 5.6, 3.2);
  key.target.position.set(0.4, 0.9, 0);
  scene.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.left = -3.2; key.shadow.camera.right = 3.2;
  key.shadow.camera.top = 3.2; key.shadow.camera.bottom = -3.2;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 22;
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.012;
  scene.add(key);

  // what is left of the day
  scene.add(new THREE.HemisphereLight('#A8B0B8', '#4A463C', 0.40));

  return {
    render() { renderer.render(scene, camera); },
    person, bike, key,
  };
}
