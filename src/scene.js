import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const TREE_BASE_Y = -2.45;
const FOLIAGE_START_Y = TREE_BASE_Y + 0.72;
const TREE_HEIGHT = 6.75;
const TREE_TOP_Y = FOLIAGE_START_Y + TREE_HEIGHT;
const TREE_MAX_RADIUS = 2.75;
const SANTA_ORBIT_RADIUS = 3.55;

function treeOuterRadiusAt(hRatio) {
  const cone = (1 - hRatio) * TREE_MAX_RADIUS;
  const tierWave = 1 + 0.1 * Math.sin(hRatio * Math.PI * 10);
  return Math.max(0.12, cone * tierWave);
}

function createSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(256, 240, 20, 256, 256, 360);
  grad.addColorStop(0, '#082028');
  grad.addColorStop(0.54, '#041319');
  grad.addColorStop(1, '#02080c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowTexture(innerColor, midColor) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createGiftBox(treeGroup, w, h, d, boxColor, ribbonColor, x, z, rotY) {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.52, metalness: 0.08 });
  const ribMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.28, metalness: 0.55 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const band1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, d * 0.18), ribMat);
  const band2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h + 0.02, d + 0.02), ribMat);
  group.add(band1, band2);

  const bowGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.14, 0.025, 8, 16);
  const bowLeft = new THREE.Mesh(bowGeo, ribMat);
  bowLeft.position.set(-Math.min(w, d) * 0.11, h * 0.5 + 0.04, 0);
  bowLeft.rotation.set(0.4, 0.2, 0.5);
  const bowRight = new THREE.Mesh(bowGeo, ribMat);
  bowRight.position.set(Math.min(w, d) * 0.11, h * 0.5 + 0.04, 0);
  bowRight.rotation.set(0.4, -0.2, -0.5);
  group.add(bowLeft, bowRight);

  group.position.set(x, TREE_BASE_Y + h * 0.5 + 0.05, z);
  group.rotation.y = rotY;
  treeGroup.add(group);
}

function createSantaRider() {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.78 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xc89d66, roughness: 0.65 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x261810, roughness: 0.7 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc81d25, roughness: 0.52 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd27d, metalness: 0.75, roughness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.7 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.5 });

  // Reindeer torso oriented along local +Z
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.54, 14), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.36, 0);
  torso.castShadow = true;
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 14), furMat);
  chest.position.set(0, 0.36, 0.25);
  chest.castShadow = true;
  group.add(chest);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), furMat);
  rump.position.set(0, 0.36, -0.25);
  rump.castShadow = true;
  group.add(rump);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), bellyMat);
  tail.position.set(0, 0.43, -0.4);
  group.add(tail);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.28, 12), furMat);
  neck.position.set(0, 0.52, 0.32);
  neck.rotation.x = 0.36;
  neck.castShadow = true;
  group.add(neck);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 16), goldMat);
  collar.position.set(0, 0.47, 0.3);
  collar.rotation.x = Math.PI / 2 + 0.36;
  group.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), furMat);
  head.position.set(0, 0.66, 0.42);
  head.castShadow = true;
  group.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), furMat);
  snout.scale.set(0.95, 0.85, 1.2);
  snout.position.set(0, 0.63, 0.54);
  group.add(snout);

  const noseMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3c,
    emissive: 0xff1e33,
    emissiveIntensity: 1.1,
    roughness: 0.25
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), noseMat);
  nose.position.set(0, 0.64, 0.64);
  group.add(nose);

  const noseLight = new THREE.PointLight(0xff3344, 0.45, 2.4, 1.6);
  noseLight.position.set(0, 0.65, 0.68);
  group.add(noseLight);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.1, 8), furMat);
    ear.position.set(side * 0.11, 0.74, 0.38);
    ear.rotation.z = -side * 0.75;
    group.add(ear);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.24, 6), antlerMat);
    stem.position.set(side * 0.075, 0.84, 0.38);
    stem.rotation.z = -side * 0.38;
    stem.rotation.x = -0.15;
    group.add(stem);

    const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.12, 6), antlerMat);
    tine.position.set(side * 0.13, 0.89, 0.41);
    tine.rotation.z = side * 0.35;
    tine.rotation.x = 0.45;
    group.add(tine);
  });

  function makeLeg(x, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.28, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.24, 8), furMat);
    leg.position.y = -0.12;
    leg.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.05, 8), hoofMat);
    hoof.position.y = -0.25;
    pivot.add(leg, hoof);
    group.add(pivot);
    return pivot;
  }

  const legs = {
    fl: makeLeg(0.095, 0.2),
    fr: makeLeg(-0.095, 0.2),
    bl: makeLeg(0.095, -0.2),
    br: makeLeg(-0.095, -0.2)
  };

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.28), redMat);
  saddle.position.set(0, 0.51, 0);
  group.add(saddle);

  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.9 })
  );
  sack.scale.set(1.0, 1.15, 0.95);
  sack.position.set(0, 0.62, -0.23);
  sack.castShadow = true;
  group.add(sack);

  const santaGroup = new THREE.Group();
  santaGroup.position.set(0, 0.52, 0.02);
  group.add(santaGroup);

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.28, 12), redMat);
  coat.position.y = 0.14;
  coat.castShadow = true;
  santaGroup.add(coat);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.145, 0.045, 12), beltMat);
  belt.position.y = 0.11;
  santaGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.02), goldMat);
  buckle.position.set(0, 0.11, 0.145);
  santaGroup.add(buckle);

  const furTrim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 8, 16), whiteMat);
  furTrim.rotation.x = Math.PI / 2;
  furTrim.position.y = 0.02;
  santaGroup.add(furTrim);

  const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 14), skinMat);
  santaHead.position.y = 0.36;
  santaHead.castShadow = true;
  santaGroup.add(santaHead);

  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), whiteMat);
  beard.scale.set(1.05, 0.95, 0.85);
  beard.position.set(0, 0.3, 0.055);
  santaGroup.add(beard);

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 8, 16), whiteMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 0.43;
  santaGroup.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.23, 12), redMat);
  hatCone.position.set(0, 0.52, -0.03);
  hatCone.rotation.x = -0.28;
  santaGroup.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), whiteMat);
  pom.position.set(0, 0.62, -0.075);
  santaGroup.add(pom);

  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.2, 8), redMat);
    arm.position.set(side * 0.13, 0.2, 0.09);
    arm.rotation.x = 1.05;
    arm.rotation.z = -side * 0.22;
    santaGroup.add(arm);
  });

  const reinGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.11, 0.68, 0.18),
    new THREE.Vector3(0.08, 0.49, 0.32),
    new THREE.Vector3(-0.08, 0.49, 0.32),
    new THREE.Vector3(-0.11, 0.68, 0.18)
  ]);
  group.add(new THREE.Line(reinGeo, new THREE.LineBasicMaterial({ color: 0xffd27d })));

  group.scale.setScalar(0.92);
  return { group, legs, noseMat, noseLight };
}

function createSpiralCurve(turns, angleOffset, radiusMult, radiusPad) {
  const pts = [];
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (FOLIAGE_START_Y - 0.15) + t * (TREE_HEIGHT + 0.3);
    const r = treeOuterRadiusAt(Math.min(1, t)) * radiusMult + radiusPad * (1 - t * 0.45);
    const angle = angleOffset + t * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function createRibbonDust(treeGroup, particleTex, curve, count, baseColorA, baseColorB) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const meta = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const pt = curve.getPointAt(t);
    pos[i * 3] = pt.x + (Math.random() - 0.5) * 0.16;
    pos[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.12;
    pos[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.16;

    meta.push({
      hRatio: t,
      litColor: baseColorA.clone().lerp(baseColorB, Math.random()),
      phase: Math.random() * Math.PI * 2,
      speed: 2.5 + Math.random() * 2.5
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.18,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  treeGroup.add(points);
  return { geo, meta, count };
}

/**
 * Mounts the 3D Christmas scene with UnrealBloomPass post-processing and pointer controls.
 */
export function mountChristmasScene({
  canvas,
  config,
  state,
  reducedMotion,
  isModalOpen,
  onStarClick,
  onMemoryClick,
  onPhaseChange
}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = createSkyTexture();
  scene.fog = new THREE.FogExp2(0x041319, 0.024);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  let camDistance = window.innerWidth < 600 ? 16.2 : 13.4;
  const minDistance = 7.8;
  const maxDistance = 21;
  let camYaw = 0.25;
  let camPitch = 0.14;
  let targetYaw = 0.25;
  let targetPitch = 0.14;
  let targetDistance = camDistance;

  function updateCamera() {
    camYaw += (targetYaw - camYaw) * 0.09;
    camPitch += (targetPitch - camPitch) * 0.09;
    camDistance += (targetDistance - camDistance) * 0.1;

    const x = Math.sin(camYaw) * Math.cos(camPitch) * camDistance;
    const y = 1.35 + Math.sin(camPitch) * camDistance;
    const z = Math.cos(camYaw) * Math.cos(camPitch) * camDistance;
    camera.position.set(x, y, z);
    camera.lookAt(0, 1.35, 0);
  }

  // Post-processing bloom pipeline
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.62,
    0.55,
    0.56
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Lighting
  scene.add(new THREE.HemisphereLight(0x6da8c9, 0x06141a, 0.68));

  const moonDirLight = new THREE.DirectionalLight(0xaee0ff, 0.85);
  moonDirLight.position.set(6, 11, 7);
  moonDirLight.castShadow = true;
  moonDirLight.shadow.mapSize.set(1024, 1024);
  moonDirLight.shadow.camera.near = 1;
  moonDirLight.shadow.camera.far = 30;
  moonDirLight.shadow.camera.left = -6;
  moonDirLight.shadow.camera.right = 6;
  moonDirLight.shadow.camera.top = 8;
  moonDirLight.shadow.camera.bottom = -5;
  moonDirLight.shadow.bias = -0.001;
  scene.add(moonDirLight);

  const treeWarmLights = [
    new THREE.PointLight(0xffb84d, 0, 9.5, 1.5),
    new THREE.PointLight(0x9be8f0, 0, 8.5, 1.5),
    new THREE.PointLight(0xff9e44, 0, 8.0, 1.5)
  ];
  treeWarmLights[0].position.set(2.2, 0.4, 2.0);
  treeWarmLights[1].position.set(-1.8, 2.6, 1.6);
  treeWarmLights[2].position.set(0.3, -1.0, -2.3);
  treeWarmLights.forEach((l) => scene.add(l));

  const particleTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.45)');
  const haloTex = createGlowTexture('rgba(255,230,160,0.9)', 'rgba(245,166,35,0.25)');
  const iceHaloTex = createGlowTexture('rgba(205,248,255,0.85)', 'rgba(110,225,220,0.22)');

  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // Snowy Ground Mound
  const snowGeoGround = new THREE.CylinderGeometry(4.8, 5.4, 0.48, 36, 3);
  const groundPos = snowGeoGround.attributes.position;
  for (let i = 0; i < groundPos.count; i++) {
    const vx = groundPos.getX(i);
    const vy = groundPos.getY(i);
    const vz = groundPos.getZ(i);
    if (vy > 0) {
      const dist = Math.hypot(vx, vz);
      const swell = Math.max(0, 1 - dist / 4.9) * 0.28 + Math.sin(vx * 1.4) * Math.cos(vz * 1.4) * 0.05;
      groundPos.setY(i, vy + swell);
    }
  }
  snowGeoGround.computeVertexNormals();
  const snowGroundMesh = new THREE.Mesh(
    snowGeoGround,
    new THREE.MeshStandardMaterial({ color: 0xd4e8f2, roughness: 0.9, metalness: 0.04 })
  );
  snowGroundMesh.position.y = TREE_BASE_Y - 0.18;
  snowGroundMesh.receiveShadow = true;
  treeGroup.add(snowGroundMesh);

  // Wooden Trunk
  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.42, 1.35, 14),
    new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.95, metalness: 0.02 })
  );
  trunkMesh.position.y = TREE_BASE_Y + 0.65;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  treeGroup.add(trunkMesh);

  // 8 Sculpted Pine Tiers
  const TIER_COUNT = 8;
  const tierColors = [0x114734, 0x13533d, 0x176248, 0x1b7155, 0x208266, 0x279578, 0x34ac93, 0x4cc4b2];
  const tierEmissives = [0x0c4a38, 0x0f5a46, 0x146d57, 0x1a856e, 0x249d88, 0x34b8a8, 0x52d4ca, 0x8be9ec];
  const pineTiers = [];

  for (let t = 0; t < TIER_COUNT; t++) {
    const frac = t / (TIER_COUNT - 1);
    const radius = TREE_MAX_RADIUS * (1 - frac * 0.78);
    const height = 1.68 - frac * 0.48;
    const tierGeo = new THREE.ConeGeometry(radius, height, 20, 4);
    const pos = tierGeo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      if (Math.hypot(vx, vz) > 0.08) {
        const angle = Math.atan2(vz, vx);
        const boughWave = Math.sin(angle * 7 + t * 1.15);
        const lowerMask = Math.max(0, (height * 0.5 - vy) / height);
        const scaleXZ = 1 + boughWave * 0.13 * lowerMask;
        const droopY = -0.1 * lowerMask * (0.5 + 0.5 * boughWave);
        pos.setXYZ(i, vx * scaleXZ, vy + droopY, vz * scaleXZ);
      }
    }
    tierGeo.computeVertexNormals();

    const tierMesh = new THREE.Mesh(
      tierGeo,
      new THREE.MeshStandardMaterial({
        color: tierColors[t],
        emissive: tierEmissives[t],
        emissiveIntensity: 0.03,
        roughness: 0.8,
        metalness: 0.06,
        flatShading: true
      })
    );
    tierMesh.position.y = FOLIAGE_START_Y + frac * (TREE_HEIGHT - 0.85) + height * 0.36;
    tierMesh.rotation.y = t * 0.42;
    tierMesh.castShadow = true;
    tierMesh.receiveShadow = true;
    treeGroup.add(tierMesh);
    pineTiers.push({ mesh: tierMesh, frac });
  }

  // Internal frosted bloom halos
  const upperBloomSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: iceHaloTex,
    color: 0xaaf2f5,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  upperBloomSprite.position.set(0, FOLIAGE_START_Y + TREE_HEIGHT * 0.72, 0);
  upperBloomSprite.scale.set(3.4, 3.8, 1);
  treeGroup.add(upperBloomSprite);

  const midBloomSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: iceHaloTex,
    color: 0x5ed6b8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  midBloomSprite.position.set(0, FOLIAGE_START_Y + TREE_HEIGHT * 0.42, 0);
  midBloomSprite.scale.set(4.5, 3.8, 1);
  treeGroup.add(midBloomSprite);

  // Frosted Stardust Surface Coat
  const FROST_COUNT = 2200;
  const frostPos = new Float32Array(FROST_COUNT * 3);
  const frostCol = new Float32Array(FROST_COUNT * 3);
  const frostMeta = [];
  const colFrostLow = new THREE.Color(0x28b88a);
  const colFrostMid = new THREE.Color(0x63e2c6);
  const colFrostTop = new THREE.Color(0xdaf9ff);

  for (let i = 0; i < FROST_COUNT; i++) {
    const hRatio = Math.pow(Math.random(), 0.85);
    const y = FOLIAGE_START_Y + hRatio * (TREE_HEIGHT - 0.15);
    const r = treeOuterRadiusAt(hRatio) * (0.82 + Math.random() * 0.22);
    const angle = Math.random() * Math.PI * 2;

    frostPos[i * 3] = Math.cos(angle) * r;
    frostPos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.1;
    frostPos[i * 3 + 2] = Math.sin(angle) * r;

    frostCol[i * 3] = 0.03;
    frostCol[i * 3 + 1] = 0.08;
    frostCol[i * 3 + 2] = 0.1;

    const litColor = hRatio < 0.55
      ? colFrostLow.clone().lerp(colFrostMid, hRatio / 0.55)
      : colFrostMid.clone().lerp(colFrostTop, (hRatio - 0.55) / 0.45);

    frostMeta.push({
      hRatio,
      litColor,
      phase: Math.random() * Math.PI * 2,
      speed: 1.6 + Math.random() * 2.2
    });
  }

  const frostGeo = new THREE.BufferGeometry();
  frostGeo.setAttribute('position', new THREE.BufferAttribute(frostPos, 3));
  frostGeo.setAttribute('color', new THREE.BufferAttribute(frostCol, 3));
  treeGroup.add(new THREE.Points(frostGeo, new THREE.PointsMaterial({
    size: 0.14,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })));

  // Gift Boxes under tree
  createGiftBox(treeGroup, 0.76, 0.56, 0.68, 0xb82538, 0xffd27d, 1.35, 1.25, 0.4);
  createGiftBox(treeGroup, 0.58, 0.46, 0.58, 0xd4a24c, 0xb82538, -1.45, 1.05, -0.35);
  createGiftBox(treeGroup, 0.66, 0.52, 0.54, 0x1a6b48, 0xf2e4c9, 0.95, -1.45, 0.85);
  createGiftBox(treeGroup, 0.52, 0.4, 0.52, 0xf0e6d2, 0xb82538, -1.1, -1.35, -0.6);
  createGiftBox(treeGroup, 0.46, 0.62, 0.46, 0x1e3a6d, 0xffd27d, 0.15, 1.72, 0.15);

  // Decorative Glossy Baubles
  const decoBaubles = [];
  const baublePalette = [0xd93848, 0xffd27d, 0xd93848, 0xf5a623];
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe8c168, metalness: 0.85, roughness: 0.2 });

  for (let i = 0; i < 20; i++) {
    const hRatio = 0.1 + (i / 20) * 0.78;
    const y = FOLIAGE_START_Y + hRatio * (TREE_HEIGHT - 0.45);
    const r = treeOuterRadiusAt(hRatio) * 0.99;
    const angle = i * 2.39996;
    const col = baublePalette[i % baublePalette.length];

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 16, 16),
      new THREE.MeshStandardMaterial({
        color: col,
        metalness: 0.8,
        roughness: 0.16,
        emissive: col,
        emissiveIntensity: 0.08
      })
    );
    orb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    orb.castShadow = true;

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.04, 8), capMat);
    cap.position.y = 0.115;
    orb.add(cap);

    treeGroup.add(orb);
    decoBaubles.push(orb);
  }

  // Upright 3D Top Star (+Math.PI / 2)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, TREE_TOP_Y + 0.38, 0);
  treeGroup.add(starGroup);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.44 : 0.19;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });
  starGeo.center();

  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xf5a623,
    emissiveIntensity: 0.55,
    metalness: 0.72,
    roughness: 0.22
  });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  starGroup.add(starMesh);

  const starLight = new THREE.PointLight(0xffcf70, 0.45, 9, 1.5);
  starGroup.add(starLight);

  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex,
    color: 0xffd27d,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending
  }));
  starHalo.scale.set(2.4, 2.4, 1);
  starGroup.add(starHalo);

  const starHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starHitMesh.userData = { type: 'star' };
  starGroup.add(starHitMesh);

  // 3 Interactive Memory Ornaments
  const ornamentMeshes = config.memories.map((mem, idx) => {
    const hRatio = mem.treeHeightRatio;
    const y = FOLIAGE_START_Y + hRatio * (TREE_HEIGHT - 0.6);
    const r = treeOuterRadiusAt(hRatio) * 1.06;
    const x = Math.cos(mem.treeAngleRad) * r;
    const z = Math.sin(mem.treeAngleRad) * r;
    const orbColor = new THREE.Color(mem.ornamentColor);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 24),
      new THREE.MeshStandardMaterial({
        color: orbColor,
        emissive: orbColor,
        emissiveIntensity: 0.16,
        metalness: 0.65,
        roughness: 0.18
      })
    );
    orb.position.set(x, y, z);
    orb.castShadow = true;
    orb.userData = { type: 'ornament', memoryIdx: idx };

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.07, 10), capMat);
    cap.position.y = 0.22;
    orb.add(cap);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex,
      color: orbColor,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    }));
    halo.scale.set(1.3, 1.3, 1);
    orb.add(halo);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData = { type: 'ornament', memoryIdx: idx };
    orb.add(hit);

    treeGroup.add(orb);
    return { orb, hit, halo, idx, hRatio };
  });

  // Double Luminous Spiral Ribbons (Gold + Silver-White)
  const goldCurve = createSpiralCurve(4.2, 0.0, 1.18, 0.2);
  const goldCoreGeo = new THREE.TubeGeometry(goldCurve, 220, 0.032, 8, false);
  const goldGlowGeo = new THREE.TubeGeometry(goldCurve, 220, 0.098, 8, false);
  const goldTotalIdx = goldCoreGeo.index.count;
  goldCoreGeo.setDrawRange(0, 0);
  goldGlowGeo.setDrawRange(0, 0);

  treeGroup.add(
    new THREE.Mesh(goldCoreGeo, new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })),
    new THREE.Mesh(goldGlowGeo, new THREE.MeshBasicMaterial({
      color: 0xffb833,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }))
  );

  const silverCurve = createSpiralCurve(3.6, Math.PI, 1.24, 0.24);
  const silverCoreGeo = new THREE.TubeGeometry(silverCurve, 220, 0.018, 8, false);
  const silverTotalIdx = silverCoreGeo.index.count;
  silverCoreGeo.setDrawRange(0, 0);
  treeGroup.add(new THREE.Mesh(silverCoreGeo, new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })));

  const ribbonComet = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex,
    color: 0xffe49c,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  ribbonComet.scale.set(1.4, 1.4, 1);
  treeGroup.add(ribbonComet);

  const goldDust = createRibbonDust(treeGroup, particleTex, goldCurve, 360, new THREE.Color(0xfff4c2), new THREE.Color(0xffb833));
  const silverDust = createRibbonDust(treeGroup, particleTex, silverCurve, 320, new THREE.Color(0xffffff), new THREE.Color(0xaeeaff));

  // Orbiting Magic Sparkles
  const SPARKLE_COUNT = 260;
  const sparklePos = new Float32Array(SPARKLE_COUNT * 3);
  const sparkleMeta = [];
  for (let i = 0; i < SPARKLE_COUNT; i++) {
    const hRatio = Math.random();
    const baseR = treeOuterRadiusAt(hRatio) + 0.5 + Math.random() * 1.4;
    const angle = Math.random() * Math.PI * 2;
    const y = FOLIAGE_START_Y + hRatio * TREE_HEIGHT;
    sparklePos[i * 3] = Math.cos(angle) * baseR;
    sparklePos[i * 3 + 1] = y;
    sparklePos[i * 3 + 2] = Math.sin(angle) * baseR;
    sparkleMeta.push({ baseR, baseY: y, angle, orbitSpeed: 0.08 + Math.random() * 0.14, phase: Math.random() * Math.PI * 2 });
  }
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
  const sparkleMat = new THREE.PointsMaterial({
    size: 0.14,
    color: 0xffd27d,
    map: particleTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  treeGroup.add(new THREE.Points(sparkleGeo, sparkleMat));

  // Star Burst Particles
  const BURST_COUNT = 200;
  const burstPos = new Float32Array(BURST_COUNT * 3);
  const burstVel = [];
  for (let i = 0; i < BURST_COUNT; i++) {
    burstPos[i * 3] = 0;
    burstPos[i * 3 + 1] = TREE_TOP_Y + 0.38;
    burstPos[i * 3 + 2] = 0;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 0.03 + Math.random() * 0.075;
    burstVel.push({
      vx: Math.sin(phi) * Math.cos(theta) * speed,
      vy: Math.cos(phi) * speed,
      vz: Math.sin(phi) * Math.sin(theta) * speed
    });
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.22,
    color: 0xffd27d,
    map: particleTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  scene.add(new THREE.Points(burstGeo, burstMat));

  function triggerBurst() {
    const arr = burstGeo.attributes.position.array;
    for (let i = 0; i < BURST_COUNT; i++) {
      arr[i * 3] = 0;
      arr[i * 3 + 1] = TREE_TOP_Y + 0.38;
      arr[i * 3 + 2] = 0;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstMat.opacity = 1;
  }

  // Falling Starry Snowfield
  const SNOW_COUNT = 750;
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowCol = new Float32Array(SNOW_COUNT * 3);
  const snowMeta = [];
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 26;
    snowPos[i * 3 + 1] = Math.random() * 16 - 4.5;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    const warmTint = Math.random() < 0.25;
    snowCol[i * 3] = warmTint ? 1.0 : 0.86;
    snowCol[i * 3 + 1] = 0.95;
    snowCol[i * 3 + 2] = warmTint ? 0.82 : 1.0;
    snowMeta.push({ speed: 0.01 + Math.random() * 0.022, phase: Math.random() * Math.PI * 2 });
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({
    size: 0.13,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })));

  // Santa Riding Rudolph around the Tree Base
  let santaAngle = 0.6;
  const santaRider = createSantaRider();
  treeGroup.add(santaRider.group);

  const TRAIL_COUNT = 64;
  const trailPos = new Float32Array(TRAIL_COUNT * 3);
  const trailCol = new Float32Array(TRAIL_COUNT * 3);
  for (let i = 0; i < TRAIL_COUNT; i++) {
    const fade = 1 - i / TRAIL_COUNT;
    trailCol[i * 3] = 1.0 * fade;
    trailCol[i * 3 + 1] = 0.84 * fade;
    trailCol[i * 3 + 2] = 0.45 * fade;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const trailMat = new THREE.PointsMaterial({
    size: 0.16,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  treeGroup.add(new THREE.Points(trailGeo, trailMat));

  // Pointer Controls & Raycaster
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let isDragging = false;
  let dragDistance = 0;
  let prevPointer = { x: 0, y: 0 };
  let hoveredTarget = null;

  function pickObject(clientX, clientY) {
    const targets = [starHitMesh];
    if (state.phase === 'lit') {
      ornamentMeshes.forEach((o) => targets.push(o.hit));
    }
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(targets, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragDistance = 0;
    prevPointer = { x: e.clientX, y: e.clientY };
    canvas.classList.add('is-dragging');
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (isDragging) {
      const dx = e.clientX - prevPointer.x;
      const dy = e.clientY - prevPointer.y;
      dragDistance += Math.hypot(dx, dy);
      targetYaw -= dx * 0.0075;
      targetPitch = Math.max(-0.18, Math.min(0.68, targetPitch + dy * 0.005));
      prevPointer = { x: e.clientX, y: e.clientY };
      return;
    }
    const hit = pickObject(e.clientX, e.clientY);
    hoveredTarget = hit;
    canvas.classList.toggle('is-pointer', Boolean(hit));
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    canvas.classList.remove('is-dragging');
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    if (dragDistance < 6) {
      const hit = pickObject(e.clientX, e.clientY);
      if (hit?.userData.type === 'star' && state.phase === 'unlit') {
        onStarClick();
      } else if (hit?.userData.type === 'ornament' && state.phase === 'lit') {
        onMemoryClick(hit.userData.memoryIdx);
      }
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    targetDistance = Math.max(minDistance, Math.min(maxDistance, targetDistance + e.deltaY * 0.01));
  }, { passive: false });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
  });

  function updateDustGroup(dust, progress, elapsed) {
    const arr = dust.geo.attributes.color.array;
    for (let i = 0; i < dust.count; i++) {
      const m = dust.meta[i];
      const gate = Math.max(0, Math.min(1, (progress - m.hRatio * 0.9) / 0.1));
      const shimmer = reducedMotion ? 1 : (0.7 + 0.3 * Math.sin(elapsed * m.speed + m.phase));
      arr[i * 3] = m.litColor.r * shimmer * gate;
      arr[i * 3 + 1] = m.litColor.g * shimmer * gate;
      arr[i * 3 + 2] = m.litColor.b * shimmer * gate;
    }
    dust.geo.attributes.color.needsUpdate = true;
  }

  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now * 0.001;

    if (state.advanceLighting(dt)) {
      onPhaseChange();
    }

    if (!isDragging && !reducedMotion && state.phase === 'lit' && !isModalOpen()) {
      targetYaw += dt * 0.16;
    }

    updateCamera();

    const p = state.lightProgress;
    treeWarmLights[0].intensity = p * 1.9;
    treeWarmLights[1].intensity = p * 1.65;
    treeWarmLights[2].intensity = p * 1.4;
    starLight.intensity = 0.45 + p * 2.1;

    pineTiers.forEach(({ mesh, frac }) => {
      const tierGate = Math.max(0, Math.min(1, (p - frac * 0.78) / 0.22));
      mesh.material.emissiveIntensity = 0.03 + tierGate * (0.24 + frac * 0.24);
    });

    upperBloomSprite.material.opacity = p * (0.26 + 0.04 * Math.sin(elapsed * 2.0));
    midBloomSprite.material.opacity = p * 0.18;

    const fColArr = frostGeo.attributes.color.array;
    for (let i = 0; i < FROST_COUNT; i++) {
      const m = frostMeta[i];
      const gate = Math.max(0, Math.min(1, (p - m.hRatio * 0.85) / 0.15));
      const twinkle = reducedMotion ? 1 : (0.76 + 0.24 * Math.sin(elapsed * m.speed + m.phase));
      fColArr[i * 3] = THREE.MathUtils.lerp(0.03, m.litColor.r * twinkle, gate);
      fColArr[i * 3 + 1] = THREE.MathUtils.lerp(0.08, m.litColor.g * twinkle, gate);
      fColArr[i * 3 + 2] = THREE.MathUtils.lerp(0.1, m.litColor.b * twinkle, gate);
    }
    frostGeo.attributes.color.needsUpdate = true;

    const goldDraw = Math.floor(goldTotalIdx * p);
    goldCoreGeo.setDrawRange(0, goldDraw);
    goldGlowGeo.setDrawRange(0, goldDraw);
    silverCoreGeo.setDrawRange(0, Math.floor(silverTotalIdx * p));

    if (p > 0.01 && p < 0.99) {
      ribbonComet.position.copy(goldCurve.getPointAt(p));
      ribbonComet.material.opacity = 0.95;
    } else {
      ribbonComet.material.opacity = 0;
    }

    updateDustGroup(goldDust, p, elapsed);
    updateDustGroup(silverDust, p, elapsed);

    starMat.emissiveIntensity = 0.55 + p * 0.95;
    const starPulse = reducedMotion ? 1 : (0.95 + 0.07 * Math.sin(elapsed * 2.6));
    const starHoverScale = hoveredTarget?.userData.type === 'star' && state.phase === 'unlit' ? 1.18 : 1;
    starGroup.scale.setScalar(starPulse * starHoverScale);
    if (!reducedMotion) starMesh.rotation.y = elapsed * 0.65;
    starHalo.material.opacity = state.phase === 'unlit' ? 0.58 + 0.2 * Math.sin(elapsed * 3) : 0.92;

    decoBaubles.forEach((orb, idx) => {
      orb.material.emissiveIntensity = 0.08 + p * (0.42 + 0.1 * Math.sin(elapsed * 2 + idx));
    });

    sparkleMat.opacity = p * 0.72;
    if (!reducedMotion && p > 0.05) {
      const spArr = sparkleGeo.attributes.position.array;
      for (let i = 0; i < SPARKLE_COUNT; i++) {
        const m = sparkleMeta[i];
        const a = m.angle + elapsed * m.orbitSpeed;
        spArr[i * 3] = Math.cos(a) * m.baseR;
        spArr[i * 3 + 1] = m.baseY + Math.sin(elapsed * 1.4 + m.phase) * 0.16;
        spArr[i * 3 + 2] = Math.sin(a) * m.baseR;
      }
      sparkleGeo.attributes.position.needsUpdate = true;
    }

    ornamentMeshes.forEach((item) => {
      const litGate = state.phase === 'lit'
        ? 1
        : Math.max(0, Math.min(1, (p - item.hRatio * 0.85) / 0.15));
      item.orb.material.emissiveIntensity = 0.14 + litGate * 0.78;
      item.halo.material.opacity = state.phase === 'lit'
        ? (state.viewedMemories.has(item.idx) ? 0.35 : 0.76 + 0.2 * Math.sin(elapsed * 3 + item.idx))
        : 0;

      const targetScale = hoveredTarget?.userData.memoryIdx === item.idx ? 1.26 : 1;
      item.orb.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);
    });

    if (burstMat.opacity > 0.01) {
      const bArr = burstGeo.attributes.position.array;
      for (let i = 0; i < BURST_COUNT; i++) {
        bArr[i * 3] += burstVel[i].vx;
        bArr[i * 3 + 1] += burstVel[i].vy;
        bArr[i * 3 + 2] += burstVel[i].vz;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstMat.opacity = Math.max(0, burstMat.opacity - dt * 0.55);
    }

    if (!reducedMotion) {
      const sArr = snowGeo.attributes.position.array;
      for (let i = 0; i < SNOW_COUNT; i++) {
        sArr[i * 3 + 1] -= snowMeta[i].speed;
        sArr[i * 3] += Math.sin(elapsed * 0.7 + snowMeta[i].phase) * 0.004;
        if (sArr[i * 3 + 1] < -4.5) sArr[i * 3 + 1] = 11.5;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }

    // Santa & Rudolph orbit animation
    if (!reducedMotion) santaAngle += dt * 0.38;
    const gallop = reducedMotion ? 0 : elapsed * 7.5;
    const bounce = reducedMotion ? 0 : Math.abs(Math.sin(gallop)) * 0.075;
    santaRider.group.position.set(
      Math.cos(santaAngle) * SANTA_ORBIT_RADIUS,
      TREE_BASE_Y + 0.14 + bounce,
      Math.sin(santaAngle) * SANTA_ORBIT_RADIUS
    );
    santaRider.group.rotation.y = Math.atan2(-Math.sin(santaAngle), Math.cos(santaAngle));

    const swingA = reducedMotion ? 0 : Math.sin(gallop) * 0.55;
    const swingB = reducedMotion ? 0 : Math.sin(gallop + Math.PI) * 0.55;
    santaRider.legs.fl.rotation.x = swingA;
    santaRider.legs.br.rotation.x = swingA;
    santaRider.legs.fr.rotation.x = swingB;
    santaRider.legs.bl.rotation.x = swingB;

    santaRider.noseMat.emissiveIntensity = 1.05 + p * 0.85 + (reducedMotion ? 0 : 0.2 * Math.sin(elapsed * 5));
    santaRider.noseLight.intensity = 0.4 + p * 0.65;
    trailMat.opacity = 0.35 + p * 0.5;

    const tArr = trailGeo.attributes.position.array;
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const lagAngle = santaAngle - (i / TRAIL_COUNT) * 0.95;
      const spread = (i / TRAIL_COUNT) * 0.18;
      tArr[i * 3] = Math.cos(lagAngle) * (SANTA_ORBIT_RADIUS + Math.sin(i * 1.7) * spread);
      tArr[i * 3 + 1] = TREE_BASE_Y + 0.2 + (i / TRAIL_COUNT) * 0.14 + Math.sin(elapsed * 3 + i) * 0.03;
      tArr[i * 3 + 2] = Math.sin(lagAngle) * (SANTA_ORBIT_RADIUS + Math.cos(i * 1.3) * spread);
    }
    trailGeo.attributes.position.needsUpdate = true;

    composer.render();
  }

  requestAnimationFrame(animate);
  return { triggerBurst };
}
