import {
  Activity,
  Box,
  Building2,
  FolderTree,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ASSET_FOLDER_SPEC,
  PlayerModelSlot,
  TextureTarget,
  disposeObject3D,
  loadFBXPreviewObject,
  loadGLTFModel,
  normalizePlayerModel,
  normalizeStadiumModel,
} from "../game/customAssets";
import { FootballController } from "../game/mountFootballGame";

type StudioTab = "overview" | "stadiums" | "players" | "kits" | "animations";

interface AssetStudioModalProps {
  open: boolean;
  onClose: () => void;
  controller: FootballController | null;
}

const TEXTURE_TARGET_LABELS: Record<TextureTarget, string> = {
  grass: "أرضية العشب",
  kit_home: "طقم الفريق الأول (أزرق)",
  kit_away: "طقم الفريق الثاني (أحمر/أبيض)",
  face_home: "وجه لاعبي الفريق الأول",
  face_away: "وجه لاعبي الفريق الثاني",
};

const PLAYER_SLOT_LABELS: Record<PlayerModelSlot, string> = {
  home: "لاعبي الفريق الأول",
  away: "لاعبي الفريق الثاني",
  gk: "حارس المرمى",
};

function isSoftwareWebGL(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return true;
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function AssetStudioModal({
  open,
  onClose,
  controller,
}: AssetStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>("overview");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Stadium state
  const [stadiumName, setStadiumName] = useState<string | null>(null);
  const [stadiumUrl, setStadiumUrl] = useState<string | null>(null);
  const [stadiumScale, setStadiumScale] = useState(1.0);
  const [stadiumYOffset, setStadiumYOffset] = useState(-0.35);

  // Player state
  const [playerSlot, setPlayerSlot] = useState<PlayerModelSlot>("home");
  const [loadedPlayers, setLoadedPlayers] = useState<
    Partial<Record<PlayerModelSlot, string>>
  >({});

  // Texture state
  const [texTarget, setTexTarget] = useState<TextureTarget>("grass");
  const [loadedTextures, setLoadedTextures] = useState<
    Partial<Record<TextureTarget, { name: string; url: string }>>
  >({});

  // Animation state
  const [clipNames, setClipNames] = useState<string[]>([]);
  const [activeClip, setActiveClip] = useState<string>("");

  // Track object URLs for clean revocation on unmount
  const createdUrlsRef = useRef<string[]>([]);

  // Mini 3D Preview canvas
  const previewMountRef = useRef<HTMLDivElement>(null);
  const previewStateRef = useRef<{
    scene: THREE.Scene;
    modelGroup: THREE.Group;
    mixer: THREE.AnimationMixer | null;
    clips: THREE.AnimationClip[];
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      createdUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const mount = previewMountRef.current;
    if (!mount) return;

    const soft = isSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !soft,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(soft ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth || 320, mount.clientHeight || 220);
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c1510);
    scene.fog = new THREE.FogExp2(0x0c1510, 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.72;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xdceeff, 0x263f22, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4df, 2.0);
    key.position.set(5, 9, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x88c8ff, 0.65);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    const grid = new THREE.GridHelper(16, 16, 0x1ee3b6, 0x1d3126);
    grid.position.y = 0;
    scene.add(grid);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    const camera = new THREE.PerspectiveCamera(
      40,
      (mount.clientWidth || 320) / (mount.clientHeight || 220),
      0.05,
      120
    );
    camera.position.set(4.5, 3.2, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !soft;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.5, 0);
    controls.update();

    let rafId = 0;
    let alive = true;
    const clock = new THREE.Clock();

    const draw = () => {
      if (!alive) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const st = previewStateRef.current;
      if (st?.mixer) st.mixer.update(dt);
      controls.update();
      renderer.render(scene, camera);
      if (st?.mixer && !soft) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const requestRender = () => {
      if (!alive) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(draw);
    };

    controls.addEventListener("change", requestRender);
    previewStateRef.current = {
      scene,
      modelGroup,
      mixer: null,
      clips: [],
      camera,
      controls,
      requestRender,
    };

    requestRender();

    const onResize = () => {
      const w = mount.clientWidth || 320;
      const h = mount.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      if (previewStateRef.current?.mixer) {
        previewStateRef.current.mixer.stopAllAction();
      }
      disposeObject3D(modelGroup);
      scene.environment?.dispose();
      renderer.dispose();
      previewStateRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  const trackUrl = (file: File) => {
    const u = URL.createObjectURL(file);
    createdUrlsRef.current.push(u);
    return u;
  };

  const setPreviewObject = (
    obj: THREE.Object3D,
    clips: THREE.AnimationClip[],
    camPos: [number, number, number],
    targetPos: [number, number, number]
  ) => {
    const st = previewStateRef.current;
    if (!st) return;
    if (st.mixer) {
      st.mixer.stopAllAction();
      st.mixer = null;
    }
    disposeObject3D(st.modelGroup);
    st.modelGroup.clear();
    st.modelGroup.add(obj);
    st.clips = clips;
    if (clips.length > 0) {
      const mixer = new THREE.AnimationMixer(obj);
      mixer.clipAction(clips[0]).play();
      st.mixer = mixer;
    }
    st.camera.position.set(camPos[0], camPos[1], camPos[2]);
    st.controls.target.set(targetPos[0], targetPos[1], targetPos[2]);
    st.controls.update();
    st.requestRender();
  };

  const handleStadiumUpload = async (file: File) => {
    if (!controller) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const url = trackUrl(file);
      const previewLoaded = await loadGLTFModel(url);
      const normPreview = normalizeStadiumModel(previewLoaded.root, 12, 1, 0);
      setPreviewObject(normPreview, previewLoaded.animations, [10, 7.5, 11], [0, 0.5, 0]);

      await controller.applyCustomStadium(url, stadiumScale, stadiumYOffset);
      setStadiumName(file.name);
      setStadiumUrl(url);
      setStatusMsg(`تم تحميل الملعب: ${file.name}`);
    } catch {
      setErrorMsg("تعذر قراءة ملف الملعب. تأكد أنه بصيغة .glb أو .gltf صالحة.");
    } finally {
      setBusy(false);
    }
  };

  const handleStadiumAdjust = async (scale: number, yOff: number) => {
    setStadiumScale(scale);
    setStadiumYOffset(yOff);
    if (stadiumUrl && controller) {
      await controller.applyCustomStadium(stadiumUrl, scale, yOff);
    }
  };

  const handlePlayerUpload = async (file: File) => {
    if (!controller) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const url = trackUrl(file);
      const previewLoaded = await loadGLTFModel(url);
      const normPreview = normalizePlayerModel(previewLoaded.root, 3.2, false);
      setPreviewObject(normPreview, previewLoaded.animations, [3.2, 2.2, 4.5], [0, 1.5, 0]);

      const embeddedClips = await controller.applyCustomPlayer(playerSlot, url);
      setLoadedPlayers((prev) => ({ ...prev, [playerSlot]: file.name }));
      if (embeddedClips.length) {
        setClipNames((prev) => Array.from(new Set([...prev, ...embeddedClips])));
        setActiveClip(embeddedClips[0]);
      }
      setStatusMsg(
        `تم تطبيق مجسم اللاعب (${file.name}) على ${PLAYER_SLOT_LABELS[playerSlot]}`
      );
    } catch {
      setErrorMsg("تعذر قراءة مجسم اللاعب. تأكد أنه بصيغة .glb أو .gltf صالحة.");
    } finally {
      setBusy(false);
    }
  };

  const handleTextureUpload = async (file: File) => {
    if (!controller) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const url = trackUrl(file);
      await controller.applyCustomTexture(texTarget, url);
      setLoadedTextures((prev) => ({
        ...prev,
        [texTarget]: { name: file.name, url },
      }));
      setStatusMsg(
        `تم تطبيق الخامة (${file.name}) على ${TEXTURE_TARGET_LABELS[texTarget]}`
      );
    } catch {
      setErrorMsg("تعذر تحميل الصورة. استخدم .png أو .jpg صالحة.");
    } finally {
      setBusy(false);
    }
  };

  const handleAnimationUpload = async (file: File) => {
    if (!controller) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const url = trackUrl(file);
      if (file.name.toLowerCase().endsWith(".fbx")) {
        const previewLoaded = await loadFBXPreviewObject(url);
        const normPreview = normalizePlayerModel(previewLoaded.root, 3.2, false);
        setPreviewObject(normPreview, previewLoaded.animations, [3.5, 2.2, 4.6], [0, 1.4, 0]);
      } else {
        const previewLoaded = await loadGLTFModel(url);
        const normPreview = normalizePlayerModel(previewLoaded.root, 3.2, false);
        setPreviewObject(normPreview, previewLoaded.animations, [3.5, 2.2, 4.6], [0, 1.4, 0]);
      }
      const names = await controller.applyCustomAnimations(url, file.name);
      setClipNames(names);
      if (names.length) {
        setActiveClip(names[names.length - 1]);
        setStatusMsg(`تم استيراد ${names.length} حركة أنيميشن بنجاح!`);
      } else {
        setErrorMsg("لم يتم العثور على مقاطع أنيميشن داخل الملف.");
      }
    } catch {
      setErrorMsg("تعذر قراءة ملف الأنيميشن. تأكد أنه بصيغة .fbx أو .glb صالحة.");
    } finally {
      setBusy(false);
    }
  };

  const handleSelectClip = (clipName: string) => {
    setActiveClip(clipName);
    controller?.playCustomAnimation(clipName);
    const st = previewStateRef.current;
    if (st && st.mixer && st.clips.length) {
      const found = st.clips.find((c) => c.name === clipName);
      if (found) {
        st.mixer.stopAllAction();
        st.mixer.clipAction(found).reset().play();
        st.requestRender();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B08]/88 p-3 sm:p-5"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F1813] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#131F18] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Box className="h-5 w-5 text-[#1EE3B6]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-extrabold text-[#F3F7F4] sm:text-lg">
                مدير الأصول ثلاثية الأبعاد
              </h2>
              <p className="text-[11px] text-[#9FB2A7]">
                استيراد مباشر لملفات .glb / .gltf / .fbx / .png / .jpg وتطبيقها على المباراة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#1A2820] text-[#F3F7F4] hover:bg-[#24372C] cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#0D1510] px-4 py-2.5 text-xs">
          {(
            [
              ["overview", "هيكل المجلدات", FolderTree],
              ["stadiums", "ملاعب (.glb)", Building2],
              ["players", "لاعبين (.glb)", UserRound],
              ["kits", "وجوه وأطقم وعشب (.png/.jpg)", ImageIcon],
              ["animations", "حركات وأنيميشن (.fbx/.glb)", Activity],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setErrorMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-bold transition-colors cursor-pointer ${
                tab === id
                  ? "border-[#1EE3B6] bg-[#1EE3B6]/15 text-[#1EE3B6]"
                  : "border-white/10 bg-[#142019] text-[#A6B8AD] hover:border-white/25 hover:text-[#F3F7F4]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-[1fr_290px]">
          <div className="flex flex-col gap-3">
            {statusMsg && (
              <div className="rounded-lg border border-[#1EE3B6]/35 bg-[#1EE3B6]/10 px-3 py-2 text-xs font-semibold text-[#9AF5DF]">
                {statusMsg}
              </div>
            )}
            {errorMsg && (
              <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
                {errorMsg}
              </div>
            )}

            {tab === "overview" && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  {ASSET_FOLDER_SPEC.map((item) => (
                    <button
                      key={item.folder}
                      type="button"
                      onClick={() => {
                        if (item.folder.includes("stadiums")) setTab("stadiums");
                        else if (item.folder.includes("players")) setTab("players");
                        else if (item.folder.includes("kits")) setTab("kits");
                        else setTab("animations");
                      }}
                      className="group overflow-hidden rounded-xl border border-white/10 bg-[#131F18] text-right transition-colors hover:border-[#1EE3B6]/50 cursor-pointer"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#0A100C]">
                        <img
                          src={item.preview}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#F3F7F4]">
                            {item.title}
                          </span>
                          <span className="font-mono text-[10px] text-[#FFD23F]" dir="ltr">
                            {item.formats}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-[#8CA094]" dir="ltr">
                          {item.folder}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <div
                  className="rounded-xl border border-white/10 bg-[#0A110D] p-3.5 font-mono text-[11px] leading-relaxed text-[#B9CEC2]"
                  dir="ltr"
                >
                  <pre className="whitespace-pre-wrap">{`public/assets/
├── stadiums/     → bernabeu.glb, camp_nou.glb
├── players/      → player_01.glb, player_02.glb, goalkeeper.glb
├── kits/         → face_01.png, kit_home.png, grass.jpg
└── animations/   → run.fbx, shoot.fbx, celebrate.glb`}</pre>
                </div>
              </div>
            )}

            {tab === "stadiums" && (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#131F18] p-4">
                <p className="text-xs text-[#B5C6BC]">
                  ارفع ملف ملعب بصيغة <strong className="text-[#FFD23F]">.glb</strong> أو{" "}
                  <strong className="text-[#FFD23F]">.gltf</strong> وسيتم ضبط حجمه وارتفاعه تلقائيًا حول أرضية اللعب.
                </p>

                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#1EE3B6]/40 bg-[#0C140F] p-6 text-center transition-colors hover:border-[#1EE3B6] cursor-pointer">
                  <Upload className="h-6 w-6 text-[#1EE3B6]" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#F3F7F4]">
                    {busy ? "جارٍ التحميل..." : "اختر ملف ملعب (.glb / .gltf)"}
                  </span>
                  <span className="text-[11px] text-[#8CA094]">
                    مثال: bernabeu.glb أو camp_nou.glb
                  </span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleStadiumUpload(f);
                    }}
                  />
                </label>

                {stadiumName && (
                  <div className="flex flex-col gap-3 rounded-lg border border-white/10 bg-[#0D1611] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#1EE3B6]" dir="ltr">
                        {stadiumName}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStadiumName(null);
                          setStadiumUrl(null);
                          void controller?.applyCustomStadium(null);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#1A2820] px-2 py-1 text-[11px] font-bold text-[#F3F7F4] hover:bg-[#24372C] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>استعادة الأصلي</span>
                      </button>
                    </div>
                    <label className="flex flex-col gap-1 text-[11px] text-[#B5C6BC]">
                      <span>حجم الملعب: {stadiumScale.toFixed(2)}×</span>
                      <input
                        type="range"
                        min={0.5}
                        max={2.2}
                        step={0.05}
                        value={stadiumScale}
                        onChange={(e) =>
                          void handleStadiumAdjust(Number(e.target.value), stadiumYOffset)
                        }
                        className="accent-[#1EE3B6]"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] text-[#B5C6BC]">
                      <span>الارتفاع (Y Offset): {stadiumYOffset.toFixed(2)}</span>
                      <input
                        type="range"
                        min={-8}
                        max={8}
                        step={0.1}
                        value={stadiumYOffset}
                        onChange={(e) =>
                          void handleStadiumAdjust(stadiumScale, Number(e.target.value))
                        }
                        className="accent-[#1EE3B6]"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {tab === "players" && (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#131F18] p-4">
                <div className="flex flex-wrap gap-1.5">
                  {(["home", "away", "gk"] as PlayerModelSlot[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPlayerSlot(s)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        playerSlot === s
                          ? "border-[#FFD23F] bg-[#FFD23F]/15 text-[#FFD23F]"
                          : "border-white/10 bg-[#0D1611] text-[#A6B8AD]"
                      }`}
                    >
                      {PLAYER_SLOT_LABELS[s]}
                    </button>
                  ))}
                </div>

                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#FFD23F]/40 bg-[#0C140F] p-6 text-center transition-colors hover:border-[#FFD23F] cursor-pointer">
                  <Upload className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#F3F7F4]">
                    {busy
                      ? "جارٍ التحميل..."
                      : `رفع مجسم لاعب (.glb / .gltf) لـ ${PLAYER_SLOT_LABELS[playerSlot]}`}
                  </span>
                  <span className="text-[11px] text-[#8CA094]">
                    سيتم استبدال شكل اللاعبين وتفعيل الأنيميشن المدمج تلقائيًا
                  </span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePlayerUpload(f);
                    }}
                  />
                </label>

                {Object.keys(loadedPlayers).length > 0 && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-[#0D1611] p-3">
                    {(Object.entries(loadedPlayers) as [PlayerModelSlot, string][]).map(
                      ([slot, name]) => (
                        <div
                          key={slot}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-[#B5C6BC]">
                            {PLAYER_SLOT_LABELS[slot]}:{" "}
                            <strong className="font-mono text-[#FFD23F]" dir="ltr">
                              {name}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setLoadedPlayers((prev) => {
                                const next = { ...prev };
                                delete next[slot];
                                return next;
                              });
                              void controller?.applyCustomPlayer(slot, null);
                            }}
                            className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#1A2820] px-2 py-0.5 text-[11px] text-[#F3F7F4] cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>إزالة</span>
                          </button>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "kits" && (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#131F18] p-4">
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(TEXTURE_TARGET_LABELS) as TextureTarget[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTexTarget(t)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                        texTarget === t
                          ? "border-[#1EE3B6] bg-[#1EE3B6]/15 text-[#1EE3B6]"
                          : "border-white/10 bg-[#0D1611] text-[#A6B8AD]"
                      }`}
                    >
                      {TEXTURE_TARGET_LABELS[t]}
                    </button>
                  ))}
                </div>

                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#1EE3B6]/40 bg-[#0C140F] p-6 text-center transition-colors hover:border-[#1EE3B6] cursor-pointer">
                  <Upload className="h-6 w-6 text-[#1EE3B6]" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#F3F7F4]">
                    {busy
                      ? "جارٍ التحميل..."
                      : `رفع صورة (.png / .jpg) لـ ${TEXTURE_TARGET_LABELS[texTarget]}`}
                  </span>
                  <span className="text-[11px] text-[#8CA094]">
                    تُطبَّق مباشرة على أرضية الملعب أو أطقم أو وجوه اللاعبين
                  </span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleTextureUpload(f);
                    }}
                  />
                </label>

                {Object.keys(loadedTextures).length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(
                      Object.entries(loadedTextures) as [
                        TextureTarget,
                        { name: string; url: string }
                      ][]
                    ).map(([t, info]) => (
                      <div
                        key={t}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0D1611] p-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={info.url}
                            alt={info.name}
                            className="h-9 w-9 shrink-0 rounded object-cover border border-white/15"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-bold text-[#F3F7F4]">
                              {TEXTURE_TARGET_LABELS[t]}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#8CA094]" dir="ltr">
                              {info.name}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLoadedTextures((prev) => {
                              const next = { ...prev };
                              delete next[t];
                              return next;
                            });
                            void controller?.applyCustomTexture(t, null);
                          }}
                          className="shrink-0 rounded border border-white/15 bg-[#1A2820] p-1 text-[#F3F7F4] cursor-pointer"
                          aria-label="استعادة الأصلية"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "animations" && (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#131F18] p-4">
                <p className="text-xs text-[#B5C6BC]">
                  ارفع ملفات حركة بصيغة <strong className="text-[#FFD23F]">.fbx</strong> أو{" "}
                  <strong className="text-[#FFD23F]">.glb</strong> (مثل حركات Mixamo للجري والتسديد والاحتفال) لمعاينتها وتطبيقها على مجسمات اللاعبين المخصصة.
                </p>

                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#38BDF8]/40 bg-[#0C140F] p-6 text-center transition-colors hover:border-[#38BDF8] cursor-pointer">
                  <Upload className="h-6 w-6 text-[#38BDF8]" aria-hidden="true" />
                  <span className="text-sm font-bold text-[#F3F7F4]">
                    {busy ? "جارٍ الاستيراد..." : "رفع ملف أنيميشن (.fbx / .glb)"}
                  </span>
                  <span className="text-[11px] text-[#8CA094]">
                    run.fbx · shoot.fbx · celebrate.glb
                  </span>
                  <input
                    type="file"
                    accept=".fbx,.glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAnimationUpload(f);
                    }}
                  />
                </label>

                {clipNames.length > 0 && (
                  <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-[#0D1611] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#F3F7F4]">
                        الحركات المتاحة ({clipNames.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveClip("");
                          controller?.playCustomAnimation("");
                        }}
                        className="text-[11px] text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        الوضع التلقائي حسب اللعب
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {clipNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => handleSelectClip(name)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                            activeClip === name
                              ? "border-[#38BDF8] bg-[#38BDF8]/20 text-[#BAE6FD]"
                              : "border-white/10 bg-[#142019] text-[#B5C6BC] hover:border-white/25"
                          }`}
                          dir="ltr"
                        >
                          <Play className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>{name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive 3D Preview Sidebar */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#0B120E] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#F3F7F4]">
                معاينة 3D تفاعلية
              </span>
              <span className="text-[10px] text-[#8CA094]">اسحب للتدوير</span>
            </div>
            <div
              ref={previewMountRef}
              className="h-[230px] w-full overflow-hidden rounded-lg border border-white/10 bg-[#0C1510]"
            />
            <p className="text-[11px] leading-relaxed text-[#9FB2A7]">
              عند رفع أي ملف <span className="font-mono text-[#FFD23F]">.glb</span> أو{" "}
              <span className="font-mono text-[#38BDF8]">.fbx</span> يظهر هنا مباشرة مع إمكانية التدوير والتقريب، كما يُطبَّق فورًا على المباراة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
