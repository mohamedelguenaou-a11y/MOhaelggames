/**
 * THE LAST NIGHT — الليلة الأخيرة (وادي الظلال)
 * محرك اللعبة الرئيسي (Three.js r128)
 * 8 فصول · سيارة البداية · الهاتف · الأدراج · شيفرة 0317 · خريطة · تلميحات · 3 إعدادات جرافيك · 3 نهايات · حفظ تلقائي
 */
(function () {
  const SAVE_KEY = "the_last_night_wadi_v2";
  const SETTINGS_KEY = "the_last_night_settings_v2";
  const STORY = window.TLN_STORY;
  const AUDIO = window.TLN_AUDIO;

  // Detect software WebGL strictly for rendering cost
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

  // DOM References
  const el = {
    canvasWrap: document.getElementById("canvas-wrap"),
    titleScreen: document.getElementById("title-screen"),
    lightningOverlay: document.getElementById("lightning-flash"),
    vignette: document.getElementById("damage-vignette"),
    btnNewGame: document.getElementById("btn-new-game"),
    btnContinue: document.getElementById("btn-continue"),
    btnChapters: document.getElementById("btn-chapters"),
    btnSettings: document.getElementById("btn-settings"),
    btnControls: document.getElementById("btn-controls"),
    btnAbout: document.getElementById("btn-about"),
    btnExit: document.getElementById("btn-exit"),
    hud: document.getElementById("hud"),
    chapterLabel: document.getElementById("chapter-label"),
    zoneName: document.getElementById("zone-name"),
    objectiveText: document.getElementById("objective-text"),
    batteryBar: document.getElementById("battery-bar"),
    batteryVal: document.getElementById("battery-val"),
    staminaBar: document.getElementById("stamina-bar"),
    sanityBar: document.getElementById("sanity-bar"),
    evidenceCount: document.getElementById("evidence-count"),
    btnMap: document.getElementById("btn-map"),
    btnHint: document.getElementById("btn-hint"),
    btnInv: document.getElementById("btn-inventory"),
    btnMute: document.getElementById("btn-mute"),
    btnPause: document.getElementById("btn-pause"),
    crosshair: document.getElementById("crosshair"),
    promptBox: document.getElementById("interact-prompt"),
    promptText: document.getElementById("interact-text"),
    toastBox: document.getElementById("toast-box"),
    subtitleBar: document.getElementById("subtitle-bar"),
    chapterCard: document.getElementById("chapter-card"),
    chapterCardKicker: document.getElementById("chapter-card-kicker"),
    chapterCardTitle: document.getElementById("chapter-card-title"),
    modalChapters: document.getElementById("modal-chapters"),
    chaptersList: document.getElementById("chapters-list"),
    btnChaptersClose: document.getElementById("btn-chapters-close"),
    modalSettings: document.getElementById("modal-settings"),
    btnSettingsClose: document.getElementById("btn-settings-close"),
    modalControls: document.getElementById("modal-controls"),
    btnControlsClose: document.getElementById("btn-controls-close"),
    modalAbout: document.getElementById("modal-about"),
    btnAboutClose: document.getElementById("btn-about-close"),
    charactersList: document.getElementById("characters-list"),
    modalPhone: document.getElementById("modal-phone"),
    btnPhoneClose: document.getElementById("btn-phone-close"),
    modalDoc: document.getElementById("modal-doc"),
    docTitle: document.getElementById("doc-title"),
    docMeta: document.getElementById("doc-meta"),
    docBody: document.getElementById("doc-body"),
    docClose: document.getElementById("btn-doc-close"),
    modalInv: document.getElementById("modal-inv"),
    invItems: document.getElementById("inv-items"),
    invDocs: document.getElementById("inv-docs"),
    invEvText: document.getElementById("inv-ev-text"),
    invBatCount: document.getElementById("inv-bat-count"),
    btnUseBattery: document.getElementById("btn-use-battery"),
    invClose: document.getElementById("btn-inv-close"),
    modalMap: document.getElementById("modal-map"),
    mapCanvas: document.getElementById("map-canvas"),
    mapZoneText: document.getElementById("map-zone-text"),
    btnMapClose: document.getElementById("btn-map-close"),
    modalSafe: document.getElementById("modal-safe"),
    safeDisplay: document.getElementById("safe-display"),
    safeMsg: document.getElementById("safe-msg"),
    safeClose: document.getElementById("btn-safe-close"),
    modalPause: document.getElementById("modal-pause"),
    btnResume: document.getElementById("btn-resume"),
    btnSave: document.getElementById("btn-save"),
    btnPauseSettings: document.getElementById("btn-pause-settings"),
    btnReturnTitle: document.getElementById("btn-return-title"),
    modalChoice: document.getElementById("modal-choice"),
    choiceMeta: document.getElementById("choice-meta"),
    btnChoiceShutdown: document.getElementById("btn-choice-shutdown"),
    btnChoiceListen: document.getElementById("btn-choice-listen"),
    btnChoiceEscape: document.getElementById("btn-choice-escape"),
    modalCaught: document.getElementById("modal-caught"),
    btnRetryCheckpoint: document.getElementById("btn-retry-cp"),
    modalEnding: document.getElementById("modal-ending"),
    endingEyebrow: document.getElementById("ending-eyebrow"),
    endingTitle: document.getElementById("ending-title"),
    endingStats: document.getElementById("ending-stats"),
    endingBody: document.getElementById("ending-body"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    btnEndingMenu: document.getElementById("btn-ending-menu"),
    touchJoystick: document.getElementById("touch-joystick"),
    touchStick: document.getElementById("touch-stick"),
    tbtnInteract: document.getElementById("tbtn-interact"),
    tbtnFlash: document.getElementById("tbtn-flash"),
    tbtnRun: document.getElementById("tbtn-run"),
    tbtnCrouch: document.getElementById("tbtn-crouch"),
    setSens: document.getElementById("set-sens"),
    valSens: document.getElementById("val-sens"),
    setMaster: document.getElementById("set-master"),
    valMaster: document.getElementById("val-master"),
    setMusic: document.getElementById("set-music"),
    valMusic: document.getElementById("val-music"),
    setSfx: document.getElementById("set-sfx"),
    valSfx: document.getElementById("val-sfx")
  };

  // Load Settings
  const defaultSettings = {
    quality: isSoftwareGl ? "low" : "ultra",
    shadows: isSoftwareGl ? "off" : "high",
    sensitivity: 1.0,
    master: 82,
    music: 65,
    sfx: 85,
    uiScale: "normal",
    touchMode: "auto"
  };

  let settings = (function () {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return Object.assign({}, defaultSettings, JSON.parse(raw));
    } catch (e) {}
    return Object.assign({}, defaultSettings);
  })();

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  // Three.js Setup (r128)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b10);
  scene.fog = new THREE.FogExp2(0x070b10, 0.036);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: "high-performance"
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.canvasWrap.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = window.TLN_TEXTURES.createAll(maxAniso);
  const world = window.TLN_WORLD.build(scene, textures, isSoftwareGl);
  const watcher = window.TLN_WATCHER.create(scene);

  // Flashlight attached to camera
  const flashlight = new THREE.SpotLight(0xfff1d4, 3.0, 30, Math.PI / 5.0, 0.58, 1.45);
  flashlight.position.set(0.18, -0.14, 0.08);
  flashlight.target.position.set(0, -0.1, -6.5);
  camera.add(flashlight);
  camera.add(flashlight.target);

  // Soft volumetric cone visual
  const coneGeo = new THREE.ConeGeometry(1.9, 8.8, 16, 1, true);
  coneGeo.translate(0, -4.4, 0);
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffecd0,
    transparent: true,
    opacity: 0.035,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const flashCone = new THREE.Mesh(coneGeo, coneMat);
  flashCone.position.set(0.18, -0.14, -0.2);
  camera.add(flashCone);

  const ambientEye = new THREE.PointLight(0x4b5f73, 0.28, 6.2, 2);
  camera.add(ambientEye);

  function applySettings() {
    if (isSoftwareGl) {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      flashlight.castShadow = false;
    } else {
      const pr = settings.quality === "low" ? 0.85 : settings.quality === "medium" ? 1.25 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr);
      const shOn = settings.shadows !== "off" && settings.quality !== "low";
      renderer.shadowMap.enabled = shOn;
      flashlight.castShadow = shOn;
      if (shOn) {
        const s = settings.shadows === "high" ? 1024 : 512;
        if (flashlight.shadow.mapSize.width !== s) {
          flashlight.shadow.mapSize.width = s;
          flashlight.shadow.mapSize.height = s;
          if (flashlight.shadow.map) { flashlight.shadow.map.dispose(); flashlight.shadow.map = null; }
        }
      }
    }
    world.setQualityPreset(settings.quality);
    AUDIO.setVolumes({
      master: settings.master / 100,
      music: settings.music / 100,
      sfx: settings.sfx / 100
    });
    document.body.classList.remove("ui-small", "ui-normal", "ui-large");
    document.body.classList.add("ui-" + (settings.uiScale || "normal"));

    document.body.classList.remove("touch-forced-off");
    if (settings.touchMode === "on") document.body.classList.add("touch-enabled");
    else if (settings.touchMode === "off") document.body.classList.add("touch-forced-off");

    // Sync UI widgets
    syncSegmented("set-quality", settings.quality);
    syncSegmented("set-shadows", settings.shadows);
    syncSegmented("set-uiscale", settings.uiScale);
    syncSegmented("set-touch", settings.touchMode);
    el.setSens.value = String(settings.sensitivity);
    el.valSens.textContent = Number(settings.sensitivity).toFixed(1);
    el.setMaster.value = String(settings.master);
    el.valMaster.textContent = settings.master + "%";
    el.setMusic.value = String(settings.music);
    el.valMusic.textContent = settings.music + "%";
    el.setSfx.value = String(settings.sfx);
    el.valSfx.textContent = settings.sfx + "%";
  }

  function syncSegmented(id, val) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    wrap.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-val") === val);
    });
  }

  // Game State
  let gameMode = "title"; // title | playing | paused | modal | caught | ending
  let modalReturnMode = "playing";
  let yaw = 0;
  let pitch = -0.02;
  const playerPos = new THREE.Vector3(0, 0, 54);
  let eyeHeight = 1.32;
  let bobTimer = 0;
  let stepTimer = 0;
  let currentZoneId = "road";
  let toastTimer = 0;
  let subtitleTimer = 0;
  let tapeQueue = [];
  let tapeTimer = 0;
  let chapterCardTimer = 0;
  let pendingCinematicText = "";
  let safeInput = "";
  let lightningTimer = 9;
  let lightningFlash = 0;
  let ambientTimer = 20;
  let elapsed = 0;
  let lastTime = performance.now();
  let frameId = 0;

  let state = createDefaultState();

  function createDefaultState() {
    return {
      pos: { x: 0, y: 0, z: 54 },
      yaw: 0,
      inCar: true,
      chapter: 1,
      battery: 100,
      spareBatteries: 0,
      flashlightOn: true,
      stamina: 100,
      sanity: 100,
      inventory: [],
      collectedIds: [],
      readDocs: [],
      heardTapes: [],
      evidenceFound: [],
      hospKeypadUnlocked: false,
      hospFusesInstalled: 0,
      hospPowerOn: false,
      checkpoint: { x: 0, y: 0, z: 54, yaw: 0, inCar: true, label: "الطريق الجبلي المظلم" },
      events: {
        roadVoiceHeard: false,
        villageEntered: false,
        house17Entered: false,
        familyRoomShadow: false,
        hospitalEntered: false,
        forestEntered: false,
        forestShadowSeen: false,
        labEntered: false,
        controlEntered: false,
        survSeen: false
      }
    };
  }

  function showChapter(num) {
    const ch = STORY.chapters.find(function (c) { return c.num === num; });
    if (!ch) return;
    state.chapter = Math.max(state.chapter || 1, num);
    el.chapterLabel.textContent = ch.title;
    el.chapterCardKicker.textContent = "الفصل " + ch.num + " · " + ch.duration;
    el.chapterCardTitle.textContent = ch.shortTitle;
    el.chapterCard.classList.add("show");
    chapterCardTimer = 3.9;
    AUDIO.playSting(false);
  }

  function updateEvidenceHud() {
    el.evidenceCount.textContent = state.evidenceFound.length + " / " + STORY.evidenceIds.length;
  }

  function saveGame(silent) {
    try {
      state.pos = { x: playerPos.x, y: playerPos.y, z: playerPos.z };
      state.yaw = yaw;
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      if (!silent) {
        AUDIO.playSaveChime();
        showToast("تم حفظ التقدم بنجاح.");
      }
      el.btnContinue.disabled = false;
    } catch (e) {}
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function applyLoadedState(saved) {
    state = Object.assign(createDefaultState(), saved);
    state.events = Object.assign(createDefaultState().events, saved.events || {});
    playerPos.set(state.pos.x, state.pos.y, state.pos.z);
    yaw = state.yaw || 0;
    pitch = 0;

    // Reset & restore pickups
    world.interactables.forEach(function (hit) {
      hit.userData.collected = false;
      const info = hit.userData.interact;
      if (info && info.meshGroup) info.meshGroup.visible = true;
      if (!info) return;
      const key = info.docId || info.tapeId || (info.itemId ? info.itemId + "_" + Math.round(hit.position.x) + "_" + Math.round(hit.position.z) : null);
      if (key && state.collectedIds.indexOf(key) !== -1) {
        if (info.meshGroup) info.meshGroup.visible = false;
        hit.userData.collected = true;
      }
    });

    world.resetDoors();
    world.resetDrawers();

    if (state.inventory.indexOf("key_house17") !== -1 && world.doors.house17) world.doors.house17.unlocked = true;
    if (state.inventory.indexOf("key_family_room") !== -1 && world.doors.family_room) world.doors.family_room.unlocked = true;
    if (state.inventory.indexOf("key_hospital") !== -1 && world.doors.hospital) world.doors.hospital.unlocked = true;
    if (state.inventory.indexOf("key_forest_gate") !== -1 && world.doors.forest_gate) world.doors.forest_gate.unlocked = true;
    if (state.hospKeypadUnlocked && world.doors.hosp_quarantine) world.doors.hosp_quarantine.unlocked = true;
    world.setHospitalPower(state.hospPowerOn, state.hospFusesInstalled);
    world.setEmergencyMode(state.chapter >= 8);

    updateEvidenceHud();
    const curCh = STORY.chapters.find(function (c) { return c.num === (state.chapter || 1); });
    if (curCh) el.chapterLabel.textContent = curCh.title;

    currentZoneId = world.getZoneId(playerPos.x, playerPos.y, playerPos.z);
    const zInfo = STORY.zones.find(function (z) { return z.id === currentZoneId; });
    if (zInfo) {
      el.zoneName.textContent = zInfo.name;
      AUDIO.setAmbience(zInfo.ambience);
      scene.fog.color.setHex(zInfo.fogColor);
      scene.background.setHex(zInfo.fogColor);
      scene.fog.density = zInfo.fogDensity;
    }

    watcher.hide();
    if (currentZoneId === "lab" || currentZoneId === "control") {
      if (state.chapter >= 8) {
        watcher.startHunting([{ x: -6, y: -4, z: -36 }, { x: 6, y: -4, z: -36 }, { x: 0, y: -4, z: -45 }], -4.0);
      }
    }
  }

  function startNewGame() {
    AUDIO.init();
    localStorage.removeItem(SAVE_KEY);
    state = createDefaultState();
    applyLoadedState(state);
    enterPlayingMode();
    showChapter(1);
    AUDIO.playPhoneAlert();
    showSubtitle("آدم: «توقفت السيارة فجأة وسط الطريق... وصلتني رسالة من يوسف رغم انقطاع الإشارة.»", 5.8);
  }

  function startAtChapter(num) {
    AUDIO.init();
    const ch = STORY.chapters.find(function (c) { return c.num === num; });
    if (!ch) return;
    state = createDefaultState();
    state.chapter = num;
    state.pos = { x: ch.spawn.x, y: ch.spawn.y, z: ch.spawn.z };
    state.yaw = ch.spawn.yaw || 0;
    state.inCar = !!ch.spawn.inCar;
    state.checkpoint = { x: ch.spawn.x, y: ch.spawn.y, z: ch.spawn.z, yaw: state.yaw, inCar: state.inCar, label: ch.shortTitle };

    // Grant prerequisite keys/progress cleanly for jumped chapter
    if (num >= 2) { state.evidenceFound.push("doc_youssef_sms"); state.readDocs.push("doc_youssef_sms"); state.events.villageEntered = true; }
    if (num >= 3) { state.inventory.push("key_house17"); state.evidenceFound.push("doc_family_photo"); state.readDocs.push("doc_family_photo"); state.events.house17Entered = true; }
    if (num >= 4) { state.inventory.push("key_family_room", "key_hospital"); state.evidenceFound.push("doc_father_diary", "doc_youssef_letter"); state.readDocs.push("doc_father_diary", "doc_youssef_letter"); state.events.hospitalEntered = true; }
    if (num >= 5) { state.inventory.push("key_forest_gate"); state.hospKeypadUnlocked = true; state.hospPowerOn = true; state.hospFusesInstalled = 2; state.evidenceFound.push("doc_samer_report"); state.readDocs.push("doc_samer_report"); state.events.forestEntered = true; }
    if (num >= 6) { state.evidenceFound.push("doc_lab_experiment"); state.readDocs.push("doc_lab_experiment"); state.events.labEntered = true; }
    if (num >= 7) { state.events.controlEntered = true; }
    if (num >= 8) { state.evidenceFound.push("doc_surveillance_log"); state.readDocs.push("doc_surveillance_log"); state.events.survSeen = true; }

    applyLoadedState(state);
    closeAllModals();
    enterPlayingMode();
    showChapter(num);
    saveGame(true);
  }

  function continueGame() {
    AUDIO.init();
    const saved = loadSavedState();
    if (!saved) { startNewGame(); return; }
    applyLoadedState(saved);
    enterPlayingMode();
    showToast("تمت استعادة آخر نقطة حفظ.");
  }

  function enterPlayingMode() {
    gameMode = "playing";
    el.titleScreen.classList.add("hidden");
    el.modalPause.classList.add("hidden");
    el.modalCaught.classList.add("hidden");
    el.modalEnding.classList.add("hidden");
    el.modalChoice.classList.add("hidden");
    el.hud.classList.remove("hidden");
    el.crosshair.classList.remove("hidden");
    requestLock();
  }

  function returnToTitle() {
    gameMode = "title";
    if (document.exitPointerLock) document.exitPointerLock();
    closeAllModals();
    el.modalPause.classList.add("hidden");
    el.modalEnding.classList.add("hidden");
    el.modalCaught.classList.add("hidden");
    el.hud.classList.add("hidden");
    el.crosshair.classList.add("hidden");
    el.chapterCard.classList.remove("show");
    el.titleScreen.classList.remove("hidden");
    el.btnContinue.disabled = !loadSavedState();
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

  function openOverlayModal(node) {
    modalReturnMode = el.titleScreen.classList.contains("hidden") ? (el.modalPause.classList.contains("hidden") ? "playing" : "paused") : "title";
    gameMode = "modal";
    if (document.exitPointerLock) document.exitPointerLock();
    node.classList.remove("hidden");
  }

  function closeAllModals() {
    [el.modalChapters, el.modalSettings, el.modalControls, el.modalAbout, el.modalPhone, el.modalDoc, el.modalInv, el.modalMap, el.modalSafe, el.modalChoice].forEach(function (m) {
      if (m) m.classList.add("hidden");
    });
    if (pendingCinematicText) {
      showSubtitle(pendingCinematicText, 5.4);
      pendingCinematicText = "";
    }
    if (!el.titleScreen.classList.contains("hidden")) {
      gameMode = "title";
    } else if (!el.modalPause.classList.contains("hidden")) {
      gameMode = "paused";
    } else if (!el.modalEnding.classList.contains("hidden")) {
      gameMode = "ending";
    } else {
      gameMode = "playing";
      requestLock();
    }
  }

  // Toast & Subtitle
  function showToast(msg, dur) {
    el.toastBox.textContent = msg;
    el.toastBox.classList.add("show");
    toastTimer = dur || 3.4;
  }

  function showSubtitle(msg, dur) {
    el.subtitleBar.textContent = msg;
    el.subtitleBar.classList.add("show");
    subtitleTimer = dur || 4.8;
  }

  function toggleFlashlight() {
    if (!state.flashlightOn && state.battery <= 0.5) {
      AUDIO.playFlashlightClick(false);
      showToast("بطارية المصباح فارغة! افتح الحقيبة (I) أو ابحث عن بطارية.");
      return;
    }
    state.flashlightOn = !state.flashlightOn;
    AUDIO.playFlashlightClick(state.flashlightOn);
  }

  // Modals: Phone, Document, Inventory, Map, Keypad, Choice
  function openPhoneModal() {
    AUDIO.playPhoneAlert();
    openOverlayModal(el.modalPhone);
    if (state.evidenceFound.indexOf("doc_youssef_sms") === -1) {
      state.evidenceFound.push("doc_youssef_sms");
      if (state.readDocs.indexOf("doc_youssef_sms") === -1) state.readDocs.push("doc_youssef_sms");
      updateEvidenceHud();
      saveGame(true);
    }
    pendingCinematicText = "آدم: «مستحيل... هذا رقم يوسف! عليّ الخروج من السيارة والتوجه إلى بوابة وادي الظلال.»";
  }

  function openDocument(docId) {
    const doc = STORY.documents[docId];
    if (!doc) return;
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
      AUDIO.playSaveChime();
      showToast("تم تسجيل دليل جديد (" + state.evidenceFound.length + "/" + STORY.evidenceIds.length + ")");
    }
    pendingCinematicText = doc.cinematic || "";
    saveGame(true);
    openOverlayModal(el.modalDoc);
  }

  function openInventory() {
    el.invEvText.textContent = state.evidenceFound.length + " / " + STORY.evidenceIds.length;
    el.invBatCount.textContent = String(state.spareBatteries || 0);
    el.btnUseBattery.disabled = (state.spareBatteries || 0) <= 0 || state.battery >= 99;

    el.invItems.innerHTML = "";
    if (state.inventory.length === 0) {
      el.invItems.innerHTML = '<p class="empty-note">لا توجد مفاتيح أو عناصر بعد.</p>';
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
    if (state.readDocs.length === 0 && state.heardTapes.length === 0) {
      el.invDocs.innerHTML = '<p class="empty-note">لم تعثر على مذكرات أو تسجيلات بعد.</p>';
    } else {
      state.readDocs.forEach(function (id) {
        const doc = STORY.documents[id];
        if (!doc) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inv-doc-btn";
        btn.textContent = "📄 " + doc.title;
        btn.addEventListener("click", function () {
          el.modalInv.classList.add("hidden");
          openDocument(id);
        });
        el.invDocs.appendChild(btn);
      });
      state.heardTapes.forEach(function (tid) {
        const tape = STORY.tapes[tid];
        if (!tape) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inv-doc-btn";
        btn.textContent = "📼 " + tape.title;
        btn.addEventListener("click", function () {
          closeAllModals();
          AUDIO.playTapeClick();
          tapeQueue = tape.lines.slice();
          tapeTimer = 0.05;
        });
        el.invDocs.appendChild(btn);
      });
    }
    openOverlayModal(el.modalInv);
  }

  function drawMiniMap() {
    const c = el.mapCanvas;
    if (!c) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#080d12";
    ctx.fillRect(0, 0, c.width, c.height);

    // Map world X:-30..30 -> 20..400, Z:-56..62 -> 20..440
    const mx = function (x) { return 210 + x * 6.2; };
    const mz = function (z) { return 225 + z * 3.55; };

    function box(x1, z1, x2, z2, fill, stroke, label) {
      const rx = mx(x1), ry = mz(z1), rw = mx(x2) - rx, rh = mz(z2) - ry;
      ctx.fillStyle = fill; ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.strokeRect(rx, ry, rw, rh);
      if (label) {
        ctx.fillStyle = "#e8dfd0";
        ctx.font = "bold 11px Cairo, Tahoma";
        ctx.textAlign = "center";
        ctx.fillText(label, rx + rw / 2, ry + rh / 2 + 4);
      }
    }

    box(-14, -54, 14, -42, "#24161a", "#c94242", "التحكم والمراقبة");
    box(-14, -42, 14, -31.5, "#102424", "#4cc2b0", "المختبر السري");
    box(-16, -24, 16, 8, "#0f1e14", "#3d6e4c", "الغابة السوداء");
    box(-11, 8, 11, 44, "#1a1815", "#7d6d55", "ساحة وادي الظلال");
    box(-27, 11, -11, 25, "#261b12", "#c8964a", "المنزل 17");
    box(11, 11, 27, 27, "#112222", "#52b3a5", "المستشفى");
    box(-5, 44, 5, 60, "#191c22", "#6e7a8a", "الطريق");

    // Landmarks dots
    ctx.fillStyle = "#e0b050";
    ctx.beginPath(); ctx.arc(mx(-7.5), mz(12.2), 4, 0, Math.PI * 2); ctx.fill(); // Mosque
    ctx.fillStyle = "#c04040";
    ctx.beginPath(); ctx.arc(mx(0), mz(-52.4), 5, 0, Math.PI * 2); ctx.fill(); // Console

    // Player Marker
    const px = mx(playerPos.x), pz = mz(playerPos.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-yaw);
    ctx.fillStyle = "#ffe588";
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
    ctx.restore();

    const zInfo = STORY.zones.find(function (z) { return z.id === currentZoneId; });
    el.mapZoneText.textContent = zInfo ? zInfo.name : "وادي الظلال";
  }

  function openKeypad() {
    safeInput = "";
    el.safeDisplay.textContent = "----";
    el.safeMsg.textContent = "أدخل الأرقام الأربعة للوقت الذي توقفت فيه ساعات القرية.";
    openOverlayModal(el.modalSafe);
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
          state.hospKeypadUnlocked = true;
          if (world.doors.hosp_quarantine) {
            world.doors.hosp_quarantine.unlocked = true;
            world.doors.hosp_quarantine.open = true;
          }
          saveGame(true);
          el.modalSafe.classList.add("hidden");
          gameMode = "playing";
          requestLock();
          showToast("تم فتح غرفة الحجر! (شيفرة 0317)");
          AUDIO.playDoorCreak(true);
        } else {
          AUDIO.playBeep(190, 0.28);
          el.safeMsg.textContent = "شيفرة خاطئة. تذكر الوقت المتوقف على ساعة القرية والمنزل 17.";
          safeInput = "";
        }
      } else if (safeInput.length < 4) {
        safeInput += k;
        AUDIO.playBeep(680 + Number(k) * 35, 0.06);
      }
      el.safeDisplay.textContent = safeInput.padEnd(4, "-");
    });
  });

  function triggerEnding(choiceType) {
    el.modalChoice.classList.add("hidden");
    gameMode = "ending";
    if (document.exitPointerLock) document.exitPointerLock();

    const evCount = state.evidenceFound.length;
    const evTotal = STORY.evidenceIds.length;
    let endKey = "disappearance";
    if (choiceType === "listen") {
      endKey = "last_message";
    } else if (choiceType === "shutdown" && evCount >= 6) {
      endKey = "truth";
    } else {
      endKey = "disappearance";
    }
    const endData = STORY.endings[endKey];
    AUDIO.triggerSilence(1.6);
    setTimeout(function () { AUDIO.playSting(true); }, 300);
    watcher.appearAt(0, -4.0, -47.0, "observing", 999);

    el.endingEyebrow.textContent = endData.eyebrow;
    el.endingTitle.textContent = endData.title;
    el.endingStats.textContent = "الأدلة: " + evCount + " / " + evTotal + " · الوثائق: " + state.readDocs.length + " · التسجيلات: " + state.heardTapes.length;
    el.endingBody.innerHTML = "";
    endData.paragraphs.forEach(function (p) {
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
  raycaster.far = 3.5;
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
      if (info.type === "phone" && !state.inCar) continue;
      if (info.type === "exit_car" && !state.inCar) continue;
      return { obj, info };
    }
    return null;
  }

  function tryInteract() {
    if (!activeTarget) {
      // Allow exiting car smoothly with E even if not aiming precisely at door handle
      if (state.inCar) {
        state.inCar = false;
        playerPos.set(-1.75, 0, 54);
        yaw = 0;
        pitch = 0;
        AUDIO.playDoorCreak(true);
        showToast("خرجت من السيارة — اتجه شمالاً نحو بوابة القرية.");
        saveGame(true);
      }
      return;
    }
    const { obj, info } = activeTarget;

    if (info.type === "phone") { openPhoneModal(); return; }
    if (info.type === "exit_car") {
      state.inCar = false;
      playerPos.set(-1.75, 0, 54);
      yaw = 0; pitch = 0;
      AUDIO.playDoorCreak(true);
      showToast("خرجت من السيارة — اتجه شمالاً نحو بوابة وادي الظلال.");
      saveGame(true);
      return;
    }

    if (info.type === "door") {
      const door = world.doors[info.doorId];
      if (!door) return;
      if (door.keypad && !door.unlocked) {
        openKeypad();
        return;
      }
      if (!door.unlocked && door.lockedKey) {
        if (state.inventory.indexOf(door.lockedKey) !== -1) {
          door.unlocked = true;
          AUDIO.playSaveChime();
          showToast("تم فتح " + door.label + ".");
        } else {
          AUDIO.playDoorLocked();
          const kn = STORY.items[door.lockedKey] ? STORY.items[door.lockedKey].name : "مفتاح";
          showToast("مغلق — يحتاج إلى: " + kn);
          return;
        }
      }
      door.open = !door.open;
      AUDIO.playDoorCreak(door.open);
      if (door.id === "family_room" && door.open && !state.events.familyRoomShadow) {
        state.events.familyRoomShadow = true;
        AUDIO.playSting(false, -0.4);
        watcher.appearAt(-25.8, 0, 18.0, "observing", 2.8);
        showSubtitle("آدم: «من هناك؟!... اختفى فور فتح الباب.»", 4.4);
      }
      return;
    }

    if (info.type === "drawer") {
      const dr = world.drawers[info.drawerId];
      if (!dr) return;
      dr.open = !dr.open;
      AUDIO.playDrawerSlide();
      if (dr.open && !dr.taken && dr.itemId) {
        dr.taken = true;
        if (state.inventory.indexOf(dr.itemId) === -1) state.inventory.push(dr.itemId);
        const im = STORY.items[dr.itemId];
        AUDIO.playPickup();
        showToast("وجدت داخل الدرج: " + (im ? im.name : dr.itemId));
        saveGame(true);
      }
      return;
    }

    if (info.type === "hospital_power") {
      if (state.hospPowerOn) {
        showToast("كهرباء المستشفى تعمل بالفعل.");
        return;
      }
      const held = state.inventory.filter(function (id) { return id.indexOf("fuse_h") === 0; });
      if (held.length === 0) {
        AUDIO.playDoorLocked();
        showToast("اللوحة تحتاج إلى فيوزين (" + state.hospFusesInstalled + "/2).");
        return;
      }
      held.forEach(function (fid) {
        state.inventory.splice(state.inventory.indexOf(fid), 1);
        state.hospFusesInstalled++;
      });
      if (state.hospFusesInstalled >= 2) {
        state.hospPowerOn = true;
        world.setHospitalPower(true, 2);
        AUDIO.playPowerUp();
        showToast("تمت إعادة تشغيل الكهرباء داخل المستشفى!");
        showSubtitle("أضاءت ممرات المستشفى... حان وقت التوجه شمالاً نحو الغابة السوداء.", 5.0);
        saveGame(true);
      } else {
        world.setHospitalPower(false, state.hospFusesInstalled);
        AUDIO.playPickup();
        showToast("تم تركيب فيوز (" + state.hospFusesInstalled + "/2). ابحث عن الفيوز الثاني.");
      }
      return;
    }

    if (info.type === "main_console") {
      el.choiceMeta.textContent = "الأدلة المكتشفة حتى الآن: " + state.evidenceFound.length + " / " + STORY.evidenceIds.length + ". اختر قرارك الأخير:";
      openOverlayModal(el.modalChoice);
      return;
    }

    if (info.type === "document") {
      const id = info.docId;
      if (state.collectedIds.indexOf(id) === -1 && info.meshGroup) state.collectedIds.push(id);
      if (info.meshGroup) { info.meshGroup.visible = false; obj.userData.collected = true; }
      openDocument(id);
      return;
    }

    if (info.type === "tape") {
      const tape = STORY.tapes[info.tapeId];
      if (!tape) return;
      AUDIO.playTapeClick();
      if (state.collectedIds.indexOf(info.tapeId) === -1) state.collectedIds.push(info.tapeId);
      if (state.heardTapes.indexOf(info.tapeId) === -1) state.heardTapes.push(info.tapeId);
      if (info.meshGroup) info.meshGroup.visible = false;
      obj.userData.collected = true;
      showToast("تشغيل: " + tape.title);
      tapeQueue = tape.lines.slice();
      tapeTimer = 0.05;
      saveGame(true);
      return;
    }

    if (info.type === "item") {
      AUDIO.playPickup();
      const key = info.itemId + "_" + Math.round(obj.position.x) + "_" + Math.round(obj.position.z);
      if (state.collectedIds.indexOf(key) === -1) state.collectedIds.push(key);
      if (info.meshGroup) info.meshGroup.visible = false;
      obj.userData.collected = true;
      if (info.itemId === "battery") {
        if (state.battery < 65) {
          state.battery = Math.min(100, state.battery + 48);
          showToast("تم شحن المصباح (+48%).");
        } else {
          state.spareBatteries = (state.spareBatteries || 0) + 1;
          showToast("أُضيفت بطارية احتياطية إلى الحقيبة.");
        }
      } else {
        if (state.inventory.indexOf(info.itemId) === -1) state.inventory.push(info.itemId);
        const meta = STORY.items[info.itemId];
        showToast("تم التقاط: " + (meta ? meta.name : info.itemId));
      }
      saveGame(true);
    }
  }

  // Input Handling
  const keys = {};
  let pointerLocked = false;
  let draggingLook = false;
  let lastMouseX = 0, lastMouseY = 0;

  function requestLock() {
    try { if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock(); } catch (e) {}
  }
  document.addEventListener("pointerlockchange", function () {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  });

  window.addEventListener("mousemove", function (e) {
    if (gameMode !== "playing") return;
    const s = Number(settings.sensitivity) || 1.0;
    if (pointerLocked) {
      yaw -= e.movementX * 0.0022 * s;
      pitch = Math.max(-1.18, Math.min(1.18, pitch - e.movementY * 0.0022 * s));
    } else if (draggingLook) {
      const dx = e.clientX - lastMouseX, dy = e.clientY - lastMouseY;
      yaw -= dx * 0.0038 * s;
      pitch = Math.max(-1.18, Math.min(1.18, pitch - dy * 0.0038 * s));
      lastMouseX = e.clientX; lastMouseY = e.clientY;
    }
  });

  renderer.domElement.addEventListener("mousedown", function (e) {
    AUDIO.init();
    if (gameMode === "playing") {
      if (!pointerLocked) requestLock();
      draggingLook = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
    }
  });
  window.addEventListener("mouseup", function () { draggingLook = false; });

  window.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    AUDIO.init();
    if (gameMode === "modal") {
      if (e.code === "Escape" || e.code === "KeyI" || e.code === "Tab" || e.code === "KeyM") {
        e.preventDefault(); closeAllModals();
      }
      return;
    }
    if (gameMode === "paused" && e.code === "Escape") { resumeGame(); return; }
    if (gameMode !== "playing") return;
    if (e.code === "KeyF") toggleFlashlight();
    else if (e.code === "KeyE") tryInteract();
    else if (e.code === "KeyI" || e.code === "Tab") { e.preventDefault(); openInventory(); }
    else if (e.code === "KeyM") { drawMiniMap(); openOverlayModal(el.modalMap); }
    else if (e.code === "KeyH") { showToast("تلميح: " + (STORY.hintsByZone[currentZoneId] || "استكشف المكان بحثاً عن الأدلة."), 5.5); }
    else if (e.code === "Escape" || e.code === "KeyP") pauseGame();
  });
  window.addEventListener("keyup", function (e) { keys[e.code] = false; });

  // Touch Controls
  let touchMoveX = 0, touchMoveY = 0, touchRun = false, touchCrouch = false;
  let joyTouchId = null, lookTouchId = null, lookTouchX = 0, lookTouchY = 0;

  function enableTouchUI() {
    if (settings.touchMode !== "off") document.body.classList.add("touch-enabled");
  }
  if ("ontouchstart" in window || navigator.maxTouchPoints > 0 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)) {
    enableTouchUI();
  }
  window.addEventListener("touchstart", enableTouchUI, { passive: true, once: true });

  function updateJoystick(t) {
    const rect = el.touchJoystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, maxR = rect.width * 0.36;
    let dx = t.clientX - cx, dy = t.clientY - cy, dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    el.touchStick.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
    touchMoveX = maxR > 0 ? dx / maxR : 0; touchMoveY = maxR > 0 ? -dy / maxR : 0;
  }

  el.touchJoystick.addEventListener("touchstart", function (e) {
    e.preventDefault(); AUDIO.init(); enableTouchUI();
    if (joyTouchId !== null) return;
    joyTouchId = e.changedTouches[0].identifier; updateJoystick(e.changedTouches[0]);
  }, { passive: false });
  el.touchJoystick.addEventListener("touchmove", function (e) {
    if (joyTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId) { e.preventDefault(); updateJoystick(e.changedTouches[i]); break; }
    }
  }, { passive: false });
  const endJoy = function (e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId) {
        joyTouchId = null; touchMoveX = 0; touchMoveY = 0; el.touchStick.style.transform = "translate(0,0)";
      }
    }
  };
  el.touchJoystick.addEventListener("touchend", endJoy, { passive: true });
  el.touchJoystick.addEventListener("touchcancel", endJoy, { passive: true });

  renderer.domElement.addEventListener("touchstart", function (e) {
    AUDIO.init(); enableTouchUI();
    if (gameMode !== "playing" || lookTouchId !== null) return;
    lookTouchId = e.changedTouches[0].identifier;
    lookTouchX = e.changedTouches[0].clientX; lookTouchY = e.changedTouches[0].clientY;
  }, { passive: true });
  renderer.domElement.addEventListener("touchmove", function (e) {
    if (gameMode !== "playing" || lookTouchId === null) return;
    const s = Number(settings.sensitivity) || 1.0;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId) {
        e.preventDefault();
        yaw -= (t.clientX - lookTouchX) * 0.005 * s;
        pitch = Math.max(-1.18, Math.min(1.18, pitch - (t.clientY - lookTouchY) * 0.0046 * s));
        lookTouchX = t.clientX; lookTouchY = t.clientY; break;
      }
    }
  }, { passive: false });
  const endLook = function (e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId) lookTouchId = null;
    }
  };
  renderer.domElement.addEventListener("touchend", endLook, { passive: true });
  renderer.domElement.addEventListener("touchcancel", endLook, { passive: true });

  const bindTouchBtn = function (node, fn) {
    node.addEventListener("touchstart", function (e) { e.preventDefault(); AUDIO.init(); fn(); }, { passive: false });
    node.addEventListener("click", fn);
  };
  bindTouchBtn(el.tbtnInteract, function () { if (gameMode === "playing") tryInteract(); });
  bindTouchBtn(el.tbtnFlash, function () { if (gameMode === "playing") toggleFlashlight(); });
  bindTouchBtn(el.tbtnRun, function () { touchRun = !touchRun; el.tbtnRun.classList.toggle("active", touchRun); });
  bindTouchBtn(el.tbtnCrouch, function () {
    touchCrouch = !touchCrouch;
    if (touchCrouch) { touchRun = false; el.tbtnRun.classList.remove("active"); }
    el.tbtnCrouch.classList.toggle("active", touchCrouch);
  });

  // Gamepad polling
  let gpPrev = [], gpCrouch = false;
  function dz(v) { return Math.abs(v || 0) < 0.16 ? 0 : v; }
  function pollGamepad() {
    if (!navigator.getGamepads) return { mx: 0, my: 0, lx: 0, ly: 0, run: false, crouch: false };
    const pads = navigator.getGamepads();
    let pad = null;
    for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
    if (!pad) { gpPrev = []; return { mx: 0, my: 0, lx: 0, ly: 0, run: false, crouch: false }; }
    const p = function (i) { return !!(pad.buttons[i] && pad.buttons[i].pressed); };
    const jp = function (i) { return p(i) && !gpPrev[i]; };
    if (jp(0)) { if (gameMode === "playing") tryInteract(); else if (gameMode === "modal") closeAllModals(); else if (gameMode === "paused") resumeGame(); }
    if (jp(1)) { if (gameMode === "modal") closeAllModals(); else if (gameMode === "paused") resumeGame(); else if (gameMode === "playing") gpCrouch = !gpCrouch; }
    if (jp(2) && gameMode === "playing") toggleFlashlight();
    if (jp(3) && (gameMode === "playing" || gameMode === "modal")) { if (gameMode === "modal") closeAllModals(); else openInventory(); }
    if (jp(9)) { if (gameMode === "playing") pauseGame(); else if (gameMode === "paused") resumeGame(); }
    gpPrev = pad.buttons.map(function (b) { return !!b.pressed; });
    return { mx: dz(pad.axes[0]), my: -dz(pad.axes[1]), lx: dz(pad.axes[2]), ly: dz(pad.axes[3]), run: p(5) || p(7), crouch: gpCrouch };
  }

  // Collision
  const PLAYER_RADIUS = 0.42;
  function collides(x, y, z) {
    for (let i = 0; i < world.colliders.length; i++) {
      const c = world.colliders[i];
      if (!c.enabled) continue;
      if (y + 1.5 < c.minY || y + 0.1 > c.maxY) continue;
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - cx, dz2 = z - cz;
      if (dx * dx + dz2 * dz2 < PLAYER_RADIUS * PLAYER_RADIUS) return true;
    }
    return false;
  }

  function updateObjective() {
    if (state.inCar) el.objectiveText.textContent = "افحص الهاتف على لوحة السيارة أو اضغط E للخروج.";
    else if (currentZoneId === "road") el.objectiveText.textContent = "تقدّم شمالاً نحو بوابة قرية وادي الظلال.";
    else if (currentZoneId === "village") {
      if (state.inventory.indexOf("key_forest_gate") !== -1) el.objectiveText.textContent = "افتح بوابة الغابة السوداء شمال الساحة.";
      else if (state.inventory.indexOf("key_hospital") !== -1) el.objectiveText.textContent = "اتجه شرقاً نحو المستشفى المهجور.";
      else if (state.inventory.indexOf("key_house17") !== -1) el.objectiveText.textContent = "افتح المنزل رقم 17 غرب الساحة.";
      else el.objectiveText.textContent = "ابحث عند الدكان عن مفتاح المنزل 17 وعند المسجد عن الصورة.";
    } else if (currentZoneId === "house17") {
      el.objectiveText.textContent = state.inventory.indexOf("key_hospital") !== -1
        ? "عُد إلى الساحة واتجه شرقاً إلى المستشفى المهجور."
        : "افتح درج مكتب الأب، واقرأ مذكراته ورسالة يوسف في الغرفة المغلقة.";
    } else if (currentZoneId === "hospital") {
      el.objectiveText.textContent = state.hospPowerOn
        ? "خذ مفتاح الغابة من غرفة الحجر (0317) وتوجه شمالاً."
        : "أدخل شيفرة 0317، اجمع الفيوزين (2/2)، وأعد تشغيل الكهرباء.";
    } else if (currentZoneId === "forest") {
      el.objectiveText.textContent = "اتبع العلامات المضيئة على الأشجار نحو المختبر السري.";
    } else if (currentZoneId === "lab") {
      el.objectiveText.textContent = "اقرأ ملف التجربة وشغّل تسجيل يوسف، ثم اصعد إلى غرفة المراقبة.";
    } else {
      el.objectiveText.textContent = "افحص شاشة المراقبة (كاميرا 04) ثم تفاعل مع لوحة التحكم الرئيسية.";
    }
  }

  // Software WebGL frame pacing
  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || !gl.fenceSync) { frameId = setTimeout(cb, 80); return; }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = function () {
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) frameId = setTimeout(poll, 6);
      else { gl.deleteSync(sync); frameId = setTimeout(cb, 80); }
    };
    frameId = setTimeout(poll, 6);
  }

  function scheduleNext() {
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  function tick(now) {
    const ts = typeof now === "number" ? now : performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTime) / 1000));
    lastTime = ts;
    elapsed += dt;

    const isOutdoor = currentZoneId === "road" || currentZoneId === "village" || currentZoneId === "forest";

    // Lightning & thunder cycle outdoors
    if (gameMode === "playing" || gameMode === "title") {
      lightningTimer -= dt;
      if (lightningTimer <= 0 && isOutdoor) {
        lightningFlash = 1.0;
        lightningTimer = 14 + Math.random() * 18;
        AUDIO.playThunder(currentZoneId === "forest" ? 0.9 : 0.7);
      }
      lightningFlash = Math.max(0, lightningFlash - dt * 2.8);
      el.lightningOverlay.style.opacity = isOutdoor ? String((lightningFlash * 0.48).toFixed(2)) : "0";
    }

    if (gameMode === "title") {
      camera.position.set(Math.sin(elapsed * 0.14) * 2.6, 2.2, 46 + Math.cos(elapsed * 0.12) * 1.8);
      camera.lookAt(0, 2.8, 22);
      world.update(dt, elapsed, 0.1, playerPos, true, lightningFlash);
      renderer.render(scene, camera);
      scheduleNext();
      return;
    }

    let tension = 0;
    const gp = pollGamepad();

    if (gameMode === "playing") {
      const sens = Number(settings.sensitivity) || 1.0;
      if (keys.ArrowLeft) yaw += dt * 1.9 * sens;
      if (keys.ArrowRight) yaw -= dt * 1.9 * sens;
      if (keys.ArrowUp) pitch = Math.min(1.18, pitch + dt * 1.4 * sens);
      if (keys.ArrowDown) pitch = Math.max(-1.18, pitch - dt * 1.4 * sens);
      if (gp.lx !== 0) yaw -= gp.lx * dt * 2.1 * sens;
      if (gp.ly !== 0) pitch = Math.max(-1.18, Math.min(1.18, pitch - gp.ly * dt * 1.6 * sens));

      if (state.inCar) {
        // Seated inside stalled car: can look around freely, press E to exit!
        eyeHeight = 1.24;
        camera.position.set(-0.36, 1.24, 53.95);
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
      } else {
        let mf = Math.max(-1, Math.min(1, (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touchMoveY + gp.my));
        let mr = Math.max(-1, Math.min(1, (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touchMoveX + gp.mx));
        const crouch = !!keys.KeyC || !!keys.ControlLeft || touchCrouch || gp.crouch;
        const moving = Math.hypot(mf, mr) > 0.08;
        const running = !crouch && (!!keys.ShiftLeft || touchRun || gp.run) && moving && state.stamina > 4;
        const speed = running ? 5.2 : crouch ? 1.85 : 3.2;

        if (moving) {
          const len = Math.max(1, Math.hypot(mf, mr));
          const f = mf / len, r = mr / len;
          const sy = Math.sin(yaw), cy = Math.cos(yaw);
          const vx = (-sy * f + cy * r) * speed * dt;
          const vz = (-cy * f - sy * r) * speed * dt;
          if (!collides(playerPos.x + vx, playerPos.y, playerPos.z)) playerPos.x += vx;
          if (!collides(playerPos.x, playerPos.y, playerPos.z + vz)) playerPos.z += vz;

          bobTimer += dt * (running ? 12 : crouch ? 5 : 8);
          stepTimer -= dt;
          if (stepTimer <= 0) {
            stepTimer = running ? 0.31 : crouch ? 0.66 : 0.48;
            AUDIO.playFootstep(currentZoneId, running);
          }
          if (running) state.stamina = Math.max(0, state.stamina - dt * 22);
        } else {
          state.stamina = Math.min(100, state.stamina + dt * 16);
        }

        const tf = world.getFloorHeight(playerPos.x, playerPos.z);
        playerPos.y += (tf - playerPos.y) * Math.min(1, dt * 14);
        const te = crouch ? 1.08 : 1.66;
        eyeHeight += (te - eyeHeight) * Math.min(1, dt * 10);
        const bob = moving ? Math.sin(bobTimer) * (running ? 0.06 : 0.032) : Math.sin(elapsed * 1.4) * 0.008;
        camera.position.set(playerPos.x, playerPos.y + eyeHeight + bob, playerPos.z);
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;
      }

      // Zone transition & Story Beats
      const nz = world.getZoneId(playerPos.x, playerPos.y, playerPos.z);
      if (nz !== currentZoneId) {
        currentZoneId = nz;
        const zInfo = STORY.zones.find(function (z) { return z.id === nz; });
        if (zInfo) {
          el.zoneName.textContent = zInfo.name;
          AUDIO.setAmbience(zInfo.ambience);
          scene.fog.color.setHex(zInfo.fogColor);
          scene.background.setHex(zInfo.fogColor);
          scene.fog.density = zInfo.fogDensity;
        }
        if (nz === "village" && !state.events.villageEntered) {
          state.events.villageEntered = true;
          state.checkpoint = { x: playerPos.x, y: 0, z: playerPos.z, yaw: yaw, inCar: false, label: "ساحة وادي الظلال" };
          showChapter(2);
          AUDIO.playDistantCall(0.35);
          showSubtitle("صوت بعيد ينادي من الضباب: «آدم... لا تطفئ المصباح...»", 5.0);
          watcher.appearAt(0, 0, 11.5, "observing", 3.4);
          saveGame(true);
        }
        if (nz === "house17" && !state.events.house17Entered) {
          state.events.house17Entered = true;
          state.checkpoint = { x: -12.8, y: 0, z: 18, yaw: Math.PI / 2, inCar: false, label: "المنزل رقم 17" };
          showChapter(3);
          saveGame(true);
        }
        if (nz === "hospital" && !state.events.hospitalEntered) {
          state.events.hospitalEntered = true;
          state.checkpoint = { x: 12.8, y: 0, z: 18, yaw: -Math.PI / 2, inCar: false, label: "المستشفى المهجور" };
          showChapter(4);
          AUDIO.playWhisper(-0.4);
          saveGame(true);
        }
        if (nz === "forest" && !state.events.forestEntered) {
          state.events.forestEntered = true;
          state.checkpoint = { x: 0, y: 0, z: 5.5, yaw: 0, inCar: false, label: "الغابة السوداء" };
          showChapter(5);
          saveGame(true);
        }
        if (nz === "lab" && !state.events.labEntered) {
          state.events.labEntered = true;
          state.checkpoint = { x: 0, y: -4.0, z: -33.2, yaw: 0, inCar: false, label: "المختبر السري" };
          showChapter(6);
          AUDIO.triggerSilence(1.8);
          saveGame(true);
        }
        if (nz === "control" && !state.events.controlEntered) {
          state.events.controlEntered = true;
          state.checkpoint = { x: 0, y: -4.0, z: -44.0, yaw: 0, inCar: false, label: "غرفة المراقبة والتحكم" };
          showChapter(7);
          saveGame(true);
        }
      }

      // Ch 1 distant call on dark road after exiting car
      if (!state.inCar && currentZoneId === "road" && !state.events.roadVoiceHeard && playerPos.z < 49.5) {
        state.events.roadVoiceHeard = true;
        AUDIO.playDistantCall(-0.2);
        showSubtitle("صوت خافت عبر المطر: «آدم...» — لم ترَ أحداً قرب البوابة.", 4.6);
      }

      // Ch 5 first clear sighting of "الظل" inside Black Forest!
      if (currentZoneId === "forest" && !state.events.forestShadowSeen && playerPos.z < -6) {
        state.events.forestShadowSeen = true;
        AUDIO.playSting(false, 0.25);
        watcher.appearAt(2.8, 0, -16.8, "observing", 5.2);
        showSubtitle("آدم: «من يقف بين الأشجار هناك؟!» — كيان طويل يراقبك بصمت من بعيد.", 5.0);
      }

      // Ch 8 energy loss trigger after viewing Surveillance log
      if (currentZoneId === "control" && state.readDocs.indexOf("doc_surveillance_log") !== -1 && state.chapter < 8) {
        showChapter(8);
        world.setEmergencyMode(true);
        AUDIO.playSlam(0);
        showSubtitle("بدأت طاقة المنشأة بالانهيار! توجّه إلى لوحة التحكم الرئيسية بالشمال.", 5.4);
        watcher.startHunting([{ x: -8, y: -4, z: -36 }, { x: 8, y: -4, z: -36 }, { x: 0, y: -4, z: -46 }], -4.0);
      }

      // Flashlight battery
      if (state.flashlightOn) {
        state.battery = Math.max(0, state.battery - dt * 0.42);
        if (state.battery <= 0) {
          state.flashlightOn = false;
          AUDIO.playFlashlightClick(false);
          showToast("نفدت بطارية المصباح!");
        }
      }
      const lowFlicker = state.battery < 16 ? (Math.sin(elapsed * 26) > 0.35 ? 0.25 : 1.0) : 1.0;
      flashlight.intensity = state.flashlightOn ? 3.0 * lowFlicker : 0;
      flashCone.visible = state.flashlightOn && lowFlicker > 0.5;

      // Update The Shadow AI
      const wRes = watcher.update(dt, elapsed, playerPos, camera, state.flashlightOn, false);
      tension = wRes.tension;
      if (wRes.caught) {
        gameMode = "caught";
        if (document.exitPointerLock) document.exitPointerLock();
        AUDIO.playSting(true);
        el.modalCaught.classList.remove("hidden");
      }

      // Sanity & vignette
      const drain = (tension > 0.35 ? tension * 5.8 : 0) + (!state.flashlightOn ? 1.5 : -1.5);
      state.sanity = Math.max(12, Math.min(100, state.sanity - drain * dt));
      el.vignette.style.opacity = String(Math.min(0.88, tension * 0.78 + (100 - state.sanity) / 280));

      // Ambient distant horror event
      ambientTimer -= dt;
      if (ambientTimer <= 0) {
        ambientTimer = 24 + Math.random() * 20;
        if (Math.random() > 0.45) AUDIO.playWhisper();
        else AUDIO.playSlam((Math.random() - 0.5) * 1.4);
      }

      // Interaction prompt
      activeTarget = findInteractable();
      if (activeTarget) {
        el.promptText.textContent = "اضغط E للتفاعل — " + activeTarget.info.label;
        el.promptBox.classList.add("show");
        el.crosshair.classList.add("active");
        el.tbtnInteract.classList.add("highlight");
      } else if (state.inCar) {
        el.promptText.textContent = "انظر للهاتف أو اضغط E للخروج من السيارة";
        el.promptBox.classList.add("show");
        el.crosshair.classList.remove("active");
      } else {
        el.promptBox.classList.remove("show");
        el.crosshair.classList.remove("active");
        el.tbtnInteract.classList.remove("highlight");
      }
      el.tbtnFlash.classList.toggle("is-on", state.flashlightOn);

      // Meters & objective
      el.batteryBar.style.width = state.battery + "%";
      el.batteryVal.textContent = Math.round(state.battery) + "%";
      el.staminaBar.style.width = state.stamina + "%";
      el.sanityBar.style.width = state.sanity + "%";
      updateObjective();

      // Timers
      if (tapeQueue.length > 0) {
        tapeTimer -= dt;
        if (tapeTimer <= 0) { showSubtitle(tapeQueue.shift(), 4.5); tapeTimer = 4.7; }
      }
      if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) el.toastBox.classList.remove("show"); }
      if (subtitleTimer > 0) { subtitleTimer -= dt; if (subtitleTimer <= 0) el.subtitleBar.classList.remove("show"); }
      if (chapterCardTimer > 0) { chapterCardTimer -= dt; if (chapterCardTimer <= 0) el.chapterCard.classList.remove("show"); }
    } else if (gameMode === "ending") {
      camera.position.set(0, -4.0 + 1.65, -42.5);
      camera.lookAt(0, -4.0 + 1.8, -50.5);
      watcher.update(dt, elapsed, playerPos, camera, true, true);
      tension = 0.72;
    }

    AUDIO.update(dt, tension);
    world.update(dt, elapsed, tension, playerPos, isOutdoor, lightningFlash);
    renderer.render(scene, camera);
    scheduleNext();
  }

  // Populate Chapters Grid & Characters List
  STORY.chapters.forEach(function (ch) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chapter-card-btn";
    btn.innerHTML =
      '<img src="' + ch.thumb + '" alt="' + ch.shortTitle + '" referrerpolicy="no-referrer" />' +
      '<div><strong>' + ch.title + '</strong><span class="ch-dur">' + ch.duration + '</span><p>' + ch.summary + '</p></div>';
    btn.addEventListener("click", function () { startAtChapter(ch.num); });
    el.chaptersList.appendChild(btn);
  });

  STORY.characters.forEach(function (ch) {
    const card = document.createElement("div");
    card.className = "char-card";
    card.innerHTML = "<strong>" + ch.name + "</strong><small>" + ch.role + "</small><p>" + ch.desc + "</p>";
    el.charactersList.appendChild(card);
  });

  // Bind UI Buttons
  el.btnNewGame.addEventListener("click", startNewGame);
  el.btnContinue.addEventListener("click", continueGame);
  el.btnChapters.addEventListener("click", function () { AUDIO.init(); openOverlayModal(el.modalChapters); });
  el.btnChaptersClose.addEventListener("click", closeAllModals);
  el.btnSettings.addEventListener("click", function () { AUDIO.init(); openOverlayModal(el.modalSettings); });
  el.btnPauseSettings.addEventListener("click", function () { openOverlayModal(el.modalSettings); });
  el.btnSettingsClose.addEventListener("click", function () { saveSettings(); applySettings(); closeAllModals(); showToast("تم حفظ الإعدادات."); });
  el.btnControls.addEventListener("click", function () { AUDIO.init(); openOverlayModal(el.modalControls); });
  el.btnControlsClose.addEventListener("click", closeAllModals);
  el.btnAbout.addEventListener("click", function () { AUDIO.init(); openOverlayModal(el.modalAbout); });
  el.btnAboutClose.addEventListener("click", closeAllModals);
  el.btnExit.addEventListener("click", function () {
    showToast("للمغادرة يمكنك التبديل إلى لعبة أخرى من شريط الألعاب بالأعلى.");
  });
  el.btnPhoneClose.addEventListener("click", closeAllModals);
  el.docClose.addEventListener("click", closeAllModals);
  el.invClose.addEventListener("click", closeAllModals);
  el.btnUseBattery.addEventListener("click", function () {
    if ((state.spareBatteries || 0) > 0) {
      state.spareBatteries--;
      state.battery = Math.min(100, state.battery + 48);
      AUDIO.playPickup();
      showToast("تم شحن المصباح (+48%).");
      openInventory();
    }
  });
  el.mapZoneText && el.btnMap.addEventListener("click", function () { if (gameMode === "playing") { drawMiniMap(); openOverlayModal(el.modalMap); } });
  el.btnMapClose.addEventListener("click", closeAllModals);
  el.btnHint.addEventListener("click", function () {
    if (gameMode === "playing") showToast("تلميح: " + (STORY.hintsByZone[currentZoneId] || "استكشف المنطقة."), 5.5);
  });
  el.btnInv.addEventListener("click", function () { if (gameMode === "playing") openInventory(); });
  el.btnPause.addEventListener("click", function () { if (gameMode === "playing") pauseGame(); });
  el.btnMute.addEventListener("click", function () {
    AUDIO.init();
    const next = !AUDIO.isMuted();
    AUDIO.setMuted(next);
    el.btnMute.textContent = next ? "الصوت: صامت" : "الصوت: مفعل";
  });
  el.btnResume.addEventListener("click", resumeGame);
  el.btnSave.addEventListener("click", function () { saveGame(false); });
  el.btnReturnTitle.addEventListener("click", returnToTitle);
  el.safeClose.addEventListener("click", closeAllModals);
  el.btnChoiceShutdown.addEventListener("click", function () { triggerEnding("shutdown"); });
  el.btnChoiceListen.addEventListener("click", function () { triggerEnding("listen"); });
  el.btnChoiceEscape.addEventListener("click", function () { triggerEnding("escape"); });
  el.btnPlayAgain.addEventListener("click", startNewGame);
  el.btnEndingMenu.addEventListener("click", returnToTitle);
  el.btnRetryCheckpoint.addEventListener("click", function () {
    const cp = state.checkpoint || { x: 0, y: 0, z: 54, yaw: 0, inCar: true };
    playerPos.set(cp.x, cp.y, cp.z);
    yaw = cp.yaw || 0; pitch = 0; state.inCar = !!cp.inCar;
    state.battery = Math.max(state.battery, 60);
    state.sanity = 85; state.stamina = 100;
    if (currentZoneId === "lab" || currentZoneId === "control") {
      watcher.startHunting([{ x: -8, y: -4, z: -36 }, { x: 8, y: -4, z: -36 }], -4.0);
    } else watcher.hide();
    enterPlayingMode();
    showToast("عدت إلى نقطة الحفظ: " + (cp.label || "وادي الظلال"));
  });

  // Wire Settings Controls
  ["set-quality", "set-shadows", "set-uiscale", "set-touch"].forEach(function (id) {
    const keyMap = { "set-quality": "quality", "set-shadows": "shadows", "set-uiscale": "uiScale", "set-touch": "touchMode" };
    const wrap = document.getElementById(id);
    if (!wrap) return;
    wrap.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        settings[keyMap[id]] = b.getAttribute("data-val");
        saveSettings(); applySettings();
      });
    });
  });
  el.setSens.addEventListener("input", function () { settings.sensitivity = Number(el.setSens.value); el.valSens.textContent = settings.sensitivity.toFixed(1); });
  el.setMaster.addEventListener("input", function () { settings.master = Number(el.setMaster.value); el.valMaster.textContent = settings.master + "%"; AUDIO.setVolumes({ master: settings.master / 100 }); });
  el.setMusic.addEventListener("input", function () { settings.music = Number(el.setMusic.value); el.valMusic.textContent = settings.music + "%"; AUDIO.setVolumes({ music: settings.music / 100 }); });
  el.setSfx.addEventListener("input", function () { settings.sfx = Number(el.setSfx.value); el.valSfx.textContent = settings.sfx + "%"; AUDIO.setVolumes({ sfx: settings.sfx / 100 }); });

  // Resize & Context Loss Safety
  window.addEventListener("resize", function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  renderer.domElement.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });

  applySettings();
  el.btnContinue.disabled = !loadSavedState();
  scheduleNext();

  window.addEventListener("beforeunload", function () {
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    renderer.dispose();
  });
})();
