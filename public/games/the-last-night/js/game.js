/**
 * THE LAST NIGHT — Main Game Engine (Three.js r128)
 * Controls, lighting, flashlight, interaction, puzzles, inventory, checkpoints & saves.
 */
(function () {
  const SAVE_KEY = "the_last_night_save_v1";
  const STORY = window.TLN_STORY;
  const AUDIO = window.TLN_AUDIO;

  // Detect software WebGL strictly for rendering cost (shadows / pixel ratio)
  const isSoftwareGl = (function () {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      const lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch (e) {
      return false;
    }
  })();

  // DOM Elements
  const el = {
    canvasWrap: document.getElementById("canvas-wrap"),
    titleScreen: document.getElementById("title-screen"),
    btnNewGame: document.getElementById("btn-new-game"),
    btnContinue: document.getElementById("btn-continue"),
    hud: document.getElementById("hud"),
    zoneName: document.getElementById("zone-name"),
    zoneSub: document.getElementById("zone-sub"),
    objectiveText: document.getElementById("objective-text"),
    batteryBar: document.getElementById("battery-bar"),
    batteryVal: document.getElementById("battery-val"),
    staminaBar: document.getElementById("stamina-bar"),
    sanityBar: document.getElementById("sanity-bar"),
    fuseCount: document.getElementById("fuse-count"),
    crosshair: document.getElementById("crosshair"),
    promptBox: document.getElementById("interact-prompt"),
    promptText: document.getElementById("interact-text"),
    subtitleBar: document.getElementById("subtitle-bar"),
    toastBox: document.getElementById("toast-box"),
    vignette: document.getElementById("damage-vignette"),
    btnMute: document.getElementById("btn-mute"),
    btnInv: document.getElementById("btn-inventory"),
    btnPause: document.getElementById("btn-pause"),
    modalDoc: document.getElementById("modal-doc"),
    docTitle: document.getElementById("doc-title"),
    docMeta: document.getElementById("doc-meta"),
    docBody: document.getElementById("doc-body"),
    docClose: document.getElementById("btn-doc-close"),
    modalInv: document.getElementById("modal-inv"),
    invItems: document.getElementById("inv-items"),
    invDocs: document.getElementById("inv-docs"),
    invClose: document.getElementById("btn-inv-close"),
    modalSafe: document.getElementById("modal-safe"),
    safeDisplay: document.getElementById("safe-display"),
    safeMsg: document.getElementById("safe-msg"),
    safeClose: document.getElementById("btn-safe-close"),
    modalPause: document.getElementById("modal-pause"),
    btnResume: document.getElementById("btn-resume"),
    btnSave: document.getElementById("btn-save"),
    btnRestartPause: document.getElementById("btn-restart-pause"),
    modalCaught: document.getElementById("modal-caught"),
    btnRetryCheckpoint: document.getElementById("btn-retry-cp"),
    modalEnding: document.getElementById("modal-ending"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    touchJoystick: document.getElementById("touch-joystick"),
    touchStick: document.getElementById("touch-stick"),
    tbtnInteract: document.getElementById("tbtn-interact"),
    tbtnFlash: document.getElementById("tbtn-flash"),
    tbtnRun: document.getElementById("tbtn-run"),
    tbtnCrouch: document.getElementById("tbtn-crouch"),
    btnChapters: document.getElementById("btn-chapters"),
    modalChapters: document.getElementById("modal-chapters"),
    chaptersList: document.getElementById("chapters-list"),
    btnChaptersClose: document.getElementById("btn-chapters-close"),
    chapterLabel: document.getElementById("chapter-label"),
    chapterCard: document.getElementById("chapter-card"),
    chapterCardKicker: document.getElementById("chapter-card-kicker"),
    chapterCardTitle: document.getElementById("chapter-card-title"),
    evidenceCount: document.getElementById("evidence-count"),
    endingEyebrow: document.getElementById("ending-eyebrow"),
    endingTitle: document.getElementById("ending-title"),
    endingStats: document.getElementById("ending-stats"),
    endingBody: document.getElementById("ending-body")
  };

  // Three.js Setup (r128)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d11);
  scene.fog = new THREE.FogExp2(0x090d11, 0.048);

  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 130);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: "high-performance"
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.canvasWrap.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = window.TLN_TEXTURES.createAll(maxAniso);
  const world = window.TLN_WORLD.build(scene, textures, isSoftwareGl);
  const watcher = window.TLN_WATCHER.create(scene);

  // Flashlight attached to camera (SpotLight + subtle volumetric light cone)
  const flashlight = new THREE.SpotLight(0xfff1d6, 2.8, 28, Math.PI / 5.2, 0.55, 1.5);
  flashlight.position.set(0.18, -0.14, 0.08);
  flashlight.target.position.set(0, -0.1, -6);
  if (!isSoftwareGl) {
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.width = 512;
    flashlight.shadow.mapSize.height = 512;
    flashlight.shadow.camera.near = 0.2;
    flashlight.shadow.camera.far = 26;
  }
  camera.add(flashlight);
  camera.add(flashlight.target);

  // Soft volumetric cone visual attached in front of flashlight
  const coneGeo = new THREE.ConeGeometry(1.85, 8.5, 16, 1, true);
  coneGeo.translate(0, -4.25, 0);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffecc8,
    transparent: true,
    opacity: 0.032,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const flashCone = new THREE.Mesh(coneGeo, coneMat);
  flashCone.position.set(0.18, -0.14, -0.2);
  camera.add(flashCone);

  // Soft close fill light so player never stares at a completely black screen
  const ambientEye = new THREE.PointLight(0x4b5c6e, 0.24, 5.5, 2);
  camera.add(ambientEye);

  // Game State
  let gameMode = "title"; // title | playing | paused | modal | caught | ending
  let yaw = 0;
  let pitch = -0.02;
  const playerPos = new THREE.Vector3(0, 0, 40);
  let eyeHeight = 1.66;
  let bobTimer = 0;
  let stepTimer = 0;
  let currentZoneId = "village";
  let toastTimer = 0;
  let subtitleTimer = 0;
  let tapeQueue = [];
  let tapeTimer = 0;
  let chapterCardTimer = 0;
  let pendingCinematicText = "";
  let pendingUnlockExit = false;
  let safeInput = "";
  let chairScare = 0;
  let ambientEventTimer = 18;
  let elapsed = 0;
  let lastTime = performance.now();

  let state = createDefaultState();

  function createDefaultState() {
    return {
      pos: { x: 0, y: 0, z: 40 },
      yaw: 0,
      chapter: 1,
      battery: 100,
      flashlightOn: true,
      stamina: 100,
      sanity: 100,
      inventory: [],
      collectedIds: [],
      readDocs: [],
      evidenceFound: [],
      safeUnlocked: false,
      fusesInstalled: 0,
      powerRestored: false,
      exitUnlocked: false,
      checkpoint: { x: 0, y: 0, z: 40, yaw: 0, label: "Blackwood Village" },
      events: {
        orphanageEntered: false,
        officeEntered: false,
        bedWatcherSeen: false,
        dinClatterDone: false,
        basementEntered: false,
        labEntered: false
      }
    };
  }

  function showChapter(num) {
    const ch = STORY.chapters.find(function (c) { return c.num === num; });
    if (!ch) return;
    if (num > state.chapter || el.chapterLabel.textContent.indexOf(ch.title) === -1) {
      state.chapter = Math.max(state.chapter, num);
    }
    el.chapterLabel.textContent = "Chapter " + ch.num + " · " + ch.title;
    el.chapterCardKicker.textContent = "CHAPTER " + ch.num + " · " + ch.duration;
    el.chapterCardTitle.textContent = ch.title;
    el.chapterCard.classList.add("show");
    chapterCardTimer = 3.8;
    AUDIO.playSting(false);
  }

  function updateEvidenceHud() {
    if (el.evidenceCount) {
      el.evidenceCount.textContent = state.evidenceFound.length + " / " + STORY.evidenceIds.length;
    }
  }

  // Input Handling (Pointer Lock + Fallback Mouse Drag + Arrow Keys)
  const keys = {};
  let pointerLocked = false;
  let draggingLook = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  function requestLock() {
    try {
      if (renderer.domElement.requestPointerLock) {
        renderer.domElement.requestPointerLock();
      }
    } catch (e) {
      // Fallback drag/arrow look still works
    }
  }

  document.addEventListener("pointerlockchange", function () {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  });

  window.addEventListener("mousemove", function (e) {
    if (gameMode !== "playing") return;
    if (pointerLocked) {
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.15, Math.min(1.15, pitch - e.movementY * 0.0022));
    } else if (draggingLook) {
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      yaw -= dx * 0.004;
      pitch = Math.max(-1.15, Math.min(1.15, pitch - dy * 0.004));
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  });

  renderer.domElement.addEventListener("mousedown", function (e) {
    AUDIO.init();
    if (gameMode === "playing") {
      if (!pointerLocked) requestLock();
      draggingLook = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  });

  window.addEventListener("mouseup", function () {
    draggingLook = false;
  });

  window.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    AUDIO.init();

    if (gameMode === "modal") {
      if (e.code === "Escape" || e.code === "KeyI" || e.code === "Tab") {
        e.preventDefault();
        closeAllModals();
      }
      return;
    }

    if (gameMode === "paused" && e.code === "Escape") {
      resumeGame();
      return;
    }

    if (gameMode !== "playing") return;

    if (e.code === "KeyF") {
      toggleFlashlight();
    } else if (e.code === "KeyE") {
      tryInteract();
    } else if (e.code === "KeyI" || e.code === "Tab") {
      e.preventDefault();
      openInventory();
    } else if (e.code === "Escape" || e.code === "KeyP") {
      pauseGame();
    }
  });

  window.addEventListener("keyup", function (e) {
    keys[e.code] = false;
  });

  // ── Touch Controls (Auto-detected for Phones & Tablets) ──
  let touchMoveX = 0;
  let touchMoveY = 0;
  let touchRun = false;
  let touchCrouch = false;
  let joyTouchId = null;
  let lookTouchId = null;
  let lookTouchX = 0;
  let lookTouchY = 0;

  function enableTouchUI() {
    if (!document.body.classList.contains("touch-enabled")) {
      document.body.classList.add("touch-enabled");
    }
  }

  if (
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
  ) {
    enableTouchUI();
  }

  window.addEventListener("touchstart", enableTouchUI, { passive: true, once: true });

  function updateJoystick(touch) {
    const rect = el.touchJoystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    el.touchStick.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
    touchMoveX = maxR > 0 ? dx / maxR : 0;
    touchMoveY = maxR > 0 ? -dy / maxR : 0;
  }

  if (el.touchJoystick) {
    el.touchJoystick.addEventListener("touchstart", function (e) {
      e.preventDefault();
      AUDIO.init();
      enableTouchUI();
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      updateJoystick(t);
    }, { passive: false });

    el.touchJoystick.addEventListener("touchmove", function (e) {
      if (joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
          e.preventDefault();
          updateJoystick(e.changedTouches[i]);
          break;
        }
      }
    }, { passive: false });

    const resetJoystick = function (e) {
      if (joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
          joyTouchId = null;
          touchMoveX = 0;
          touchMoveY = 0;
          el.touchStick.style.transform = "translate(0px,0px)";
          break;
        }
      }
    };
    el.touchJoystick.addEventListener("touchend", resetJoystick, { passive: true });
    el.touchJoystick.addEventListener("touchcancel", resetJoystick, { passive: true });
  }

  renderer.domElement.addEventListener("touchstart", function (e) {
    AUDIO.init();
    enableTouchUI();
    if (gameMode !== "playing" || lookTouchId !== null) return;
    const t = e.changedTouches[0];
    lookTouchId = t.identifier;
    lookTouchX = t.clientX;
    lookTouchY = t.clientY;
  }, { passive: true });

  renderer.domElement.addEventListener("touchmove", function (e) {
    if (gameMode !== "playing" || lookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId) {
        e.preventDefault();
        const dx = t.clientX - lookTouchX;
        const dy = t.clientY - lookTouchY;
        yaw -= dx * 0.0052;
        pitch = Math.max(-1.15, Math.min(1.15, pitch - dy * 0.0048));
        lookTouchX = t.clientX;
        lookTouchY = t.clientY;
        break;
      }
    }
  }, { passive: false });

  const endLookTouch = function (e) {
    if (lookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId) {
        lookTouchId = null;
        break;
      }
    }
  };
  renderer.domElement.addEventListener("touchend", endLookTouch, { passive: true });
  renderer.domElement.addEventListener("touchcancel", endLookTouch, { passive: true });

  if (el.tbtnInteract) {
    el.tbtnInteract.addEventListener("touchstart", function (e) {
      e.preventDefault();
      AUDIO.init();
      if (gameMode === "playing") tryInteract();
    }, { passive: false });
    el.tbtnInteract.addEventListener("click", function () {
      if (gameMode === "playing") tryInteract();
    });
  }
  if (el.tbtnFlash) {
    el.tbtnFlash.addEventListener("touchstart", function (e) {
      e.preventDefault();
      AUDIO.init();
      if (gameMode === "playing") toggleFlashlight();
    }, { passive: false });
    el.tbtnFlash.addEventListener("click", function () {
      if (gameMode === "playing") toggleFlashlight();
    });
  }
  if (el.tbtnRun) {
    const toggleRun = function (e) {
      e.preventDefault();
      touchRun = !touchRun;
      el.tbtnRun.classList.toggle("active", touchRun);
    };
    el.tbtnRun.addEventListener("touchstart", toggleRun, { passive: false });
    el.tbtnRun.addEventListener("click", function () {
      touchRun = !touchRun;
      el.tbtnRun.classList.toggle("active", touchRun);
    });
  }
  if (el.tbtnCrouch) {
    const toggleCrouch = function (e) {
      e.preventDefault();
      touchCrouch = !touchCrouch;
      if (touchCrouch) {
        touchRun = false;
        el.tbtnRun.classList.remove("active");
      }
      el.tbtnCrouch.classList.toggle("active", touchCrouch);
    };
    el.tbtnCrouch.addEventListener("touchstart", toggleCrouch, { passive: false });
    el.tbtnCrouch.addEventListener("click", function () {
      touchCrouch = !touchCrouch;
      if (touchCrouch) {
        touchRun = false;
        el.tbtnRun.classList.remove("active");
      }
      el.tbtnCrouch.classList.toggle("active", touchCrouch);
    });
  }

  // ── Gamepad Support (Xbox / PlayStation / Generic Standard Mapping) ──
  let gpPrevButtons = [];
  let gpCrouchToggle = false;
  let gpNotifiedIndex = -1;

  function applyDeadzone(v, dz) {
    const a = Math.abs(v || 0);
    if (a < dz) return 0;
    return Math.sign(v) * ((a - dz) / (1 - dz));
  }

  function pollGamepad() {
    if (!navigator.getGamepads) return { moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, crouch: false };
    const pads = navigator.getGamepads();
    let pad = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        pad = pads[i];
        break;
      }
    }
    if (!pad) {
      gpPrevButtons = [];
      return { moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, crouch: false };
    }

    if (gpNotifiedIndex !== pad.index) {
      gpNotifiedIndex = pad.index;
      showToast("Gamepad connected: " + (pad.id || "Controller").slice(0, 32));
    }

    const pressed = function (idx) {
      return !!(pad.buttons[idx] && pad.buttons[idx].pressed);
    };
    const justPressed = function (idx) {
      return pressed(idx) && !gpPrevButtons[idx];
    };

    const moveX = applyDeadzone(pad.axes[0], 0.16) + (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0);
    const moveY = -applyDeadzone(pad.axes[1], 0.16) + (pressed(12) ? 1 : 0) - (pressed(13) ? 1 : 0);
    const lookX = applyDeadzone(pad.axes[2], 0.16);
    const lookY = applyDeadzone(pad.axes[3], 0.16);
    const run = pressed(5) || pressed(7) || pressed(10); // RB / RT / L3

    if (justPressed(0) || justPressed(9)) {
      AUDIO.init();
      if (gameMode === "title") {
        startNewGame();
      } else if (gameMode === "caught") {
        el.btnRetryCheckpoint.click();
      } else if (gameMode === "ending") {
        startNewGame();
      } else if (gameMode === "paused" && justPressed(9)) {
        resumeGame();
      } else if (gameMode === "paused" && justPressed(0)) {
        resumeGame();
      } else if (gameMode === "modal" && justPressed(0)) {
        closeAllModals();
      } else if (gameMode === "playing") {
        if (justPressed(9)) pauseGame();
        else if (justPressed(0)) tryInteract();
      }
    } else if (justPressed(1)) {
      // B / Circle: close modal/pause or toggle crouch
      if (gameMode === "modal") closeAllModals();
      else if (gameMode === "paused") resumeGame();
      else if (gameMode === "playing") gpCrouchToggle = !gpCrouchToggle;
    } else if (justPressed(2) && gameMode === "playing") {
      // X / Square: toggle flashlight
      toggleFlashlight();
    } else if (justPressed(3) && (gameMode === "playing" || gameMode === "modal")) {
      // Y / Triangle: toggle inventory
      if (gameMode === "modal") closeAllModals();
      else openInventory();
    } else if (justPressed(8)) {
      // Select / View: mute toggle
      el.btnMute.click();
    }

    gpPrevButtons = pad.buttons.map(function (b) { return !!b.pressed; });
    return {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveY: Math.max(-1, Math.min(1, moveY)),
      lookX,
      lookY,
      run,
      crouch: gpCrouchToggle
    };
  }

  window.addEventListener("gamepadconnected", function (e) {
    gpNotifiedIndex = e.gamepad.index;
    showToast("Gamepad connected.");
  });
  window.addEventListener("gamepaddisconnected", function () {
    gpNotifiedIndex = -1;
    gpPrevButtons = [];
    showToast("Gamepad disconnected.");
  });

  window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // UI Helpers
  function showToast(msg, dur) {
    el.toastBox.textContent = msg;
    el.toastBox.classList.add("show");
    toastTimer = dur || 3.2;
  }

  function showSubtitle(msg, dur) {
    el.subtitleBar.textContent = msg;
    el.subtitleBar.classList.add("show");
    subtitleTimer = dur || 4.0;
  }

  function toggleFlashlight() {
    if (!state.flashlightOn && state.battery <= 0.5) {
      AUDIO.playFlashlightClick(false);
      showToast("Flashlight battery is depleted.");
      return;
    }
    state.flashlightOn = !state.flashlightOn;
    AUDIO.playFlashlightClick(state.flashlightOn);
  }

  function saveGame(silent) {
    try {
      state.pos = { x: playerPos.x, y: playerPos.y, z: playerPos.z };
      state.yaw = yaw;
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      if (!silent) {
        AUDIO.playSaveChime();
        showToast("Progress saved.");
      }
      el.btnContinue.disabled = false;
    } catch (e) {
      // Ignore storage errors
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function applyLoadedState(saved) {
    state = Object.assign(createDefaultState(), saved);
    playerPos.set(state.pos.x, state.pos.y, state.pos.z);
    yaw = state.yaw || 0;
    pitch = 0;

    // Remove already collected items/docs/tapes from world
    world.interactables.forEach(function (hit) {
      const info = hit.userData.interact;
      if (!info) return;
      const key = info.docId || info.tapeId || (info.itemId ? info.itemId + "_" + Math.round(hit.position.x) + "_" + Math.round(hit.position.z) : null);
      if (key && state.collectedIds.indexOf(key) !== -1) {
        if (info.meshGroup) info.meshGroup.visible = false;
        hit.visible = false;
        hit.userData.collected = true;
      }
    });

    world.resetDoors();
    if (state.safeUnlocked && world.doors.basement) {
      world.doors.basement.unlocked = true;
    }
    if (state.inventory.indexOf("key_director") !== -1 && world.doors.director) {
      world.doors.director.unlocked = true;
    }
    if (state.inventory.indexOf("key_archive") !== -1 && world.doors.archive) {
      world.doors.archive.unlocked = true;
    }
    world.updateFuseIndicators(state.fusesInstalled);
    world.setPowerRestored(state.powerRestored);
    world.setExitUnlocked(!!state.exitUnlocked);
    el.fuseCount.textContent = state.fusesInstalled + " / 3";
    updateEvidenceHud();
    const curCh = STORY.chapters.find(function (c) { return c.num === (state.chapter || 1); });
    if (curCh && el.chapterLabel) {
      el.chapterLabel.textContent = "Chapter " + curCh.num + " · " + curCh.title;
    }
    watcher.hide();
    if (state.events.basementEntered && !state.events.labEntered) {
      watcher.startHunting("basement");
    }
  }

  function startNewGame() {
    AUDIO.init();
    localStorage.removeItem(SAVE_KEY);
    // Re-show all pickups
    world.interactables.forEach(function (hit) {
      hit.userData.collected = false;
      const info = hit.userData.interact;
      if (info && info.meshGroup) info.meshGroup.visible = true;
    });
    state = createDefaultState();
    applyLoadedState(state);
    chairScare = 0;
    pendingCinematicText = "";
    pendingUnlockExit = false;
    enterPlayingMode();
    showChapter(1);
    showSubtitle("Adam Carter: \"An anonymous letter led me to Blackwood. My car's right ahead on the road.\"", 5.5);
  }

  function continueGame() {
    AUDIO.init();
    const saved = loadSavedState();
    if (!saved) { startNewGame(); return; }
    applyLoadedState(saved);
    enterPlayingMode();
    showToast("Checkpoint restored: " + (state.checkpoint.label || "Blackwood"));
  }

  function enterPlayingMode() {
    gameMode = "playing";
    el.titleScreen.classList.add("hidden");
    el.modalPause.classList.add("hidden");
    el.modalCaught.classList.add("hidden");
    el.modalEnding.classList.add("hidden");
    el.hud.classList.remove("hidden");
    el.crosshair.classList.remove("hidden");
    requestLock();
  }

  function pauseGame() {
    gameMode = "paused";
    if (document.exitPointerLock) document.exitPointerLock();
    el.modalPause.classList.remove("hidden");
  }

  function resumeGame() {
    gameMode = "playing";
    el.modalPause.classList.add("hidden");
    requestLock();
  }

  function closeAllModals() {
    el.modalDoc.classList.add("hidden");
    el.modalInv.classList.add("hidden");
    el.modalSafe.classList.add("hidden");
    if (el.modalChapters) el.modalChapters.classList.add("hidden");
    if (pendingUnlockExit) {
      pendingUnlockExit = false;
      state.exitUnlocked = true;
      world.setExitUnlocked(true);
      AUDIO.playPowerUp();
      saveGame(true);
      showToast("Emergency Exit UNLOCKED — head to the east Laboratory door!");
    }
    if (pendingCinematicText) {
      showSubtitle(pendingCinematicText, 5.2);
      pendingCinematicText = "";
    }
    if (el.titleScreen.classList.contains("hidden")) {
      gameMode = "playing";
      requestLock();
    }
  }

  function openDocument(docId) {
    const doc = STORY.documents[docId];
    if (!doc) return;
    gameMode = "modal";
    if (document.exitPointerLock) document.exitPointerLock();
    AUDIO.playPickup();
    el.docTitle.textContent = doc.title;
    el.docMeta.textContent = doc.meta;
    el.docBody.innerHTML = "";
    doc.body.forEach(function (p) {
      const node = document.createElement("p");
      node.textContent = p;
      el.docBody.appendChild(node);
    });
    if (state.readDocs.indexOf(docId) === -1) state.readDocs.push(docId);
    if (doc.evidence && state.evidenceFound.indexOf(docId) === -1) {
      state.evidenceFound.push(docId);
      updateEvidenceHud();
      showToast("Evidence recorded (" + state.evidenceFound.length + "/" + STORY.evidenceIds.length + ")");
      AUDIO.playSaveChime();
    }
    pendingCinematicText = doc.cinematic || "";
    pendingUnlockExit = !!doc.unlocksExit;
    saveGame(true);
    el.modalDoc.classList.remove("hidden");
  }

  function openInventory() {
    gameMode = "modal";
    if (document.exitPointerLock) document.exitPointerLock();
    el.invItems.innerHTML = "";
    if (state.inventory.length === 0) {
      el.invItems.innerHTML = '<p class="empty-note">No items collected yet.</p>';
    } else {
      state.inventory.forEach(function (id) {
        const meta = STORY.items[id] || { name: id, desc: "" };
        const div = document.createElement("div");
        div.className = "inv-entry";
        div.innerHTML = "<strong>" + meta.name + "</strong><span>" + meta.desc + "</span>";
        el.invItems.appendChild(div);
      });
    }
    el.invDocs.innerHTML = "";
    if (state.readDocs.length === 0) {
      el.invDocs.innerHTML = '<p class="empty-note">No documents found yet.</p>';
    } else {
      state.readDocs.forEach(function (id) {
        const doc = STORY.documents[id];
        if (!doc) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inv-doc-btn";
        btn.textContent = doc.title;
        btn.addEventListener("click", function () {
          el.modalInv.classList.add("hidden");
          openDocument(id);
        });
        el.invDocs.appendChild(btn);
      });
    }
    el.modalInv.classList.remove("hidden");
  }

  function openSafeModal() {
    if (state.safeUnlocked) {
      showToast("The safe is already unlocked.");
      return;
    }
    gameMode = "modal";
    if (document.exitPointerLock) document.exitPointerLock();
    safeInput = "";
    el.safeDisplay.textContent = "----";
    el.safeMsg.textContent = "Enter the 4-digit 1998 incident time.";
    el.modalSafe.classList.remove("hidden");
  }

  document.querySelectorAll(".pad-key").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const k = btn.getAttribute("data-k");
      if (k === "C") {
        safeInput = "";
        AUDIO.playBeep(420, 0.08);
      } else if (k === "OK") {
        if (safeInput === STORY.safeCode) {
          AUDIO.playSaveChime();
          state.safeUnlocked = true;
          if (state.inventory.indexOf("key_basement") === -1) state.inventory.push("key_basement");
          if (world.doors.basement) world.doors.basement.unlocked = true;
          saveGame(true);
          el.modalSafe.classList.add("hidden");
          showToast("Safe unlocked! Obtained Iron Basement Key.");
          openDocument("doc_director_confession");
        } else {
          AUDIO.playBeep(190, 0.28);
          el.safeMsg.textContent = "Incorrect code. Check the stopped Dining Room clock.";
          safeInput = "";
        }
      } else if (safeInput.length < 4) {
        safeInput += k;
        AUDIO.playBeep(680 + Number(k) * 35, 0.06);
      }
      el.safeDisplay.textContent = safeInput.padEnd(4, "-");
    });
  });

  function triggerEnding() {
    gameMode = "ending";
    if (document.exitPointerLock) document.exitPointerLock();
    const evCount = state.evidenceFound.length;
    const evTotal = STORY.evidenceIds.length;
    const isTrue = evCount >= 5;
    const data = isTrue ? STORY.endings.true : STORY.endings.incomplete;

    AUDIO.playSting(true);
    watcher.appearAt(-6.0, -3.8, -41.1, "observing", 999);
    el.endingEyebrow.textContent = data.eyebrow;
    el.endingTitle.textContent = data.title;
    el.endingStats.textContent = "Evidence Collected: " + evCount + " / " + evTotal + " · Documents Read: " + state.readDocs.length;
    el.endingBody.innerHTML = "";
    data.paragraphs.forEach(function (p) {
      const node = document.createElement("p");
      node.textContent = p;
      el.endingBody.appendChild(node);
    });
    el.hud.classList.add("hidden");
    el.crosshair.classList.add("hidden");
    el.chapterCard.classList.remove("show");
    el.modalEnding.classList.remove("hidden");
    localStorage.removeItem(SAVE_KEY);
  }

  // Raycast Interaction
  const raycaster = new THREE.Raycaster();
  raycaster.far = 3.2;
  const _center = new THREE.Vector2(0, 0);
  let activeTarget = null;

  function findInteractable() {
    raycaster.setFromCamera(_center, camera);
    const hits = raycaster.intersectObjects(world.interactables, false);
    for (let i = 0; i < hits.length; i++) {
      const obj = hits[i].object;
      if (obj.userData.collected) continue;
      const info = obj.userData.interact;
      if (!info) continue;
      return { obj, info };
    }
    return null;
  }

  function tryInteract() {
    if (!activeTarget) return;
    const { obj, info } = activeTarget;

    if (info.type === "door") {
      const door = world.doors[info.doorId];
      if (!door) return;
      if (door.requiresPower && !state.powerRestored) {
        AUDIO.playDoorLocked();
        showToast("Power required. Insert 3 fuses into the basement breaker panel.");
        return;
      }
      if (!door.unlocked && door.lockedKey) {
        if (state.inventory.indexOf(door.lockedKey) !== -1) {
          door.unlocked = true;
          AUDIO.playSaveChime();
          showToast("Unlocked " + door.label + ".");
          if (door.id === "director") {
            state.checkpoint = { x: 0, y: 0, z: -8.0, yaw: 0, label: "Director's Office" };
            saveGame(true);
          }
        } else {
          AUDIO.playDoorLocked();
          const keyName = STORY.items[door.lockedKey] ? STORY.items[door.lockedKey].name : "a key";
          showToast("Locked — requires " + keyName + ".");
          return;
        }
      }
      door.open = !door.open;
      AUDIO.playDoorCreak(door.open);
      return;
    }

    if (info.type === "safe") {
      openSafeModal();
      return;
    }

    if (info.type === "exit") {
      if (!state.exitUnlocked) {
        AUDIO.playDoorLocked();
        showToast("Emergency Exit sealed. Read Subject 04's file on the exam table.");
        return;
      }
      triggerEnding();
      return;
    }

    if (info.type === "fusebox") {
      if (state.powerRestored) {
        showToast("Power is already restored.");
        return;
      }
      const heldFuses = state.inventory.filter(function (id) { return id.indexOf("fuse_") === 0; });
      if (heldFuses.length === 0) {
        AUDIO.playDoorLocked();
        showToast("Breaker panel needs 3 ceramic fuses (" + state.fusesInstalled + "/3 installed).");
        return;
      }
      heldFuses.forEach(function (fid) {
        state.inventory.splice(state.inventory.indexOf(fid), 1);
        state.fusesInstalled++;
      });
      world.updateFuseIndicators(state.fusesInstalled);
      el.fuseCount.textContent = state.fusesInstalled + " / 3";
      if (state.fusesInstalled >= 3) {
        state.powerRestored = true;
        world.setPowerRestored(true);
        AUDIO.playPowerUp();
        showChapter(5);
        showToast("Power restored! The Secret Laboratory door is unlocked.");
        showSubtitle("A heavy magnetic bolt clanks open on the north basement wall.", 5.0);
        saveGame(true);
      } else {
        AUDIO.playPickup();
        showToast("Inserted fuse (" + state.fusesInstalled + "/3 installed). Find the remaining fuses.");
      }
      return;
    }

    if (info.type === "document") {
      const id = info.docId;
      if (state.collectedIds.indexOf(id) === -1) state.collectedIds.push(id);
      if (info.meshGroup) info.meshGroup.visible = false;
      obj.userData.collected = true;
      openDocument(id);
      return;
    }

    if (info.type === "tape") {
      const tape = STORY.tapes[info.tapeId];
      if (!tape) return;
      AUDIO.playPickup();
      if (state.collectedIds.indexOf(info.tapeId) === -1) state.collectedIds.push(info.tapeId);
      if (info.meshGroup) info.meshGroup.visible = false;
      obj.userData.collected = true;
      showToast("Playing: " + tape.title);
      tapeQueue = tape.lines.slice();
      tapeTimer = 0.05;
      return;
    }

    if (info.type === "item") {
      AUDIO.playPickup();
      const key = info.itemId + "_" + Math.round(obj.position.x) + "_" + Math.round(obj.position.z);
      if (state.collectedIds.indexOf(key) === -1) state.collectedIds.push(key);
      if (info.meshGroup) info.meshGroup.visible = false;
      obj.userData.collected = true;

      if (info.itemId === "battery") {
        state.battery = Math.min(100, state.battery + 48);
        showToast("Picked up Battery (+48% charge).");
      } else {
        if (state.inventory.indexOf(info.itemId) === -1) state.inventory.push(info.itemId);
        const meta = STORY.items[info.itemId];
        showToast("Collected: " + (meta ? meta.name : info.itemId));
        if (info.itemId === "key_director" && !state.events.bedWatcherSeen) {
          state.events.bedWatcherSeen = true;
          chairScare = 1.0;
          AUDIO.playSting(false);
          AUDIO.playWhisper();
          watcher.appearAt(-19.5, 0, -4.5, "observing", 3.6);
          showSubtitle("The rocking chair creaks behind you. Something is standing between the beds.", 4.5);
        }
      }
      saveGame(true);
    }
  }

  // Collision Check (Circle vs AABB with floor elevation filter)
  const PLAYER_RADIUS = 0.42;
  function collides(x, y, z) {
    for (let i = 0; i < world.colliders.length; i++) {
      const c = world.colliders[i];
      if (!c.enabled) continue;
      if (y + 1.5 < c.minY || y + 0.1 > c.maxY) continue;
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return true;
    }
    return false;
  }

  function updateObjective() {
    if (state.exitUnlocked) {
      el.objectiveText.textContent = "Escape through the green Emergency Exit on the east wall.";
    } else if (state.powerRestored) {
      el.objectiveText.textContent = "Enter the Secret Laboratory and read Subject 04's record.";
    } else if (state.events.basementEntered) {
      el.objectiveText.textContent = "Evade THE WATCHER and restore the Breaker Box (" + state.fusesInstalled + "/3 fuses).";
    } else if (state.safeUnlocked) {
      el.objectiveText.textContent = "Check the Secret Archive (Dining Room) or unlock Basement B1 (NW Reception).";
    } else if (state.inventory.indexOf("key_director") !== -1) {
      el.objectiveText.textContent = "Open Director's Office (North Hall) and crack the safe.";
    } else if (currentZoneId === "village" || currentZoneId === "entrance") {
      el.objectiveText.textContent = "Inspect the abandoned car and enter Saint Mary Orphanage.";
    } else {
      el.objectiveText.textContent = "Search Bedrooms (key & photo) and Dining Room (04:19 clock & Fuse II).";
    }
  }

  // Main Animation Loop
  let frameId = 0;
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    if (gameMode === "title") {
      // Live atmospheric camera drift facing Saint Mary Orphanage porch
      camera.position.set(Math.sin(elapsed * 0.18) * 2.4, 2.3 + Math.sin(elapsed * 0.35) * 0.12, 34.5 + Math.cos(elapsed * 0.15) * 2.0);
      camera.lookAt(0, 2.7, 10);
      world.update(dt, elapsed, 0.1, 0);
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
      return;
    }

    let tension = 0;
    const gp = pollGamepad();
    if (gameMode === "playing") {
      // Arrow-key + Gamepad right-stick camera look
      if (keys.ArrowLeft) yaw += dt * 1.9;
      if (keys.ArrowRight) yaw -= dt * 1.9;
      if (keys.ArrowUp) pitch = Math.min(1.1, pitch + dt * 1.4);
      if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - dt * 1.4);
      if (gp.lookX !== 0) yaw -= gp.lookX * dt * 2.2;
      if (gp.lookY !== 0) pitch = Math.max(-1.15, Math.min(1.15, pitch - gp.lookY * dt * 1.65));

      let moveForward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touchMoveY + gp.moveY;
      let moveRight = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touchMoveX + gp.moveX;
      moveForward = Math.max(-1, Math.min(1, moveForward));
      moveRight = Math.max(-1, Math.min(1, moveRight));

      const isCrouch = !!keys.KeyC || !!keys.ControlLeft || touchCrouch || gp.crouch;
      const moving = Math.hypot(moveForward, moveRight) > 0.08;
      const wantsRun = !isCrouch && (!!keys.ShiftLeft || touchRun || gp.run) && moving && state.stamina > 4;

      const speed = wantsRun ? 5.2 : isCrouch ? 1.85 : 3.15;
      if (moving) {
        const len = Math.max(1, Math.hypot(moveForward, moveRight));
        const f = moveForward / len;
        const r = moveRight / len;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const vx = (-sinY * f + cosY * r) * speed * dt;
        const vz = (-cosY * f - sinY * r) * speed * dt;

        const nextX = playerPos.x + vx;
        if (!collides(nextX, playerPos.y, playerPos.z)) playerPos.x = nextX;
        const nextZ = playerPos.z + vz;
        if (!collides(playerPos.x, playerPos.y, nextZ)) playerPos.z = nextZ;

        bobTimer += dt * (wantsRun ? 12.5 : isCrouch ? 5.0 : 8.2);
        stepTimer -= dt;
        if (stepTimer <= 0) {
          stepTimer = wantsRun ? 0.31 : isCrouch ? 0.65 : 0.48;
          AUDIO.playFootstep(currentZoneId === "village" || currentZoneId === "entrance" ? "outdoor" : currentZoneId === "basement" ? "basement" : currentZoneId === "lab" ? "lab" : "indoor", wantsRun);
        }
        if (wantsRun) state.stamina = Math.max(0, state.stamina - dt * 24);
      } else {
        state.stamina = Math.min(100, state.stamina + dt * 16);
      }

      // Smooth floor elevation (including sloped stairwell down to B1!)
      const targetFloor = world.getFloorHeight(playerPos.x, playerPos.z);
      playerPos.y += (targetFloor - playerPos.y) * Math.min(1, dt * 14);

      const targetEye = isCrouch ? 1.08 : 1.66;
      eyeHeight += (targetEye - eyeHeight) * Math.min(1, dt * 10);
      const bob = moving ? Math.sin(bobTimer) * (wantsRun ? 0.065 : 0.036) : Math.sin(elapsed * 1.4) * 0.008;
      camera.position.set(playerPos.x, playerPos.y + eyeHeight + bob, playerPos.z);
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Zone transition & fog crossfade
      const newZone = world.getZoneId(playerPos.x, playerPos.y, playerPos.z);
      if (newZone !== currentZoneId) {
        currentZoneId = newZone;
        const zInfo = STORY.zones.find(function (z) { return z.id === newZone; });
        if (zInfo) {
          el.zoneName.textContent = zInfo.name;
          el.zoneSub.textContent = zInfo.subtitle;
          AUDIO.setAmbience(zInfo.ambience);
          scene.fog.color.setHex(zInfo.fogColor);
          scene.background.setHex(zInfo.fogColor);
          scene.fog.density = zInfo.fogDensity;
        }
        if (newZone === "reception" && !state.events.orphanageEntered) {
          state.events.orphanageEntered = true;
          showChapter(2);
          saveGame(true);
        }
        if (newZone === "office" && !state.events.officeEntered) {
          state.events.officeEntered = true;
          showChapter(3);
          saveGame(true);
        }
        if (newZone === "dining" && !state.events.dinClatterDone) {
          state.events.dinClatterDone = true;
          AUDIO.playSlam();
          watcher.appearAt(16.2, 0, -4.2, "observing", 2.6);
          showSubtitle("Metal plates clatter in the dark. The wall clock is frozen at 04:19.", 4.5);
        }
        if (newZone === "basement" && !state.events.basementEntered) {
          state.events.basementEntered = true;
          state.checkpoint = { x: -7.7, y: -3.8, z: -18.2, yaw: 0, label: "Underground Basement" };
          showChapter(4);
          saveGame(true);
          AUDIO.playWhisper();
          watcher.startHunting("basement");
          showSubtitle("Cold air surges from the pipes. You are not alone down here.", 5.0);
        }
        if (newZone === "lab" && !state.events.labEntered) {
          state.events.labEntered = true;
          state.checkpoint = { x: -6.0, y: -3.8, z: -31.8, yaw: 0, label: "Secret Laboratory" };
          saveGame(true);
          watcher.hide();
          showSubtitle("Project Hollow — Sector B2. Examine Subject 04 on the exam table.", 5.0);
        }
      }

      // Flashlight battery management
      if (state.flashlightOn) {
        state.battery = Math.max(0, state.battery - dt * 0.58);
        if (state.battery <= 0) {
          state.flashlightOn = false;
          AUDIO.playFlashlightClick(false);
          showToast("Flashlight battery depleted!");
        }
      }
      const lowFlicker = state.battery < 18 ? (Math.sin(elapsed * 28) > 0.35 ? 0.25 : 1.0) : 1.0;
      flashlight.intensity = state.flashlightOn ? 2.8 * lowFlicker : 0;
      flashCone.visible = state.flashlightOn && lowFlicker > 0.5;

      // Update Watcher AI & tension
      const wRes = watcher.update(dt, elapsed, playerPos, camera, state.flashlightOn, false);
      tension = wRes.tension;
      if (wRes.caught) {
        gameMode = "caught";
        if (document.exitPointerLock) document.exitPointerLock();
        AUDIO.playSting(true);
        el.modalCaught.classList.remove("hidden");
      }

      // Sanity reacts to darkness & Watcher proximity
      const sanityDrain = (tension > 0.35 ? tension * 6.5 : 0) + (!state.flashlightOn ? 1.8 : -1.5);
      state.sanity = Math.max(10, Math.min(100, state.sanity - sanityDrain * dt));
      el.vignette.style.opacity = String(Math.min(0.88, tension * 0.78 + (100 - state.sanity) / 260));

      // Random distant atmospheric horror events
      ambientEventTimer -= dt;
      if (ambientEventTimer <= 0) {
        ambientEventTimer = 22 + Math.random() * 18;
        if (Math.random() > 0.45) AUDIO.playWhisper();
        else AUDIO.playSlam();
      }

      // Raycast interaction prompt & touch button visual cues
      activeTarget = findInteractable();
      if (activeTarget) {
        el.promptText.textContent = "[E / A] " + activeTarget.info.label;
        el.promptBox.classList.add("show");
        el.crosshair.classList.add("active");
        if (el.tbtnInteract) el.tbtnInteract.classList.add("highlight");
      } else {
        el.promptBox.classList.remove("show");
        el.crosshair.classList.remove("active");
        if (el.tbtnInteract) el.tbtnInteract.classList.remove("highlight");
      }
      if (el.tbtnFlash) el.tbtnFlash.classList.toggle("is-on", state.flashlightOn);

      // Update HUD bars
      el.batteryBar.style.width = state.battery + "%";
      el.batteryVal.textContent = Math.round(state.battery) + "%";
      el.staminaBar.style.width = state.stamina + "%";
      el.sanityBar.style.width = state.sanity + "%";
      updateObjective();

      // Tape subtitle queue
      if (tapeQueue.length > 0) {
        tapeTimer -= dt;
        if (tapeTimer <= 0) {
          showSubtitle(tapeQueue.shift(), 4.2);
          tapeTimer = 4.4;
        }
      }
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) el.toastBox.classList.remove("show");
      }
      if (subtitleTimer > 0) {
        subtitleTimer -= dt;
        if (subtitleTimer <= 0) el.subtitleBar.classList.remove("show");
      }
      if (chapterCardTimer > 0) {
        chapterCardTimer -= dt;
        if (chapterCardTimer <= 0) el.chapterCard.classList.remove("show");
      }
      if (chairScare > 0) chairScare = Math.max(0, chairScare - dt * 0.14);
    } else if (gameMode === "ending") {
      // Smoothly gaze toward the observation glass & The Watcher
      camera.position.set(-6.0, -3.8 + 1.65, -36.5);
      camera.lookAt(-6.0, -3.8 + 2.2, -41.5);
      watcher.update(dt, elapsed, playerPos, camera, true, true);
      tension = 0.72;
    }

    AUDIO.update(dt, tension);
    world.update(dt, elapsed, tension, chairScare);
    renderer.render(scene, camera);
    frameId = requestAnimationFrame(tick);
  }

  // Bind UI Buttons
  el.btnNewGame.addEventListener("click", startNewGame);
  el.btnContinue.addEventListener("click", continueGame);
  el.docClose.addEventListener("click", closeAllModals);
  el.invClose.addEventListener("click", closeAllModals);
  el.safeClose.addEventListener("click", closeAllModals);
  el.btnResume.addEventListener("click", resumeGame);
  el.btnSave.addEventListener("click", function () { saveGame(false); });
  el.btnRestartPause.addEventListener("click", startNewGame);
  el.btnPlayAgain.addEventListener("click", startNewGame);
  if (el.btnChapters && el.chaptersList && el.modalChapters) {
    STORY.chapters.forEach(function (ch) {
      const row = document.createElement("div");
      row.className = "chapter-row";
      row.innerHTML =
        '<div class="chapter-row-head"><span>CHAPTER ' + ch.num + " — " + ch.title + "</span><span>" + ch.duration + "</span></div>" +
        "<p>" + ch.summary + "</p>";
      el.chaptersList.appendChild(row);
    });
    el.btnChapters.addEventListener("click", function () {
      AUDIO.init();
      el.modalChapters.classList.remove("hidden");
    });
    el.btnChaptersClose.addEventListener("click", function () {
      el.modalChapters.classList.add("hidden");
    });
  }
  el.btnInv.addEventListener("click", function () {
    if (gameMode === "playing") openInventory();
  });
  el.btnPause.addEventListener("click", function () {
    if (gameMode === "playing") pauseGame();
  });
  el.btnMute.addEventListener("click", function () {
    AUDIO.init();
    const next = !AUDIO.isMuted();
    AUDIO.setMuted(next);
    el.btnMute.textContent = next ? "Audio: Off" : "Audio: On";
  });
  el.btnRetryCheckpoint.addEventListener("click", function () {
    const cp = state.checkpoint || { x: 0, y: 0, z: 40, yaw: 0 };
    playerPos.set(cp.x, cp.y, cp.z);
    yaw = cp.yaw || 0;
    pitch = 0;
    state.battery = Math.max(state.battery, 55);
    state.sanity = 80;
    state.stamina = 100;
    if (state.events.basementEntered && !state.events.labEntered) {
      watcher.startHunting("basement");
    } else {
      watcher.hide();
    }
    enterPlayingMode();
    showToast("Returned to checkpoint: " + (cp.label || "Blackwood"));
  });

  // Enable Continue button if save exists
  el.btnContinue.disabled = !loadSavedState();

  // Start rendering loop
  frameId = requestAnimationFrame(tick);

  window.addEventListener("beforeunload", function () {
    cancelAnimationFrame(frameId);
    renderer.dispose();
  });
})();
