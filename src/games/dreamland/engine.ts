import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { DreamAudio } from "./audio";
import { buildDreamChapter, BuiltDreamChapter, GrabTarget } from "./levels";
import {
  animateCharacter,
  buildVexor,
  buildGrimlock,
  buildMrMoon,
  buildJinx,
  buildVolumetricShaft,
} from "./models";
import { createDreamTextures, DreamTextures } from "./textures";
import {
  AnisoLevel,
  AudioSettings,
  CH1_VEXOR_DIALOGUE,
  CH1_GRIMLOCK_DIALOGUE,
  CH1_START_DIALOGUE,
  CH1_YASSIN_BADGE_DIALOGUE,
  CH2_VEXOR_DIALOGUE,
  CH3_JINX_DIALOGUE,
  CH4_GRIMLOCK_DIALOGUE,
  CH5_LAB_DIALOGUE,
  CH6_ARCHIVE_DIALOGUE,
  CH7_MOON_DIALOGUE,
  CH8_UNDERGROUND_DIALOGUE,
  CH9_ROOM_ZERO_DIALOGUE,
  CH10_FINAL_DIALOGUE,
  ChapterId,
  CHAPTERS,
  detectNativeScreenSize,
  DialogueLine,
  DisplaySettings,
  DREAM_NOTES,
  DreamHud,
  DreamMode,
  DreamSave,
  DreamTape,
  DreamTask,
  EndingId,
  EndingInfo,
  ENDINGS,
  FloorSurface,
  getDefaultDisplaySettings,
  getResolutionDims,
  HorrorSettings,
  JumpscareKind,
  JumpscareStyle,
  loadDisplaySettings,
  loadDreamSave,
  loadHorrorSettings,
  MusicMood,
  saveDisplaySettings,
  saveHorrorSettings,
  ScreenResolutionId,
  SpeakerId,
  writeDreamSave,
} from "./types";

/**
 * Lightweight 5-tap Contrast-Adaptive Image Sharpening ShaderPass
 * Restores crisp texture & edge clarity after FXAA/SMAA or Render Scale < 100%
 */
const SharpenShader = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    intensity: { value: 0.35 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float intensity;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (intensity <= 0.001) {
        gl_FragColor = vec4(c, 1.0);
        return;
      }
      vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, resolution.y)).rgb;
      vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, resolution.y)).rgb;
      vec3 e = texture2D(tDiffuse, vUv + vec2(resolution.x, 0.0)).rgb;
      vec3 w = texture2D(tDiffuse, vUv - vec2(resolution.x, 0.0)).rgb;
      vec3 blur = (n + s + e + w) * 0.25;
      // Edge-aware clamp avoids harsh ringing halos in dark horror corridors
      vec3 diff = clamp(c - blur, -0.22, 0.22);
      vec3 sharpened = clamp(c + diff * (intensity * 1.15), 0.0, 1.0);
      gl_FragColor = vec4(sharpened, 1.0);
    }
  `,
};

const LOADING_TIPS = [
  "استخدم زر التفاعل (E / مسافة / نقر) لحل الألغاز وجمع الأدلة وتشغيل الأجهزة.",
  "أصوات الشخصيات والمخلوقات ثلاثية الأبعاد — استمع جيداً لمعرفة اتجاه الخطر!",
  "حافظ على المصباح مضاءً (F) داخل الممرات المظلمة لكن انتبه للوحوش.",
  "يمكنك إبهار الوحش المطارِد بضوء المصباح عند الضغط على التفاعل أمامه.",
  "اقرأ الملاحظات واستمع إلى التسجيلات لكشف أسرار الغرفة صفر وعام 2006.",
];

const _fwd = new THREE.Vector3();
const _rgt = new THREE.Vector3();
const _tmp = new THREE.Vector3();

function detectGpuProfile(): { isSoftwareGl: boolean; weakGpu: boolean; gpuName: string } {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return { isSoftwareGl: true, weakGpu: true, gpuName: "Software / WebGL1" };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const p = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(p) || "Unknown GPU");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    const weakGpu =
      isSoftwareGl ||
      /GT\s*7[0-3]0|GT\s*6[0-4]0|GeForce\s*(210|8400|9400)|Intel.*(HD|UHD\s*6|GMA)|Radeon\s*(R5|R7|HD\s*[2-6])/i.test(
        gpu
      );
    return { isSoftwareGl, weakGpu, gpuName: gpu.slice(0, 48) };
  } catch {
    return { isSoftwareGl: false, weakGpu: false, gpuName: "Unknown GPU" };
  }
}

/**
 * Fully frees GPU geometries and materials belonging to an unloaded chapter
 * so switching chapters never leaks VRAM on 2GB GPUs.
 */
function disposeChapterGroup(root: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        if (m && !seenMat.has(m)) {
          seenMat.add(m);
          m.dispose();
        }
      }
    } else if (mat && !seenMat.has(mat)) {
      seenMat.add(mat);
      mat.dispose();
    }
  });
}


interface ActiveJumpscare {
  kind: JumpscareKind;
  style: JumpscareStyle;
  mesh: THREE.Group;
  light: THREE.PointLight;
  elapsed: number;
  dur: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  vanishOnApproach: boolean;
  fovKick: number;
  shakeScale: number;
  flashPeak: number;
  baseYaw: number;
  fadingOut: boolean;
}

export class DreamlandEngine {
  private container: HTMLElement;
  private onHud: (h: DreamHud) => void;
  private isSoftwareGl: boolean;
  private weakGpu = false;
  private gpuName = "Unknown GPU";
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private sharpenPass: ShaderPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private flashlight: THREE.SpotLight;
  private flashlightCone: THREE.Mesh | null = null;
  private tex: DreamTextures;
  private audio = new DreamAudio();
  private save: DreamSave;

  // Advanced Resolution / Display System
  private displaySettings: DisplaySettings;
  private maxAnisotropy = 8;
  private nativeScreenW = 1920;
  private nativeScreenH = 1080;
  private supportedResolutions: ScreenResolutionId[] = ["1280x720", "1600x900", "1920x1080"];
  private effectiveScale = 100;
  private activeDisplayW = 1280;
  private activeDisplayH = 720;
  private activeInternalW = 1280;
  private activeInternalH = 720;
  private vramBudgetMb = 1400;
  private estVramMb = 0;
  private dynamicAdjusted = false;
  private vramGuardActive = false;
  private lowFpsStreak = 0;
  private highFpsStreak = 0;
  private dynCheckTimer = 0;

  private frameAccumMs = 0;
  private fpsSamples = 0;
  private fpsTimer = 0;
  private measuredFps = 30;
  private lastDrawMs = 0;
  private curMaxTexDim = 512;

  private mode: DreamMode = "menu";
  private chapterId: ChapterId = 1;
  private chapter: BuiltDreamChapter | null = null;
  private ending: EndingInfo | null = null;
  private pendingChapter: ChapterId | null = null;
  private pendingCheckpoint: { x: number; z: number; label: string } | null = null;
  private loadingPct = 0;
  private loadingTip = LOADING_TIPS[0];

  private powerCharged = false;

  private playerPos = new THREE.Vector3(0, 0, 12);
  private yaw = 0;
  private pitch = 0;
  private stamina = 100;
  private crouching = false;
  private flashlightOn = true;
  private stepDist = 0;
  private monsterStun = 0;
  private giggleTimer = 6;
  private introSec = 12;

  private subtitle = "";
  private subtitleSpeaker: DreamHud["subtitleSpeaker"] = "";
  private subtitleTimer = 0;
  private dialogueQueue: DialogueLine[] = [];
  private dialogueDoneCb: (() => void) | null = null;
  private prompt = "";

  // Chapter 1–10 puzzle & story states
  private generatorOn = false;
  private hasYassinBadge = false;
  private surveillanceDone = false;
  private grimlockSpoke = false;
  private vexorScreen = false;
  private elecPanelFixed = false;
  private colorSeq: string[] = [];
  private colorSolved = false;
  private codeSeq: number[] = [];
  private codeSolved = false;
  private carouselOn = false;
  private vexorVanishTimer = 0;

  // Advanced 3D Jumpscare System (lazy-instantiated & disposed for 2GB VRAM)
  private horrorSettings: HorrorSettings = loadHorrorSettings();
  private activeScare: ActiveJumpscare | null = null;
  private triggeredScares = new Set<string>();
  private scareCooldown = 0;
  private scareFlash = 0;
  private scareBlur = 0;
  private baseFov = 72;

  private keys = new Set<string>();
  private touchMove = { x: 0, z: 0 };
  private touchSprint = false;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private gamepadConnected = false;

  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private disposed = false;
  private resizeObs: ResizeObserver;
  private ctxLost: (e: Event) => void;
  private ctxRest: () => void;

  constructor(container: HTMLElement, onHud: (h: DreamHud) => void) {
    this.container = container;
    this.onHud = onHud;
    this.save = loadDreamSave();
    const profile = detectGpuProfile();
    this.isSoftwareGl = profile.isSoftwareGl;
    this.weakGpu = profile.weakGpu;
    this.gpuName = profile.gpuName;

    const scr = detectNativeScreenSize();
    this.nativeScreenW = scr.w;
    this.nativeScreenH = scr.h;
    this.supportedResolutions = scr.supported;
    this.vramBudgetMb = this.weakGpu ? 950 : 1850;
    this.curMaxTexDim = this.weakGpu ? 512 : 1024;

    this.renderer = new THREE.WebGLRenderer({
      antialias: false, // Post-process FXAA / SMAA gives crisp edges with low VRAM overhead
      powerPreference: "high-performance",
    });
    this.maxAnisotropy = Math.max(1, this.renderer.capabilities.getMaxAnisotropy());
    this.displaySettings = loadDisplaySettings(this.weakGpu, this.maxAnisotropy);
    this.effectiveScale = this.displaySettings.renderScale;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = this.weakGpu ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090b10);
    this.scene.fog = new THREE.FogExp2(0x090b10, 0.042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(72, w / h, 0.1, 100);
    this.renderer.setSize(w, h, false);

    this.flashlight = new THREE.SpotLight(0xfff1d6, 3.1, 34, Math.PI / 4.4, 0.5, 1.2);
    this.flashlight.position.set(0, -0.05, 0);
    this.flashlight.target.position.set(0, -0.05, -10);
    if (!this.isSoftwareGl) {
      this.flashlight.castShadow = true;
      const sSz = this.weakGpu ? 512 : 1024;
      this.flashlight.shadow.mapSize.set(sSz, sSz);
      this.flashlight.shadow.bias = -0.0006;
      this.flashlight.shadow.normalBias = 0.025;
      this.flashlight.shadow.camera.near = 0.25;
      this.flashlight.shadow.camera.far = 34;
    }
    this.camera.add(this.flashlight, this.flashlight.target);
    this.scene.add(this.camera);

    const startAniso = Math.min(this.displaySettings.anisotropy, this.maxAnisotropy);
    this.tex = createDreamTextures(startAniso, this.curMaxTexDim);

    // Volumetric soft flashlight beam cone attached to camera
    this.flashlightCone = buildVolumetricShaft(this.tex, 0xfff1d6, 1.65, 6.2, 0.065);
    this.flashlightCone.rotation.x = Math.PI / 2;
    this.flashlightCone.position.set(0, -0.1, -3.2);
    this.camera.add(this.flashlightCone);

    // Post-process clarity pipeline: Render -> Subtle Bloom -> FXAA / lazy SMAA -> Sharpen
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.38, 0.88);
      this.composer.addPass(this.bloomPass);
      this.fxaaPass = new ShaderPass(FXAAShader);
      this.composer.addPass(this.fxaaPass);
      this.sharpenPass = new ShaderPass(SharpenShader);
      this.composer.addPass(this.sharpenPass);
    }

    this.applyDisplayPipeline();

    this.loadChapter(1, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.ctxLost = (e: Event) => {
      e.preventDefault();
      this.cancelFrame();
    };
    this.ctxRest = () => this.scheduleNext();
    this.renderer.domElement.addEventListener("webglcontextlost", this.ctxLost);
    this.renderer.domElement.addEventListener("webglcontextrestored", this.ctxRest);

    this.resizeObs = new ResizeObserver(() => this.onResize());
    this.resizeObs.observe(container);
    this.bindEvents();

    this.lastTime = performance.now();
    this.emitHud();
    this.scheduleNext();
  }


  private cancelFrame(): void {
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : 1;
      if (st === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNext(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) this.frameId = window.setTimeout(() => this.tick(), 16);
    else this.frameId = requestAnimationFrame(() => this.tick());
  }

  private computeDisplayTargets(): { dispW: number; dispH: number; intW: number; intH: number } {
    const cw = Math.max(1, this.container.clientWidth);
    const ch = Math.max(1, this.container.clientHeight);
    if (this.isSoftwareGl) {
      return { dispW: cw, dispH: ch, intW: cw, intH: ch };
    }
    const target = getResolutionDims(this.displaySettings.resolution);
    // Keep chosen aspect matched cleanly to container while honoring selected target resolution
    const aspect = cw / ch;
    const dispW = target.w;
    const dispH = Math.max(360, Math.round(target.w / aspect));
    const scale = Math.max(0.55, Math.min(1.25, this.effectiveScale / 100));
    let intW = Math.max(480, Math.round(dispW * scale));
    let intH = Math.max(270, Math.round(dispH * scale));
    // Hard VRAM safety ceiling for weak / 2GB VRAM GPUs (prevents WebGL context loss!)
    const maxPixels = this.weakGpu ? 1920 * 1080 : 3200 * 1800;
    if (intW * intH > maxPixels) {
      const clampScale = Math.sqrt(maxPixels / (intW * intH));
      intW = Math.round(intW * clampScale);
      intH = Math.round(intH * clampScale);
      this.vramGuardActive = true;
    } else {
      this.vramGuardActive = false;
    }
    return { dispW, dispH, intW, intH };
  }

  private estimateVramMb(): number {
    // Realistic browser WebGL memory estimate (hardware VRAM counters aren't exposed to JS)
    const bufferBytes = this.activeInternalW * this.activeInternalH * 4;
    const composerTargets = this.composer
      ? this.displaySettings.antiAliasing === "smaa"
        ? 8
        : 4
      : 2;
    const rtMb = (bufferBytes * composerTargets) / (1024 * 1024);
    const texCount = this.renderer.info.memory.textures;
    const avgTexMb = this.curMaxTexDim <= 512 ? 1.15 : 3.2;
    const geoMb = this.renderer.info.memory.geometries * 0.14;
    const shadowMb = this.flashlight.castShadow
      ? (this.flashlight.shadow.mapSize.x * this.flashlight.shadow.mapSize.y * 4) / (1024 * 1024)
      : 0;
    return Math.round(rtMb + texCount * avgTexMb + geoMb + shadowMb + 28);
  }

  private syncSmaaPass(): void {
    if (!this.composer || this.isSoftwareGl) return;
    const wantSmaa = this.displaySettings.antiAliasing === "smaa";
    if (wantSmaa && !this.smaaPass) {
      this.smaaPass = new SMAAPass();
      // Insert SMAA right before sharpenPass (index: render(0), bloom(1), fxaa(2), sharpen(3))
      const sharpenIdx = this.sharpenPass ? this.composer.passes.indexOf(this.sharpenPass) : -1;
      if (sharpenIdx >= 0) {
        this.composer.passes.splice(sharpenIdx, 0, this.smaaPass);
      } else {
        this.composer.addPass(this.smaaPass);
      }
      this.smaaPass.setSize(this.activeInternalW, this.activeInternalH);
    } else if (!wantSmaa && this.smaaPass) {
      const idx = this.composer.passes.indexOf(this.smaaPass);
      if (idx >= 0) this.composer.passes.splice(idx, 1);
      this.smaaPass.dispose();
      this.smaaPass = null;
    }
  }

  private applyDisplayPipeline(): void {
    const cfg = this.displaySettings;
    const sz = this.computeDisplayTargets();
    this.activeDisplayW = sz.dispW;
    this.activeDisplayH = sz.dispH;
    this.activeInternalW = sz.intW;
    this.activeInternalH = sz.intH;

    // Set internal buffer size directly while CSS stretches cleanly to viewport
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(sz.intW, sz.intH, false);

    if (this.composer) {
      this.syncSmaaPass();
      this.composer.setPixelRatio(1);
      this.composer.setSize(sz.intW, sz.intH);
    }

    if (this.fxaaPass) {
      this.fxaaPass.uniforms.resolution.value.set(1 / Math.max(1, sz.intW), 1 / Math.max(1, sz.intH));
      this.fxaaPass.enabled = cfg.antiAliasing === "fxaa";
    }
    if (this.smaaPass) {
      this.smaaPass.enabled = cfg.antiAliasing === "smaa";
      this.smaaPass.setSize(sz.intW, sz.intH);
    }
    if (this.sharpenPass) {
      this.sharpenPass.uniforms.resolution.value.set(1 / Math.max(1, sz.intW), 1 / Math.max(1, sz.intH));
      this.sharpenPass.uniforms.intensity.value = cfg.sharpening / 100;
      this.sharpenPass.enabled = cfg.sharpening > 0;
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.weakGpu || this.estVramMb < this.vramBudgetMb * 0.85;
      this.bloomPass.strength = this.weakGpu ? 0.14 : 0.2;
    }

    // Crisp Anisotropic Filtering clamped to real GPU capability
    const targetAniso = Math.min(cfg.anisotropy, this.maxAnisotropy) as AnisoLevel;
    this.tex.setAnisotropy(targetAniso);

    // Memory-safe shadows tuned automatically to VRAM budget
    const shadowsOn = !this.isSoftwareGl;
    this.renderer.shadowMap.enabled = shadowsOn;
    const useSoftShadow = !this.weakGpu && this.estVramMb < this.vramBudgetMb * 0.85;
    this.renderer.shadowMap.type = useSoftShadow ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    this.flashlight.castShadow = shadowsOn;
    if (shadowsOn) {
      const targetSz = useSoftShadow ? 1024 : 512;
      if (this.flashlight.shadow.mapSize.x !== targetSz) {
        this.flashlight.shadow.mapSize.set(targetSz, targetSz);
        this.flashlight.shadow.map?.dispose();
        this.flashlight.shadow.map = null;
      }
    }

    // Distant detail clarity
    this.camera.far = this.weakGpu && this.vramGuardActive ? 72 : 100;
    this.camera.updateProjectionMatrix();

    if (this.flashlightCone) {
      this.flashlightCone.visible = this.flashlightOn;
    }
    this.estVramMb = this.estimateVramMb();
  }

  private runDynamicResolutionCheck(): void {
    this.estVramMb = this.estimateVramMb();
    const cfg = this.displaySettings;
    if (!cfg.dynamicRes || this.isSoftwareGl) {
      return;
    }

    const vramHigh = this.estVramMb > this.vramBudgetMb * 0.85;
    const minFps = cfg.vsync ? (this.weakGpu ? 26 : 44) : 40;
    const comfyFps = cfg.vsync ? (this.weakGpu ? 30 : 56) : 55;
    const targetMaxScale = cfg.renderScale;

    if (vramHigh || this.measuredFps < minFps) {
      this.lowFpsStreak++;
      this.highFpsStreak = 0;
      if (this.lowFpsStreak >= 2 || vramHigh) {
        this.lowFpsStreak = 0;
        const steps = [65, 75, 85, 100, 110, 125];
        const lower = [...steps].reverse().find((s) => s < this.effectiveScale);
        if (lower !== undefined) {
          this.effectiveScale = lower;
          this.dynamicAdjusted = true;
          this.vramGuardActive = vramHigh;
          this.applyDisplayPipeline();
        } else if (vramHigh && cfg.antiAliasing === "smaa") {
          // Graceful VRAM relief: fall back from SMAA multi-RT to lightweight FXAA
          this.displaySettings = { ...this.displaySettings, antiAliasing: "fxaa" };
          this.vramGuardActive = true;
          this.applyDisplayPipeline();
        }
      }
    } else if (this.measuredFps >= comfyFps && !vramHigh && this.effectiveScale < targetMaxScale) {
      this.highFpsStreak++;
      this.lowFpsStreak = 0;
      if (this.highFpsStreak >= 4) {
        this.highFpsStreak = 0;
        const steps = [65, 75, 85, 100, 110, 125];
        const higher = steps.find((s) => s > this.effectiveScale && s <= targetMaxScale);
        if (higher !== undefined) {
          this.effectiveScale = higher;
          this.dynamicAdjusted = this.effectiveScale < targetMaxScale;
          this.applyDisplayPipeline();
        }
      }
    } else {
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
  }

  private onResize(): void {
    const cw = Math.max(1, this.container.clientWidth);
    const ch = Math.max(1, this.container.clientHeight);
    this.camera.aspect = cw / ch;
    this.camera.updateProjectionMatrix();
    this.applyDisplayPipeline();
  }

  private bindEvents(): void {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("gamepadconnected", this.onPadConn);
    window.addEventListener("gamepaddisconnected", this.onPadDisc);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    this.renderer.domElement.addEventListener("contextmenu", this.onCtxMenu);
  }

  private onCtxMenu = (e: MouseEvent) => e.preventDefault();
  private onPadConn = () => { this.gamepadConnected = true; this.emitHud(); };
  private onPadDisc = () => { this.gamepadConnected = false; this.emitHud(); };

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.code;
    this.keys.add(k);
    if (this.mode === "playing") {
      if (k === "KeyE" || k === "Space" || k === "KeyQ") this.interact();
      if (k === "KeyF") {
        this.toggleFlashlight();
      }
      if (k === "KeyC") this.crouching = !this.crouching;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(k)) e.preventDefault();
    }
    if (k === "Escape" && (this.mode === "playing" || this.mode === "paused")) {
      this.togglePause();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.mode !== "playing") return;
    if (e.button === 2) {
      this.interact();
      return;
    }
    this.dragging = true;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.mode !== "playing") return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.yaw -= dx * 0.0042;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0036, -0.78, 0.72);
  };

  private onPointerUp = () => { this.dragging = false; };

  // Public Display Settings API
  public applyDisplaySettings(next: DisplaySettings): void {
    const resolution: ScreenResolutionId = this.supportedResolutions.includes(next.resolution)
      ? next.resolution
      : this.supportedResolutions[this.supportedResolutions.length - 1] || "1280x720";
    const anisotropy = Math.min(this.maxAnisotropy, next.anisotropy) as AnisoLevel;
    this.displaySettings = {
      ...next,
      resolution,
      anisotropy,
      sharpening: Math.min(100, Math.max(0, Math.round(next.sharpening))),
    };
    // Reset dynamic resolution override whenever player explicitly applies settings
    this.effectiveScale = this.displaySettings.renderScale;
    this.dynamicAdjusted = false;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;
    saveDisplaySettings(this.displaySettings);
    this.applyDisplayPipeline();
    this.audio.playUiConfirm();
    this.emitHud();
  }

  public restoreDefaultDisplaySettings(): DisplaySettings {
    const def = getDefaultDisplaySettings(this.weakGpu, this.maxAnisotropy);
    this.applyDisplaySettings(def);
    return def;
  }

  public updateHorrorSettings(patch: Partial<HorrorSettings>): void {
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    this.horrorSettings = {
      ...this.horrorSettings,
      ...patch,
      shakeIntensity:
        patch.shakeIntensity !== undefined
          ? clamp(patch.shakeIntensity)
          : this.horrorSettings.shakeIntensity,
      scareVolume:
        patch.scareVolume !== undefined
          ? clamp(patch.scareVolume)
          : this.horrorSettings.scareVolume,
    };
    saveHorrorSettings(this.horrorSettings);
    this.audio.playUiClick();
    this.emitHud();
  }

  // Forwarded UI audio cues so every button has crisp feedback
  public uiHover(): void { this.audio.playUiHover(); }
  public uiClick(): void { this.audio.playUiClick(); }
  public uiBack(): void { this.audio.playUiBack(); }
  public uiPaper(): void { this.audio.playUiPaper(); }
  public uiConfirm(): void { this.audio.playUiConfirm(); }

  public startNewGameWithIntro(): void {
    this.audio.unlock();
    this.audio.playUiStart();
    this.audio.setBaseMood("tension");
    this.audio.playTensionSting();
    this.introSec = 12;
    this.mode = "intro_video";
    this.audio.speakLine("moon", "لقد وصلت أخيراً... كنت أنتظرك منذ سنوات.", {
      clipId: "moon_arrival",
    });
    this.emitHud();
  }

  public skipIntroAndPlay(): void {
    this.audio.playUiConfirm();
    this.audio.stopVoice();
    this.startChapter(1);
  }

  public startChapter(id: ChapterId): void {
    this.audio.unlock();
    this.audio.playUiConfirm();
    this.audio.stopVoice();
    this.pendingChapter = id;
    this.pendingCheckpoint = null;
    this.loadingPct = 0;
    this.loadingTip = LOADING_TIPS[(id - 1) % LOADING_TIPS.length];
    this.mode = "loading";
    this.emitHud();
  }

  public continueFromSave(): void {
    if (!this.save.checkpoint) {
      this.startChapter(this.save.unlockedChapter);
      return;
    }
    const cp = this.save.checkpoint;
    this.audio.unlock();
    this.audio.playUiStart();
    this.audio.stopVoice();
    this.pendingChapter = cp.chapterId;
    this.pendingCheckpoint = { x: cp.x, z: cp.z, label: cp.label };
    this.loadingPct = 0;
    this.loadingTip = LOADING_TIPS[(cp.chapterId - 1) % LOADING_TIPS.length];
    this.mode = "loading";
    this.emitHud();
  }

  public restartChapter(): void {
    this.startChapter(this.chapterId);
  }

  public nextChapter(): void {
    this.startChapter(Math.min(10, this.chapterId + 1) as ChapterId);
  }

  public selectEnding(id: EndingId): void {
    this.ending = ENDINGS[id];
    if (!this.save.endingsSeen.includes(id)) {
      this.save.endingsSeen.push(id);
      writeDreamSave(this.save);
    }
    this.audio.setBaseMood("ending");
    this.audio.playPickup();
    if (id === "project_dream") {
      this.audio.speakLine("moon", "أخيراً وفيت بوعدك يا آدم... المرحلة الثانية بدأت.", {
        clipId: "moon_ending",
      });
    } else if (id === "liberation") {
      this.audio.speakLine("yassin", "شكراً لك يا أخي... أخيراً عاد النور إلى مدينة نوران.", {
        clipId: "yassin_ending",
      });
    }
    this.mode = "ending";
    this.emitHud();
  }

  public returnToMenu(): void {
    this.audio.stopVoice();
    this.audio.setBaseMood("corridor");
    this.mode = "menu";
    this.loadChapter(1, true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.mode === "playing") {
      this.mode = "paused";
      this.audio.playUiPause();
      this.audio.stopVoice();
    } else if (this.mode === "paused") {
      this.mode = "playing";
      this.audio.playUiConfirm();
      this.lastTime = performance.now();
    }
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.audio.toggleMute();
    this.emitHud();
  }

  public toggleMusic(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.audio.toggleMusic();
    this.emitHud();
  }

  public updateAudioSettings(patch: Partial<AudioSettings>): void {
    this.audio.unlock();
    this.audio.updateSettings(patch);
    this.emitHud();
  }

  public playTapeVoice(tape: DreamTape): void {
    this.audio.unlock();
    this.audio.playUiPaper();
    this.audio.speakLine(tape.speaker, tape.text, { clipId: tape.id });
  }

  public stopVoice(): void {
    this.audio.stopVoice();
  }

  public toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    this.flashlight.intensity = this.flashlightOn ? 2.8 : 0;
    if (this.flashlightCone) {
      this.flashlightCone.visible = this.flashlightOn;
    }
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public toggleCrouch(): void {
    this.crouching = !this.crouching;
    this.emitHud();
  }

  public setTouchMove(x: number, z: number): void {
    this.touchMove.x = x;
    this.touchMove.z = z;
  }

  public setTouchSprint(s: boolean): void {
    this.touchSprint = s;
  }

  public addTouchLook(dx: number, dy: number): void {
    if (this.mode !== "playing") return;
    this.yaw -= dx * 0.0055;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0045, -0.78, 0.72);
  }

  public interact(): void {
    if (this.mode !== "playing" || !this.chapter) return;

    // Pick closest aimed interactive target within first-person reach cone
    this.camera.getWorldDirection(_fwd);
    let bestTarget: GrabTarget | null = null;
    let bestScore = -99;

    for (const t of this.chapter.targets) {
      if (t.done && t.kind !== "power_source" && t.kind !== "save_point") continue;
      _tmp.copy(t.hitPos).sub(this.camera.position);
      const dist = _tmp.length();
      if (dist > 16) continue;
      _tmp.normalize();
      const dot = _fwd.dot(_tmp);
      if (dot > 0.8 && dot - dist * 0.008 > bestScore) {
        bestScore = dot - dist * 0.008;
        bestTarget = t;
      }
    }

    if (bestTarget) {
      this.onTargetGrabbed(bestTarget, this.chapter);
      return;
    }

    // Flashlight surge stuns nearby stalking monster(s) in front of player
    const candidates: THREE.Group[] = [];
    if (this.chapter.monster && this.chapter.monsterActive) candidates.push(this.chapter.monster);
    for (const em of this.chapter.extraMonsters) candidates.push(em.mesh);
    for (const m of candidates) {
      _tmp.copy(m.position);
      _tmp.y = 1.6;
      const toM = _tmp.sub(this.camera.position);
      if (toM.length() < 11 && toM.normalize().dot(_fwd) > 0.82) {
        this.monsterStun = 2.6;
        this.audio.playZap();
        this.showSub("أعميت الوحش بضوء المصباح! اهرب الآن!", "adam", 2.0);
        break;
      }
    }
  }

  private getSpeakerWorldPos(speaker: SpeakerId): { x: number; y: number; z: number } | undefined {
    const lvl = this.chapter;
    if (!lvl || speaker === "adam" || speaker === "yassin" || speaker === "system") return undefined;
    if (speaker === "moon" && lvl.mrMoonHero) {
      const p = lvl.mrMoonHero.position;
      return { x: p.x, y: 4.5, z: p.z };
    }
    if (lvl.vexorCutscene && lvl.vexorCutscene.visible && speaker === "vexor") {
      const p = lvl.vexorCutscene.position;
      return { x: p.x, y: 2.6, z: p.z };
    }
    if (lvl.monster && lvl.monster.userData.charKind === speaker) {
      const p = lvl.monster.position;
      return { x: p.x, y: 2.2, z: p.z };
    }
    for (const em of lvl.extraMonsters) {
      if (em.mesh.userData.charKind === speaker) {
        return { x: em.mesh.position.x, y: 2.0, z: em.mesh.position.z };
      }
    }
    return undefined;
  }

  private showSub(text: string, speaker: SpeakerId | "", dur = 4.6, clipId?: string, speak = false): void {
    this.subtitle = text;
    this.subtitleSpeaker = speaker;
    this.subtitleTimer = dur;
    if (speak && speaker && speaker !== "system") {
      this.audio.speakLine(speaker, text, {
        clipId,
        worldPos: this.getSpeakerWorldPos(speaker),
        onDuration: (sec) => {
          this.subtitleTimer = Math.max(this.subtitleTimer, sec);
        },
        onEnd: () => {
          if (this.subtitle === text) {
            this.subtitleTimer = Math.min(this.subtitleTimer, 0.25);
          }
        },
      });
    }
  }

  private enqueueDialogue(lines: DialogueLine[], onDone?: () => void): void {
    this.dialogueQueue = [...lines];
    this.dialogueDoneCb = onDone || null;
    const first = this.dialogueQueue.shift();
    if (first) {
      this.showSub(first.text, first.speaker, first.dur ?? 4.2, first.clipId, true);
      this.emitHud();
    }
  }

  private getChapterMood(id: ChapterId): MusicMood {
    return CHAPTERS[id - 1].musicMood;
  }

  private loadChapter(id: ChapterId, forMenu: boolean): void {
    this.chapterId = id;
    const ch = CHAPTERS[id - 1];
    this.powerCharged = false;
    this.generatorOn = false;
    this.hasYassinBadge = false;
    this.surveillanceDone = false;
    this.grimlockSpoke = false;
    this.vexorScreen = false;
    this.elecPanelFixed = false;
    this.colorSeq = [];
    this.colorSolved = false;
    this.codeSeq = [];
    this.codeSolved = false;
    this.carouselOn = false;
    this.vexorVanishTimer = 0;
    this.dialogueQueue = [];
    this.dialogueDoneCb = null;
    this.clearActiveScare();
    this.triggeredScares.clear();
    this.scareCooldown = 2.0;

    if (this.chapter) {
      this.chapter.disposeExtra();
      disposeChapterGroup(this.chapter.group);
      this.scene.remove(this.chapter.group);
      this.renderer.renderLists.dispose();
    }
    this.chapter = buildDreamChapter(ch, this.tex, !this.isSoftwareGl);
    this.scene.add(this.chapter.group);

    const oldH = this.scene.getObjectByName("dl_hemi");
    if (oldH) this.scene.remove(oldH);
    const hemi = new THREE.HemisphereLight(ch.ambientSky, ch.ambientGround, ch.ambientInt);
    hemi.name = "dl_hemi";
    this.scene.add(hemi);

    this.scene.background = new THREE.Color(ch.fogColor);
    this.scene.fog = new THREE.FogExp2(ch.fogColor, ch.fogDensity);

    this.playerPos.copy(this.chapter.spawn);
    this.yaw = 0;
    this.pitch = 0;
    this.stamina = 100;
    this.crouching = false;
    this.monsterStun = 0;
    this.giggleTimer = 5;

    this.audio.setBaseMood(this.getChapterMood(id));

    if (!forMenu) {
      if (id === 1) this.enqueueDialogue(CH1_START_DIALOGUE);
      else if (id === 2) this.showSub(ch.introLine, "adam", 4.8);
      else if (id === 3) {
        this.audio.playTensionSting();
        this.enqueueDialogue(CH3_JINX_DIALOGUE);
      } else if (id === 4) {
        this.enqueueDialogue(CH4_GRIMLOCK_DIALOGUE);
      } else if (id === 5) {
        this.enqueueDialogue(CH5_LAB_DIALOGUE);
      } else if (id === 6) {
        this.enqueueDialogue(CH6_ARCHIVE_DIALOGUE);
      } else if (id === 7) {
        this.audio.playTensionSting();
        this.enqueueDialogue(CH7_MOON_DIALOGUE);
      } else if (id === 8) {
        this.audio.playTensionSting();
        this.enqueueDialogue(CH8_UNDERGROUND_DIALOGUE);
      } else if (id === 9) {
        this.enqueueDialogue(CH9_ROOM_ZERO_DIALOGUE);
      } else if (id === 10) {
        this.audio.playTensionSting();
        this.enqueueDialogue(CH10_FINAL_DIALOGUE);
      }
    } else {
      this.subtitle = "";
    }
  }


  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();

    // V-Sync / weak GPU stability pacing (browser rAF always syncs to monitor refresh when true)
    if (!this.isSoftwareGl && this.displaySettings.vsync && this.weakGpu && this.lastDrawMs > 0) {
      const minMs = 1000 / 30 - 1.5;
      if (now - this.lastDrawMs < minMs) {
        this.frameId = requestAnimationFrame(() => this.tick());
        return;
      }
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.lastDrawMs = now;
    this.elapsed += dt;

    // Lightweight FPS & Dynamic Resolution / VRAM monitor
    this.frameAccumMs += dt * 1000;
    this.fpsSamples++;
    this.fpsTimer += dt;
    this.dynCheckTimer += dt;
    if (this.fpsTimer >= 0.6) {
      this.measuredFps = Math.max(1, Math.round((this.fpsSamples * 1000) / Math.max(1, this.frameAccumMs)));
      this.frameAccumMs = 0;
      this.fpsSamples = 0;
      this.fpsTimer = 0;
    }
    if (this.dynCheckTimer >= 1.1 && this.mode === "playing") {
      this.dynCheckTimer = 0;
      this.runDynamicResolutionCheck();
    }

    if (this.mode === "loading") {
      this.loadingPct = Math.min(100, this.loadingPct + dt * 155);
      if (this.loadingPct >= 100 && this.pendingChapter !== null) {
        const cid = this.pendingChapter;
        const cp = this.pendingCheckpoint;
        this.pendingChapter = null;
        this.pendingCheckpoint = null;
        this.loadChapter(cid, false);
        this.applyDisplayPipeline();
        if (cp) {
          this.playerPos.set(cp.x, 0, cp.z);
          this.showSub(`تم استئناف التقدم من نقطة الحفظ (${cp.label}).`, "system", 3.4);
        }
        this.mode = "playing";
        this.emitHud();
      } else {
        this.hudTimer += dt;
        if (this.hudTimer >= 0.05) {
          this.hudTimer = 0;
          this.emitHud();
        }
      }
      this.renderAndNext();
      return;
    }

    if (this.mode === "intro_video") {
      this.introSec = Math.max(0, this.introSec - dt);
      if (this.introSec <= 0) {
        this.startChapter(1);
        return;
      }
    }

    // Update live animated 3D lab computer screens
    if (!this.weakGpu || Math.floor(this.elapsed * 2) % 2 === 0) {
      this.tex.updateDataScreen(this.elapsed);
    }

    if (this.mode === "menu") {
      this.camera.position.set(Math.sin(this.elapsed * 0.28) * 3.4, 2.35, 8.2);
      this.camera.lookAt(-1.6, 2.55, -2.0);
      const showcase = this.chapter?.group.getObjectByName("showcase_grimlock") as THREE.Group | undefined;
      if (showcase) {
        animateCharacter(showcase, this.elapsed, false, 0, this.camera.position, false);
      }
      this.renderAndNext();
      return;
    }

    if (this.mode === "playing" && this.chapter) {
      this.updatePlay(dt);
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHud();
    }
    this.renderAndNext();
  }

  private renderAndNext(): void {
    const needComposer =
      !this.isSoftwareGl &&
      this.composer &&
      (this.displaySettings.antiAliasing !== "off" ||
        this.displaySettings.sharpening > 0 ||
        Boolean(this.bloomPass?.enabled));
    if (needComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    if (this.isSoftwareGl) this.afterDraw(() => this.tick());
    else this.frameId = requestAnimationFrame(() => this.tick());
  }

  private updatePlay(dt: number): void {
    const lvl = this.chapter!;
    const ch = CHAPTERS[this.chapterId - 1];

    // Poll keyboard + touch + gamepad
    let mx = this.touchMove.x;
    let mz = this.touchMove.z;
    let sprint = this.touchSprint || this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) mz -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) mz += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;

    const pad = (navigator.getGamepads?.() || []).find((p) => p && p.connected);
    if (pad) {
      this.gamepadConnected = true;
      const dz = (v: number) => (Math.abs(v) > 0.16 ? v : 0);
      mx += dz(pad.axes[0] || 0);
      mz += dz(pad.axes[1] || 0);
      this.yaw -= dz(pad.axes[2] || 0) * dt * 2.2;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dz(pad.axes[3] || 0) * dt * 1.8, -0.78, 0.72);
      if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed || pad.buttons[6]?.pressed || pad.buttons[7]?.pressed) {
        this.interact();
      }
      if (pad.buttons[10]?.pressed) sprint = true; // L3
    }

    const moving = Math.hypot(mx, mz) > 0.1;
    const isSprint = moving && sprint && !this.crouching && this.stamina > 6;
    this.stamina = isSprint
      ? Math.max(0, this.stamina - 20 * dt)
      : Math.min(100, this.stamina + 16 * dt);

    const speed = isSprint ? 6.6 : this.crouching ? 2.5 : 4.2;
    _fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _rgt.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _tmp.set(0, 0, 0).addScaledVector(_fwd, -mz).addScaledVector(_rgt, mx);
    if (_tmp.lengthSq() > 0.001) {
      _tmp.normalize();
      this.playerPos.addScaledVector(_tmp, speed * dt);
    }

    // Collisions
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, lvl.bounds.minX, lvl.bounds.maxX);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, lvl.bounds.minZ, lvl.bounds.maxZ);
    for (const c of lvl.colliders) {
      const cx = THREE.MathUtils.clamp(this.playerPos.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(this.playerPos.z, c.minZ, c.maxZ);
      const dx = this.playerPos.x - cx;
      const dz = this.playerPos.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < 0.52 * 0.52) {
        const d = Math.sqrt(dSq) || 0.001;
        this.playerPos.x += (dx / d) * (0.52 - d);
        this.playerPos.z += (dz / d) * (0.52 - d);
      }
    }

    if (moving) {
      this.stepDist += speed * dt;
      if (this.stepDist > 2.2) {
        this.stepDist = 0;
        const surf: FloorSurface =
          this.chapterId === 1 && this.playerPos.z > 11.2
            ? "wet"
            : ch.surface;
        this.audio.playStep(surf);
      }
    }

    // Chapter 1: Grimlock whispers warning when player approaches his statue
    if (
      this.chapterId === 1 &&
      !this.grimlockSpoke &&
      Math.hypot(this.playerPos.x + 7.6, this.playerPos.z + 2.5) < 5.6
    ) {
      this.grimlockSpoke = true;
      this.audio.playTensionSting();
      this.enqueueDialogue(CH1_GRIMLOCK_DIALOGUE);
    }

    // Camera position + subtle idle bob + jumpscare shake/FOV kick
    const eyeH = this.crouching ? 1.05 : 1.72;
    const bob = moving ? Math.sin(this.elapsed * (isSprint ? 11 : 7)) * 0.045 : 0;
    let shakeX = 0;
    let shakeY = 0;
    let shakeYaw = 0;
    let shakePitch = 0;
    let targetFov = this.baseFov;

    if (this.scareCooldown > 0) this.scareCooldown = Math.max(0, this.scareCooldown - dt);
    if (this.activeScare) {
      const sc = this.activeScare;
      const p = Math.min(1, sc.elapsed / sc.dur);
      const decay = Math.pow(1 - p, 1.8);
      const shakeAmt = decay * sc.shakeScale * this.horrorSettings.shakeIntensity;
      shakeX = Math.sin(sc.elapsed * 58) * 0.07 * shakeAmt;
      shakeY = Math.cos(sc.elapsed * 49) * 0.055 * shakeAmt;
      shakeYaw = Math.sin(sc.elapsed * 43) * 0.045 * shakeAmt;
      shakePitch = Math.cos(sc.elapsed * 53) * 0.03 * shakeAmt;
      // Fast dramatic FOV zoom-in then smooth return to 72°
      const zoomEnv = p < 0.22 ? p / 0.22 : Math.max(0, 1 - (p - 0.22) / 0.78);
      targetFov = this.baseFov - sc.fovKick * zoomEnv;
    }

    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 16);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(this.playerPos.x + shakeX, eyeH + bob + shakeY, this.playerPos.z);
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.yaw + shakeYaw;
    this.camera.rotation.x = this.pitch + shakePitch;

    // Story-linked zone jumpscare triggers (subtle, chapter-specific, respect scareIntensity)
    this.checkZoneJumpscares();
    this.updateActiveScare(dt, lvl);


    // Prompt for aimed target (only spin floating pickups!)
    this.camera.getWorldDirection(_fwd);
    this.prompt = "";
    const spinKinds = new Set([
      "tape",
      "note",
      "keycard",
      "cell",
      "badge",
      "machine_part",
      "memory",
      "fuse",
      "school_key",
      "archive_file",
      "turbine_key",
      "core_key",
    ]);
    for (const t of lvl.targets) {
      if (!t.done || t.kind === "power_source" || t.kind === "save_point") {
        if (spinKinds.has(t.kind)) t.mesh.rotation.y += dt * 1.4;
        _tmp.copy(t.hitPos).sub(this.camera.position);
        if (_tmp.length() < 16 && _tmp.normalize().dot(_fwd) > 0.86) {
          this.prompt = `${t.label} (E / مسافة / نقر)`;
        }
      }
    }

    // Chapter 1: Rain particles + sliding reception door
    if (lvl.rainSystem) {
      const attr = lvl.rainSystem.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let ry = attr.getY(i) - 14.5 * dt;
        if (ry < 0) ry = 10.8;
        attr.setY(i, ry);
      }
      attr.needsUpdate = true;
    }
    if (lvl.receptionOpen && lvl.receptionDoorMesh && lvl.receptionDoorMesh.position.y < 5.7) {
      lvl.receptionDoorMesh.position.y += 2.8 * dt;
    }

    // Chapter 2: Scrolling active conveyor belts + sliding control room door + Vexor vanish
    lvl.conveyorTexClones.forEach((bt, i) => {
      if (lvl.conveyorRunning[i]) {
        bt.offset.y -= 1.05 * dt;
      }
    });
    if (lvl.controlOpen && lvl.controlDoorMesh && lvl.controlDoorMesh.position.y < 5.7) {
      lvl.controlDoorMesh.position.y += 2.8 * dt;
    }
    if (lvl.vexorCutscene && this.vexorVanishTimer > 0) {
      this.vexorVanishTimer -= dt;
      lvl.vexorCutscene.rotation.y = Math.sin(this.elapsed * 1.8) * 0.08;
      if (this.vexorVanishTimer < 2.2) {
        lvl.vexorCutscene.position.x += 3.6 * dt;
        if (lvl.vexorCutscene.position.x > 5.8) {
          lvl.vexorCutscene.visible = false;
          this.vexorVanishTimer = 0;
        }
      }
    }

    // Update 3D spatial audio listener orientation + live lip sync amplitude
    const voiceAmp = this.audio.getVoiceLevel();
    this.audio.updateListener(
      this.playerPos.x,
      this.crouching ? 1.05 : 1.72,
      this.playerPos.z,
      this.yaw
    );

    // Subtle horror flickering + smart distance LOD culling for shafts & distant lights
    const showShafts = !this.vramGuardActive;
    const shaftLodDist = this.weakGpu ? 20 : 30;
    for (const fl of lvl.flickerLights) {
      const fd = Math.hypot(this.playerPos.x - fl.light.position.x, this.playerPos.z - fl.light.position.z);
      fl.light.visible = fd < (this.weakGpu ? 22 : 34);
      if (fl.light.visible) {
        const wave =
          Math.sin(this.elapsed * 7.3 + fl.seed) *
          Math.sin(this.elapsed * 19.1 + fl.seed * 2.1);
        fl.light.intensity = wave > 0.78 ? fl.baseInt * 0.28 : fl.baseInt;
      }
    }
    for (const s of lvl.volShafts) {
      if (!showShafts) {
        s.visible = false;
      } else {
        const sd = Math.hypot(this.playerPos.x - s.position.x, this.playerPos.z - s.position.z);
        s.visible = sd < shaftLodDist;
      }
    }

    // Chapter 3: Rotating abandoned carousel
    if (lvl.carouselGroup && (lvl.carouselActive || this.carouselOn)) {
      lvl.carouselGroup.rotation.y += (this.carouselOn ? 1.15 : 0.16) * dt;
    }

    // Colossal Mr. Moon gazes directly at player & lip syncs in Chapter 7 & Chapter 10!
    if (lvl.mrMoonHero) {
      const head = lvl.mrMoonHero.getObjectByName("moon_head");
      if (head) head.lookAt(this.playerPos.x, 2.2, this.playerPos.z);
      animateCharacter(
        lvl.mrMoonHero,
        this.elapsed * 0.45,
        false,
        this.subtitleSpeaker === "moon" ? voiceAmp : 0,
        this.playerPos
      );
    }

    // Vexor cutscene character eye-tracking & lip sync
    if (lvl.vexorCutscene && lvl.vexorCutscene.visible) {
      animateCharacter(
        lvl.vexorCutscene,
        this.elapsed,
        false,
        this.subtitleSpeaker === "vexor" ? voiceAmp : 0,
        this.playerPos,
        false
      );
    }

    // Reception showcase Grimlock breathes, blinks & watches player inside Ch 1
    const recGrimlock = lvl.group.getObjectByName("showcase_grimlock") as THREE.Group | undefined;
    if (recGrimlock) {
      animateCharacter(recGrimlock, this.elapsed, false, 0, this.playerPos, false);
    }

    // Floating dust
    lvl.dustSystem.position.y = Math.sin(this.elapsed * 0.35) * 0.25;

    // Stalking monster AI across all 10 chapters (supports extraMonsters in Ch 10!)
    let danger = 0;
    const activeMonsters: { mesh: THREE.Group; speed: number }[] = [];
    if (lvl.monster && lvl.monsterActive) {
      activeMonsters.push({ mesh: lvl.monster, speed: lvl.monsterSpeed });
    }
    for (const em of lvl.extraMonsters) {
      activeMonsters.push(em);
    }

    if (activeMonsters.length > 0) {
      if (this.chapterId === 3 || this.chapterId === 8 || this.chapterId === 10) {
        this.giggleTimer -= dt;
        if (this.giggleTimer <= 0) {
          this.giggleTimer = 8 + Math.random() * 5;
          this.audio.playClownLaugh();
          this.showSub("ضحكة JINX تتردد في الظلام!", "system", 2.4);
        }
      }

      if (this.monsterStun > 0) {
        this.monsterStun -= dt;
      }

      for (const entry of activeMonsters) {
        const mPos = entry.mesh.position;
        const dx = this.playerPos.x - mPos.x;
        const dz = this.playerPos.z - mPos.z;
        const dist = Math.hypot(dx, dz) || 1;
        danger = Math.max(danger, THREE.MathUtils.clamp(1 - dist / 18, 0, 1));

        const isSpeaking =
          this.subtitleSpeaker !== "" &&
          this.subtitleSpeaker === entry.mesh.userData.charKind;
        animateCharacter(
          entry.mesh,
          this.elapsed,
          this.monsterStun <= 0,
          isSpeaking ? voiceAmp : 0,
          this.playerPos,
          this.monsterStun <= 0 && dist < 11.5
        );
        if (this.monsterStun <= 0) {
          mPos.x += (dx / dist) * entry.speed * dt;
          mPos.z += (dz / dist) * entry.speed * dt;
          entry.mesh.rotation.y = Math.atan2(dx, dz);
          if (dist < 1.32) {
            this.audio.playRoar();
            this.mode = "caught";
            this.emitHud();
            return;
          }
        }
      }
    }

    this.audio.updateAmbience(
      this.elapsed,
      danger,
      this.chapterId === 1 && this.playerPos.z > 11.2
    );

    // Check exit door
    if (
      lvl.exitUnlocked &&
      Math.hypot(this.playerPos.x - lvl.exitPos.x, this.playerPos.z - lvl.exitPos.z) < 2.9
    ) {
      this.audio.playPickup();
      if (!this.save.completedChapters.includes(this.chapterId)) {
        this.save.completedChapters.push(this.chapterId);
      }
      if (this.chapterId === 10) {
        writeDreamSave(this.save);
        this.mode = "choice";
        this.emitHud();
        return;
      }
      const next = Math.min(10, this.chapterId + 1) as ChapterId;
      if (next > this.save.unlockedChapter) {
        this.save.unlockedChapter = next;
      }
      writeDreamSave(this.save);
      this.mode = "chapter_clear";
      this.emitHud();
    }

    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        const nextLine = this.dialogueQueue.shift();
        if (nextLine) {
          this.showSub(nextLine.text, nextLine.speaker, nextLine.dur ?? 4.0, nextLine.clipId, true);
          this.emitHud();
        } else {
          this.subtitle = "";
          this.subtitleSpeaker = "";
          if (this.dialogueDoneCb) {
            const cb = this.dialogueDoneCb;
            this.dialogueDoneCb = null;
            cb();
          }
        }
      }
    }
    void ch;
  }


  private addInventory(t: GrabTarget): void {
    if (!t.invId || !t.invName) return;
    if (!this.save.inventory.some((it) => it.id === t.invId)) {
      this.save.inventory.push({
        id: t.invId,
        name: t.invName,
        desc: t.invDesc || "",
        color: t.invColor || "#f59e0b",
      });
      writeDreamSave(this.save);
    }
  }

  private checkGenericExit(lvl: BuiltDreamChapter): void {
    const req = lvl.targets.filter(
      (x) =>
        x.kind !== "tape" &&
        x.kind !== "note" &&
        x.kind !== "save_point" &&
        x.kind !== "power_source"
    );
    if (req.length > 0 && req.every((x) => x.done) && !lvl.exitUnlocked) {
      lvl.exitUnlocked = true;
      if (lvl.exitLight) lvl.exitLight.color.setHex(0x1ee3b6);
      this.audio.playDoorOpen();
      this.showSub(
        this.chapterId === 10
          ? "تفعّلت أعمدة الاحتواء! اتجه للبوابة لتختار نهاية الليلة الأخيرة!"
          : "فُتحت البوابة! تقدّم نحو الضوء الأخضر!",
        "system",
        4.4
      );
    }
  }

  private onTargetGrabbed(t: GrabTarget, lvl: BuiltDreamChapter): void {
    if (t.kind === "save_point") {
      this.save.checkpoint = {
        chapterId: this.chapterId,
        x: this.playerPos.x,
        z: this.playerPos.z,
        label: CHAPTERS[this.chapterId - 1].title,
        savedAt: new Date().toLocaleTimeString("ar"),
      };
      writeDreamSave(this.save);
      this.audio.playPickup();
      this.showSub("تم حفظ التقدم بنجاح في نقطة الحفظ!", "system", 3.2);
      this.emitHud();
      return;
    }

    if (t.kind === "note" && t.noteId) {
      t.done = true;
      t.mesh.visible = false;
      if (!this.save.notes.includes(t.noteId)) {
        this.save.notes.push(t.noteId);
        writeDreamSave(this.save);
      }
      const meta = DREAM_NOTES.find((n) => n.id === t.noteId);
      this.audio.playKeyPickup();
      this.showSub(
        meta ? `وجدت ملاحظة: «${meta.title}» — اقرأها من قائمة الملاحظات.` : "تم التقاط ملاحظة!",
        "system",
        3.8
      );
      this.emitHud();
      return;
    }

    if (t.kind === "tape" && t.tapeId) {
      t.done = true;
      t.mesh.visible = false;
      if (!this.save.tapes.includes(t.tapeId)) {
        this.save.tapes.push(t.tapeId);
        writeDreamSave(this.save);
      }
      this.audio.playPickup();
      this.showSub("تم التقاط تسجيل صوتي! استمع إليه من أرشيف الأشرطة.", "system", 3.4);
      this.emitHud();
      return;
    }

    if (t.kind === "power_source") {
      this.powerCharged = true;
      this.audio.playZap();
      this.showSub("تم شحن الطاقة الكهربائية! أوصلها الآن إلى المحولات الخضراء الثلاثة.", "system", 3.8);
      return;
    }

    if (t.kind === "power_node" && !this.powerCharged) {
      this.showSub("يجب شحن الطاقة أولاً من المولد الأزرق!", "system", 2.8);
      return;
    }

    // ── Chapter 1 handlers ──
    if (t.kind === "generator" && !t.done) {
      t.done = true;
      this.generatorOn = true;
      if (lvl.receptionLight) lvl.receptionLight.intensity = 2.6;
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playGeneratorStart();
      this.audio.playZap();
      this.showSub("عاد التيار الكهربائي إلى صالة الاستقبال!", "system", 3.4);
      this.emitHud();
      return;
    }

    if (t.kind === "badge" && !t.done) {
      t.done = true;
      t.mesh.visible = false;
      this.hasYassinBadge = true;
      this.addInventory(t);
      this.audio.playKeyPickup();
      this.enqueueDialogue(CH1_YASSIN_BADGE_DIALOGUE);
      // Story-linked scare: Grimlock shadow & heavy footsteps down the corridor
      this.triggerJumpscare("ch1_grimlock_hall", "grimlock", "corridor_shadow", {
        tier: "secondary",
        dur: 2.35,
        distStart: 12.5,
        distEnd: 9.2,
        heavySteps: true,
      });
      this.emitHud();
      return;
    }

    if (t.kind === "reception_door" && !t.done) {
      if (!this.generatorOn || !this.hasYassinBadge) {
        const miss = !this.generatorOn && !this.hasYassinBadge
          ? "شغّل مولد الكهرباء واعثر على بطاقة ياسين أولاً!"
          : !this.generatorOn
            ? "يجب تشغيل مولد الكهرباء أولاً!"
            : "تحتاج إلى بطاقة دخول ياسين أولاً!";
        this.showSub(miss, "system", 3.2);
        return;
      }
      t.done = true;
      lvl.receptionOpen = true;
      if (lvl.receptionDoorCol) {
        lvl.colliders = lvl.colliders.filter((c) => c !== lvl.receptionDoorCol);
      }
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playDoorOpen();
      this.showSub("انفتح باب الاستقبال! ادخل لتشغيل نظام المراقبة.", "system", 3.6);
      // Story-linked scare: Vexor face peeks briefly as the door slides open
      this.triggerJumpscare("ch1_door_vexor", "vexor", "door_peek", {
        tier: "core",
        dur: 1.35,
        worldPos: new THREE.Vector3(1.15, 0, -4.6),
        slideOffset: new THREE.Vector3(2.4, 0, 0),
      });
      this.emitHud();
      return;
    }

    if (t.kind === "surveillance" && !t.done) {
      if (!lvl.receptionOpen) {
        this.showSub("افتح باب الاستقبال أولاً!", "system", 2.8);
        return;
      }
      t.done = true;
      this.turnTargetOn(t, 0x3b82f6);
      this.vexorScreen = true;
      if (lvl.surveillanceScreenMat) {
        lvl.surveillanceScreenMat.map = this.tex.vexorScreenTex;
        lvl.surveillanceScreenMat.color.setHex(0xffffff);
        lvl.surveillanceScreenMat.needsUpdate = true;
      }
      this.audio.playZap();
      this.audio.playTensionSting();
      this.enqueueDialogue(CH1_VEXOR_DIALOGUE, () => {
        this.vexorScreen = false;
        this.surveillanceDone = true;
        if (lvl.surveillanceScreenMat) {
          lvl.surveillanceScreenMat.map = null;
          lvl.surveillanceScreenMat.color.setHex(0x05090e);
          lvl.surveillanceScreenMat.needsUpdate = true;
        }
        if (lvl.footprintsGroup) lvl.footprintsGroup.visible = true;
        lvl.exitUnlocked = true;
        if (lvl.exitLight) lvl.exitLight.color.setHex(0x1ee3b6);
        this.audio.playDoorClose();
        this.audio.playTensionSting();
        // Signature Ch 1 scare: Vexor appears behind the player right as the screen cuts out!
        this.triggerJumpscare("ch1_surv_behind", "vexor", "behind_player", {
          tier: "core",
          dur: 1.45,
          distStart: 2.8,
          distEnd: 1.9,
        });
        this.showSub("انطفأت الشاشة… التفت خلفك! آثار أقدام صغيرة لم تكن موجودة قبل لحظات.", "system", 5.5);
        this.emitHud();
      });
      return;
    }

    // ── Chapter 2 handlers ──
    if (t.kind === "elec_panel" && !t.done) {
      t.done = true;
      this.elecPanelFixed = true;
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playZap();
      this.showSub("أُصلحت لوحة الكهرباء! شغّل خطوط الإنتاج الثلاثة وحل لغز الألوان.", "system", 3.8);
      // Ch 2: Vexor silently appears behind the factory control window / dark corner
      this.triggerJumpscare("ch2_panel_vexor", "vexor", "behind_glass", {
        tier: "secondary",
        dur: 3.1,
        distStart: 9.2,
        distEnd: 8.6,
        sideOffset: -1.8,
      });
      this.emitHud();
      return;
    }

    if (t.kind === "prod_line" && !t.done) {
      if (!this.elecPanelFixed) {
        this.showSub("أصلح لوحة الكهرباء أولاً!", "system", 2.8);
        return;
      }
      t.done = true;
      const idx = t.lineIndex ?? 0;
      lvl.conveyorRunning[idx] = true;
      if (lvl.conveyorLights[idx]) lvl.conveyorLights[idx].color.setHex(0x1ee3b6);
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playZap();
      const runningCount = lvl.conveyorRunning.filter(Boolean).length;
      this.showSub(`تم تشغيل خط الإنتاج (${runningCount}/3)!`, "system", 2.8);
      this.emitHud();
      return;
    }

    if (t.kind === "machine_part" && !t.done) {
      t.done = true;
      t.mesh.visible = false;
      this.addInventory(t);
      this.audio.playPickup();
      const found = lvl.targets.filter((x) => x.kind === "machine_part" && x.done).length;
      this.showSub(`وجدت قطعة آلة مفقودة (${found}/2)!`, "adam", 2.8);
      this.emitHud();
      return;
    }

    if (t.kind === "color_btn") {
      if (this.colorSolved) return;
      if (!this.elecPanelFixed) {
        this.showSub("أصلح لوحة الكهرباء أولاً لتفعيل لوحة الألوان!", "system", 2.8);
        return;
      }
      const key = t.colorKey;
      if (!key) return;
      const expected = ["blue", "red", "green", "yellow"];
      this.colorSeq.push(key);
      const ok = this.colorSeq.every((c, i) => c === expected[i]);
      if (!ok) {
        this.colorSeq = [];
        this.audio.playUiError();
        this.showSub("ترتيب خاطئ! اضغط: أزرق ← أحمر ← أخضر ← أصفر.", "system", 3.4);
      } else if (this.colorSeq.length === expected.length) {
        this.colorSolved = true;
        lvl.targets.filter((x) => x.kind === "color_btn").forEach((b) => {
          b.done = true;
        });
        Object.values(lvl.colorBtnMats).forEach((m) => {
          m.emissiveIntensity = 1.6;
        });
        this.audio.playPickup();
        this.showSub("تم حل لغز الألوان بنجاح!", "system", 3.4);
      } else {
        this.audio.playZap();
      }
      this.emitHud();
      return;
    }

    if (t.kind === "control_room" && !t.done) {
      const linesDone = lvl.targets.filter((x) => x.kind === "prod_line" && x.done).length;
      const partsDone = lvl.targets.filter((x) => x.kind === "machine_part" && x.done).length;
      if (!this.elecPanelFixed || linesDone < 3 || partsDone < 2 || !this.colorSolved) {
        this.showSub("أكمل إصلاح اللوحة وتشغيل الخطوط الثلاثة والقطع ولغز الألوان أولاً!", "system", 3.6);
        return;
      }
      t.done = true;
      lvl.controlOpen = true;
      if (lvl.controlDoorCol) {
        lvl.colliders = lvl.colliders.filter((c) => c !== lvl.controlDoorCol);
      }
      this.turnTargetOn(t, 0x1ee3b6);
      if (lvl.vexorCutscene) {
        lvl.vexorCutscene.visible = true;
        lvl.vexorCutscene.position.set(0, 0, -18.8);
      }
      this.vexorVanishTimer = 13.5;
      this.audio.playDoorOpen();
      this.audio.playTensionSting();
      this.triggerJumpscare("ch2_ctrl_rush", "vexor", "front_rush", {
        tier: "core",
        dur: 1.25,
        distStart: 7.5,
        distEnd: 2.3,
      });
      this.enqueueDialogue(CH2_VEXOR_DIALOGUE, () => {
        lvl.exitUnlocked = true;
        if (lvl.exitLight) lvl.exitLight.color.setHex(0x1ee3b6);
        this.showSub("اختفى VEXOR خلف الباب… تقدّم نحو المخرج!", "system", 4.2);
        this.emitHud();
      });
      return;
    }

    // ── Chapters 3–10 specialized puzzle handlers ──
    if (t.kind === "fuse" && !t.done) {
      t.done = true;
      t.mesh.visible = false;
      this.addInventory(t);
      this.audio.playKeyPickup();
      const found = lvl.targets.filter((x) => x.kind === "fuse" && x.done).length;
      this.showSub(`وجدت مصهراً كهربائياً (${found}/3)!`, "adam", 2.8);
      if (found === 1) {
        // Ch 3: Jinx bursts in during fuse inspection with erratic laugh
        this.triggerJumpscare("ch3_fuse_jinx", "jinx", "inspect_pop", {
          tier: "core",
          dur: 1.3,
          distStart: 4.5,
          distEnd: 2.1,
        });
      }
      this.emitHud();
      return;
    }

    if (t.kind === "carousel_switch" && !t.done) {
      const fusesDone = lvl.targets.filter((x) => x.kind === "fuse" && x.done).length;
      if (fusesDone < 3) {
        this.showSub(`اجمع المصاهر الكهربائية الثلاثة أولاً (${fusesDone}/3)!`, "system", 3.2);
        return;
      }
      t.done = true;
      this.carouselOn = true;
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playGeneratorStart();
      this.showSub("عاد مولّد الأرجوحة للعمل! فُتح مصعد مدرسة الشخصيات!", "system", 4.0);
      this.checkGenericExit(lvl);
      this.emitHud();
      return;
    }

    if (t.kind === "code_btn") {
      if (this.codeSolved || t.codeNum == null) return;
      const expected = this.chapterId === 6 ? [2, 4, 1, 3] : [1, 2, 3, 4];
      this.codeSeq.push(t.codeNum);
      const ok = this.codeSeq.every((num, i) => num === expected[i]);
      if (!ok) {
        this.codeSeq = [];
        this.audio.playUiError();
        this.showSub(
          this.chapterId === 6
            ? "رمز خاطئ! جرّب: 2 ← 4 ← 1 ← 3."
            : "ترتيب خاطئ! اضغط الخزائن: 1 ← 2 ← 3 ← 4.",
          "system",
          3.4
        );
      } else if (this.codeSeq.length === expected.length) {
        this.codeSolved = true;
        lvl.targets
          .filter((x) => x.kind === "code_btn")
          .forEach((b) => {
            b.done = true;
            this.turnTargetOn(b, 0x1ee3b6);
          });
        this.audio.playPickup();
        this.showSub(
          this.chapterId === 6
            ? "فُتحت خزنة الأرشيف المفقود بنجاح!"
            : "تم فتح لغز الخزائن! التقط مفتاح المدرسة الآن.",
          "system",
          3.6
        );
        this.checkGenericExit(lvl);
      } else {
        this.audio.playZap();
      }
      this.emitHud();
      return;
    }

    if (
      (t.kind === "school_key" ||
        t.kind === "archive_file" ||
        t.kind === "turbine_key" ||
        t.kind === "core_key") &&
      !t.done
    ) {
      t.done = true;
      t.mesh.visible = false;
      this.addInventory(t);
      this.audio.playKeyPickup();
      this.showSub(`تمت إضافة «${t.invName || t.label}» إلى الحقيبة!`, "adam", 3.0);
      if (t.kind === "archive_file" && !this.triggeredScares.has("ch6_archive_vexor")) {
        this.triggerJumpscare("ch6_archive_vexor", "vexor", "behind_player", {
          tier: "core",
          dur: 1.35,
          distStart: 3.1,
          distEnd: 2.0,
        });
      } else if (t.kind === "turbine_key" && !this.triggeredScares.has("ch8_turbine_jinx")) {
        this.triggerJumpscare("ch8_turbine_jinx", "jinx", "door_peek", {
          tier: "core",
          dur: 1.35,
          distStart: 5.5,
          distEnd: 2.8,
          sideOffset: 1.6,
        });
      } else if (t.kind === "core_key" && !this.triggeredScares.has("ch9_core_moon")) {
        this.triggerJumpscare("ch9_core_moon", "moon", "dark_corner", {
          tier: "core",
          dur: 2.2,
          distStart: 11.0,
          distEnd: 8.8,
        });
      }
      this.checkGenericExit(lvl);
      this.emitHud();
      return;
    }

    if (t.kind === "junction" && !t.done) {
      const tkDone = lvl.targets.filter((x) => x.kind === "turbine_key" && x.done).length;
      if (t.id === "ch8_j_3" && tkDone < 2) {
        this.showSub(`أحضر مفتاحَي التوربين أولاً لتشغيل مصعد الغرفة صفر (${tkDone}/2)!`, "system", 3.4);
        return;
      }
      t.done = true;
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playZap();
      this.showSub(`تم تشغيل ${t.label}!`, "system", 2.8);
      this.checkGenericExit(lvl);
      this.emitHud();
      return;
    }

    if (t.kind === "pillar" && !t.done) {
      t.done = true;
      this.turnTargetOn(t, 0x1ee3b6);
      this.audio.playZap();
      const doneCount = lvl.targets.filter((x) => x.kind === "pillar" && x.done).length;
      this.showSub(`تم تفعيل عمود الاحتواء (${doneCount}/4)!`, "system", 3.0);
      if (doneCount === 1) {
        this.triggerJumpscare("ch10_p1_jinx", "jinx", "front_rush", {
          tier: "core",
          dur: 1.2,
          distStart: 6.5,
          distEnd: 2.1,
        });
      } else if (doneCount === 2) {
        this.triggerJumpscare("ch10_p2_vexor", "vexor", "behind_player", {
          tier: "secondary",
          dur: 1.3,
          distStart: 3.0,
          distEnd: 1.9,
        });
      } else if (doneCount === 3) {
        this.triggerJumpscare("ch10_p3_moon", "moon", "dark_corner", {
          tier: "core",
          dur: 2.1,
          distStart: 11.5,
          distEnd: 9.0,
        });
      }
      this.checkGenericExit(lvl);
      this.emitHud();
      return;
    }

    if (!t.done) {
      t.done = true;
      if (t.kind === "keycard" || t.kind === "cell" || t.kind === "memory") {
        t.mesh.visible = false;
        this.addInventory(t);
      } else {
        this.turnTargetOn(t, 0x1ee3b6);
      }
      this.audio.playZap();
      this.checkGenericExit(lvl);
      this.emitHud();
    }
  }

  private turnTargetOn(t: GrabTarget, hex: number): void {
    t.mesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      }
    });
  }

  private buildTasks(): DreamTask[] {
    const lvl = this.chapter;
    if (!lvl) return [];
    if (this.chapterId === 1) {
      return [
        { id: "gen", label: "تشغيل مولد الكهرباء", done: this.generatorOn },
        { id: "badge", label: "العثور على بطاقة الدخول (ياسين)", done: this.hasYassinBadge },
        { id: "door", label: "فتح باب الاستقبال", done: lvl.receptionOpen },
        { id: "surv", label: "تشغيل نظام المراقبة", done: this.surveillanceDone },
      ];
    }
    if (this.chapterId === 2) {
      const linesDone = lvl.targets.filter((x) => x.kind === "prod_line" && x.done).length;
      const partsDone = lvl.targets.filter((x) => x.kind === "machine_part" && x.done).length;
      return [
        { id: "panel", label: "إصلاح لوحة الكهرباء", done: this.elecPanelFixed },
        { id: "lines", label: `تشغيل خطوط الإنتاج (${linesDone}/3)`, done: linesDone >= 3 },
        { id: "parts", label: `قطع الآلة المفقودة (${partsDone}/2)`, done: partsDone >= 2 },
        { id: "color", label: "حل لغز الألوان", done: this.colorSolved },
        { id: "ctrl", label: "فتح غرفة التحكم", done: lvl.controlOpen },
      ];
    }
    if (this.chapterId === 3) {
      const fuses = lvl.targets.filter((x) => x.kind === "fuse" && x.done).length;
      const sw = lvl.targets.some((x) => x.kind === "carousel_switch" && x.done);
      return [
        { id: "fuses", label: `جمع المصاهر (${fuses}/3)`, done: fuses >= 3 },
        { id: "car", label: "تشغيل مولّد الملاهي", done: sw },
      ];
    }
    if (this.chapterId === 4) {
      const key = lvl.targets.some((x) => x.kind === "school_key" && x.done);
      return [
        { id: "code4", label: "حل لغز الخزائن (1←2←3←4)", done: this.codeSolved },
        { id: "skey", label: "التقاط مفتاح المدرسة", done: key },
      ];
    }
    if (this.chapterId === 5) {
      const nodes = lvl.targets.filter((x) => x.kind === "power_node" && x.done).length;
      return [
        { id: "pwr", label: "شحن الطاقة الزرقاء", done: this.powerCharged },
        { id: "nodes", label: `تفعيل محولات المختبر (${nodes}/3)`, done: nodes >= 3 },
      ];
    }
    if (this.chapterId === 6) {
      const files = lvl.targets.filter((x) => x.kind === "archive_file" && x.done).length;
      return [
        { id: "files", label: `جمع الملفات السرية (${files}/2)`, done: files >= 2 },
        { id: "code6", label: "فتح الخزنة (2←4←1←3)", done: this.codeSolved },
      ];
    }
    if (this.chapterId === 8) {
      const tks = lvl.targets.filter((x) => x.kind === "turbine_key" && x.done).length;
      const jcs = lvl.targets.filter((x) => x.kind === "junction" && x.done).length;
      return [
        { id: "tks", label: `مفاتيح التوربين (${tks}/2)`, done: tks >= 2 },
        { id: "jcs", label: `محولات النفق (${jcs}/3)`, done: jcs >= 3 },
      ];
    }
    const ch = CHAPTERS[this.chapterId - 1];
    const req = lvl.targets.filter(
      (x) =>
        x.kind !== "tape" &&
        x.kind !== "note" &&
        x.kind !== "save_point" &&
        x.kind !== "power_source"
    );
    const done = req.filter((x) => x.done).length;
    return [
      {
        id: "obj",
        label: `${ch.targetLabel} (${done}/${req.length || ch.targetCount})`,
        done: done >= (req.length || ch.targetCount),
      },
    ];
  }

  private emitHud(): void {
    const ch = CHAPTERS[this.chapterId - 1];
    const lvl = this.chapter;
    const tasks = this.buildTasks();
    const done = tasks.filter((x) => x.done).length;
    const total = tasks.length || ch.targetCount;

    let minDist = 20;
    if (lvl) {
      if (lvl.monster && lvl.monsterActive) {
        minDist = Math.min(
          minDist,
          Math.hypot(this.playerPos.x - lvl.monster.position.x, this.playerPos.z - lvl.monster.position.z)
        );
      }
      for (const em of lvl.extraMonsters) {
        minDist = Math.min(
          minDist,
          Math.hypot(this.playerPos.x - em.mesh.position.x, this.playerPos.z - em.mesh.position.z)
        );
      }
    }

    this.onHud({
      mode: this.mode,
      chapterId: this.chapterId,
      chapterTitle: ch.title,
      objective: ch.objective,
      targetLabel: ch.targetLabel,
      targetDone: done,
      targetTotal: total,
      tasks,
      vexorScreen: this.vexorScreen,
      colorSeq: [...this.colorSeq],
      colorHint: this.chapterId === 2 && !this.colorSolved ? "أزرق ← أحمر ← أخضر ← أصفر" : "",
      codeSeq: [...this.codeSeq],
      codeHint:
        !this.codeSolved && this.chapterId === 4
          ? "1 ← 2 ← 3 ← 4"
          : !this.codeSolved && this.chapterId === 6
            ? "2 ← 4 ← 1 ← 3"
            : "",
      stamina: Math.round(this.stamina),
      crouching: this.crouching,
      flashlightOn: this.flashlightOn,
      powerCharged: this.powerCharged,
      danger: lvl && (lvl.monster || lvl.extraMonsters.length > 0) ? THREE.MathUtils.clamp(1 - minDist / 18, 0, 1) : 0,
      subtitle: this.subtitle,
      subtitleSpeaker: this.subtitleSpeaker,
      prompt: this.prompt,
      tapes: [...this.save.tapes],
      notes: [...this.save.notes],
      inventory: [...this.save.inventory],
      completedChapters: [...this.save.completedChapters],
      unlockedChapter: this.save.unlockedChapter,
      hasSave: Boolean(this.save.checkpoint),
      saveLabel: this.save.checkpoint ? this.save.checkpoint.label : "",
      ending: this.ending,
      muted: this.audio.isMuted(),
      audioSettings: this.audio.getSettings(),
      horrorSettings: { ...this.horrorSettings },
      scareFlash: this.horrorSettings.disableFlashes ? 0 : this.scareFlash,
      scareBlur: this.scareBlur,
      displaySettings: { ...this.displaySettings },
      displayStats: {
        fps: this.measuredFps,
        drawCalls: this.renderer.info.render.calls,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        weakGpu: this.weakGpu,
        gpuName: this.gpuName,
        maxAnisotropy: this.maxAnisotropy,
        displayW: this.activeDisplayW,
        displayH: this.activeDisplayH,
        internalW: this.activeInternalW,
        internalH: this.activeInternalH,
        effectiveScale: this.effectiveScale,
        estVramMb: this.estVramMb,
        vramBudgetMb: this.vramBudgetMb,
        dynamicAdjusted: this.dynamicAdjusted,
        vramGuardActive: this.vramGuardActive,
        nativeScreenW: this.nativeScreenW,
        nativeScreenH: this.nativeScreenH,
        supportedResolutions: [...this.supportedResolutions],
      },
      musicMood: this.audio.getMusicMood(),
      gamepadConnected: this.gamepadConnected,
      introSec: Math.ceil(this.introSec),
      loadingPct: Math.round(this.loadingPct),
      loadingTip: this.loadingTip,
    });
  }

  // ── Advanced Lazy-Loaded 3D Jumpscare Engine (VRAM-Safe) ──
  private checkZoneJumpscares(): void {
    if (this.scareCooldown > 0 || this.activeScare) return;
    if (this.chapterId === 3 && this.playerPos.z < 2 && this.playerPos.z > -6) {
      this.triggerJumpscare("ch3_zone_jinx", "jinx", "dark_corner", {
        tier: "extra",
        dur: 2.1,
        distStart: 8.5,
        distEnd: 6.4,
        sideOffset: -2.2,
      });
    } else if (this.chapterId === 4 && this.playerPos.z < 1 && this.playerPos.z > -8) {
      this.triggerJumpscare("ch4_zone_grimlock", "grimlock", "corridor_shadow", {
        tier: "core",
        dur: 2.6,
        distStart: 12.2,
        distEnd: 8.5,
        heavySteps: true,
      });
    } else if (this.chapterId === 5 && this.powerCharged && this.playerPos.z < 4) {
      this.triggerJumpscare("ch5_zone_vexor", "vexor", "behind_glass", {
        tier: "secondary",
        dur: 2.9,
        distStart: 8.8,
        distEnd: 7.4,
        sideOffset: 1.5,
      });
    } else if (this.chapterId === 7 && this.playerPos.z < 5 && this.playerPos.z > -4) {
      this.triggerJumpscare("ch7_zone_moon", "moon", "front_rush", {
        tier: "core",
        dur: 2.25,
        distStart: 13.5,
        distEnd: 9.8,
      });
    }
  }

  private triggerJumpscare(
    id: string,
    kind: JumpscareKind,
    style: JumpscareStyle,
    opts?: {
      tier?: "core" | "secondary" | "extra";
      dur?: number;
      distStart?: number;
      distEnd?: number;
      sideOffset?: number;
      worldPos?: THREE.Vector3;
      slideOffset?: THREE.Vector3;
      heavySteps?: boolean;
    }
  ): void {
    if (this.triggeredScares.has(id)) return;
    const tier = opts?.tier ?? "core";
    const intensity = this.horrorSettings.scareIntensity;
    if (intensity === "low" && tier !== "core") return;
    if (intensity === "normal" && tier === "extra") return;
    if (this.scareCooldown > 0 && tier !== "core") return;

    this.triggeredScares.add(id);
    this.clearActiveScare();

    // Compute camera forward/right vectors on ground plane
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);

    const distStart = opts?.distStart ?? (style === "corridor_shadow" ? 12 : style === "behind_glass" ? 9 : 6);
    const distEnd = opts?.distEnd ?? (style === "front_rush" ? 2.1 : style === "behind_player" ? 1.9 : distStart - 1.2);
    const side = opts?.sideOffset ?? 0;

    const startPos = new THREE.Vector3();
    const endPos = new THREE.Vector3();

    if (opts?.worldPos) {
      startPos.copy(opts.worldPos);
      endPos.copy(opts.worldPos).add(opts.slideOffset || new THREE.Vector3(0, 0, 0));
    } else if (style === "behind_player") {
      startPos.set(
        this.playerPos.x - fx * distStart + rx * side,
        0,
        this.playerPos.z - fz * distStart + rz * side
      );
      endPos.set(
        this.playerPos.x - fx * distEnd + rx * side,
        0,
        this.playerPos.z - fz * distEnd + rz * side
      );
    } else {
      startPos.set(
        this.playerPos.x + fx * distStart + rx * side,
        0,
        this.playerPos.z + fz * distStart + rz * side
      );
      endPos.set(
        this.playerPos.x + fx * distEnd + rx * side,
        0,
        this.playerPos.z + fz * distEnd + rz * side
      );
    }

    // Clamp inside chapter bounds so the 3D monster stays inside real rooms
    if (this.chapter) {
      const b = this.chapter.bounds;
      startPos.x = THREE.MathUtils.clamp(startPos.x, b.minX + 0.6, b.maxX - 0.6);
      startPos.z = THREE.MathUtils.clamp(startPos.z, b.minZ + 0.6, b.maxZ - 0.6);
      endPos.x = THREE.MathUtils.clamp(endPos.x, b.minX + 0.6, b.maxX - 0.6);
      endPos.z = THREE.MathUtils.clamp(endPos.z, b.minZ + 0.6, b.maxZ - 0.6);
    }

    // Lazy-build ONLY the triggered monster rig (strict 2GB VRAM policy)
    const mesh =
      kind === "vexor"
        ? buildVexor(this.tex)
        : kind === "grimlock"
          ? buildGrimlock(this.tex)
          : kind === "jinx"
            ? buildJinx(this.tex)
            : buildMrMoon(this.tex);

    if (kind === "moon") {
      mesh.scale.setScalar(0.55); // Dramatic hall reveal scale
    }
    mesh.position.copy(startPos);
    const baseYaw = Math.atan2(this.playerPos.x - startPos.x, this.playerPos.z - startPos.z);
    mesh.rotation.y = baseYaw;
    mesh.name = "active_jumpscare_rig";

    // Temporary rim/flash light on the scare monster (respects disableFlashes)
    const lightColor =
      kind === "vexor" ? 0x60a5fa : kind === "grimlock" ? 0xf59e0b : kind === "jinx" ? 0xef4444 : 0xf472b6;
    const flashPeak = this.horrorSettings.disableFlashes
      ? 0
      : style === "front_rush" || style === "behind_player"
        ? 5.2
        : style === "inspect_pop"
          ? 4.0
          : 2.8;
    const light = new THREE.PointLight(lightColor, flashPeak, 12, 1.4);
    light.position.set(0, kind === "moon" ? 3.0 : 2.1, 1.3);
    mesh.add(light);

    this.scene.add(mesh);

    const dur =
      opts?.dur ??
      (style === "corridor_shadow" || style === "behind_glass" ? 2.7 : 1.35);
    const fovKick =
      style === "front_rush" || style === "behind_player"
        ? 16
        : style === "inspect_pop" || style === "door_peek"
          ? 11
          : 6;
    const shakeScale =
      style === "front_rush" || style === "behind_player"
        ? 1.0
        : style === "inspect_pop"
          ? 0.72
          : 0.35;

    this.activeScare = {
      kind,
      style,
      mesh,
      light,
      elapsed: 0,
      dur,
      startPos,
      endPos,
      vanishOnApproach: style === "behind_glass" || style === "corridor_shadow",
      fovKick,
      shakeScale,
      flashPeak,
      baseYaw,
      fadingOut: false,
    };
    this.scareCooldown = style === "behind_glass" ? 4.5 : 6.0;
    this.scareFlash = this.horrorSettings.disableFlashes
      ? 0
      : style === "front_rush" || style === "behind_player"
        ? 0.72
        : 0.42;
    this.scareBlur = style === "front_rush" || style === "behind_player" ? 0.85 : 0.48;

    // Synchronized cinematic 3D audio + hard music duck
    const wPos = { x: startPos.x, y: 1.7, z: startPos.z };
    if (opts?.heavySteps) {
      this.audio.playHeavySteps(4, wPos, this.horrorSettings.scareVolume);
    }
    this.audio.playJumpscare(kind, this.horrorSettings.scareVolume, wPos);
    this.emitHud();
  }

  private updateActiveScare(dt: number, _lvl: BuiltDreamChapter): void {
    // Decay subtle CSS flash/edge-blur overlay quickly
    if (this.scareFlash > 0) this.scareFlash = Math.max(0, this.scareFlash - dt * 2.4);
    if (this.scareBlur > 0) this.scareBlur = Math.max(0, this.scareBlur - dt * 1.4);

    const sc = this.activeScare;
    if (!sc) return;

    sc.elapsed += dt;
    const p = Math.min(1, sc.elapsed / sc.dur);

    // Vanish cleanly if player approaches a behind-glass/shadow scare
    if (sc.vanishOnApproach && !sc.fadingOut) {
      const dist = Math.hypot(
        this.playerPos.x - sc.mesh.position.x,
        this.playerPos.z - sc.mesh.position.z
      );
      if (dist < 4.2 && sc.elapsed > 0.35) {
        sc.fadingOut = true;
        sc.elapsed = Math.max(sc.elapsed, sc.dur - 0.32);
      }
    }

    // Smooth ease-out lunge/peek movement
    const moveT =
      sc.style === "door_peek"
        ? p < 0.25
          ? p / 0.25
          : p > 0.72
            ? 1 - (p - 0.72) / 0.28
            : 1
        : 1 - Math.pow(1 - Math.min(1, p * 1.45), 3);
    sc.mesh.position.lerpVectors(sc.startPos, sc.endPos, THREE.MathUtils.clamp(moveT, 0, 1));

    // Keep monster facing player with eerie frantic twitch on high-intensity scares
    const faceYaw = Math.atan2(
      this.playerPos.x - sc.mesh.position.x,
      this.playerPos.z - sc.mesh.position.z
    );
    const twitch =
      sc.style === "front_rush" || sc.style === "inspect_pop" || sc.style === "behind_player"
        ? Math.sin(sc.elapsed * 34) * 0.09
        : Math.sin(sc.elapsed * 3.5) * 0.04;
    sc.mesh.rotation.y = faceYaw + twitch;

    // Articulated 3D skeletal scare animation (jaw wide open, rapid eyes/fingers/arms!)
    const mouthSpike =
      sc.style === "corridor_shadow" || sc.style === "behind_glass"
        ? 0.22 + Math.sin(sc.elapsed * 4) * 0.08
        : 0.92 + Math.sin(sc.elapsed * 22) * 0.08;
    animateCharacter(
      sc.mesh,
      sc.elapsed * (sc.style === "front_rush" || sc.style === "inspect_pop" ? 2.6 : 1.1),
      sc.style === "front_rush",
      mouthSpike,
      this.camera.position,
      sc.style === "front_rush" || sc.style === "inspect_pop"
    );

    // Subtle strobing flash light (always 0 when disableFlashes is on)
    if (this.horrorSettings.disableFlashes) {
      sc.light.intensity = 0;
    } else {
      const flicker = Math.sin(sc.elapsed * 42) > -0.25 ? 1 : 0.25;
      sc.light.intensity = sc.flashPeak * Math.max(0.15, 1 - p * 0.72) * flicker;
    }

    if (sc.elapsed >= sc.dur) {
      this.clearActiveScare();
    }
  }

  private clearActiveScare(): void {
    if (!this.activeScare) return;
    const sc = this.activeScare;
    this.activeScare = null;
    this.scene.remove(sc.mesh);
    sc.mesh.remove(sc.light);
    sc.light.dispose?.();
    disposeChapterGroup(sc.mesh);
    this.renderer.renderLists.dispose();
    this.scareFlash = 0;
    this.scareBlur = 0;
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelFrame();
    this.resizeObs.disconnect();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("gamepadconnected", this.onPadConn);
    window.removeEventListener("gamepaddisconnected", this.onPadDisc);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.renderer.domElement.removeEventListener("contextmenu", this.onCtxMenu);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.ctxLost);
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.ctxRest);
    this.clearActiveScare();
    if (this.chapter) {
      this.chapter.disposeExtra();
      disposeChapterGroup(this.chapter.group);
    }
    if (this.smaaPass) {
      this.smaaPass.dispose();
      this.smaaPass = null;
    }
    this.composer?.dispose();
    this.audio.dispose();
    this.tex.dispose();
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
