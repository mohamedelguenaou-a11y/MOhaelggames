import * as THREE from "three";
import { TextureBundle } from "./textures";

export interface ZaaboolRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tearParts: THREE.Object3D[];
  stuffingCloud: THREE.Mesh[];
  applyTearLevel: (level: number) => void;
  animate: (t: number, speed: number, aggressive: boolean, diving?: number) => void;
}

export interface CookieRig {
  root: THREE.Group;
  eye: THREE.Mesh;
  antenna: THREE.Group;
  animate: (t: number) => void;
}

export interface RefereeRig {
  root: THREE.Group;
  head: THREE.Group;
  whistleGlow: THREE.PointLight;
  animate: (t: number, whistling: boolean) => void;
}

export function buildZaabool(tex: TextureBundle, castShadow: boolean): ZaaboolRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.45;
  root.add(body);

  // Soft ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const furMat = new THREE.MeshStandardMaterial({
    map: tex.mascotFur,
    roughness: 0.92,
    metalness: 0.04,
  });
  const darkJerseyMat = new THREE.MeshStandardMaterial({
    color: 0x3b1819,
    roughness: 0.88,
    metalness: 0.06,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0xc2b9a5,
    roughness: 0.62,
    metalness: 0.08,
  });
  const stuffingMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2bd,
    roughness: 0.98,
    metalness: 0.0,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x161414,
    roughness: 0.55,
    metalness: 0.25,
  });

  // Broad hunched 3m torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.38, 0.72), darkJerseyMat);
  torso.position.y = 0.48;
  torso.castShadow = castShadow;
  body.add(torso);

  // Shoulder pads (tearable piece 1 & 2)
  const padL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), furMat);
  padL.scale.set(1.25, 0.75, 1.0);
  padL.position.set(-0.68, 1.05, 0);
  body.add(padL);

  const padR = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), furMat);
  padR.scale.set(1.25, 0.75, 1.0);
  padR.position.set(0.68, 1.05, 0);
  body.add(padR);

  // Chest badge patch (tearable piece 3)
  const chestPatch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0xc49c36, roughness: 0.55, metalness: 0.35 })
  );
  chestPatch.rotation.x = Math.PI / 2;
  chestPatch.position.set(0, 0.65, 0.37);
  body.add(chestPatch);

  // Exposed stuffing tufts bursting out from seams
  const stuffingCloud: THREE.Mesh[] = [];
  const tuffCoords: [number, number, number][] = [
    [-0.56, 0.5, 0.36],
    [0.54, 0.72, 0.36],
    [-0.2, 0.14, 0.39],
    [0.32, 0.9, -0.34],
    [0.05, 0.32, 0.4],
  ];
  tuffCoords.forEach((c) => {
    const t = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stuffingMat);
    t.position.set(c[0], c[1], c[2]);
    t.scale.set(1.2, 0.9, 1.0);
    body.add(t);
    stuffingCloud.push(t);
  });

  // Oversized mascot head (reaches ~3.05m total height!)
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0.14);
  body.add(head);

  const skull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.42, 0.88, 18),
    furMat
  );
  skull.castShadow = castShadow;
  head.add(skull);

  // Front face decal curved slightly forward
  const facePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.76),
    new THREE.MeshStandardMaterial({
      map: tex.zaaboolFace,
      roughness: 0.76,
      metalness: 0.04,
      emissive: 0x1a0905,
      emissiveIntensity: 0.25,
    })
  );
  facePlate.position.set(0, 0.0, 0.44);
  head.add(facePlate);

  // Faint eerie inner socket light for silhouette legibility in pitch darkness
  const eyeLight = new THREE.PointLight(0xff7d2b, 0.65, 5.2, 2);
  eyeLight.position.set(0, 0.08, 0.7);
  head.add(eyeLight);

  // Torn mascot ears (tearable pieces 4 & 5)
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 8), furMat);
  earL.position.set(-0.36, 0.56, 0);
  earL.rotation.z = 0.35;
  head.add(earL);

  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 8), furMat);
  earR.position.set(0.36, 0.52, -0.05);
  earR.rotation.z = -0.58;
  head.add(earR);

  // Giant goalie arms & stained padded gloves
  const buildArm = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.76, 0.92, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.95, 10), furMat);
    upper.position.y = -0.45;
    upper.castShadow = castShadow;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.88, 10), darkJerseyMat);
    fore.position.set(0, -1.05, 0.16);
    fore.rotation.x = -0.35;
    // Giant goalkeeper glove
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.22), gloveMat);
    glove.position.set(0, -1.5, 0.34);
    glove.castShadow = castShadow;
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.16), gloveMat);
    thumb.position.set(-side * 0.22, -1.42, 0.38);
    g.add(upper, fore, glove, thumb);
    return g;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  body.add(leftArm, rightArm);

  // Heavy torn legs & massive boots
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.34, 1.32, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.75, 10), darkJerseyMat);
    thigh.position.y = -0.36;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.62, 10), furMat);
    calf.position.y = -0.95;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.56), bootMat);
    boot.position.set(0, -1.24, 0.12);
    boot.castShadow = castShadow;
    g.add(thigh, calf, boot);
    return g;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  root.add(leftLeg, rightLeg);

  const tearParts: THREE.Object3D[] = [padL, padR, chestPatch, earL, earR];

  const applyTearLevel = (level: number) => {
    tearParts.forEach((p, idx) => {
      p.visible = idx >= level;
    });
    // Expand exposed stuffing as pieces tear away!
    stuffingCloud.forEach((s, idx) => {
      const sc = 1 + Math.min(level, 5) * 0.26 + (idx % 2) * 0.08;
      s.scale.set(sc * 1.15, sc, sc);
    });
  };

  const animate = (t: number, speed: number, aggressive: boolean, diving = 0) => {
    const stride = Math.min(1.4, speed / 3.2);
    const phase = t * (4.2 + stride * 4.2);
    leftLeg.rotation.x = Math.sin(phase) * 0.45 * stride;
    rightLeg.rotation.x = -Math.sin(phase) * 0.45 * stride;
    body.position.y = 1.44 + Math.abs(Math.sin(phase)) * 0.11 * stride;
    body.rotation.z = diving * 0.45 + Math.sin(phase * 0.5) * 0.05;
    body.rotation.x = aggressive ? 0.18 : 0.08;

    leftArm.rotation.x = aggressive
      ? -0.95 + Math.sin(phase) * 0.22
      : -Math.sin(phase) * 0.35 * stride;
    rightArm.rotation.x = aggressive
      ? -0.95 - Math.sin(phase) * 0.22
      : Math.sin(phase) * 0.35 * stride;
    leftArm.rotation.z = Math.abs(diving) * -0.5;
    rightArm.rotation.z = Math.abs(diving) * 0.5;

    // Eerie slow head twitch
    head.rotation.z = Math.sin(t * 2.1) * 0.12 + (Math.sin(t * 17.3) > 0.96 ? 0.22 : 0);
    head.rotation.y = Math.sin(t * 1.4) * 0.1;
  };

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tearParts,
    stuffingCloud,
    applyTearLevel,
    animate,
  };
}

export function buildSilentReferee(tex: TextureBundle): RefereeRig {
  const root = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({
    map: tex.refereeStripe,
    roughness: 0.85,
  });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.72 });
  const maskMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.32 });

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 1.35, 10), blackMat);
  legs.position.y = 0.675;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.15, 0.28), stripeMat);
  torso.position.y = 1.85;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 8), maskMat);
  neck.position.y = 2.52;

  const head = new THREE.Group();
  head.position.set(0, 2.86, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), maskMat);
  skull.scale.set(0.84, 1.18, 0.86);
  const eyeGeo = new THREE.SphereGeometry(0.04, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, blackMat);
  eyeL.position.set(-0.08, 0.04, 0.18);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  // silver whistle
  const whistle = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.07, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xcbd5df, metalness: 0.92, roughness: 0.18 })
  );
  whistle.position.set(0, -0.14, 0.22);
  const whistleGlow = new THREE.PointLight(0xe5383b, 0.2, 6, 2);
  whistleGlow.position.set(0, -0.14, 0.4);
  head.add(skull, eyeL, eyeR, whistle, whistleGlow);

  root.add(legs, torso, neck, head);

  const animate = (t: number, whistling: boolean) => {
    head.rotation.z = whistling ? Math.sin(t * 28) * 0.08 : Math.sin(t * 0.7) * 0.06;
    whistleGlow.intensity = whistling ? 2.4 : 0.22;
    root.position.y = Math.sin(t * 1.1) * 0.02;
  };

  return { root, head, whistleGlow, animate };
}

export function buildCookie(): CookieRig {
  const root = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x3b4952,
    roughness: 0.42,
    metalness: 0.68,
  });
  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x5c3621,
    roughness: 0.85,
    metalness: 0.2,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), shellMat);
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.12, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x0e1215, roughness: 0.2 })
  );
  visor.position.set(0, 0.04, 0.19);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), eyeMat);
  eye.position.set(-0.05, 0.04, 0.26);
  const crackPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), rustMat);
  crackPlate.position.set(0.16, -0.06, 0.1);
  crackPlate.rotation.z = 0.4;

  const antenna = new THREE.Group();
  antenna.position.set(0.08, 0.22, -0.04);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.26, 6), shellMat);
  rod.position.y = 0.12;
  rod.rotation.z = 0.38;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
  tip.position.set(-0.05, 0.24, 0);
  antenna.add(rod, tip);

  const glow = new THREE.PointLight(0xf59e0b, 0.45, 3.8, 2);
  glow.position.set(0, 0.05, 0.35);

  root.add(body, visor, eye, crackPlate, antenna, glow);

  const animate = (t: number) => {
    root.position.y += Math.sin(t * 2.8) * 0.002;
    antenna.rotation.z = Math.sin(t * 3.4) * 0.08;
    const flick = Math.sin(t * 19.7) > 0.88 ? 0.2 : 1.0;
    eyeMat.color.setHex(flick > 0.5 ? 0xf59e0b : 0x5c3605);
  };

  return { root, eye, antenna, animate };
}

export function buildMiniMascot(tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex.mascotFur, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.52), mat);
  body.position.y = 0.2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mat);
  head.position.set(0, 0.36, 0.26);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe5383b });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
  eL.position.set(-0.08, 0.4, 0.44);
  const eR = eL.clone();
  eR.position.x = 0.08;
  g.add(body, head, eL, eR);
  return g;
}

export function buildSoccerBall(tex: TextureBundle): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 16),
    new THREE.MeshStandardMaterial({
      map: tex.ballLeather,
      roughness: 0.62,
      metalness: 0.06,
    })
  );
  m.castShadow = true;
  return m;
}
