import * as THREE from "three";
import { buildMiniMascot } from "./models";
import { TextureBundle } from "./textures";
import { StageDefinition, StageId } from "./types";

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  enabled: boolean;
}

export interface LockerDoorProp {
  pivot: THREE.Group;
  x: number;
  z: number;
  openAmt: number;
  targetOpen: number;
  isHideSpot?: boolean;
}

export interface ShelfProp {
  mesh: THREE.Group;
  x: number;
  z: number;
  fallen: boolean;
  fallProgress: number;
  collider: BoxCollider;
  hitRadius: number;
}

export interface ConveyorProp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  vx: number;
  vz: number;
  mat: THREE.MeshStandardMaterial;
}

export interface MiniMascotProp {
  mesh: THREE.Group;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  stunTimer: number;
}

export interface ValveProp {
  mesh: THREE.Group;
  x: number;
  z: number;
  closed: boolean;
}

export interface SewingHammerProp {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
}

export interface HideZone {
  x: number;
  z: number;
  radius: number;
}

export interface BuiltLevel {
  group: THREE.Group;
  colliders: BoxCollider[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: THREE.Vector3;
  spawnYaw: number;
  zaaboolSpawn: THREE.Vector3;
  refereeSpawn: THREE.Vector3 | null;
  exitPos: THREE.Vector3;
  exitLight: THREE.PointLight | null;
  exitDoor: THREE.Mesh | null;
  exitUnlocked: boolean;
  keyPos: THREE.Vector3 | null;
  keyMesh: THREE.Group | null;
  keyCollected: boolean;
  tapePos: THREE.Vector3 | null;
  tapeId: string | null;
  tapeMesh: THREE.Group | null;
  tapeCollected: boolean;
  lockerDoors: LockerDoorProp[];
  hideZones: HideZone[];
  shelves: ShelfProp[];
  valves: ValveProp[];
  conveyors: ConveyorProp[];
  sewingHammers: SewingHammerProp[];
  buttonMesh: THREE.Mesh | null;
  buttonPos: THREE.Vector3 | null;
  buttonHit: boolean;
  miniMascots: MiniMascotProp[];
  steamSprites: THREE.Sprite[];
  floodLights: THREE.Light[];
  goalTargetPos: THREE.Vector3 | null; // for Stage 7 penalty
  goalNetZ: number;
  patrolPoints: THREE.Vector3[];
}

export function buildLevel(
  stage: StageDefinition,
  tex: TextureBundle,
  castShadow: boolean
): BuiltLevel {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const lockerDoors: LockerDoorProp[] = [];
  const hideZones: HideZone[] = [];
  const shelves: ShelfProp[] = [];
  const valves: ValveProp[] = [];
  const conveyors: ConveyorProp[] = [];
  const sewingHammers: SewingHammerProp[] = [];
  const miniMascots: MiniMascotProp[] = [];
  const steamSprites: THREE.Sprite[] = [];
  const floodLights: THREE.Light[] = [];
  const patrolPoints: THREE.Vector3[] = [];

  const addCol = (minX: number, maxX: number, minZ: number, maxZ: number): BoxCollider => {
    const c: BoxCollider = { minX, maxX, minZ, maxZ, enabled: true };
    colliders.push(c);
    return c;
  };

  const addWall = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, h / 2, z);
    m.receiveShadow = true;
    m.castShadow = castShadow;
    group.add(m);
    if (collide) addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    return m;
  };

  const makeExitGate = (x: number, z: number, initiallyUnlocked: boolean) => {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.2, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1e2529, metalness: 0.72, roughness: 0.42 })
    );
    frame.position.set(x, 1.6, z);
    group.add(frame);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.56),
      new THREE.MeshBasicMaterial({ map: tex.signExit })
    );
    sign.position.set(x, 3.45, z + 0.25);
    group.add(sign);

    const light = new THREE.PointLight(initiallyUnlocked ? 0x1ee3b6 : 0xe5383b, 1.5, 11, 2);
    light.position.set(x, 2.7, z + 1.0);
    group.add(light);

    return { door: frame, light };
  };

  const makeKeyPickup = (x: number, z: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0.95, z);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe3b341,
      metalness: 0.88,
      roughness: 0.22,
      emissive: 0x5c3e08,
      emissiveIntensity: 0.7,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), mat);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), mat);
    shaft.position.set(0.24, 0, 0);
    shaft.rotation.z = Math.PI / 2;
    const glow = new THREE.PointLight(0xffcf5c, 0.9, 6.5, 2);
    glow.position.y = 0.2;
    g.add(ring, shaft, glow);
    group.add(g);
    return g;
  };

  const makeVhsPickup = (x: number, z: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0.85, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.09, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.45, metalness: 0.3 })
    );
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.1, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xe5383b,
        emissive: 0x6b1012,
        emissiveIntensity: 0.8,
      })
    );
    const glow = new THREE.PointLight(0xe55c5e, 0.65, 4.5, 2);
    glow.position.y = 0.25;
    g.add(body, stripe, glow);
    group.add(g);
    return g;
  };

  const matTile = new THREE.MeshStandardMaterial({
    map: tex.lockerTile,
    roughness: 0.56,
    metalness: 0.12,
  });
  const matConcrete = new THREE.MeshStandardMaterial({
    map: tex.concrete,
    bumpMap: tex.concreteBump,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.06,
  });
  const matLocker = new THREE.MeshStandardMaterial({
    map: tex.lockerDoor,
    roughness: 0.45,
    metalness: 0.68,
  });
  const matWood = new THREE.MeshStandardMaterial({
    map: tex.woodShelf,
    roughness: 0.78,
    metalness: 0.04,
  });
  const matCeiling = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.96 });
  const matIron = new THREE.MeshStandardMaterial({
    color: 0x262c32,
    roughness: 0.48,
    metalness: 0.78,
  });

  const base: BuiltLevel = {
    group,
    colliders,
    bounds: { minX: -12, maxX: 12, minZ: -20, maxZ: 20 },
    spawn: new THREE.Vector3(0, 0, 14),
    spawnYaw: 0,
    zaaboolSpawn: new THREE.Vector3(0, 0, -10),
    refereeSpawn: null,
    exitPos: new THREE.Vector3(0, 0, -19),
    exitLight: null,
    exitDoor: null,
    exitUnlocked: !stage.hasKey && !stage.hasValves && !stage.hasButton,
    keyPos: null,
    keyMesh: null,
    keyCollected: false,
    tapePos: null,
    tapeId: null,
    tapeMesh: null,
    tapeCollected: false,
    lockerDoors,
    hideZones,
    shelves,
    valves,
    conveyors,
    sewingHammers,
    buttonMesh: null,
    buttonPos: null,
    buttonHit: false,
    miniMascots,
    steamSprites,
    floodLights,
    goalTargetPos: null,
    goalNetZ: -12,
    patrolPoints,
  };

  const addCeilingLight = (x: number, y: number, z: number, color: number, intensity: number, dist: number) => {
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.08, 0.25),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.set(x, y - 0.05, z);
    group.add(bulb);
    const pt = new THREE.PointLight(color, intensity, dist, 2);
    pt.position.set(x, y - 0.35, z);
    group.add(pt);
    floodLights.push(pt);
    return pt;
  };

  const sId: StageId = stage.id;

  // ════════════════════════════════════════════════════════════════
  // STAGE 1: غرف تبديل الملابس (Pitch-dark lockers & hiding)
  // ════════════════════════════════════════════════════════════════
  if (sId === 1) {
    base.bounds = { minX: -11.4, maxX: 11.4, minZ: -17.4, maxZ: 17.4 };
    base.spawn.set(0, 0, 15.0);
    base.zaaboolSpawn.set(-6.5, 0, -8.0);
    base.exitPos.set(0, 0, -17.6);
    patrolPoints.push(
      new THREE.Vector3(-6, 0, -8),
      new THREE.Vector3(6, 0, -6),
      new THREE.Vector3(6, 0, 7),
      new THREE.Vector3(-6, 0, 8),
      new THREE.Vector3(0, 0, 0)
    );

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 36), matTile);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 36), matCeiling);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 4.2;
    group.add(ceil);

    // Outer walls
    addWall(0, -18, 24, 4.2, 0.5, matTile);
    addWall(0, 18, 24, 4.2, 0.5, matTile);
    addWall(-12, 0, 0.5, 4.2, 36, matTile);
    addWall(12, 0, 0.5, 4.2, 36, matTile);

    // Rows of tall metal lockers with hinged doors
    [-5.5, 0, 5.5].forEach((rx) => {
      [-9, -2, 5].forEach((rz) => {
        if (rx === 0 && Math.abs(rz) < 4) return;
        addWall(rx, rz, 1.4, 2.35, 3.6, matIron, true);
        // Locker doors facing aisles
        [-1.1, 0, 1.1].forEach((dz) => {
          const side = rx < 0 ? 1 : -1;
          const pivot = new THREE.Group();
          pivot.position.set(rx + side * 0.72, 1.18, rz + dz - 0.45);
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.9), matLocker);
          door.position.set(0, 0, 0.45);
          pivot.add(door);
          group.add(pivot);
          lockerDoors.push({
            pivot,
            x: rx + side * 0.72,
            z: rz + dz,
            openAmt: 0,
            targetOpen: 0,
          });
        });
        // Wooden bench & hiding alcoves
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.48, 2.8), matWood);
        bench.position.set(rx + (rx <= 0 ? 1.8 : -1.8), 0.24, rz);
        group.add(bench);
        hideZones.push({ x: rx + (rx <= 0 ? 1.8 : -1.8), z: rz, radius: 1.9 });
      });
    });

    // Very dim dying emergency lamps
    addCeilingLight(0, 4.2, 12, 0x9ec5cc, 0.55, 11);
    addCeilingLight(-7, 4.2, -10, 0xd46b42, 0.4, 9);
    addCeilingLight(7, 4.2, 2, 0x79b2bc, 0.38, 9);

    // Key & VHS #01
    base.keyPos = new THREE.Vector3(8.5, 0, -11.5);
    base.keyMesh = makeKeyPickup(8.5, -11.5);
    base.tapeId = "vhs_1";
    base.tapePos = new THREE.Vector3(-8.5, 0, 10.5);
    base.tapeMesh = makeVhsPickup(-8.5, 10.5);

    const ex = makeExitGate(0, -17.65, false);
    base.exitDoor = ex.door;
    base.exitLight = ex.light;
    return base;
  }

  // ════════════════════════════════════════════════════════════════
  // STAGE 2: ممر الكؤوس (First direct chase + topple shelves)
  // ════════════════════════════════════════════════════════════════
  if (sId === 2) {
    base.bounds = { minX: -4.2, maxX: 4.2, minZ: -38.5, maxZ: 34.5 };
    base.spawn.set(0, 0, 32.0);
    base.zaaboolSpawn.set(0, 0, 40.5); // starts chasing right behind after opening beat!
    base.refereeSpawn = new THREE.Vector3(-3.3, 0, -6.0);
    base.exitPos.set(0, 0, -38.6);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 76), matTile);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 76), matCeiling);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 4.5;
    group.add(ceil);

    addWall(-5.0, 0, 0.5, 4.5, 76, matConcrete);
    addWall(5.0, 0, 0.5, 4.5, 76, matConcrete);
    addWall(0, 36.5, 10, 4.5, 0.5, matConcrete);
    addWall(0, -39, 10, 4.5, 0.5, matConcrete);

    // Display pedestals with gold trophies + shattered glass shards on floor
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xcfa23e, metalness: 0.9, roughness: 0.22 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xaadbe0,
      transparent: true,
      opacity: 0.55,
      roughness: 0.08,
      metalness: 0.25,
    });
    for (let z = 24; z >= -30; z -= 8) {
      [-3.8, 3.8].forEach((sx) => {
        addWall(sx, z, 1.0, 1.15, 1.2, matWood, true);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.5, 10), goldMat);
        cup.position.set(sx, 1.45, z);
        group.add(cup);
      });
      // Shattered glass shards across corridor floor
      for (let sh = 0; sh < 5; sh++) {
        const shard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.18), glassMat);
        shard.position.set((Math.random() - 0.5) * 5.2, 0.015, z + (Math.random() - 0.5) * 3.5);
        shard.rotation.y = Math.random() * Math.PI;
        group.add(shard);
      }
      addCeilingLight(0, 4.5, z, 0xffd28c, 0.95, 15);
    }

    // 3 Toppleable wooden shelves across corridor (hit with ball R2 or E!)
    [16, 0, -18].forEach((sz, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const pivot = new THREE.Group();
      pivot.position.set(side * 2.55, 0, sz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.1, 2.2), matWood);
      body.position.set(0, 1.55, 0);
      body.castShadow = castShadow;
      pivot.add(body);
      // Glowing marker strip so player spots it instantly during chase
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(1.16, 0.14, 2.26),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      strip.position.y = 1.65;
      pivot.add(strip);
      group.add(pivot);
      const col = addCol(-2.8, 2.8, sz - 0.9, sz + 0.9);
      col.enabled = false; // blocks Zaabool after falling!
      shelves.push({
        mesh: pivot,
        x: side * 2.55,
        z: sz,
        fallen: false,
        fallProgress: 0,
        collider: col,
        hitRadius: 2.3,
      });
    });

    base.tapeId = "vhs_2";
    base.tapePos = new THREE.Vector3(2.8, 0, -8);
    base.tapeMesh = makeVhsPickup(2.8, -8);

    const ex = makeExitGate(0, -38.6, true);
    base.exitDoor = ex.door;
    base.exitLight = ex.light;
    return base;
  }

  // ════════════════════════════════════════════════════════════════
  // STAGE 3: حمامات اللاعبين (Dense steam + mimic voices + 2 valves)
  // ════════════════════════════════════════════════════════════════
  if (sId === 3) {
    base.bounds = { minX: -12.4, maxX: 12.4, minZ: -15.4, maxZ: 15.4 };
    base.spawn.set(0, 0, 13.0);
    base.zaaboolSpawn.set(8.0, 0, -8.5);
    base.exitPos.set(0, 0, -15.6);
    patrolPoints.push(
      new THREE.Vector3(-8, 0, -9),
      new THREE.Vector3(8, 0, -9),
      new THREE.Vector3(8, 0, 7),
      new THREE.Vector3(-8, 0, 7)
    );

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 32), matTile);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 32), matCeiling);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 4.2;
    group.add(ceil);

    addWall(0, -16, 26, 4.2, 0.5, matTile);
    addWall(0, 16, 26, 4.2, 0.5, matTile);
    addWall(-13, 0, 0.5, 4.2, 32, matTile);
    addWall(13, 0, 0.5, 4.2, 32, matTile);

    // Shower stalls divider walls
    addWall(-4.5, 4, 0.4, 3.0, 10, matTile);
    addWall(4.5, -2, 0.4, 3.0, 10, matTile);
    addWall(0, -7, 8, 3.0, 0.4, matTile);
    hideZones.push({ x: -8.5, z: 4, radius: 2.2 }, { x: 8.5, z: -2, radius: 2.2 });

    // Overhead pipes & cold teal flickering lights
    addCeilingLight(-7, 4.2, -9, 0x62c7cf, 0.9, 14);
    addCeilingLight(7, 4.2, 8, 0x62c7cf, 0.85, 14);
    addCeilingLight(0, 4.2, 0, 0x8ad6db, 0.72, 13);

    // Thick billowing steam puffs!
    for (let i = 0; i < 36; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex.steamPuff,
          transparent: true,
          opacity: 0.28 + Math.random() * 0.22,
          depthWrite: false,
        })
      );
      sp.position.set(
        (Math.random() - 0.5) * 22,
        1.1 + Math.random() * 2.2,
        (Math.random() - 0.5) * 26
      );
      const sc = 4.2 + Math.random() * 3.8;
      sp.scale.set(sc, sc, 1);
      group.add(sp);
      steamSprites.push(sp);
    }

    // 2 Red Steam Valves (turn off with E or ball R2!)
    [
      [-10.2, -10.5],
      [10.2, 6.5],
    ].forEach(([vx, vz]) => {
      const vg = new THREE.Group();
      vg.position.set(vx, 1.5, vz);
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.08, 8, 18),
        new THREE.MeshStandardMaterial({
          color: 0xd93838,
          emissive: 0x5c0c0c,
          emissiveIntensity: 0.85,
          roughness: 0.35,
          metalness: 0.55,
        })
      );
      const glow = new THREE.PointLight(0xff4a4a, 1.1, 8, 2);
      vg.add(wheel, glow);
      group.add(vg);
      valves.push({ mesh: vg, x: vx, z: vz, closed: false });
    });

    base.tapeId = "vhs_3";
    base.tapePos = new THREE.Vector3(-10, 0, 10.5);
    base.tapeMesh = makeVhsPickup(-10, 10.5);

    const ex = makeExitGate(0, -15.65, false);
    base.exitDoor = ex.door;
    base.exitLight = ex.light;
    return base;
  }

  // ════════════════════════════════════════════════════════════════
  // STAGE 4: مصنع التمائم (Conveyors + sewing machines + mini mascots + R2 button)
  // ════════════════════════════════════════════════════════════════
  if (sId === 4) {
    base.bounds = { minX: -12.4, maxX: 12.4, minZ: -20.4, maxZ: 20.4 };
    base.spawn.set(0, 0, 18.0);
    base.zaaboolSpawn.set(8.5, 0, -4.0);
    base.exitPos.set(0, 0, -20.6);
    patrolPoints.push(
      new THREE.Vector3(-8, 0, -12),
      new THREE.Vector3(8, 0, -12),
      new THREE.Vector3(8, 0, 10),
      new THREE.Vector3(-8, 0, 10)
    );

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 42), matConcrete);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 42), matCeiling);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 5.4;
    group.add(ceil);

    addWall(0, -21, 26, 5.4, 0.5, matConcrete);
    addWall(0, 21, 26, 5.4, 0.5, matConcrete);
    addWall(-13, 0, 0.5, 5.4, 42, matConcrete);
    addWall(13, 0, 0.5, 5.4, 42, matConcrete);

    // 2 Moving conveyor belts pushing the player sideways!
    [
      { z: 6, vx: 3.1, vz: 0 },
      { z: -6, vx: -3.4, vz: 0 },
    ].forEach((c) => {
      const cTex = tex.conveyor.clone();
      cTex.needsUpdate = true;
      const cMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.65, metalness: 0.35 });
      const belt = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 3.8), cMat);
      belt.position.set(0, 0.07, c.z);
      group.add(belt);
      conveyors.push({
        minX: -10,
        maxX: 10,
        minZ: c.z - 1.9,
        maxZ: c.z + 1.9,
        vx: c.vx,
        vz: c.vz,
        mat: cMat,
      });
    });

    // 3 Giant animated sewing machine pistons
    [-6, 0, 6].forEach((hx, i) => {
      const gantry = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), matIron);
      gantry.position.set(hx, 2.6, i === 1 ? -6 : 6);
      group.add(gantry);
      const hammer = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x8f9aa3, metalness: 0.88, roughness: 0.25 })
      );
      hammer.rotation.x = Math.PI;
      hammer.position.set(hx, 3.0, i === 1 ? -4.2 : 4.2);
      group.add(hammer);
      sewingHammers.push({ mesh: hammer, baseY: 2.9, phase: i * 1.9 });
    });

    // 4 Mini mascot dolls that crawl & grab player's ankles (blast with R2!)
    [
      [-7, 11],
      [7, 1],
      [-5, -10],
      [6, -13],
    ].forEach(([mx, mz]) => {
      const dm = buildMiniMascot(tex);
      dm.position.set(mx, 0, mz);
      group.add(dm);
      miniMascots.push({ mesh: dm, x: mx, z: mz, homeX: mx, homeZ: mz, stunTimer: 0 });
    });

    // Distant green elevated power button — shoot it with the BALL (R2)!
    const btnPos = new THREE.Vector3(-9.2, 2.8, -19.2);
    const btnMat = new THREE.MeshStandardMaterial({
      color: 0x1ee3b6,
      emissive: 0x0e8f6d,
      emissiveIntensity: 1.25,
    });
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.25, 18), btnMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.copy(btnPos);
    const btnGlow = new THREE.PointLight(0x1ee3b6, 1.5, 13, 2);
    btnGlow.position.set(btnPos.x, btnPos.y, btnPos.z + 1.1);
    group.add(btn, btnGlow);
    base.buttonMesh = btn;
    base.buttonPos = btnPos;

    addCeilingLight(0, 5.4, 12, 0xffaa55, 1.2, 18);
    addCeilingLight(0, 5.4, 0, 0xff8c42, 1.0, 18);
    addCeilingLight(0, 5.4, -14, 0xffaa55, 1.2, 18);

    base.tapeId = "vhs_4";
    base.tapePos = new THREE.Vector3(10.5, 0, 14.5);
    base.tapeMesh = makeVhsPickup(10.5, 14.5);

    const ex = makeExitGate(0, -20.6, false);
    base.exitDoor = ex.door;
    base.exitLight = ex.light;
    return base;
  }

  // ════════════════════════════════════════════════════════════════
  // STAGE 5: أنفاق تحت الملعب (Flooded noise-sensitive maze!)
  // ════════════════════════════════════════════════════════════════
  if (sId === 5) {
    base.bounds = { minX: -14.4, maxX: 14.4, minZ: -17.4, maxZ: 17.4 };
    base.spawn.set(0, 0, 15.0);
    base.zaaboolSpawn.set(-9.0, 0, -10.0);
    base.refereeSpawn = new THREE.Vector3(9.5, 0, -4.0);
    base.exitPos.set(0, 0, -17.6);
    patrolPoints.push(
      new THREE.Vector3(-10, 0, -12),
      new THREE.Vector3(10, 0, -12),
      new THREE.Vector3(10, 0, 8),
      new THREE.Vector3(-10, 0, 8)
    );

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 36), matConcrete);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    // Flooded shimmering dark water layer!
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 36),
      new THREE.MeshStandardMaterial({
        color: 0x0c2730,
        roughness: 0.08,
        metalness: 0.78,
        transparent: true,
        opacity: 0.72,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.06;
    group.add(water);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(30, 36), matCeiling);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 3.9;
    group.add(ceil);

    addWall(0, -18, 30, 3.9, 0.5, matConcrete);
    addWall(0, 18, 30, 3.9, 0.5, matConcrete);
    addWall(-15, 0, 0.5, 3.9, 36, matConcrete);
    addWall(15, 0, 0.5, 3.9, 36, matConcrete);

    // Concrete maze pillars
    [
      [-7, 6],
      [7, 6],
      [0, 0],
      [-7, -6],
      [7, -6],
    ].forEach(([px, pz]) => {
      addWall(px, pz, 4.4, 3.9, 4.4, matConcrete, true);
    });

    addCeilingLight(-10, 3.9, 10, 0x3ba8b8, 0.85, 14);
    addCeilingLight(10, 3.9, -10, 0x3ba8b8, 0.85, 14);
    addCeilingLight(0, 3.9, -14, 0x1ee3b6, 0.75, 12);

    base.keyPos = new THREE.Vector3(-11.5, 0, -13.5);
    base.keyMesh = makeKeyPickup(-11.5, -13.5);
    base.tapeId = "vhs_5";
    base.tapePos = new THREE.Vector3(11.5, 0, 11.5);
    base.tapeMesh = makeVhsPickup(11.5, 11.5);

    const ex = makeExitGate(0, -17.65, false);
    base.exitDoor = ex.door;
    base.exitLight = ex.light;
    return base;
  }

  // ════════════════════════════════════════════════════════════════
  // STAGE 6: المدرجات (Open stadium stands + rhythmic floodlight blackouts!)
  // ════════════════════════════════════════════════════════════════
  if (sId === 6) {
    base.bounds = { minX: -18.4, maxX: 18.4, minZ: -28.4, maxZ: 28.4 };
    base.spawn.set(0, 0, 25.0);
    base.zaaboolSpawn.set(0, 0, -18.0);
    base.refereeSpawn = new THREE.Vector3(4.5, 0, 2.0);
    base.exitPos.set(0, 0, -28.6);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 62), matConcrete);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    // Outer stadium concrete perimeter walls (no floating void!)
    addWall(0, -29, 40, 8, 0.8, matConcrete);
    addWall(0, 29, 40, 8, 0.8, matConcrete);
    addWall(-19, 0, 0.8, 8, 60, matConcrete);
    addWall(19, 0, 0.8, 8, 60, matConcrete);

    // Tiered bleachers rows along sides
    const seatColors = [0x1c3d66, 0x26292e, 0x5c2224];
    for (let r = 0; r < 4; r++) {
      const m = new THREE.MeshStandardMaterial({ color: seatColors[r % 3], roughness: 0.78 });
      const bL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9 + r * 0.7, 50), m);
      bL.position.set(-14.5 - r * 0.6, (0.9 + r * 0.7) / 2, 0);
      group.add(bL);
      const bR = bL.clone();
      bR.position.x = 14.5 + r * 0.6;
      group.add(bR);
    }

    // Cover barriers along the wide concourse
    [12, 0, -12].forEach((bz, i) => {
      addWall(i % 2 === 0 ? -4.5 : 4.5, bz, 6.2, 2.2, 1.0, matConcrete, true);
      hideZones.push({ x: i % 2 === 0 ? -4.5 : 4.5, z: bz + 1.8, radius: 2.0 });
    });

    // Overhead stadium floodlight towers (toggle ON/OFF every few seconds!)
    [
      [-15, 13, 15],
      [15, 13, 15],
      [-15, 13, -15],
      [15, 13, -15],
    ].forEach(([fx, fy, fz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, fy, 8), matIron);
      pole.position.set(fx, fy / 2, fz);
      group.add(pole);
      const spot = new THREE.SpotLight(0xd9ebff, 2.6, 65, Math.PI / 2.2, 0.55, 1.1);
      spot.position.set(fx, fy, fz);
      spot.target.position.set(0, 0, fz * 0.3);
      group.add(spot, spot.target);
      floodLights.push(spot);
    });

    const ex = makeExitGate(0, -28.6, true);
    base.exitDoor = ex.door;
    base.exitLight = ex.light;
    return base;
  }

  // ════════════════════════════════════════════════════════════════
  // STAGE 7: المباراة الأخيرة — ركلات ترجيح ضد زعبول!
  // ════════════════════════════════════════════════════════════════
  base.bounds = { minX: -12, maxX: 12, minZ: -16, maxZ: 14 };
  base.spawn.set(0, 0, 1.2); // penalty spot!
  base.spawnYaw = 0; // looking straight at -Z goal!
  base.zaaboolSpawn.set(0, 0, -10.4); // giant 3m goalkeeper on goal line!
  base.goalTargetPos = new THREE.Vector3(0, 1.4, -11.0);
  base.goalNetZ = -11.5;

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 86),
    new THREE.MeshStandardMaterial({ map: tex.pitchGrass, roughness: 0.92, metalness: 0.02 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  group.add(pitch);

  // Faded chalk penalty markings
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0xd9d4c6,
    transparent: true,
    opacity: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const penLine = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.25), lineMat);
  penLine.rotation.x = -Math.PI / 2;
  penLine.position.set(0, 0.02, -11.0);
  group.add(penLine);
  const penBoxTop = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.22), lineMat);
  penBoxTop.rotation.x = -Math.PI / 2;
  penBoxTop.position.set(0, 0.02, 2.5);
  group.add(penBoxTop);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), lineMat);
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(0, 0.025, -0.2);
  group.add(spot);

  // Goal frame (7.6m wide x 3.2m tall for dramatic 3m Zaabool!)
  const postMat = new THREE.MeshStandardMaterial({ color: 0xe6e6e6, roughness: 0.35, metalness: 0.55 });
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 12), postMat);
  postL.position.set(-4.0, 1.7, -11.0);
  const postR = postL.clone();
  postR.position.x = 4.0;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 8.2, 12), postMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 3.4, -11.0);
  const net = new THREE.Mesh(
    new THREE.BoxGeometry(8.0, 3.4, 1.8),
    new THREE.MeshBasicMaterial({ color: 0xccd4db, wireframe: true, transparent: true, opacity: 0.32 })
  );
  net.position.set(0, 1.7, -11.95);
  group.add(postL, postR, bar, net);

  // Stadium academy sign & haunting empty stands bowl behind goal
  const standBack = new THREE.Mesh(
    new THREE.BoxGeometry(48, 12, 6),
    new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.9 })
  );
  standBack.position.set(0, 6, -24);
  group.add(standBack);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 3.8),
    new THREE.MeshStandardMaterial({
      map: tex.signStadium,
      emissive: 0x261d0f,
      emissiveIntensity: 0.55,
    })
  );
  sign.position.set(0, 7.6, -20.8);
  group.add(sign);

  // Dramatic stadium floodlights illuminating Zaabool
  [
    [-16, 15, -6],
    [16, 15, -6],
  ].forEach(([fx, fy, fz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, fy, 8), matIron);
    pole.position.set(fx, fy / 2, fz);
    group.add(pole);
    const sp = new THREE.SpotLight(0xd9e8ff, 3.2, 65, Math.PI / 2.6, 0.45, 0.9);
    sp.position.set(fx, fy, fz);
    sp.target.position.set(0, 1.4, -10.5);
    group.add(sp, sp.target);
    floodLights.push(sp);
  });

  return base;
}
