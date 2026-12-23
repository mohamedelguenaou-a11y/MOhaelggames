import * as THREE from "three";
import {
  buildCeilingPipe,
  buildHangingCable,
  buildLabComputer,
  buildVexor,
  buildGrimlock,
  buildSaveTerminal,
  buildVolumetricShaft,
} from "./models";
import { DreamTextures } from "./textures";
import { ChapterId, ChapterInfo } from "./types";
import { buildExtraChapter } from "./levels_ch3_10";

export interface BoxCol {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface GrabTarget {
  id: string;
  mesh: THREE.Object3D;
  hitPos: THREE.Vector3;
  kind:
    | "keycard"
    | "cell"
    | "power_source"
    | "power_node"
    | "lock_switch"
    | "memory"
    | "tape"
    | "note"
    | "save_point"
    | "generator"
    | "badge"
    | "reception_door"
    | "surveillance"
    | "elec_panel"
    | "prod_line"
    | "machine_part"
    | "color_btn"
    | "control_room"
    | "fuse"
    | "carousel_switch"
    | "code_btn"
    | "school_key"
    | "archive_file"
    | "turbine_key"
    | "junction"
    | "core_key"
    | "pillar";
  handPref?: "blue" | "green" | "any";
  done: boolean;
  label: string;
  tapeId?: string;
  noteId?: string;
  invId?: string;
  invName?: string;
  invDesc?: string;
  invColor?: string;
  lineIndex?: number;
  colorKey?: "blue" | "red" | "green" | "yellow";
  codeNum?: number;
}

export interface BuiltDreamChapter {
  group: THREE.Group;
  colliders: BoxCol[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: THREE.Vector3;
  exitPos: THREE.Vector3;
  exitLight: THREE.PointLight | null;
  exitUnlocked: boolean;
  targets: GrabTarget[];
  monster: THREE.Group | null;
  extraMonsters: { mesh: THREE.Group; speed: number }[];
  monsterSpeed: number;
  monsterActive: boolean;
  monsterHome: THREE.Vector3;
  mrMoonHero: THREE.Group | null;
  carouselGroup: THREE.Group | null;
  carouselActive: boolean;
  dustSystem: THREE.Points;
  rainSystem: THREE.Points | null;
  footprintsGroup: THREE.Group | null;
  receptionDoorMesh: THREE.Mesh | null;
  receptionDoorCol: BoxCol | null;
  receptionOpen: boolean;
  controlDoorMesh: THREE.Mesh | null;
  controlDoorCol: BoxCol | null;
  controlOpen: boolean;
  conveyorTexClones: THREE.CanvasTexture[];
  conveyorRunning: boolean[];
  conveyorLights: THREE.PointLight[];
  surveillanceScreenMat: THREE.MeshBasicMaterial | null;
  vexorCutscene: THREE.Group | null;
  receptionLight: THREE.PointLight | null;
  colorBtnMats: Record<string, THREE.MeshStandardMaterial>;
  flickerLights: { light: THREE.PointLight; baseInt: number; seed: number }[];
  volShafts: THREE.Mesh[];
  disposeExtra: () => void;
}

export interface LevelHelpers {
  addCol: (minX: number, maxX: number, minZ: number, maxZ: number) => BoxCol;
  addWall: (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide?: boolean
  ) => THREE.Mesh;
  makeTarget: (
    id: string,
    x: number,
    y: number,
    z: number,
    kind: GrabTarget["kind"],
    colorHex: number,
    label: string,
    handPref?: GrabTarget["handPref"],
    extra?: Partial<GrabTarget>
  ) => GrabTarget;
  makeExitDoor: (x: number, z: number) => THREE.PointLight;
  addSaveAndNote: (saveX: number, saveZ: number, noteX: number, noteY: number, noteZ: number, chId: ChapterId) => void;
  mats: {
    checkered: THREE.MeshStandardMaterial;
    factory: THREE.MeshStandardMaterial;
    brick: THREE.MeshStandardMaterial;
    teal: THREE.MeshStandardMaterial;
    ceil: THREE.MeshStandardMaterial;
    steel: THREE.MeshStandardMaterial;
    slate: THREE.MeshStandardMaterial;
    kidBox: THREE.MeshStandardMaterial;
    wood: THREE.MeshStandardMaterial;
    labFloor: THREE.MeshStandardMaterial;
  };
}

export function buildDreamChapter(
  ch: ChapterInfo,
  tex: DreamTextures,
  castShadow: boolean
): BuiltDreamChapter {
  const group = new THREE.Group();
  const colliders: BoxCol[] = [];
  const targets: GrabTarget[] = [];
  const extraTex: THREE.Texture[] = [];

  const addCol = (minX: number, maxX: number, minZ: number, maxZ: number): BoxCol => {
    const col = { minX, maxX, minZ, maxZ };
    colliders.push(col);
    return col;
  };

  const addWall = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, h / 2, z);
    m.receiveShadow = true;
    m.castShadow = castShadow;
    group.add(m);
    if (collide) addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    return m;
  };

  const makeTarget = (
    id: string,
    x: number,
    y: number,
    z: number,
    kind: GrabTarget["kind"],
    colorHex: number,
    label: string,
    handPref: GrabTarget["handPref"] = "any",
    extra?: Partial<GrabTarget>
  ): GrabTarget => {
    let g: THREE.Object3D;
    if (kind === "save_point") {
      g = buildSaveTerminal(tex);
      g.position.set(x, 0, z);
    } else {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: kind === "color_btn" || kind === "code_btn" ? 0.95 : 0.72,
        roughness: 0.3,
        metalness: 0.45,
      });
      const core = new THREE.Mesh(
        kind === "tape"
          ? new THREE.BoxGeometry(0.42, 0.14, 0.28)
          : kind === "note"
            ? new THREE.PlaneGeometry(0.46, 0.56)
            : kind === "power_source" || kind === "power_node" || kind === "color_btn" || kind === "code_btn"
              ? new THREE.CylinderGeometry(0.42, 0.44, 0.26, 16)
              : kind === "machine_part"
                ? new THREE.TorusGeometry(0.34, 0.12, 10, 18)
                : kind === "fuse" || kind === "turbine_key" || kind === "core_key"
                  ? new THREE.CylinderGeometry(0.18, 0.18, 0.62, 12)
                  : kind === "generator" || kind === "elec_panel" || kind === "carousel_switch"
                    ? new THREE.BoxGeometry(0.85, 1.05, 0.45)
                    : kind === "surveillance"
                      ? new THREE.BoxGeometry(0.9, 0.45, 0.4)
                      : kind === "reception_door" || kind === "control_room" || kind === "junction"
                        ? new THREE.BoxGeometry(0.58, 0.68, 0.24)
                        : kind === "prod_line"
                          ? new THREE.BoxGeometry(0.55, 0.72, 0.42)
                          : kind === "badge"
                            ? new THREE.BoxGeometry(0.52, 0.06, 0.34)
                            : kind === "pillar"
                              ? new THREE.CylinderGeometry(0.5, 0.56, 2.2, 14)
                              : kind === "lock_switch"
                                ? new THREE.BoxGeometry(0.75, 0.75, 0.28)
                                : new THREE.BoxGeometry(0.48, 0.36, 0.18),
        kind === "badge"
          ? new THREE.MeshStandardMaterial({
              map: tex.yassinBadge,
              emissive: 0x3b82f6,
              emissiveIntensity: 0.45,
              roughness: 0.35,
            })
          : kind === "note"
            ? new THREE.MeshStandardMaterial({
                map: tex.noteTex,
                emissive: 0xb59b62,
                emissiveIntensity: 0.35,
                side: THREE.DoubleSide,
              })
            : mat
      );
      if (kind === "power_source" || kind === "power_node" || kind === "color_btn" || kind === "code_btn") {
        core.rotation.x = Math.PI / 2;
      }
      const glow = new THREE.PointLight(colorHex, kind === "note" ? 1.05 : 1.5, 9, 2);
      glow.position.set(0, 0.2, 0.7);
      grp.add(core, glow);
      g = grp;
    }
    group.add(g);

    const t: GrabTarget = {
      id,
      mesh: g,
      hitPos: new THREE.Vector3(x, kind === "save_point" ? 1.15 : y, z),
      kind,
      handPref,
      done: false,
      label,
      ...extra,
    };
    targets.push(t);
    return t;
  };

  const makeExitDoor = (x: number, z: number) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 3.8, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1a2228, metalness: 0.72, roughness: 0.4 })
    );
    door.position.set(x, 1.9, z);
    group.add(door);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.76),
      new THREE.MeshBasicMaterial({ map: tex.exitSign })
    );
    sign.position.set(x, 4.15, z + 0.26);
    group.add(sign);

    const light = new THREE.PointLight(0xe5383b, 2.0, 12, 2);
    light.position.set(x, 3.1, z + 1.4);
    group.add(light);
    return light;
  };

  const addSaveAndNote = (
    saveX: number,
    saveZ: number,
    noteX: number,
    noteY: number,
    noteZ: number,
    chId: ChapterId
  ) => {
    makeTarget(`save_${chId}`, saveX, 1.15, saveZ, "save_point", 0x1ee3b6, "نقطة حفظ التقدم");
    makeTarget(`note_${chId}`, noteX, noteY, noteZ, "note", 0xfde68a, `ملاحظة الفصل ${chId}`, "any", {
      noteId: `note_${chId}`,
    });
  };

  const mats = {
    checkered: new THREE.MeshStandardMaterial({
      map: tex.checkeredTile,
      normalMap: tex.tileNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: tex.tileRoughness,
      roughness: 0.72,
      metalness: 0.12,
    }),
    factory: new THREE.MeshStandardMaterial({
      map: tex.factoryFloor,
      normalMap: tex.concreteNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: tex.concreteRoughness,
      roughness: 0.85,
      metalness: 0.24,
    }),
    brick: new THREE.MeshStandardMaterial({
      map: tex.brickWall,
      normalMap: tex.brickNormal,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughness: 0.9,
      metalness: 0.05,
    }),
    teal: new THREE.MeshStandardMaterial({
      map: tex.tealWall,
      normalMap: tex.concreteNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.82,
      metalness: 0.08,
    }),
    ceil: new THREE.MeshStandardMaterial({
      color: 0x0c1117,
      normalMap: tex.concreteNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.94,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x2a333c,
      map: tex.metalRustAlbedo,
      normalMap: tex.metalNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: tex.metalRoughness,
      roughness: 0.56,
      metalness: 0.82,
    }),
    slate: new THREE.MeshStandardMaterial({
      color: 0x182532,
      normalMap: tex.concreteNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughness: 0.72,
      metalness: 0.28,
    }),
    kidBox: new THREE.MeshStandardMaterial({
      map: tex.kidBoxTex,
      normalMap: tex.concreteNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.82,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: tex.woodAlbedo,
      normalMap: tex.woodNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.84,
    }),
    labFloor: new THREE.MeshPhysicalMaterial({
      color: 0x0c202e,
      normalMap: tex.tileNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: tex.tileRoughness,
      roughness: 0.28,
      metalness: 0.42,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    }),
  };

  // Ambient dust motes
  const dCount = 140;
  const dPos = new Float32Array(dCount * 3);
  for (let i = 0; i < dCount; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 32;
    dPos[i * 3 + 1] = Math.random() * 8;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  const dustSystem = new THREE.Points(
    dGeo,
    new THREE.PointsMaterial({ map: tex.dust, size: 0.15, transparent: true, opacity: 0.36, depthWrite: false })
  );
  group.add(dustSystem);

  const built: BuiltDreamChapter = {
    group,
    colliders,
    bounds: { minX: -12, maxX: 12, minZ: -16, maxZ: 16 },
    spawn: new THREE.Vector3(0, 0, 12),
    exitPos: new THREE.Vector3(0, 0, -15.5),
    exitLight: null,
    exitUnlocked: false,
    targets,
    monster: null,
    extraMonsters: [],
    monsterSpeed: 2.5,
    monsterActive: false,
    monsterHome: new THREE.Vector3(0, 0, -8),
    mrMoonHero: null,
    carouselGroup: null,
    carouselActive: true,
    dustSystem,
    rainSystem: null,
    footprintsGroup: null,
    receptionDoorMesh: null,
    receptionDoorCol: null,
    receptionOpen: false,
    controlDoorMesh: null,
    controlDoorCol: null,
    controlOpen: false,
    conveyorTexClones: [],
    conveyorRunning: [false, false, false],
    conveyorLights: [],
    surveillanceScreenMat: null,
    vexorCutscene: null,
    receptionLight: null,
    colorBtnMats: {},
    flickerLights: [],
    volShafts: [],
    disposeExtra: () => {
      extraTex.forEach((t) => t.dispose());
    },
  };

  const helpers: LevelHelpers = {
    addCol,
    addWall,
    makeTarget,
    makeExitDoor,
    addSaveAndNote,
    mats,
  };

  const cid: ChapterId = ch.id;

  // ════════════════════════════════════════════════════════════════
  // CH 1: العودة إلى أرض الأحلام
  // ════════════════════════════════════════════════════════════════
  if (cid === 1) {
    built.bounds = { minX: -13.1, maxX: 13.1, minZ: -18.8, maxZ: 21.0 };
    built.spawn.set(0, 0, 19.2);
    built.exitPos.set(0, 0, -19.2);

    const yardFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 12),
      new THREE.MeshStandardMaterial({ color: 0x0e1821, roughness: 0.35, metalness: 0.25 })
    );
    yardFloor.rotation.x = -Math.PI / 2;
    yardFloor.position.set(0, 0, 16.5);
    group.add(yardFloor);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 32), mats.checkered);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -4.5);
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 32), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 6.8, -4.5);
    group.add(ceil);

    addWall(0, -19.8, 28, 6.8, 0.5, mats.teal);
    addWall(-14, 0, 0.5, 6.8, 42, mats.teal);
    addWall(14, 0, 0.5, 6.8, 42, mats.teal);

    addWall(-8.6, 11.2, 10.8, 6.8, 0.6, mats.slate);
    addWall(8.6, 11.2, 10.8, 6.8, 0.6, mats.slate);
    const gateHeader = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.8, 0.6), mats.slate);
    gateHeader.position.set(0, 5.4, 11.2);
    group.add(gateHeader);

    const welcome = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 3.35),
      new THREE.MeshStandardMaterial({ map: tex.welcomeSign, emissive: 0x3b2a10, emissiveIntensity: 0.55 })
    );
    welcome.position.set(0, 5.2, 11.6);
    group.add(welcome);

    const yardLamp = new THREE.PointLight(0x7cc4ff, 2.6, 22, 1.5);
    yardLamp.position.set(0, 6.0, 15.5);
    group.add(yardLamp);

    const rCount = 340;
    const rPos = new Float32Array(rCount * 3);
    for (let i = 0; i < rCount; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 26;
      rPos[i * 3 + 1] = Math.random() * 11;
      rPos[i * 3 + 2] = 11.4 + Math.random() * 10.5;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
    const rainSystem = new THREE.Points(
      rGeo,
      new THREE.PointsMaterial({ color: 0x9ec9e8, size: 0.08, transparent: true, opacity: 0.58 })
    );
    group.add(rainSystem);
    built.rainSystem = rainSystem;

    const recLight = new THREE.PointLight(0xffe0b2, 0.45, 24, 1.6);
    recLight.position.set(0, 5.5, 2.5);
    group.add(recLight);
    built.receptionLight = recLight;

    [
      [-13.65, 3.0, 2.0, Math.PI / 2],
      [-13.65, 3.0, -3.0, Math.PI / 2],
      [13.65, 3.0, 2.0, -Math.PI / 2],
      [13.65, 3.0, -3.0, -Math.PI / 2],
    ].forEach(([px, py, pz, ry]) => {
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 3.1),
        new THREE.MeshStandardMaterial({ map: tex.posterTex, roughness: 0.7 })
      );
      poster.position.set(px, py, pz);
      poster.rotation.y = ry;
      group.add(poster);
    });

    const grimlock = buildGrimlock(tex);
    grimlock.name = "showcase_grimlock";
    grimlock.position.set(-4.6, 0, -1.8);
    grimlock.rotation.y = 0.55;
    group.add(grimlock);
    const grimlockRim = new THREE.PointLight(0xffb74d, 1.85, 11, 1.8);
    grimlockRim.position.set(-6.4, 4.4, -3.4);
    group.add(grimlockRim);
    addCol(-6.1, -3.1, -3.2, -0.4);

    const toyCols = [0xc93b3b, 0x3b6cc9, 0xd4a428, 0x3b996c];
    [
      [-8.5, 0.5, 8.2],
      [-9.6, 0.5, 7.6],
      [8.6, 0.5, 1.0],
      [9.4, 1.1, 1.2],
      [10.2, 0.5, 6.2],
    ].forEach(([tx, ty, tz], i) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 1.0, 1.0),
        i % 2 === 0 ? mats.kidBox : new THREE.MeshStandardMaterial({ color: toyCols[i % 4], roughness: 0.65 })
      );
      b.position.set(tx, ty, tz);
      group.add(b);
    });

    addWall(5.4, 4.2, 3.8, 1.05, 1.5, mats.steel);
    makeTarget("ch1_badge", 5.4, 1.38, 4.2, "badge", 0x3b82f6, "بطاقة الموظف (ياسين)", "any", {
      invId: "inv_yassin_badge",
      invName: "بطاقة موظف — ياسين",
      invDesc: "بطاقة دخول قديمة عُثر عليها فوق مكتب الاستقبال.",
      invColor: "#60A5FA",
    });
    makeTarget("ch1_gen", -11.5, 1.55, 5.2, "generator", 0xf59e0b, "تشغيل مولد الكهرباء");
    makeTarget("tape_1", 10.2, 1.35, 6.2, "tape", 0xe5383b, "تسجيل صوتي #01", "any", { tapeId: "dl_tape_1" });
    addSaveAndNote(10.8, -2.6, 5.4, 1.4, 2.8, 1);

    addWall(-8.2, -6.8, 11.6, 6.8, 0.55, mats.teal);
    addWall(8.2, -6.8, 11.6, 6.8, 0.55, mats.teal);
    const doorTop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 0.55), mats.teal);
    doorTop.position.set(0, 5.3, -6.8);
    group.add(doorTop);

    const recDoor = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 3.8, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x202c36, metalness: 0.72, roughness: 0.38 })
    );
    recDoor.position.set(0, 1.9, -6.8);
    group.add(recDoor);
    built.receptionDoorMesh = recDoor;
    built.receptionDoorCol = addCol(-2.4, 2.4, -7.1, -6.5);
    makeTarget("ch1_door", 0, 1.9, -6.25, "reception_door", 0xec4899, "فتح باب الاستقبال");

    addWall(0, -13.6, 4.0, 1.05, 1.4, mats.steel);
    const crtFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.1, 0.35), mats.steel);
    crtFrame.position.set(0, 2.25, -13.8);
    group.add(crtFrame);
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x09131c });
    const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.75), screenMat);
    crtScreen.position.set(0, 2.25, -13.6);
    group.add(crtScreen);
    built.surveillanceScreenMat = screenMat;
    makeTarget("ch1_surv", 0, 1.45, -12.6, "surveillance", 0x22c55e, "تشغيل نظام المراقبة");

    const fpGroup = new THREE.Group();
    const fpMat = new THREE.MeshBasicMaterial({
      map: tex.footprintsTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), fpMat);
      decal.rotation.x = -Math.PI / 2;
      decal.rotation.z = Math.PI;
      decal.position.set(i % 2 === 0 ? -0.18 : 0.18, 0.04, -11.4 + i * 1.15);
      fpGroup.add(decal);
    }
    fpGroup.visible = false;
    group.add(fpGroup);
    built.footprintsGroup = fpGroup;

    built.exitLight = makeExitDoor(0, -19.55);
    applyAtmosphericDressing(cid, built, tex);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 2: قسم إنتاج الألعاب (DREAM DOLLS 07)
  // ════════════════════════════════════════════════════════════════
  if (cid === 2) {
    built.bounds = { minX: -13.8, maxX: 13.8, minZ: -22.6, maxZ: 17.2 };
    built.spawn.set(0, 0, 15.8);
    built.exitPos.set(0, 0, -23.0);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 44), mats.factory);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -3.0);
    floor.receiveShadow = true;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(30, 44), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 9.8, -3.0);
    group.add(ceil);

    addWall(0, -23.5, 30, 9.8, 0.5, mats.slate);
    addWall(0, 18.2, 30, 9.8, 0.5, mats.slate);
    addWall(-14.6, -3.0, 0.5, 9.8, 44, mats.brick);
    addWall(14.6, -3.0, 0.5, 9.8, 44, mats.brick);

    const neonSign = new THREE.Mesh(
      new THREE.PlaneGeometry(12.6, 2.95),
      new THREE.MeshBasicMaterial({ map: tex.dreamDollsSign })
    );
    neonSign.position.set(0, 7.2, -11.05);
    group.add(neonSign);
    const pinkGlow = new THREE.PointLight(0xff4ca8, 3.0, 26, 1.35);
    pinkGlow.position.set(0, 6.2, -8.5);
    group.add(pinkGlow);

    const s07 = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshStandardMaterial({ map: tex.sector07Sign, roughness: 0.7 })
    );
    s07.position.set(9.8, 5.4, -11.05);
    group.add(s07);

    const blueWash = new THREE.PointLight(0x38bdf8, 1.6, 28, 1.6);
    blueWash.position.set(0, 7.8, 6.5);
    group.add(blueWash);

    const lineConfigs = [
      { z: 7.5, beltX: -0.5, headX: -7.5, swX: 6.6 },
      { z: 1.5, beltX: 0.5, headX: 7.5, swX: -6.6 },
      { z: -4.5, beltX: -0.5, headX: -7.5, swX: 6.6 },
    ];
    const dollMat = new THREE.MeshStandardMaterial({ color: 0xc2b29f, roughness: 0.65 });
    lineConfigs.forEach((lc, idx) => {
      const bt = tex.conveyorTex.clone();
      bt.needsUpdate = true;
      bt.wrapS = THREE.RepeatWrapping;
      bt.wrapT = THREE.RepeatWrapping;
      bt.repeat.set(1, 5);
      extraTex.push(bt);
      built.conveyorTexClones.push(bt);

      const belt = new THREE.Mesh(
        new THREE.BoxGeometry(11.6, 0.92, 2.1),
        [mats.steel, mats.steel, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.75 }), mats.steel, mats.steel, mats.steel]
      );
      belt.position.set(lc.beltX, 0.46, lc.z);
      group.add(belt);
      addCol(lc.beltX - 5.8, lc.beltX + 5.8, lc.z - 1.05, lc.z + 1.05);
      addWall(lc.headX, lc.z, 2.1, 3.2, 2.6, mats.slate);

      [-3.2, 0, 3.2].forEach((dx) => {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.75, 10), dollMat);
        body.position.set(lc.beltX + dx, 1.3, lc.z);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), dollMat);
        head.position.set(lc.beltX + dx, 1.85, lc.z);
        group.add(body, head);
      });

      const lineLight = new THREE.PointLight(0xef4444, 1.5, 8, 2);
      lineLight.position.set(lc.swX, 2.4, lc.z);
      group.add(lineLight);
      built.conveyorLights.push(lineLight);

      makeTarget(`ch2_line_${idx + 1}`, lc.swX, 1.5, lc.z, "prod_line", 0xef4444, `تشغيل خط الإنتاج ${idx + 1}`, "any", {
        lineIndex: idx,
      });
    });

    [
      [-12.2, 0.75, 3.2],
      [-12.2, 2.25, 3.2],
      [12.2, 0.75, 8.2],
      [12.2, 0.75, -1.5],
      [12.2, 2.25, -1.5],
    ].forEach(([bx, by, bz]) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mats.kidBox);
      crate.position.set(bx, by, bz);
      group.add(crate);
    });

    makeTarget("ch2_panel", -12.4, 1.75, 12.2, "elec_panel", 0xf59e0b, "إصلاح لوحة الكهرباء");
    makeTarget("ch2_part_1", 11.8, 1.4, 12.2, "machine_part", 0x38bdf8, "قطعة آلة مفقودة 1", "any", {
      invId: "inv_part_1",
      invName: "ترس الآلة #1",
      invDesc: "قطعة ميكانيكية مفقودة من خط إنتاج الدمى.",
      invColor: "#38BDF8",
    });
    makeTarget("ch2_part_2", -11.8, 1.4, -8.2, "machine_part", 0x38bdf8, "قطعة آلة مفقودة 2", "any", {
      invId: "inv_part_2",
      invName: "ترس الآلة #2",
      invDesc: "قطعة ميكانيكية مفقودة من غرفة التحكم.",
      invColor: "#38BDF8",
    });
    makeTarget("tape_2", 12.0, 1.2, 4.2, "tape", 0xe5383b, "تسجيل صوتي #02", "any", { tapeId: "dl_tape_2" });
    addSaveAndNote(11.6, 15.2, -11.2, 1.6, 14.5, 2);

    addWall(-8.4, -11.4, 12.4, 9.8, 0.6, mats.slate);
    addWall(8.4, -11.4, 12.4, 9.8, 0.6, mats.slate);
    const ctrlHeader = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.0, 0.6), mats.slate);
    ctrlHeader.position.set(0, 6.8, -11.4);
    group.add(ctrlHeader);

    const cBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.95),
      new THREE.MeshBasicMaterial({ map: tex.colorBoardTex })
    );
    cBoard.position.set(-6.8, 3.65, -11.02);
    group.add(cBoard);

    const btnDefs: { key: "blue" | "red" | "green" | "yellow"; hex: number; x: number; label: string }[] = [
      { key: "blue", hex: 0x3b82f6, x: -9.1, label: "زر أزرق" },
      { key: "red", hex: 0xef4444, x: -7.55, label: "زر أحمر" },
      { key: "green", hex: 0x22c55e, x: -6.0, label: "زر أخضر" },
      { key: "yellow", hex: 0xeab308, x: -4.45, label: "زر أصفر" },
    ];
    btnDefs.forEach((b) => {
      const t = makeTarget(`ch2_col_${b.key}`, b.x, 1.7, -10.85, "color_btn", b.hex, b.label, "any", {
        colorKey: b.key,
      });
      t.mesh.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          built.colorBtnMats[b.key] = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        }
      });
    });

    const ctrlDoor = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.8, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x212936, metalness: 0.78, roughness: 0.36 })
    );
    ctrlDoor.position.set(0, 1.9, -11.4);
    group.add(ctrlDoor);
    built.controlDoorMesh = ctrlDoor;
    built.controlDoorCol = addCol(-2.2, 2.2, -11.75, -11.05);
    makeTarget("ch2_ctrl", 0, 1.9, -10.85, "control_room", 0xec4899, "فتح غرفة التحكم");

    const vexorCut = buildVexor(tex);
    vexorCut.position.set(0, 0, -18.8);
    vexorCut.visible = false;
    group.add(vexorCut);
    built.vexorCutscene = vexorCut;

    const corrLight = new THREE.PointLight(0xff4ca8, 2.0, 14, 1.5);
    corrLight.position.set(0, 4.2, -18.2);
    group.add(corrLight);

    built.exitLight = makeExitDoor(0, -23.15);
    applyAtmosphericDressing(cid, built, tex);
    return built;
  }

  // Chapters 3–10 live in dedicated module levels_ch3_10.ts
  const res = buildExtraChapter(cid, built, helpers, tex);
  applyAtmosphericDressing(cid, res, tex);
  return res;
}

/**
 * Adds consistent 3D environmental realism across all 10 chapters:
 * ceiling pipes, hanging slack cables, flickering lamps, volumetric light shafts,
 * and live animated 3D lab computers inside technical rooms.
 */
function applyAtmosphericDressing(
  cid: ChapterId,
  built: BuiltDreamChapter,
  tex: DreamTextures
): void {
  const g = built.group;
  const pipeColor = cid === 5 || cid === 9 ? 0x2d6d8e : cid === 8 ? 0x8f3428 : 0x4b5563;
  const lampHex =
    cid === 5 || cid === 9
      ? 0x38bdf8
      : cid === 3 || cid === 10
        ? 0xf472b6
        : cid === 7 || cid === 8
          ? 0xf59e0b
          : 0xffe4b8;

  // Overhead horizontal pipe runs (never block player sightline at eye height)
  [-6, 3].forEach((pz, idx) => {
    const pipe = buildCeilingPipe(26, idx === 0 ? 0.14 : 0.1, pipeColor);
    pipe.position.set(0, 5.95 + idx * 0.35, pz);
    g.add(pipe);
  });

  // Hanging curved electrical cables
  [
    { x: -3.2, z: -2.0, s: 7.5, sag: 1.1 },
    { x: 3.4, z: 5.5, s: 6.8, sag: 0.95 },
  ].forEach((c, i) => {
    const cable = buildHangingCable(c.s, c.sag, i === 0 ? 0x1e252e : 0x2d241c);
    cable.position.set(c.x, 5.95, c.z);
    g.add(cable);
  });

  // Two flickering industrial ceiling lamp fixtures + soft volumetric light cones
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0x1d232b,
    roughness: 0.45,
    metalness: 0.78,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: lampHex,
    emissive: lampHex,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  [
    { x: 0, z: -1.5 },
    { x: 0, z: 7.2 },
  ].forEach((pos, idx) => {
    if (cid === 1 && pos.z > 6) return; // outdoor rain yard in Ch 1
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.34), fixtureMat);
    housing.position.set(pos.x, 6.2, pos.z);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.2), bulbMat);
    bulb.position.set(pos.x, 6.1, pos.z);
    const light = new THREE.PointLight(lampHex, 1.55, 16, 1.7);
    light.position.set(pos.x, 5.75, pos.z);
    built.flickerLights.push({ light, baseInt: 1.55, seed: idx * 3.7 + cid * 1.3 });

    const shaft = buildVolumetricShaft(tex, lampHex, 3.0, 5.4, 0.11);
    shaft.position.set(pos.x, 3.35, pos.z);
    built.volShafts.push(shaft);

    g.add(housing, bulb, light, shaft);
  });

  // Grounded wet reflective floor puddles catching overhead lights & flashlight beams
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1118,
    alphaMap: tex.puddleAlpha,
    transparent: true,
    opacity: 0.72,
    roughness: 0.06,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  [
    { x: -2.4, z: 1.8, sx: 4.8, sz: 3.6, ry: 0.4 },
    { x: 3.2, z: -4.6, sx: 5.4, sz: 3.2, ry: -0.6 },
  ].forEach((p) => {
    if (cid === 1 && p.z > 9) return;
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(p.sx, p.sz), puddleMat);
    puddle.rotation.x = -Math.PI / 2;
    puddle.rotation.z = p.ry;
    puddle.position.set(p.x, 0.022, p.z);
    g.add(puddle);
  });

  // Live animated 3D lab computer workstations along room edges
  if (cid === 1 || cid === 2 || cid === 5 || cid === 6 || cid === 9) {
    const pc = buildLabComputer(tex);
    const px = cid === 1 ? -9.5 : cid === 9 ? -10.8 : -11.4;
    const pz = cid === 1 ? -8.5 : cid === 9 ? 2.5 : -6.5;
    pc.position.set(px, 0, pz);
    pc.rotation.y = Math.PI / 2;
    g.add(pc);
  }
}

