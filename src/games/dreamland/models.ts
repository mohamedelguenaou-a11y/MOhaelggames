import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DreamTextures } from "./textures";

const _lookTmp = new THREE.Vector3();
const _gltfLoader = new GLTFLoader();

/**
 * Optional GLB/GLTF skeletal model loader hook for importing external rigged characters.
 * Returns null safely on error so standalone procedural rigs always run with zero 404 breakage.
 */
export async function loadExternalCharacterGLB(
  url: string
): Promise<{ root: THREE.Group; mixer: THREE.AnimationMixer | null; clips: THREE.AnimationClip[] } | null> {
  try {
    const gltf = await _gltfLoader.loadAsync(url);
    const root = gltf.scene;
    enableShadows(root);
    const mixer = gltf.animations.length > 0 ? new THREE.AnimationMixer(root) : null;
    return { root, mixer, clips: gltf.animations };
  } catch {
    return null;
  }
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
}

/**
 * Creates a smooth organic LatheGeometry limb or torso profile from normalized radii.
 * y goes from yMin (0) to yMax (height). Always computes smooth vertex normals.
 */
function buildOrganicLathe(
  radii: [number, number][],
  radialSegments = 20
): THREE.LatheGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(Math.max(0.004, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpted organic skull with brow ridge, sunken eye sockets,
 * prominent cheekbones, hollowed cheeks, subtle cranial asymmetry, and tapered jaw.
 */
function buildSculptedSkullGeo(
  rx: number,
  ry: number,
  rz: number,
  eyeSep: number,
  eyeY: number,
  hollowCheeks = 0.22,
  browStrength = 0.16,
  seed = 1
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 32, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Taper cranium slightly narrower at temples & narrow mandible chin
    if (y < -0.1) {
      const chinT = Math.min(1, (-y - 0.1) / 0.9);
      x *= 1 - chinT * 0.28;
      z *= 1 - chinT * 0.12;
      if (z > 0.2) z += (1 - chinT) * 0.14;
    } else if (y > 0.35) {
      const domeT = (y - 0.35) / 0.65;
      x *= 1 - domeT * 0.08;
      z *= 1 + domeT * 0.04;
    }

    // Sunken deep eye sockets in front (+Z)
    if (z > 0.18) {
      const dL = Math.hypot(x + eyeSep, y - eyeY);
      const dR = Math.hypot(x - eyeSep, y - eyeY);
      const socketD = Math.min(dL, dR);
      if (socketD < 0.36) {
        const carve = Math.pow(1 - socketD / 0.36, 1.8) * 0.42;
        z -= carve;
      }

      // Prominent brow ridge just above sockets
      const browBand = Math.exp(-Math.pow((y - (eyeY + 0.28)) / 0.14, 2));
      const browX = Math.exp(-Math.pow(x / 0.72, 2));
      z += browBand * browX * browStrength;

      // Zygomatic cheekbones
      const cheekL = Math.hypot(x + 0.56, y - (eyeY - 0.26));
      const cheekR = Math.hypot(x - 0.56, y - (eyeY - 0.26));
      const cheek = Math.max(
        cheekL < 0.34 ? Math.pow(1 - cheekL / 0.34, 2) : 0,
        cheekR < 0.34 ? Math.pow(1 - cheekR / 0.34, 2) : 0
      );
      z += cheek * 0.18;
      x += Math.sign(x) * cheek * 0.12;

      // Hollowed gaunt cheeks beneath zygomatic arch
      const holL = Math.hypot(x + 0.48, y - (eyeY - 0.52));
      const holR = Math.hypot(x - 0.48, y - (eyeY - 0.52));
      const hol = Math.max(
        holL < 0.32 ? Math.pow(1 - holL / 0.32, 1.6) : 0,
        holR < 0.32 ? Math.pow(1 - holR / 0.32, 1.6) : 0
      );
      z -= hol * hollowCheeks;
      x -= Math.sign(x) * hol * hollowCheeks * 0.6;
    }

    // Subtle organic asymmetry so the monster face feels handcrafted, never sterile
    const asym = Math.sin(x * 3.1 + y * 2.7 + seed) * 0.022;
    x += asym;
    y += Math.cos(z * 2.9 + seed) * 0.015;

    pos.setXYZ(i, x * rx, y * ry, z * rz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Multi-layer AAA horror eyeball pair:
 * - Dark recessed orbital socket creases
 * - Veined sclera + fibrous radial iris texture
 * - Glossy wet clearcoat cornea shell (ior: 1.48)
 * - Articulated blinking upper & lower eyelids
 */
function buildRealisticEyePair(
  xOffset: number,
  y: number,
  z: number,
  radius: number,
  irisTex: THREE.CanvasTexture,
  skinMat: THREE.Material,
  emissiveHex: number,
  emissiveInt: number
): THREE.Group {
  const g = new THREE.Group();
  const socketMat = new THREE.MeshStandardMaterial({
    color: 0x0a0608,
    roughness: 0.94,
    metalness: 0.04,
  });

  // Inner bloodshot iris/sclera sphere
  const eyeBallMat = new THREE.MeshStandardMaterial({
    map: irisTex,
    emissive: emissiveHex,
    emissiveMap: irisTex,
    emissiveIntensity: emissiveInt,
    roughness: 0.14,
    metalness: 0.05,
  });

  // Glossy wet cornea outer shell
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.18,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.48,
    depthWrite: false,
  });

  ([-1, 1] as const).forEach((side) => {
    const label = side === -1 ? "l" : "r";
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * xOffset, y, z);

    // Sunken fleshy/bruised socket rim
    const socket = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.18, radius * 0.28, 12, 24),
      socketMat
    );
    socket.position.z = -radius * 0.18;
    socket.scale.set(1.12, 0.96, 1.0);

    // Rotating eyeball pivot for real-time 3D tracking
    const eyePivot = new THREE.Group();
    eyePivot.name = `eye_${label}`;
    // Rotate sphere UV so front iris center points strictly toward +Z
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 18), eyeBallMat);
    ball.rotation.y = -Math.PI / 2;

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.045, 20, 16), corneaMat);
    eyePivot.add(ball, cornea);

    // Upper & lower articulated eyelids for natural/creepy blinking
    const lidGeo = new THREE.SphereGeometry(
      radius * 1.13,
      18,
      10,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.44
    );
    const upperLid = new THREE.Mesh(lidGeo, skinMat);
    upperLid.name = `eyelid_u_${label}`;
    upperLid.rotation.x = -0.58; // open resting position

    const lowerLid = new THREE.Mesh(lidGeo, skinMat);
    lowerLid.name = `eyelid_d_${label}`;
    lowerLid.rotation.z = Math.PI;
    lowerLid.rotation.x = 0.62;

    eyeRoot.add(socket, eyePivot, upperLid, lowerLid);
    g.add(eyeRoot);
  });

  return g;
}

/**
 * Curved anatomical jaw with wet dark gum arches, individually sculpted
 * yellowed crooked teeth + elongated canines, dark recessed throat, and tongue.
 */
function buildRealisticJaw(
  width: number,
  height: number,
  depth: number,
  jawMat: THREE.Material,
  toothCount: number,
  isUpper = false,
  toothScale = 1.0,
  fangHex = 0xd8ccb2
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = isUpper ? "upper_jaw" : "jaw";

  const gumMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b0f14,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });
  const throatMat = new THREE.MeshStandardMaterial({
    color: 0x0c0305,
    roughness: 0.92,
  });
  const toothMat = new THREE.MeshPhysicalMaterial({
    color: fangHex,
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });

  // Curved gum arch
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-width * 0.52, 0, -depth * 0.08),
    new THREE.Vector3(-width * 0.34, 0, depth * 0.56),
    new THREE.Vector3(0, 0, depth * 0.72),
    new THREE.Vector3(width * 0.34, 0, depth * 0.56),
    new THREE.Vector3(width * 0.52, 0, -depth * 0.08),
  ]);
  const gumTube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 18, height * 0.36, 10, false),
    gumMat
  );
  grp.add(gumTube);

  if (!isUpper) {
    // Anatomical lower mandible shell curving forward
    const chinShell = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, height * 0.56, 10, false),
      jawMat
    );
    chinShell.position.set(0, -height * 0.52, 0.02);
    grp.add(chinShell);

    // Wet tongue + dark mouth floor
    const tongue = new THREE.Mesh(
      new THREE.SphereGeometry(width * 0.28, 12, 10),
      gumMat
    );
    tongue.scale.set(0.85, 0.32, 1.45);
    tongue.position.set(0, -height * 0.08, depth * 0.28);
    grp.add(tongue);

    const cavity = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.85, height * 0.7, depth * 0.58),
      throatMat
    );
    cavity.position.set(0, 0.02, depth * 0.18);
    grp.add(cavity);
  }

  // Individual sculpted slightly crooked teeth & sharp canine fangs along the arch
  for (let i = 0; i < toothCount; i++) {
    const t = toothCount === 1 ? 0.5 : i / (toothCount - 1);
    const pt = curve.getPoint(0.08 + t * 0.84);
    const isCanine = i === 1 || i === toothCount - 2;
    const w = (width / Math.max(4, toothCount)) * 0.58 * toothScale;
    const h = height * (isCanine ? 1.55 : 0.95 + ((i * 37) % 10) * 0.025) * toothScale;

    const toothGeo = isCanine
      ? new THREE.ConeGeometry(w * 0.62, h, 8)
      : new THREE.BoxGeometry(w, h, w * 0.72);
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(pt.x, isUpper ? -h * 0.42 : h * 0.42, pt.z);
    if (isUpper) tooth.rotation.x = Math.PI;
    // Slight realistic crooked rotation
    tooth.rotation.z = Math.sin(i * 4.3 + (isUpper ? 1 : 2)) * 0.14;
    tooth.rotation.y = (t - 0.5) * -0.9;
    grp.add(tooth);
  }

  return grp;
}

/**
 * Fully articulated 5-finger horror hand with sculpted palm, knuckles,
 * two phalanges per finger, curved sharp claws/nails, and opposable thumb.
 */
function buildArticulatedHand(
  side: -1 | 1,
  scale: number,
  skinMat: THREE.Material,
  clawMat: THREE.Material
): THREE.Group {
  const hand = new THREE.Group();
  hand.name = side === -1 ? "hand_l" : "hand_r";

  // Anatomical sculpted palm
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.115 * scale, 14, 12), skinMat);
  palm.scale.set(0.95, 1.18, 0.52);
  palm.position.set(0, -0.09 * scale, 0);
  hand.add(palm);

  // 4 long articulated fingers with knuckles + distal joints + curved sharp claws
  [-0.072, -0.024, 0.024, 0.072].forEach((fx, idx) => {
    const fLen = (idx === 1 || idx === 2 ? 0.115 : 0.095) * scale;
    const fRoot = new THREE.Group();
    fRoot.name = `finger_${side === -1 ? "l" : "r"}_${idx}`;
    fRoot.position.set(fx * scale, -0.19 * scale, 0.01 * scale);
    fRoot.rotation.z = (idx - 1.5) * -0.08 * side;

    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.022 * scale, 8, 8), skinMat);
    const p1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019 * scale, 0.015 * scale, fLen, 8),
      skinMat
    );
    p1.position.y = -fLen * 0.5;

    const p2Grp = new THREE.Group();
    p2Grp.position.y = -fLen;
    p2Grp.rotation.x = 0.28; // natural creepy semi-curl
    const p2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015 * scale, 0.011 * scale, fLen * 0.72, 8),
      skinMat
    );
    p2.position.y = -fLen * 0.36;

    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.012 * scale, fLen * 0.45, 7), clawMat);
    claw.position.set(0, -fLen * 0.85, 0.012 * scale);
    claw.rotation.x = Math.PI + 0.32;

    p2Grp.add(p2, claw);
    fRoot.add(knuckle, p1, p2Grp);
    hand.add(fRoot);
  });

  // Opposable thumb
  const thumb = new THREE.Group();
  thumb.name = `finger_${side === -1 ? "l" : "r"}_thumb`;
  thumb.position.set(side * -0.095 * scale, -0.075 * scale, 0.02 * scale);
  thumb.rotation.z = side * -0.68;
  thumb.rotation.x = 0.22;
  const th1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021 * scale, 0.016 * scale, 0.09 * scale, 8),
    skinMat
  );
  th1.position.y = -0.045 * scale;
  const thClaw = new THREE.Mesh(new THREE.ConeGeometry(0.013 * scale, 0.048 * scale, 7), clawMat);
  thClaw.position.set(0, -0.105 * scale, 0.01 * scale);
  thClaw.rotation.x = Math.PI + 0.25;
  thumb.add(th1, thClaw);
  hand.add(thumb);

  return hand;
}

/**
 * Helper to register a named skeletal THREE.Bone hierarchy inside root so characters
 * expose authentic Three.js skeleton metadata for inspection & bone attachment.
 */
function attachSkeletonNode(root: THREE.Group, hipY: number, spineLen: number, headLen: number): THREE.Bone[] {
  const hips = new THREE.Bone();
  hips.name = "Bone_Hips";
  hips.position.set(0, hipY, 0);

  const spine = new THREE.Bone();
  spine.name = "Bone_Spine";
  spine.position.set(0, spineLen * 0.5, 0);

  const chest = new THREE.Bone();
  chest.name = "Bone_Chest";
  chest.position.set(0, spineLen * 0.5, 0);

  const neck = new THREE.Bone();
  neck.name = "Bone_Neck";
  neck.position.set(0, headLen * 0.35, 0);

  const head = new THREE.Bone();
  head.name = "Bone_Head";
  head.position.set(0, headLen * 0.65, 0);

  hips.add(spine);
  spine.add(chest);
  chest.add(neck);
  neck.add(head);
  root.add(hips);
  const bones = [hips, spine, chest, neck, head];
  root.userData.skeleton = new THREE.Skeleton(bones);
  return bones;
}

/**
 * Colossal 7.2m biomechanical Mr. Moon (السيد قمر)
 * Riveted rusted steel plates, rib-cage pistons, ornate crescent skull with sculpted cheekbones,
 * multi-layer glowing amber eyes with blinking shutters, curved fangs & articulated 5-finger clawed hands.
 */
export function buildMrMoon(tex: DreamTextures): THREE.Group {
  const root = new THREE.Group();
  root.userData.charKind = "moon";

  const steelMat = new THREE.MeshStandardMaterial({
    map: tex.metalRustAlbedo,
    normalMap: tex.metalNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: tex.metalRoughness,
    roughness: 0.72,
    metalness: 0.76,
  });
  const crimsonMat = new THREE.MeshPhysicalMaterial({
    map: tex.fabricRedAlbedo,
    normalMap: tex.metalNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: 0xa83b5c,
    roughness: 0.56,
    metalness: 0.38,
    clearcoat: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2933c,
    normalMap: tex.skinNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.32,
    metalness: 0.88,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x241d18,
    roughness: 0.28,
    metalness: 0.9,
  });

  attachSkeletonNode(root, 1.6, 3.6, 1.5);

  // Heavy articulated mechanical pedestal legs + piston ankles
  const pelvis = new THREE.Mesh(
    buildOrganicLathe([
      [2.25, 0],
      [2.45, 0.45],
      [2.1, 1.1],
      [1.7, 1.45],
    ], 24),
    steelMat
  );
  root.add(pelvis);

  const spineGrp = new THREE.Group();
  spineGrp.name = "spine";
  spineGrp.position.y = 1.45;
  root.add(spineGrp);

  // Sculpted biomechanical torso with tapered waist & broad ribcage chest
  const torso = new THREE.Mesh(
    buildOrganicLathe([
      [1.55, 0],
      [1.42, 0.7],
      [1.95, 1.9],
      [2.18, 2.8],
      [1.65, 3.55],
      [0.85, 3.8],
    ], 26),
    crimsonMat
  );
  spineGrp.add(torso);

  // Exposed hydraulic ribs & shoulder pistons
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.75 + r * 0.14, 0.09, 10, 28, Math.PI * 1.15), brassMat);
    rib.position.set(0, 1.15 + r * 0.52, 0.22);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = -Math.PI * 0.075;
    spineGrp.add(rib);
  }

  // Ornate chest clock dial with glass lens reflection
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.24, 28),
    new THREE.MeshStandardMaterial({ map: tex.clockGear, roughness: 0.35, metalness: 0.55 })
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 2.05, 1.98);
  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.1, 12, 32), brassMat);
  dialRim.position.set(0, 2.05, 2.04);
  const dialGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.32),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  dialGlass.rotation.x = Math.PI / 2;
  dialGlass.position.set(0, 2.05, 1.48);
  spineGrp.add(dial, dialRim, dialGlass);

  // Sculpted horrific moon-face head with deep orbital sockets, cheekbones & hinged jaw
  const head = new THREE.Group();
  head.name = "moon_head";
  head.position.set(0, 4.48, 0.22);

  const skullGeo = buildSculptedSkullGeo(1.38, 1.46, 1.32, 0.42, 0.22, 0.28, 0.22, 7);
  const skull = new THREE.Mesh(skullGeo, steelMat);
  const brassMask = new THREE.Mesh(
    buildSculptedSkullGeo(1.22, 1.3, 0.72, 0.42, 0.22, 0.3, 0.25, 7),
    brassMat
  );
  brassMask.position.z = 0.66;

  // Crescent crown horn collar
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.18, 12, 32, Math.PI * 1.25), brassMat);
  crescent.position.set(0, 0.35, -0.2);
  crescent.rotation.z = Math.PI * 0.88;

  const eyes = buildRealisticEyePair(0.5, 0.3, 1.18, 0.25, tex.eyeAmber, brassMat, 0xffaa1d, 1.55);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 12), brassMat);
  nose.rotation.x = Math.PI / 2 + 0.12;
  nose.position.set(0, -0.02, 1.48);

  const upperJaw = buildRealisticJaw(1.56, 0.22, 0.58, brassMat, 9, true, 1.0, 0xd8c8a2);
  upperJaw.position.set(0, -0.34, 0.86);

  const jaw = buildRealisticJaw(1.52, 0.24, 0.56, crimsonMat, 9, false, 1.05, 0xcab892);
  jaw.position.set(0, -0.58, 0.82);

  // Mechanical ear horns
  ([-1, 1] as const).forEach((side) => {
    const horn = new THREE.Mesh(
      buildOrganicLathe([[0.42, 0], [0.28, 0.55], [0.06, 1.35]], 14),
      crimsonMat
    );
    horn.position.set(side * 1.08, 1.0, -0.15);
    horn.rotation.z = side * -0.52;
    head.add(horn);
  });

  const glow = new THREE.PointLight(0xffb733, 2.2, 20, 2);
  glow.position.set(0, 0.25, 2.75);
  head.add(skull, brassMask, crescent, eyes, nose, upperJaw, jaw, glow);
  spineGrp.add(head);

  // Articulated massive piston arms with elbow joints & 5-finger clawed industrial hands
  ([-1, 1] as const).forEach((side) => {
    const arm = new THREE.Group();
    arm.name = side === -1 ? "arm_l" : "arm_r";
    arm.position.set(side * 2.22, 3.05, 0.1);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 16), brassMat);
    const upper = new THREE.Mesh(
      buildOrganicLathe([[0.34, 0], [0.4, -0.9], [0.28, -2.1]], 16),
      steelMat
    );
    upper.rotation.z = side * 0.25;

    const forearm = new THREE.Group();
    forearm.name = side === -1 ? "forearm_l" : "forearm_r";
    forearm.position.set(side * 0.52, -2.02, 0.2);
    forearm.rotation.x = -0.65;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), brassMat);
    const lower = new THREE.Mesh(
      buildOrganicLathe([[0.28, 0], [0.36, -0.7], [0.24, -1.9]], 16),
      crimsonMat
    );
    const hand = buildArticulatedHand(side, 2.9, brassMat, clawMat);
    hand.position.set(0, -1.92, 0);
    forearm.add(elbow, lower, hand);

    arm.add(shoulder, upper, forearm);
    spineGrp.add(arm);
  });

  enableShadows(root);
  return root;
}

/**
 * Tall 3.9m gaunt smiling blue stalker — VEXOR الأرنب الأزرق
 * Sculpted anatomical silhouette, matted blue fur normal/roughness + sheen,
 * weeping bloodshot blue-iris eyes with blinking eyelids, stretched jaw with crooked teeth,
 * and long hunched arms ending in splayed clawed fingers.
 */
export function buildVexor(tex: DreamTextures): THREE.Group {
  const root = new THREE.Group();
  root.userData.charKind = "vexor";

  const furMat = new THREE.MeshPhysicalMaterial({
    map: tex.furBlueAlbedo,
    normalMap: tex.furNormal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: tex.furRoughness,
    roughness: 0.86,
    metalness: 0.04,
    sheen: 0.72,
    sheenColor: new THREE.Color(0x527db5),
    sheenRoughness: 0.65,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0x26416b,
    normalMap: tex.skinNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: tex.skinRoughness,
    roughness: 0.7,
    metalness: 0.04,
    sheen: 0.45,
    sheenColor: new THREE.Color(0x6e9bd6),
  });
  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b5d8c,
    normalMap: tex.furNormal,
    roughness: 0.88,
    sheen: 0.55,
    sheenColor: new THREE.Color(0x7aa4db),
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111a2b,
    normalMap: tex.skinNormal,
    roughness: 0.62,
    metalness: 0.14,
  });
  const bowMat = new THREE.MeshPhysicalMaterial({
    map: tex.fabricRedAlbedo,
    normalMap: tex.fabricNormal,
    roughness: 0.78,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xc93b4b),
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x181312,
    roughness: 0.25,
    metalness: 0.22,
  });

  attachSkeletonNode(root, 1.95, 1.25, 0.72);

  // Soft grounded contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 2.3),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.76,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Sculpted gaunt anatomical legs (thighs, kneecaps, tapered shins, clawed feet)
  ([-1, 1] as const).forEach((side) => {
    const leg = new THREE.Group();
    leg.name = side === -1 ? "leg_l" : "leg_r";
    leg.position.set(side * 0.23, 1.96, 0);

    const thigh = new THREE.Mesh(
      buildOrganicLathe([[0.15, 0], [0.165, -0.35], [0.12, -0.78], [0.105, -0.96]], 16),
      furMat
    );
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), darkMat);
    knee.position.set(0, -0.96, 0.025);
    const shin = new THREE.Mesh(
      buildOrganicLathe([[0.1, -0.96], [0.115, -1.26], [0.072, -1.84]], 14),
      furMat
    );
    // Elongated foot with sculpted toe claws
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), darkMat);
    foot.scale.set(0.95, 0.56, 1.75);
    foot.position.set(0, -1.9, 0.12);
    for (let t = -1; t <= 1; t++) {
      const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), clawMat);
      toeClaw.position.set(t * 0.06, -1.92, 0.34);
      toeClaw.rotation.x = Math.PI / 2 + 0.12;
      leg.add(toeClaw);
    }
    leg.add(thigh, knee, shin, foot);
    root.add(leg);
  });

  // Hunched skeletal torso with rib ridges, clavicles & tattered belly stitch
  const spineGrp = new THREE.Group();
  spineGrp.name = "spine";
  spineGrp.position.set(0, 1.94, 0);
  root.add(spineGrp);

  const torso = new THREE.Mesh(
    buildOrganicLathe([
      [0.24, 0],
      [0.22, 0.25],
      [0.28, 0.62],
      [0.41, 0.96],
      [0.37, 1.18],
      [0.14, 1.32],
    ], 22),
    furMat
  );
  torso.scale.set(1.12, 1.0, 0.72);
  torso.rotation.x = 0.09; // unsettling slight forward hunch
  spineGrp.add(torso);

  const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), bellyMat);
  bellyPatch.scale.set(0.84, 1.35, 0.36);
  bellyPatch.position.set(0, 0.68, 0.19);
  spineGrp.add(bellyPatch);

  // Subtle rib contours under the taut worn fabric
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.28 + i * 0.025, 0.022, 6, 16, Math.PI), darkMat);
    rib.position.set(0, 0.64 + i * 0.13, 0.14);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = Math.PI;
    spineGrp.add(rib);
  }

  // Torn crimson velvet bowtie
  const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), bowMat);
  bowL.rotation.z = -Math.PI / 2;
  bowL.position.set(-0.11, 1.18, 0.24);
  const bowR = bowL.clone();
  bowR.rotation.z = Math.PI / 2;
  bowR.position.x = 0.11;
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bowMat);
  bowKnot.position.set(0, 1.18, 0.26);
  spineGrp.add(bowL, bowR, bowKnot);

  // Elongated hunched arms with bent elbows & articulated 5-finger clawed hands
  ([-1, 1] as const).forEach((side) => {
    const arm = new THREE.Group();
    arm.name = side === -1 ? "arm_l" : "arm_r";
    arm.position.set(side * 0.45, 1.08, 0.04);
    arm.rotation.z = side * -0.14;

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), furMat);
    const upper = new THREE.Mesh(
      buildOrganicLathe([[0.105, 0], [0.095, -0.45], [0.078, -0.96]], 14),
      furMat
    );
    const forearm = new THREE.Group();
    forearm.name = side === -1 ? "forearm_l" : "forearm_r";
    forearm.position.set(0, -0.96, 0);
    forearm.rotation.x = -0.34;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), darkMat);
    const lower = new THREE.Mesh(
      buildOrganicLathe([[0.075, 0], [0.088, -0.32], [0.06, -0.96]], 14),
      furMat
    );
    const hand = buildArticulatedHand(side, 1.25, skinMat, clawMat);
    hand.position.set(0, -0.96, 0);
    forearm.add(elbow, lower, hand);

    arm.add(shoulder, upper, forearm);
    spineGrp.add(arm);
  });

  // Sculpted gaunt neck + rabbit horror skull + weeping eyes + wide crooked jaw
  const head = new THREE.Group();
  head.name = "head";
  head.position.set(0, 1.62, 0.14);

  const neck = new THREE.Mesh(
    buildOrganicLathe([[0.14, -0.42], [0.11, -0.18], [0.12, 0.05]], 12),
    skinMat
  );
  head.add(neck);

  const skull = new THREE.Mesh(
    buildSculptedSkullGeo(0.4, 0.44, 0.38, 0.45, 0.18, 0.34, 0.2, 13),
    skinMat
  );
  head.add(skull);

  // Sculpted cheek muzzle fur tufts
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), bellyMat);
  snout.scale.set(1.22, 0.68, 0.92);
  snout.position.set(0, -0.09, 0.24);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), darkMat);
  nose.scale.set(1.25, 0.72, 0.85);
  nose.position.set(0, -0.02, 0.46);
  head.add(snout, nose);

  const eyes = buildRealisticEyePair(0.165, 0.11, 0.29, 0.088, tex.eyeBlue, skinMat, 0x3b82f6, 0.82);
  head.add(eyes);

  const upperJaw = buildRealisticJaw(0.44, 0.068, 0.22, skinMat, 8, true, 0.95, 0xd8d0c0);
  upperJaw.position.set(0, -0.15, 0.16);
  const jaw = buildRealisticJaw(0.42, 0.072, 0.22, skinMat, 8, false, 1.0, 0xccc2ae);
  jaw.position.set(0, -0.22, 0.15);
  head.add(upperJaw, jaw);

  // Asymmetric long articulated rabbit ears with pink/dark inner canal
  ([-1, 1] as const).forEach((side) => {
    const earGrp = new THREE.Group();
    earGrp.name = side === -1 ? "ear_l" : "ear_r";
    earGrp.position.set(side * 0.19, 0.34, -0.04);
    earGrp.rotation.z = side * (side === 1 ? -0.32 : -0.14);
    earGrp.rotation.x = side === 1 ? 0.22 : -0.06;

    const outer = new THREE.Mesh(
      buildOrganicLathe([[0.09, 0], [0.115, 0.38], [0.095, 0.78], [0.02, 1.02]], 14),
      furMat
    );
    outer.scale.set(0.95, 1, 0.45);
    const inner = new THREE.Mesh(
      buildOrganicLathe([[0.055, 0.08], [0.072, 0.4], [0.05, 0.74], [0.012, 0.9]], 10),
      bowMat
    );
    inner.scale.set(0.9, 1, 0.25);
    inner.position.z = 0.036;
    earGrp.add(outer, inner);
    head.add(earGrp);
  });

  const rimLight = new THREE.PointLight(0x60a5fa, 0.9, 8.5, 2);
  rimLight.position.set(0, 0.05, 0.8);
  head.add(rimLight);
  spineGrp.add(head);

  enableShadows(root);
  shadow.castShadow = false;
  return root;
}

/**
 * Hulking 4.4m decayed amber-ochre animatronic bear — GRIMLOCK الدب الأصفر
 * Broad muscular silhouette, matted amber fur + crimson tattered velvet vest,
 * heavy brow ursine skull, bloodshot amber eyes with blinking lids, gaping jaw with sharp fangs.
 */
export function buildGrimlock(tex: DreamTextures): THREE.Group {
  const root = new THREE.Group();
  root.userData.charKind = "grimlock";

  const bearMat = new THREE.MeshPhysicalMaterial({
    map: tex.furAmberAlbedo,
    normalMap: tex.furNormal,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughnessMap: tex.furRoughness,
    roughness: 0.88,
    metalness: 0.04,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xc99640),
    sheenRoughness: 0.7,
  });
  const snoutMat = new THREE.MeshPhysicalMaterial({
    color: 0x7d4c1c,
    normalMap: tex.skinNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: tex.skinRoughness,
    roughness: 0.74,
  });
  const vestMat = new THREE.MeshPhysicalMaterial({
    map: tex.fabricRedAlbedo,
    normalMap: tex.fabricNormal,
    roughness: 0.86,
    sheen: 0.82,
    sheenColor: new THREE.Color(0x9e3434),
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb88f38, roughness: 0.34, metalness: 0.84 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.22, metalness: 0.2 });

  attachSkeletonNode(root, 1.25, 2.05, 0.95);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, depthWrite: false, opacity: 0.78 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Thick heavy articulated bear legs
  ([-1, 1] as const).forEach((side) => {
    const leg = new THREE.Group();
    leg.name = side === -1 ? "leg_l" : "leg_r";
    leg.position.set(side * 0.74, 1.25, 0);

    const thigh = new THREE.Mesh(
      buildOrganicLathe([[0.48, 0], [0.54, -0.35], [0.42, -0.78]], 16),
      bearMat
    );
    const shin = new THREE.Mesh(
      buildOrganicLathe([[0.4, -0.65], [0.44, -1.0], [0.48, -1.2]], 16),
      bearMat
    );
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), snoutMat);
    paw.scale.set(0.95, 0.45, 1.35);
    paw.position.set(0, -1.16, 0.16);
    for (let t = -1; t <= 1; t++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 7), clawMat);
      c.position.set(t * 0.18, -1.16, 0.68);
      c.rotation.x = Math.PI / 2 + 0.18;
      leg.add(c);
    }
    leg.add(thigh, shin, paw);
    root.add(leg);
  });

  // Heavy hunched torso & tattered velvet waistcoat with brass buttons
  const spineGrp = new THREE.Group();
  spineGrp.name = "spine";
  spineGrp.position.y = 1.25;
  root.add(spineGrp);

  const body = new THREE.Mesh(
    buildOrganicLathe([
      [1.02, -0.1],
      [1.36, 0.45],
      [1.45, 1.15],
      [1.32, 1.85],
      [0.95, 2.25],
      [0.52, 2.48],
    ], 24),
    bearMat
  );
  body.scale.set(1.06, 1.0, 0.92);
  spineGrp.add(body);

  const vest = new THREE.Mesh(
    buildOrganicLathe([
      [1.38, 0.48],
      [1.49, 1.12],
      [1.36, 1.82],
    ], 22),
    vestMat
  );
  vest.scale.set(1.07, 1.0, 0.94);
  spineGrp.add(vest);

  [0.72, 1.08, 1.44].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 1.38);
    spineGrp.add(btn);
  });

  // Muscular heavy arms with broad 5-finger clawed paws
  ([-1, 1] as const).forEach((side) => {
    const arm = new THREE.Group();
    arm.name = side === -1 ? "arm_l" : "arm_r";
    arm.position.set(side * 1.36, 2.02, 0.08);
    arm.rotation.z = side * -0.26;

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), bearMat);
    const upper = new THREE.Mesh(
      buildOrganicLathe([[0.34, 0], [0.42, -0.5], [0.3, -1.05]], 16),
      bearMat
    );
    const forearm = new THREE.Group();
    forearm.name = side === -1 ? "forearm_l" : "forearm_r";
    forearm.position.set(0, -1.02, 0);
    forearm.rotation.x = -0.45;
    const lower = new THREE.Mesh(
      buildOrganicLathe([[0.28, 0], [0.34, -0.45], [0.24, -1.02]], 16),
      bearMat
    );
    const hand = buildArticulatedHand(side, 2.15, snoutMat, clawMat);
    hand.position.set(0, -1.02, 0);
    forearm.add(lower, hand);

    arm.add(shoulder, upper, forearm);
    spineGrp.add(arm);
  });

  // Heavy ursine skull with wet scarred leather snout, bloodshot eyes & gaping fanged jaw
  const head = new THREE.Group();
  head.name = "head";
  head.position.set(0, 2.86, 0.25);

  const skull = new THREE.Mesh(
    buildSculptedSkullGeo(0.95, 0.9, 0.88, 0.42, 0.22, 0.16, 0.26, 21),
    bearMat
  );
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), snoutMat);
  snout.scale.set(1.16, 0.78, 0.96);
  snout.position.set(0, -0.18, 0.72);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x120a07, roughness: 0.22, clearcoat: 0.85 })
  );
  nose.scale.set(1.25, 0.82, 0.95);
  nose.position.set(0, -0.02, 1.15);

  const eyes = buildRealisticEyePair(0.35, 0.22, 0.75, 0.145, tex.eyeBear, bearMat, 0xd97706, 0.55);

  const upperJaw = buildRealisticJaw(0.76, 0.15, 0.38, snoutMat, 8, true, 1.12, 0xd6c7a8);
  upperJaw.position.set(0, -0.28, 0.62);
  const jaw = buildRealisticJaw(0.74, 0.16, 0.36, snoutMat, 8, false, 1.15, 0xcab892);
  jaw.position.set(0, -0.46, 0.58);

  ([-1, 1] as const).forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), bearMat);
    ear.scale.set(1.0, 1.0, 0.46);
    ear.position.set(side * 0.78, 0.72, -0.05);
    const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), snoutMat);
    earIn.scale.set(1.0, 1.0, 0.35);
    earIn.position.set(side * 0.78, 0.72, 0.06);
    head.add(ear, earIn);
  });

  head.add(skull, snout, nose, eyes, upperJaw, jaw);
  spineGrp.add(head);

  enableShadows(root);
  shadow.castShadow = false;
  return root;
}

/**
 * Uncanny 1.42m cracked-porcelain & flesh jester doll — JINX المهرج الصغير
 * Glossy craze-cracked porcelain head, glassy red tracking eyes with blinking lids,
 * serrated smile, tattered velvet jester ruff, swinging cap bell & slender clawed hands.
 */
export function buildJinx(tex?: DreamTextures): THREE.Group {
  const root = new THREE.Group();
  root.userData.charKind = "jinx";

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3dcd0,
    map: tex?.porcelainAlbedo,
    normalMap: tex?.porcelainNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const suitMat = new THREE.MeshPhysicalMaterial({
    color: 0x6b1826,
    map: tex?.fabricRedAlbedo,
    normalMap: tex?.fabricNormal,
    roughness: 0.78,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xb83848),
  });
  const ruffMat = new THREE.MeshStandardMaterial({
    color: 0xd49424,
    normalMap: tex?.fabricNormal,
    roughness: 0.72,
  });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x1a1214, roughness: 0.28, metalness: 0.25 });

  attachSkeletonNode(root, 0.42, 0.56, 0.36);

  // Sculpted pleated jester torso/coat
  const body = new THREE.Mesh(
    buildOrganicLathe([[0.44, 0], [0.34, 0.25], [0.22, 0.65], [0.16, 0.96]], 18),
    suitMat
  );
  root.add(body);

  // Pleated Victorian ruff collar
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), ruffMat);
    pleat.scale.set(1.0, 0.45, 1.45);
    pleat.position.set(Math.cos(a) * 0.2, 0.92, Math.sin(a) * 0.2);
    pleat.rotation.y = -a;
    root.add(pleat);
  }

  // Slender jointed wooden/porcelain arms with articulated 5-finger clawed hands
  ([-1, 1] as const).forEach((side) => {
    const arm = new THREE.Group();
    arm.name = side === -1 ? "arm_l" : "arm_r";
    arm.position.set(side * 0.24, 0.86, 0);
    arm.rotation.z = side * -0.45;
    const seg = new THREE.Mesh(
      buildOrganicLathe([[0.055, 0], [0.06, -0.22], [0.045, -0.46]], 12),
      suitMat
    );
    const hand = buildArticulatedHand(side, 0.68, porcelainMat, clawMat);
    hand.position.set(0, -0.46, 0);
    arm.add(seg, hand);
    root.add(arm);
  });

  // Sculpted cracked porcelain skull with sunken eye sockets & stitched razor smile
  const head = new THREE.Group();
  head.name = "head";
  head.position.y = 1.18;

  const skull = new THREE.Mesh(
    buildSculptedSkullGeo(0.27, 0.29, 0.25, 0.44, 0.14, 0.25, 0.18, 31),
    porcelainMat
  );
  head.add(skull);

  if (tex) {
    head.add(buildRealisticEyePair(0.11, 0.05, 0.21, 0.054, tex.eyeRed, porcelainMat, 0xff2b2b, 1.35));
  } else {
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    [-0.11, 0.11].forEach((ex) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), eyeMat);
      e.position.set(ex, 0.05, 0.22);
      head.add(e);
    });
  }

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xc2182b, roughness: 0.18, clearcoat: 1.0 })
  );
  nose.position.set(0, -0.02, 0.26);

  const upperJaw = buildRealisticJaw(0.23, 0.042, 0.12, porcelainMat, 6, true, 0.9, 0xf2ebdf);
  upperJaw.position.set(0, -0.09, 0.16);
  const jaw = buildRealisticJaw(0.22, 0.044, 0.12, suitMat, 6, false, 0.95, 0xe8dfd0);
  jaw.position.set(0, -0.14, 0.15);

  // Curved crooked twin-point jester hat + brass bell
  const hat = new THREE.Mesh(
    buildOrganicLathe([[0.19, 0], [0.14, 0.2], [0.05, 0.44], [0.015, 0.54]], 14),
    ruffMat
  );
  hat.position.set(0, 0.24, -0.02);
  hat.rotation.z = -0.22;
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.25, metalness: 0.9 })
  );
  bell.position.set(0.12, 0.74, -0.02);

  const glow = new THREE.PointLight(0xff4a3b, 0.95, 7, 2);
  glow.position.set(0, 0.05, 0.5);
  head.add(nose, upperJaw, jaw, hat, bell, glow);
  root.add(head);

  enableShadows(root);
  return root;
}

/**
 * Glowing physical Save Point terminal present in every chapter
 */
export function buildSaveTerminal(tex: DreamTextures): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1a262a,
    normalMap: tex.metalNormal,
    roughness: 0.4,
    metalness: 0.78,
  });
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.35, 0.55), baseMat);
  pillar.position.y = 0.675;
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.45),
    new THREE.MeshBasicMaterial({ map: tex.saveTerminalTex })
  );
  screen.position.set(0, 1.05, 0.29);
  const light = new THREE.PointLight(0x1ee3b6, 1.5, 7, 2);
  light.position.set(0, 1.25, 0.75);
  g.add(pillar, screen, light);
  return g;
}

/**
 * 3D Lab computer terminal with live animated CRT data screen
 */
export function buildLabComputer(tex: DreamTextures): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x1f2832,
    normalMap: tex.metalNormal,
    roughness: 0.42,
    metalness: 0.74,
  });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 0.85), metal);
  desk.position.y = 0.425;
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.62, 0.48), metal);
  monitor.position.set(0, 1.18, -0.08);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.48),
    new THREE.MeshBasicMaterial({ map: tex.dataScreenTex })
  );
  screen.position.set(0, 1.18, 0.17);
  const kb = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.05, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x3b4654, roughness: 0.65 })
  );
  kb.position.set(0, 0.88, 0.24);
  g.add(desk, monitor, screen, kb);
  enableShadows(g);
  return g;
}

/**
 * Overhead industrial ceiling pipe run (horizontal cylinder + support brackets)
 */
export function buildCeilingPipe(len: number, radius = 0.13, colorHex = 0x4b5563): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.36,
    metalness: 0.82,
  });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
  pipe.rotation.z = Math.PI / 2;
  g.add(pipe);
  const bands = Math.max(2, Math.floor(len / 6));
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.85 });
  for (let i = 0; i < bands; i++) {
    const t = bands === 1 ? 0 : i / (bands - 1) - 0.5;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.25, radius * 1.25, 0.22, 12), bandMat);
    band.rotation.z = Math.PI / 2;
    band.position.x = t * (len - 1.2);
    g.add(band);
  }
  return g;
}

/**
 * Hanging slack electrical cable using TubeGeometry + CatmullRomCurve3
 */
export function buildHangingCable(span: number, sag: number, colorHex = 0x181c22): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-span / 2, 0, 0),
    new THREE.Vector3(-span / 4, -sag * 0.78, 0.08),
    new THREE.Vector3(0, -sag, -0.06),
    new THREE.Vector3(span / 4, -sag * 0.75, 0.05),
    new THREE.Vector3(span / 2, 0, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 16, 0.032, 6, false);
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62, metalness: 0.25 });
  return new THREE.Mesh(geo, mat);
}

/**
 * Soft additive volumetric light shaft cone (used on ceiling fixtures & flashlight)
 */
export function buildVolumetricShaft(
  tex: DreamTextures,
  colorHex: number,
  radiusBottom: number,
  height: number,
  opacity = 0.22
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radiusBottom, height, 20, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    map: tex.lightConeTex,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = -height / 2;
  return m;
}

/**
 * Full per-character skeletal procedural animation system:
 * - Breathing chest heave & spine hunch sway
 * - Idle weight shifting, stalking Walk, frantic Chase Run, turn banking
 * - Real-time 3D Head Tracking & Eyeball Tracking toward player
 * - Organic asynchronous Eyelid Blinking
 * - Articulated Finger twitching & curling
 * - Smooth Arabic vocal Lip Sync driven by live voice amplitude
 */
export function animateCharacter(
  obj: THREE.Group,
  t: number,
  moving: boolean,
  mouthOpen = 0,
  lookTarget?: THREE.Vector3,
  running = false
): void {
  const kind = obj.userData.charKind as string | undefined;
  const spine = obj.getObjectByName("spine");
  const armL = obj.getObjectByName("arm_l");
  const armR = obj.getObjectByName("arm_r");
  const forearmL = obj.getObjectByName("forearm_l");
  const forearmR = obj.getObjectByName("forearm_r");
  const legL = obj.getObjectByName("leg_l");
  const legR = obj.getObjectByName("leg_r");
  const head = obj.getObjectByName("head") || obj.getObjectByName("moon_head");
  const jaw = obj.getObjectByName("jaw");

  // 1. Live Arabic voice lip sync on sculpted 3D lower jaw (plus eerie idle breath crack)
  if (jaw) {
    const breathCrack = Math.max(0, Math.sin(t * 1.45)) * (kind === "vexor" ? 0.08 : 0.04);
    const targetRot = Math.min(0.68, Math.max(breathCrack, mouthOpen * 0.78));
    jaw.rotation.x += (targetRot - jaw.rotation.x) * 0.36;
  }

  // 2. Smooth 3D head tracking + eye tracking toward player
  if (lookTarget && head) {
    head.getWorldPosition(_lookTmp);
    const dx = lookTarget.x - _lookTmp.x;
    const dz = lookTarget.z - _lookTmp.z;
    const relYaw = Math.atan2(dx, dz) - obj.rotation.y;
    const clampedYaw = Math.max(-0.58, Math.min(0.58, Math.sin(relYaw)));
    const eyeL = obj.getObjectByName("eye_l");
    const eyeR = obj.getObjectByName("eye_r");
    if (eyeL) eyeL.rotation.y = clampedYaw * 0.72;
    if (eyeR) eyeR.rotation.y = clampedYaw * 0.72;
    if (kind !== "moon") {
      head.rotation.y += (clampedYaw * 0.42 - head.rotation.y) * 0.14;
    }
  }

  // 3. Organic horror eyelid blinking
  const blinkPhase = (t * 0.31 + (kind === "jinx" ? 1.4 : kind === "grimlock" ? 2.7 : 0)) % 3.8;
  const blinkClosed = blinkPhase > 3.62 ? Math.sin(((blinkPhase - 3.62) / 0.18) * Math.PI) : 0;
  (["l", "r"] as const).forEach((lbl) => {
    const uLid = obj.getObjectByName(`eyelid_u_${lbl}`);
    const dLid = obj.getObjectByName(`eyelid_d_${lbl}`);
    if (uLid) uLid.rotation.x = -0.58 + blinkClosed * 0.72;
    if (dLid) dLid.rotation.x = 0.62 - blinkClosed * 0.38;
  });

  // 4. Subtle living finger curl / twitch
  (["l", "r"] as const).forEach((lbl, sIdx) => {
    for (let f = 0; f < 4; f++) {
      const fNode = obj.getObjectByName(`finger_${lbl}_${f}`);
      if (fNode) {
        const twitch = Math.sin(t * (running ? 9 : 2.8) + f * 0.9 + sIdx * 1.7) * (running ? 0.24 : 0.12);
        fNode.rotation.x = 0.18 + twitch;
      }
    }
  });

  // 5. Breathing chest heave + character-specific gait kinematics (Idle / Walk / Run)
  if (spine) {
    const breathFreq = running ? 6.2 : 1.7;
    const breathAmt = running ? 0.045 : 0.025;
    spine.scale.set(1 + Math.sin(t * breathFreq) * breathAmt, 1, 1 + Math.sin(t * breathFreq) * breathAmt * 1.4);
  }

  if (kind === "vexor") {
    const freq = running ? 8.8 : moving ? 5.6 : 1.4;
    const amp = running ? 1.35 : moving ? 1.0 : 0.14;
    const s = Math.sin(t * freq) * amp;
    if (legL) legL.rotation.x = s * 0.42;
    if (legR) legR.rotation.x = -s * 0.42;
    if (armL) armL.rotation.x = -s * 0.46;
    if (armR) armR.rotation.x = s * 0.46;
    if (forearmL) forearmL.rotation.x = -0.35 - Math.abs(s) * 0.24;
    if (forearmR) forearmR.rotation.x = -0.35 - Math.abs(s) * 0.24;
    if (spine) spine.rotation.x = running ? 0.24 : moving ? 0.14 : 0.06 + Math.sin(t * 1.4) * 0.03;
    if (head) head.rotation.z = Math.sin(t * 1.9) * 0.16;
  } else if (kind === "grimlock") {
    const freq = running ? 5.2 : moving ? 3.2 : 0.95;
    const amp = running ? 1.35 : moving ? 1.0 : 0.14;
    const s = Math.sin(t * freq) * amp;
    obj.rotation.z = s * 0.045;
    if (legL) legL.rotation.x = s * 0.28;
    if (legR) legR.rotation.x = -s * 0.28;
    if (armL) armL.rotation.x = -s * 0.26;
    if (armR) armR.rotation.x = s * 0.26;
    if (forearmL) forearmL.rotation.x = -0.45 - Math.abs(s) * 0.2;
    if (forearmR) forearmR.rotation.x = -0.45 - Math.abs(s) * 0.2;
    if (head) head.rotation.x = Math.sin(t * 1.1) * 0.09;
  } else if (kind === "jinx") {
    const hopFreq = running ? 14 : 10;
    const hop = moving ? Math.abs(Math.sin(t * hopFreq)) * (running ? 0.24 : 0.16) : Math.sin(t * 2.8) * 0.025;
    obj.position.y = hop;
    if (armL) armL.rotation.z = 0.48 + Math.sin(t * 9) * 0.38;
    if (armR) armR.rotation.z = -0.48 - Math.sin(t * 9) * 0.38;
    if (head) head.rotation.z = Math.sin(t * 7.2) * 0.28;
  } else if (kind === "moon") {
    const sway = Math.sin(t * 1.15) * 0.075;
    if (armL) armL.rotation.z = sway;
    if (armR) armR.rotation.z = -sway;
    if (forearmL) forearmL.rotation.x = -0.65 + Math.sin(t * 1.6) * 0.08;
    if (forearmR) forearmR.rotation.x = -0.65 - Math.sin(t * 1.6) * 0.08;
  }
}
