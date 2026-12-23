import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { DifficultyLevel, GameMode, MatchRecord } from "../types/game";
import {
  PlayerModelSlot,
  TextureTarget,
  disposeObject3D,
  loadFBXOrGLBAnimations,
  loadGLTFModel,
  loadSRGBTexture,
  matchClipForState,
  normalizePlayerModel,
  normalizeStadiumModel,
} from "./customAssets";
import {
  EF2027_HEROES,
  EF2027_SQUAD_AWAY,
  EF2027_SQUAD_HOME,
  EfootballPlayerSpec,
  FaceScanProfile,
} from "./efootballSquads";
import {
  BENCH_PLAYERS,
  ControlScheme,
  FORMATIONS,
  FormationId,
  GraphicsQuality,
  TeamPresetId,
  getTeamPreset,
} from "./proFootballConfig";
import {
  build3DGrassField,
  build3DPitchLines,
  buildStadiumEnvironment,
  createNumberBadgeTexture,
  createStadiumTextures,
} from "./stadiumGraphics";
import {
  BeardStyle,
  PlayerExpression,
  buildLayeredHair,
  createBootGeometry,
  createBootNormalTexture,
  createFabricNormalTexture,
  createFaceRoughnessTexture,
  createPlayerBackPlateTexture,
  createPlayerFaceTexture,
  createPlayerHairTexture,
  createSculptedFingerClusterGeometry,
  createSculptedHeadGeometry,
  createSculptedPalmGeometry,
  createSculptedTorsoGeometry,
  createSharedHairGeos,
  createShortsLegGeometry,
  createBlueOrangeBootTexture,
  createShortsTexture,
  createSkinMuscleTexture,
  createSkinNormalTexture,
  createSockLegGeometry,
  createSockTexture,
  createThighGeometry,
} from "./playerGraphics";

export interface FootballStageElements {
  stage: HTMLDivElement;
  viewport: HTMLDivElement;
  radar: HTMLCanvasElement;
  sbw: HTMLDivElement;
  clk: HTMLElement;
  ttl: HTMLElement;
  n0: HTMLElement;
  n1: HTMLElement;
  s0: HTMLElement;
  s1: HTMLElement;
  pe0: HTMLElement;
  pe1: HTMLElement;
  br0: HTMLDivElement;
  br1: HTMLDivElement;
  pw0: HTMLElement;
  pw1: HTMLElement;
  tu0: HTMLElement;
  tu1: HTMLElement;
  pk: HTMLDivElement;
  ban: HTMLDivElement;
  menu: HTMLDivElement;
  hint: HTMLDivElement;
  snd: HTMLButtonElement;
  pad: HTMLDivElement;
  tpanel: HTMLDivElement;
  stick: HTMLDivElement;
  knob: HTMLElement;
}

export type GameState =
  | "intro"
  | "menu"
  | "startcut"
  | "count"
  | "play"
  | "goal"
  | "halftime"
  | "pens"
  | "pause"
  | "end";
export type CameraMode = "dynamic" | "chase" | "wide" | "classic";
export type TimeOfDay = "night" | "day";
export type MatchAlertTone = "goal" | "card" | "info" | "save";

export interface MatchAlert {
  text: string;
  tone: MatchAlertTone;
}

export type GamepadMenuInput =
  | "up"
  | "down"
  | "left"
  | "right"
  | "confirm"
  | "back"
  | "prevTab"
  | "nextTab";

export interface FootballMountOptions {
  elements: FootballStageElements;
  onMatchComplete?: (record: Omit<MatchRecord, "id" | "playedAt">) => void;
  onWebglError?: (message: string) => void;
  onStateChange?: (state: GameState) => void;
  onMuteChange?: (muted: boolean) => void;
  onTouchContextChange?: (hasBall: boolean) => void;
  onActivePlayerChange?: (info: { name: string; num: number; team: 0 | 1 } | null) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onTimeOfDayChange?: (tod: TimeOfDay) => void;
  onMatchAlert?: (alert: MatchAlert | null) => void;
  onFpsUpdate?: (fps: number) => void;
  onGamepadMenuInput?: (action: GamepadMenuInput) => void;
  onGamepadConnectedChange?: (count: number) => void;
}

export interface FootballController {
  startMatch: (mode: GameMode) => void;
  startPenOnly: (mode: GameMode) => void;
  toMenu: () => void;
  pause: () => void;
  focusStage: () => void;
  cycleCamera: () => CameraMode;
  setCameraMode: (mode: CameraMode) => void;
  toggleTimeOfDay: () => TimeOfDay;
  setTimeOfDay: (tod: TimeOfDay) => void;
  setDifficulty: (diff: DifficultyLevel) => void;
  getDifficulty: () => DifficultyLevel;
  setMatchDuration: (seconds: number) => void;
  setFormation: (team: 0 | 1, formation: FormationId) => void;
  setTeams: (homeId: TeamPresetId, awayId: TeamPresetId) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  setShadowsEnabled: (enabled: boolean) => void;
  setControlScheme: (scheme: ControlScheme) => void;
  makeSubstitution: (team: 0 | 1) => void;
  toggleMute: () => void;
  applyCustomTexture: (target: TextureTarget, url: string | null) => Promise<void>;
  applyCustomStadium: (
    url: string | null,
    scale?: number,
    yOffset?: number
  ) => Promise<void>;
  applyCustomPlayer: (slot: PlayerModelSlot, url: string | null) => Promise<string[]>;
  applyCustomAnimations: (url: string, fileName: string) => Promise<string[]>;
  playCustomAnimation: (clipName: string) => void;
  clearCustomAnimations: () => void;
  destroy: () => void;
}

type ActionName = "x" | "o" | "t" | "s" | "l1" | "r1" | "l2" | "sk";
type CelType = "slide" | "flip" | "jump" | "siuuu";

interface Player {
  team: 0 | 1;
  role: "gk" | "f";
  line: "G" | "D" | "M" | "A";
  name: string;
  num: number;
  spec?: EfootballPlayerSpec;
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dx: number;
  dy: number;
  tk: number;
  tkv: number;
  sl: number;
  out: boolean;
  sk: number;
  sdx: number;
  sdy: number;
  stun: number;
  aiT?: number;
  gkDive?: number;
  gkDiveDir?: number;
  kickAnim?: number;
  kickPower?: number;
  lastKickKind?: "pass" | "shot";
  headJump?: number;
  cel?: "run" | "join" | "sad" | CelType | null;
  celT?: number;
}

interface HumanController {
  t: 0 | 1;
  p: Player | null;
  charging: boolean;
  charge: number;
  press: boolean;
  jk: boolean;
  gk: boolean;
  tb: boolean;
  tur: number;
  burn: boolean;
  tkCd: number;
  skCd: number;
  sw: number;
  pad: Gamepad | null;
}

interface MenuItem {
  i: string;
  t: string | (() => string);
  d?: string;
  f: () => void;
}

interface PenaltyState {
  s: 0 | 1;
  n: [number, number];
  res: [number[], number[]];
  sc: [number, number];
  ph: "intro" | "aim" | "run" | "fly" | "res";
  t: number;
  sh: Player | null;
  gk: Player | null;
  ax: number;
  ay: number;
  charging: boolean;
  charge: number;
  out: "" | "goal" | "save" | "post" | "miss";
  sx: number;
  bx: number;
  by: number;
  bz: number;
  gp: number;
  gd: { x: number; y: number };
  pw: number;
  dur: number;
  tx: number;
  ty: number;
}

interface AnimState {
  bodyY: number;
  bodyRX: number;
  bodyRZ: number;
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  hipL: number;
  hipR: number;
  hipLZ: number;
  hipRZ: number;
  kneeL: number;
  kneeR: number;
  ankleL: number;
  ankleR: number;
  armL: number;
  armR: number;
  armLZ: number;
  armRZ: number;
  elbowL: number;
  elbowR: number;
  headX: number;
  headY: number;
  strideAmp: number;
}

interface RigUserData {
  lL: THREE.Group;
  lR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  ankleL: THREE.Group;
  ankleR: THREE.Group;
  aL: THREE.Group;
  aR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  head: THREE.Group;
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  eyelidL: THREE.Group;
  eyelidR: THREE.Group;
  blinkTimer: number;
  blinkProgress: number;
  blinkInterval: number;
  torso: THREE.Mesh;
  shortsHem: THREE.Mesh;
  bodyScaleY: number;
  bodyScaleXZ: number;
  stridePhase: number;
  anim: AnimState;
}

interface PadPrevState {
  o?: boolean;
  t?: boolean;
  s?: boolean;
  x?: boolean;
  r1?: boolean;
  l1?: boolean;
  l2?: boolean;
  rs?: boolean;
  opt?: boolean;
  u?: boolean;
  d?: boolean;
  lf?: boolean;
  rt?: boolean;
}

export function mountFootballGame({
  elements,
  onMatchComplete,
  onWebglError,
  onStateChange,
  onMuteChange,
  onTouchContextChange,
  onActivePlayerChange,
  onCameraModeChange,
  onTimeOfDayChange,
  onMatchAlert,
  onFpsUpdate,
  onGamepadMenuInput,
  onGamepadConnectedChange,
}: FootballMountOptions): FootballController {
  const W = 4260;
  const H = 2760;
  const M = 80;
  const GY = H / 2;
  const GH = 166;
  let matchLen = 120;
  const S = 0.1;
  const V = 1.7;
  const GT = 300;
  const PS = 1.0;
  const PEN_SPOT_DIST = Math.round(W * (308 / 2940));
  const PEN_BOX_W = Math.round(W * (462 / 2940));
  const PEN_BOX_HALF_H = Math.round(H * (564 / 1904));
  const GOAL_BOX_W = Math.round(W * (154 / 2940));
  const GOAL_BOX_HALF_H = Math.round(H * (256 / 1904));
  const CENTER_R = Math.round(H * (262 / 1904));
  const PSPOT = W - PEN_SPOT_DIST;

  let mode: GameMode = 1;
  let diff: DifficultyLevel = 1;
  let homeTeamId: TeamPresetId = "nova";
  let awayTeamId: TeamPresetId = "metro";
  let homeFormation: FormationId = "4-4-2";
  let awayFormation: FormationId = "4-4-2";
  let controlScheme: ControlScheme = "classic";
  let subsUsed: [number, number] = [0, 0];
  let state: GameState = "intro";
  let pausedFromState: GameState = "play";
  let lastEmittedState: GameState | null = null;
  let stT = 0;
  let introT = 0;
  let cdT = 0;
  let cutT = 0;
  const CUT_START_DUR = 360;
  const CUT_HALF_DUR = 330;
  let halfWhistleTimer = 0;
  let clock = 0;
  let score: [number, number] = [0, 0];
  let last = "";
  let half = false;
  let kickCd = 0;
  let mi = 0;
  let mItems: MenuItem[] = [];
  let padN = 0;
  let stageFocused = true;
  let destroyed = false;
  let rafId = 0;
  let menuCamFocus = false;
  let menuFocusSeed = 0;

  let P: Player[] = [];
  let C: [HumanController | null, HumanController | null] = [null, null];
  const chasers: [Player | null, Player | null] = [null, null];
  const chasers2: [Player | null, Player | null] = [null, null];
  let ballOwner: Player | null = null;
  let lastTouch: Player | null = null;
  let passTarget: Player | null = null;
  let passTimer = 0;
  let lastPasser: Player | null = null;
  let lastPassCd = 0;
  type SetPieceType = "corner" | "throwin" | "goalkick";
  interface SetPieceState {
    type: SetPieceType;
    team: 0 | 1;
    taker: Player;
    x: number;
    y: number;
    sideX: -1 | 1;
    sideY: -1 | 1;
    t: number;
    autoAt: number;
  }
  let setPiece: SetPieceState | null = null;
  let cel: {
    t: 0 | 1;
    who: Player;
    type: CelType;
    spot: { x: number; y: number };
  } | null = null;

  let cameraMode: CameraMode = "dynamic";
  let timeOfDay: TimeOfDay = "night";
  let alertTimer = 0;
  let lastCommentaryAt = 0;
  let lastCamFov = 42;
  const camLook = new THREE.Vector3(0, 3.2, 0);
  const camTargetPos = new THREE.Vector3();
  const camTargetLook = new THREE.Vector3();
  let camShake = 0;
  let netRipple: [number, number] = [0, 0];
  let ballBounceY = 0;
  let ballBounceVy = 0;
  const ball = { x: W / 2, y: GY, vx: 0, vy: 0, fire: 0, air: 0, air0: 1, spin: 0 };
  const keys: Record<string, number> = {};
  const tdir = { x: 0, y: 0 };
  const pv: PadPrevState[] = [];

  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

  const mkC = (t: 0 | 1): HumanController => ({
    t,
    p: null,
    charging: false,
    charge: 0,
    press: false,
    jk: false,
    gk: false,
    tb: false,
    tur: 1,
    burn: false,
    tkCd: 0,
    skCd: 0,
    sw: 0,
    pad: null,
  });

  const mk = (
    team: 0 | 1,
    role: "gk" | "f",
    hx: number,
    hy: number,
    spec?: EfootballPlayerSpec
  ): Player => ({
    team,
    role,
    line: "M",
    name: spec?.name || (team ? "CPU" : "STAR"),
    num: spec?.num ?? 10,
    spec,
    hx,
    hy,
    x: hx,
    y: hy,
    vx: 0,
    vy: 0,
    dx: team ? -1 : 1,
    dy: 0,
    tk: 0,
    tkv: 6.6,
    sl: 0,
    out: false,
    sk: 0,
    sdx: 0,
    sdy: 0,
    stun: 0,
    gkDive: 0,
    gkDiveDir: 1,
    kickAnim: 0,
    kickPower: 0,
    lastKickKind: "pass",
    headJump: 0,
  });

  const form: Array<["gk" | "f", number, number]> = [
    ["gk", 0.035, 0],
    ["f", 0.175, -0.31],
    ["f", 0.175, -0.115],
    ["f", 0.175, 0.115],
    ["f", 0.175, 0.31],
    ["f", 0.3375, -0.344],
    ["f", 0.3375, -0.125],
    ["f", 0.3375, 0.125],
    ["f", 0.3375, 0.344],
    ["f", 0.475, -0.146],
    ["f", 0.475, 0.146],
  ];

  function setup() {
    P = [];
    const hForm = FORMATIONS[homeFormation];
    const aForm = FORMATIONS[awayFormation];
    hForm.forEach(([r, fx, fy], idx) => {
      const a = mk(0, r, fx * W, GY + fy * H, EF2027_SQUAD_HOME[idx]);
      a.line = r === "gk" ? "G" : fx < 0.25 ? "D" : fx < 0.4 ? "M" : "A";
      P.push(a);
      const [ar, afx, afy] = aForm[idx] || [r, fx, fy];
      const b = mk(1, ar, W - afx * W, GY + afy * H, EF2027_SQUAD_AWAY[idx]);
      b.line = ar === "gk" ? "G" : afx < 0.25 ? "D" : afx < 0.4 ? "M" : "A";
      P.push(b);
    });
    ball.x = W / 2;
    ball.y = GY;
    ball.vx = ball.vy = 0;
    ball.fire = 0;
    ball.air = 0;
    ball.spin = 0;
    ballBounceY = 0;
    ballBounceVy = 0;
    netRipple = [0, 0];
    kickCd = 0;
    passTarget = null;
    passTimer = 0;
    lastPasser = null;
    lastPassCd = 0;
    setPiece = null;
    const mid = { x: W / 2, y: GY };
    for (const c of C) {
      if (c) {
        c.charging = false;
        c.p = P.filter((p) => p.team === c.t && p.role !== "gk").reduce((a, b) =>
          dist(b, mid) < dist(a, mid) ? b : a
        );
      }
    }
  }

  /* ---------- WebGL scene ---------- */
  const isSoftwareGl = (() => {
    try {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") || probe.getContext("webgl");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || "");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  })();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
  } catch {
    onWebglError?.("تعذر تشغيل الرسوميات ثلاثية الأبعاد (WebGL غير مدعوم في هذا المتصفح).");
    return {
      startMatch: () => {},
      startPenOnly: () => {},
      toMenu: () => {},
      pause: () => {},
      focusStage: () => {},
      cycleCamera: () => "dynamic",
      setCameraMode: () => {},
      toggleTimeOfDay: () => "night",
      setTimeOfDay: () => {},
      setDifficulty: () => {},
      getDifficulty: () => 1,
      setMatchDuration: () => {},
      setFormation: () => {},
      setTeams: () => {},
      setGraphicsQuality: () => {},
      setShadowsEnabled: () => {},
      setControlScheme: () => {},
      makeSubstitution: () => {},
      toggleMute: () => {},
      applyCustomTexture: async () => {},
      applyCustomStadium: async () => {},
      applyCustomPlayer: async () => [],
      applyCustomAnimations: async () => [],
      playCustomAnimation: () => {},
      clearCustomAnimations: () => {},
      destroy: () => {},
    };
  }

  const vEl = elements.viewport;
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 1150);
  vEl.innerHTML = "";
  vEl.appendChild(renderer.domElement);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.environment = envTex;
  sc.environmentIntensity = 0.58;
  pmrem.dispose();

  sc.background = new THREE.Color(0x091024);
  sc.fog = new THREE.FogExp2(0x0c162e, 0.00085);

  let contextLost = false;
  const onContextLost = (ev: Event) => {
    ev.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);
  renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

  function rs() {
    const w = vEl.clientWidth || 920;
    const h = vEl.clientHeight || 518;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov =
      cam.aspect < 1.35
        ? Math.min(76, 42 * (1.45 / Math.max(0.55, cam.aspect)))
        : 42;
    cam.updateProjectionMatrix();
  }
  rs();

  const resizeObserver =
    typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => rs()) : null;
  resizeObserver?.observe(vEl);

  // Dynamic Stadium Lighting Rig (defaults to slightly darker evening night mode; toggleable to Day)
  const hemiLight = new THREE.HemisphereLight(0x7ea0dc, 0x1e3514, 0.54);
  sc.add(hemiLight);
  const dl = new THREE.DirectionalLight(0xffe8c8, 1.88);
  dl.position.set(-70, 95, 62);
  dl.castShadow = !isSoftwareGl;
  dl.shadow.mapSize.set(2048, 2048);
  dl.shadow.radius = 2.6;
  dl.shadow.camera.near = 14;
  dl.shadow.camera.far = 360;
  dl.shadow.camera.left = -230;
  dl.shadow.camera.right = 230;
  dl.shadow.camera.top = 152;
  dl.shadow.camera.bottom = -152;
  dl.shadow.bias = -0.00032;
  dl.shadow.normalBias = 0.02;
  sc.add(dl);

  const dlFront = new THREE.DirectionalLight(0x9db8e6, 0.24);
  dlFront.position.set(18, 28, 58);
  sc.add(dlFront);

  const dlRim = new THREE.DirectionalLight(0xdbe8ff, 0.44);
  dlRim.position.set(28, 34, -52);
  sc.add(dlRim);

  let graphicsQuality: GraphicsQuality = isSoftwareGl ? "low" : "high";
  let shadowsEnabled = !isSoftwareGl;

  function applyGraphicsQuality(q: GraphicsQuality) {
    graphicsQuality = q;
    const baseDpr = window.devicePixelRatio || 1;
    const dpr = isSoftwareGl ? 1 : q === "low" ? 1 : q === "medium" ? Math.min(baseDpr, 1.5) : Math.min(baseDpr, 2);
    renderer.setPixelRatio(dpr);
    const sz = q === "low" ? 512 : q === "medium" ? 1024 : 2048;
    if (dl.shadow.mapSize.x !== sz || dl.shadow.mapSize.y !== sz) {
      dl.shadow.mapSize.set(sz, sz);
      if (dl.shadow.map) {
        dl.shadow.map.dispose();
        dl.shadow.map = null;
      }
    }
    renderer.shadowMap.type = q === "low" ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    renderer.shadowMap.enabled = shadowsEnabled && !isSoftwareGl;
    dl.castShadow = shadowsEnabled && !isSoftwareGl;
    cf.visible = q !== "low";
    flashMesh.visible = q === "high";
    rs();
  }

  function applyShadowsEnabled(on: boolean) {
    shadowsEnabled = on;
    renderer.shadowMap.enabled = on && !isSoftwareGl;
    dl.castShadow = on && !isSoftwareGl;
  }

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texSet = createStadiumTextures(W, H, M, GY, maxAniso);
  const tex = texSet.map;

  const pitchGeo = new THREE.PlaneGeometry((W + 2 * M) * S, H * S);
  pitchGeo.setAttribute("uv1", pitchGeo.attributes.uv);
  const pitch = new THREE.Mesh(
    pitchGeo,
    new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: texSet.normalMap,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: texSet.roughnessMap,
      aoMap: texSet.aoMap,
      aoMapIntensity: 0.72,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.09,
    })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  sc.add(pitch);

  // Crisp 3D white chalk markings raised slightly above turf for sharp visibility from all angles
  const pitchLines = build3DPitchLines(W, H, S);
  sc.add(pitchLines);

  // Velvety flat-hugging mowed micro-turf tufts matched to the emerald mowing stripes
  const grassField = build3DGrassField(W, H, S);
  sc.add(grassField);

  const grMat = new THREE.MeshStandardMaterial({
    color: 0x13220d,
    roughness: 0.96,
    metalness: 0,
  });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), grMat);
  gr.rotation.x = -Math.PI / 2;
  gr.position.y = -0.05;
  gr.receiveShadow = true;
  sc.add(gr);

  const pitchMat = pitch.material as THREE.MeshStandardMaterial;
  const origPitchMap = pitchMat.map;
  const beforeStadiumChildren = new Set<THREE.Object3D>(sc.children);
  const stadiumEnv = buildStadiumEnvironment(sc, W, H, M, S, texSet);
  const builtInStadiumObjects = sc.children.filter(
    (obj) => !beforeStadiumChildren.has(obj) && obj.name !== "skyDome"
  );
  let customStadiumGroup: THREE.Group | null = null;
  let customStadiumRawUrl: string | null = null;
  let customStadiumTemplate: THREE.Group | null = null;

  function applyTimeOfDay(next: TimeOfDay) {
    timeOfDay = next;
    const isDay = next === "day";
    renderer.toneMappingExposure = isDay ? 1.08 : 0.78;
    sc.environmentIntensity = isDay ? 0.96 : 0.58;
    sc.background = new THREE.Color(isDay ? 0x6ea8e0 : 0x091024);
    sc.fog = new THREE.FogExp2(isDay ? 0x9cc4e8 : 0x0c162e, isDay ? 0.00038 : 0.00085);
    hemiLight.color.setHex(isDay ? 0xdbeeff : 0x7ea0dc);
    hemiLight.groundColor.setHex(isDay ? 0x457326 : 0x1e3514);
    hemiLight.intensity = isDay ? 0.98 : 0.54;
    dl.color.setHex(isDay ? 0xfff8ea : 0xffe8c8);
    dl.intensity = isDay ? 2.55 : 1.88;
    dlFront.color.setHex(isDay ? 0xe6f0ff : 0x9db8e6);
    dlFront.intensity = isDay ? 0.44 : 0.24;
    dlRim.color.setHex(isDay ? 0xffffff : 0xdbe8ff);
    dlRim.intensity = isDay ? 0.58 : 0.44;
    pitchMat.aoMapIntensity = isDay ? 0.54 : 0.72;
    pitchMat.envMapIntensity = isDay ? 0.16 : 0.09;
    grMat.color.setHex(isDay ? 0x2c4b1c : 0x13220d);
    stadiumEnv.applyLighting(isDay);
    onTimeOfDayChange?.(timeOfDay);
  }
  function toggleTimeOfDay(): TimeOfDay {
    const next: TimeOfDay = timeOfDay === "night" ? "day" : "night";
    applyTimeOfDay(next);
    showAlert(next === "day" ? "إضاءة نهارية" : "إضاءة ليلية", "info", 1500);
    return next;
  }

  const goalNets: THREE.Mesh[] = [];
  function goalMesh(s: number) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.24,
      metalness: 0.35,
    });
    const zz = GH * S;
    const hh = 5.2;
    const depth = M * S;
    const baseRedMat = new THREE.MeshStandardMaterial({
      color: 0x101d4f,
      roughness: 0.35,
      metalness: 0.28,
    });
    for (const z of [-zz, zz]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, hh, 10), postMat);
      post.position.set(0, hh / 2, z);
      post.castShadow = !isSoftwareGl;
      g.add(post);

      const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, hh, 8), baseRedMat);
      backPost.position.set(s * depth, hh / 2, z);
      g.add(backPost);

      const topStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, depth, 8), postMat);
      topStrut.rotation.z = Math.PI / 2;
      topStrut.position.set((s * depth) / 2, hh, z);
      g.add(topStrut);

      const baseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, depth, 8), baseRedMat);
      baseStrut.rotation.z = Math.PI / 2;
      baseStrut.position.set((s * depth) / 2, 0.12, z);
      g.add(baseStrut);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, zz * 2 + 0.48, 10), postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = hh;
    bar.castShadow = !isSoftwareGl;
    g.add(bar);

    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, zz * 2, 8), postMat);
    backBar.rotation.x = Math.PI / 2;
    backBar.position.set(s * depth, hh, 0);
    g.add(backBar);

    const netMat = new THREE.MeshStandardMaterial({
      map: texSet.netMap,
      transparent: true,
      alphaTest: 0.15,
      opacity: 0.88,
      side: THREE.DoubleSide,
      roughness: 0.65,
    });
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(zz * 2, hh, 8, 4), netMat);
    backNet.rotation.y = Math.PI / 2;
    backNet.position.set(s * depth, hh / 2, 0);
    g.add(backNet);
    goalNets.push(backNet);

    const roofNet = new THREE.Mesh(new THREE.PlaneGeometry(depth, zz * 2), netMat);
    roofNet.rotation.x = Math.PI / 2;
    roofNet.position.set((s * depth) / 2, hh, 0);
    g.add(roofNet);

    for (const z of [-zz, zz]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(depth, hh), netMat);
      sideNet.position.set((s * depth) / 2, hh / 2, z);
      g.add(sideNet);
    }

    g.position.x = ((s * W) / 2) * S;
    sc.add(g);
  }
  goalMesh(-1);
  goalMesh(1);

  /* Deep Navy Stadium Full 360° Seating Bowl with Wide Grey Concrete Stair Aisles */
  const cl: Array<[number, number, number]> = [];
  const flagAnchors: Array<[number, number, number]> = [];
  const stepM = new THREE.MeshStandardMaterial({
    color: 0x0e1840,
    roughness: 0.82,
    metalness: 0.08,
  });
  const stairM = new THREE.MeshStandardMaterial({
    color: 0x5c6678,
    roughness: 0.78,
    metalness: 0.08,
  });
  const dm = new THREE.Object3D();
  const zf = (H / 2) * S + 6.8;
  const xe = (W / 2 + M) * S + 4.8;
  const lw = (W + 2 * M) * S + 42;
  const aislePositions = [-120, -80, -40, 0, 40, 80, 120];
  const isStairAisle = (x: number) =>
    aislePositions.some((ax) => Math.abs(x - ax) < 2.25);

  // Lower Tier North Stand (8 stepped navy rows with visible concrete grey stair aisles)
  for (let r = 0; r < 8; r++) {
    const y = 1.2 + r * 1.44;
    const z = -(zf + r * 1.55);
    const sb = new THREE.Mesh(new THREE.BoxGeometry(lw, y, 1.55), stepM);
    sb.position.set(0, y / 2, z);
    sc.add(sb);
    for (const ax of aislePositions) {
      const stBlock = new THREE.Mesh(new THREE.BoxGeometry(3.8, y + 0.08, 1.58), stairM);
      stBlock.position.set(ax, (y + 0.08) / 2, z);
      sc.add(stBlock);
    }
    for (let x = -lw / 2 + 2; x <= lw / 2 - 2; x += 1.48) {
      if (isStairAisle(x)) continue;
      cl.push([x, y, z]);
      if (r % 3 === 1 && Math.abs(Math.sin(x * 1.7 + r)) > 0.94) {
        flagAnchors.push([x, y + 2.3, z]);
      }
    }
  }
  // Upper Tier North Stand (5 monumental rows towering above Navy/Gold Club Level Fascia)
  for (let r = 0; r < 5; r++) {
    const y = 17.5 + r * 1.62;
    const z = -(zf + 14.0 + r * 1.72);
    const sb = new THREE.Mesh(new THREE.BoxGeometry(lw - 6, 1.62, 1.72), stepM);
    sb.position.set(0, y - 0.81, z);
    sc.add(sb);
    for (const ax of aislePositions) {
      const stBlock = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.68, 1.75), stairM);
      stBlock.position.set(ax, y - 0.81, z);
      sc.add(stBlock);
    }
    for (let x = -lw / 2 + 5; x <= lw / 2 - 5; x += 1.9) {
      if (isStairAisle(x)) continue;
      cl.push([x, y, z]);
      if (r % 2 === 1 && Math.abs(Math.cos(x * 2.1 + r)) > 0.94) {
        flagAnchors.push([x, y + 2.5, z]);
      }
    }
  }
  // Monumental West & East End Stands (densely packed)
  for (const s of [-1, 1]) {
    for (let r = 0; r < 8; r++) {
      const y = 1.2 + r * 1.44;
      const xx = s * (xe + r * 1.55);
      const sb = new THREE.Mesh(new THREE.BoxGeometry(1.55, y, H * S + 28), stepM);
      sb.position.set(xx, y / 2, -2.5);
      sc.add(sb);
      for (let z = (-H * S) / 2 - 12; z <= (H * S) / 2 + 8; z += 1.65) {
        cl.push([xx, y, z]);
        if (r % 3 === 2 && Math.abs(Math.sin(z * 1.9 + s)) > 0.93) {
          flagAnchors.push([xx, y + 2.3, z]);
        }
      }
    }
    for (let r = 0; r < 4; r++) {
      const y = 17.5 + r * 1.65;
      const xx = s * (xe + 14.2 + r * 1.72);
      const sb = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.65, H * S + 32), stepM);
      sb.position.set(xx, y - 0.82, -2.5);
      sc.add(sb);
      for (let z = (-H * S) / 2 - 14; z <= (H * S) / 2 + 9; z += 2.1) {
        cl.push([xx, y, z]);
        if (r === 2 && Math.abs(Math.cos(z * 1.6 + s)) > 0.93) {
          flagAnchors.push([xx, y + 2.4, z]);
        }
      }
    }
  }
  // Full 360° South Stand Crowd (fills all 6 stepped South tiers behind the camera!)
  const southBowlStart = (H / 2) * S + 14;
  for (let r = 0; r < 6; r++) {
    const ry = 0.9 + r * 1.15;
    const rz = southBowlStart + r * 2.1;
    for (let x = -lw / 2 + 4; x <= lw / 2 - 4; x += 2.05) {
      cl.push([x, ry, rz]);
      if (r % 2 === 1 && Math.abs(Math.sin(x * 1.4 + r * 2)) > 0.94) {
        flagAnchors.push([x, ry + 2.2, rz]);
      }
    }
  }
  // NW & NE Corner Bowl Crowd Clusters beneath the Jumbotrons
  for (const sx of [-1, 1]) {
    for (let r = 0; r < 5; r++) {
      for (let k = -6; k <= 6; k++) {
        const ang = sx === -1 ? Math.PI / 4 : -Math.PI / 4;
        const cx0 = sx * (xe + 8);
        const cz0 = -(zf + 9);
        const lx = k * 2.1;
        const lz = -r * 1.8;
        cl.push([
          cx0 + lx * Math.cos(ang) - lz * Math.sin(ang),
          1.4 + r * 1.5,
          cz0 + lx * Math.sin(ang) + lz * Math.cos(ang),
        ]);
      }
    }
  }

  const cb = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.95, 1.38, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76 }),
    cl.length
  );
  const ch = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.39, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 }),
    cl.length
  );
  // Cheering waving arms for a livelier, fuller stadium atmosphere
  const ca = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.52, 0.24, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }),
    cl.length
  );
  // Giant Arsenal red/white/gold/blue supporter flags waving around the bowl
  const cf = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2.6, 1.55),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      roughness: 0.52,
    }),
    Math.max(1, flagAnchors.length)
  );
  // Stadium camera flash sparkles during goals & intro
  const FLASH_COUNT = 34;
  const flashMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.34, 6, 4),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    FLASH_COUNT
  );

  // Realistic mixed world-stadium crowd shirts matching reference screenshot
  const pal = [
    0x16244f,
    0x1e293b,
    0x334155,
    0xf1f5f9,
    0xe2e8f0,
    0x8e1b2c,
    0x1d4ed8,
    0xc89b2b,
    0x475569,
    0x0f172a,
  ];
  const flagPal = [0x102168, 0xf8fafc, 0x8e1b2c, 0xe0b422, 0x1d4ed8];
  const sk = [0xf0c8a0, 0xd9a77a, 0x9a6b45, 0x6b4426];
  const crowdScales: number[] = [];
  const cc = new THREE.Color();
  cb.frustumCulled = ch.frustumCulled = ca.frustumCulled = cf.frustumCulled = flashMesh.frustumCulled = false;
  cl.forEach((_, i) => {
    const kitHex = pal[(Math.random() * pal.length) | 0];
    cb.setColorAt(i, cc.setHex(kitHex));
    ca.setColorAt(i, cc.setHex(kitHex));
    ch.setColorAt(i, cc.setHex(sk[(Math.random() * 4) | 0]));
    crowdScales.push(0.9 + Math.random() * 0.22);
  });
  flagAnchors.forEach((_, i) => {
    cf.setColorAt(i, cc.setHex(flagPal[i % flagPal.length]));
  });
  for (let i = 0; i < FLASH_COUNT; i++) {
    dm.position.set(0, -80, 0);
    dm.scale.setScalar(0.01);
    dm.updateMatrix();
    flashMesh.setMatrixAt(i, dm.matrix);
  }
  if (cb.instanceColor) cb.instanceColor.needsUpdate = true;
  if (ch.instanceColor) ch.instanceColor.needsUpdate = true;
  if (ca.instanceColor) ca.instanceColor.needsUpdate = true;
  if (cf.instanceColor) cf.instanceColor.needsUpdate = true;
  flashMesh.instanceMatrix.needsUpdate = true;
  sc.add(cb, ch, ca, cf, flashMesh);

  function crowdAnim(tm: number) {
    if (graphicsQuality === "low" && Math.floor(tm * 30) % 4 !== 0) return;
    if (graphicsQuality === "medium" && Math.floor(tm * 60) % 2 !== 0) return;
    const g = state === "goal";
    const excited =
      g ||
      state === "intro" ||
      state === "startcut" ||
      state === "halftime" ||
      state === "pens" ||
      Math.min(ball.x, W - ball.x) < 420;
    const spd = g ? 9.5 : excited ? 4.4 : 2.1;
    const amp = g ? 1.05 : excited ? 0.34 : 0.12;
    for (let i = 0; i < cl.length; i++) {
      const c = cl[i];
      const scF = crowdScales[i];
      const wave = Math.sin(tm * spd + i * 1.7 + c[0] * 0.08);
      const o = Math.abs(wave) * amp;
      dm.rotation.set(0, 0, 0);
      dm.scale.setScalar(scF);
      dm.position.set(c[0], c[1] + 0.68 * scF + o, c[2]);
      dm.updateMatrix();
      cb.setMatrixAt(i, dm.matrix);
      dm.position.y = c[1] + 1.56 * scF + o;
      dm.updateMatrix();
      ch.setMatrixAt(i, dm.matrix);
      // Raise cheering arms high on goals & box danger!
      const raiseArms = g || (excited && i % 2 === 0) || i % 5 === 0;
      const armY = raiseArms
        ? c[1] + 1.55 * scF + o + Math.abs(wave) * 0.32
        : c[1] + 0.92 * scF + o;
      dm.position.set(c[0], armY, c[2]);
      dm.rotation.z = raiseArms ? Math.sin(tm * (g ? 11 : 4) + i) * 0.24 : 0;
      dm.scale.set(raiseArms ? scF * 1.02 : scF * 0.72, scF, scF);
      dm.updateMatrix();
      ca.setMatrixAt(i, dm.matrix);
    }
    cb.instanceMatrix.needsUpdate = ch.instanceMatrix.needsUpdate = ca.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < flagAnchors.length; i++) {
      const fa = flagAnchors[i];
      const whip = g ? 1.9 : excited ? 1.2 : 0.7;
      dm.position.set(fa[0], fa[1] + (g ? Math.abs(Math.sin(tm * 8 + i)) * 0.6 : 0), fa[2]);
      dm.rotation.set(
        Math.sin(tm * 3.1 + i) * 0.14 * whip,
        Math.sin(tm * 2.4 + i * 1.3) * 0.55,
        Math.sin(tm * 4.2 + i * 0.9) * 0.34 * whip
      );
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      cf.setMatrixAt(i, dm.matrix);
    }
    cf.instanceMatrix.needsUpdate = true;

    // Twinkling camera flashes around the stands during goals & intro
    const flashChance =
      g ? 0.55 : state === "intro" || state === "startcut" || state === "halftime" ? 0.35 : 0.08;
    for (let i = 0; i < FLASH_COUNT; i++) {
      if (Math.random() < flashChance * 0.25 && cl.length > 0) {
        const pick = cl[(Math.random() * cl.length) | 0];
        dm.position.set(pick[0], pick[1] + 1.8, pick[2] + (pick[2] < 0 ? 0.8 : -0.8));
        dm.rotation.set(0, 0, 0);
        dm.scale.setScalar(0.8 + Math.random() * 1.3);
      } else {
        dm.position.set(0, -80, 0);
        dm.scale.setScalar(0.01);
      }
      dm.updateMatrix();
      flashMesh.setMatrixAt(i, dm.matrix);
    }
    flashMesh.instanceMatrix.needsUpdate = true;
  }

  /* Realistic PES 2013/2016 Sculpted Athletic Players (textured faces + strand hair + LatheGeometry torso) */
  const SKT = [0xe8bea0, 0xdfb18d, 0xc38961, 0x9b6b48, 0x6f472d, 0x4d311f];
  const HCOL = [0x17120e, 0x332215, 0x634022, 0xd4ad5b, 0x9f4520, 0x7a7a7a];
  const ECOL = [0x3d2817, 0x261a11, 0x4e664a, 0x3f6e8c, 0x5c4220];
  const shM = new THREE.MeshBasicMaterial({
    color: 0x020617,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  // High-resolution PBR normal maps for realistic skin pores, woven fabric folds & boot leather
  const fabricNormalTex = createFabricNormalTexture(maxAniso);
  const skinNormalTex = createSkinNormalTexture(maxAniso);
  const bootNormalTex = createBootNormalTexture(maxAniso);

  // Subtle natural stadium-light skin sheen + muscle-shaded limb textures + pore normal map
  const skinMuscleTexCache = SKT.map((c) => createSkinMuscleTexture(c, maxAniso));
  const skinM = SKT.map(
    (c, idx) =>
      new THREE.MeshPhysicalMaterial({
        color: c,
        map: skinMuscleTexCache[idx],
        normalMap: skinNormalTex,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.46,
        metalness: 0.01,
        clearcoat: 0.16,
        clearcoatRoughness: 0.52,
        sheen: 0.16,
        sheenRoughness: 0.72,
      })
  );
  // Textured anisotropic-look strand hair materials
  const hairTexCache = HCOL.map((c) => createPlayerHairTexture(c, maxAniso));
  const hairM = HCOL.map(
    (_, idx) =>
      new THREE.MeshPhysicalMaterial({
        map: hairTexCache[idx],
        roughness: 0.42,
        metalness: 0.05,
        sheen: 0.42,
        sheenRoughness: 0.46,
      })
  );
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const captainBandMat = new THREE.MeshStandardMaterial({
    color: 0xffd23f,
    roughness: 0.34,
    metalness: 0.18,
  });

  // Cached photorealistic scanned human face materials, custom head meshes, and glossy 3D eye materials
  const faceMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const customHeadGeoCache = new Map<string, THREE.BufferGeometry>();
  const eyeMatCache = new Map<number, THREE.MeshPhysicalMaterial>();

  function createEyeballTexture(eyeHex: number, maxAnisotropy: number): THREE.CanvasTexture {
    const S = 128;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d")!;
    const cx = S * 0.5;
    const cy = S * 0.5;

    // Warm sclera with subtle corner vascular shading
    const scGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, S * 0.48);
    scGrad.addColorStop(0.0, "#f5f6f8");
    scGrad.addColorStop(0.55, "#e6e8ec");
    scGrad.addColorStop(0.88, "#d4c3c3");
    scGrad.addColorStop(1.0, "#b89c9c");
    ctx.fillStyle = scGrad;
    ctx.fillRect(0, 0, S, S);

    // Apply 0.5x horizontal scale around center to compensate for 2:1 equirectangular SphereGeometry UV mapping
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.5, 1);

    // Iris colors
    const r = (eyeHex >> 16) & 255;
    const g = (eyeHex >> 8) & 255;
    const b = eyeHex & 255;
    const irR = 17.5;

    // Dark limbal ring
    const irisGrad = ctx.createRadialGradient(0, 0, 3.5, 0, 0, irR);
    irisGrad.addColorStop(0.0, "#050608");
    irisGrad.addColorStop(0.42, `rgb(${Math.min(255, Math.round(r * 1.28))},${Math.min(255, Math.round(g * 1.28))},${Math.min(255, Math.round(b * 1.28))})`);
    irisGrad.addColorStop(0.78, `rgb(${Math.round(r * 0.85)},${Math.round(g * 0.85)},${Math.round(b * 0.85)})`);
    irisGrad.addColorStop(1.0, "#0e1015");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 0, irR, 0, Math.PI * 2);
    ctx.fill();

    // Fine radial iris fibers
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      ctx.strokeStyle = `rgba(${Math.min(255, Math.round(r * 1.45))},${Math.min(255, Math.round(g * 1.45))},${Math.min(255, Math.round(b * 1.45))},0.35)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 6.0, Math.sin(ang) * 6.0);
      ctx.lineTo(Math.cos(ang) * 14.5, Math.sin(ang) * 14.5);
      ctx.stroke();
    }

    // Crisp dark pupil
    ctx.fillStyle = "#040507";
    ctx.beginPath();
    ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Dual stadium floodlight catchlights
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.arc(-5.2, -5.0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.58)";
    ctx.beginPath();
    ctx.arc(4.8, 3.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  }

  function getEyeMat(eyeIdx: number): THREE.MeshPhysicalMaterial {
    const idx = eyeIdx % ECOL.length;
    let m = eyeMatCache.get(idx);
    if (!m) {
      const tex = createEyeballTexture(ECOL[idx] ?? ECOL[0], maxAniso);
      m = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.05,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.45,
      });
      eyeMatCache.set(idx, m);
    }
    return m;
  }

  function getCustomHeadGeo(spec?: EfootballPlayerSpec): THREE.BufferGeometry {
    if (!spec?.faceScan) return gHead;
    let geo = customHeadGeoCache.get(spec.name);
    if (!geo) {
      geo = createSculptedHeadGeometry(spec.faceScan);
      customHeadGeoCache.set(spec.name, geo);
    }
    return geo;
  }

  function stepEyeBlinkAndTrack(
    u: RigUserData,
    dt: number,
    tgtYaw: number,
    tgtPitch: number,
    squint = 0
  ) {
    // Natural randomized blinking (fast close 0..0.36, gentler reopen 0.36..1.0)
    if (u.blinkProgress >= 0) {
      u.blinkProgress += dt / 0.21;
      if (u.blinkProgress >= 1) {
        u.blinkProgress = -1;
        u.blinkTimer = 0;
        u.blinkInterval = 2.4 + Math.random() * 3.6;
      }
    } else {
      u.blinkTimer += dt;
      if (u.blinkTimer >= u.blinkInterval) {
        u.blinkProgress = 0;
      }
    }
    let blinkAmt = 0;
    if (u.blinkProgress >= 0) {
      const bp = u.blinkProgress;
      blinkAmt = bp < 0.36 ? bp / 0.36 : 1 - (bp - 0.36) / 0.64;
      blinkAmt = blinkAmt * blinkAmt * (3 - 2 * blinkAmt);
    }
    const openAngle = -0.96 + squint * 0.22;
    const lidRotX = openAngle + (0.34 - openAngle) * blinkAmt;
    u.eyelidL.rotation.x = lidRotX;
    u.eyelidR.rotation.x = lidRotX;

    // Smooth live eye tracking damped within anatomically safe socket range
    const clampedYaw = clamp(tgtYaw, -0.22, 0.22);
    const clampedPitch = clamp(tgtPitch, -0.11, 0.11);
    const eyeK = 1 - Math.exp(-18 * dt);
    u.eyeL.rotation.y += (clampedYaw - u.eyeL.rotation.y) * eyeK;
    u.eyeR.rotation.y += (clampedYaw - u.eyeR.rotation.y) * eyeK;
    u.eyeL.rotation.x += (clampedPitch - u.eyeL.rotation.x) * eyeK;
    u.eyeR.rotation.x += (clampedPitch - u.eyeR.rotation.x) * eyeK;
  }

  function getFaceMat(
    skinIdx: number,
    hairIdx: number,
    eyeIdx: number,
    beardStyle: BeardStyle,
    expression: PlayerExpression,
    style: number,
    seed: number,
    profileKey: string,
    faceScan?: FaceScanProfile
  ): THREE.MeshPhysicalMaterial {
    const key = `${profileKey}_${skinIdx}_${hairIdx}_${eyeIdx}_${beardStyle}_${expression}_${style}_${seed % 4}`;
    let m = faceMatCache.get(key);
    if (!m) {
      const opts = {
        skinHex: SKT[skinIdx] ?? SKT[0],
        hairHex: HCOL[hairIdx] ?? HCOL[0],
        eyeHex: ECOL[eyeIdx] ?? ECOL[0],
        beardStyle,
        expression,
        faceScan,
        style,
        seed,
      };
      const tex = createPlayerFaceTexture(opts, maxAniso);
      const roughTex = createFaceRoughnessTexture(opts, maxAniso);
      const isDeepSkin = skinIdx >= 4;
      m = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughnessMap: roughTex,
        normalMap: skinNormalTex,
        normalScale: new THREE.Vector2(0.24, 0.24),
        roughness: 1.0,
        metalness: 0.01,
        clearcoat: 0.16,
        clearcoatRoughness: 0.54,
        sheen: isDeepSkin ? 0.14 : 0.24,
        sheenColor: new THREE.Color(isDeepSkin ? 0xc07a62 : 0xffbfa8),
        sheenRoughness: 0.68,
      });
      faceMatCache.set(key, m);
    }
    return m;
  }
  const kitMats = [
    new THREE.MeshPhysicalMaterial({
      map: texSet.kitHomeMap,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.52,
      metalness: 0.02,
      sheen: 0.52,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0x9ec5ff),
    }),
    new THREE.MeshPhysicalMaterial({
      map: texSet.kitAwayMap,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.54,
      metalness: 0.02,
      sheen: 0.5,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xe2e8f0),
    }),
  ];
  const gkKitMats = [
    new THREE.MeshPhysicalMaterial({
      map: texSet.kitGkHomeMap,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.52,
      metalness: 0.03,
      sheen: 0.45,
      sheenRoughness: 0.58,
    }),
    new THREE.MeshPhysicalMaterial({
      map: texSet.kitGkAwayMap,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.52,
      metalness: 0.03,
      sheen: 0.45,
      sheenRoughness: 0.58,
    }),
  ];
  const collarMats = [
    new THREE.MeshStandardMaterial({ color: 0xdfd096, roughness: 0.48 }),
    new THREE.MeshStandardMaterial({ color: 0xd9c275, roughness: 0.48 }),
  ];
  const coachKitMat = new THREE.MeshStandardMaterial({
    color: 0x182130,
    normalMap: fabricNormalTex,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.48,
    metalness: 0.08,
  });
  const shortsTexHome = createShortsTexture("#0c3b96", "#092a6d", maxAniso);
  const shortsTexAway = createShortsTexture("#e4e9ef", "#0e43a8", maxAniso);
  const sockTexHome = createSockTexture("#0d3b92", "#b91c27", "#c8b06d", maxAniso);
  const sockTexAway = createSockTexture("#e4e9ef", "#0e43a8", "#b91c27", maxAniso);
  const refBootTex = createBlueOrangeBootTexture(maxAniso);

  const shortsMats = [
    new THREE.MeshPhysicalMaterial({
      map: shortsTexHome,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.56,
      metalness: 0.02,
      sheen: 0.38,
      sheenRoughness: 0.65,
    }),
    new THREE.MeshPhysicalMaterial({
      map: shortsTexAway,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.58,
      metalness: 0.02,
      sheen: 0.36,
      sheenRoughness: 0.65,
    }),
  ];
  const sockMats = [
    new THREE.MeshStandardMaterial({
      map: sockTexHome,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughness: 0.62,
    }),
    new THREE.MeshStandardMaterial({
      map: sockTexAway,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughness: 0.62,
    }),
  ];
  const sleeveCuffMats = [
    new THREE.MeshStandardMaterial({ color: 0xd6dce6, roughness: 0.48 }),
    new THREE.MeshStandardMaterial({ color: 0x0e43a8, roughness: 0.48 }),
  ];
  const sleeveMats = [
    new THREE.MeshPhysicalMaterial({
      color: 0x0d47b5,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.52,
      metalness: 0.03,
      sheen: 0.45,
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xe8edf3,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.54,
      metalness: 0.02,
      sheen: 0.35,
    }),
  ];
  const gkSleeveMats = [
    new THREE.MeshPhysicalMaterial({
      color: 0x0ed3b0,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.5,
      metalness: 0.03,
      sheen: 0.4,
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xff6422,
      normalMap: fabricNormalTex,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.5,
      metalness: 0.03,
      sheen: 0.4,
    }),
  ];
  // Unified iconic blue & orange football boots with white triple stripes for all players (black for coaches)
  const refBootMat = new THREE.MeshPhysicalMaterial({
    map: refBootTex,
    normalMap: bootNormalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  });
  const bootPalette = [
    refBootMat,
    refBootMat,
    refBootMat,
    refBootMat,
    new THREE.MeshPhysicalMaterial({
      color: 0x181c24,
      normalMap: bootNormalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.26,
      metalness: 0.22,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
    }),
  ];
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.72,
  });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
  const tieMats = [
    new THREE.MeshStandardMaterial({ color: 0x2f6bff, roughness: 0.38 }),
    new THREE.MeshStandardMaterial({ color: 0xe5393b, roughness: 0.38 }),
  ];

  // Shared high-detail realistic human athletic geometries (~7.05 heads tall adult ratio)
  const gTorso = createSculptedTorsoGeometry();
  const gShoulderCap = new THREE.SphereGeometry(0.185, 20, 14);
  const gCollar = new THREE.TorusGeometry(0.168, 0.032, 12, 26);
  const gShortsPelvis = new THREE.CylinderGeometry(0.405, 0.425, 0.34, 24);
  const gShortLeg = createShortsLegGeometry();
  const gThigh = createThighGeometry();
  const gKnee = new THREE.SphereGeometry(0.122, 18, 14);
  const gSockLeg = createSockLegGeometry();
  const gBoot = createBootGeometry();
  const gBootSole = new THREE.BoxGeometry(0.186, 0.028, 0.45);
  const gSleeve = new THREE.CylinderGeometry(0.158, 0.132, 0.44, 20);
  const gSleeveCuff = new THREE.CylinderGeometry(0.14, 0.138, 0.072, 20);
  const gUpperArm = new THREE.CylinderGeometry(0.118, 0.102, 0.28, 18);
  const gElbow = new THREE.SphereGeometry(0.096, 14, 10);
  const gForearm = new THREE.CylinderGeometry(0.098, 0.072, 0.46, 18);
  const gPalm = createSculptedPalmGeometry();
  const gFingers = createSculptedFingerClusterGeometry();
  const gThumb = new THREE.CapsuleGeometry(0.017, 0.05, 6, 8);
  const gBand = new THREE.CylinderGeometry(0.084, 0.082, 0.085, 16);
  const gArmband = new THREE.CylinderGeometry(0.139, 0.137, 0.108, 18);
  const gNeck = new THREE.CylinderGeometry(0.116, 0.158, 0.36, 20);
  const gHead = createSculptedHeadGeometry();
  const gEyeball = new THREE.SphereGeometry(0.041, 16, 12, -Math.PI / 2, Math.PI * 2);
  // Front-facing partial upper eyelid cap (never pokes through back of head)
  const gEyelid = new THREE.SphereGeometry(0.0475, 14, 10, 0.14, Math.PI - 0.28, 0.08, Math.PI * 0.52);
  const gEar = new THREE.SphereGeometry(0.082, 14, 10);
  const hairGeos = createSharedHairGeos();
  const gHeadband = new THREE.TorusGeometry(0.398, 0.022, 10, 32);
  const headbandMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });

  const numBadgeCache = new Map<string, THREE.MeshBasicMaterial>();
  const backPlateCache = new Map<string, THREE.MeshBasicMaterial>();
  function getBackPlateMat(name: string, num: number, darkInk: boolean, inkHex?: string) {
    const key = `${name}_${num}_${darkInk ? 1 : 0}_${inkHex || ""}`;
    let m = backPlateCache.get(key);
    if (!m) {
      const t = createPlayerBackPlateTexture(name, num, darkInk, inkHex, maxAniso);
      m = new THREE.MeshBasicMaterial({
        map: t,
        transparent: true,
        alphaTest: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      backPlateCache.set(key, m);
    }
    return m;
  }
  function getNumberBadgeMat(num: number, darkInk: boolean, inkHex?: string) {
    const key = `${num}_${darkInk ? 1 : 0}_${inkHex || ""}`;
    let m = numBadgeCache.get(key);
    if (!m) {
      const t = createNumberBadgeTexture(num, darkInk, inkHex);
      m = new THREE.MeshBasicMaterial({
        map: t,
        transparent: true,
        alphaTest: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      numBadgeCache.set(key, m);
    }
    return m;
  }

  function mkMesh(
    team: number,
    gk: boolean,
    suit: boolean,
    seed = 0,
    spec?: EfootballPlayerSpec
  ): THREE.Group {
    let a = (seed * 9301 + 49297) % 233280;
    const rn = (n: number) => {
      a = (a * 9301 + 49297) % 233280;
      return Math.floor((a / 233280) * n);
    };
    const g = new THREE.Group();
    const sh = suit ? coachKitMat : gk ? gkKitMats[team] : kitMats[team];
    const so = suit ? coachKitMat : sockMats[team];
    const shrt = suit ? coachKitMat : shortsMats[team];
    const bootMat = suit ? bootPalette[4] : refBootMat;
    const bodyScaleY = suit
      ? 1.02
      : spec?.heightCm
      ? clamp(spec.heightCm / 182, 0.91, 1.12)
      : 1.0;
    const buildMul = suit
      ? 1.02
      : spec?.build === "muscular"
      ? 1.08
      : spec?.build === "lean"
      ? 0.935
      : 1.0;
    const bodyScaleXZ = buildMul * (0.97 + (bodyScaleY - 1) * 0.16);
    const u: Partial<RigUserData> = {
      bodyScaleY,
      bodyScaleXZ,
      stridePhase: (seed * 1.37) % (Math.PI * 2),
      anim: {
        bodyY: 0,
        bodyRX: 0,
        bodyRZ: 0,
        torsoX: 0,
        torsoY: 0,
        torsoZ: 0,
        hipL: 0,
        hipR: 0,
        hipLZ: -0.045,
        hipRZ: 0.045,
        kneeL: 0.06,
        kneeR: 0.06,
        ankleL: 0,
        ankleR: 0,
        armL: -0.04,
        armR: -0.04,
        armLZ: -0.14,
        armRZ: 0.14,
        elbowL: -0.24,
        elbowR: -0.24,
        headX: 0,
        headY: 0,
        strideAmp: 0,
      },
    };
    const skinIdx = spec ? spec.skin : rn(6);
    const hairIdx = suit ? 5 : spec ? spec.hair : rn(6);
    const skin = skinM[skinIdx];
    const st = spec ? spec.style : rn(9);
    const hc = hairM[hairIdx];
    const eyeIdx =
      spec?.eyeColor !== undefined
        ? spec.eyeColor % ECOL.length
        : skinIdx === 0 && seed % 2 === 0
        ? 3
        : skinIdx === 1 && seed % 3 === 0
        ? 2
        : seed % 2;
    const expression: PlayerExpression = suit ? "calm" : spec?.expression ?? "focused";
    const rawBeard = spec ? spec.beard : !suit && rn(3) === 0;
    const beardStyle: BeardStyle = rawBeard
      ? st === 4 || spec?.num === 4 || spec?.num === 11
        ? "full"
        : spec?.num === 10
        ? "stubble"
        : seed % 3 === 0
        ? "full"
        : "stubble"
      : !suit && (spec?.num === 7 || spec?.num === 9 || spec?.num === 2) && skinIdx <= 2 && st !== 2
      ? "stubble"
      : "none";
    const isCaptain = !suit && !gk && (spec?.num === 10 || spec?.num === 7);
    const add = (
      par: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      cast = false
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (cast && !isSoftwareGl) m.castShadow = true;
      par.add(m);
      return m;
    };
    const piv = (x: number, y: number) => {
      const o = new THREE.Group();
      o.position.set(x, y, 0);
      g.add(o);
      return o;
    };

    // Sculpted LatheGeometry realistic PES 2013 athletic torso (loose hem drapes over shorts)
    const slvMat = suit ? coachKitMat : gk ? gkSleeveMats[team] : sleeveMats[team];
    const torso = add(g, gTorso, sh, 0, 2.74, 0, true);
    u.torso = torso;

    const collar = add(g, gCollar, suit ? tieMats[team] : collarMats[team], 0, 3.49, 0.01);
    collar.rotation.x = Math.PI / 2 + 0.18;
    collar.scale.set(1.0, 0.85, 1);

    if (!suit && spec) {
      const numPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.66, 0.66),
        getBackPlateMat(
          spec.name,
          spec.num,
          team === 1 || (gk && team === 0),
          !gk && team === 0 ? "#e8c868" : undefined
        )
      );
      numPlate.position.set(0, 2.94, -0.322);
      numPlate.rotation.y = Math.PI;
      g.add(numPlate);
    }

    // Tailored athletic football shorts
    const shortsPelvis = add(g, gShortsPelvis, shrt, 0, 2.08, 0, true);
    shortsPelvis.scale.set(1.02, 1.0, 0.68);
    u.shortsHem = shortsPelvis;

    // Anatomically proportioned neck & adult human head (~7.05 heads tall — no oversized cartoon head!)
    add(g, gNeck, skin, 0, 3.6, -0.01);
    const head = piv(0, 3.92);
    head.scale.setScalar(0.64);
    u.head = head;
    const fs = spec?.faceScan;
    const faceMat = getFaceMat(
      skinIdx,
      hairIdx,
      eyeIdx,
      beardStyle,
      expression,
      st,
      seed,
      spec?.name || `gen_${seed}`,
      fs
    );
    add(head, getCustomHeadGeo(spec), faceMat, 0, 0.02, 0, true);

    // Individually positioned glossy 3D eyeballs & animated upper blinking eyelids matched to each player's FaceScanProfile
    const R_HEAD = 0.415;
    const faceW = fs?.faceWidth ?? 1.0;
    const headH = fs?.headHeight ?? 1.0;
    const browS = fs?.browStrength ?? 1.0;
    const eyeSp = fs?.eyeSpacing ?? 1.0;
    const eyeSz = fs?.eyeSize ?? 1.0;
    const eyeTilt = fs?.eyeTilt ?? 0;
    const sinT = Math.sin(0.468 * Math.PI);
    const cosT = Math.cos(0.468 * Math.PI);
    const dPhi = 0.4111 * eyeSp;
    const eyeNx = Math.sin(dPhi) * sinT;
    const eyeNz = Math.cos(dPhi) * sinT;
    const eyeXAbs = eyeNx * R_HEAD * 0.87 * faceW;
    const eyeYPos = 0.02 + cosT * R_HEAD * 1.15 * headH;
    const zSurf =
      eyeNz * R_HEAD * 0.96 -
      (eyeNz > 0.35 ? (eyeNz - 0.35) * 0.045 : 0) -
      0.035 +
      0.0067 * browS;
    const eyeZPos = zSurf - 0.024 * eyeSz;
    const eyeMat = getEyeMat(eyeIdx);
    for (const s of [-1, 1]) {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * eyeXAbs, eyeYPos, eyeZPos);
      eyeSocket.scale.set(1.06 * eyeSz, 0.92 * eyeSz, 0.92 * eyeSz);
      head.add(eyeSocket);

      const eyePivot = new THREE.Group();
      eyePivot.add(new THREE.Mesh(gEyeball, eyeMat));
      eyeSocket.add(eyePivot);

      const lidPivot = new THREE.Group();
      lidPivot.rotation.z = s * eyeTilt * 0.65;
      lidPivot.rotation.x = -0.96;
      lidPivot.add(new THREE.Mesh(gEyelid, skin));
      eyeSocket.add(lidPivot);

      if (s < 0) {
        u.eyeL = eyePivot;
        u.eyelidL = lidPivot;
      } else {
        u.eyeR = eyePivot;
        u.eyelidR = lidPivot;
      }
    }
    u.blinkTimer = 0.3 + (rn(100) / 100) * 2.2;
    u.blinkProgress = -1;
    u.blinkInterval = 2.4 + (rn(100) / 100) * 3.4;

    // Sculpted tucked ears scaled by player's faceScan profile aligned tight against angular skull sides
    const earS = fs?.earSize ?? 1.0;
    for (const s of [-1, 1]) {
      const ear = add(head, gEar, skin, s * 0.34 * faceW, -0.02, -0.04);
      ear.scale.set(0.42 * earS, 1.18 * earS, 0.72 * earS);
      ear.rotation.y = s * -0.22;
    }

    // Layered anisotropic-strand PES hairstyles (+ classic Montolivo hairband on long wavy hair)
    const hairGrp = buildLayeredHair(st, hc, hairGeos, !isSoftwareGl);
    head.add(hairGrp);
    if (st === 4 && !suit) {
      const hb = add(head, gHeadband, headbandMat, 0, 0.22, -0.02);
      hb.rotation.x = Math.PI / 2 - 0.16;
      hb.scale.set(0.95, 1.0, 1.0);
    }

    if (suit) add(g, new THREE.BoxGeometry(0.14, 0.72, 0.05), tieMats[team], 0, 2.84, 0.31);

    for (const s of [-1, 1]) {
      const l = piv(s * 0.21, 1.98);
      const a2 = piv(s * 0.54, 3.24);

      // Wide loose shorts leg moves naturally with the thigh
      add(l, gShortLeg, shrt, 0, -0.1, 0, true);
      if (!suit && spec && s === 1) {
        const thighNum = new THREE.Mesh(
          new THREE.PlaneGeometry(0.24, 0.24),
          getNumberBadgeMat(spec.num, team === 1)
        );
        thighNum.position.set(0.05, -0.24, 0.262);
        thighNum.rotation.y = 0.22;
        l.add(thighNum);
      }

      // Articulated muscular quad thigh -> knee pivot -> calf/sock -> ankle pivot -> boot flush at y=0
      add(l, gThigh, suit ? coachKitMat : skin, 0, -0.38, 0, true);
      const knee = new THREE.Group();
      knee.position.set(0, -0.84, 0);
      l.add(knee);
      add(knee, gKnee, suit ? coachKitMat : skin, 0, 0, 0.025).scale.set(0.95, 1.05, 0.88);
      add(knee, gSockLeg, so, 0, -0.04, 0, true);

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.98, 0);
      knee.add(ankle);
      // Sleek contoured football cleat resting flush at y = 0.0 (1.98 - 0.84 - 0.98 - 0.16 = 0)
      add(ankle, gBoot, bootMat, 0, -0.16, 0.02, true);
      add(ankle, gBootSole, studMat, 0, -0.146, 0.08);

      // Sculpted shoulder deltoid, draped jersey sleeve + contrasting cuff, bent elbow & curled hand
      add(a2, gShoulderCap, slvMat, 0, -0.02, 0, true);
      add(a2, gSleeve, slvMat, s * 0.02, -0.22, 0, true);
      if (!suit) add(a2, gSleeveCuff, sleeveCuffMats[team], s * 0.02, -0.42, 0);
      if (isCaptain && s === -1) add(a2, gArmband, captainBandMat, s * 0.02, -0.36, 0);

      // Exposed muscular bicep
      add(a2, gUpperArm, suit ? coachKitMat : skin, s * 0.02, -0.5, 0);

      // Natural slightly bent athletic elbow & tapered forearm + wrist tape + gripped hand
      const elbow = new THREE.Group();
      elbow.position.set(s * 0.02, -0.62, 0);
      elbow.rotation.x = -0.24;
      a2.add(elbow);
      add(elbow, gElbow, suit ? coachKitMat : skin, 0, 0, 0);
      add(elbow, gForearm, gk ? gloveMat : suit ? coachKitMat : skin, 0, -0.23, 0, true);
      if (!suit && !gk && spec && spec.num % 2 === 1) {
        add(elbow, gBand, tapeMat, 0, -0.41, 0);
      }
      const handMat = gk ? gloveMat : skin;
      const handScale = gk ? 1.22 : 1.0;
      add(elbow, gPalm, handMat, 0, -0.505, 0.014).scale.setScalar(handScale);
      const fing = add(elbow, gFingers, handMat, 0, -0.585, 0.036);
      fing.rotation.x = 0.44;
      fing.scale.setScalar(handScale);
      const thumb = add(elbow, gThumb, handMat, -s * 0.02, -0.515, 0.068);
      thumb.rotation.set(0.65, 0, s * -0.28);
      thumb.scale.setScalar(handScale);

      if (s < 0) {
        u.lL = l;
        u.kneeL = knee;
        u.ankleL = ankle;
        u.aL = a2;
        u.elbowL = elbow;
      } else {
        u.lR = l;
        u.kneeR = knee;
        u.ankleR = ankle;
        u.aR = a2;
        u.elbowR = elbow;
      }
    }

    add(g, new THREE.CircleGeometry(1.02, 18), shM, 0, 0.03, 0).rotation.x = -Math.PI / 2;
    g.rotation.order = "YXZ";
    g.userData = u;
    return g;
  }

  const heroes = EF2027_HEROES.map((h, i) =>
    mkMesh(h.team, false, false, i + 10, h.spec)
  );
  heroes.forEach((h, i) => {
    const hu = h.userData as RigUserData;
    h.scale.set(1.58 * hu.bodyScaleXZ, 1.58 * hu.bodyScaleY, 1.58 * hu.bodyScaleXZ);
    h.position.set([-7.8, -2.6, 2.6, 7.8][i], 0, 0);
    h.visible = false;
    sc.add(h);
  });

  const coaches = [0, 1].map((t) => {
    const m = mkMesh(t, false, true, 2 + t);
    m.scale.setScalar(PS);
    m.position.set(t ? 16 : -16, 0, -((H / 2) * S + 2.3));
    m.visible = false;
    sc.add(m);
    return m;
  });

  // Crisp ground ring + minimal forward indicator (yellow P1 matches classic & FC Mobile style)
  const rings = [0xffe34f, 0xff5a5c].map((c) => {
    const grp = new THREE.Group();
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.72, 36),
      new THREE.MeshBasicMaterial({
        color: c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    r.rotation.x = -Math.PI / 2;
    grp.add(r);

    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.48, 3),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.05, 2.02);
    grp.add(arrow);

    grp.position.y = 0.04;
    grp.visible = false;
    sc.add(grp);
    return grp;
  });

  // Floating 3D inverted yellow/red marker cone above controlled player (readable from all camera angles)
  const headCursors = [0xffe34f, 0xff5a5c].map((c) => {
    const cur = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.82, 12),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.96,
      })
    );
    cur.rotation.x = Math.PI;
    cur.visible = false;
    sc.add(cur);
    return cur;
  });

  // Subtle translucent hollow grey inverted triangle for nearest teammate switch preview
  const nextSwitchShape = new THREE.Shape();
  nextSwitchShape.moveTo(-0.34, 0.3);
  nextSwitchShape.lineTo(0.34, 0.3);
  nextSwitchShape.lineTo(0, -0.26);
  nextSwitchShape.closePath();
  const nextSwitchHole = new THREE.Path();
  nextSwitchHole.moveTo(-0.19, 0.21);
  nextSwitchHole.lineTo(0.19, 0.21);
  nextSwitchHole.lineTo(0, -0.1);
  nextSwitchHole.closePath();
  nextSwitchShape.holes.push(nextSwitchHole);
  const nextSwitchCursor = new THREE.Mesh(
    new THREE.ShapeGeometry(nextSwitchShape),
    new THREE.MeshBasicMaterial({
      color: 0xe6efe8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  nextSwitchCursor.visible = false;
  sc.add(nextSwitchCursor);

  // 3D Ball Air Landing / Pass Target Ring
  const airRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.45, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd23f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  airRing.rotation.x = -Math.PI / 2;
  airRing.position.y = 0.06;
  airRing.visible = false;
  sc.add(airRing);

  const passRing = new THREE.Mesh(
    new THREE.RingGeometry(1.3, 1.72, 24),
    new THREE.MeshBasicMaterial({
      color: 0x3ddc84,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  passRing.rotation.x = -Math.PI / 2;
  passRing.position.y = 0.06;
  passRing.visible = false;
  sc.add(passRing);

  // 3D Parabolic Set-Piece Trajectory Arc (InstancedMesh of glowing spheres)
  const ARC_COUNT = 14;
  const arcMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.28, 8, 6),
    new THREE.MeshBasicMaterial({
      color: 0xffd23f,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
    ARC_COUNT
  );
  arcMesh.frustumCulled = false;
  arcMesh.visible = false;
  sc.add(arcMesh);

  // 3D Turf Dust & Goal Confetti Particles (InstancedMesh pool)
  const PART_COUNT = 48;
  const partGeo = new THREE.BoxGeometry(0.32, 0.32, 0.14);
  const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const partMesh = new THREE.InstancedMesh(partGeo, partMat, PART_COUNT);
  partMesh.frustumCulled = false;
  const particles: Array<{
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    life: number;
    maxLife: number;
    scale: number;
    grav: number;
  }> = [];
  for (let i = 0; i < PART_COUNT; i++) {
    particles.push({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0, maxLife: 1, scale: 1, grav: 0.025 });
    dm.position.set(0, -50, 0);
    dm.scale.setScalar(0.01);
    dm.updateMatrix();
    partMesh.setMatrixAt(i, dm.matrix);
    partMesh.setColorAt(i, cc.setHex(0xffffff));
  }
  partMesh.instanceMatrix.needsUpdate = true;
  if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
  sc.add(partMesh);
  let partHead = 0;
  const spawnParticle = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    hex: number,
    maxLife: number,
    scale = 1,
    grav = 0.022
  ) => {
    const pt = particles[partHead];
    pt.x = x;
    pt.y = y;
    pt.z = z;
    pt.vx = vx;
    pt.vy = vy;
    pt.vz = vz;
    pt.rx = Math.random() * 6;
    pt.ry = Math.random() * 6;
    pt.life = maxLife;
    pt.maxLife = maxLife;
    pt.scale = scale;
    pt.grav = grav;
    partMesh.setColorAt(partHead, cc.setHex(hex));
    if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
    partHead = (partHead + 1) % PART_COUNT;
  };
  const spawnBurst = (wx: number, wy: number, count: number, hexPalette: number[], upPower = 0.28, scale = 0.9) => {
    const sx = (wx - W / 2) * S;
    const sz = (wy - GY) * S;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.08 + Math.random() * 0.28;
      spawnParticle(
        sx,
        0.35 + Math.random() * 0.6,
        sz,
        Math.cos(a) * spd,
        upPower * (0.6 + Math.random() * 0.8),
        Math.sin(a) * spd,
        hexPalette[(Math.random() * hexPalette.length) | 0],
        34 + Math.random() * 34,
        scale * (0.7 + Math.random() * 0.7),
        0.018
      );
    }
  };

  const ret = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.8, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffd23f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  ret.rotation.y = Math.PI / 2;
  ret.visible = false;
  sc.add(ret);

  const ballMat = new THREE.MeshPhysicalMaterial({
    map: texSet.ballMap,
    roughness: 0.3,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const bm = new THREE.Mesh(new THREE.SphereGeometry(0.84, 24, 18), ballMat);
  if (!isSoftwareGl) bm.castShadow = true;
  sc.add(bm);
  const bs = new THREE.Mesh(new THREE.CircleGeometry(0.85, 14), shM);
  bs.rotation.x = -Math.PI / 2;
  bs.position.y = 0.04;
  sc.add(bs);

  // Fire-shot trail pool (PES Stunning Shot visual streak)
  const fireTrail: Array<{ m: THREE.Mesh; x: number; y: number; z: number; life: number }> = [];
  const trailGeo = new THREE.SphereGeometry(0.48, 10, 8);
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xff6b2b,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(trailGeo, trailMat);
    m.visible = false;
    sc.add(m);
    fireTrail.push({ m, x: 0, y: 0, z: 0, life: 0 });
  }
  let fireTrailHead = 0;
  if (!isSoftwareGl) renderer.compile(sc, cam);

  /* ---------- audio ---------- */
  let AC: AudioContext | null = null;
  let NB: AudioBuffer | null = null;
  let bus: GainNode | null = null;
  let crowdG: GainNode | null = null;
  let crowdF: BiquadFilterNode | null = null;
  let mute = false;
  let boost = 0;

  function audioInit() {
    if (AC) {
      if (AC.state === "suspended") AC.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      AC = new AudioCtx();
    } catch {
      return;
    }
    bus = AC.createGain();
    bus.gain.value = mute ? 0 : 0.8;
    bus.connect(AC.destination);

    const n = AC.sampleRate * 2;
    NB = AC.createBuffer(1, n, AC.sampleRate);
    const d = NB.getChannelData(0);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l = l * 0.9 + (Math.random() * 2 - 1) * 0.1;
      d[i] = l * 3;
    }
    const s = AC.createBufferSource();
    s.buffer = NB;
    s.loop = true;
    crowdF = AC.createBiquadFilter();
    crowdF.type = "bandpass";
    crowdF.frequency.value = 700;
    crowdF.Q.value = 0.6;
    crowdG = AC.createGain();
    crowdG.gain.value = 0.14;
    s.connect(crowdF);
    crowdF.connect(crowdG);
    crowdG.connect(bus);
    s.start();
    if (AC.state === "suspended") AC.resume().catch(() => {});
  }

  const siuuuAudio = new Audio("/assets/aistudio/cr_suuu_d6_cbfbc3c5.mp3");
  siuuuAudio.volume = 0.85;
  siuuuAudio.preload = "auto";
  const uefaAudio = new Audio("/assets/aistudio/uefa_a0146c6e.mp3");
  uefaAudio.volume = 0.45;
  uefaAudio.preload = "auto";
  const toggleAudio = new Audio("/assets/aistudio/toggle_c3eb3526.wav");
  toggleAudio.volume = 0.42;
  toggleAudio.preload = "auto";

  const playSiuuu = () => {
    if (mute) return;
    try {
      siuuuAudio.currentTime = 0;
      void siuuuAudio.play().catch(() => {});
    } catch {
      // Ignore playback blocks
    }
  };
  const playUefaAnthem = () => {
    if (mute) return;
    try {
      uefaAudio.currentTime = 0;
      void uefaAudio.play().catch(() => {});
    } catch {
      // Ignore playback blocks
    }
  };
  const stopUefaAnthem = () => {
    try {
      uefaAudio.pause();
      uefaAudio.currentTime = 0;
    } catch {
      // Ignore
    }
  };
  const stopSiuuu = () => {
    try {
      siuuuAudio.pause();
      siuuuAudio.currentTime = 0;
    } catch {
      // Ignore
    }
  };
  const playToggle = () => {
    if (mute) return;
    try {
      toggleAudio.currentTime = 0;
      void toggleAudio.play().catch(() => {});
    } catch {
      // Ignore playback blocks
    }
  };

  function toggleMute() {
    mute = !mute;
    if (bus) bus.gain.value = mute ? 0 : 0.8;
    siuuuAudio.muted = mute;
    uefaAudio.muted = mute;
    toggleAudio.muted = mute;
    if (mute) {
      siuuuAudio.pause();
      uefaAudio.pause();
    }
    onMuteChange?.(mute);
  }

  function tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    dl = 0
  ) {
    if (!AC || !bus) return;
    const t = AC.currentTime + dl;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function burst(dur: number, freq: number, vol: number) {
    if (!AC || !NB || !bus) return;
    const t = AC.currentTime;
    const s = AC.createBufferSource();
    const f = AC.createBiquadFilter();
    const g = AC.createGain();
    s.buffer = NB;
    f.type = "bandpass";
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  }

  function cheer(dur: number, vol: number) {
    if (!AC || !bus) return;
    const t = AC.currentTime;
    const g = AC.createGain();
    const f = AC.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 900;
    f.Q.value = 1.2;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * 0.3, t + 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    f.connect(g);
    g.connect(bus);
    for (let i = 0; i < 7; i++) {
      const o = AC.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 150 + Math.random() * 150;
      o.detune.value = Math.random() * 40 - 20;
      o.connect(f);
      o.start(t);
      o.stop(t + dur);
    }
  }

  const whistle = (d: number, dl = 0) => tone(2900, 3050, d, "sine", 0.1, dl);
  const sndPost = () => {
    tone(740, 310, 0.34, "triangle", 0.24);
    tone(1180, 520, 0.24, "sine", 0.12);
    cheer(0.9, 0.45);
    boost = Math.max(boost, 0.18);
  };
  const sndCard = () => {
    whistle(0.18);
    whistle(0.24, 0.24);
  };
  const showAlert = (text: string, toneKind: MatchAlertTone = "info", durationMs = 2200) => {
    if (alertTimer) window.clearTimeout(alertTimer);
    onMatchAlert?.({ text, tone: toneKind });
    alertTimer = window.setTimeout(() => {
      onMatchAlert?.(null);
      alertTimer = 0;
    }, durationMs);
  };
  const sayCommentary = (text: string) => {
    if (mute) return;
    const now = performance.now();
    if (now - lastCommentaryAt < 2400) return;
    lastCommentaryAt = now;
    try {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ar-SA";
      u.rate = 1.08;
      u.pitch = 1.02;
      u.volume = 0.72;
      synth.speak(u);
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  };
  const sndKick = (pw: number) => {
    tone(150 + pw * 8, 55, 0.12, "sine", Math.min(0.9, pw / 11));
    burst(0.05, 1600, 0.25);
  };
  const sndTackle = () => {
    burst(0.16, 900, 0.7);
    cheer(0.7, 0.4);
  };
  const sndFire = () => {
    burst(0.6, 500, 0.5);
    tone(300, 900, 0.5, "sawtooth", 0.05);
    cheer(1.2, 0.5);
    boost = Math.max(boost, 0.12);
  };
  const sndGoal = (mine: boolean) => {
    boost = mine ? 0.6 : 0.25;
    cheer(mine ? 2.4 : 1.2, mine ? 0.9 : 0.4);
    if (mine) {
      tone(330, 330, 0.7, "sawtooth", 0.06);
      tone(330, 330, 0.7, "sawtooth", 0.06, 0.9);
    } else whistle(0.4);
  };
  const sndEnd = () => {
    whistle(0.25);
    whistle(0.25, 0.4);
    whistle(0.7, 0.8);
    boost = 0.4;
    cheer(1.8, 0.7);
  };

  function audioTick() {
    try {
      if (!AC || !crowdG || !crowdF) return;
      const near = Math.max(0, 1 - Math.min(ball.x, W - ball.x) / 260);
      const t = AC.currentTime;
      const live =
        state === "play" ||
        state === "goal" ||
        state === "count" ||
        state === "startcut" ||
        state === "halftime" ||
        state === "pens";
      const base =
        state === "pause" || state === "menu" || state === "intro" || state === "end"
          ? 0.02
          : live
          ? state === "startcut" || state === "halftime"
            ? 0.16
            : 0.14 + (state === "play" ? near * 0.1 : 0)
          : 0.02;
      crowdG.gain.setTargetAtTime(base + boost, t, 0.12);
      crowdF.frequency.setTargetAtTime(650 + near * 250 + boost * 900, t, 0.15);
      boost *= 0.985;
    } catch {
      // Ignore audio scheduling glitches
    }
  }

  function rumble(c: HumanController | null, d: number, s: number, w: number) {
    try {
      const pad = c?.pad as
        | (Gamepad & {
            vibrationActuator?: {
              playEffect?: (
                type: string,
                opts: { duration: number; strongMagnitude: number; weakMagnitude: number }
              ) => void;
            };
          })
        | null;
      const a = pad?.vibrationActuator;
      if (a?.playEffect) {
        a.playEffect("dual-rumble", { duration: d, strongMagnitude: s, weakMagnitude: w });
      }
    } catch {
      // Ignore gamepad vibration unsupported
    }
  }

  /* ---------- game logic ---------- */
  function kick(
    p: Player,
    dx: number,
    dy: number,
    pw: number,
    target: Player | null = null,
    spin = 0
  ) {
    const l = Math.hypot(dx, dy) || 1;
    ball.fire = 0;
    ball.air = 0;
    ball.spin = spin;
    if (target) {
      lastPasser = p;
      lastPassCd = 65;
    } else {
      lastPasser = null;
      lastPassCd = 0;
    }
    lastTouch = p;
    passTarget = target;
    passTimer = target ? clamp(Math.round(flightFrames(l, pw) + 32), 58, 130) : 0;
    sndKick(pw);
    p.kickAnim = pw > 12.2 ? 22 : 18;
    p.kickPower = pw;
    p.lastKickKind = pw > 12.2 ? "shot" : "pass";
    ball.vx = (dx / l) * pw * V;
    ball.vy = (dy / l) * pw * V;
    ball.x = p.x + (dx / l) * 18;
    ball.y = p.y + (dy / l) * 18;
    kickCd = 11;
    if (pw > 10) spawnBurst(ball.x, ball.y, 5, [0x2a8f43, 0x1d682f, 0xffffff], 0.22, 0.75);
  }

  function steal(a: Player, v: Player) {
    ball.x = a.x + a.dx * 14;
    ball.y = a.y + a.dy * 14;
    ball.vx = a.vx * 1.1;
    ball.vy = a.vy * 1.1;
    ball.spin = 0;
    v.stun = 44;
    kickCd = 0;
    ball.fire = 0;
    passTarget = null;
    passTimer = 0;
    lastPasser = null;
    lastPassCd = 0;
    lastTouch = a;
    sndTackle();
    camShake = Math.max(camShake, 0.22);
    spawnBurst(a.x, a.y, 8, [0x2a8f43, 0x6b5b3b, 0x175426], 0.24, 0.85);
    if (a.sl > 0 && Math.random() < 0.18 && state === "play") {
      sndCard();
      showAlert(`بطاقة صفراء! ${a.name}`, "card", 2400);
      sayCommentary("إنذار وبطاقة صفراء بعد تدخل قوي");
    }
  }

  function nearestEnemyDist(team: 0 | 1, tx: number, ty: number, ignoreGk = false) {
    let best = 1e9;
    for (const o of P) {
      if (o.team !== team) {
        if (ignoreGk && o.role === "gk") continue;
        const d = Math.hypot(o.x - tx, o.y - ty);
        if (d < best) best = d;
      }
    }
    return best;
  }

  function laneSafety(p: Player, tx: number, ty: number, ig = false) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const L = Math.hypot(dx, dy) || 1;
    const L2 = L * L;
    let safety = 1.0;
    for (const o of P) {
      if (o.team !== p.team && !o.stun) {
        if (ig && o.role === "gk") continue;
        // Include subtle opponent interception anticipation
        const ox = o.x + o.vx * 3.5;
        const oy = o.y + o.vy * 3.5;
        const px = ox - p.x;
        const py = oy - p.y;
        const u = (px * dx + py * dy) / L2;
        if (u > 0.04 && u < 1.02) {
          const perp = Math.abs(px * dy - py * dx) / L;
          // Corridor widens slightly toward mid/receiver because ball slows with friction
          const blockR = 24 + u * 22;
          if (perp < blockR) {
            const threat = (1 - perp / blockR) * (0.65 + u * 0.45);
            safety = Math.min(safety, 1 - Math.min(1, threat * 1.15));
          }
        }
      }
    }
    return safety;
  }

  function laneClear(p: Player, tx: number, ty: number, ig = false) {
    return laneSafety(p, tx, ty, ig) > 0.28;
  }

  function interceptPoint(p: Player, maxFrames = 68): [number, number] {
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp < 0.8) return [ball.x, ball.y];
    const paceFactor = p.spec?.stats ? 0.94 + (p.spec.stats.pace - 78) * 0.004 : 1.0;
    const pSp = 4.65 * paceFactor * V;
    let bx = ball.x;
    let by = ball.y;
    let bvx = ball.vx;
    let bvy = ball.vy;
    for (let f = 1; f <= maxFrames; f++) {
      bx += bvx;
      by += bvy;
      bvx *= 0.987;
      bvy *= 0.987;
      if (bx < 12 || bx > W - 12 || by < 12 || by > H - 12) {
        return [clamp(bx, 18, W - 18), clamp(by, 18, H - 18)];
      }
      if (Math.hypot(bx - p.x, by - p.y) <= pSp * f + 18) {
        return [bx, by];
      }
    }
    return [clamp(bx, 20, W - 20), clamp(by, 20, H - 20)];
  }

  function aiPassPlan(
    p: Player,
    pressed: boolean
  ): { m: Player; tx: number; ty: number; pw: number; score: number } | null {
    const dir = p.team ? -1 : 1;
    const att = p.team ? 0 : W;
    const own = p.team ? W : 0;
    const inOwnThird = Math.abs(p.x - own) < W * 0.34;
    let best: { m: Player; tx: number; ty: number; pw: number; score: number } | null = null;
    let bs = -1e9;

    for (const m of P) {
      if (m.team !== p.team || m === p || m.stun > 0) continue;
      // Allow safe back-pass to GK only when heavily pressed in our own third
      if (m.role === "gk" && (!pressed || !inOwnThird)) continue;

      const d0 = dist(m, p);
      if (d0 < 65 || d0 > 1100) continue;

      // Evaluate standard led pass
      const lead = leadPos(p, m, false);
      const candidates: Array<[number, number, number, number]> = [
        [lead[0], lead[1], lead[2], 0],
      ];

      // Also consider a through-ball into space if teammate is ahead of passer
      if (m.role !== "gk" && (m.x - p.x) * dir > 35 && Math.abs(att - m.x) > 190) {
        const spX = clamp(m.x + dir * 155, 60, W - 60);
        const spY = clamp(m.y + (GY - m.y) * 0.14 + m.vy * 8, 46, H - 46);
        const sd = Math.max(40, Math.hypot(spX - p.x, spY - p.y) - 18);
        candidates.push([spX, spY, clamp(passPw(sd, p) * 1.08, 6.2, 18.2), 28]);
      }

      for (const [tx, ty, pw, bonus] of candidates) {
        const d = Math.hypot(tx - p.x, ty - p.y);
        if (d < 62 || d > 1140) continue;
        const safety = laneSafety(p, tx, ty, true);
        if (safety < 0.24) continue;

        const open = Math.min(nearestEnemyDist(p.team, tx, ty, true), 210);
        const prog = (tx - p.x) * dir;
        const receiverRun = m.vx * dir;
        const gkPenalty = m.role === "gk" ? -85 : 0;
        const pingPongPenalty = lastPasser === m && lastPassCd > 0 && !pressed ? -95 : 0;
        const boxBonus =
          Math.abs(att - tx) < 500 && Math.abs(ty - GY) < 420 && open > 70 ? 48 : 0;
        // Prefer slightly wider safe outlets over congested midfield when pressed
        const reliefBonus = pressed && prog > -240 && open > 95 ? 55 : 0;

        const s =
          prog * 0.22 +
          open * 0.85 +
          safety * 155 -
          Math.max(0, d - 280) * 0.08 +
          Math.max(-20, receiverRun * 14) +
          boxBonus +
          reliefBonus +
          bonus +
          gkPenalty +
          pingPongPenalty;

        if (s > bs) {
          bs = s;
          best = { m, tx, ty, pw, score: s };
        }
      }
    }
    const minAccept = pressed ? -20 : 120;
    return best && bs > minAccept ? best : null;
  }


  function aiMove(p: Player): [number, number] {
    const t = p.team;
    const dir = t ? -1 : 1;
    const att = t ? 0 : W;
    const own = t ? W : 0;
    const bo = ballOwner;
    const hasT = bo && bo.team === t;
    let tx: number;
    let ty: number;
    let sp = mode === 1 && t ? [2.7, 3, 3.4][diff] : 3.1;

    if (passTarget === p && passTimer > 0 && !(ball.air > 0) && !bo) {
      // Active pass receiver sprints onto the optimal intercept line to meet the ball cleanly
      const ip = interceptPoint(p);
      tx = ip[0];
      ty = ip[1];
      sp *= 1.18;
    } else if (bo === p) {
      p.aiT = (p.aiT || 0) - 1;
      let press = 0;
      let n: Player | null = null;
      let nd = 1e9;
      for (const o of P) {
        if (o.team !== t && o.role !== "gk") {
          const d = dist(o, p);
          if (d < 105) press++;
          if (d < nd) {
            nd = d;
            n = o;
          }
        }
      }
      if (
        Math.abs(att - p.x) < 580 &&
        Math.abs(p.y - GY) > 290 &&
        kickCd === 0 &&
        Math.random() < 0.045
      ) {
        lob(p, att - dir * 165, GY + (Math.random() - 0.5) * 160);
        return [0, 0];
      }
      if (
        Math.abs(att - p.x) < 780 &&
        kickCd === 0 &&
        Math.random() < 0.042 &&
        laneClear(p, att, GY, true)
      ) {
        const cornerY = GY + (p.y > GY ? -1 : 1) * (GH * 0.65);
        const curl = clamp((GY - p.y) * 0.00014, -0.032, 0.032) * dir;
        kick(p, att - p.x, cornerY - p.y, 14.5, null, curl);
        return [0, 0];
      }
      if (p.aiT <= 0 && kickCd === 0) {
        const shouldScan = press > 0 || nd < 145 || Math.random() < 0.04;
        if (shouldScan) {
          const plan = aiPassPlan(p, press > 0 || nd < 95);
          if (plan && (press > 0 || nd < 130 || plan.score > 165)) {
            p.aiT = press > 0 ? 18 : 26;
            kick(p, plan.tx - p.x, plan.ty - p.y, plan.pw, plan.m);
            return [0, 0];
          }
          p.aiT = 10;
        }
      }
      tx = att;
      ty = GY;
      if (n && nd < 155) ty = clamp(p.y + (p.y >= n.y ? 260 : -260), 40, H - 40);
      sp *= 1.07;
    } else if (hasT) {
      const L = p.line;
      let baseX: number;
      let baseY: number;
      if (L === "A") {
        // Wingers hug open flank space and strikers attack the penalty box channels
        const isWide = Math.abs(p.hy - GY) > 220;
        const nearBox = Math.abs(att - bo.x) < 680;
        baseX = clamp(bo.x + dir * (nearBox ? 250 : 390), 130, W - 130);
        baseY = isWide && nearBox
          ? clamp(p.hy * 0.62 + GY * 0.38, 90, H - 90)
          : clamp(p.hy + (bo.y - GY) * 0.24 + (p.y > GY ? -55 : 55), 70, H - 70);
        sp *= nearBox ? 1.18 : 1.14;
      } else if (L === "M") {
        // Midfielders constantly link passing triangles ahead and behind the carrier
        baseX = clamp(bo.x + dir * 165, 110, W - 110);
        baseY = clamp(p.hy + (bo.y - GY) * 0.44, 70, H - 70);
        sp *= 1.07;
      } else {
        baseX = clamp(bo.x - dir * 280, 90, W - 90);
        baseY = clamp(p.hy + (bo.y - GY) * 0.16, 70, H - 70);
      }

      // Actively shift into an open passing pocket with a clear lane from the ball carrier
      tx = baseX;
      ty = baseY;
      let bestPocket = -1e9;
      const offsets: Array<[number, number]> = [
        [0, 0],
        [dir * 95, -135],
        [dir * 95, 135],
        [-dir * 80, -110],
        [-dir * 80, 110],
      ];
      for (const [ox, oy] of offsets) {
        const cx = clamp(baseX + ox, 80, W - 80);
        const cy = clamp(baseY + oy, 60, H - 60);
        const cd = Math.hypot(cx - bo.x, cy - bo.y);
        if (cd < 105 || cd > 920) continue;
        const lane = laneSafety(bo, cx, cy, true);
        const open = Math.min(nearestEnemyDist(t, cx, cy, true), 180);
        let crowd = 0;
        for (const tm of P) {
          if (tm.team === t && tm !== p && tm !== bo && tm.role !== "gk") {
            const td = Math.hypot(tm.x - cx, tm.y - cy);
            if (td < 130) crowd += 130 - td;
          }
        }
        const pocketScore = lane * 140 + open * 0.7 - crowd * 0.55 - (ox === 0 && oy === 0 ? -12 : 0);
        if (pocketScore > bestPocket) {
          bestPocket = pocketScore;
          tx = cx;
          ty = cy;
        }
      }
    } else if (
      chasers[t] === p ||
      (bo && chasers2[t] === p && dist(p, ball) < 380)
    ) {
      const ip = interceptPoint(p, 48);
      tx = ip[0];
      ty = ip[1];
      sp *= 1.08;
    } else {
      let mkP: Player | null = null;
      let md = 1e9;
      if (bo && p.line !== "A") {
        for (const o of P) {
          if (o.team !== t && o.role !== "gk" && o !== bo) {
            const d = Math.hypot(o.x - p.hx, o.y - p.hy);
            if (d < md) {
              md = d;
              mkP = o;
            }
          }
        }
      }
      if (mkP && md < 440) {
        tx = mkP.x + (own > mkP.x ? 1 : -1) * 38;
        ty = mkP.y + (GY - mkP.y) * 0.12;
      } else if (p.line === "D") {
        // Cohesive backline shifts horizontally & vertically together as one compact unit
        const unitShiftX = (ball.x - W / 2) * 0.42;
        const unitShiftY = (ball.y - GY) * 0.34;
        tx = clamp(p.hx + unitShiftX, own === 0 ? 110 : W * 0.42, own === 0 ? W * 0.58 : W - 110);
        ty = clamp(p.hy + unitShiftY, 80, H - 80);
      } else {
        tx = p.hx + (ball.x - W / 2) * (p.line === "A" ? 0.22 : 0.38);
        ty = p.hy + (ball.y - GY) * 0.32;
      }
    }

    const dx = tx - p.x;
    const dy = ty - p.y;
    const l = Math.hypot(dx, dy);
    return l > 4 ? [(dx / l) * sp, (dy / l) * sp] : [0, 0];
  }

  /* goal celebration cutscene */
  function startCel(t: 0 | 1) {
    const mates = P.filter((p) => p.team === t && p.role !== "gk");
    const who =
      lastTouch && lastTouch.team === t && lastTouch.role !== "gk"
        ? lastTouch
        : mates[(Math.random() * mates.length) | 0];
    const isSiuuu = who.num === 7 || who.name === "RONALDO" || Math.random() < 0.55;
    cel = {
      t,
      who,
      type: isSiuuu
        ? "siuuu"
        : (["slide", "flip", "jump"] as CelType[])[(Math.random() * 3) | 0],
      spot: { x: clamp(who.x, 350, W - 350), y: H - 130 },
    };
    for (const p of P) {
      p.cel = null;
      p.celT = 0;
      p.vx = p.vy = 0;
      p.stun = 0;
      p.tk = 0;
      p.sl = 0;
      p.sk = 0;
      p.kickAnim = 0;
      p.out = false;
    }
    who.cel = "run";
    mates.forEach((p) => {
      if (p !== who) p.cel = "join";
    });
    for (const p of P) if (p.team !== t && p.role !== "gk") p.cel = "sad";
  }

  function celStep() {
    if (!cel) return;
    const T = GT - stT;
    const w = cel.who;
    for (const p of P) {
      if (!p.cel) continue;
      p.celT = (p.celT || 0) + 1;
      if (p.cel === "run") {
        const dx = cel.spot.x - p.x;
        const dy = cel.spot.y - p.y;
        const l = Math.hypot(dx, dy);
        if (l > 14) {
          p.vx = (dx / l) * 11;
          p.vy = (dy / l) * 11;
          p.dx = dx / l;
          p.dy = dy / l;
          p.x += p.vx;
          p.y += p.vy;
        } else {
          p.vx = p.vy = 0;
          p.cel = cel.type;
          p.celT = 0;
          if (cel.type === "siuuu") playSiuuu();
        }
      } else if (p.cel === "slide") {
        if (p.celT < 40) {
          const f = 1 - p.celT / 40;
          p.vx = p.dx * 7 * f;
          p.vy = p.dy * 7 * f;
          p.x += p.vx;
          p.y += p.vy;
        } else p.vx = p.vy = 0;
      } else if (p.cel === "join") {
        const a = (P.indexOf(p) * 2.4) % 6.283;
        const tx = w.x + Math.cos(a) * 60;
        const ty = w.y + Math.sin(a) * 45;
        const dx = tx - p.x;
        const dy = ty - p.y;
        const l = Math.hypot(dx, dy);
        if (T > 40 && l > 8) {
          p.vx = (dx / l) * 9;
          p.vy = (dy / l) * 9;
          p.dx = dx / l;
          p.dy = dy / l;
          p.x += p.vx;
          p.y += p.vy;
        } else {
          p.vx = p.vy = 0;
          const fx = w.x - p.x;
          const fy = w.y - p.y;
          const fl = Math.hypot(fx, fy) || 1;
          if (T > 40) {
            p.dx = fx / fl;
            p.dy = fy / fl;
          }
        }
      } else p.vx = p.vy = 0;
    }
  }

  function celPose(p: Player, m: THREE.Group, u: RigUserData, tm: number) {
    const c = p.cel;
    const T = p.celT || 0;
    const up = -2.8;
    u.aL.rotation.z = u.aR.rotation.z = 0;
    u.lL.rotation.z = u.lR.rotation.z = 0;
    u.kneeL.rotation.x = 0.08;
    u.kneeR.rotation.x = 0.08;
    u.ankleL.rotation.x = 0;
    u.ankleR.rotation.x = 0;
    u.elbowL.rotation.x = -0.35;
    u.elbowR.rotation.x = -0.35;
    u.head.rotation.set(0, 0, 0);
    u.torso.rotation.set(0, 0, 0);
    if (c === "run") {
      u.aL.rotation.x = u.aR.rotation.x = up + Math.sin(tm * 12) * 0.14;
      u.elbowL.rotation.x = u.elbowR.rotation.x = -0.22;
      u.head.rotation.x = -0.14;
    } else if (c === "siuuu") {
      if (T < 20) {
        const f = T / 20;
        const arc = Math.sin(Math.PI * f);
        m.position.y = arc * 3.0;
        m.rotation.y += Math.PI * f;
        u.aL.rotation.x = u.aR.rotation.x = -1.35;
        u.elbowL.rotation.x = u.elbowR.rotation.x = -0.5;
        u.lL.rotation.x = u.lR.rotation.x = -0.45 * arc;
        u.kneeL.rotation.x = u.kneeR.rotation.x = 0.85 * arc;
        u.ankleL.rotation.x = u.ankleR.rotation.x = 0.35 * arc;
      } else {
        m.position.y = 0;
        m.rotation.y += Math.PI;
        m.rotation.x = -0.16;
        u.aL.rotation.x = 0.28;
        u.aR.rotation.x = 0.28;
        u.aL.rotation.z = -1.12;
        u.aR.rotation.z = 1.12;
        u.elbowL.rotation.x = u.elbowR.rotation.x = -0.28;
        u.lL.rotation.x = -0.16;
        u.lR.rotation.x = -0.16;
        u.lL.rotation.z = -0.34;
        u.lR.rotation.z = 0.34;
        u.kneeL.rotation.x = u.kneeR.rotation.x = 0.32;
        u.ankleL.rotation.x = u.ankleR.rotation.x = -0.12;
        u.head.rotation.x = -0.26;
      }
    } else if (c === "slide") {
      if (T < 60) {
        m.position.y = -0.42;
        m.rotation.x = -0.95;
        u.lL.rotation.x = 0.95;
        u.lR.rotation.x = 0.9;
        u.kneeL.rotation.x = 1.45;
        u.kneeR.rotation.x = 1.45;
        u.ankleL.rotation.x = 0.55;
        u.ankleR.rotation.x = 0.55;
        u.aL.rotation.x = u.aR.rotation.x = -1.35 + Math.sin(tm * 12) * 0.16;
        u.aL.rotation.z = -0.55;
        u.aR.rotation.z = 0.55;
        u.elbowL.rotation.x = u.elbowR.rotation.x = -0.68;
        u.head.rotation.x = -0.22;
      } else {
        m.position.y = Math.abs(Math.sin(tm * 8)) * 1.3;
        u.aL.rotation.x = u.aR.rotation.x = up;
        u.kneeL.rotation.x = u.kneeR.rotation.x = Math.abs(Math.sin(tm * 8)) * 0.55;
      }
    } else if (c === "flip") {
      const f = Math.min(1, (T % 50) / 40);
      m.rotation.x = -6.283 * f;
      m.position.y = Math.sin(Math.PI * f) * 4.5;
      u.aL.rotation.x = u.aR.rotation.x = -1.9;
      u.kneeL.rotation.x = u.kneeR.rotation.x = 1.35 * Math.sin(Math.PI * f);
      u.lL.rotation.x = u.lR.rotation.x = -0.95 * Math.sin(Math.PI * f);
    } else if (c === "jump") {
      const jb = Math.abs(Math.sin(tm * 8));
      m.position.y = jb * 1.8;
      u.aL.rotation.x = up + Math.sin(tm * 14) * 0.4;
      u.aR.rotation.x = up - Math.sin(tm * 14) * 0.4;
      u.kneeL.rotation.x = u.kneeR.rotation.x = jb * 0.55;
      u.elbowL.rotation.x = u.elbowR.rotation.x = -0.45;
    } else if (c === "join") {
      u.aL.rotation.x = u.aR.rotation.x = up;
      u.elbowL.rotation.x = u.elbowR.rotation.x = -0.3;
      if (Math.hypot(p.vx, p.vy) < 0.5) {
        const jb = Math.abs(Math.sin(tm * 7 + p.hx));
        m.position.y = jb * 1.3;
        u.kneeL.rotation.x = u.kneeR.rotation.x = jb * 0.45;
      }
    } else if (c === "sad") {
      m.rotation.x = 0.34;
      u.aL.rotation.x = u.aR.rotation.x = -2.1;
      u.elbowL.rotation.x = u.elbowR.rotation.x = -1.25;
      u.lL.rotation.x = u.lR.rotation.x = -0.06;
      u.kneeL.rotation.x = u.kneeR.rotation.x = 0.14;
      u.head.rotation.x = 0.32;
    }
  }

  function coachAnim(tm: number) {
    const show = state !== "menu" && state !== "intro";
    coaches.forEach((m, t) => {
      m.visible = show;
      if (!show) return;
      const u = m.userData as RigUserData;
      let win = 0;
      if (state === "goal" && cel) win = cel.t === t ? 1 : -1;
      else if (state === "end" && score[0] !== score[1]) {
        win = (score[0] > score[1]) === (t === 0) ? 1 : -1;
      }
      let x = (t ? 16 : -16) + clamp(ball.x - W / 2, -W / 2, W / 2) * S * 0.18;
      let y = 0;
      let rx = 0;
      let ry = 0;
      let la = -0.2;
      let ra = -0.2;
      let lg = 0;
      if (win > 0) {
        y = Math.abs(Math.sin(tm * 7 + t)) * 1.2;
        la = -2.7 + Math.sin(tm * 10) * 0.5;
        ra = -2.7 - Math.sin(tm * 10) * 0.5;
        ry = Math.sin(tm * 3) * 0.7;
        x += Math.sin(tm * 2) * 3;
        lg = Math.sin(tm * 14) * 0.4;
      } else if (win < 0) {
        rx = 0.28;
        la = ra = -2.3;
        ry = Math.sin(tm * 4) * 0.25;
      } else {
        const g = Math.sin(tm * 0.8 + t * 2);
        if (g > 0.82) {
          ra = -2.4 + Math.sin(tm * 9) * 0.4;
          ry = 0.3;
        } else if (g < -0.85) {
          la = ra = -1.6;
        }
      }
      m.position.set(x, y, -((H / 2) * S + 2.3));
      m.rotation.set(rx, ry, 0);
      u.aL.rotation.x = la;
      u.aR.rotation.x = ra;
      u.elbowL.rotation.x = win > 0 ? -0.42 : win < 0 ? -1.15 : -0.32;
      u.elbowR.rotation.x = win > 0 ? -0.42 : win < 0 ? -1.15 : -0.32;
      u.lL.rotation.x = lg;
      u.lR.rotation.x = -lg;
      u.kneeL.rotation.x = Math.max(0.05, lg * 0.6);
      u.kneeR.rotation.x = Math.max(0.05, -lg * 0.6);
    });
  }

  function moveVec(i: number): [number, number] {
    const K = keys;
    const a = (p: string, n: string) => (K[p] ? 1 : 0) - (K[n] ? 1 : 0);
    let x = 0;
    let y = 0;
    if (i === 0) {
      x = a("KeyD", "KeyA") + tdir.x;
      y = a("KeyS", "KeyW") + tdir.y;
      if (mode === 1) {
        x += a("ArrowRight", "ArrowLeft");
        y += a("ArrowDown", "ArrowUp");
      }
    } else {
      x = a("ArrowRight", "ArrowLeft");
      y = a("ArrowDown", "ArrowUp");
    }
    const g = C[i]?.pad;
    if (g) {
      const ax = g.axes[0] || 0;
      const ay = g.axes[1] || 0;
      const B = (n: number) => (g.buttons[n]?.pressed ? 1 : 0);
      if (Math.hypot(ax, ay) > 0.22) {
        x += ax;
        y += ay;
      } else {
        x += B(15) - B(14);
        y += B(13) - B(12);
      }
    }
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    if (cameraMode === "chase" && state === "play" && !setPiece && (x !== 0 || y !== 0)) {
      // Transform screen-space (x=right, y=down) into chase-cam pitch axes (forward toward opponent goal)
      const dir = i === 1 ? -1 : 1;
      const fwd = -y * dir;
      const right = x * dir;
      return [fwd, right];
    }
    return [x, y];
  }

  function hasBall(c: HumanController) {
    return !!c.p && dist(c.p, ball) < 36;
  }

  function movePlayer(p: Player) {
    const c = C[p.team];
    const hum = !!(c && c.p === p);
    let wx = 0;
    let wy = 0;

    if (hum && c) {
      let [ix, iy] = moveVec(p.team);
      if (passTarget === p && passTimer > 0 && !(ball.air > 0) && dist(p, ball) < 420) {
        const ip = interceptPoint(p, 52);
        const d = Math.hypot(ip[0] - p.x, ip[1] - p.y) || 1;
        const bx = (ip[0] - p.x) / d;
        const by = (ip[1] - p.y) / d;
        if (!ix && !iy) {
          ix = bx * 0.92;
          iy = by * 0.92;
        } else {
          // Gentle smart receiving assist so the player cushions onto the ball path naturally
          const align = ix * bx + iy * by;
          if (align > -0.25) {
            ix = ix * 0.58 + bx * 0.42;
            iy = iy * 0.58 + by * 0.42;
            const ml = Math.hypot(ix, iy) || 1;
            ix /= ml;
            iy /= ml;
          }
        }
      } else if (c.press && !hasBall(c)) {
        const px = ball.x + ball.vx * 4;
        const py = ball.y + ball.vy * 4;
        const d = Math.hypot(px - p.x, py - p.y) || 1;
        const bx = (px - p.x) / d;
        const by = (py - p.y) / d;
        if (!ix && !iy) {
          ix = bx;
          iy = by;
        } else {
          ix = ix * 0.55 + bx * 0.45;
          iy = iy * 0.55 + by * 0.45;
          const ml = Math.hypot(ix, iy) || 1;
          ix /= ml;
          iy /= ml;
        }
      }
      if (c.tur < 0.02) c.burn = true;
      if (c.tur > 0.3) c.burn = false;
      let sp = c.charging ? 3.05 : 4.05;
      if (c.jk) sp = 2.65;
      if (c.press && !hasBall(c)) sp = Math.max(sp, 4.65);
      if (c.tb && !c.burn && !c.jk && (ix || iy)) {
        sp = 5.45;
        c.tur -= 0.011;
      } else {
        c.tur = Math.min(1, c.tur + 0.004);
      }

      if (p.sk > 0) {
        p.sk--;
        wx = p.sdx * 6.8;
        wy = p.sdy * 6.8;
      } else if (p.tk > 0) {
        p.tk--;
        sp = p.tkv * (p.sl ? 0.45 + (0.55 * p.tk) / 22 : 1);
        wx = p.dx * sp;
        wy = p.dy * sp;
        if (p.tk === 0 && p.sl) {
          p.sl = 0;
          p.stun = 22;
        }
      } else {
        wx = ix * sp;
        wy = iy * sp;
      }
    } else if (p.role === "gk") {
      if (p.gkDive && p.gkDive > 0) p.gkDive--;
      const gx = p.team ? W - 36 : 36;
      const baseGx = gx + (p.team ? -22 : 22);
      const hc = C[p.team];
      const away = p.team ? gx - p.x : p.x - gx;
      const loose =
        Math.hypot(ball.vx, ball.vy) < 1.5 &&
        dist(p, ball) < 170 &&
        Math.abs(ball.x - gx) < W * 0.22;
      const out = (!!(hc && hc.gk) || loose) && !(ball.fire > 0);
      p.out = out;

      if (out) {
        const dx = ball.x - p.x;
        const dy = ball.y - p.y;
        const l = Math.hypot(dx, dy) || 1;
        wx = (dx / l) * 4.4;
        wy = (dy / l) * 4.4;
        if (away > W * 0.25 && dx * (p.team ? -1 : 1) > 0) wx = 0;
      } else {
        let ty = clamp(ball.y, GY - GH + 14, GY + GH - 14);
        let mv = 2.9;
        const hv = p.team ? ball.vx > 2 : ball.vx < -2;
        if (hv && Math.abs(ball.x - gx) < W * 0.45) {
          const tt = Math.abs((gx - ball.x) / ball.vx);
          ty = clamp(ball.y + ball.vy * tt, GY - GH + 8, GY + GH - 8);
          mv = 6.3;
          if (
            dist(p, ball) < 62 &&
            Math.hypot(ball.vx, ball.vy) > 7.5 &&
            !(p.gkDive && p.gkDive > 0)
          ) {
            p.gkDive = 22;
            p.gkDiveDir = Math.sign(ty - p.y) || 1;
          }
        }
        const rv = away > 60 ? 3.4 : 2.0;
        wx = clamp(baseGx - p.x, -rv, rv);
        wy = clamp(ty - p.y, -mv, mv);
      }

      if (
        dist(p, ball) < (out ? 40 : 38) &&
        kickCd === 0 &&
        !(ball.fire > 0) &&
        !(ball.air > 0)
      ) {
        gkClearOrParry(p);
      }
    } else {
      const r = aiMove(p);
      wx = r[0];
      wy = r[1];
    }

    if (p.stun > 0) p.stun--;
    const paceFactor = p.spec?.stats ? 0.94 + (p.spec.stats.pace - 78) * 0.004 : 1.0;
    const k = (p.stun > 0 ? 0.35 : paceFactor) * V;
    const accel = hum && ballOwner === p ? 0.34 : 0.26;
    p.vx += (wx * k - p.vx) * accel;
    p.vy += (wy * k - p.vy) * accel;
    if (Math.hypot(p.vx, p.vy) > 0.4) {
      const l = Math.hypot(p.vx, p.vy);
      p.dx = p.vx / l;
      p.dy = p.vy / l;
    }
    if (hum && c?.jk) {
      const d = dist(p, ball) || 1;
      p.dx = (ball.x - p.x) / d;
      p.dy = (ball.y - p.y) / d;
    }
    p.x = clamp(p.x + p.vx, 8, W - 8);
    p.y = clamp(p.y + p.vy, 8, H - 8);
  }

  function triggerSetPiece(
    type: SetPieceType,
    team: 0 | 1,
    bx: number,
    by: number,
    sideX: -1 | 1,
    sideY: -1 | 1
  ) {
    if (setPiece || state !== "play") return;
    for (const c of C) {
      if (c) {
        c.charging = false;
        c.charge = 0;
        c.press = false;
      }
    }
    for (const p of P) {
      p.vx = 0;
      p.vy = 0;
      p.tk = 0;
      p.sl = 0;
      p.sk = 0;
      p.stun = 0;
      p.gkDive = 0;
      p.out = false;
    }

    ball.x = bx;
    ball.y = by;
    ball.vx = 0;
    ball.vy = 0;
    ball.air = 0;
    ball.fire = 0;
    ball.spin = 0;
    passTarget = null;
    passTimer = 0;
    ballOwner = null;
    if (type === "corner") showAlert("ركنية!", "info", 1700);
    else if (type === "goalkick") showAlert("ضربة مرمى", "info", 1400);
    else showAlert("رمية تماس", "info", 1300);
    kickCd = 0;

    let taker: Player;
    if (type === "goalkick") {
      taker = P.find((q) => q.team === team && q.role === "gk") || P[0];
      taker.x = bx - sideX * 26;
      taker.y = by;
      taker.dx = -sideX;
      taker.dy = (GY - by) / 260;
      const dl = Math.hypot(taker.dx, taker.dy) || 1;
      taker.dx /= dl;
      taker.dy /= dl;
      // Gently clear opposing attackers outside the penalty area for clean goal kick
      const boxEdgeX = sideX === -1 ? PEN_BOX_W + 40 : W - (PEN_BOX_W + 40);
      for (const p of P) {
        if (p !== taker && p.team !== team) {
          if (sideX === -1 && p.x < boxEdgeX) p.x = boxEdgeX + Math.random() * 80;
          if (sideX === 1 && p.x > boxEdgeX) p.x = boxEdgeX - Math.random() * 80;
        }
      }
    } else if (type === "corner") {
      const candidates = P.filter((q) => q.team === team && q.role !== "gk");
      taker = candidates.reduce((a, b) => (dist(b, ball) < dist(a, ball) ? b : a));
      taker.x = bx + sideX * 18;
      taker.y = by + sideY * 18;
      const aimX = sideX === -1 ? PEN_SPOT_DIST : W - PEN_SPOT_DIST;
      const aimY = GY;
      const dl = Math.hypot(aimX - taker.x, aimY - taker.y) || 1;
      taker.dx = (aimX - taker.x) / dl;
      taker.dy = (aimY - taker.y) / dl;

      // Arrange attacking players & defenders inside the penalty box for a thrilling corner
      const boxX = sideX === -1 ? 245 : W - 245;
      const attackers = candidates.filter((q) => q !== taker).slice(0, 4);
      const offsets = [-160, -55, 55, 160];
      attackers.forEach((p, idx) => {
        p.x = clamp(boxX - sideX * (idx % 2 === 0 ? 45 : 145), 110, W - 110);
        p.y = clamp(GY + offsets[idx], 120, H - 120);
        p.dx = sideX;
        p.dy = 0;
      });
      const defenders = P.filter((q) => q.team !== team && q.role !== "gk").slice(0, 5);
      defenders.forEach((p, idx) => {
        p.x = clamp(boxX - sideX * (idx % 2 === 0 ? 12 : 95), 95, W - 95);
        p.y = clamp(GY + (idx - 2) * 85, 120, H - 120);
        p.dx = -sideX;
        p.dy = 0;
      });
    } else {
      // Throw-in on sideline
      const candidates = P.filter((q) => q.team === team && q.role !== "gk");
      taker = candidates.reduce((a, b) => (dist(b, ball) < dist(a, ball) ? b : a));
      taker.x = bx;
      taker.y = sideY === -1 ? 6 : H - 6;
      taker.dx = 0;
      taker.dy = -sideY;
      // Bring 2 nearby teammates slightly closer so the player always has crisp throw options
      const mates = candidates
        .filter((q) => q !== taker)
        .sort((a, b) => dist(a, ball) - dist(b, ball))
        .slice(0, 2);
      mates.forEach((m, idx) => {
        m.x = clamp(bx + (idx === 0 ? 140 : -140), 110, W - 110);
        m.y = clamp(by - sideY * (145 + idx * 75), 110, H - 110);
        m.dx = Math.sign(bx - m.x) || 1;
        m.dy = sideY;
      });
    }

    const c = C[team];
    if (c) {
      c.p = taker;
      c.sw = 90;
    }

    const isHuman = !!C[team];
    setPiece = {
      type,
      team,
      taker,
      x: bx,
      y: by,
      sideX,
      sideY,
      t: 0,
      autoAt: isHuman ? 300 : 78,
    };
    whistle(0.24);
  }

  function executeSetPiece(action: ActionName = "s") {
    if (!setPiece) return;
    const sp = setPiece;
    const p = sp.taker;
    const c = C[sp.team];
    setPiece = null;

    if (sp.type === "throwin") {
      let tx = p.x + p.dx * 190;
      let ty = p.y + p.dy * 190;
      let target: Player | null = null;
      if (c) {
        const a = aimDir(c, p);
        target = pickMate(c, p, 45, 0.04, a[0], a[1]);
        if (target) {
          tx = target.x;
          ty = target.y;
        } else {
          tx = clamp(p.x + a[0] * 210, 60, W - 60);
          ty = clamp(p.y + a[1] * 210, 60, H - 60);
        }
      } else {
        const plan = aiPassPlan(p, true);
        if (plan) {
          target = plan.m;
          tx = plan.tx;
          ty = plan.ty;
        } else {
          tx = clamp(p.x + (sp.team ? -180 : 180), 80, W - 80);
          ty = clamp(p.y - sp.sideY * 180, 90, H - 90);
        }
      }
      const d = Math.hypot(tx - p.x, ty - p.y);
      const pw = clamp(passPw(d, p) * 0.92, 6.2, 14.5);
      kick(p, tx - p.x, ty - p.y, pw, target);
      ball.air = ball.air0 = 14;
      if (c && target) {
        c.p = target;
        c.sw = 45;
      }
      return;
    }

    if (sp.type === "corner") {
      const boxX = sp.sideX === -1 ? PEN_SPOT_DIST : W - PEN_SPOT_DIST;
      if (action === "x") {
        // Short corner kick
        const shortMate = P.filter(
          (q) => q.team === sp.team && q.role !== "gk" && q !== p
        ).sort((a, b) => dist(a, p) - dist(b, p))[0];
        if (shortMate) {
          const r = leadPos(p, shortMate, !!c);
          kick(p, r[0] - p.x, r[1] - p.y, r[2], shortMate);
          if (c) {
            c.p = shortMate;
            c.sw = 45;
          }
          return;
        }
      }
      // Whipped curling corner cross into the penalty box!
      const tx = boxX - sp.sideX * (35 + Math.random() * 90);
      const ty = GY + (Math.random() - 0.5) * 210;
      const d = Math.hypot(tx - p.x, ty - p.y);
      const pw = clamp(d / 44, 10.5, 17.5);
      const curl = -sp.sideX * sp.sideY * 0.036;
      kick(p, tx - p.x, ty - p.y, pw, null, curl);
      ball.air = ball.air0 = clamp(Math.round((d / (pw * V)) * 0.78), 26, 48);
      if (c) {
        const nearestBox = P.filter(
          (q) => q.team === sp.team && q.role !== "gk" && q !== p
        ).sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
        if (nearestBox) {
          c.p = nearestBox;
          c.sw = 55;
        }
      }
      cheer(0.85, 0.5);
      return;
    }

    // Goal Kick
    const dir = sp.team ? -1 : 1;
    if (action === "x") {
      const defMate = P.filter(
        (q) => q.team === sp.team && q.role !== "gk"
      ).sort((a, b) => dist(a, p) - dist(b, p))[0];
      if (defMate) {
        kick(p, defMate.x - p.x, defMate.y - p.y, passPw(dist(defMate, p)), defMate);
        if (c) {
          c.p = defMate;
          c.sw = 50;
        }
        return;
      }
    }
    const tx = clamp(p.x + dir * (620 + Math.random() * 240), 200, W - 200);
    const ty = clamp(GY + (Math.random() - 0.5) * 520, 140, H - 140);
    lob(p, tx, ty);
  }

  function clampBall() {
    const inG = Math.abs(ball.y - GY) < GH;
    const hitPost = Math.abs(Math.abs(ball.y - GY) - GH) < 12;

    if (state === "play" && !setPiece && kickCd <= 10) {
      // Throw-in when ball crosses either touchline
      if (ball.y < 2 || ball.y > H - 2) {
        const sideY: -1 | 1 = ball.y < 2 ? -1 : 1;
        const restartTeam: 0 | 1 = lastTouch ? ((1 - lastTouch.team) as 0 | 1) : 0;
        triggerSetPiece(
          "throwin",
          restartTeam,
          clamp(ball.x, 70, W - 70),
          sideY === -1 ? 12 : H - 12,
          ball.x < W / 2 ? -1 : 1,
          sideY
        );
        return;
      }
      // Corner kick or Goal kick when ball crosses endline outside the goal posts
      if (!inG && (ball.x < 2 || ball.x > W - 2)) {
        if (hitPost && Math.abs(ball.vx) > 3) {
          ball.x = ball.x < 2 ? 8 : W - 8;
          ball.vx *= -0.72;
          ball.vy += (Math.random() - 0.5) * 2.2;
          sndPost();
          spawnBurst(ball.x, ball.y, 8, [0xffffff, 0xffd23f], 0.28, 0.9);
          showAlert("في القائم!", "info", 1900);
          sayCommentary("يا الله! الكرة ترتطم بالقائم!");
          camShake = Math.max(camShake, 0.45);
          return;
        }
        const sideX: -1 | 1 = ball.x < 2 ? -1 : 1;
        const sideY: -1 | 1 = ball.y < GY ? -1 : 1;
        const defTeam: 0 | 1 = sideX === -1 ? 0 : 1;
        if (lastTouch && lastTouch.team === defTeam) {
          // Corner kick for attacking team!
          triggerSetPiece(
            "corner",
            (1 - defTeam) as 0 | 1,
            sideX === -1 ? 26 : W - 26,
            sideY === -1 ? 26 : H - 26,
            sideX,
            sideY
          );
        } else {
          // Goal kick for defending team!
          triggerSetPiece(
            "goalkick",
            defTeam,
            sideX === -1 ? 150 : W - 150,
            GY + sideY * 125,
            sideX,
            sideY
          );
        }
        return;
      }
    }

    if (ball.y < 6) {
      ball.y = 6;
      ball.vy *= -0.72;
    }
    if (ball.y > H - 6) {
      ball.y = H - 6;
      ball.vy *= -0.72;
    }
    if (!inG && ball.x < 6) {
      ball.x = 6;
      ball.vx *= -0.72;
      if (hitPost && Math.abs(ball.vx) > 3) {
        sndPost();
        showAlert("في القائم!", "info", 1800);
        camShake = Math.max(camShake, 0.45);
      }
    }
    if (!inG && ball.x > W - 6) {
      ball.x = W - 6;
      ball.vx *= -0.72;
      if (hitPost && Math.abs(ball.vx) > 3) {
        sndPost();
        showAlert("في القائم!", "info", 1800);
        camShake = Math.max(camShake, 0.45);
      }
    }
    if (ball.x < -M + 6) {
      ball.x = -M + 6;
      ball.vx *= -0.3;
    }
    if (ball.x > W + M - 6) {
      ball.x = W + M - 6;
      ball.vx *= -0.3;
    }
    if (ball.x < 0 || ball.x > W) ball.y = clamp(ball.y, GY - GH + 4, GY + GH - 4);
  }

  function gkClearOrParry(gk: Player) {
    const sp = Math.hypot(ball.vx, ball.vy);
    const outDir = gk.team ? -1 : 1;
    gk.gkDive = 24;
    gk.gkDiveDir = Math.sign(ball.y - gk.y) || (Math.random() < 0.5 ? -1 : 1);
    if (sp > 14 || ball.fire > 0) {
      // PES-style dramatic fingertip parry wide toward wings
      const parryY = Math.sign(ball.y - GY || (Math.random() - 0.5)) * (0.55 + Math.random() * 0.4);
      kick(gk, outDir * 0.6, parryY, 10.5);
      cheer(0.95, 0.55);
      showAlert(`تصدي رائع من ${gk.name}!`, "save", 2000);
      sayCommentary("تصدي رائع من حارس المرمى!");
      camShake = Math.max(camShake, 0.35);
      return;
    }
    // Smart GK distribution toward safest open wing/midfield teammate
    let target: Player | null = null;
    let bestScore = -1e9;
    for (const m of P) {
      if (m.team === gk.team && m.role !== "gk" && m.stun === 0) {
        const d = dist(gk, m);
        if (d < 120 || d > 1350) continue;
        const lane = laneSafety(gk, m.x, m.y, true);
        if (lane < 0.25) continue;
        const open = Math.min(nearestEnemyDist(gk.team, m.x, m.y, true), 220);
        const s =
          lane * 150 +
          open * 0.9 +
          (m.x - gk.x) * outDir * 0.16 +
          Math.abs(m.y - GY) * 0.28 -
          Math.max(0, d - 650) * 0.08;
        if (s > bestScore) {
          bestScore = s;
          target = m;
        }
      }
    }
    if (target) {
      const lead = leadPos(gk, target, false);
      kick(gk, lead[0] - gk.x, lead[1] - gk.y, clamp(lead[2], 7, 13.5), target);
    } else {
      kick(gk, outDir, (Math.random() - 0.5) * 0.8, 11);
    }
  }

  function moveBall() {
    ballOwner = null;
    if (state === "play" && !(ball.air > 0)) {
      let o: Player | null = null;
      let b = 1e9;
      for (const p of P) {
        if (p.stun) continue;
        if (kickCd > 8) continue;
        if (kickCd > 0 && p === lastTouch) continue;
        if (p.role === "gk") {
          const gkR = ball.fire > 0 ? 30 : 34;
          const d = dist(p, ball);
          if (d < gkR && d < b) {
            b = d;
            o = p;
          }
          continue;
        }
        if (ball.fire > 0) continue;
        const humMatchup = C[p.team]?.p === p && C[p.team]?.jk;
        const isIntended = p === passTarget && passTimer > 0;
        const trapR = isIntended ? 35 : humMatchup ? 27 : 20;
        const d = dist(p, ball);
        // Subtle priority for intended receiver actively waiting on a tight 50/50 pass
        const effD = isIntended ? d - 7 : d;
        if (d < trapR && effD < b) {
          b = effD;
          o = p;
        }
      }
      if (o) {
        if (o.role === "gk") {
          gkClearOrParry(o);
          return clampBall();
        }
        const wasReceiving = o === passTarget;
        const incomingSp = Math.hypot(ball.vx, ball.vy);
        ballOwner = o;
        lastTouch = o;
        passTarget = null;
        passTimer = 0;
        ball.spin = 0;
        const c = C[o.team];
        const isHuman = !!(c && c.p === o);
        const dribbleStat = o.spec?.stats?.dribble ?? 78;
        const controlTight = clamp(0.48 + (dribbleStat - 65) * 0.008, 0.44, 0.78);
        const lead =
          isHuman && c?.tb && !c?.jk
            ? 17.5
            : isHuman && c?.jk
            ? 9.5
            : 13;
        // On a crisp pass reception, softly cushion ball velocity into the receiver's stride
        const lerpK = wasReceiving && incomingSp > 6 ? controlTight * 0.85 : o.sk > 0 ? 0.65 : 0.56;
        ball.x += (o.x + o.dx * lead - ball.x) * lerpK;
        ball.y += (o.y + o.dy * lead - ball.y) * lerpK;
        ball.vx = o.vx * 1.06 + (wasReceiving ? ball.vx * (1 - controlTight) * 0.25 : 0);
        ball.vy = o.vy * 1.06 + (wasReceiving ? ball.vy * (1 - controlTight) * 0.25 : 0);
        return clampBall();
      }
    }
    const ox = ball.x;
    const oy = ball.y;
    // Apply PES finesse Magnus spin curve during flight
    const bSp = Math.hypot(ball.vx, ball.vy);
    if (Math.abs(ball.spin) > 0.0005 && bSp > 4) {
      const nx = -ball.vy / bSp;
      const ny = ball.vx / bSp;
      ball.vx += nx * ball.spin * bSp * 0.12;
      ball.vy += ny * ball.spin * bSp * 0.12;
      ball.spin *= 0.985;
    }
    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vx *= 0.987;
    ball.vy *= 0.987;
    if (
      kickCd <= 8 &&
      state === "play" &&
      !(ball.air > 0) &&
      Math.hypot(ball.vx, ball.vy) > 7.8
    ) {
      const dx = ball.x - ox;
      const dy = ball.y - oy;
      const L2 = dx * dx + dy * dy || 1;
      for (const p of P) {
        if (p.stun) continue;
        if (kickCd > 0 && p === lastTouch) continue;
        if (p.role !== "gk" && ball.fire > 0) continue;
        const u = clamp(((p.x - ox) * dx + (p.y - oy) * dy) / L2, 0, 1);
        const d = Math.hypot(ox + dx * u - p.x, oy + dy * u - p.y);
        const humMatchup = C[p.team]?.p === p && C[p.team]?.jk;
        const isIntended = p === passTarget && passTimer > 0;
        const sweepR =
          p.role === "gk"
            ? ball.fire > 0
              ? 32
              : 38
            : isIntended
            ? 34
            : humMatchup
            ? 27
            : 21;
        if (d < sweepR) {
          if (p.role === "gk") {
            ball.x = ox + dx * u;
            ball.y = oy + dy * u;
            gkClearOrParry(p);
          } else {
            const dribbleStat = p.spec?.stats?.dribble ?? 78;
            const controlTight = clamp(0.45 + (dribbleStat - 65) * 0.008, 0.42, 0.78);
            ballOwner = p;
            lastTouch = p;
            passTarget = null;
            passTimer = 0;
            ball.spin = 0;
            // Smooth first-touch cushion instead of hard teleport
            ball.x += (p.x + p.dx * 13 - ball.x) * controlTight;
            ball.y += (p.y + p.dy * 13 - ball.y) * controlTight;
            ball.vx = p.vx * 1.05;
            ball.vy = p.vy * 1.05;
          }
          break;
        }
      }
    }
    clampBall();
  }

  /* ---------- penalty shootout ---------- */
  let pen: PenaltyState | null = null;
  let penOnly = false;
  const penSI = () => (!pen ? -1 : mode === 2 ? pen.s : pen.s === 0 ? 0 : -1);
  const penGI = () => (!pen ? -1 : mode === 2 ? 1 - pen.s : pen.s === 1 ? 0 : -1);

  function penNext(first: boolean) {
    if (!pen) return;
    const p = pen;
    if (!first) p.s = p.n[0] > p.n[1] ? 1 : 0;
    const list = P.filter((q) => q.team === p.s && q.role !== "gk");
    p.sh = list[p.n[p.s] % list.length] || null;
    p.gk = P.find((q) => q.team === 1 - p.s && q.role === "gk") || null;
    p.ph = first ? "intro" : "aim";
    p.t = 0;
    p.ax = 0;
    p.ay = 0.4;
    p.charging = false;
    p.charge = 0;
    p.out = "";
    p.sx = PSPOT - 80;
    p.bx = (PSPOT - W / 2) * S;
    p.by = 0.8;
    p.bz = 0;
    p.gp = 0;
    p.gd = { x: 0, y: 0 };
    p.pw = 0.8;
    p.dur = 22;
    p.tx = 0;
    p.ty = 0;
  }

  function beginPens() {
    pen = {
      s: 0,
      n: [0, 0],
      res: [[], []],
      sc: [0, 0],
      ph: "intro",
      t: 0,
      sh: null,
      gk: null,
      ax: 0,
      ay: 0.4,
      charging: false,
      charge: 0,
      out: "",
      sx: PSPOT - 80,
      bx: (PSPOT - W / 2) * S,
      by: 0.8,
      bz: 0,
      gp: 0,
      gd: { x: 0, y: 0 },
      pw: 0.8,
      dur: 22,
      tx: 0,
      ty: 0,
    };
    for (const c of C) if (c) c.charging = false;
    penNext(true);
    state = "pens";
    audioInit();
    whistle(0.4);
  }

  function penShoot(power: number) {
    if (!pen) return;
    const p = pen;
    const pw = Math.min(1.45, Math.max(0.15, power));
    p.pw = pw;
    const sig =
      0.04 + (pw < 0.45 ? (0.45 - pw) * 0.7 : 0) + (pw > 1.05 ? (pw - 1.05) * 1.2 : 0);
    p.tx = p.ax + (Math.random() - 0.5) * 2 * sig;
    p.ty = p.ay + (Math.random() - 0.5) * 2 * sig * 0.8;
    const gi = penGI();
    let dx: number;
    let dy: number;
    if (gi >= 0) {
      const v = moveVec(gi);
      dx = v[0] > 0.4 ? 1 : v[0] < -0.4 ? -1 : 0;
      dy = v[1] < -0.4 ? 1 : 0;
    } else {
      const r = Math.random();
      dx = r < 0.4 ? -1 : r < 0.8 ? 1 : 0;
      if (Math.random() < 0.3 && Math.abs(p.tx) > 0.25) dx = Math.sign(p.tx);
      dy = Math.random() < 0.4 ? 1 : 0;
    }
    const sx = p.tx < -0.33 ? -1 : p.tx > 0.33 ? 1 : 0;
    const sy = p.ty > 0.55 ? 1 : 0;
    const inG = Math.abs(p.tx) <= 1 && p.ty >= 0 && p.ty <= 1;
    let out: PenaltyState["out"];
    if (!inG) {
      out =
        (Math.abs(Math.abs(p.tx) - 1) < 0.09 && p.ty < 1.05) ||
        (Math.abs(p.ty - 1) < 0.09 && Math.abs(p.tx) < 1.05)
          ? "post"
          : "miss";
    } else {
      let sv = false;
      if (dx === sx) {
        const corner = Math.abs(p.tx) > 0.8 && p.ty > 0.7;
        sv = corner
          ? Math.random() < 0.1
          : dy === sy
          ? Math.random() < 0.9
          : Math.random() < 0.4;
      } else if (pw < 0.4) {
        sv = Math.random() < 0.5;
      }
      out = sv ? "save" : "goal";
    }
    p.out = out;
    p.gd = { x: dx, y: dy };
    p.dur = Math.round(34 - pw * 14);
    p.ph = "run";
    p.t = 0;
    whistle(0.25);
  }

  function penPress(i: number, a: ActionName) {
    if (!pen || pen.ph !== "aim" || pen.t < 30) return;
    if (i === penSI() && (a === "o" || a === "x")) {
      pen.charging = true;
      pen.charge = 0;
    }
  }

  function penRelease(i: number, a: ActionName) {
    if (pen && pen.charging && i === penSI() && (a === "o" || a === "x")) {
      pen.charging = false;
      penShoot(pen.charge);
    }
  }

  function penResult() {
    if (!pen) return;
    const p = pen;
    const g = p.out === "goal" ? 1 : 0;
    p.res[p.s].push(g);
    p.n[p.s]++;
    if (g) {
      p.sc[p.s]++;
      sndGoal(mode === 2 || p.s === 0);
    } else if (p.out === "save") {
      cheer(0.9, 0.5);
      burst(0.2, 700, 0.5);
    } else {
      tone(220, 110, 0.5, "sawtooth", 0.05);
      cheer(0.6, 0.2);
    }
    last =
      p.out === "goal"
        ? "هدف!"
        : p.out === "save"
        ? "تصدّى الحارس!"
        : p.out === "post"
        ? "القائم!"
        : "خارج المرمى";
  }

  function penDone() {
    if (!pen) return false;
    const a = pen.n[0];
    const b = pen.n[1];
    const sa = pen.sc[0];
    const sb = pen.sc[1];
    if (a <= 5 && b <= 5) {
      const ra = 5 - a;
      const rb = 5 - b;
      if (sa > sb + rb || sb > sa + ra) return true;
      return false;
    }
    return a === b && sa !== sb;
  }

  function penEnd() {
    if (!pen) return;
    const p = pen;
    const w: 0 | 1 = p.sc[0] > p.sc[1] ? 0 : 1;
    state = "end";
    sndEnd();
    onMatchComplete?.({
      mode,
      difficulty: diff,
      score0: score[0],
      score1: score[1],
      isPenalty: true,
      penaltyScore0: p.sc[0],
      penaltyScore1: p.sc[1],
      winner: w,
    });
    const t =
      mode === 1
        ? w === 0
          ? "فزت بركلات الترجيح!"
          : "خسرت بركلات الترجيح"
        : w === 0
        ? "فاز اللاعب 1"
        : "فاز اللاعب 2";
    showMenu(
      t,
      "ركلات الترجيح " + p.sc[0] + " - " + p.sc[1],
      [
        {
          i: "🔄",
          t: "إعادة",
          f: () => (penOnly ? startPenOnly(mode) : startMatch(mode)),
        },
        { i: "🏠", t: "القائمة الرئيسية", f: () => toMenu(true) },
      ],
      false
    );
  }

  function penAfter() {
    if (penDone()) penEnd();
    else penNext(false);
  }

  function penStep() {
    if (!pen) return;
    const p = pen;
    p.t++;
    const gx = (W - W / 2) * S;
    if (p.ph === "intro") {
      if (p.t > 110) {
        p.ph = "aim";
        p.t = 0;
      }
    } else if (p.ph === "aim") {
      const si = penSI();
      if (si >= 0) {
        const v = moveVec(si);
        p.ax = clamp(p.ax + v[0] * 0.03, -1.3, 1.3);
        p.ay = clamp(p.ay - v[1] * 0.025, 0, 1.3);
        if (p.charging) {
          p.charge = Math.min(1.45, p.charge + 1 / 45);
          if (p.charge >= 1.45) {
            p.charging = false;
            penShoot(p.charge);
          }
        }
      } else if (p.t === 70) {
        p.ax = (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.2 ? 0.1 : 0.3 + Math.random() * 0.6);
        p.ay = 0.12 + Math.random() * 0.75;
        penShoot(0.75 + Math.random() * 0.25);
      }
    } else if (p.ph === "run") {
      if (p.t >= 18) {
        p.ph = "fly";
        p.t = 0;
        sndKick(p.pw * 10);
      }
    } else if (p.ph === "fly") {
      const f = Math.min(1, p.t / p.dur);
      const sx0 = (PSPOT - W / 2) * S;
      const tx =
        gx +
        (p.out === "goal" ? 1.6 : p.out === "save" ? -0.5 : p.out === "miss" ? 6 : 0.3);
      const tz = p.tx * GH * S;
      const ty = 0.8 + p.ty * 5;
      p.bx = sx0 + (tx - sx0) * f;
      p.bz = tz * f;
      p.by = 0.8 + (ty - 0.8) * f + Math.sin(Math.PI * f) * 0.8;
      p.gp = Math.min(1, p.t / (p.dur * 0.85));
      if (p.t >= p.dur) {
        p.ph = "res";
        p.t = 0;
        penResult();
      }
    } else if (p.ph === "res") {
      if (p.out === "goal") {
        if (p.t < 10) p.bx += 0.15;
      } else if (p.out === "save" || p.out === "post") {
        p.bx -= 0.25;
        p.bz += (p.gd.x || 1) * 0.05 * (p.out === "post" ? -1 : 1);
      }
      p.by = Math.max(0.8, p.by - 0.12);
      if (p.t > 130) penAfter();
    }
  }

  function penPose(p: Player, m: THREE.Group, u: RigUserData, tm: number) {
    if (!pen) return;
    const q = pen;
    m.visible = p === q.sh || p === q.gk;
    if (!m.visible) return;
    m.rotation.set(0, 0, 0);
    u.lL.rotation.set(0, 0, 0);
    u.lR.rotation.set(0, 0, 0);
    u.kneeL.rotation.set(0.08, 0, 0);
    u.kneeR.rotation.set(0.08, 0, 0);
    u.ankleL.rotation.set(0, 0, 0);
    u.ankleR.rotation.set(0, 0, 0);
    u.aL.rotation.set(0, 0, 0);
    u.aR.rotation.set(0, 0, 0);
    u.elbowL.rotation.set(-0.26, 0, 0);
    u.elbowR.rotation.set(-0.26, 0, 0);
    u.head.rotation.set(0, 0, 0);
    u.torso.rotation.set(0, 0, 0);
    if (p === q.sh) {
      const f =
        q.ph === "run" ? Math.min(1, q.t / 18) : q.ph === "intro" || q.ph === "aim" ? 0 : 1;
      m.position.set((q.sx + f * 60 - W / 2) * S, 0, -2);
      m.rotation.y = Math.PI / 2;
      if (q.ph === "run") {
        const w = Math.sin(tm * 16) * 0.85;
        u.lL.rotation.x = w;
        u.lR.rotation.x = -w;
        u.kneeL.rotation.x = Math.max(0.08, w * 0.95);
        u.kneeR.rotation.x = Math.max(0.08, -w * 0.95);
        u.aL.rotation.x = -w * 0.8;
        u.aR.rotation.x = w * 0.8;
        u.elbowL.rotation.x = -0.85;
        u.elbowR.rotation.x = -0.85;
        u.torso.rotation.y = -w * 0.2;
      } else if (q.ph === "fly" && q.t < 14) {
        const kf = Math.sin((q.t / 14) * Math.PI);
        u.lR.rotation.x = -1.25 * kf;
        u.kneeR.rotation.x = (1 - kf) * 0.7;
        u.ankleR.rotation.x = 0.35 * kf;
        u.lL.rotation.x = 0.22 * kf;
        u.kneeL.rotation.x = 0.28 * kf;
        u.aL.rotation.x = -0.85 * kf;
        u.aR.rotation.x = 0.5 * kf;
        u.torso.rotation.y = 0.38 * kf;
      } else if (q.ph === "res") {
        if (q.out === "goal") {
          const jb = Math.abs(Math.sin(tm * 8));
          m.position.y = jb * 1.4;
          u.aL.rotation.x = u.aR.rotation.x = -2.8;
          u.kneeL.rotation.x = u.kneeR.rotation.x = jb * 0.5;
        } else {
          m.rotation.x = 0.3;
          u.aL.rotation.x = u.aR.rotation.x = -2.2;
          u.elbowL.rotation.x = u.elbowR.rotation.x = -1.2;
        }
      }
    } else {
      const d = q.gd;
      const f = q.ph === "fly" ? q.gp : q.ph === "res" ? 1 : 0;
      const e = f * f * (3 - 2 * f);
      m.position.set(
        (W - 14 - W / 2) * S,
        d.y * e * 1.8,
        d.x * GH * S * 0.85 * e + (f === 0 ? Math.sin(tm * 3) * 1.2 : 0)
      );
      m.rotation.y = -Math.PI / 2;
      m.rotation.z = -1.25 * d.x * e;
      u.aL.rotation.x = u.aR.rotation.x = -2.7;
      if (q.ph === "res") {
        if (q.out === "save") {
          m.position.y = Math.abs(Math.sin(tm * 8)) * 1.1 + d.y * 1.8;
          m.rotation.z = 0;
        } else if (q.out === "goal") {
          m.rotation.x = 0.3;
        }
      }
    }
  }

  function penFx() {
    if (!pen || state !== "pens") {
      ret.visible = false;
      return;
    }
    ret.visible = pen.ph === "aim" && penSI() >= 0;
    if (ret.visible) ret.position.set((W - W / 2) * S + 0.3, 0.8 + pen.ay * 5, pen.ax * GH * S);
  }

  function penHint() {
    if (state !== "pens" || !pen || pen.ph !== "aim" || pen.t < 10) return "";
    const si = penSI();
    const gi = penGI();
    if (si >= 0 && gi >= 0) {
      return "المسدّد: وجّه بالعصا واضغط مطولاً ثم أفلت. الحارس: حرّك العصا لتختار جهة الارتماء";
    }
    if (si >= 0) {
      return "وجّه التسديدة بالعصا، اضغط مطولاً (الدائرة أو مسافة) وأفلت في المنطقة الخضراء من شريط القوة";
    }
    return gi >= 0 ? "اختر جهة ارتماء الحارس بالعصا (يسار / يمين / أعلى) قبل التسديدة" : "";
  }

  /* ---------- match flow & actions ---------- */
  function goal(t: 0 | 1) {
    setPiece = null;
    state = "goal";
    stT = GT;
    netRipple[t] = 1.0;
    spawnBurst(t === 0 ? W - 40 : 40, GY, 26, [0xffd23f, 0xffffff, t === 0 ? 0x2f6bff : 0xe5393b, 0x1ee3b6], 0.56, 1.35);
    startCel(t);
    for (const c of C) {
      if (c) {
        c.charging = false;
        rumble(c, 400, 1, 0.6);
      }
    }
    last =
      mode === 2
        ? t
          ? "هدف للاعب 2!"
          : "هدف للاعب 1!"
        : t
        ? "هدف للخصم"
        : "هدف لك!";
    showAlert(`⚽ ${last}`, "goal", 2800);
    sayCommentary(t === 0 ? "جوووول! هدف رائع في الشباك!" : "هدف في المرمى!");
    sndGoal(mode === 2 || t === 0);
  }

  function endMatch() {
    setPiece = null;
    for (const c of C) if (c) c.charging = false;
    const a = score[0];
    const b = score[1];
    if (a === b) {
      penOnly = false;
      beginPens();
      return;
    }
    state = "end";
    sndEnd();
    const winner: 0 | 1 = a > b ? 0 : 1;
    onMatchComplete?.({
      mode,
      difficulty: diff,
      score0: a,
      score1: b,
      isPenalty: false,
      winner,
    });
    const t =
      mode === 1
        ? a > b
          ? "فزت بالمباراة!"
          : "خسرت المباراة"
        : a > b
        ? "فاز اللاعب 1"
        : "فاز اللاعب 2";
    showMenu(
      t,
      a + " - " + b,
      [
        { i: "🔄", t: "إعادة المباراة", f: () => startMatch(mode) },
        { i: "🏠", t: "القائمة الرئيسية", f: () => toMenu(true) },
      ],
      false
    );
  }

  function setNames(m: GameMode) {
    const h = getTeamPreset(homeTeamId);
    const a = getTeamPreset(awayTeamId);
    elements.n0.textContent = m === 2 ? `P1 · ${h.short}` : h.short;
    elements.n1.textContent = m === 2 ? `P2 · ${a.short}` : a.short;
  }

  function makeSubstitution(team: 0 | 1) {
    const bench = BENCH_PLAYERS[team];
    if (subsUsed[team] >= bench.length) {
      showAlert("اكتملت التبديلات المتاحة (3/3)", "info", 1800);
      return;
    }
    const candidates = P.filter((p) => p.team === team && p.role !== "gk");
    if (!candidates.length) return;
    const ctrl = C[team];
    const outgoing =
      ctrl?.p && ctrl.p.role !== "gk"
        ? ctrl.p
        : candidates[candidates.length - 1];
    const subSpec = bench[subsUsed[team]];
    subsUsed[team]++;
    outgoing.name = subSpec.name;
    outgoing.num = subSpec.num;
    outgoing.spec = subSpec;
    outgoing.stun = 0;
    if (ctrl) {
      ctrl.tur = 1;
      ctrl.burn = false;
    }
    showAlert(`تبديل: دخول #${subSpec.num} ${subSpec.name}`, "info", 2400);
    sayCommentary(`تبديل تكتيكي ودخول ${subSpec.name}`);
  }

  function emitStateNow() {
    if (lastEmittedState !== state) {
      lastEmittedState = state;
      onStateChange?.(state);
    }
  }

  function clearInputs() {
    for (const k in keys) keys[k] = 0;
    tdir.x = 0;
    tdir.y = 0;
    stickPid = null;
    if (elements.knob) elements.knob.style.transform = "none";
    for (const c of C) {
      if (c) {
        c.charging = false;
        c.press = false;
        c.jk = false;
        c.gk = false;
        c.tb = false;
      }
    }
  }

  function finishStartCutscene() {
    state = "count";
    cdT = 150;
    emitStateNow();
  }

  function finishHalftimeCutscene() {
    if (halfWhistleTimer) {
      window.clearTimeout(halfWhistleTimer);
      halfWhistleTimer = 0;
    }
    setup();
    state = "count";
    cdT = 120;
    cheer(1.4, 0.38);
    emitStateNow();
  }

  function startMatch(m: GameMode) {
    if (halfWhistleTimer) {
      window.clearTimeout(halfWhistleTimer);
      halfWhistleTimer = 0;
    }
    if (alertTimer) {
      window.clearTimeout(alertTimer);
      alertTimer = 0;
      onMatchAlert?.(null);
    }
    stopSiuuu();
    mode = m;
    C = [mkC(0), m === 2 ? mkC(1) : null];
    score = [0, 0];
    clock = 0;
    half = false;
    subsUsed = [0, 0];
    pen = null;
    penOnly = false;
    cel = null;
    pausedFromState = "play";
    clearInputs();
    setup();
    hideMenu();
    setNames(m);
    state = "startcut";
    cutT = CUT_START_DUR;
    stageFocused = true;
    audioInit();
    playUefaAnthem();
    cheer(2.4, 0.45);
    emitStateNow();
  }

  function startPenOnly(m: GameMode) {
    if (halfWhistleTimer) {
      window.clearTimeout(halfWhistleTimer);
      halfWhistleTimer = 0;
    }
    if (alertTimer) {
      window.clearTimeout(alertTimer);
      alertTimer = 0;
      onMatchAlert?.(null);
    }
    stopSiuuu();
    mode = m;
    C = [mkC(0), m === 2 ? mkC(1) : null];
    score = [0, 0];
    clock = 0;
    half = false;
    cel = null;
    pausedFromState = "pens";
    clearInputs();
    setup();
    hideMenu();
    setNames(m);
    penOnly = true;
    stageFocused = true;
    stopUefaAnthem();
    beginPens();
    emitStateNow();
  }

  function toMenu(focusPlayer = false) {
    if (halfWhistleTimer) {
      window.clearTimeout(halfWhistleTimer);
      halfWhistleTimer = 0;
    }
    if (alertTimer) {
      window.clearTimeout(alertTimer);
      alertTimer = 0;
    }
    onMatchAlert?.(null);
    stopUefaAnthem();
    stopSiuuu();
    clearInputs();
    state = "menu";
    pausedFromState = "play";
    C = [null, null];
    pen = null;
    penOnly = false;
    cel = null;
    setPiece = null;
    ballOwner = null;
    passTarget = null;
    score = [0, 0];
    clock = 0;
    half = false;
    subsUsed = [0, 0];
    stT = 0;
    cdT = 0;
    cutT = 0;
    menuCamFocus = focusPlayer;
    if (focusPlayer) menuFocusSeed++;
    hideMenu();
    setup();
    mItems = [];
    menuEl.style.display = "none";
    stageFocused = true;
    emitStateNow();
  }

  function pause() {
    if (
      state !== "play" &&
      state !== "count" &&
      state !== "goal" &&
      state !== "pens" &&
      state !== "startcut" &&
      state !== "halftime"
    ) {
      return;
    }
    pausedFromState = state;
    state = "pause";
    clearInputs();
    showMenu(
      "إيقاف مؤقت",
      "",
      [
        { i: "▶️", t: "متابعة", f: resume },
        ...(pausedFromState === "play" || pausedFromState === "count"
          ? [
              {
                i: "🔁",
                t: `تبديل لاعب (${3 - subsUsed[0]} متبقي)`,
                f: () => {
                  makeSubstitution(0);
                  resume();
                },
              },
            ]
          : []),
        {
          i: "🔄",
          t: penOnly ? "إعادة ركلات الترجيح" : "إعادة المباراة",
          f: () => (penOnly ? startPenOnly(mode) : startMatch(mode)),
        },
        { i: "🏠", t: "القائمة الرئيسية", f: () => toMenu(true) },
      ],
      false
    );
    emitStateNow();
  }

  function resume() {
    if (state !== "pause") return;
    hideMenu();
    clearInputs();
    state = pausedFromState === "pause" ? "play" : pausedFromState;
    stageFocused = true;
    emitStateNow();
  }

  function tackle(c: HumanController, k: number) {
    if (state !== "play" || !c.p || c.tkCd > 0) return;
    const sl = k === 14;
    c.p.tk = sl ? 22 : 8;
    c.p.tkv = sl ? 7.4 : 4.8;
    c.p.sl = sl ? 22 : 0;
    c.tkCd = sl ? 60 : 30;
    burst(sl ? 0.4 : 0.18, sl ? 450 : 700, 0.3);
    rumble(c, sl ? 120 : 60, 0.3, 0.2);
  }

  function skill(c: HumanController, ax = 0, ay = 0) {
    const p = c.p;
    if (state !== "play" || !p || c.skCd > 0) return;
    let ix = ax || 0;
    let iy = ay || 0;
    if (!ix && !iy) {
      const v = moveVec(c.t);
      ix = v[0];
      iy = v[1];
    }
    if (!ix && !iy) {
      ix = p.dx;
      iy = p.dy;
    }
    const l = Math.hypot(ix, iy) || 1;
    p.sdx = ix / l;
    p.sdy = iy / l;
    p.sk = 16;
    c.skCd = 36;
    burst(0.12, 1800, 0.18);
  }

  function switchP(c: HumanController) {
    const arr = P.filter((p) => p.team === c.t && p.role !== "gk").sort(
      (a, b) => dist(a, ball) - dist(b, ball)
    );
    c.p = arr[0] === c.p ? arr[1] : arr[0];
    c.sw = 30;
  }

  function canKickBall(p: Player) {
    const d = dist(p, ball);
    const oneTouch = passTarget === p || Math.hypot(ball.vx, ball.vy) > 3.5;
    return d <= (oneTouch ? 46 : 36);
  }

  function shoot(c: HumanController) {
    const p = c.p;
    if (!p || state !== "play" || !canKickBall(p)) return;
    const dir = c.t ? -1 : 1;
    const gX = c.t ? 0 : W;
    const v = moveVec(c.t);
    const shootStat = p.spec?.stats?.shoot ?? 78;
    const statMul = 0.92 + (shootStat - 72) * 0.0045;
    const goalDist = Math.abs(gX - p.x);
    const pressureDist = nearestEnemyDist(c.t, p.x, p.y, true);
    const underPressure = pressureDist < 62;
    const oneTouch = passTarget === p || Math.hypot(ball.vx, ball.vy) > 4.2;
    let dx = p.dx;
    let dy = p.dy;
    let spin = 0;
    if (goalDist < 940 && dx * dir > 0.1) {
      const cornerOffset =
        Math.abs(v[1]) > 0.25 ? Math.sign(v[1]) * GH * 0.72 : (p.y > GY ? -1 : 1) * GH * 0.58;
      const gx = gX - p.x;
      const gy = GY + cornerOffset - p.y;
      const l = Math.hypot(gx, gy) || 1;
      // Higher aim assist when shooter has strong shoot stat and space
      const aimMix = clamp(0.4 + (shootStat - 74) * 0.006 - (underPressure ? 0.1 : 0), 0.28, 0.54);
      dx = dx * (1 - aimMix) + (gx / l) * aimMix;
      dy = dy * (1 - aimMix) + (gy / l) * aimMix;
      // Finesse curl increases naturally from wide/angled shots
      const angleFactor = clamp((GY - p.y) * 0.00018, -0.048, 0.048) * dir;
      spin = angleFactor * (goalDist > 420 ? 1.15 : 0.85);
    }
    // Slight realistic variance under heavy defensive pressure or weak angle
    if (underPressure || Math.abs(p.dy) > 0.86) {
      dy += (Math.random() - 0.5) * (underPressure ? 0.09 : 0.045);
    }
    const stunning = c.charge >= 0.88;
    const basePw = stunning
      ? 10.4 + Math.min(c.charge, 1.1) * 12.0
      : 8.6 + Math.min(c.charge, 1) * 10.2;
    const pw = clamp(basePw * statMul * (oneTouch ? 1.06 : 1.0), 8.2, 23.8);
    kick(p, dx, dy, pw, null, stunning ? spin * 0.45 : spin);
    if (stunning) {
      ball.fire = 150;
      camShake = Math.max(camShake, 0.55);
      sndFire();
      sayCommentary("تسديدة صاروخية!");
      rumble(c, 250, 0.9, 0.5);
    } else {
      rumble(c, 90, 0.4, 0.2);
    }
  }

  function passPw(d: number, passer?: Player) {
    const passStat = passer?.spec?.stats?.pass ?? 78;
    const speedBoost = 1 + (passStat - 78) * 0.0028;
    return clamp(((d * 0.0168 + 3.25) / V) * speedBoost, 5.1, 19.6);
  }

  function flightFrames(d: number, pw: number) {
    // Matched accurately to moveBall() damping factor 0.987 (decay = 0.013)
    const r = (d * 0.013) / Math.max(0.5, pw * V);
    return r < 0.92 ? Math.log(1 - r) / Math.log(0.987) : 65;
  }

  function leadPos(f: Player, m: Player, isHumanSwitch = true): [number, number, number] {
    let tx = m.x;
    let ty = m.y;
    const baseD = Math.max(20, Math.hypot(tx - f.x, ty - f.y) - 18);
    let pw = passPw(baseD, f);
    const leadScale = isHumanSwitch ? 0.56 : 0.82;
    const maxLead = isHumanSwitch ? 36 : 48;
    for (let k = 0; k < 4; k++) {
      const d = Math.max(20, Math.hypot(tx - f.x, ty - f.y) - 18);
      pw = passPw(d, f);
      const n = Math.min(flightFrames(d, pw), maxLead);
      tx = clamp(m.x + m.vx * n * leadScale, 28, W - 28);
      ty = clamp(m.y + m.vy * n * leadScale, 28, H - 28);
    }
    const fd = Math.max(20, Math.hypot(tx - f.x, ty - f.y) - 18);
    return [tx, ty, passPw(fd, f)];
  }

  function aimDir(c: HumanController, p: Player): [number, number] {
    const v = moveVec(c.t);
    const l = Math.hypot(v[0], v[1]);
    return l > 0.2 ? [v[0] / l, v[1] / l] : [p.dx, p.dy];
  }

  function pickMate(
    c: HumanController,
    p: Player,
    minD: number,
    wd: number,
    ax?: number,
    ay?: number
  ) {
    const dirX = ax === undefined ? p.dx : ax;
    const dirY = ay === undefined ? p.dy : ay;
    let best: Player | null = null;
    let bs = -1e9;
    for (const t of P) {
      if (t.team === c.t && t.role !== "gk" && t !== p) {
        const dx = t.x - p.x;
        const dy = t.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < minD) continue;
        const cs = (dx * dirX + dy * dirY) / (d || 1);
        const lead = leadPos(p, t, true);
        const safety = laneSafety(p, lead[0], lead[1], true);
        let s = cs * 260 - d * wd;
        if (cs < 0.25) s -= 240;
        if (cs < 0) s -= 150;
        s -= (1 - safety) * 180;
        const open = Math.min(nearestEnemyDist(c.t, lead[0], lead[1], true), 200);
        s += open * 0.55;
        if (s > bs) {
          bs = s;
          best = t;
        }
      }
    }
    return best;
  }

  function pass(c: HumanController) {
    const p = c.p;
    if (!p || state !== "play" || !canKickBall(p)) return;
    const a = aimDir(c, p);
    const best = pickMate(c, p, 24, 0.06, a[0], a[1]);
    if (!best) return;
    const r = leadPos(p, best, true);
    kick(p, r[0] - p.x, r[1] - p.y, r[2], best);
    c.p = best;
    c.sw = clamp(Math.round(flightFrames(dist(p, best), r[2]) + 18), 46, 85);
  }

  function through(c: HumanController) {
    const p = c.p;
    if (!p || state !== "play" || !canKickBall(p)) return;
    const dir = c.t ? -1 : 1;
    const a = aimDir(c, p);
    let best: { t: Player; tx: number; ty: number; pw: number } | null = null;
    let bs = -1e9;
    for (const t of P) {
      if (t.team === c.t && t.role !== "gk" && t !== p && (t.x - p.x) * dir > 20) {
        const dx = t.x - p.x;
        const dy = t.y - p.y;
        const d = Math.hypot(dx, dy);
        const cs = (dx * a[0] + dy * a[1]) / (d || 1);
        for (const runDist of [115, 165, 215]) {
          const tx = clamp(t.x + dir * runDist, 45, W - 45);
          const ty = clamp(t.y + (GY - t.y) * 0.16 + t.vy * 8, 42, H - 42);
          const safety = laneSafety(p, tx, ty, true);
          const open = Math.min(nearestEnemyDist(c.t, tx, ty, true), 210);
          let s = cs * 155 - d * 0.05 + (tx - p.x) * dir * 0.14 + safety * 145 + open * 0.5;
          if (safety < 0.25) s -= 120;
          if (s > bs) {
            bs = s;
            const sd = Math.max(40, Math.hypot(tx - p.x, ty - p.y));
            best = { t, tx, ty, pw: clamp(passPw(sd, p) * 1.1, 6.2, 18.0) };
          }
        }
      }
    }
    if (!best) {
      pass(c);
      return;
    }
    kick(p, best.tx - p.x, best.ty - p.y, best.pw, best.t);
    c.p = best.t;
    c.sw = clamp(Math.round(flightFrames(dist(p, best.t), best.pw) + 20), 54, 92);
  }

  function lob(p: Player, tx: number, ty: number, target: Player | null = null) {
    const d = Math.hypot(tx - p.x, ty - p.y);
    const pw = clamp(d / 50, 6, 13);
    kick(p, tx - p.x, ty - p.y, pw, target);
    ball.air = ball.air0 = clamp(Math.round((d / (pw * V)) * 0.85), 22, 70);
  }

  function cross(c: HumanController) {
    const p = c.p;
    if (!p || state !== "play" || !canKickBall(p)) return;
    const dir = c.t ? -1 : 1;
    const gX = c.t ? 0 : W;
    if (Math.abs(gX - p.x) < W * 0.38) {
      lob(p, gX - dir * 150, GY + (Math.random() - 0.5) * 180);
      return;
    }
    const a = aimDir(c, p);
    const best = pickMate(c, p, 100, 0.04, a[0], a[1]);
    if (!best) {
      lob(p, clamp(p.x + a[0] * 300, 30, W - 30), clamp(p.y + a[1] * 300, 30, H - 30));
      return;
    }
    lob(p, clamp(best.x + best.vx * 14, 30, W - 30), clamp(best.y + best.vy * 14, 30, H - 30), best);
    c.p = best;
    c.sw = 60;
  }

  function press(i: number, a: ActionName) {
    if (state === "pens") {
      penPress(i, a);
      return;
    }
    const c = C[i];
    if (!c || state !== "play") return;
    if (setPiece && setPiece.team === i && setPiece.t > 14) {
      if (a === "x" || a === "o" || a === "t" || a === "s") {
        executeSetPiece(a);
      }
      return;
    }
    const hb = hasBall(c);
    if (a === "x") {
      if (hb) pass(c);
      else c.press = true;
    } else if (a === "o") {
      if (hb) {
        c.charging = true;
        c.charge = 0;
      } else {
        tackle(c, 8);
      }
    } else if (a === "t") {
      if (hb) through(c);
      else c.gk = true;
    } else if (a === "s") {
      if (hb) cross(c);
      else tackle(c, 14);
    } else if (a === "l1") switchP(c);
    else if (a === "r1") c.tb = true;
    else if (a === "l2") c.jk = true;
    else if (a === "sk") skill(c);
  }

  function release(i: number, a: ActionName) {
    if (state === "pens") {
      penRelease(i, a);
      return;
    }
    const c = C[i];
    if (!c) return;
    if (a === "o" && c.charging) {
      c.charging = false;
      shoot(c);
    } else if (a === "x") c.press = false;
    else if (a === "t") c.gk = false;
    else if (a === "r1") c.tb = false;
    else if (a === "l2") c.jk = false;
  }

  function step() {
    if (state === "intro") {
      introT++;
      return;
    }
    if (state === "startcut") {
      cutT--;
      if (cutT <= 0) finishStartCutscene();
      return;
    }
    if (state === "halftime") {
      cutT--;
      // Gentle walk-off drift toward midfield/tunnel for realistic halftime cutscene motion
      const midX = W * 0.5;
      for (let i = 0; i < P.length; i++) {
        const pl = P[i];
        const tx = midX + (pl.team === 0 ? -120 : 120) + ((i % 5) - 2) * 55;
        const ty = GY - 340 + (i % 3) * 45;
        const dx = tx - pl.x;
        const dy = ty - pl.y;
        const d = Math.hypot(dx, dy);
        if (d > 24) {
          pl.vx = (dx / d) * 1.15;
          pl.vy = (dy / d) * 1.15;
          pl.x += pl.vx;
          pl.y += pl.vy;
          pl.dx = dx / d;
          pl.dy = dy / d;
        } else {
          pl.vx = 0;
          pl.vy = 0;
        }
      }
      if (cutT <= 0) finishHalftimeCutscene();
      return;
    }
    if (state === "count") {
      cdT--;
      if (cdT <= 0) {
        state = "play";
        whistle(0.5);
        stopUefaAnthem();
        showAlert("انطلاق المباراة! KICK OFF", "info", 1900);
        sayCommentary("انطلقت المباراة!");
      } else if (cdT % 60 === 0) {
        tone(660, 660, 0.15, "square", 0.05);
      }
      return;
    }
    if (state === "goal") {
      stT--;
      moveBall();
      celStep();
      if (stT <= 0) {
        setup();
        state = "play";
      }
      return;
    }
    if (state === "pens") {
      penStep();
      return;
    }
    if (state !== "play") return;

    if (setPiece) {
      setPiece.t++;
      const c = C[setPiece.team];
      if (c) {
        c.p = setPiece.taker;
        const v = moveVec(setPiece.team);
        if (Math.hypot(v[0], v[1]) > 0.25) {
          const l = Math.hypot(v[0], v[1]);
          setPiece.taker.dx = v[0] / l;
          setPiece.taker.dy = v[1] / l;
        }
      }
      if (setPiece.t >= setPiece.autoAt) {
        executeSetPiece(setPiece.type === "corner" ? "s" : setPiece.type === "goalkick" ? "s" : "x");
      }
      return;
    }

    clock += 1 / 60;
    if (!half && clock >= matchLen / 2) {
      half = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.fire = 0;
      ball.air = 0;
      ballOwner = null;
      passTarget = null;
      setPiece = null;
      for (const c of C) {
        if (c) {
          c.charging = false;
          c.press = false;
        }
      }
      state = "halftime";
      cutT = CUT_HALF_DUR;
      whistle(0.28);
      if (halfWhistleTimer) window.clearTimeout(halfWhistleTimer);
      halfWhistleTimer = window.setTimeout(() => {
        halfWhistleTimer = 0;
        if (!destroyed && state === "halftime") whistle(0.55);
      }, 360);
      cheer(2.0, 0.4);
      return;
    }
    if (clock >= matchLen) {
      endMatch();
      return;
    }

    if (kickCd > 0) kickCd--;
    if (lastPassCd > 0) {
      lastPassCd--;
      if (lastPassCd === 0) lastPasser = null;
    }
    if (ball.fire > 0) ball.fire--;
    if (ball.air > 0) {
      ball.air--;
      if (ball.air === 0) {
        ballBounceVy = 0.28;
        spawnBurst(ball.x, ball.y, 4, [0x2a8f43, 0xffffff], 0.16, 0.6);
      }
    }
    if (ballBounceY > 0 || Math.abs(ballBounceVy) > 0.01) {
      ballBounceY += ballBounceVy;
      ballBounceVy -= 0.035;
      if (ballBounceY <= 0) {
        ballBounceY = 0;
        ballBounceVy = Math.abs(ballBounceVy) > 0.09 ? -ballBounceVy * 0.42 : 0;
      }
    }

    if (passTarget) {
      passTimer--;
      if (
        passTimer <= 0 ||
        ball.air > 0 ||
        ball.fire > 0 ||
        passTarget.stun > 0
      ) {
        passTarget = null;
        passTimer = 0;
      } else {
        const sp = Math.hypot(ball.vx, ball.vy);
        const dp = dist(ball, passTarget);
        if (sp > 1.4 && dp > 18 && dp < 380) {
          const tx = passTarget.x + passTarget.vx * 4;
          const ty = passTarget.y + passTarget.vy * 4;
          const dx = tx - ball.x;
          const dy = ty - ball.y;
          const dl = Math.hypot(dx, dy) || 1;
          const dot = (ball.vx * dx + ball.vy * dy) / (sp * dl);
          if (dot > 0.25) {
            const blend = dp < 140 ? 0.2 : 0.14;
            const nvx = ball.vx * (1 - blend) + (dx / dl) * sp * blend;
            const nvy = ball.vy * (1 - blend) + (dy / dl) * sp * blend;
            const nl = Math.hypot(nvx, nvy) || 1;
            ball.vx = (nvx / nl) * sp;
            ball.vy = (nvy / nl) * sp;
          }
        }
      }
    }

    for (const c of C) {
      if (c) {
        if (c.tkCd > 0) c.tkCd--;
        if (c.skCd > 0) c.skCd--;
        if (c.sw > 0) c.sw--;
        if (c.charging) c.charge += 1 / 42;
        if (!c.charging) {
          let b = 1e9;
          let n = c.p;
          for (const p of P) {
            if (p.team === c.t && p.role !== "gk") {
              const d = dist(p, ball);
              if (d < b) {
                b = d;
                n = p;
              }
            }
          }
          // Protect active pass receiver from premature auto-switch mid-flight
          const awaitingPass =
            !!c.p && passTarget === c.p && passTimer > 0 && !(ball.air > 0);
          if (
            !c.p ||
            (!awaitingPass &&
              c.sw === 0 &&
              dist(c.p, ball) > 55 &&
              dist(c.p, ball) > b + 30)
          ) {
            c.p = n;
          }
        }
      }
    }

    for (let t = 0; t < 2; t++) {
      let b = 1e9;
      let b2 = 1e9;
      chasers[t] = chasers2[t] = null;
      const lockedRecv =
        passTarget &&
        passTimer > 0 &&
        passTarget.team === t &&
        passTarget.role !== "gk" &&
        !(C[t] && C[t]?.p === passTarget)
          ? passTarget
          : null;
      for (const p of P) {
        if (p.team === t && p.role !== "gk" && !(C[t] && C[t]?.p === p)) {
          if (lockedRecv && p === lockedRecv) continue;
          const d = dist(p, ball);
          if (d < b) {
            b2 = b;
            chasers2[t] = chasers[t];
            b = d;
            chasers[t] = p;
          } else if (d < b2) {
            b2 = d;
            chasers2[t] = p;
          }
        }
      }
      if (lockedRecv) {
        chasers2[t] = chasers[t];
        chasers[t] = lockedRecv;
      }
    }

    for (const p of P) movePlayer(p);

    for (const c of C) {
      if (
        c &&
        c.press &&
        c.p &&
        !c.p.stun &&
        !(c.p.sk > 0) &&
        c.p.tk === 0 &&
        ballOwner &&
        ballOwner.team !== c.t &&
        !(ballOwner.sk > 0) &&
        dist(c.p, ballOwner) < 30 &&
        dist(c.p, ball) < 32
      ) {
        steal(c.p, ballOwner);
        rumble(c, 70, 0.35, 0.25);
      }
      if (c && c.p && c.p.tk > 0) {
        for (const o of P) {
          if (
            o.team !== c.t &&
            o.role !== "gk" &&
            !o.stun &&
            dist(o, c.p) < 28 &&
            dist(o, ball) < 30
          ) {
            if (c.p.tkv < 6 && Math.random() < 0.35) {
              c.p.tk = 0;
              break;
            }
            steal(c.p, o);
            c.p.tk = 0;
            c.p.sl = 0;
            break;
          }
        }
      }
    }

    if (mode === 1 && C[0]?.p) {
      const o = chasers[1];
      const v = C[0].p;
      if (
        o &&
        !v.stun &&
        !(v.sk > 0) &&
        !o.stun &&
        dist(o, v) < 28 &&
        dist(v, ball) < 24 &&
        Math.random() < 0.02
      ) {
        steal(o, v);
      }
    }

    moveBall();
    if (Math.abs(ball.y - GY) < GH) {
      if (ball.x < -4) {
        score[1]++;
        goal(1);
      } else if (ball.x > W + 4) {
        score[0]++;
        goal(0);
      }
    }
  }

  /* ---------- menus ---------- */
  const menuEl = elements.menu;
  const isMenu = () => state === "menu" || state === "pause" || state === "end";

  function menuSel() {
    Array.from(menuEl.querySelectorAll(".mi")).forEach((b, i) => {
      b.classList.toggle("sel", i === mi);
      const it = mItems[i];
      if (it) {
        const t = typeof it.t === "function" ? it.t() : it.t;
        const e = b.querySelector("b");
        if (e && e.textContent !== t) e.textContent = t;
      }
    });
  }

  function showMenu(
    title: string,
    sub: string,
    items: MenuItem[],
    full: boolean,
    main = false
  ) {
    mItems = items;
    mi = 0;
    menuEl.innerHTML = "";
    menuEl.classList.toggle("full", !!full);
    const h = document.createElement("div");
    h.className = main ? "logo" : "mt";
    h.textContent = title;
    menuEl.appendChild(h);
    if (sub) {
      const s = document.createElement("div");
      s.className = "ms";
      s.textContent = sub;
      menuEl.appendChild(s);
    }
    const gr = document.createElement("div");
    gr.className = "mgrid";
    menuEl.appendChild(gr);
    items.forEach((it, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mi";
      const ic = document.createElement("span");
      ic.className = "ic";
      ic.textContent = it.i || "⚽";
      const wrap = document.createElement("span");
      const bold = document.createElement("b");
      const small = document.createElement("small");
      small.textContent = it.d || "";
      wrap.appendChild(bold);
      wrap.appendChild(small);
      b.appendChild(ic);
      b.appendChild(wrap);
      b.onclick = () => {
        mi = i;
        menuCamFocus = true;
        menuFocusSeed++;
        menuSel();
        menuOK();
      };
      b.onpointerdown = () => {
        mi = i;
        menuCamFocus = true;
        menuFocusSeed++;
        menuSel();
      };
      b.onmouseenter = () => {
        if (mi !== i || !menuCamFocus) {
          mi = i;
          menuCamFocus = true;
          menuSel();
        }
      };
      gr.appendChild(b);
    });
    if (main) {
      const c = document.createElement("div");
      c.className = "cr";
      const pre = document.createTextNode("تطوير: ");
      const dev = document.createElement("b");
      dev.textContent = "محمد لكناوي";
      c.appendChild(pre);
      c.appendChild(dev);
      menuEl.appendChild(c);
    }
    menuEl.style.display = "flex";
    menuSel();
  }

  function menuMove(d: number) {
    if (!mItems.length) return;
    mi = (mi + d + mItems.length) % mItems.length;
    menuCamFocus = true;
    menuFocusSeed++;
    menuSel();
    playToggle();
  }

  function menuOK() {
    const it = mItems[mi];
    if (it) {
      menuCamFocus = true;
      menuFocusSeed++;
      playToggle();
      it.f();
    }
  }

  function hideMenu() {
    menuEl.style.display = "none";
    mItems = [];
  }

  const stopMenuProp = (e: Event) => e.stopPropagation();
  menuEl.addEventListener("touchstart", stopMenuProp);
  menuEl.addEventListener("mousedown", stopMenuProp);
  menuEl.addEventListener("pointerdown", stopMenuProp);

  /* ---------- input ---------- */
  const KA_CLASSIC: Record<string, [0 | 1, ActionName]> = {
    Space: [0, "o"],
    KeyK: [0, "o"],
    KeyJ: [0, "x"],
    KeyI: [0, "t"],
    KeyL: [0, "s"],
    KeyQ: [0, "l1"],
    ShiftLeft: [0, "r1"],
    KeyE: [0, "l2"],
    KeyR: [0, "sk"],
    Enter: [1, "o"],
    Slash: [1, "x"],
    Quote: [1, "t"],
    Semicolon: [1, "s"],
    Comma: [1, "l1"],
    ShiftRight: [1, "r1"],
    Period: [1, "l2"],
  };

  const KA_PES2021: Record<string, [0 | 1, ActionName]> = {
    KeyJ: [0, "o"],
    KeyK: [0, "x"],
    KeyL: [0, "t"],
    KeyI: [0, "s"],
    Space: [0, "l1"],
    KeyQ: [0, "sk"],
    ShiftLeft: [0, "r1"],
    KeyE: [0, "l2"],
    KeyR: [0, "sk"],
    Enter: [1, "o"],
    Slash: [1, "x"],
    Quote: [1, "t"],
    Semicolon: [1, "s"],
    Comma: [1, "l1"],
    ShiftRight: [1, "r1"],
    Period: [1, "l2"],
  };

  function keyAct(code: string): [0 | 1, ActionName] | null {
    const map = controlScheme === "pes2021" ? KA_PES2021 : KA_CLASSIC;
    const a = map[code];
    if (!a) return null;
    let i = a[0];
    if (i === 1 && mode === 1) {
      if (code === "ShiftRight") i = 0;
      else return null;
    }
    return [i, a[1]];
  }

  const isLiveMatch = () =>
    state === "play" || state === "count" || state === "goal" || state === "pens";
  const isPauseable = () =>
    isLiveMatch() || state === "startcut" || state === "halftime";

  const onKeyDown = (e: KeyboardEvent) => {
    const targetTag = (e.target as HTMLElement | null)?.tagName;
    if (targetTag === "INPUT" || targetTag === "TEXTAREA") return;

    const shouldCaptureKeys =
      isPauseable() || state === "pause" || state === "end" || stageFocused;
    if (!shouldCaptureKeys) return;

    if (e.code === "KeyP" || e.code === "Escape") {
      if (e.repeat) return;
      if (state === "pause") {
        e.preventDefault();
        resume();
        return;
      }
      if (state === "end") {
        e.preventDefault();
        toMenu(true);
        return;
      }
      if (isPauseable()) {
        e.preventDefault();
        pause();
        return;
      }
      if (state === "menu" && e.code === "Escape") {
        e.preventDefault();
        onGamepadMenuInput?.("back");
        return;
      }
    }

    if (e.code === "Backspace" && !e.repeat) {
      if (state === "end") {
        e.preventDefault();
        toMenu(true);
        return;
      }
      if (state === "menu") {
        e.preventDefault();
        onGamepadMenuInput?.("back");
        return;
      }
    }

    keys[e.code] = 1;
    audioInit();
    if (
      e.code === "Space" ||
      e.code.startsWith("Arrow") ||
      e.code === "Slash" ||
      e.code === "Quote"
    ) {
      e.preventDefault();
    }
    if (e.repeat) return;
    if (state === "intro") {
      return;
    }
    if (state === "startcut") {
      if (CUT_START_DUR - cutT > 40) finishStartCutscene();
      return;
    }
    if (state === "halftime") {
      if (CUT_HALF_DUR - cutT > 45) finishHalftimeCutscene();
      return;
    }
    if (e.code === "KeyM") {
      toggleMute();
      return;
    }
    if (e.code === "KeyC") {
      cycleCamera();
      return;
    }
    if (e.code === "KeyN") {
      toggleTimeOfDay();
      return;
    }
    if (state === "goal") {
      if (GT - stT > 90) stT = 0;
      return;
    }
    if (isMenu()) {
      if (state === "menu" || !mItems.length) return;
      if (e.code === "ArrowUp" || e.code === "KeyW") menuMove(-1);
      else if (e.code === "ArrowDown" || e.code === "KeyS") menuMove(1);
      else if (e.code === "Enter" || e.code === "Space") menuOK();
      return;
    }
    const a = keyAct(e.code);
    if (a) press(a[0], a[1]);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = 0;
    const a = keyAct(e.code);
    if (a) release(a[0], a[1]);
  };

  const onBlur = () => {
    for (const k in keys) keys[k] = 0;
    for (const c of C) {
      if (c) {
        c.charging = false;
        c.press = false;
        c.jk = false;
        c.gk = false;
        c.tb = false;
      }
    }
  };

  const onVisibility = () => {
    if (document.hidden) pause();
  };

  function pollPads() {
    let list: Gamepad[] = [];
    try {
      list = Array.from(navigator.getGamepads()).filter(
        (g): g is Gamepad => !!g && g.connected
      );
    } catch {
      list = [];
    }
    if (padN !== list.length) {
      padN = list.length;
      onGamepadConnectedChange?.(padN);
    }
    for (const c of C) if (c) c.pad = null;

    list.forEach((g, k) => {
      const std =
        g.mapping === "standard" ||
        !/054c|playstation|dualshock|dualsense|wireless controller/i.test(g.id);
      const B = (i: number) => !!g.buttons[i]?.pressed;
      const cur: PadPrevState = {
        o: B(std ? 1 : 2),
        t: B(3),
        s: B(std ? 2 : 0),
        x: B(std ? 0 : 1),
        r1: B(5) || B(7),
        l1: B(4),
        l2: B(6),
        rs: std && Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.75,
        opt: B(9),
        u: B(12) || (g.axes[1] || 0) < -0.6,
        d: B(13) || (g.axes[1] || 0) > 0.6,
        lf: B(14) || (g.axes[0] || 0) < -0.6,
        rt: B(15) || (g.axes[0] || 0) > 0.6,
      };
      const pr = pv[k] || {};
      const e = (n: keyof PadPrevState) => !!cur[n] && !pr[n];
      const r = (n: keyof PadPrevState) => !cur[n] && !!pr[n];
      const ci = mode === 2 ? k : k === 0 ? 0 : -1;
      const c = ci >= 0 ? C[ci] : null;
      if (c) c.pad = g;

      if (state === "intro") {
        if (e("o") || e("t") || e("s") || e("x") || e("opt")) {
          onGamepadMenuInput?.("confirm");
        }
      } else if (state === "startcut") {
        if (e("opt")) pause();
        else if ((e("x") || e("o")) && CUT_START_DUR - cutT > 40) finishStartCutscene();
      } else if (state === "halftime") {
        if (e("opt")) pause();
        else if ((e("x") || e("o")) && CUT_HALF_DUR - cutT > 45) finishHalftimeCutscene();
      } else if (state === "goal") {
        if (e("opt")) pause();
        else if ((e("x") || e("o")) && GT - stT > 90) stT = 0;
      } else if (isLiveMatch() && e("opt")) {
        pause();
      } else if (state === "pause" && (e("opt") || e("o"))) {
        resume();
      } else if (state === "end" && e("o")) {
        toMenu(true);
      } else if (state === "menu") {
        if (e("u")) onGamepadMenuInput?.("up");
        if (e("d")) onGamepadMenuInput?.("down");
        if (e("lf")) onGamepadMenuInput?.("left");
        if (e("rt")) onGamepadMenuInput?.("right");
        if (e("x") || e("opt")) onGamepadMenuInput?.("confirm");
        if (e("o")) onGamepadMenuInput?.("back");
        if (e("l1")) onGamepadMenuInput?.("prevTab");
        if (e("r1")) onGamepadMenuInput?.("nextTab");
      } else if (isMenu()) {
        if (e("u") || e("lf")) menuMove(-1);
        if (e("d") || e("rt")) menuMove(1);
        if (e("x") || e("opt")) menuOK();
      } else if ((state === "play" || state === "pens") && c) {
        for (const n of ["o", "t", "s", "x", "l1", "r1", "l2"] as const) {
          if (e(n)) press(ci, n);
          if (r(n)) release(ci, n);
        }
        if (e("rs")) skill(c, g.axes[2], g.axes[3]);
      }
      pv[k] = cur;
    });
  }

  const onStagePointerDown = () => {
    stageFocused = true;
    audioInit();
    if (state === "startcut" && CUT_START_DUR - cutT > 40) finishStartCutscene();
    else if (state === "halftime" && CUT_HALF_DUR - cutT > 45) finishHalftimeCutscene();
    else if (state === "goal" && GT - stT > 90) stT = 0;
  };

  const onWindowPointerDown = (ev: PointerEvent) => {
    const target = ev.target as Node | null;
    if (
      target &&
      (elements.stage.contains(target) || elements.tpanel.contains(target))
    ) {
      stageFocused = true;
    } else if (!isLiveMatch()) {
      stageFocused = false;
    }
    audioInit();
  };

  const onTouchEnd = () => audioInit();

  const onSoundClick = (e: MouseEvent) => {
    e.stopPropagation();
    audioInit();
    toggleMute();
  };

  const stopSoundProp = (e: Event) => e.stopPropagation();

  elements.stage.addEventListener("pointerdown", onStagePointerDown);
  elements.snd.addEventListener("click", onSoundClick);
  elements.snd.addEventListener("touchstart", stopSoundProp);
  elements.snd.addEventListener("mousedown", stopSoundProp);
  elements.snd.addEventListener("pointerdown", stopSoundProp);

  /* Touch stick & buttons */
  let stickPid: number | null = null;
  const updStick = (e: PointerEvent) => {
    const r = elements.stick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const m = Math.max(18, r.width * 0.34);
    const l = Math.hypot(dx, dy);
    if (l > m) {
      dx = (dx / l) * m;
      dy = (dy / l) * m;
    }
    elements.knob.style.transform = `translate(${dx}px,${dy}px)`;
    const f = Math.hypot(dx, dy) / m;
    if (f > 0.1) {
      // Progressive 360° analog speed curve: subtle push walks/dribbles, full push sprints smoothly
      const mag = Math.pow(clamp((f - 0.1) / 0.9, 0, 1), 1.15);
      const nl = Math.hypot(dx, dy) || 1;
      tdir.x = (dx / nl) * mag;
      tdir.y = (dy / nl) * mag;
    } else {
      tdir.x = 0;
      tdir.y = 0;
    }
  };
  const onStickDown = (e: PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    stageFocused = true;
    audioInit();
    stickPid = e.pointerId;
    try {
      elements.stick.setPointerCapture(stickPid);
    } catch {
      // Ignore capture errors
    }
    updStick(e);
  };
  const onStickMove = (e: PointerEvent) => {
    if (e.pointerId === stickPid) {
      e.stopPropagation();
      updStick(e);
    }
  };
  const onStickEnd = (e: PointerEvent) => {
    if (e.pointerId === stickPid) {
      e.stopPropagation();
      stickPid = null;
      tdir.x = tdir.y = 0;
      elements.knob.style.transform = "none";
    }
  };
  elements.stick.addEventListener("pointerdown", onStickDown);
  elements.stick.addEventListener("pointermove", onStickMove);
  elements.stick.addEventListener("pointerup", onStickEnd);
  elements.stick.addEventListener("pointercancel", onStickEnd);

  const touchButtonCleanups: Array<() => void> = [];
  elements.tpanel.querySelectorAll("button").forEach((bn) => {
    const a = bn.dataset.a as ActionName | undefined;
    if (!a) return;
    const down = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      stageFocused = true;
      audioInit();
      try {
        bn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
      bn.classList.add("dn");
      press(0, a);
    };
    const up = (e: PointerEvent) => {
      e.stopPropagation();
      bn.classList.remove("dn");
      release(0, a);
    };
    bn.addEventListener("pointerdown", down);
    bn.addEventListener("pointerup", up);
    bn.addEventListener("pointercancel", up);
    touchButtonCleanups.push(() => {
      bn.removeEventListener("pointerdown", down);
      bn.removeEventListener("pointerup", up);
      bn.removeEventListener("pointercancel", up);
    });
  });

  window.addEventListener("resize", rs);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pointerdown", onWindowPointerDown);
  window.addEventListener("touchend", onTouchEnd);
  document.addEventListener("visibilitychange", onVisibility);

  /* ---------- render & HUD ---------- */
  let lastP: Player[] | null = null;
  let lastRenderTm = 0;
  let ms: THREE.Group[] = [];
  let cx = 0;
  let cz = 0;

  function render3d(tm: number) {
    if (contextLost) return;
    const dt = lastRenderTm > 0 ? clamp(tm - lastRenderTm, 0.004, 0.05) : 1 / 60;
    lastRenderTm = tm;

    if (lastP !== P) {
      ms.forEach((m) => {
        sc.remove(m);
      });
      ms = P.map((p, i) => {
        const m = mkMesh(p.team, p.role === "gk", false, i + 3, p.spec);
        const u = m.userData as RigUserData;
        m.scale.set(PS * u.bodyScaleXZ, PS * u.bodyScaleY, PS * u.bodyScaleXZ);
        sc.add(m);
        return m;
      });
      lastP = P;
      refreshAllCustomActors();
    }

    const show = state !== "menu" && state !== "intro";
    const focusedHeroIdx = (mi + menuFocusSeed) % heroes.length;
    heroes.forEach((h, i) => {
      h.visible = !show;
      if (!show) {
        const isFocused = state === "menu" && menuCamFocus && i === focusedHeroIdx;
        h.position.z += ((isFocused ? 2.0 : 0) - h.position.z) * 0.12;
        const aimCam = Math.atan2(cam.position.x - h.position.x, cam.position.z - h.position.z);
        h.rotation.y = isFocused
          ? aimCam * 0.65 + Math.sin(tm * 1.1) * 0.12
          : aimCam * 0.35 + Math.sin(tm * 0.7 + i * 2) * 0.22;
        const u = h.userData as RigUserData;
        const breath = Math.sin(tm * (isFocused ? 2.4 : 1.75) + i * 1.4);
        const sway = breath * (isFocused ? 0.065 : 0.045);
        // Natural athletic ready stance with breathing chest rise & relaxed knee flex
        u.torso.scale.set(1 + breath * 0.009, 1 + breath * 0.012, 1 + breath * 0.014);
        u.head.position.y = 3.92 + breath * 0.018;
        u.aL.rotation.x = (isFocused ? -0.1 : -0.03) + sway;
        u.aR.rotation.x = (isFocused ? -0.1 : -0.03) - sway;
        u.aL.rotation.z = -0.16;
        u.aR.rotation.z = 0.16;
        u.elbowL.rotation.x = -0.28 + sway * 0.6;
        u.elbowR.rotation.x = -0.28 - sway * 0.6;
        u.lL.rotation.z = -0.055;
        u.lR.rotation.z = 0.055;
        u.lL.rotation.x = -0.04 + breath * 0.015;
        u.lR.rotation.x = -0.04 - breath * 0.015;
        u.kneeL.rotation.x = 0.09;
        u.kneeR.rotation.x = 0.09;
        u.ankleL.rotation.x = -0.05;
        u.ankleR.rotation.x = -0.05;
        u.head.rotation.y = Math.sin(tm * 1.1 + i) * 0.14;
        u.head.rotation.x = breath * 0.02;
        const heroCustomEntry = customMixerMap.get(h);
        if (heroCustomEntry) {
          updateCustomActorMixer(heroCustomEntry, "idle", dt);
        }
        const eyeYaw = aimCam - h.rotation.y - u.head.rotation.y;
        const eyePitch = isFocused ? -0.03 + breath * 0.012 : breath * 0.015;
        stepEyeBlinkAndTrack(u, dt, eyeYaw, eyePitch, isFocused ? 0.14 : 0);
      }
    });

    const damp = 1 - Math.exp(-15 * dt);
    const fastDamp = 1 - Math.exp(-26 * dt);
    const ballAirHeight =
      ball.air > 0 && ball.air0 > 0
        ? Math.sin(Math.PI * (1 - ball.air / ball.air0)) * clamp(ball.air0 * 0.18, 4.5, 9.8)
        : 0;

    P.forEach((p, i) => {
      const m = ms[i];
      if (!m) return;
      const u = m.userData as RigUserData;
      if (state === "pens" && pen) {
        penPose(p, m, u, tm);
        return;
      }
      m.visible = show && (!(p.stun > 0) || Math.floor(tm * 14) % 2 === 0);
      if (!show) return;

      if (p.kickAnim && p.kickAnim > 0) p.kickAnim--;
      if (p.headJump && p.headJump > 0) p.headJump--;

      // Trigger realistic jumping & heading duel when an airborne cross/lob approaches head height
      if (
        state === "play" &&
        ball.air > 0 &&
        ballAirHeight > 2.0 &&
        ballAirHeight < 7.2 &&
        p.role !== "gk" &&
        !(p.headJump && p.headJump > 0) &&
        !(p.sl > 0) &&
        !(p.tk > 0)
      ) {
        const db = Math.hypot(ball.x - p.x, ball.y - p.y);
        if (db < 52) {
          p.headJump = 22;
        }
      }

      const sp = Math.hypot(p.vx, p.vy);
      const isDribbling = ballOwner === p;
      const isSprinting = sp > 4.2 && !isDribbling;
      const isRunning = sp > 0.35;

      // Velocity-matched stride phase prevents foot sliding across walk, jog, and sprint
      const strideRate = isSprinting ? 2.15 : isDribbling ? 2.4 : 1.95;
      if (isRunning) {
        u.stridePhase += sp * dt * strideRate;
      }
      const ph = u.stridePhase;
      const sinP = Math.sin(ph);
      const cosP = Math.cos(ph);
      const tgtAmp = isRunning ? clamp(sp / 4.2, 0.28, 1.2) : 0;
      const A = u.anim;
      A.strideAmp += (tgtAmp - A.strideAmp) * damp;
      const amp = A.strideAmp;

      const breath = Math.sin(tm * 2.2 + i * 1.13);
      const faceY = Math.atan2(p.dx, p.dy);
      m.rotation.y = faceY;
      if (p.sk > 0) {
        m.rotation.y += ((16 - p.sk) / 16) * Math.PI * 2;
      }

      // Compute anatomically grounded target pose
      let tgtBodyY = isRunning ? Math.abs(cosP) * (isSprinting ? 0.22 : 0.14) * amp : 0;
      if (isDribbling) tgtBodyY -= 0.12;
      let tgtBodyRX = isRunning ? clamp(sp / 10.5, 0.04, isSprinting ? 0.26 : 0.16) : 0.015;
      const turnCross = sp > 0.5 ? (p.dx * p.vy - p.dy * p.vx) / sp : 0;
      let tgtBodyRZ = clamp(turnCross * 0.22, -0.2, 0.2);

      // Base hip/knee/ankle gait cycle: forward swing = negative hipX, trailing kickback = positive kneeX
      let tgtHipL = isRunning ? sinP * amp * 0.88 : -0.02 + breath * 0.014;
      let tgtHipR = isRunning ? -sinP * amp * 0.88 : -0.02 - breath * 0.014;
      let tgtHipLZ = isRunning ? -0.02 : -0.05;
      let tgtHipRZ = isRunning ? 0.02 : 0.05;

      // Knee bends smoothly on swing-through & trailing push-off (always >= 0)
      let tgtKneeL = isRunning
        ? Math.max(0.08, (sinP > 0 ? sinP * 0.96 : -sinP * 0.34 + 0.16) * amp + (isDribbling ? 0.22 : 0))
        : 0.09 + breath * 0.01;
      let tgtKneeR = isRunning
        ? Math.max(0.08, (sinP < 0 ? -sinP * 0.96 : sinP * 0.34 + 0.16) * amp + (isDribbling ? 0.22 : 0))
        : 0.09 - breath * 0.01;

      // Ankle dorsiflexion on heel-strike / plantarflexion on toe-off
      let tgtAnkleL = isRunning ? (sinP > 0 ? 0.38 : -0.24) * amp : -0.05;
      let tgtAnkleR = isRunning ? (sinP < 0 ? 0.38 : -0.24) * amp : -0.05;

      // Dynamic bent-elbow arm pumping counter-balanced to legs
      let tgtArmL = isRunning ? -sinP * amp * 0.78 - amp * 0.12 : -0.03 + breath * 0.02;
      let tgtArmR = isRunning ? sinP * amp * 0.78 - amp * 0.12 : -0.03 - breath * 0.02;
      let tgtArmLZ = isDribbling ? -0.28 : isSprinting ? -0.2 : -0.14;
      let tgtArmRZ = isDribbling ? 0.28 : isSprinting ? 0.2 : 0.14;
      let tgtElbowL = isRunning ? -(0.48 + amp * (isSprinting ? 0.72 : 0.42)) : -0.26;
      let tgtElbowR = isRunning ? -(0.48 + amp * (isSprinting ? 0.72 : 0.42)) : -0.26;

      let tgtTorsoX = isDribbling ? 0.14 : isSprinting ? 0.09 : 0;
      let tgtTorsoY = isRunning ? -sinP * amp * (isSprinting ? 0.26 : 0.18) : breath * 0.025;
      let tgtTorsoZ = isRunning ? cosP * amp * 0.04 : breath * 0.012;

      const ballAng = Math.atan2(ball.x - p.x, ball.y - p.y);
      let headDiff = ballAng - faceY;
      while (headDiff > Math.PI) headDiff -= Math.PI * 2;
      while (headDiff < -Math.PI) headDiff += Math.PI * 2;
      let tgtHeadY = clamp(headDiff, -0.58, 0.58);
      let tgtHeadX = isDribbling ? 0.18 + Math.sin(tm * 3.8 + i) * 0.08 : isSprinting ? -0.06 : 0;

      // Standing lunge tackle
      if (p.tk > 0 && !(p.sl > 0)) {
        tgtBodyY = -0.22;
        tgtBodyRX = 0.26;
        tgtHipL = -1.18;
        tgtKneeL = 0.52;
        tgtAnkleL = 0.18;
        tgtHipR = 0.56;
        tgtKneeR = 0.45;
        tgtArmL = 0.35;
        tgtArmR = -0.75;
        tgtElbowL = -0.55;
        tgtElbowR = -0.55;
        tgtTorsoY = -0.25;
      }

      // Pass vs Power Shot articulated wind-up -> whip -> follow-through
      if (p.kickAnim && p.kickAnim > 0) {
        const dur = p.lastKickKind === "shot" ? 22 : 18;
        const pNorm = 1 - p.kickAnim / dur; // 0 -> 1
        const isShot = p.lastKickKind === "shot";
        const wind = pNorm < 0.32 ? pNorm / 0.32 : 1 - (pNorm - 0.32) / 0.68;
        const swing = Math.sin(clamp((pNorm - 0.18) / 0.78, 0, 1) * Math.PI);
        if (pNorm < 0.35) {
          // Backswing wind-up
          tgtHipR = (isShot ? 0.92 : 0.55) * wind;
          tgtKneeR = (isShot ? 1.25 : 0.72) * wind;
          tgtAnkleR = 0.35 * wind;
          tgtTorsoY = (isShot ? -0.45 : -0.22) * wind;
          tgtTorsoX = -0.1 * wind;
        } else {
          // Explosive strike & follow-through
          tgtHipR = (isShot ? -1.52 : -1.05) * swing;
          tgtKneeR = (isShot ? 0.12 : 0.28) * (1 - swing * 0.6);
          tgtAnkleR = 0.42 * swing;
          tgtTorsoY = (isShot ? 0.42 : 0.24) * swing;
          tgtBodyRX = isShot ? -0.16 * swing : 0.08 * swing;
        }
        // Planted left leg steadies body weight
        tgtHipL = -0.18;
        tgtKneeL = isShot ? 0.42 : 0.26;
        tgtAnkleL = -0.1;
        tgtArmL = -(isShot ? 1.15 : 0.72) * swing;
        tgtArmLZ = -(isShot ? 0.52 : 0.3);
        tgtArmR = (isShot ? 0.68 : 0.38) * swing;
        tgtElbowL = -0.68;
        tgtElbowR = -0.52;
      }

      // Skill move flare
      if (p.sk > 0) {
        const sf = Math.sin(((16 - p.sk) / 16) * Math.PI);
        tgtArmLZ = -0.72 * sf - 0.14;
        tgtArmRZ = 0.72 * sf + 0.14;
        tgtHipL = -0.72 * sf;
        tgtKneeL = 0.68 * sf;
        tgtBodyY = 0.22 * sf;
      }

      // Jumping & heading duel
      if (p.headJump && p.headJump > 0) {
        const jf = 1 - p.headJump / 22; // 0 -> 1
        const jumpArc = Math.sin(jf * Math.PI);
        tgtBodyY = jumpArc * 2.25;
        tgtHipL = -0.42 * jumpArc;
        tgtHipR = -0.3 * jumpArc;
        tgtKneeL = 0.92 * jumpArc;
        tgtKneeR = 0.72 * jumpArc;
        tgtAnkleL = 0.45 * jumpArc;
        tgtAnkleR = 0.45 * jumpArc;
        tgtArmL = -0.95 * jumpArc;
        tgtArmR = -0.95 * jumpArc;
        tgtArmLZ = -0.58 * jumpArc - 0.12;
        tgtArmRZ = 0.58 * jumpArc + 0.12;
        tgtElbowL = -0.95;
        tgtElbowR = -0.95;
        // Back arch on ascent, crisp forward head snap at peak
        if (jf < 0.48) {
          tgtTorsoX = -0.24 * (jf / 0.48);
          tgtHeadX = -0.28 * (jf / 0.48);
        } else {
          const snap = Math.sin(((jf - 0.48) / 0.52) * Math.PI);
          tgtTorsoX = 0.34 * snap;
          tgtHeadX = 0.42 * snap;
        }
      }

      // Throw-in ready pose
      if (p.out || (setPiece && setPiece.type === "throwin" && setPiece.taker === p)) {
        tgtArmL = -2.65;
        tgtArmR = -2.65;
        tgtElbowL = -0.78;
        tgtElbowR = -0.78;
        tgtKneeL = 0.22;
        tgtKneeR = 0.18;
      }

      // Goalkeeper dive arc
      if (p.gkDive && p.gkDive > 0) {
        const df = Math.sin((p.gkDive / 24) * Math.PI);
        tgtBodyY = df * 1.55;
        tgtBodyRZ = (p.gkDiveDir || 1) * 1.22 * df;
        tgtArmL = -2.82;
        tgtArmR = -2.82;
        tgtElbowL = -0.18;
        tgtElbowR = -0.18;
        tgtKneeL = 0.45 * df;
        tgtKneeR = 0.22 * df;
      }

      // Sliding turf tackle
      if (p.sl > 0) {
        tgtBodyY = -0.45;
        tgtBodyRX = -1.18;
        tgtHipR = 0.95;
        tgtKneeR = 0.16;
        tgtHipL = 1.08;
        tgtKneeL = 1.15;
        tgtAnkleR = 0.4;
        tgtArmL = -1.3;
        tgtArmR = -0.75;
        tgtArmLZ = -0.58;
        tgtArmRZ = 0.58;
        tgtElbowL = -0.52;
        tgtElbowR = -0.48;
      }

      // Apply smooth exponential damping to all joints (snappier for tackles/dives/kicks)
      const useFast = p.sl > 0 || p.tk > 0 || (p.gkDive && p.gkDive > 0) || (p.kickAnim && p.kickAnim > 0);
      const k = useFast ? fastDamp : damp;
      const customEntry = customMixerMap.get(m);
      if (customEntry) {
        const desiredState: "idle" | "walk" | "run" | "sprint" | "kick" | "celebrate" =
          state === "goal" && cel && cel.who === p
            ? "celebrate"
            : p.kickAnim && p.kickAnim > 0
            ? "kick"
            : sp > 4.2
            ? "sprint"
            : sp > 1.8
            ? "run"
            : sp > 0.35
            ? "walk"
            : "idle";
        updateCustomActorMixer(customEntry, desiredState, dt);
      }
      A.bodyY += (tgtBodyY - A.bodyY) * k;
      A.bodyRX += (tgtBodyRX - A.bodyRX) * k;
      A.bodyRZ += (tgtBodyRZ - A.bodyRZ) * k;
      A.torsoX += (tgtTorsoX - A.torsoX) * k;
      A.torsoY += (tgtTorsoY - A.torsoY) * k;
      A.torsoZ += (tgtTorsoZ - A.torsoZ) * k;
      A.hipL += (tgtHipL - A.hipL) * k;
      A.hipR += (tgtHipR - A.hipR) * k;
      A.hipLZ += (tgtHipLZ - A.hipLZ) * k;
      A.hipRZ += (tgtHipRZ - A.hipRZ) * k;
      A.kneeL += (tgtKneeL - A.kneeL) * k;
      A.kneeR += (tgtKneeR - A.kneeR) * k;
      A.ankleL += (tgtAnkleL - A.ankleL) * k;
      A.ankleR += (tgtAnkleR - A.ankleR) * k;
      A.armL += (tgtArmL - A.armL) * k;
      A.armR += (tgtArmR - A.armR) * k;
      A.armLZ += (tgtArmLZ - A.armLZ) * k;
      A.armRZ += (tgtArmRZ - A.armRZ) * k;
      A.elbowL += (tgtElbowL - A.elbowL) * k;
      A.elbowR += (tgtElbowR - A.elbowR) * k;
      A.headX += (tgtHeadX - A.headX) * damp;
      A.headY += (tgtHeadY - A.headY) * damp;

      m.position.set((p.x - W / 2) * S, A.bodyY, (p.y - GY) * S);
      m.rotation.x = A.bodyRX;
      m.rotation.z = A.bodyRZ;

      // Subtle breathing & fabric hem sway on torso + shorts
      u.torso.scale.set(1 + breath * 0.008, 1 + breath * 0.01 + amp * 0.012, 1 + breath * 0.012);
      u.torso.rotation.set(A.torsoX, A.torsoY, A.torsoZ);
      u.shortsHem.rotation.z = isRunning ? cosP * amp * 0.045 : 0;
      u.shortsHem.rotation.x = isRunning ? Math.abs(sinP) * amp * 0.035 : 0;

      u.lL.rotation.set(A.hipL, 0, A.hipLZ);
      u.lR.rotation.set(A.hipR, 0, A.hipRZ);
      u.kneeL.rotation.x = A.kneeL;
      u.kneeR.rotation.x = A.kneeR;
      u.ankleL.rotation.x = A.ankleL;
      u.ankleR.rotation.x = A.ankleR;

      u.aL.rotation.set(A.armL, 0, A.armLZ);
      u.aR.rotation.set(A.armR, 0, A.armRZ);
      u.elbowL.rotation.x = A.elbowL;
      u.elbowR.rotation.x = A.elbowR;

      u.head.position.y = 3.92 + breath * 0.016;
      u.head.rotation.set(A.headX, A.headY, 0);

      const actionSquint =
        isSprinting || (p.kickAnim && p.kickAnim > 0) || (p.headJump && p.headJump > 0) || p.tk > 0 || p.sl > 0
          ? 0.25
          : 0;
      const eyeBallPitch = ballAirHeight > 1.8 ? clamp(-ballAirHeight * 0.018, -0.1, 0) : isDribbling ? 0.07 : 0;
      stepEyeBlinkAndTrack(u, dt, (headDiff - A.headY) * 0.65, eyeBallPitch, actionSquint);

      if (p.cel) celPose(p, m, u, tm);
    });

    rings.forEach((r, i) => {
      const c = C[i];
      r.visible =
        !!c &&
        !!c.p &&
        show &&
        state !== "startcut" &&
        state !== "halftime" &&
        state !== "end" &&
        state !== "goal" &&
        state !== "pens";
      const cur = headCursors[i];
      cur.visible = r.visible;
      if (r.visible && c?.p) {
        const pIdx = P.indexOf(c.p);
        const pRig = pIdx >= 0 ? (ms[pIdx]?.userData as RigUserData | undefined) : undefined;
        const hMul = pRig?.bodyScaleY ?? 1;
        const px = (c.p.x - W / 2) * S;
        const pz = (c.p.y - GY) * S;
        r.position.set(px, 0.04, pz);
        r.rotation.y = Math.atan2(c.p.dx, c.p.dy);
        const markerScale = cameraMode === "classic" ? 1.48 : cameraMode === "wide" ? 1.2 : 1.0;
        cur.scale.setScalar(markerScale);
        cur.position.set(px, 4.95 * hMul + Math.sin(tm * 5.2) * 0.14, pz);
        cur.rotation.set(Math.PI, tm * 1.4, 0);
      }
    });

    // Subtle hollow grey switch indicator on nearest alternative Home teammate
    const p1 = C[0]?.p;
    if (show && state === "play" && p1) {
      let bestAlt: Player | null = null;
      let bestD = Infinity;
      for (const cand of P) {
        if (cand.team === 0 && cand.role !== "gk" && cand !== p1) {
          const d = Math.hypot(cand.x - ball.x, cand.y - ball.y);
          if (d < bestD) {
            bestD = d;
            bestAlt = cand;
          }
        }
      }
      nextSwitchCursor.visible = !!bestAlt;
      if (bestAlt) {
        const altIdx = P.indexOf(bestAlt);
        const altRig = altIdx >= 0 ? (ms[altIdx]?.userData as RigUserData | undefined) : undefined;
        const hMul = altRig?.bodyScaleY ?? 1;
        nextSwitchCursor.position.set(
          (bestAlt.x - W / 2) * S,
          4.62 * hMul,
          (bestAlt.y - GY) * S
        );
        nextSwitchCursor.quaternion.copy(cam.quaternion);
      }
    } else {
      nextSwitchCursor.visible = false;
    }

    // Show & rotate sculpted 3D Golden Championship Trophy during Intro & Menu
    stadiumEnv.trophy.visible = !show;
    if (!show) {
      stadiumEnv.trophyCup.rotation.y = tm * 0.55;
      stadiumEnv.trophyCup.position.y = 2.15 + Math.sin(tm * 2.0) * 0.08;
    }

    // Ripple 3D goal nets when a goal is scored
    for (let gi = 0; gi < 2; gi++) {
      if (netRipple[gi] > 0.01) {
        const net = goalNets[gi === 0 ? 1 : 0];
        if (net) {
          const dir = gi === 0 ? 1 : -1;
          const wave = Math.sin(tm * 28) * netRipple[gi];
          net.position.x = dir * (M * S + Math.abs(wave) * 1.15);
          net.scale.z = 1 + netRipple[gi] * 0.04;
        }
        netRipple[gi] *= 0.96;
      } else if (goalNets[gi === 0 ? 1 : 0]) {
        const net = goalNets[gi === 0 ? 1 : 0];
        const dir = gi === 0 ? 1 : -1;
        net.position.x = dir * M * S;
        net.scale.z = 1;
      }
    }

    stadiumEnv.flags.forEach((flag, idx) => {
      flag.rotation.y = Math.sin(tm * 4.5 + idx * 1.4) * 0.28;
    });

    crowdAnim(tm);
    coachAnim(tm);
    penFx();

    // Update 3D grass dust & goal confetti InstancedMesh particles
    let anyPart = false;
    for (let i = 0; i < PART_COUNT; i++) {
      const pt = particles[i];
      if (pt.life > 0) {
        anyPart = true;
        pt.life--;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.z += pt.vz;
        pt.vy -= pt.grav;
        if (pt.y < 0.08) {
          pt.y = 0.08;
          pt.vy *= -0.35;
          pt.vx *= 0.72;
          pt.vz *= 0.72;
        }
        pt.rx += 0.14;
        pt.ry += 0.18;
        const scF = (pt.life / pt.maxLife) * pt.scale;
        dm.position.set(pt.x, pt.y, pt.z);
        dm.rotation.set(pt.rx, pt.ry, 0);
        dm.scale.setScalar(Math.max(0.01, scF));
        dm.updateMatrix();
        partMesh.setMatrixAt(i, dm.matrix);
      } else {
        dm.position.set(0, -50, 0);
        dm.scale.setScalar(0.01);
        dm.updateMatrix();
        partMesh.setMatrixAt(i, dm.matrix);
      }
    }
    if (anyPart) partMesh.instanceMatrix.needsUpdate = true;

    const bx =
      setPiece && setPiece.type === "throwin"
        ? (setPiece.taker.x - W / 2) * S
        : (ball.x - W / 2) * S;
    const bz =
      setPiece && setPiece.type === "throwin"
        ? (setPiece.taker.y - GY) * S
        : (ball.y - GY) * S;
    const arcPeak = clamp(ball.air0 * 0.18, 4.5, 9.8);
    const airY =
      ball.air > 0 ? Math.sin(Math.PI * (1 - ball.air / ball.air0)) * arcPeak : ballBounceY;
    const by = setPiece && setPiece.type === "throwin" ? 3.95 : 0.84 + airY;

    bm.visible = bs.visible = show;
    ballMat.color.setHex(ball.fire > 0 ? 0xff9f43 : 0xffffff);
    ballMat.emissive.setHex(ball.fire > 0 ? 0xff3b00 : 0);
    ballMat.emissiveIntensity = ball.fire > 0 ? 0.9 : 0;
    bm.position.set(bx, by, bz);
    bm.rotation.x += ball.vy * 0.1;
    bm.rotation.z -= ball.vx * 0.1;
    bs.position.x = bx;
    bs.position.z = bz;
    const shScale = clamp(1 - airY * 0.055, 0.48, 1.05);
    bs.scale.setScalar(shScale);

    // 3D airborne landing indicator & pass target ring
    airRing.visible = show && state === "play" && ball.air > 0 && !setPiece;
    if (airRing.visible) {
      airRing.position.set(bx, 0.06, bz);
      airRing.scale.setScalar(0.85 + Math.sin(tm * 12) * 0.16);
    }
    passRing.visible = show && state === "play" && !!passTarget && !setPiece;
    if (passRing.visible && passTarget) {
      passRing.position.set((passTarget.x - W / 2) * S, 0.06, (passTarget.y - GY) * S);
      passRing.scale.setScalar(0.9 + Math.sin(tm * 10) * 0.12);
    }

    // 3D Parabolic Trajectory Arc during Set Pieces & Penalties
    if (state === "play" && setPiece) {
      arcMesh.visible = true;
      const sx0 = bx;
      const sy0 = by;
      const sz0 = bz;
      let tx = sx0;
      let tz = sz0;
      let hPeak = 4.2;
      if (setPiece.type === "corner") {
        tx = ((setPiece.sideX === -1 ? PEN_SPOT_DIST : W - PEN_SPOT_DIST) - W / 2) * S;
        tz = 0;
        hPeak = 8.4;
      } else if (setPiece.type === "goalkick") {
        const dir = setPiece.team ? -1 : 1;
        tx = clamp(sx0 + dir * 64, -W * S * 0.45, W * S * 0.45);
        tz = clamp(sz0 * 0.25, -40, 40);
        hPeak = 9.2;
      } else {
        tx = sx0 + setPiece.taker.dx * 22;
        tz = sz0 + setPiece.taker.dy * 22;
        hPeak = 3.2;
      }
      for (let i = 0; i < ARC_COUNT; i++) {
        const u = (i + 1) / ARC_COUNT;
        const ax = sx0 + (tx - sx0) * u;
        const az = sz0 + (tz - sz0) * u;
        const curve = setPiece.type === "corner" ? Math.sin(Math.PI * u) * -setPiece.sideX * 5.2 : 0;
        const ay = sy0 * (1 - u) + 0.5 * u + Math.sin(Math.PI * u) * hPeak;
        dm.position.set(ax + curve * 0.4, ay, az);
        dm.rotation.set(0, 0, 0);
        dm.scale.setScalar(0.75 + Math.sin(tm * 8 - i * 0.5) * 0.22);
        dm.updateMatrix();
        arcMesh.setMatrixAt(i, dm.matrix);
      }
      arcMesh.instanceMatrix.needsUpdate = true;
    } else if (state === "pens" && pen && pen.ph === "aim" && penSI() >= 0) {
      arcMesh.visible = true;
      const sx0 = (PSPOT - W / 2) * S;
      const gx = (W - W / 2) * S;
      const tz = pen.ax * GH * S;
      const ty = 0.8 + pen.ay * 5;
      for (let i = 0; i < ARC_COUNT; i++) {
        const u = (i + 1) / ARC_COUNT;
        dm.position.set(
          sx0 + (gx - sx0) * u,
          0.84 + (ty - 0.84) * u + Math.sin(Math.PI * u) * 1.4,
          tz * u
        );
        dm.rotation.set(0, 0, 0);
        dm.scale.setScalar(0.62 + (1 - u) * 0.25);
        dm.updateMatrix();
        arcMesh.setMatrixAt(i, dm.matrix);
      }
      arcMesh.instanceMatrix.needsUpdate = true;
    } else {
      arcMesh.visible = false;
    }

    if (show && ball.fire > 0 && state === "play") {
      const node = fireTrail[fireTrailHead];
      fireTrailHead = (fireTrailHead + 1) % fireTrail.length;
      node.x = bx;
      node.y = by;
      node.z = bz;
      node.life = 1;
    }
    for (const ft of fireTrail) {
      if (ft.life > 0.04) {
        ft.m.visible = show && state === "play";
        ft.m.position.set(ft.x, ft.y, ft.z);
        ft.m.scale.setScalar(ft.life * 1.25);
        ft.life *= 0.84;
      } else {
        ft.m.visible = false;
        ft.life = 0;
      }
    }

    if (state === "pens" && pen) {
      bm.position.set(pen.bx, pen.by, pen.bz);
      bs.position.x = pen.bx;
      bs.position.z = pen.bz;
    }

    const baseFov =
      cam.aspect < 1.35
        ? Math.min(76, 42 * (1.45 / Math.max(0.55, cam.aspect)))
        : 42;
    let desiredFov = baseFov;

    if (state === "intro") {
      const t = Math.min(1, introT / 360);
      const k = t * t * (3 - 2 * t);
      cam.position.set(
        -95 * (1 - k) + Math.sin(k * Math.PI) * 18,
        66 * (1 - k) + 5.6 * k,
        118 * (1 - k) + 15.2 * k
      );
      camLook.set(0, 4.3 * k, -10 * (1 - k) - 1.2 * k);
      cam.lookAt(camLook);
    } else if (state === "menu") {
      if (menuCamFocus) {
        const hero = heroes[focusedHeroIdx];
        const hx = hero.position.x;
        const hz = hero.position.z;
        // Full-body PES 2013 Edit/Replay stance framing (head-to-toe like Montolivo/Traoré/El Shaarawy)
        camTargetPos.set(hx + Math.sin(tm * 0.38) * 0.65, 3.85, hz + 10.6);
        camTargetLook.set(hx, 3.4, hz);
        cam.position.lerp(camTargetPos, 0.12);
        camLook.lerp(camTargetLook, 0.12);
      } else {
        camTargetPos.set(Math.sin(tm * 0.28) * 3.8, 5.2 + Math.sin(tm * 0.4) * 0.3, 18.2);
        camTargetLook.set(0, 3.35, -1.2);
        cam.position.lerp(camTargetPos, 0.07);
        camLook.lerp(camTargetLook, 0.07);
      }
      cam.lookAt(camLook);
    } else if (state === "startcut") {
      // Match-Start Cutscene:
      // 0.0 -> 0.45: Grand aerial stadium flyover showing the whole pitch & roof from above
      // 0.45 -> 0.75: Smooth diagonal descent over the lined-up players toward center spot
      // 0.75 -> 1.00: Dramatic low-angle turf-level shot right beside the ball, chalk line & 3D grass blades
      const progress = clamp((CUT_START_DUR - cutT) / CUT_START_DUR, 0, 1);
      if (progress < 0.45) {
        const u = progress / 0.45;
        const e = u * u * (3 - 2 * u);
        cam.position.set(
          -98 + e * 140,
          78 - e * 26,
          114 - e * 22
        );
        camLook.set(-14 + e * 14, 2, -6 + e * 6);
        desiredFov = baseFov + 8 - e * 3;
      } else if (progress < 0.75) {
        const u = (progress - 0.45) / 0.3;
        const e = u * u * (3 - 2 * u);
        cam.position.set(
          38 - e * 31.5,
          48 - e * 43.2,
          80 - e * 69.5
        );
        camLook.set(0, 2 - e * 0.9, 0);
        desiredFov = baseFov + 5 - e * 6;
      } else {
        const u = (progress - 0.75) / 0.25;
        const e = u * u * (3 - 2 * u);
        cam.position.set(
          6.5 - e * 2.2,
          1.45 + e * 0.55,
          10.5 - e * 4.2
        );
        camLook.set(0, 0.78 + e * 0.35, 0);
        desiredFov = baseFov - 6;
      }
      cam.lookAt(camLook);
    } else if (state === "halftime") {
      // Halftime Cutscene: smooth sweeping sideline orbit + rising stadium pullback
      const progress = clamp((CUT_HALF_DUR - cutT) / CUT_HALF_DUR, 0, 1);
      if (progress < 0.55) {
        const u = progress / 0.55;
        const e = u * u * (3 - 2 * u);
        const ang = -0.8 + e * 1.45;
        cam.position.set(Math.sin(ang) * 44, 9.5 - e * 2.8, Math.cos(ang) * 38);
        camLook.set(0, 2.5, -10 * (1 - e) - 18 * e);
        desiredFov = baseFov + 1;
      } else {
        const u = (progress - 0.55) / 0.45;
        const e = u * u * (3 - 2 * u);
        cam.position.set(27 - e * 15, 6.7 + e * 36, 29 + e * 48);
        camLook.set(0, 2.5 - e * 2, -18 + e * 16);
        desiredFov = baseFov + 1 + e * 7;
      }
      cam.lookAt(camLook);
    } else if (state === "pens" && pen) {
      const sx0 = (PSPOT - W / 2) * S;
      const k = pen.ph === "intro" ? Math.min(1, pen.t / 90) : 1;
      const e = k * k * (3 - 2 * k);
      cam.position.set(sx0 - 60 + 30 * e, 30 - 21 * e, 40 - 31 * e);
      camLook.set((W - W / 2) * S, 2.5 * e, 0);
      cam.lookAt(camLook);
    } else if ((state === "pause" || state === "end") && P.length > 0) {
      const outfield = P.filter((q) => q.role !== "gk");
      const focusP =
        mi === 0 && C[0]?.p
          ? C[0].p
          : outfield[(mi * 5 + menuFocusSeed) % outfield.length] || P[0];
      const sx = (focusP.x - W / 2) * S;
      const sz = (focusP.y - GY) * S;
      const fl = Math.hypot(focusP.dx, focusP.dy) || 1;
      const fx = focusP.dx / fl;
      const fz = focusP.dy / fl;
      const sway = Math.sin(tm * 0.5) * 0.85;
      camTargetPos.set(sx + fx * 5.2 - fz * sway, 3.65, sz + fz * 5.2 + fx * sway);
      camTargetLook.set(sx, 2.95, sz);
      cam.position.lerp(camTargetPos, 0.1);
      camLook.lerp(camTargetLook, 0.1);
      cam.lookAt(camLook);
    } else {
      cx += (bx * 0.88 - cx) * 0.08;
      cz += (bz * 0.54 - cz) * 0.075;
      const boxZoom = clamp(1 - Math.min(ball.x, W - ball.x) / 740, 0, 1);
      const shotBoost = ball.fire > 0 ? 1 : 0;
      const attSide = ball.x > W / 2 ? 1 : -1;

      // Dynamic Broadcast Stadium Camera: elevated sideline view that smoothly zooms & angles inside the box
      let px = cx + attSide * boxZoom * 9.5;
      let py = 54 - boxZoom * 10.5;
      let pz = 132 + cz * 0.66 - boxZoom * 16;
      let lx = cx + clamp(ball.vx * 1.35, -18, 18) + attSide * boxZoom * 6.0;
      let ly = 0.6 + boxZoom * 0.8;
      let lz = cz * 0.72 - 4.8;
      desiredFov =
        baseFov +
        (cameraMode === "dynamic" ? 2.5 - boxZoom * 3.0 + shotBoost * 4.5 : 0);

      if (cameraMode === "classic") {
        // Classic elevated overhead broadcast camera framing the expanded full pitch with smooth ball tracking
        const targetX = clamp(cx * 0.28, -32, 32);
        const targetZ = clamp(cz * 0.22, -16, 16);
        px = targetX;
        py = 134;
        pz = 160 + targetZ;
        lx = targetX * 0.45;
        ly = 0;
        lz = targetZ * 0.3;
        desiredFov = baseFov + 4;
      } else if (cameraMode === "wide") {
        // Elevated broadcast camera revealing the full expanded pitch with gentle ball tracking
        px = cx * 0.52;
        py = 104 - boxZoom * 5;
        pz = 212 + cz * 0.45;
        lx = cx * 0.42;
        ly = 0;
        lz = cz * 0.36;
      } else if (cameraMode === "chase" && state === "play" && !setPiece) {
        const focusP = C[0]?.p || ballOwner;
        if (focusP) {
          const sx = (focusP.x - W / 2) * S;
          const sz = (focusP.y - GY) * S;
          const goalX = (focusP.team ? 0 : W) - W / 2;
          const aimX = (goalX * S - sx);
          const aimZ = -sz * 0.65;
          const l = Math.hypot(aimX, aimZ) || 1;
          const ux = aimX / l;
          const uz = aimZ / l;
          px = sx - ux * 26;
          py = 11.8;
          pz = sz - uz * 26 + 4;
          lx = sx * 0.35 + bx * 0.65 + ux * 16;
          ly = 2.4;
          lz = sz * 0.35 + bz * 0.65;
          desiredFov = baseFov + 10;
        }
      }

      // Automatic Cinematic 3D Set-Piece Cameras
      if (state === "play" && setPiece) {
        if (setPiece.type === "corner") {
          const fx = bx;
          const fz = bz;
          px = fx + setPiece.sideX * 19;
          py = 10.5;
          pz = fz + setPiece.sideY * 18;
          lx = ((setPiece.sideX === -1 ? PEN_SPOT_DIST : W - PEN_SPOT_DIST) - W / 2) * S;
          ly = 2.2;
          lz = 0;
          desiredFov = baseFov + 8;
        } else if (setPiece.type === "goalkick") {
          const dir = setPiece.team ? -1 : 1;
          px = bx - dir * 18;
          py = 9.2;
          pz = bz * 0.6;
          lx = bx + dir * 48;
          ly = 2.2;
          lz = 0;
          desiredFov = baseFov + 9;
        } else {
          // Throw-in angled touchline close-up
          px = bx + (setPiece.team ? 14 : -14);
          py = 14.5;
          pz = bz + setPiece.sideY * 22;
          lx = bx;
          ly = 2.4;
          lz = bz - setPiece.sideY * 14;
        }
      }

      if (state === "count" && C[0]?.p) {
        const focusP = C[0].p;
        const sx = (focusP.x - W / 2) * S;
        const sz = (focusP.y - GY) * S;
        const fl = Math.hypot(focusP.dx, focusP.dy) || 1;
        const fx = focusP.dx / fl;
        const fz = focusP.dy / fl;
        const pull = clamp((90 - cdT) / 90, 0, 1);
        const e = pull * pull * (3 - 2 * pull);
        const cpx = sx + fx * 5.4 - fz * 1.1;
        const cpy = 3.8;
        const cpz = sz + fz * 5.4 + fx * 1.1;
        px = cpx + (px - cpx) * e;
        py = cpy + (py - cpy) * e;
        pz = cpz + (pz - cpz) * e;
        lx = sx + (lx - sx) * e;
        ly = 3.0 * (1 - e);
        lz = sz * (1 - e);
        camTargetPos.set(px, py, pz);
        camTargetLook.set(lx, ly, lz);
        cam.position.lerp(camTargetPos, 0.14);
        camLook.lerp(camTargetLook, 0.14);
        cam.lookAt(camLook);
      } else {
        if (state === "goal" && cel) {
          const T = GT - stT;
          const bl = clamp((T - 25) / 40, 0, 1);
          const w = cel.who;
          const sx = (w.x - W / 2) * S;
          const sz = (w.y - GY) * S;
          const a = Math.sin(T * 0.025) * 1.4;
          px += (sx + Math.sin(a) * 13 - px) * bl;
          py += (5.8 - py) * bl;
          pz += (sz + Math.cos(a) * 14 - pz) * bl;
          lx += (sx - lx) * bl;
          ly = 2.4 * bl;
          lz = sz * bl;
        }
        if (camShake > 0.01) {
          px += (Math.random() - 0.5) * camShake * 1.6;
          py += (Math.random() - 0.5) * camShake * 1.1;
          camShake *= 0.85;
        } else {
          camShake = 0;
        }
        camTargetPos.set(px, py, pz);
        camTargetLook.set(lx, ly, lz);
        const lerpRate =
          state === "goal"
            ? 0.1
            : cameraMode === "classic"
            ? 0.075
            : cameraMode === "chase"
            ? 0.11
            : 0.095;
        cam.position.lerp(camTargetPos, lerpRate);
        camLook.lerp(camTargetLook, lerpRate);
        cam.lookAt(camLook);
      }
    }

    if (Math.abs(desiredFov - lastCamFov) > 0.15) {
      lastCamFov += (desiredFov - lastCamFov) * 0.08;
      cam.fov = lastCamFov;
      cam.updateProjectionMatrix();
    }
    renderer.render(sc, cam);
  }

  const rd = elements.radar;
  const rx = rd.getContext("2d")!;
  rd.width = 220;
  rd.height = 132;

  function drawRadar() {
    const live =
      state === "play" || state === "goal" || state === "count" || state === "pause";
    rd.style.display = live ? "block" : "none";
    if (!live) return;
    const k = 220 / (W + 2 * M);
    const ky = 132 / H;
    const ox = M * k;
    const sx = (x: number) => ox + x * k;
    const sy = (y: number) => y * ky;
    rx.clearRect(0, 0, 220, 132);
    rx.fillStyle = "rgba(22, 48, 22, 0.42)";
    rx.fillRect(ox, 1, W * k, 130);
    rx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    rx.lineWidth = 1;
    rx.strokeRect(ox, 1, W * k, 130);
    // Halfway line & center circle
    rx.beginPath();
    rx.moveTo(110, 1);
    rx.lineTo(110, 131);
    rx.stroke();
    rx.beginPath();
    rx.arc(110, 66, CENTER_R * ky, 0, Math.PI * 2);
    rx.stroke();
    // Penalty boxes & 6-yard goal boxes
    rx.strokeRect(ox, sy(GY - PEN_BOX_HALF_H), PEN_BOX_W * k, PEN_BOX_HALF_H * 2 * ky);
    rx.strokeRect(ox + (W - PEN_BOX_W) * k, sy(GY - PEN_BOX_HALF_H), PEN_BOX_W * k, PEN_BOX_HALF_H * 2 * ky);
    rx.strokeRect(ox, sy(GY - GOAL_BOX_HALF_H), GOAL_BOX_W * k, GOAL_BOX_HALF_H * 2 * ky);
    rx.strokeRect(ox + (W - GOAL_BOX_W) * k, sy(GY - GOAL_BOX_HALF_H), GOAL_BOX_W * k, GOAL_BOX_HALF_H * 2 * ky);
    for (const p of P) {
      const h = C[p.team]?.p === p;
      rx.fillStyle = h ? "#1cf2ff" : p.team ? "#ef4444" : "#3b82f6";
      rx.beginPath();
      rx.arc(sx(p.x), sy(p.y), h ? 3.8 : 2.8, 0, 7);
      rx.fill();
      rx.strokeStyle = "rgba(255,255,255,0.85)";
      rx.lineWidth = 0.8;
      rx.stroke();
    }
    rx.fillStyle = "#ffd23f";
    rx.beginPath();
    rx.arc(sx(ball.x), sy(ball.y), 2.5, 0, 7);
    rx.fill();
  }

  let banS = "";
  let hintS = "";
  let pkS = "";

  const setBan = (h: string) => {
    if (h !== banS) {
      elements.ban.innerHTML = h;
      banS = h;
    }
  };
  const setHint = (h: string) => {
    if (h !== hintS) {
      elements.hint.textContent = h;
      elements.hint.style.display = h ? "block" : "none";
      hintS = h;
    }
  };
  const setScore = (el: HTMLElement, v: number) => {
    if (el.textContent !== String(v)) {
      el.textContent = String(v);
      el.classList.remove("fl");
      void el.offsetWidth;
      el.classList.add("fl");
    }
  };

  function hudUpdate() {
    const pp = !!pen && (state === "pens" || state === "end");
    const live =
      state === "play" ||
      state === "goal" ||
      state === "halftime" ||
      state === "count" ||
      state === "pause" ||
      state === "end" ||
      state === "pens";
    elements.sbw.classList.toggle("off", !live);

    if (live) {
      setScore(elements.s0, score[0]);
      setScore(elements.s1, score[1]);
      const gs = Math.min(5400, Math.floor((clock / matchLen) * 5400));
      const mm = Math.floor(gs / 60);
      const ss = gs % 60;
      elements.clk.textContent = mm + ":" + (ss < 10 ? "0" : "") + ss;
      elements.ttl.textContent = pp
        ? "PRO FOOTBALL · ركلات الترجيح"
        : state === "halftime"
        ? "PRO FOOTBALL · استراحة ما بين الشوطين"
        : "PRO FOOTBALL · " + (clock < matchLen / 2 ? "الشوط الأول" : "الشوط الثاني");
      elements.pe0.textContent = pp && pen ? "(" + pen.sc[0] + ")" : "";
      elements.pe1.textContent = pp && pen ? "(" + pen.sc[1] + ")" : "";

      const bars = [
        { br: elements.br0, pw: elements.pw0, tu: elements.tu0 },
        { br: elements.br1, pw: elements.pw1, tu: elements.tu1 },
      ];
      for (let i = 0; i < 2; i++) {
        const c = C[i];
        const b = bars[i];
        b.br.classList.toggle("pz", state === "pens");
        if (state === "pens" && pen) {
          b.br.style.visibility = i === pen.s && penSI() >= 0 ? "visible" : "hidden";
          b.pw.style.width =
            (pen.charging && i === pen.s
              ? (Math.min(pen.charge, 1.45) / 1.45) * 100
              : 0) + "%";
          b.tu.style.width = "0%";
        } else {
          b.br.style.visibility = c ? "visible" : "hidden";
          if (c) {
            b.pw.style.width = (c.charging ? Math.min(c.charge, 1) * 100 : 0) + "%";
            b.tu.style.width = Math.round(c.tur * 100) + "%";
          }
        }
      }

      elements.pk.style.display = pp ? "flex" : "none";
      if (pp && pen) {
        let h = "";
        for (let t = 0; t < 2; t++) {
          const r = pen.res[t];
          const n = Math.max(
            5,
            r.length + (state === "pens" && pen.n[t] === r.length ? 1 : 0)
          );
          h += '<div class="pr ' + (t ? "r" : "b") + '">';
          for (let i = 0; i < n; i++) {
            h +=
              "<span" +
              (i < r.length ? ' class="' + (r[i] ? "g" : "m") + '"' : "") +
              "></span>";
          }
          h += "</div>";
        }
        if (h !== pkS) {
          elements.pk.innerHTML = h;
          pkS = h;
        }
      }
    }

    if (state === "intro") {
      setBan(
        introT > 90
          ? "eFootball 2027<small>تطوير: محمد لكناوي</small><small>اضغط أي زر للتخطي</small>"
          : ""
      );
    } else if (state === "startcut") {
      const skipTxt = CUT_START_DUR - cutT > 40 ? "<small>اضغط للتخطي</small>" : "";
      setBan(
        cutT > 110
          ? `Emirates Stadium<small>مباراة 11 ضد 11</small>${skipTxt}`
          : ""
      );
    } else if (state === "halftime") {
      const homeNm = elements.n0.textContent || "YOU";
      const awayNm = elements.n1.textContent || "CPU";
      const skipTxt =
        CUT_HALF_DUR - cutT > 45 ? "<small>اضغط للتخطي وبدء الشوط الثاني</small>" : "";
      setBan(`نهاية الشوط الأول<small>${homeNm} ${score[0]} - ${score[1]} ${awayNm}</small>${skipTxt}`);
    } else if (state === "goal") {
      setBan(last + (GT - stT > 90 ? "<small>اضغط للتخطي</small>" : ""));
    } else if (state === "count") {
      setBan(cdT > 0 ? String(Math.ceil(cdT / 60)) : "");
    } else if (state === "pens" && pen) {
      setBan(
        pen.ph === "intro" ? "ركلات الترجيح" : pen.ph === "res" && pen.t > 8 ? last : ""
      );
    } else if (state === "play" && setPiece && setPiece.t < 95) {
      const whoTeam =
        mode === 2
          ? setPiece.team === 0
            ? "اللاعب 1"
            : "اللاعب 2"
          : setPiece.team === 0
          ? "لصالحك"
          : "للخصم";
      const label =
        setPiece.type === "corner"
          ? "ركلة ركنية!"
          : setPiece.type === "throwin"
          ? "رمية تماس"
          : "ضربة مرمى";
      setBan(`${label}<small>${whoTeam}</small>`);
    } else {
      setBan("");
    }

    const spHint =
      state === "play" && setPiece && C[setPiece.team]
        ? setPiece.type === "corner"
          ? "ركنية: اضغط عرضية / تسديد لرفع الكرة أو تمرير للعب قصير"
          : setPiece.type === "throwin"
          ? "رمية تماس: وجّه العصا واضغط تمرير للتنفيذ"
          : "ضربة مرمى: اضغط تمرير للعب قصير أو عرضية / تسديد للتشتيت"
        : "";
    setHint(penHint() || spHint);
    elements.pad.textContent = padN ? "🎮".repeat(Math.min(padN, 2)) : "";
    const L = mute ? "🔇" : AC && AC.state === "running" ? "🔊" : "🔈 فعّل الصوت";
    if (elements.snd.textContent !== L) elements.snd.textContent = L;
  }

  setup();
  let lastEmittedHasBall: boolean | null = null;
  let lastEmittedPlayerKey = "";
  let acc = 0;
  let lt = performance.now();
  let fpsFrames = 0;
  let fpsLastT = performance.now();

  const loop = (t: number) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(loop);
    try {
      fpsFrames++;
      if (t - fpsLastT >= 500) {
        const measuredFps = Math.round((fpsFrames * 1000) / (t - fpsLastT));
        fpsFrames = 0;
        fpsLastT = t;
        onFpsUpdate?.(measuredFps);
      }
      pollPads();
      acc += Math.min(100, t - lt);
      lt = t;
      while (acc >= 16.667) {
        step();
        acc -= 16.667;
      }
      if (lastEmittedState !== state) {
        lastEmittedState = state;
        onStateChange?.(state);
      }
      const nextHasBall = !!(C[0] && hasBall(C[0]));
      if (lastEmittedHasBall !== nextHasBall) {
        lastEmittedHasBall = nextHasBall;
        onTouchContextChange?.(nextHasBall);
      }
      const activeP = C[0]?.p || (state === "goal" && cel ? cel.who : null);
      const nextPlayerKey = activeP ? `${activeP.team}_${activeP.num}_${activeP.name}` : "";
      if (lastEmittedPlayerKey !== nextPlayerKey) {
        lastEmittedPlayerKey = nextPlayerKey;
        onActivePlayerChange?.(
          activeP ? { name: activeP.name, num: activeP.num, team: activeP.team } : null
        );
      }
      render3d(t / 1000);
      drawRadar();
      hudUpdate();
      audioTick();
    } catch (e) {
      console.error(e);
    }
  };
  rafId = requestAnimationFrame(loop);

  const CAM_ORDER: CameraMode[] = ["dynamic", "classic", "chase", "wide"];
  function setCameraMode(next: CameraMode) {
    cameraMode = next;
    onCameraModeChange?.(cameraMode);
  }
  function cycleCamera(): CameraMode {
    const next = CAM_ORDER[(CAM_ORDER.indexOf(cameraMode) + 1) % CAM_ORDER.length];
    setCameraMode(next);
    return next;
  }

  /* ---------- Custom 3D Assets (GLB/GLTF/FBX/PNG/JPG) ---------- */
  const customTextures = new Map<TextureTarget, THREE.Texture>();
  const customFaceMatMap = new Map<0 | 1, THREE.MeshPhysicalMaterial>();
  const customPlayerTemplates: Partial<
    Record<PlayerModelSlot, { root: THREE.Group; animations: THREE.AnimationClip[] }>
  > = {};
  let customAnimClips: THREE.AnimationClip[] = [];
  let overrideAnimClipName: string | null = null;

  interface CustomMixerEntry {
    mixer: THREE.AnimationMixer;
    root: THREE.Group;
    clips: THREE.AnimationClip[];
    actions: Map<string, THREE.AnimationAction>;
    activeAction: THREE.AnimationAction | null;
    activeState: string;
  }
  const customMixerMap = new Map<THREE.Group, CustomMixerEntry>();

  function getActionForClip(entry: CustomMixerEntry, clip: THREE.AnimationClip) {
    let act = entry.actions.get(clip.name);
    if (!act) {
      act = entry.mixer.clipAction(clip);
      entry.actions.set(clip.name, act);
    }
    return act;
  }

  function updateCustomActorMixer(
    entry: CustomMixerEntry,
    desiredState: "idle" | "walk" | "run" | "sprint" | "kick" | "celebrate",
    dt: number
  ) {
    const allClips = customAnimClips.length
      ? [...customAnimClips, ...entry.clips]
      : entry.clips;
    if (!allClips.length) return;
    let targetClip: THREE.AnimationClip | null = null;
    if (overrideAnimClipName) {
      targetClip = allClips.find((c) => c.name === overrideAnimClipName) ?? null;
    }
    if (!targetClip) {
      targetClip = matchClipForState(allClips, desiredState);
    }
    if (targetClip) {
      const stateKey = overrideAnimClipName ? `ovr:${targetClip.name}` : desiredState;
      if (entry.activeState !== stateKey) {
        const nextAct = getActionForClip(entry, targetClip);
        nextAct.reset().setEffectiveWeight(1).fadeIn(0.18).play();
        if (entry.activeAction && entry.activeAction !== nextAct) {
          entry.activeAction.fadeOut(0.18);
        }
        entry.activeAction = nextAct;
        entry.activeState = stateKey;
      }
    }
    entry.mixer.update(dt);
  }

  function clearCustomModelFromGroup(g: THREE.Group) {
    const entry = customMixerMap.get(g);
    if (entry) {
      entry.mixer.stopAllAction();
      entry.mixer.uncacheRoot(entry.root);
      customMixerMap.delete(g);
    }
    const toRemove = g.children.filter((c) => c.userData.__customModel);
    for (const c of toRemove) {
      g.remove(c);
    }
    for (const child of g.children) {
      if (child.userData.__hiddenByCustomModel) {
        child.visible = true;
        delete child.userData.__hiddenByCustomModel;
      }
    }
  }

  function attachCustomModelToGroup(
    g: THREE.Group,
    template: { root: THREE.Group; animations: THREE.AnimationClip[] }
  ) {
    clearCustomModelFromGroup(g);
    for (const child of g.children) {
      const isShadowCircle =
        child instanceof THREE.Mesh &&
        child.geometry instanceof THREE.CircleGeometry &&
        Math.abs(child.position.y - 0.03) < 0.02;
      if (!isShadowCircle && child.visible) {
        child.visible = false;
        child.userData.__hiddenByCustomModel = true;
      }
    }
    const cloned = SkeletonUtils.clone(template.root) as THREE.Group;
    const normalized = normalizePlayerModel(cloned, 4.35, !isSoftwareGl);
    normalized.userData.__customModel = true;
    g.add(normalized);

    const mixer = new THREE.AnimationMixer(normalized);
    customMixerMap.set(g, {
      mixer,
      root: normalized,
      clips: template.animations,
      actions: new Map(),
      activeAction: null,
      activeState: "",
    });
  }

  function getActorSlot(team: number, isGk: boolean): PlayerModelSlot {
    if (isGk) return "gk";
    return team === 0 ? "home" : "away";
  }

  function refreshAllCustomActors() {
    P.forEach((p, i) => {
      const m = ms[i];
      if (!m) return;
      const slot = getActorSlot(p.team, p.role === "gk");
      const tmpl = customPlayerTemplates[slot];
      if (tmpl) attachCustomModelToGroup(m, tmpl);
      else clearCustomModelFromGroup(m);
    });
    heroes.forEach((h, i) => {
      const team = EF2027_HEROES[i]?.team ?? 0;
      const slot: PlayerModelSlot = team === 0 ? "home" : "away";
      const tmpl = customPlayerTemplates[slot];
      if (tmpl) attachCustomModelToGroup(h, tmpl);
      else clearCustomModelFromGroup(h);
    });
  }

  function applyFaceTextureToActors(team: 0 | 1, tex: THREE.Texture | null) {
    const applyOnGroup = (g: THREE.Group, isTeam: boolean) => {
      if (!isTeam) return;
      const u = g.userData as RigUserData | undefined;
      const head = u?.head;
      if (!head) return;
      head.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const orig = mesh.userData.__origFaceMat as THREE.Material | undefined;
        if (mesh.position.z === 0 && Math.abs(mesh.position.y - 0.02) < 0.03) {
          if (!orig) mesh.userData.__origFaceMat = mesh.material;
          if (tex) {
            let mat = customFaceMatMap.get(team);
            if (!mat) {
              mat = new THREE.MeshPhysicalMaterial({
                map: tex,
                roughness: 0.72,
                metalness: 0.02,
                clearcoat: 0.12,
                clearcoatRoughness: 0.6,
              });
              customFaceMatMap.set(team, mat);
            } else {
              mat.map = tex;
              mat.needsUpdate = true;
            }
            mesh.material = mat;
          } else if (mesh.userData.__origFaceMat) {
            mesh.material = mesh.userData.__origFaceMat as THREE.Material;
          }
        }
      });
    };
    P.forEach((p, i) => {
      const m = ms[i];
      if (m) applyOnGroup(m, p.team === team);
    });
    heroes.forEach((h, i) => {
      applyOnGroup(h, (EF2027_HEROES[i]?.team ?? 0) === team);
    });
  }

  async function applyCustomTexture(target: TextureTarget, url: string | null) {
    const prev = customTextures.get(target);
    if (!url) {
      if (prev) {
        prev.dispose();
        customTextures.delete(target);
      }
      if (target === "grass") {
        pitchMat.map = origPitchMap;
        pitchMat.needsUpdate = true;
        showAlert("تمت استعادة عشب الملعب الأصلي", "info", 1400);
      } else if (target === "kit_home") {
        kitMats[0].map = texSet.kitHomeMap;
        kitMats[0].needsUpdate = true;
        showAlert("تمت استعادة طقم الفريق الأول الأصلي", "info", 1400);
      } else if (target === "kit_away") {
        kitMats[1].map = texSet.kitAwayMap;
        kitMats[1].needsUpdate = true;
        showAlert("تمت استعادة طقم الفريق الثاني الأصلي", "info", 1400);
      } else if (target === "face_home") {
        applyFaceTextureToActors(0, null);
        showAlert("تمت استعادة وجوه الفريق الأول الأصلية", "info", 1400);
      } else if (target === "face_away") {
        applyFaceTextureToActors(1, null);
        showAlert("تمت استعادة وجوه الفريق الثاني الأصلية", "info", 1400);
      }
      return;
    }

    const repeat: [number, number] | undefined =
      target === "grass" ? [6, 4] : undefined;
    const tex = await loadSRGBTexture(url, repeat, maxAniso);
    if (prev) prev.dispose();
    customTextures.set(target, tex);

    if (target === "grass") {
      pitchMat.map = tex;
      pitchMat.needsUpdate = true;
      showAlert("تم تطبيق خامة العشب المخصصة!", "info", 1700);
    } else if (target === "kit_home") {
      kitMats[0].map = tex;
      kitMats[0].needsUpdate = true;
      showAlert("تم تطبيق طقم الفريق الأول المخصص!", "info", 1700);
    } else if (target === "kit_away") {
      kitMats[1].map = tex;
      kitMats[1].needsUpdate = true;
      showAlert("تم تطبيق طقم الفريق الثاني المخصص!", "info", 1700);
    } else if (target === "face_home") {
      applyFaceTextureToActors(0, tex);
      showAlert("تم تطبيق خامة وجه الفريق الأول!", "info", 1700);
    } else if (target === "face_away") {
      applyFaceTextureToActors(1, tex);
      showAlert("تم تطبيق خامة وجه الفريق الثاني!", "info", 1700);
    }
  }

  async function applyCustomStadium(
    url: string | null,
    scale = 1,
    yOffset = -0.35
  ) {
    if (!url) {
      if (customStadiumGroup) {
        sc.remove(customStadiumGroup);
        customStadiumGroup = null;
      }
      if (customStadiumTemplate) {
        disposeObject3D(customStadiumTemplate);
        customStadiumTemplate = null;
      }
      customStadiumRawUrl = null;
      for (const obj of builtInStadiumObjects) obj.visible = true;
      showAlert("تمت استعادة الملعب الأصلي", "info", 1500);
      return;
    }

    if (url !== customStadiumRawUrl || !customStadiumTemplate) {
      const loaded = await loadGLTFModel(url);
      if (customStadiumTemplate) disposeObject3D(customStadiumTemplate);
      customStadiumTemplate = loaded.root;
      customStadiumRawUrl = url;
    }

    if (customStadiumGroup) {
      sc.remove(customStadiumGroup);
      customStadiumGroup = null;
    }
    const clone = customStadiumTemplate.clone(true);
    customStadiumGroup = normalizeStadiumModel(clone, 348, scale, yOffset);
    sc.add(customStadiumGroup);
    for (const obj of builtInStadiumObjects) obj.visible = false;
    showAlert("تم تحميل الملعب ثلاثي الأبعاد بنجاح!", "info", 1900);
  }

  async function applyCustomPlayer(
    slot: PlayerModelSlot,
    url: string | null
  ): Promise<string[]> {
    const prev = customPlayerTemplates[slot];
    if (!url) {
      delete customPlayerTemplates[slot];
      refreshAllCustomActors();
      if (prev) disposeObject3D(prev.root);
      showAlert("تمت استعادة مجسم اللاعب الأصلي", "info", 1400);
      return [];
    }
    const loaded = await loadGLTFModel(url);
    customPlayerTemplates[slot] = {
      root: loaded.root,
      animations: loaded.animations,
    };
    refreshAllCustomActors();
    if (prev) disposeObject3D(prev.root);
    const label = slot === "home" ? "الفريق الأول" : slot === "away" ? "الفريق الثاني" : "الحارس";
    showAlert(`تم تطبيق مجسم 3D لـ ${label}!`, "info", 1900);
    return loaded.animations.map((c) => c.name);
  }

  async function applyCustomAnimations(
    url: string,
    fileName: string
  ): Promise<string[]> {
    const res = await loadFBXOrGLBAnimations(url, fileName);
    if (res.clips.length > 0) {
      const existingNames = new Set(res.clips.map((c) => c.name));
      customAnimClips = [
        ...customAnimClips.filter((c) => !existingNames.has(c.name)),
        ...res.clips,
      ];
      showAlert(`تم استيراد ${res.clips.length} حركة أنيميشن!`, "info", 1800);
    }
    return customAnimClips.map((c) => c.name);
  }

  function playCustomAnimation(clipName: string) {
    overrideAnimClipName = clipName || null;
  }

  function clearCustomAnimations() {
    customAnimClips = [];
    overrideAnimClipName = null;
  }

  return {
    startMatch: (m: GameMode) => {
      stageFocused = true;
      startMatch(m);
    },
    startPenOnly: (m: GameMode) => {
      stageFocused = true;
      startPenOnly(m);
    },
    toMenu: () => {
      stageFocused = true;
      toMenu(true);
    },
    pause: () => {
      pause();
    },
    focusStage: () => {
      stageFocused = true;
      audioInit();
    },
    cycleCamera,
    setCameraMode,
    toggleTimeOfDay,
    setTimeOfDay: (next: TimeOfDay) => applyTimeOfDay(next),
    setDifficulty: (next: DifficultyLevel) => {
      diff = next;
    },
    getDifficulty: () => diff,
    setMatchDuration: (seconds: number) => {
      matchLen = Math.max(30, Math.min(600, seconds));
    },
    setFormation: (team: 0 | 1, formation: FormationId) => {
      if (team === 0) homeFormation = formation;
      else awayFormation = formation;
      if (state === "menu" || state === "intro") setup();
    },
    setTeams: (homeId: TeamPresetId, awayId: TeamPresetId) => {
      homeTeamId = homeId;
      awayTeamId = awayId;
      setNames(mode);
    },
    setGraphicsQuality: (q: GraphicsQuality) => applyGraphicsQuality(q),
    setShadowsEnabled: (on: boolean) => applyShadowsEnabled(on),
    setControlScheme: (scheme: ControlScheme) => {
      controlScheme = scheme;
    },
    makeSubstitution,
    toggleMute: () => {
      toggleMute();
    },
    applyCustomTexture,
    applyCustomStadium,
    applyCustomPlayer,
    applyCustomAnimations,
    playCustomAnimation,
    clearCustomAnimations,
    destroy: () => {
      customTextures.forEach((t) => t.dispose());
      customTextures.clear();
      customFaceMatMap.forEach((m) => m.dispose());
      customFaceMatMap.clear();
      if (customStadiumGroup) {
        sc.remove(customStadiumGroup);
        customStadiumGroup = null;
      }
      if (customStadiumTemplate) {
        disposeObject3D(customStadiumTemplate);
        customStadiumTemplate = null;
      }
      customMixerMap.forEach((entry) => {
        entry.mixer.stopAllAction();
        entry.mixer.uncacheRoot(entry.root);
      });
      customMixerMap.clear();
      Object.values(customPlayerTemplates).forEach((t) => {
        if (t) disposeObject3D(t.root);
      });
      destroyed = true;
      if (alertTimer) {
        window.clearTimeout(alertTimer);
        alertTimer = 0;
      }
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
      if (halfWhistleTimer) {
        window.clearTimeout(halfWhistleTimer);
        halfWhistleTimer = 0;
      }
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", rs);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", onWindowPointerDown);
      window.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("visibilitychange", onVisibility);

      elements.stage.removeEventListener("pointerdown", onStagePointerDown);
      elements.snd.removeEventListener("click", onSoundClick);
      elements.snd.removeEventListener("touchstart", stopSoundProp);
      elements.snd.removeEventListener("mousedown", stopSoundProp);
      elements.snd.removeEventListener("pointerdown", stopSoundProp);

      menuEl.removeEventListener("touchstart", stopMenuProp);
      menuEl.removeEventListener("mousedown", stopMenuProp);
      menuEl.removeEventListener("pointerdown", stopMenuProp);

      elements.stick.removeEventListener("pointerdown", onStickDown);
      elements.stick.removeEventListener("pointermove", onStickMove);
      elements.stick.removeEventListener("pointerup", onStickEnd);
      elements.stick.removeEventListener("pointercancel", onStickEnd);
      touchButtonCleanups.forEach((fn) => fn());

      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);

      sc.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      texSet.map.dispose();
      texSet.bumpMap.dispose();
      texSet.normalMap.dispose();
      texSet.roughnessMap.dispose();
      texSet.aoMap.dispose();
      texSet.netMap.dispose();
      texSet.ballMap.dispose();
      texSet.adMapHome.dispose();
      texSet.adMapAway.dispose();
      texSet.apronMap.dispose();
      texSet.fasciaMap.dispose();
      texSet.screenMap.dispose();
      texSet.northMosaicMap.dispose();
      texSet.kitHomeMap.dispose();
      texSet.kitAwayMap.dispose();
      texSet.kitGkHomeMap.dispose();
      texSet.kitGkAwayMap.dispose();
      numBadgeCache.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      numBadgeCache.clear();
      backPlateCache.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      backPlateCache.clear();
      faceMatCache.forEach((m) => {
        m.map?.dispose();
        m.roughnessMap?.dispose();
        m.dispose();
      });
      faceMatCache.clear();
      eyeMatCache.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      eyeMatCache.clear();
      customHeadGeoCache.forEach((geo) => geo.dispose());
      customHeadGeoCache.clear();
      hairTexCache.forEach((t) => t.dispose());
      skinMuscleTexCache.forEach((t) => t.dispose());
      fabricNormalTex.dispose();
      skinNormalTex.dispose();
      bootNormalTex.dispose();
      shortsTexHome.dispose();
      shortsTexAway.dispose();
      sockTexHome.dispose();
      sockTexAway.dispose();
      refBootTex.dispose();
      siuuuAudio.pause();
      uefaAudio.pause();
      toggleAudio.pause();
      stadiumEnv.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === vEl) {
        vEl.removeChild(renderer.domElement);
      }
      if (AC && AC.state !== "closed") {
        AC.close().catch(() => {});
      }
    },
  };
}
