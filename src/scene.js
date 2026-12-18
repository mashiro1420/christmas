import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const TREE_BASE_Y = -2.45;
const FOLIAGE_START_Y = TREE_BASE_Y + 1.05;
const TREE_HEIGHT = 6.65;
const TREE_TOP_Y = FOLIAGE_START_Y + TREE_HEIGHT;
const TREE_MAX_RADIUS = 2.75;
const SANTA_ORBIT_RADIUS = 3.65;

function getSnowGroundHeight(x, z) {
  const dist = Math.hypot(x, z);
  const centralMound = Math.exp(-(dist * dist) / 14) * 0.22;
  const drift = Math.sin(x * 0.65) * Math.cos(z * 0.65) * 0.045 + Math.sin(x * 1.5 + 0.8) * 0.02;
  return centralMound + drift;
}

function createGroundAlphaTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, '#f0f0f0');
  grad.addColorStop(0.56, '#707070');
  grad.addColorStop(0.88, '#080808');
  grad.addColorStop(1, '#000000');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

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

  group.position.set(x, TREE_BASE_Y + getSnowGroundHeight(x, z) + h * 0.5 + 0.02, z);
  group.rotation.y = rotY;
  treeGroup.add(group);
}

function createSantaSleigh() {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0x9c6638, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf3e7d3, roughness: 0.84 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd8b480, roughness: 0.55 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x22160f, roughness: 0.68 });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xc41e2e,
    emissive: 0x38050a,
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.14
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xd92632,
    emissive: 0x3a0608,
    emissiveIntensity: 0.18,
    roughness: 0.48
  });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x8a1220, roughness: 0.75 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd27d, metalness: 0.8, roughness: 0.22 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.68 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.48 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.12, metalness: 0.2 });
  const catchlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
    roughness: 0.1
  });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf27d84, roughness: 0.7 });

  // --- 1. Classic Curved Crimson & Gold Sleigh (z ~ -0.90..-0.08) ---
  const sleighGroup = new THREE.Group();
  group.add(sleighGroup);

  const sideShape = new THREE.Shape();
  sideShape.moveTo(-0.82, 0.16);
  sideShape.lineTo(-0.14, 0.16);
  sideShape.quadraticCurveTo(-0.06, 0.22, -0.07, 0.38);
  sideShape.quadraticCurveTo(-0.09, 0.44, -0.14, 0.42);
  sideShape.quadraticCurveTo(-0.28, 0.31, -0.46, 0.33);
  sideShape.quadraticCurveTo(-0.66, 0.44, -0.80, 0.62);
  sideShape.quadraticCurveTo(-0.89, 0.62, -0.89, 0.52);
  sideShape.lineTo(-0.82, 0.16);

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2
  });

  [-1, 1].forEach((side) => {
    const xPos = side * 0.22;

    // Curved metallic gold runner with curled front tip
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xPos, 0.07, -0.92),
      new THREE.Vector3(xPos, 0.02, -0.72),
      new THREE.Vector3(xPos, 0.02, -0.16),
      new THREE.Vector3(xPos, 0.11, 0.01),
      new THREE.Vector3(xPos, 0.21, -0.04),
      new THREE.Vector3(xPos, 0.18, -0.10)
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 32, 0.018, 10, false), goldMat);
    runner.castShadow = true;
    sleighGroup.add(runner);

    // Vertical gold struts
    [-0.68, -0.22].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.17, 8), goldMat);
      strut.position.set(xPos, 0.105, sz);
      sleighGroup.add(strut);
    });

    // Sculpted crimson side panel (rotation.y = -PI/2 maps shapeX -> +Z)
    const panel = new THREE.Mesh(sideGeo, redMat);
    panel.rotation.y = -Math.PI / 2;
    panel.position.set(xPos + (side > 0 ? 0.016 : -0.016), 0, 0);
    panel.castShadow = true;
    sleighGroup.add(panel);

    // Gold top trim along sleigh side
    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xPos, 0.56, -0.87),
      new THREE.Vector3(xPos, 0.61, -0.78),
      new THREE.Vector3(xPos, 0.34, -0.46),
      new THREE.Vector3(xPos, 0.42, -0.13)
    ]);
    sleighGroup.add(new THREE.Mesh(new THREE.TubeGeometry(trimCurve, 24, 0.012, 8, false), goldMat));
  });

  // Runner crossbars
  [-0.68, -0.22].forEach((sz) => {
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 8), goldMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 0.075, sz);
    sleighGroup.add(crossbar);
  });

  // Sleigh floor, backrest, dashboard & cushioned seat
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.70), redMat);
  floor.position.set(0, 0.175, -0.48);
  floor.receiveShadow = true;
  sleighGroup.add(floor);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.036), redMat);
  backrest.position.set(0, 0.39, -0.81);
  backrest.rotation.x = -0.22;
  backrest.castShadow = true;
  sleighGroup.add(backrest);

  const dashboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.036), redMat);
  dashboard.position.set(0, 0.29, -0.11);
  dashboard.rotation.x = 0.2;
  dashboard.castShadow = true;
  sleighGroup.add(dashboard);

  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.08, 0.28), cushionMat);
  benchSeat.position.set(0, 0.23, -0.34);
  sleighGroup.add(benchSeat);

  // Burlap gift sack + 3 tiny wrapped mini-gifts behind Santa
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.9 })
  );
  sack.scale.set(1.05, 1.18, 0.95);
  sack.position.set(-0.07, 0.35, -0.64);
  sack.castShadow = true;
  sleighGroup.add(sack);

  function addMiniGift(x, y, z, size, boxCol, ribCol, rotY) {
    const g = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.45 });
    const rMat = new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.28, metalness: 0.5 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.85, size), bMat));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(size + 0.008, size * 0.87, size * 0.22), rMat));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(size * 0.22, size * 0.87, size + 0.008), rMat));
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    sleighGroup.add(g);
  }
  addMiniGift(0.10, 0.26, -0.59, 0.11, 0x1b7a52, 0xffd27d, 0.3);
  addMiniGift(0.11, 0.35, -0.64, 0.085, 0x244c8f, 0xffd27d, -0.4);
  addMiniGift(-0.01, 0.245, -0.53, 0.095, 0xe6b84c, 0xc41e2e, 0.55);

  // Tiny glowing golden sleigh lantern on front-right post
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.12, 8), goldMat);
  lanternPost.position.set(0.22, 0.46, -0.13);
  sleighGroup.add(lanternPost);

  const lanternCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffd27d,
      emissiveIntensity: 1.4,
      roughness: 0.2
    })
  );
  lanternCore.position.set(0.22, 0.53, -0.13);
  sleighGroup.add(lanternCore);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.035, 8), goldMat);
  lanternCap.position.set(0.22, 0.56, -0.13);
  sleighGroup.add(lanternCap);

  const sleighLight = new THREE.PointLight(0xffcf7a, 0.45, 2.4, 1.8);
  sleighLight.position.set(0.18, 0.68, -0.18);
  sleighGroup.add(sleighLight);

  // --- 2. Expressive Santa Seated INSIDE the Sleigh ---
  const santaGroup = new THREE.Group();
  santaGroup.position.set(0, 0.26, -0.33);
  sleighGroup.add(santaGroup);

  const lap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.155, 0.12, 14), coatMat);
  lap.position.y = 0.05;
  santaGroup.add(lap);

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.16, 0.26, 16), coatMat);
  coat.position.y = 0.16;
  coat.castShadow = true;
  santaGroup.add(coat);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.144, 0.148, 0.045, 16), beltMat);
  belt.position.y = 0.13;
  santaGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.05, 0.02), goldMat);
  buckle.position.set(0, 0.13, 0.146);
  santaGroup.add(buckle);

  const furHem = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.024, 10, 18), whiteMat);
  furHem.rotation.x = Math.PI / 2;
  furHem.position.y = 0.03;
  santaGroup.add(furHem);

  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.022, 10, 18), whiteMat);
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.y = 0.28;
  santaGroup.add(furCollar);

  const santaHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 18), skinMat);
  santaHead.position.y = 0.37;
  santaHead.castShadow = true;
  santaGroup.add(santaHead);

  // Expressive eyes, catchlights, rosy cheeks, cute nose
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), eyeMat);
    eye.position.set(side * 0.036, 0.392, 0.092);
    santaGroup.add(eye);

    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), catchlightMat);
    dot.position.set(side * 0.032, 0.398, 0.104);
    santaGroup.add(dot);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), cheekMat);
    cheek.scale.set(1.1, 0.85, 0.7);
    cheek.position.set(side * 0.06, 0.355, 0.078);
    santaGroup.add(cheek);

    // Sculpted 2-part mustache
    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), whiteMat);
    stache.scale.set(1.5, 0.75, 0.85);
    stache.position.set(side * 0.026, 0.342, 0.096);
    stache.rotation.z = side * 0.25;
    santaGroup.add(stache);
  });

  const santaNose = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xf09080, roughness: 0.6 })
  );
  santaNose.position.set(0, 0.368, 0.106);
  santaGroup.add(santaNose);

  // Multi-puff fluffy white beard cluster
  [
    [0, 0.305, 0.078, 0.056],
    [-0.044, 0.315, 0.068, 0.044],
    [0.044, 0.315, 0.068, 0.044],
    [0, 0.265, 0.074, 0.048],
    [0, 0.24, 0.058, 0.038]
  ].forEach(([bx, by, bz, br]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 12), whiteMat);
    puff.position.set(bx, by, bz);
    santaGroup.add(puff);
  });

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.028, 10, 18), whiteMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 0.44;
  santaGroup.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.102, 0.23, 14), coatMat);
  hatCone.position.set(0, 0.53, -0.03);
  hatCone.rotation.x = -0.3;
  santaGroup.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), whiteMat);
  pom.position.set(0, 0.63, -0.08);
  santaGroup.add(pom);

  // Arms with fur cuffs & mittens holding reins
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.2, 10), coatMat);
    arm.position.set(side * 0.13, 0.21, 0.09);
    arm.rotation.x = 1.05;
    arm.rotation.z = -side * 0.2;
    santaGroup.add(arm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.013, 8, 12), whiteMat);
    cuff.position.set(side * 0.115, 0.195, 0.17);
    cuff.rotation.x = 1.05;
    santaGroup.add(cuff);

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), coatMat);
    mitten.position.set(side * 0.11, 0.19, 0.2);
    santaGroup.add(mitten);
  });

  // --- 3. Graceful Rudolph Pulling in Front (z ~ +0.44..+1.15) ---
  const rudolphGroup = new THREE.Group();
  group.add(rudolphGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.48, 18), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.38, 0.7);
  torso.castShadow = true;
  rudolphGroup.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), furMat);
  chest.position.set(0, 0.38, 0.92);
  chest.castShadow = true;
  rudolphGroup.add(chest);

  const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), creamMat);
  chestFluff.scale.set(0.95, 1.08, 0.85);
  chestFluff.position.set(0, 0.37, 0.98);
  rudolphGroup.add(chestFluff);

  const bellyFluff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), creamMat);
  bellyFluff.scale.set(0.88, 0.7, 1.8);
  bellyFluff.position.set(0, 0.28, 0.7);
  rudolphGroup.add(bellyFluff);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16), furMat);
  rump.position.set(0, 0.38, 0.48);
  rump.castShadow = true;
  rudolphGroup.add(rump);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), creamMat);
  tail.position.set(0, 0.45, 0.34);
  rudolphGroup.add(tail);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.3, 16), furMat);
  neck.position.set(0, 0.54, 0.98);
  neck.rotation.x = 0.35;
  neck.castShadow = true;
  rudolphGroup.add(neck);

  // Festive red/gold harness collar + tiny jingle bells
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.022, 10, 20), redMat);
  collar.position.set(0, 0.49, 0.96);
  collar.rotation.x = Math.PI / 2 + 0.35;
  rudolphGroup.add(collar);

  const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.008, 8, 20), goldMat);
  collarGold.position.set(0, 0.49, 0.96);
  collarGold.rotation.x = Math.PI / 2 + 0.35;
  rudolphGroup.add(collarGold);

  [
    [0, 0.41, 1.07],
    [-0.08, 0.44, 1.04],
    [0.08, 0.44, 1.04]
  ].forEach(([bx, by, bz]) => {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), goldMat);
    bell.position.set(bx, by, bz);
    rudolphGroup.add(bell);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.128, 18, 18), furMat);
  head.position.set(0, 0.69, 1.08);
  head.castShadow = true;
  rudolphGroup.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 16), furMat);
  snout.scale.set(0.92, 0.82, 1.22);
  snout.position.set(0, 0.66, 1.19);
  rudolphGroup.add(snout);

  const noseMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3c,
    emissive: 0xff1e33,
    emissiveIntensity: 1.0,
    roughness: 0.24
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 14), noseMat);
  nose.position.set(0, 0.67, 1.285);
  rudolphGroup.add(nose);

  const noseLight = new THREE.PointLight(0xff3344, 0.22, 0.95, 2.2);
  noseLight.position.set(0, 0.68, 1.32);
  rudolphGroup.add(noseLight);

  // Rudolph glossy dark eyes with white catchlights, ears, and connected parent-child antlers
  [-1, 1].forEach((side) => {
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), eyeMat);
    rEye.position.set(side * 0.072, 0.72, 1.17);
    rudolphGroup.add(rEye);

    const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), catchlightMat);
    rDot.position.set(side * 0.078, 0.727, 1.182);
    rudolphGroup.add(rDot);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.1, 10), furMat);
    ear.position.set(side * 0.105, 0.76, 1.04);
    ear.rotation.z = -side * 0.78;
    rudolphGroup.add(ear);

    // Nested antler hierarchy: every branch & tine originates inside its parent stem
    const antlerRoot = new THREE.Group();
    antlerRoot.position.set(side * 0.055, 0.78, 1.05);
    antlerRoot.rotation.set(-0.14, 0, -side * 0.32);
    rudolphGroup.add(antlerRoot);

    const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.02, 0.24, 10), antlerMat);
    mainStem.position.y = 0.11;
    antlerRoot.add(mainStem);

    const branch1Pivot = new THREE.Group();
    branch1Pivot.position.set(0, 0.08, 0);
    branch1Pivot.rotation.set(0.35, 0, side * 0.52);
    antlerRoot.add(branch1Pivot);
    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.11, 8), antlerMat);
    tine1.position.y = 0.05;
    branch1Pivot.add(tine1);

    const branch2Pivot = new THREE.Group();
    branch2Pivot.position.set(0, 0.17, 0);
    branch2Pivot.rotation.set(-0.25, 0, -side * 0.45);
    antlerRoot.add(branch2Pivot);
    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.1, 8), antlerMat);
    tine2.position.y = 0.045;
    branch2Pivot.add(tine2);
  });

  function makeLeg(x, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.29, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.24, 10), furMat);
    leg.position.y = -0.12;
    leg.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.05, 10), hoofMat);
    hoof.position.y = -0.25;
    pivot.add(leg, hoof);
    rudolphGroup.add(pivot);
    return pivot;
  }

  const legs = {
    fl: makeLeg(0.095, 0.88),
    fr: makeLeg(-0.095, 0.88),
    bl: makeLeg(0.095, 0.5),
    br: makeLeg(-0.095, 0.5)
  };

  // Curved golden reins (Santa's mittens -> Rudolph's collar) & harness shafts (sleigh -> collar)
  [-1, 1].forEach((side) => {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.45, -0.13),
      new THREE.Vector3(side * 0.1, 0.38, 0.22),
      new THREE.Vector3(side * 0.09, 0.44, 0.64),
      new THREE.Vector3(side * 0.09, 0.51, 0.96)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 24, 0.007, 6, false), goldMat));

    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, 0.22, -0.1),
      new THREE.Vector3(side * 0.2, 0.3, 0.32),
      new THREE.Vector3(side * 0.16, 0.41, 0.72),
      new THREE.Vector3(side * 0.11, 0.48, 0.96)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 24, 0.011, 8, false), goldMat));
  });

  group.scale.setScalar(1.18);
  return { group, rudolphGroup, legs, noseMat, noseLight };
}

function createSpiralCurve(turns, angleOffset, radiusMult, radiusPad) {
  const pts = [];
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (FOLIAGE_START_Y + 0.28) + t * (TREE_HEIGHT - 0.18);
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
  scene.fog = new THREE.FogExp2(0x041319, 0.028);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  let camDistance = window.innerWidth < 600 ? 18.8 : 16.2;
  const minDistance = 7.8;
  const maxDistance = 24;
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
    0.48,
    0.48,
    0.68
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
  const treeGroup = new THREE.Group();
  treeGroup.position.y = -0.05;
  scene.add(treeGroup);
  treeWarmLights.forEach((l) => treeGroup.add(l));

  const particleTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.45)');
  const haloTex = createGlowTexture('rgba(255,230,160,0.9)', 'rgba(245,166,35,0.25)');
  const iceHaloTex = createGlowTexture('rgba(205,248,255,0.85)', 'rgba(110,225,220,0.22)');

  // Gently Undulating Snow Ground (fades seamlessly into FogExp2)
  const snowGeoGround = new THREE.CircleGeometry(18, 96);
  snowGeoGround.rotateX(-Math.PI / 2);
  const groundPos = snowGeoGround.attributes.position;
  for (let i = 0; i < groundPos.count; i++) {
    const vx = groundPos.getX(i);
    const vz = groundPos.getZ(i);
    groundPos.setY(i, getSnowGroundHeight(vx, vz));
  }
  snowGeoGround.computeVertexNormals();
  const snowGroundMesh = new THREE.Mesh(
    snowGeoGround,
    new THREE.MeshStandardMaterial({
      color: 0xcfe4ee,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      alphaMap: createGroundAlphaTexture()
    })
  );
  snowGroundMesh.position.y = TREE_BASE_Y;
  snowGroundMesh.receiveShadow = true;
  treeGroup.add(snowGroundMesh);

  // Subtle Sparkling Ground Snow Particles
  const GROUND_SNOW_COUNT = 600;
  const gSnowPos = new Float32Array(GROUND_SNOW_COUNT * 3);
  const gSnowCol = new Float32Array(GROUND_SNOW_COUNT * 3);
  const gSnowMeta = [];
  for (let i = 0; i < GROUND_SNOW_COUNT; i++) {
    const r = 0.6 + Math.pow(Math.random(), 0.7) * 11.2;
    const angle = Math.random() * Math.PI * 2;
    const gx = Math.cos(angle) * r;
    const gz = Math.sin(angle) * r;
    gSnowPos[i * 3] = gx;
    gSnowPos[i * 3 + 1] = TREE_BASE_Y + getSnowGroundHeight(gx, gz) + 0.035;
    gSnowPos[i * 3 + 2] = gz;
    const fade = Math.max(0.15, 1 - r / 12.2);
    const warm = Math.random() < 0.2;
    gSnowMeta.push({
      baseR: (warm ? 1.0 : 0.78) * fade,
      baseG: (warm ? 0.92 : 0.92) * fade,
      baseB: (warm ? 0.72 : 1.0) * fade,
      phase: Math.random() * Math.PI * 2,
      speed: 1.4 + Math.random() * 2.2
    });
  }
  const gSnowGeo = new THREE.BufferGeometry();
  gSnowGeo.setAttribute('position', new THREE.BufferAttribute(gSnowPos, 3));
  gSnowGeo.setAttribute('color', new THREE.BufferAttribute(gSnowCol, 3));
  treeGroup.add(new THREE.Points(gSnowGeo, new THREE.PointsMaterial({
    size: 0.11,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })));

  // Wooden Trunk
  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.44, 1.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.95, metalness: 0.02 })
  );
  trunkMesh.position.y = TREE_BASE_Y + 0.72;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  treeGroup.add(trunkMesh);

  // 8 Sculpted Pine Tiers
  const TIER_COUNT = 8;
  const tierColors = [0x0e3f2d, 0x114b36, 0x15573f, 0x196449, 0x1e7355, 0x248363, 0x2c9474, 0x38a688];
  const tierEmissives = [0x062419, 0x082c1f, 0x0a3425, 0x0d3e2d, 0x104936, 0x145540, 0x19634c, 0x22755d];
  const pineTiers = [];

  for (let t = 0; t < TIER_COUNT; t++) {
    const frac = t / (TIER_COUNT - 1);
    const radius = TREE_MAX_RADIUS * (1 - frac * 0.78);
    const height = 1.68 - frac * 0.48;
    const tierGeo = new THREE.ConeGeometry(radius, height, 40, 8);
    const pos = tierGeo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      if (Math.hypot(vx, vz) > 0.08) {
        const angle = Math.atan2(vz, vx);
        const boughWave = Math.sin(angle * 8 + t * 1.15) * 0.65 + Math.cos(angle * 13 - t * 0.7) * 0.35;
        const lowerMask = Math.max(0, (height * 0.5 - vy) / height);
        const scaleXZ = 1 + boughWave * 0.085 * lowerMask;
        const droopY = -0.065 * lowerMask * (0.5 + 0.5 * boughWave);
        pos.setXYZ(i, vx * scaleXZ, vy + droopY, vz * scaleXZ);
      }
    }
    tierGeo.computeVertexNormals();

    const tierMesh = new THREE.Mesh(
      tierGeo,
      new THREE.MeshStandardMaterial({
        color: tierColors[t],
        emissive: tierEmissives[t],
        emissiveIntensity: 0.02,
        roughness: 0.84,
        metalness: 0.04,
        flatShading: false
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
    color: 0x7ce0d8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  upperBloomSprite.position.set(0, FOLIAGE_START_Y + TREE_HEIGHT * 0.72, 0);
  upperBloomSprite.scale.set(2.8, 3.2, 1);
  treeGroup.add(upperBloomSprite);

  const midBloomSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: iceHaloTex,
    color: 0x4cc4a4,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  midBloomSprite.position.set(0, FOLIAGE_START_Y + TREE_HEIGHT * 0.42, 0);
  midBloomSprite.scale.set(3.8, 3.2, 1);
  treeGroup.add(midBloomSprite);

  // Frosted Stardust Surface Coat
  const FROST_COUNT = 2200;
  const frostPos = new Float32Array(FROST_COUNT * 3);
  const frostCol = new Float32Array(FROST_COUNT * 3);
  const frostMeta = [];
  const colFrostLow = new THREE.Color(0x229e74);
  const colFrostMid = new THREE.Color(0x4bc4a8);
  const colFrostTop = new THREE.Color(0x9be8dc);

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
    size: 0.11,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })));

  // Warm Golden LED Fairy Lights Hugging the Boughs
  const FAIRY_COUNT = 440;
  const fairyPos = new Float32Array(FAIRY_COUNT * 3);
  const fairyCol = new Float32Array(FAIRY_COUNT * 3);
  const fairyMeta = [];
  const fairyPalette = [
    new THREE.Color(0xffcf6e),
    new THREE.Color(0xffb347),
    new THREE.Color(0xffe7a8)
  ];
  for (let i = 0; i < FAIRY_COUNT; i++) {
    const hRatio = Math.pow(Math.random(), 0.78) * 0.94;
    const y = FOLIAGE_START_Y + hRatio * (TREE_HEIGHT - 0.25);
    const r = treeOuterRadiusAt(hRatio) * (0.96 + Math.random() * 0.07);
    const angle = Math.random() * Math.PI * 2;
    fairyPos[i * 3] = Math.cos(angle) * r;
    fairyPos[i * 3 + 1] = y;
    fairyPos[i * 3 + 2] = Math.sin(angle) * r;
    fairyMeta.push({
      hRatio,
      litColor: fairyPalette[i % fairyPalette.length],
      phase: Math.random() * Math.PI * 2,
      speed: 2.0 + Math.random() * 3.0
    });
  }
  const fairyGeo = new THREE.BufferGeometry();
  fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPos, 3));
  fairyGeo.setAttribute('color', new THREE.BufferAttribute(fairyCol, 3));
  treeGroup.add(new THREE.Points(fairyGeo, new THREE.PointsMaterial({
    size: 0.16,
    map: particleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })));

  // Gift Boxes under tree (placed at radius 2.57-2.76, clear of bottom tier & inside Santa orbit)
  createGiftBox(treeGroup, 0.76, 0.56, 0.68, 0xb82538, 0xffd27d, 1.85, 1.8, 0.4);
  createGiftBox(treeGroup, 0.58, 0.46, 0.58, 0xd4a24c, 0xb82538, -2.05, 1.55, -0.35);
  createGiftBox(treeGroup, 0.66, 0.52, 0.54, 0x1a6b48, 0xf2e4c9, 2.35, -1.15, 0.85);
  createGiftBox(treeGroup, 0.52, 0.4, 0.52, 0xf0e6d2, 0xb82538, -2.25, -1.35, -0.6);
  createGiftBox(treeGroup, 0.46, 0.62, 0.46, 0x1e3a6d, 0xffd27d, 0.2, 2.75, 0.15);

  // Decorative Glossy Baubles (skip any too close to interactive memory ornaments)
  const memoryPositions = config.memories.map((mem) => {
    const hRatio = mem.treeHeightRatio;
    const y = FOLIAGE_START_Y + hRatio * (TREE_HEIGHT - 0.6);
    const r = treeOuterRadiusAt(hRatio) * 1.06;
    return new THREE.Vector3(Math.cos(mem.treeAngleRad) * r, y, Math.sin(mem.treeAngleRad) * r);
  });

  const decoBaubles = [];
  const baublePalette = [0xd93848, 0xffd27d, 0xd93848, 0xf5a623];
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe8c168, metalness: 0.85, roughness: 0.2 });

  for (let i = 0; i < 20; i++) {
    const hRatio = 0.1 + (i / 20) * 0.78;
    const y = FOLIAGE_START_Y + hRatio * (TREE_HEIGHT - 0.45);
    const r = treeOuterRadiusAt(hRatio) * 0.99;
    const angle = i * 2.39996;
    const pos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    if (memoryPositions.some((mp) => mp.distanceTo(pos) < 0.55)) continue;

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
    orb.position.copy(pos);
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
  treeGroup.add(new THREE.Points(burstGeo, burstMat));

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

  // Santa & Sleigh Pulled by Rudolph around the Tree Base
  let santaAngle = 0.95;
  const santaSleigh = createSantaSleigh();
  treeGroup.add(santaSleigh.group);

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
      mesh.material.emissiveIntensity = 0.02 + tierGate * (0.1 + frac * 0.08);
    });

    upperBloomSprite.material.opacity = p * (0.09 + 0.02 * Math.sin(elapsed * 2.0));
    midBloomSprite.material.opacity = p * 0.07;

    const gColArr = gSnowGeo.attributes.color.array;
    for (let i = 0; i < GROUND_SNOW_COUNT; i++) {
      const m = gSnowMeta[i];
      const twinkle = reducedMotion ? 0.75 : (0.45 + 0.55 * Math.sin(elapsed * m.speed + m.phase));
      const boost = 0.55 + p * 0.45;
      gColArr[i * 3] = m.baseR * twinkle * boost;
      gColArr[i * 3 + 1] = m.baseG * twinkle * boost;
      gColArr[i * 3 + 2] = m.baseB * twinkle * boost;
    }
    gSnowGeo.attributes.color.needsUpdate = true;

    const fyColArr = fairyGeo.attributes.color.array;
    for (let i = 0; i < FAIRY_COUNT; i++) {
      const m = fairyMeta[i];
      const gate = Math.max(0, Math.min(1, (p - m.hRatio * 0.85) / 0.15));
      const twinkle = reducedMotion ? 0.9 : (0.62 + 0.38 * Math.sin(elapsed * m.speed + m.phase));
      fyColArr[i * 3] = m.litColor.r * twinkle * gate;
      fyColArr[i * 3 + 1] = m.litColor.g * twinkle * gate;
      fyColArr[i * 3 + 2] = m.litColor.b * twinkle * gate;
    }
    fairyGeo.attributes.color.needsUpdate = true;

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
    const faceCamYaw = Math.atan2(camera.position.x, camera.position.z);
    starMesh.rotation.y = faceCamYaw + (reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.18);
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

    // Santa & Rudolph sleigh orbit animation
    if (!reducedMotion) santaAngle += dt * 0.38;
    const gallop = reducedMotion ? 0 : elapsed * 7.5;
    const prance = reducedMotion ? 0 : Math.abs(Math.sin(gallop)) * 0.055;
    const sx = Math.cos(santaAngle) * SANTA_ORBIT_RADIUS;
    const sz = Math.sin(santaAngle) * SANTA_ORBIT_RADIUS;
    santaSleigh.group.position.set(sx, TREE_BASE_Y + getSnowGroundHeight(sx, sz) + 0.02, sz);
    santaSleigh.group.rotation.y = Math.atan2(-Math.sin(santaAngle), Math.cos(santaAngle));
    santaSleigh.rudolphGroup.position.y = prance;

    const swingA = reducedMotion ? 0 : Math.sin(gallop) * 0.55;
    const swingB = reducedMotion ? 0 : Math.sin(gallop + Math.PI) * 0.55;
    santaSleigh.legs.fl.rotation.x = swingA;
    santaSleigh.legs.br.rotation.x = swingA;
    santaSleigh.legs.fr.rotation.x = swingB;
    santaSleigh.legs.bl.rotation.x = swingB;

    santaSleigh.noseMat.emissiveIntensity = 0.85 + p * 0.45 + (reducedMotion ? 0 : 0.15 * Math.sin(elapsed * 5));
    santaSleigh.noseLight.intensity = 0.18 + p * 0.22;
    trailMat.opacity = 0.35 + p * 0.5;

    const tArr = trailGeo.attributes.position.array;
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const lagAngle = santaAngle - 0.24 - (i / TRAIL_COUNT) * 0.85;
      const spread = (i / TRAIL_COUNT) * 0.18;
      const tx = Math.cos(lagAngle) * (SANTA_ORBIT_RADIUS + Math.sin(i * 1.7) * spread);
      const tz = Math.sin(lagAngle) * (SANTA_ORBIT_RADIUS + Math.cos(i * 1.3) * spread);
      tArr[i * 3] = tx;
      tArr[i * 3 + 1] = TREE_BASE_Y + getSnowGroundHeight(tx, tz) + 0.12 + (i / TRAIL_COUNT) * 0.1 + Math.sin(elapsed * 3 + i) * 0.025;
      tArr[i * 3 + 2] = tz;
    }
    trailGeo.attributes.position.needsUpdate = true;

    composer.render();
  }

  requestAnimationFrame(animate);
  return { triggerBurst };
}
