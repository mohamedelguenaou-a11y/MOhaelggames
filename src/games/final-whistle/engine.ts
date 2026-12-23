import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { HorrorAudio } from "./audio";
import { buildLevel, BuiltLevel } from "./levels";
import {
  buildCookie,
  buildZaabool,
  buildSilentReferee,
  buildSoccerBall,
  CookieRig,
  RefereeRig,
  ZaaboolRig,
} from "./models";
import { createTextures, TextureBundle } from "./textures";
import {
  GameMode,
  HudSnapshot,
  InputState,
  loadSave,
  MEMORY_FLASHES,
  MemoryFlash,
  SaveData,
  StageId,
  STAGES,
  writeSave,
} from "./types";

interface StuffingParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface RippleRing {
  mesh: THREE.Mesh;
  age: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class FinalWhistleEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private flashlight: THREE.SpotLight;
  private tex: TextureBundle;
  private audio = new HorrorAudio();

  private mode: GameMode = "menu";
  private stageId: StageId = 1;
  private level: BuiltLevel | null = null;
  private zaabool: ZaaboolRig;
  private cookie: CookieRig;
  private referee: RefereeRig | null = null;
  private ball: THREE.Mesh;

  private save: SaveData;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private disposed = false;

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 14);
  private yaw = 0;
  private pitch = 0;
  private velY = 0;
  private grounded = true;
  private stamina = 100;
  private breath = 100;
  private crouching = false;
  private holdingBreath = false;
  private hidden = false;
  private stepDist = 0;
  private cameraShake = 0;
  private slowTimer = 0;

  // Zaabool AI
  private zPos = new THREE.Vector3(0, 0, -10);
  private zYaw = 0;
  private zStun = 0;
  private zAlertPos: THREE.Vector3 | null = null;
  private zAlertTimer = 0;
  private zPatrolIdx = 0;
  private zStompTimer = 0;
  private zLockerTimer = 3;
  private zMimicTimer = 7;

  // Referee whistle state
  private whistleState: "idle" | "warn" | "freeze" = "idle";
  private whistleTimer = 9;
  private refereeFrenzy = false;

  // Stage 6 blackout cycle
  private lightOn = true;
  private blackoutTimer = 4.6;

  // Ball projectile state
  private ballActive = false;
  private ballPos = new THREE.Vector3();
  private ballVel = new THREE.Vector3();
  private ballCooldown = 0;

  // Stage 7 Penalty shootout
  private penaltyGoals = 0;
  private readonly penaltyMaxGoals = 5;
  private penaltyMisses = 0;
  private readonly penaltyMaxMisses = 3;
  private penaltyAimX = 0;
  private penaltyCharging = false;
  private penaltyCharge = 0;
  private penaltyResult: "" | "goal" | "saved" | "miss" = "";
  private penaltyResultTimer = 0;
  private penaltyBallFlying = false;
  private penaltyDiveDir = 0;
  private memoryFlash: MemoryFlash | null = null;
  private memoryTimer = 0;

  // FX pools
  private particles: StuffingParticle[] = [];
  private ripples: RippleRing[] = [];

  // Subtitle / Cookie hints
  private subtitle = "";
  private subtitleSpeaker: HudSnapshot["subtitleSpeaker"] = "";
  private subtitleTimer = 0;
  private interactPrompt = "";
  private noiseLevel = 0;
  private lastVibe = 0;

  // Input buffers
  private keys = new Set<string>();
  private touch: InputState = {
    moveX: 0,
    moveZ: 0,
    lookX: 0,
    lookY: 0,
    sprint: false,
    kick: false,
    holdBreath: false,
    crouch: false,
    jump: false,
    interact: false,
  };
  private prevKick = false;
  private prevJump = false;
  private prevCrouch = false;
  private prevInteract = false;
  private prevPause = false;
  private dragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private gamepadConnected = false;
  private gamepadName = "";

  private resizeObserver: ResizeObserver;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.save = loadSave();
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050608);
    this.scene.fog = new THREE.FogExp2(0x050608, 0.06);

    // Mandatory studio environment map for metallic reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(72, w / h, 0.1, 120);
    this.renderer.setSize(w, h, false);

    // Player flashlight mounted to camera
    this.flashlight = new THREE.SpotLight(0xfff0d4, 2.8, 34, Math.PI / 5.0, 0.55, 1.35);
    this.flashlight.position.set(0.18, -0.14, 0.05);
    this.flashlight.target.position.set(0, -0.05, -10);
    this.camera.add(this.flashlight, this.flashlight.target);
    this.scene.add(this.camera);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.tex = createTextures(maxAniso);

    this.zaabool = buildZaabool(this.tex, !this.isSoftwareGl);
    this.scene.add(this.zaabool.root);

    this.cookie = buildCookie();
    this.scene.add(this.cookie.root);

    this.ball = buildSoccerBall(this.tex);
    this.ball.visible = false;
    this.scene.add(this.ball);

    // Load Stage 1 backdrop immediately for live 3D menu view
    this.loadStage(1, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.cancelFrame();
    };
    this.contextRestoredHandler = () => {
      this.scheduleNext();
    };
    this.renderer.domElement.addEventListener("webglcontextlost", this.contextLostHandler);
    this.renderer.domElement.addEventListener(
      "webglcontextrestored",
      this.contextRestoredHandler
    );

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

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
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : 1;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNext(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(() => this.tick(), 16);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private bindEvents(): void {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("gamepadconnected", this.onPadConnect);
    window.addEventListener("gamepaddisconnected", this.onPadDisconnect);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    document.addEventListener("mousemove", this.onMouseMove);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.code;
    this.keys.add(k);
    if (k === "Escape" && (this.mode === "playing" || this.mode === "paused")) {
      this.togglePause();
    }
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(k) &&
      this.mode === "playing"
    ) {
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPadConnect = (e: GamepadEvent) => {
    this.gamepadConnected = true;
    this.gamepadName = e.gamepad.id.slice(0, 28);
    this.emitHud();
  };

  private onPadDisconnect = () => {
    this.gamepadConnected = false;
    this.gamepadName = "";
    this.emitHud();
  };

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.mode !== "playing") return;
    if (e.pointerType === "mouse" && e.button === 0) {
      // Allow drag-to-look everywhere (smooth inside sandboxed iframes too!)
      this.dragging = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.mode !== "playing") return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    if (this.stageId === 7) {
      this.penaltyAimX = THREE.MathUtils.clamp(this.penaltyAimX + dx * 0.005, -1, 1);
    } else {
      this.yaw -= dx * 0.0042;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0036, -0.78, 0.72);
    }
  };

  private onPointerUp = () => {
    this.dragging = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement === this.renderer.domElement && this.mode === "playing") {
      if (this.stageId === 7) {
        this.penaltyAimX = THREE.MathUtils.clamp(this.penaltyAimX + e.movementX * 0.0045, -1, 1);
      } else {
        this.yaw -= e.movementX * 0.0028;
        this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0024, -0.78, 0.72);
      }
    }
  };

  // Public API for React wrapper
  public startStage(id: StageId): void {
    this.audio.unlock();
    this.loadStage(id, false);
    this.mode = "playing";
    this.emitHud();
  }

  public restartStage(): void {
    this.startStage(this.stageId);
  }

  public nextStage(): void {
    const next = Math.min(7, this.stageId + 1) as StageId;
    this.startStage(next);
  }

  public returnToMenu(): void {
    this.mode = "menu";
    this.loadStage(1, true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.mode === "playing") {
      this.mode = "paused";
    } else if (this.mode === "paused") {
      this.mode = "playing";
      this.lastTime = performance.now();
    }
    this.emitHud();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const m = this.audio.toggleMute();
    this.emitHud();
    return m;
  }

  public setTouchInput(partial: Partial<InputState>): void {
    Object.assign(this.touch, partial);
  }

  public addTouchLook(dx: number, dy: number): void {
    if (this.mode !== "playing") return;
    if (this.stageId === 7) {
      this.penaltyAimX = THREE.MathUtils.clamp(this.penaltyAimX + dx * 0.006, -1, 1);
    } else {
      this.yaw -= dx * 0.0055;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0045, -0.78, 0.72);
    }
  }

  private vibrate(pattern: number | number[]): void {
    const now = performance.now();
    if (now - this.lastVibe < 180) return;
    this.lastVibe = now;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // ignore if unsupported
    }
  }

  private showSubtitle(text: string, speaker: HudSnapshot["subtitleSpeaker"], dur = 5.2): void {
    this.subtitle = text;
    this.subtitleSpeaker = speaker;
    this.subtitleTimer = dur;
  }

  private clearEffects(): void {
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.ripples.forEach((r) => this.scene.remove(r.mesh));
    this.ripples = [];
  }

  private spawnStuffingBurst(origin: THREE.Vector3, count = 18): void {
    const geo = new THREE.DodecahedronGeometry(0.11, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe3dcc7, roughness: 0.96 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.5,
          2.2 + Math.random() * 4.5,
          (Math.random() - 0.5) * 5.0
        ),
        life: 1.6 + Math.random() * 0.8,
      });
    }
  }

  private spawnRipple(x: number, z: number): void {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 20),
      new THREE.MeshBasicMaterial({
        color: 0x62c7cf,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.08, z);
    this.scene.add(m);
    this.ripples.push({ mesh: m, age: 0 });
  }

  private loadStage(id: StageId, forMenu: boolean): void {
    this.stageId = id;
    const def = STAGES[id - 1];
    this.clearEffects();

    if (this.level) {
      this.scene.remove(this.level.group);
    }
    if (this.referee) {
      this.scene.remove(this.referee.root);
      this.referee = null;
    }

    this.level = buildLevel(def, this.tex, !this.isSoftwareGl);
    this.scene.add(this.level.group);

    // Replace existing ambient/hemi light cleanly
    const oldHemi = this.scene.getObjectByName("stage_hemi");
    if (oldHemi) this.scene.remove(oldHemi);
    const hemi = new THREE.HemisphereLight(
      def.ambientColor,
      def.ambientGround,
      def.ambientIntensity
    );
    hemi.name = "stage_hemi";
    this.scene.add(hemi);

    this.scene.background = new THREE.Color(def.fogColor);
    this.scene.fog = new THREE.FogExp2(def.fogColor, def.fogDensity);

    // Spawn player & Zaabool
    this.playerPos.copy(this.level.spawn);
    this.yaw = this.level.spawnYaw;
    this.pitch = id === 7 ? 0.06 : 0;
    this.velY = 0;
    this.grounded = true;
    this.stamina = 100;
    this.breath = 100;
    this.crouching = false;
    this.holdingBreath = false;
    this.hidden = false;
    this.slowTimer = 0;
    this.cameraShake = 0;
    this.noiseLevel = 0;

    this.zPos.copy(this.level.zaaboolSpawn);
    this.zYaw = 0;
    this.zStun = 0;
    this.zAlertPos = null;
    this.zAlertTimer = 0;
    this.zPatrolIdx = 0;
    this.zaabool.root.position.copy(this.zPos);
    this.zaabool.applyTearLevel(0);

    // Hide ball unless thrown or on Penalty spot
    this.ballActive = false;
    this.ballCooldown = 0;
    this.ball.visible = id === 7;
    if (id === 7) {
      this.ball.position.set(0, 0.18, -0.2);
    }

    // Silent Referee
    if (this.level.refereeSpawn) {
      this.referee = buildSilentReferee(this.tex);
      this.referee.root.position.copy(this.level.refereeSpawn);
      this.scene.add(this.referee.root);
    }
    this.whistleState = "idle";
    this.whistleTimer = id === 2 ? 7 : 9;
    this.refereeFrenzy = false;

    // Blackouts (Stage 6)
    this.lightOn = true;
    this.blackoutTimer = 4.6;

    // Flashlight brighter in dark interiors
    this.flashlight.intensity = id === 1 ? 3.5 : id === 7 ? 0.3 : 2.6;

    // Penalty reset
    this.penaltyGoals = 0;
    this.penaltyMisses = 0;
    this.penaltyAimX = 0;
    this.penaltyCharging = false;
    this.penaltyCharge = 0;
    this.penaltyResult = "";
    this.penaltyResultTimer = 0;
    this.penaltyBallFlying = false;
    this.penaltyDiveDir = 0;
    this.memoryFlash = null;
    this.memoryTimer = 0;

    if (!forMenu) {
      this.showSubtitle(def.cookieHint, "cookie", 6.0);
    } else {
      this.subtitle = "";
    }
  }

  private pollInput(): InputState {
    const out: InputState = {
      moveX: this.touch.moveX,
      moveZ: this.touch.moveZ,
      lookX: 0,
      lookY: 0,
      sprint: this.touch.sprint || this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"),
      kick: this.touch.kick || this.keys.has("KeyJ"),
      holdBreath: this.touch.holdBreath || this.keys.has("KeyQ"),
      crouch: this.touch.crouch || this.keys.has("KeyC"),
      jump: this.touch.jump || this.keys.has("Space"),
      interact: this.touch.interact || this.keys.has("KeyE"),
    };

    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) out.moveZ -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) out.moveZ += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) out.moveX -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) out.moveX += 1;

    // PlayStation DualSense / DualShock / standard Gamepad API
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find((p) => p && p.connected) || null;
    if (pad) {
      if (!this.gamepadConnected) {
        this.gamepadConnected = true;
        this.gamepadName = pad.id.slice(0, 28);
      }
      const dz = (v: number) => (Math.abs(v) > 0.16 ? v : 0);
      out.moveX += dz(pad.axes[0] || 0);
      out.moveZ += dz(pad.axes[1] || 0);
      out.lookX = dz(pad.axes[2] || 0);
      out.lookY = dz(pad.axes[3] || 0);

      // Exact requested PlayStation bindings:
      // L3 = btn 10 (Sprint), R2 = btn 7 (Kick), L2 = btn 6 (Hold Breath), ○ = btn 1 (Crouch), ✕ = btn 0 (Jump)
      if (pad.buttons[10]?.pressed || pad.buttons[5]?.pressed) out.sprint = true;
      if (pad.buttons[7]?.pressed || (pad.buttons[7]?.value || 0) > 0.35) out.kick = true;
      if (pad.buttons[6]?.pressed || (pad.buttons[6]?.value || 0) > 0.35) out.holdBreath = true;
      if (pad.buttons[1]?.pressed) out.crouch = true;
      if (pad.buttons[0]?.pressed) out.jump = true;
      if (pad.buttons[2]?.pressed) out.interact = true;

      const pauseNow = !!pad.buttons[9]?.pressed;
      if (pauseNow && !this.prevPause && (this.mode === "playing" || this.mode === "paused")) {
        this.togglePause();
      }
      this.prevPause = pauseNow;
    }

    out.moveX = THREE.MathUtils.clamp(out.moveX, -1, 1);
    out.moveZ = THREE.MathUtils.clamp(out.moveZ, -1, 1);
    return out;
  }

  private resolveCollisions(pos: THREE.Vector3, radius: number, ignoreShelves = false): void {
    if (!this.level) return;
    const b = this.level.bounds;
    pos.x = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);

    for (const c of this.level.colliders) {
      if (!c.enabled) continue;
      if (ignoreShelves && this.level.shelves.some((s) => s.collider === c && s.fallen)) {
        continue;
      }
      const cx = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }
  }

  private kickBall(): void {
    if (this.ballActive || this.ballCooldown > 0) return;
    this.audio.playBallKick(0.95);
    this.vibrate(45);
    this.ballActive = true;
    this.ballCooldown = 1.65;
    this.ball.visible = true;
    this.ballPos.set(this.playerPos.x, 1.05, this.playerPos.z);
    this.camera.getWorldDirection(_forward);
    this.ballVel.copy(_forward).multiplyScalar(18.5);
    this.ballVel.y = Math.max(2.6, this.ballVel.y + 3.2);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.mode === "menu") {
      // Dramatic atmospheric orbiting preview inside dark stadium
      this.camera.position.set(
        Math.sin(this.elapsed * 0.22) * 5.2,
        2.4,
        12 + Math.cos(this.elapsed * 0.22) * 2.5
      );
      this.camera.lookAt(0, 1.6, -4);
      this.zaabool.root.position.set(0, 0, -4 + Math.sin(this.elapsed * 0.4) * 1.5);
      this.zaabool.animate(this.elapsed, 1.6, true);
      this.cookie.root.position.set(1.8, 1.85 + Math.sin(this.elapsed * 2) * 0.14, 7.2);
      this.cookie.animate(this.elapsed);
      this.renderAndSchedule();
      return;
    }

    const input = this.pollInput();
    if (this.mode === "playing" && this.level) {
      if (this.stageId === 7) {
        this.updatePenaltyStage(dt, input);
      } else {
        this.updateChaseStage(dt, input);
      }
      this.updateEffects(dt);
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }

    this.renderAndSchedule();
  }

  private renderAndSchedule(): void {
    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 10.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.z += dt * 3;
      if (p.mesh.position.y < 0.1) {
        p.mesh.position.y = 0.1;
        p.vel.y *= -0.35;
        p.vel.x *= 0.7;
        p.vel.z *= 0.7;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      const sc = 1 + r.age * 7.5;
      r.mesh.scale.set(sc, sc, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.65 - r.age * 0.9);
      if (r.age > 0.75) {
        this.scene.remove(r.mesh);
        this.ripples.splice(i, 1);
      }
    }
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.subtitle = "";
        this.subtitleSpeaker = "";
      }
    }
    if (this.memoryTimer > 0) {
      this.memoryTimer -= dt;
      if (this.memoryTimer <= 0) this.memoryFlash = null;
    }
  }

  private updateChaseStage(dt: number, input: InputState): void {
    const lvl = this.level!;
    const def = STAGES[this.stageId - 1];

    // Toggle crouch smoothly on Circle/C press
    if (input.crouch && !this.prevCrouch) {
      this.crouching = !this.crouching;
    }
    this.prevCrouch = input.crouch;

    // Look via right stick
    this.yaw -= input.lookX * dt * 2.4;
    this.pitch = THREE.MathUtils.clamp(this.pitch - input.lookY * dt * 1.9, -0.78, 0.72);

    // Hold breath (L2)
    if (input.holdBreath && this.breath > 2) {
      this.holdingBreath = true;
      this.breath = Math.max(0, this.breath - 24 * dt);
    } else {
      this.holdingBreath = false;
      this.breath = Math.min(100, this.breath + 18 * dt);
    }

    // Check hiding zone (Stage 1, 3, 6)
    this.hidden =
      this.crouching &&
      lvl.hideZones.some((h) => Math.hypot(this.playerPos.x - h.x, this.playerPos.z - h.z) < h.radius);

    // Sprint (L3)
    const moving = Math.hypot(input.moveX, input.moveZ) > 0.1;
    const canSprint = input.sprint && !this.crouching && !this.holdingBreath && this.stamina > 8;
    const isSprinting = moving && canSprint;
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 16 * dt);
    }

    // Movement vector
    let speed = isSprinting ? 7.0 : this.crouching ? 2.4 : 4.2;
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      speed *= 0.42; // mini-mascot grabbing ankles!
    }
    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _v1.set(0, 0, 0);
    _v1.addScaledVector(_forward, -input.moveZ);
    _v1.addScaledVector(_right, input.moveX);
    if (_v1.lengthSq() > 0.001) {
      _v1.normalize();
      this.playerPos.addScaledVector(_v1, speed * dt);
    }

    // Conveyors physically push player (Stage 4)
    for (const cv of lvl.conveyors) {
      (cv.mat.map as THREE.CanvasTexture).offset.y -= dt * Math.sign(cv.vx) * 1.4;
      if (
        this.playerPos.x >= cv.minX &&
        this.playerPos.x <= cv.maxX &&
        this.playerPos.z >= cv.minZ &&
        this.playerPos.z <= cv.maxZ
      ) {
        this.playerPos.x += cv.vx * dt;
        this.playerPos.z += cv.vz * dt;
      }
    }

    // Jump (✕)
    if (input.jump && !this.prevJump && this.grounded) {
      this.velY = 6.2;
      this.grounded = false;
      this.crouching = false;
    }
    this.prevJump = input.jump;
    if (!this.grounded) {
      this.velY -= 16 * dt;
      this.playerPos.y += this.velY * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.velY = 0;
        this.grounded = true;
      }
    }

    this.resolveCollisions(this.playerPos, 0.55);

    // Footstep sound & noise level (flooded tunnels Stage 5!)
    if (moving && this.grounded) {
      this.stepDist += speed * dt;
      const surface = def.isFlooded ? "water" : this.stageId === 4 ? "metal" : "tile";
      if (this.stepDist > (isSprinting ? 1.9 : 2.3)) {
        this.stepDist = 0;
        this.audio.playFootstep(surface, isSprinting);
        if (def.isFlooded) {
          this.spawnRipple(this.playerPos.x, this.playerPos.z);
          if (isSprinting) {
            this.noiseLevel = 1.0;
            this.zAlertPos = this.playerPos.clone();
            this.zAlertTimer = 6.0;
            this.showSubtitle("سامي! الماء يفضح مكانك… لا تركض!", "cookie", 2.2);
          } else {
            this.noiseLevel = Math.max(this.noiseLevel, 0.25);
          }
        }
      }
    }
    this.noiseLevel = Math.max(0, this.noiseLevel - dt * 0.45);

    // Camera positioning + headbob + shake
    const targetEye = this.crouching ? 1.02 : 1.72;
    const bob = moving && this.grounded ? Math.sin(this.elapsed * (isSprinting ? 12 : 7)) * 0.055 : 0;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
    const shX = (Math.random() - 0.5) * this.cameraShake * 0.14;
    const shY = (Math.random() - 0.5) * this.cameraShake * 0.14;
    this.camera.position.set(
      this.playerPos.x + shX,
      THREE.MathUtils.lerp(this.camera.position.y, this.playerPos.y + targetEye + bob, 0.25) + shY,
      this.playerPos.z
    );
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Cookie hovers beside player as eerie broken guide
    _v2.set(this.playerPos.x + Math.sin(this.yaw + 1.1) * 1.6, 1.85 + Math.sin(this.elapsed * 2.4) * 0.12, this.playerPos.z + Math.cos(this.yaw + 1.1) * 1.6);
    this.cookie.root.position.lerp(_v2, Math.min(1, dt * 2.6));
    this.cookie.root.lookAt(this.playerPos.x, 1.7, this.playerPos.z);
    this.cookie.animate(this.elapsed);

    // Ball kick (R2)
    this.ballCooldown = Math.max(0, this.ballCooldown - dt);
    if (input.kick && !this.prevKick) {
      this.kickBall();
    }
    this.prevKick = input.kick;
    this.updateThrownBall(dt, lvl);

    // Contextual Interactables & Prompt
    this.interactPrompt = "";
    const pressedE = input.interact && !this.prevInteract;
    this.prevInteract = input.interact;

    // Key pickup
    if (lvl.keyPos && lvl.keyMesh && !lvl.keyCollected) {
      lvl.keyMesh.rotation.y += dt * 1.8;
      if (Math.hypot(this.playerPos.x - lvl.keyPos.x, this.playerPos.z - lvl.keyPos.z) < 2.2) {
        lvl.keyCollected = true;
        lvl.keyMesh.visible = false;
        this.unlockExit(lvl);
        this.audio.playPickup();
        this.showSubtitle("أخذت المفتاح! اركض فورًا إلى باب الخروج!", "system", 3.5);
      }
    }

    // VHS pickup
    if (lvl.tapePos && lvl.tapeMesh && !lvl.tapeCollected && lvl.tapeId) {
      lvl.tapeMesh.rotation.y += dt * 1.2;
      if (Math.hypot(this.playerPos.x - lvl.tapePos.x, this.playerPos.z - lvl.tapePos.z) < 2.1) {
        lvl.tapeCollected = true;
        lvl.tapeMesh.visible = false;
        if (!this.save.tapes.includes(lvl.tapeId)) {
          this.save.tapes.push(lvl.tapeId);
          writeSave(this.save);
        }
        this.audio.playPickup();
        this.showSubtitle("تم جمع شريط فيديو! افتحه من أرشيف الأشرطة في القائمة.", "system", 3.8);
      }
    }

    // Toppleable shelves (Stage 2)
    for (const sh of lvl.shelves) {
      if (sh.fallen) {
        sh.fallProgress = Math.min(1, sh.fallProgress + dt * 3.8);
        const dir = sh.x < 0 ? -1 : 1;
        sh.mesh.rotation.z = dir * sh.fallProgress * (Math.PI * 0.48);
        continue;
      }
      const dist = Math.hypot(this.playerPos.x - sh.x, this.playerPos.z - sh.z);
      if (dist < 3.4) {
        this.interactPrompt = "اضغط E أو سدّد الكرة (R2) لإسقاط الرف";
        if (pressedE) this.toppleShelf(sh);
      }
    }

    // Steam valves (Stage 3)
    for (const v of lvl.valves) {
      if (v.closed) continue;
      if (Math.hypot(this.playerPos.x - v.x, this.playerPos.z - v.z) < 2.9) {
        this.interactPrompt = "اضغط E لإغلاق صمام البخار";
        if (pressedE) this.closeValve(v, lvl);
      }
    }

    // Sewing pistons (Stage 4)
    for (const hm of lvl.sewingHammers) {
      hm.mesh.position.y = hm.baseY + Math.sin(this.elapsed * 5.2 + hm.phase) * 1.15;
    }

    // Mini mascots crawling toward ankles (Stage 4)
    for (const mm of lvl.miniMascots) {
      if (mm.stunTimer > 0) {
        mm.stunTimer -= dt;
        mm.mesh.rotation.x = Math.PI * 0.4;
        continue;
      }
      mm.mesh.rotation.x = 0;
      const dx = this.playerPos.x - mm.x;
      const dz = this.playerPos.z - mm.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 10) {
        mm.x += (dx / d) * 2.1 * dt;
        mm.z += (dz / d) * 2.1 * dt;
        mm.mesh.position.set(mm.x, 0, mm.z);
        mm.mesh.lookAt(this.playerPos.x, 0.2, this.playerPos.z);
        if (d < 1.15) {
          this.slowTimer = 1.6;
          mm.stunTimer = 3.2;
          this.cameraShake = 0.7;
          this.vibrate([80, 40, 80]);
          this.showSubtitle("تميمة صغيرة تمسك بقدميك! سدد الكرة (R2) لإبعادها!", "system", 2.0);
        }
      }
    }

    // Drifting steam clouds (Stage 3)
    for (let i = 0; i < lvl.steamSprites.length; i++) {
      const sp = lvl.steamSprites[i];
      sp.position.y += Math.sin(this.elapsed * 0.5 + i) * 0.004;
      sp.material.rotation += dt * 0.06;
    }

    // Exit door check
    if (
      lvl.exitUnlocked &&
      Math.hypot(this.playerPos.x - lvl.exitPos.x, this.playerPos.z - lvl.exitPos.z) < 2.8
    ) {
      this.audio.playPowerSwitch();
      if (this.stageId < 7) {
        const next = (this.stageId + 1) as StageId;
        if (next > this.save.unlockedStage) {
          this.save.unlockedStage = next;
          writeSave(this.save);
        }
      }
      this.mode = "stage_clear";
      this.emitHud();
      return;
    }

    // Locker doors creaking animation (Stage 1)
    if (this.stageId === 1 && lvl.lockerDoors.length > 0) {
      this.zLockerTimer -= dt;
      if (this.zLockerTimer <= 0) {
        this.zLockerTimer = 3.2 + Math.random() * 2.5;
        const pick = lvl.lockerDoors[Math.floor(Math.random() * lvl.lockerDoors.length)];
        pick.targetOpen = pick.targetOpen > 0.2 ? 0 : 1.05;
        this.audio.playMetalCreak(0.16);
      }
      for (const ld of lvl.lockerDoors) {
        ld.openAmt = THREE.MathUtils.lerp(ld.openAmt, ld.targetOpen, dt * 3.5);
        ld.pivot.rotation.y = ld.openAmt;
      }
    }

    // Mimic voice calls (Stage 3)
    if (this.stageId === 3) {
      this.zMimicTimer -= dt;
      if (this.zMimicTimer <= 0) {
        this.zMimicTimer = 8.5 + Math.random() * 5.0;
        this.audio.playMimicCall();
        const calls = [
          "«سامي… أنا هنا في الحمامات… تعال!»",
          "«لماذا تركتنا في الظلام يا سامي؟»",
          "«اقترب… المباراة لم تنتهِ بعد!»",
        ];
        this.showSubtitle(calls[Math.floor(Math.random() * calls.length)], "zaabool", 3.6);
      }
    }

    // Stage 6 floodlight blackout cycle
    if (def.hasBlackouts) {
      this.blackoutTimer -= dt;
      if (this.blackoutTimer <= 0) {
        this.lightOn = !this.lightOn;
        this.blackoutTimer = this.lightOn ? 4.4 : 2.3;
        this.audio.playPowerSwitch();
        lvl.floodLights.forEach((l) => (l.intensity = this.lightOn ? 2.6 : 0.08));
        if (!this.lightOn) {
          this.showSubtitle("انطفأت الأضواء! إنه يقترب في الظلام!", "system", 2.0);
        }
      }
    }

    // Silent Referee whistle mechanic
    if (this.referee) {
      this.whistleTimer -= dt;
      if (this.whistleState === "idle" && this.whistleTimer <= 0) {
        this.whistleState = "warn";
        this.whistleTimer = 1.0;
        this.audio.playWhistle(0.45);
        this.showSubtitle("الحكم الصامت يستعد… توقف!", "referee", 1.5);
      } else if (this.whistleState === "warn" && this.whistleTimer <= 0) {
        this.whistleState = "freeze";
        this.whistleTimer = 2.6;
        this.audio.playWhistle(0.75);
        this.vibrate([120, 40, 120]);
      } else if (this.whistleState === "freeze") {
        if (moving) {
          this.refereeFrenzy = true;
          this.zAlertPos = this.playerPos.clone();
          this.zAlertTimer = 6.5;
          this.audio.playRoar();
          this.showSubtitle("تحركت بعد الصافرة! زعبول ينطلق نحوك!", "referee", 2.6);
          this.whistleState = "idle";
          this.whistleTimer = 9.0;
        } else if (this.whistleTimer <= 0) {
          this.whistleState = "idle";
          this.whistleTimer = 8.5 + Math.random() * 4;
          this.refereeFrenzy = false;
        }
      }
      this.referee.animate(this.elapsed, this.whistleState !== "idle");
      this.referee.root.lookAt(this.playerPos.x, 0, this.playerPos.z);
    }

    // Zaabool AI & Chase logic
    this.updateZaaboolAI(dt, def, lvl, moving);
  }

  private toppleShelf(sh: BuiltLevel["shelves"][number]): void {
    if (sh.fallen) return;
    sh.fallen = true;
    sh.collider.enabled = true;
    this.audio.playGlassSmash();
    this.cameraShake = 0.65;
    this.vibrate(140);
    // If Zaabool is behind or near shelf, stun him!
    if (Math.hypot(this.zPos.x - sh.x, this.zPos.z - sh.z) < 7.5) {
      this.zStun = 3.8;
      this.audio.playRoar();
      this.showSubtitle("أصبت الرف! تباطأ زعبول — استمر في الجري!", "cookie", 2.5);
    }
  }

  private closeValve(v: BuiltLevel["valves"][number], lvl: BuiltLevel): void {
    if (v.closed) return;
    v.closed = true;
    v.mesh.rotation.z = Math.PI * 0.5;
    v.mesh.children.forEach((ch) => {
      if ((ch as THREE.Mesh).isMesh) {
        ((ch as THREE.Mesh).material as THREE.MeshStandardMaterial).color.setHex(0x1ee3b6);
        ((ch as THREE.Mesh).material as THREE.MeshStandardMaterial).emissive.setHex(0x0b6e55);
      }
      if ((ch as THREE.Light).isLight) {
        (ch as THREE.Light).color.setHex(0x1ee3b6);
      }
    });
    this.audio.playPowerSwitch();
    if (lvl.valves.every((x) => x.closed)) {
      this.unlockExit(lvl);
      this.showSubtitle("أُغلق الصمامان! انقشع البخار وفُتحت البوابة!", "system", 3.4);
    }
  }

  private unlockExit(lvl: BuiltLevel): void {
    lvl.exitUnlocked = true;
    if (lvl.exitLight) lvl.exitLight.color.setHex(0x1ee3b6);
    if (lvl.exitDoor) {
      (lvl.exitDoor.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x094734);
    }
  }

  private updateThrownBall(dt: number, lvl: BuiltLevel): void {
    if (!this.ballActive) return;
    this.ballVel.y -= 16.5 * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);
    this.ball.position.copy(this.ballPos);
    this.ball.rotation.x += dt * 11;
    this.ball.rotation.z += dt * 6;

    if (this.ballPos.y < 0.18) {
      this.ballPos.y = 0.18;
      this.ballVel.y *= -0.52;
      this.ballVel.x *= 0.78;
      this.ballVel.z *= 0.78;
      // Distract Zaabool where ball bounces!
      if (!this.zAlertPos) {
        this.zAlertPos = this.ballPos.clone();
        this.zAlertTimer = 5.0;
        this.showSubtitle("تم تشتيت زعبول بصوت الكرة!", "cookie", 1.8);
      }
    }

    // Hit toppleable shelves
    for (const sh of lvl.shelves) {
      if (!sh.fallen && Math.hypot(this.ballPos.x - sh.x, this.ballPos.z - sh.z) < 2.2) {
        this.toppleShelf(sh);
        this.ballActive = false;
        this.ball.visible = false;
        return;
      }
    }

    // Hit steam valves
    for (const v of lvl.valves) {
      if (!v.closed && Math.hypot(this.ballPos.x - v.x, this.ballPos.z - v.z) < 1.6) {
        this.closeValve(v, lvl);
        this.ballActive = false;
        this.ball.visible = false;
        return;
      }
    }

    // Hit distant Factory power button (Stage 4)
    if (lvl.buttonPos && lvl.buttonMesh && !lvl.buttonHit) {
      if (this.ballPos.distanceTo(lvl.buttonPos) < 1.65) {
        lvl.buttonHit = true;
        (lvl.buttonMesh.material as THREE.MeshStandardMaterial).color.setHex(0xffcf5c);
        this.audio.playPickup();
        this.unlockExit(lvl);
        this.showSubtitle("ضربة دقيقة! فُتح مصعد الخروج!", "cookie", 3.5);
        this.ballActive = false;
        this.ball.visible = false;
        return;
      }
    }

    // Blast mini-mascots away (Stage 4)
    for (const mm of lvl.miniMascots) {
      if (Math.hypot(this.ballPos.x - mm.x, this.ballPos.z - mm.z) < 1.3) {
        mm.stunTimer = 6.0;
        this.spawnStuffingBurst(mm.mesh.position, 10);
        this.audio.playRip();
        this.ballActive = false;
        this.ball.visible = false;
        return;
      }
    }

    // Distract/stun Zaabool on direct hit!
    if (Math.hypot(this.ballPos.x - this.zPos.x, this.ballPos.z - this.zPos.z) < 1.25 && this.ballPos.y < 3.1) {
      this.zStun = 2.4;
      this.spawnStuffingBurst(this.ballPos, 10);
      this.audio.playRip();
      this.showSubtitle("أصبت زعبول في رأسه! اهرب الآن!", "cookie", 1.8);
      this.ballActive = false;
      this.ball.visible = false;
      return;
    }

    if (this.ballCooldown < 0.05) {
      this.ballActive = false;
      this.ball.visible = false;
    }
  }

  private updateZaaboolAI(
    dt: number,
    def: (typeof STAGES)[number],
    lvl: BuiltLevel,
    playerMoving: boolean
  ): void {
    const dist = Math.hypot(this.playerPos.x - this.zPos.x, this.playerPos.z - this.zPos.z);
    const danger = THREE.MathUtils.clamp(1 - dist / 20, 0, 1);

    this.audio.updateAmbience(this.elapsed, danger, this.holdingBreath);
    if (danger > 0.45 && this.mode === "playing") {
      this.vibrate(danger > 0.8 ? 110 : 50);
    }

    if (this.zStun > 0) {
      this.zStun -= dt;
      this.zaabool.animate(this.elapsed, 0.2, false);
      return;
    }

    // Determine target position
    let targetX = this.playerPos.x;
    let targetZ = this.playerPos.z;
    let chasing = true;

    const stealthProtected =
      (this.hidden && this.holdingBreath && dist > 2.4) ||
      (this.hidden && dist > 6.0);

    if (def.isFlooded && !this.zAlertPos && dist > 6.5 && !playerMoving) {
      chasing = false;
    } else if (stealthProtected && this.stageId !== 2 && !this.refereeFrenzy) {
      chasing = false;
    }

    if (this.zAlertTimer > 0 && this.zAlertPos) {
      this.zAlertTimer -= dt;
      targetX = this.zAlertPos.x;
      targetZ = this.zAlertPos.z;
      chasing = true;
      if (Math.hypot(targetX - this.zPos.x, targetZ - this.zPos.z) < 1.2) {
        this.zAlertPos = null;
      }
    } else if (!chasing && lvl.patrolPoints.length > 0) {
      const pp = lvl.patrolPoints[this.zPatrolIdx % lvl.patrolPoints.length];
      targetX = pp.x;
      targetZ = pp.z;
      if (Math.hypot(targetX - this.zPos.x, targetZ - this.zPos.z) < 1.8) {
        this.zPatrolIdx++;
      }
    }

    // Move toward target
    let spd = def.zaaboolSpeed;
    if (this.refereeFrenzy) spd *= 1.3;
    if (def.hasBlackouts && !this.lightOn) spd *= 1.9; // surges in darkness!
    if (!chasing) spd *= 0.58;

    const dx = targetX - this.zPos.x;
    const dz = targetZ - this.zPos.z;
    const dLen = Math.hypot(dx, dz) || 1;
    this.zPos.x += (dx / dLen) * spd * dt;
    this.zPos.z += (dz / dLen) * spd * dt;
    this.zYaw = Math.atan2(dx, dz);

    // Prevent walking through fallen corridor shelves
    if (this.stageId === 2) {
      for (const sh of lvl.shelves) {
        if (sh.fallen && Math.abs(this.zPos.z - sh.z) < 1.4 && this.zPos.z > sh.z) {
          this.zPos.z = sh.z + 1.45;
          this.zStun = 2.6;
        }
      }
    }

    this.zaabool.root.position.copy(this.zPos);
    this.zaabool.root.rotation.y = this.zYaw;
    this.zaabool.animate(this.elapsed, spd, chasing);

    // Heavy booming footsteps!
    this.zStompTimer -= dt * (chasing ? 1.4 : 0.8);
    if (this.zStompTimer <= 0) {
      this.zStompTimer = 0.62;
      if (danger > 0.08) {
        this.audio.playZaaboolStomp(danger);
        if (danger > 0.55) this.cameraShake = Math.max(this.cameraShake, danger * 0.45);
      }
    }

    // Catch check
    if (dist < 1.38) {
      this.audio.playRoar();
      this.vibrate([220, 80, 260]);
      this.cameraShake = 1.4;
      this.mode = "caught";
      this.emitHud();
    }
  }

  private updatePenaltyStage(dt: number, input: InputState): void {
    // Camera sits dramatically on penalty spot facing 3m torn Zaabool in goal
    const zApproach = this.penaltyMisses * 2.15;
    this.zPos.set(
      Math.sin(this.elapsed * (1.5 + this.penaltyGoals * 0.35)) * (2.6 + this.penaltyGoals * 0.15),
      0,
      -10.4 + zApproach
    );

    if (this.penaltyResultTimer > 0) {
      this.penaltyResultTimer -= dt;
      if (this.penaltyResultTimer <= 0) {
        this.penaltyResult = "";
        this.penaltyDiveDir = 0;
        if (this.penaltyGoals >= this.penaltyMaxGoals) {
          this.save.completed = true;
          writeSave(this.save);
          this.audio.playEndingChord();
          this.mode = "ending";
          this.emitHud();
          return;
        }
        if (this.penaltyMisses >= this.penaltyMaxMisses) {
          this.audio.playRoar();
          this.mode = "caught";
          this.emitHud();
          return;
        }
        this.ball.position.set(0, 0.18, -0.2);
        this.ball.visible = true;
      }
    }

    // Aim with Left/Right movement or right stick
    this.penaltyAimX = THREE.MathUtils.clamp(
      this.penaltyAimX + (input.moveX + input.lookX) * dt * 1.45,
      -1,
      1
    );

    // Charge & release R2 to shoot!
    if (!this.penaltyBallFlying && this.penaltyResultTimer <= 0) {
      if (input.kick) {
        this.penaltyCharging = true;
        this.penaltyCharge = Math.min(1, this.penaltyCharge + dt * 1.25);
      } else if (this.prevKick && this.penaltyCharging) {
        // Release shot!
        const pwr = Math.max(0.45, this.penaltyCharge);
        this.penaltyCharging = false;
        this.penaltyCharge = 0;
        this.firePenaltyShot(pwr);
      }
    }
    this.prevKick = input.kick;

    // Flying ball physics
    if (this.penaltyBallFlying) {
      this.ballPos.addScaledVector(this.ballVel, dt);
      this.ballVel.y -= 9.5 * dt;
      this.ball.position.copy(this.ballPos);
      this.ball.rotation.x -= dt * 18;

      if (this.ballPos.z <= -10.8 + zApproach * 0.45) {
        this.penaltyBallFlying = false;
        const hitGoalie =
          Math.abs(this.ballPos.x - (this.zPos.x + this.penaltyDiveDir * 1.4)) < 1.32 &&
          this.ballPos.y < 3.0;
        const inGoal = Math.abs(this.ballPos.x) < 3.85 && this.ballPos.y < 3.25;

        if (inGoal && !hitGoalie) {
          // GOAL! Tear off a piece of Zaabool + flash memory!
          this.penaltyGoals++;
          this.penaltyResult = "goal";
          this.penaltyResultTimer = 2.6;
          this.zaabool.applyTearLevel(this.penaltyGoals);
          this.spawnStuffingBurst(
            new THREE.Vector3(this.zPos.x, 2.0, this.zPos.z),
            24
          );
          this.audio.playRip();
          this.cameraShake = 0.85;
          this.vibrate([120, 40, 120]);
          const mem = MEMORY_FLASHES[this.penaltyGoals - 1] || null;
          this.memoryFlash = mem;
          this.memoryTimer = 2.8;
        } else {
          // SAVED / MISS! Zaabool steps menacingly closer!
          this.penaltyMisses++;
          this.penaltyResult = hitGoalie ? "saved" : "miss";
          this.penaltyResultTimer = 2.0;
          this.audio.playRoar();
          this.audio.playZaaboolStomp(0.95);
          this.cameraShake = 1.25;
          this.vibrate([220, 80, 220]);
          this.showSubtitle(
            "اقترب خطوة نحوك! «لا تقترب من كوكي يا سامي!»",
            "zaabool",
            2.1
          );
        }
      }
    }

    // Animate Zaabool diving/swaying on goal line
    this.zaabool.root.position.set(
      this.zPos.x + this.penaltyDiveDir * 1.65,
      0,
      this.zPos.z
    );
    this.zaabool.root.rotation.y = 0;
    this.zaabool.animate(this.elapsed, 2.2, true, this.penaltyDiveDir);

    // Cookie hovers silently behind the goal watching your every shot...
    this.cookie.root.position.set(4.5, 2.3 + Math.sin(this.elapsed * 2) * 0.14, -13.0);
    this.cookie.root.lookAt(0, 1.5, 1.2);
    this.cookie.animate(this.elapsed);

    // Subtle cinematic camera shake on spot
    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
    this.camera.position.set(
      (Math.random() - 0.5) * this.cameraShake * 0.16,
      1.68 + (Math.random() - 0.5) * this.cameraShake * 0.12,
      2.2
    );
    this.camera.lookAt(this.penaltyAimX * 3.8, 1.55, -10.8);
  }

  private firePenaltyShot(power: number): void {
    this.audio.playBallKick(power);
    this.vibrate(80);
    this.penaltyBallFlying = true;
    this.ball.visible = true;
    this.ballPos.set(0, 0.18, -0.2);
    const targetX = this.penaltyAimX * 3.65;
    const speedZ = -18.0 - power * 9.0;
    const flightT = 10.6 / Math.abs(speedZ);
    const vx = targetX / flightT;
    const vy = (1.6 + power * 1.45 + 0.5 * 9.5 * flightT * flightT) / flightT;
    this.ballVel.set(vx, vy, speedZ);

    // Zaabool commits to a realistic dive (fairly beatable if aiming wide/high!)
    const r = Math.random();
    if (r < 0.36) this.penaltyDiveDir = -1;
    else if (r < 0.72) this.penaltyDiveDir = 1;
    else this.penaltyDiveDir = 0;
  }

  private emitHud(): void {
    const def = STAGES[this.stageId - 1];
    const lvl = this.level;
    const dist = Math.hypot(this.playerPos.x - this.zPos.x, this.playerPos.z - this.zPos.z);
    const danger =
      this.stageId === 7
        ? THREE.MathUtils.clamp(this.penaltyMisses / this.penaltyMaxMisses, 0, 1)
        : THREE.MathUtils.clamp(1 - dist / 20, 0, 1);

    let progressLabel = "المخرج";
    let progressDone = 0;
    let progressTotal = 1;
    if (lvl) {
      if (def.hasKey) {
        progressLabel = "المفتاح";
        progressDone = lvl.keyCollected ? 1 : 0;
        progressTotal = 1;
      } else if (def.hasValves) {
        progressLabel = "الصمامات";
        progressDone = lvl.valves.filter((v) => v.closed).length;
        progressTotal = lvl.valves.length;
      } else if (def.hasButton) {
        progressLabel = "زر المصعد";
        progressDone = lvl.buttonHit ? 1 : 0;
        progressTotal = 1;
      } else if (def.isPenalty) {
        progressLabel = "الأهداف";
        progressDone = this.penaltyGoals;
        progressTotal = this.penaltyMaxGoals;
      } else if (this.stageId === 2) {
        progressLabel = "الرفوف";
        progressDone = lvl.shelves.filter((s) => s.fallen).length;
        progressTotal = lvl.shelves.length;
      }
    }

    this.onHud({
      mode: this.mode,
      stageId: this.stageId,
      stageTitle: def.title,
      objective: def.objective,
      stamina: Math.round(this.stamina),
      breath: Math.round(this.breath),
      holdingBreath: this.holdingBreath,
      crouching: this.crouching,
      hidden: this.hidden,
      ballReady: Math.max(0, Math.min(1, 1 - this.ballCooldown / 1.65)),
      danger,
      distance: dist,
      whistleState: this.whistleState,
      whistleTimer: this.whistleTimer,
      lightOn: this.lightOn,
      noiseLevel: this.noiseLevel,
      progressLabel,
      progressDone,
      progressTotal,
      subtitle: this.subtitle,
      subtitleSpeaker: this.subtitleSpeaker,
      interactPrompt: this.interactPrompt,
      memoryFlash: this.memoryFlash,
      penaltyGoals: this.penaltyGoals,
      penaltyMaxGoals: this.penaltyMaxGoals,
      penaltyMisses: this.penaltyMisses,
      penaltyMaxMisses: this.penaltyMaxMisses,
      penaltyAimX: this.penaltyAimX,
      penaltyCharging: this.penaltyCharging,
      penaltyCharge: this.penaltyCharge,
      penaltyResult: this.penaltyResult,
      tapesCollected: [...this.save.tapes],
      unlockedStage: this.save.unlockedStage,
      gamepadConnected: this.gamepadConnected,
      gamepadName: this.gamepadName,
      muted: this.audio.isMuted(),
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelFrame();
    this.resizeObserver.disconnect();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("gamepadconnected", this.onPadConnect);
    window.removeEventListener("gamepaddisconnected", this.onPadDisconnect);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    document.removeEventListener("mousemove", this.onMouseMove);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.contextLostHandler);
    this.renderer.domElement.removeEventListener(
      "webglcontextrestored",
      this.contextRestoredHandler
    );
    this.audio.dispose();
    this.tex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
