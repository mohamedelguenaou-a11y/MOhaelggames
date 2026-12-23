import { useCallback, useEffect, useRef, useState } from "react";
import {
  Backpack,
  CheckCircle2,
  Circle,
  FileText,
  Film,
  Flashlight,
  Hand,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { DreamlandEngine } from "../games/dreamland/engine";
import {
  ANISO_LEVELS,
  ART_FACTORY,
  ART_VEXOR,
  ChapterId,
  CHAPTERS,
  CHARACTERS,
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_HORROR_SETTINGS,
  DisplaySettings,
  DREAM_NOTES,
  DREAM_TAPES,
  DreamHud,
  EndingId,
  getDefaultDisplaySettings,
  getResolutionDims,
  RENDER_SCALE_OPTIONS,
  SCREEN_RESOLUTIONS,
  SpeakerId,
} from "../games/dreamland/types";
import { useGameFullscreen } from "../utils/useGameFullscreen";
import { RotateLandscapeHint } from "./RotateLandscapeHint";

const SPEAKER_META: Record<Exclude<SpeakerId, "system">, { label: string; color: string }> = {
  adam: { label: "آدم:", color: "#FDE68A" },
  yassin: { label: "ياسين (تسجيل):", color: "#67E8F9" },
  vexor: { label: "VEXOR:", color: "#60A5FA" },
  grimlock: { label: "GRIMLOCK:", color: "#F59E0B" },
  jinx: { label: "JINX:", color: "#F87171" },
  moon: { label: "السيد قمر:", color: "#F472B6" },
};

const INITIAL_HUD: DreamHud = {
  mode: "menu",
  chapterId: 1,
  chapterTitle: CHAPTERS[0].title,
  objective: CHAPTERS[0].objective,
  targetLabel: CHAPTERS[0].targetLabel,
  targetDone: 0,
  targetTotal: 4,
  tasks: [],
  vexorScreen: false,
  colorSeq: [],
  colorHint: "",
  codeSeq: [],
  codeHint: "",
  stamina: 100,
  crouching: false,
  flashlightOn: true,
  powerCharged: false,
  danger: 0,
  subtitle: "",
  subtitleSpeaker: "",
  prompt: "",
  tapes: [],
  notes: [],
  inventory: [],
  completedChapters: [],
  unlockedChapter: 1,
  hasSave: false,
  saveLabel: "",
  ending: null,
  muted: false,
  audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
  horrorSettings: { ...DEFAULT_HORROR_SETTINGS },
  scareFlash: 0,
  scareBlur: 0,
  displaySettings: getDefaultDisplaySettings(false, 8),
  displayStats: {
    fps: 30,
    drawCalls: 0,
    geometries: 0,
    textures: 0,
    weakGpu: false,
    gpuName: "",
    maxAnisotropy: 8,
    displayW: 1920,
    displayH: 1080,
    internalW: 1920,
    internalH: 1080,
    effectiveScale: 100,
    estVramMb: 0,
    vramBudgetMb: 1850,
    dynamicAdjusted: false,
    vramGuardActive: false,
    nativeScreenW: 1920,
    nativeScreenH: 1080,
    supportedResolutions: ["1280x720", "1600x900", "1920x1080"],
  },
  musicMood: "corridor",
  gamepadConnected: false,
  introSec: 12,
  loadingPct: 0,
  loadingTip: "",
};

export function TheLastNightStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<DreamlandEngine | null>(null);
  const [hud, setHud] = useState<DreamHud>(INITIAL_HUD);
  const [modal, setModal] = useState<
    "none" | "chapters" | "tapes" | "notes" | "inventory" | "chars" | "audio"
  >("none");
  const [settingsTab, setSettingsTab] = useState<"audio" | "display" | "horror">("display");
  const [displayDraft, setDisplayDraft] = useState<DisplaySettings>(() =>
    getDefaultDisplaySettings(false, 8)
  );
  const [displaySavedNote, setDisplaySavedNote] = useState(false);
  const [showPad, setShowPad] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  });

  useEffect(() => {
    if (modal === "audio") {
      setDisplayDraft({ ...hud.displaySettings });
      setDisplaySavedNote(false);
    }
    // Sync draft only when opening the Settings modal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal]);

  const draftDirty =
    displayDraft.resolution !== hud.displaySettings.resolution ||
    displayDraft.renderScale !== hud.displaySettings.renderScale ||
    displayDraft.antiAliasing !== hud.displaySettings.antiAliasing ||
    displayDraft.sharpening !== hud.displaySettings.sharpening ||
    displayDraft.anisotropy !== hud.displaySettings.anisotropy ||
    displayDraft.dynamicRes !== hud.displaySettings.dynamicRes ||
    displayDraft.fpsCounter !== hud.displaySettings.fpsCounter ||
    displayDraft.vsync !== hud.displaySettings.vsync;

  const stickOrigin = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const lookRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const {
    isFullscreen,
    isPseudoFullscreen,
    isPortraitFullscreen,
    toggleFullscreen,
  } = useGameFullscreen(containerRef);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new DreamlandEngine(mountRef.current, setHud);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const startCh = useCallback((id: ChapterId) => {
    setModal("none");
    engineRef.current?.startChapter(id);
  }, []);

  const pickEnding = useCallback((id: EndingId) => {
    engineRef.current?.selectEnding(id);
  }, []);

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    stickOrigin.current = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOrigin.current || stickOrigin.current.id !== e.pointerId) return;
    const dx = e.clientX - stickOrigin.current.x;
    const dy = e.clientY - stickOrigin.current.y;
    const maxR = 36;
    const d = Math.hypot(dx, dy);
    const sc = d > maxR ? maxR / d : 1;
    setStickPos({ x: dx * sc, y: dy * sc });
    engineRef.current?.setTouchMove((dx * sc) / maxR, (dy * sc) / maxR);
  };
  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOrigin.current || stickOrigin.current.id !== e.pointerId) return;
    stickOrigin.current = null;
    setStickPos({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookRef.current) return;
    lookRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookRef.current || lookRef.current.id !== e.pointerId) return;
    const dx = e.clientX - lookRef.current.x;
    const dy = e.clientY - lookRef.current.y;
    lookRef.current.x = e.clientX;
    lookRef.current.y = e.clientY;
    engineRef.current?.addTouchLook(dx, dy);
  };
  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookRef.current?.id === e.pointerId) lookRef.current = null;
  };

  const curCh = CHAPTERS[hud.chapterId - 1];

  return (
    <div className="flex flex-col gap-5" dir="rtl">
      <div
        ref={containerRef}
        className={`w-full overflow-hidden bg-[#06080C] select-none touch-none ${
          isPseudoFullscreen
            ? "fixed inset-0 z-[60] h-[100dvh] w-screen rounded-none border-0"
            : isFullscreen
              ? "relative h-screen w-screen rounded-none border-0"
              : "relative rounded-2xl border border-[#EC4899]/35 shadow-2xl aspect-[16/9] min-h-[450px] sm:min-h-[560px]"
        }`}
      >
        {/* Dedicated WebGL Canvas Container */}
        <div ref={mountRef} className="absolute inset-0" />

        {/* Proximity Red Vignette (solid gradient, zero backdrop-filter) */}
        {hud.mode === "playing" && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: Math.min(0.85, hud.danger * 0.9),
              background: "radial-gradient(circle, rgba(160,20,40,0) 42%, rgba(160,20,40,0.65) 100%)",
            }}
          />
        )}

        {/* Jumpscare Brief Edge Darkening & Optional Flash (no 2D monster sprites, zero backdrop-filter) */}
        {hud.mode === "playing" && hud.scareBlur > 0.01 && (
          <div
            className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-75"
            style={{
              opacity: Math.min(0.9, hud.scareBlur * 0.85),
              background:
                "radial-gradient(circle, rgba(0,0,0,0) 30%, rgba(18,4,8,0.82) 100%)",
            }}
          />
        )}
        {hud.mode === "playing" && !hud.horrorSettings.disableFlashes && hud.scareFlash > 0.01 && (
          <div
            className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-75"
            style={{
              opacity: Math.min(0.45, hud.scareFlash * 0.48),
              background:
                "radial-gradient(circle, rgba(255,245,235,0.85) 0%, rgba(220,38,38,0.22) 65%, rgba(0,0,0,0) 100%)",
            }}
          />
        )}

        {/* Mobile Look Drag Surface */}
        {hud.mode === "playing" && showPad && (
          <div
            onPointerDown={handleLookDown}
            onPointerMove={handleLookMove}
            onPointerUp={handleLookUp}
            onPointerCancel={handleLookUp}
            className="absolute inset-0 z-[5]"
          />
        )}

        {/* Compact Top-Left Utility Bar */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          {hud.mode === "playing" && (
            <>
              <button
                type="button"
                onClick={() => setShowPad((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-[#090B10]/88 px-2.5 text-[11px] font-bold text-[#DCE2DE] cursor-pointer whitespace-nowrap"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{showPad ? "إخفاء اللمس" : "أزرار اللمس"}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleFlashlight()}
                className={`grid h-8 w-8 place-items-center rounded-md border cursor-pointer ${
                  hud.flashlightOn
                    ? "border-[#F59E0B]/60 bg-[#261A08]/90 text-[#FDE68A]"
                    : "border-white/15 bg-[#090B10]/88 text-[#9CA3AF]"
                }`}
                aria-label="المصباح"
              >
                <Flashlight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setModal((m) => (m === "inventory" ? "none" : "inventory"))}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-[#090B10]/88 px-2.5 text-[11px] font-bold text-[#DCE2DE] hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
                aria-label="الحقيبة"
              >
                <Backpack className="h-3.5 w-3.5" />
                <span className="tabular-nums">{hud.inventory.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setModal((m) => (m === "notes" ? "none" : "notes"))}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-[#090B10]/88 px-2.5 text-[11px] font-bold text-[#DCE2DE] hover:border-[#3B82F6] cursor-pointer whitespace-nowrap"
                aria-label="الملاحظات"
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="tabular-nums">{hud.notes.length}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="grid h-8 w-8 place-items-center rounded-md border border-white/15 bg-[#090B10]/88 text-[#DCE2DE] cursor-pointer"
                aria-label="إيقاف مؤقت"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onPointerEnter={() => engineRef.current?.uiHover()}
            onClick={() => {
              engineRef.current?.uiClick();
              setModal((m) => (m === "audio" ? "none" : "audio"));
            }}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-[#090B10]/88 px-2.5 text-[11px] font-bold text-[#DCE2DE] hover:border-[#1EE3B6] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
            aria-label="الإعدادات"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">الإعدادات</span>
          </button>
          <button
            type="button"
            onPointerEnter={() => engineRef.current?.uiHover()}
            onClick={() => engineRef.current?.toggleMute()}
            className="grid h-8 w-8 place-items-center rounded-md border border-white/15 bg-[#090B10]/88 text-[#DCE2DE] active:translate-y-[1px] cursor-pointer"
            aria-label={hud.muted ? "تشغيل الصوت" : "كتم الصوت"}
          >
            {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onPointerEnter={() => engineRef.current?.uiHover()}
            onClick={() => {
              engineRef.current?.uiClick();
              toggleFullscreen();
            }}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#EC4899]/50 bg-[#090B10]/88 px-2.5 text-[11px] font-bold text-[#F472B6] hover:bg-[#BE185D] hover:text-white active:translate-y-[1px] cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? "خروج" : "ملء الشاشة"}</span>
          </button>
        </div>

        {/* ═══════════════ LIVE 3D CINEMATIC TITLE SCREEN ═══════════════ */}
        {hud.mode === "menu" && (
          <div className="absolute inset-0 z-10 overflow-hidden bg-transparent">
            <div className="absolute inset-0 bg-gradient-to-l from-[#06080C]/90 via-[#06080C]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#06080C]/92 to-transparent" />

            <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-8">
              <div className="max-w-xl">
                <p className="text-xs font-bold text-[#F472B6]">
                  DREAMLAND INDUSTRIES · نوران (1998 – 2006) · PROJECT DREAM
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#F8F5F0] sm:text-5xl">
                  الليلة الأخيرة
                </h2>
                <p className="text-base font-bold text-[#F59E0B] sm:text-lg">
                  سر مدينة الأحلام
                </p>
                <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#D0CCC6]">
                  تعود «آدم» إلى مصانع أرض الأحلام بعد رسالة فيديو مجهولة من <strong className="text-[#F9A8D4]">السيد قمر</strong>…
                  تستكشف الغرف المظلمة، وتوصل الكهرباء، وتحل الألغاز، لتكشف مصير أخيك <strong className="text-[#FDE68A]">ياسين</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => engineRef.current?.startNewGameWithIntro()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#BE185D] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#701039] hover:bg-[#DB2777] active:translate-y-[2px] active:shadow-none cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>ابدأ القصة</span>
                </button>
                {hud.hasSave && (
                  <button
                    type="button"
                    onPointerEnter={() => engineRef.current?.uiHover()}
                    onClick={() => engineRef.current?.continueFromSave()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1EE3B6]/60 bg-[#0A2520]/95 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#5EEAD4] shadow-[0_3px_0_#04120F] hover:bg-[#134E4A] active:translate-y-[2px] active:shadow-none cursor-pointer whitespace-nowrap"
                  >
                    <Save className="h-4 w-4" />
                    <span>متابعة الحفظ ({hud.saveLabel})</span>
                  </button>
                )}
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => { engineRef.current?.uiClick(); setModal("chapters"); }}
                  className="rounded-lg border border-white/25 bg-[#0C0F16]/90 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#F3F0EA] shadow-[0_3px_0_#05070A] hover:border-[#F59E0B] active:translate-y-[2px] active:shadow-none cursor-pointer whitespace-nowrap"
                >
                  الفصول (10)
                </button>
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => { engineRef.current?.uiClick(); setModal("chars"); }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0C0F16]/90 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#F3F0EA] shadow-[0_3px_0_#05070A] hover:border-[#3B82F6] active:translate-y-[2px] active:shadow-none cursor-pointer whitespace-nowrap"
                >
                  <Users className="h-4 w-4" />
                  <span>الشخصيات</span>
                </button>
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => { engineRef.current?.uiPaper(); setModal("tapes"); }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0C0F16]/90 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#F3F0EA] shadow-[0_3px_0_#05070A] hover:border-[#1EE3B6] active:translate-y-[2px] active:shadow-none cursor-pointer whitespace-nowrap"
                >
                  <Film className="h-4 w-4" />
                  <span>الأشرطة ({hud.tapes.length}/{DREAM_TAPES.length})</span>
                </button>
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => { engineRef.current?.uiPaper(); setModal("notes"); }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0C0F16]/90 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#F3F0EA] shadow-[0_3px_0_#05070A] hover:border-[#60A5FA] active:translate-y-[2px] active:shadow-none cursor-pointer whitespace-nowrap"
                >
                  <FileText className="h-4 w-4" />
                  <span>الملاحظات ({hud.notes.length}/{DREAM_NOTES.length})</span>
                </button>
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => { engineRef.current?.uiPaper(); setModal("inventory"); }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0C0F16]/90 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#F3F0EA] shadow-[0_3px_0_#05070A] hover:border-[#F59E0B] active:translate-y-[2px] active:shadow-none cursor-pointer whitespace-nowrap"
                >
                  <Backpack className="h-4 w-4" />
                  <span>الحقيبة ({hud.inventory.length})</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ ANIMATED 3D LOADING SCREEN ═══════════════ */}
        {hud.mode === "loading" && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#06080C] p-6 text-center">
            <p className="text-xs font-bold text-[#F472B6]">DREAMLAND INDUSTRIES · جاري التحميل</p>
            <h3 className="mt-2 font-display text-2xl font-extrabold text-[#F8F5F0] sm:text-3xl">
              {hud.chapterTitle}
            </h3>
            <div className="mt-6 h-2.5 w-full max-w-md overflow-hidden rounded-full border border-white/15 bg-[#12161E]">
              <div
                className="h-full bg-gradient-to-l from-[#1EE3B6] via-[#3B82F6] to-[#EC4899] transition-all duration-100"
                style={{ width: `${hud.loadingPct}%` }}
              />
            </div>
            <p className="mt-2 font-mono text-xs font-bold text-[#5EEAD4] tabular-nums">
              {hud.loadingPct}%
            </p>
            {hud.loadingTip && (
              <p className="mt-5 max-w-md text-xs leading-relaxed text-[#C8C4BC]">
                {hud.loadingTip}
              </p>
            )}
          </div>
        )}

        {/* ═══════════════ 12-SECOND VHS INTRO VIDEO ═══════════════ */}
        {hud.mode === "intro_video" && (
          <div className="absolute inset-0 z-30 overflow-hidden bg-black">
            <img
              src={ART_FACTORY}
              alt="كاميرا المراقبة — السيد قمر"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-1000"
              style={{ transform: `scale(${1 + (12 - hud.introSec) * 0.025})` }}
            />
            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute top-4 right-4 font-mono text-xs font-bold text-[#EF4444]">
              REC · CAM 01 · 2006 · 00:{String(12 - hud.introSec).padStart(2, "0")} / 00:12
            </div>
            <div className="absolute inset-x-0 bottom-16 flex flex-col items-center px-6 text-center">
              <p className="text-xs font-bold text-[#F472B6]">السيد قمر — تسجيل كاميرا مراقبة</p>
              <p className="mt-2 max-w-lg font-display text-xl font-extrabold text-[#F8F5F0] sm:text-2xl">
                «لقد وصلت أخيراً... كنت أنتظرك منذ سنوات.»
              </p>
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.skipIntroAndPlay()}
              className="absolute bottom-4 left-4 rounded-md border border-white/30 bg-[#0D1016]/90 px-4 py-2 text-xs font-bold text-white hover:border-[#F59E0B] cursor-pointer"
            >
              تخطي الفيديو والدخول للمصنع ◄
            </button>
          </div>
        )}

        {/* ═══════════════ MODALS: CHAPTERS / CHARACTERS / TAPES ═══════════════ */}
        {modal !== "none" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06080C]/95 p-4">
            <div className="max-h-full w-full max-w-3xl overflow-y-auto rounded-xl border border-white/15 bg-[#0F1219] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-display text-lg font-extrabold text-[#F8F5F0]">
                  {modal === "chapters"
                    ? "فصول «الليلة الأخيرة» (10 فصول مترابطة)"
                    : modal === "chars"
                      ? "شخصيات مصانع أرض الأحلام"
                      : modal === "audio"
                        ? "إعدادات الصوت والرسومات"
                        : modal === "notes"
                          ? `الملاحظات والوثائق (${hud.notes.length}/${DREAM_NOTES.length})`
                          : modal === "inventory"
                            ? `الحقيبة والأدوات (${hud.inventory.length})`
                            : `أرشيف التسجيلات الصوتية (${hud.tapes.length}/${DREAM_TAPES.length})`}
                </h3>
                <button
                  type="button"
                  onPointerEnter={() => engineRef.current?.uiHover()}
                  onClick={() => {
                    engineRef.current?.uiBack();
                    engineRef.current?.stopVoice();
                    setModal("none");
                  }}
                  className="grid h-8 w-8 place-items-center rounded-md border border-white/15 text-[#B8B4AC] hover:text-white cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {modal === "audio" && (
                <div className="flex flex-col gap-4 text-sm">
                  <div className="flex gap-2 border-b border-white/10 pb-3">
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.uiClick();
                        setSettingsTab("audio");
                      }}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
                        settingsTab === "audio"
                          ? "bg-[#1EE3B6] text-[#07261E]"
                          : "border border-white/15 bg-[#151A24] text-[#D0CCC6]"
                      }`}
                    >
                      الصوت والموسيقى
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.uiClick();
                        setDisplayDraft({ ...hud.displaySettings });
                        setDisplaySavedNote(false);
                        setSettingsTab("display");
                      }}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
                        settingsTab === "display"
                          ? "bg-[#EC4899] text-white"
                          : "border border-white/15 bg-[#151A24] text-[#D0CCC6]"
                      }`}
                    >
                      DISPLAY SETTINGS · إعدادات العرض
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.uiClick();
                        setSettingsTab("horror");
                      }}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
                        settingsTab === "horror"
                          ? "bg-[#EF4444] text-white"
                          : "border border-white/15 bg-[#151A24] text-[#D0CCC6]"
                      }`}
                    >
                      الرعب والمفاجآت
                    </button>
                  </div>

                  {settingsTab === "audio" ? (
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#F3F0EA]">
                          <span>صوت الشخصيات (الحوارات العربية + تحريك الفم)</span>
                          <span className="tabular-nums text-[#FDE68A]">
                            {Math.round(hud.audioSettings.voiceVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.audioSettings.voiceVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.updateAudioSettings({
                              voiceVolume: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#FDE68A] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#F3F0EA]">
                          <span>الموسيقى الخلفية التكيفية</span>
                          <span className="tabular-nums text-[#F472B6]">
                            {Math.round(hud.audioSettings.musicVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.audioSettings.musicVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.updateAudioSettings({
                              musicVolume: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#EC4899] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#F3F0EA]">
                          <span>المؤثرات الصوتية (الأزرار، الخطوات، الأبواب)</span>
                          <span className="tabular-nums text-[#1EE3B6]">
                            {Math.round(hud.audioSettings.sfxVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.audioSettings.sfxVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.updateAudioSettings({
                              sfxVolume: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#1EE3B6] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs font-bold text-[#F3F0EA]">
                          <span>أصوات البيئة (الرياح، المطر، الرعد، الكهرباء)</span>
                          <span className="tabular-nums text-[#60A5FA]">
                            {Math.round(hud.audioSettings.ambienceVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.audioSettings.ambienceVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.updateAudioSettings({
                              ambienceVolume: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#3B82F6] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                        <span className="text-xs font-bold text-[#B8B4AC]">جودة الصوت المكاني:</span>
                        {(["standard", "high"] as const).map((aq) => (
                          <button
                            key={aq}
                            type="button"
                            onClick={() => {
                              engineRef.current?.uiClick();
                              engineRef.current?.updateAudioSettings({ audioQuality: aq });
                            }}
                            className={`rounded-md px-3 py-1 text-xs font-bold cursor-pointer ${
                              hud.audioSettings.audioQuality === aq
                                ? "bg-[#3B82F6] text-white"
                                : "border border-white/15 bg-[#171C26] text-[#C8C4BC]"
                            }`}
                          >
                            {aq === "high" ? "عالية (HRTF + صدى)" : "عادية (خفيفة)"}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => engineRef.current?.toggleMute()}
                          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer ${
                            hud.muted
                              ? "border-[#EF4444]/60 bg-[#320D12] text-[#FCA5A5]"
                              : "border-white/20 bg-[#171C26] text-[#F3F0EA]"
                          }`}
                        >
                          {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                          <span>{hud.muted ? "إلغاء كتم الصوت" : "كتم الصوت بالكامل"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => engineRef.current?.toggleMusic()}
                          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer ${
                            hud.audioSettings.musicEnabled
                              ? "border-[#1EE3B6]/50 bg-[#0D2622] text-[#5EEAD4]"
                              : "border-white/20 bg-[#171C26] text-[#9CA3AF]"
                          }`}
                        >
                          <Music className="h-4 w-4" />
                          <span>
                            {hud.audioSettings.musicEnabled ? "إيقاف الموسيقى" : "تشغيل الموسيقى"}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : settingsTab === "display" ? (
                    <div className="flex flex-col gap-3.5 text-xs">
                      {/* Header telemetry inside Display Settings */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0D1119] px-3.5 py-2.5 text-[11px]">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-[#F8F5F0]">
                            {hud.displayStats.gpuName || "WebGL2 GPU"}
                          </span>
                          <span className="text-[10.5px] text-[#9E9A92]" dir="ltr">
                            Native: {hud.displayStats.nativeScreenW}×{hud.displayStats.nativeScreenH} · Output:{" "}
                            {hud.displayStats.displayW}×{hud.displayStats.displayH} · Render:{" "}
                            {hud.displayStats.internalW}×{hud.displayStats.internalH} ({hud.displayStats.effectiveScale}%)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] tabular-nums" dir="ltr">
                          <span className="rounded bg-[#11241F] px-2 py-0.5 font-bold text-[#1EE3B6]">
                            {hud.displayStats.fps} FPS
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-bold ${
                              hud.displayStats.estVramMb > hud.displayStats.vramBudgetMb * 0.8
                                ? "bg-[#3A1216] text-[#FCA5A5]"
                                : "bg-[#151D2B] text-[#93C5FD]"
                            }`}
                          >
                            ~{hud.displayStats.estVramMb}/{hud.displayStats.vramBudgetMb} MB
                          </span>
                        </div>
                      </div>

                      {(hud.displayStats.dynamicAdjusted || hud.displayStats.vramGuardActive) && (
                        <p className="rounded-lg border border-[#F59E0B]/40 bg-[#261B0A] px-3 py-2 text-[11px] text-[#FDE68A]">
                          نظام الأداء الذكي فعّال: تم خفض دقة الرندرة الداخلية مؤقتاً إلى{" "}
                          <strong className="tabular-nums">{hud.displayStats.effectiveScale}%</strong>{" "}
                          لحماية سلاسة اللعب واستهلاك الذاكرة (VRAM Guard Active).
                        </p>
                      )}

                      {/* 1. Screen Resolution */}
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-bold text-[#F3F0EA]">دقة الشاشة</span>
                          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#9E9A92]">
                            Screen Resolution
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {SCREEN_RESOLUTIONS.map((res) => {
                            const supported = hud.displayStats.supportedResolutions.includes(res.id);
                            const selected = displayDraft.resolution === res.id;
                            return (
                              <button
                                key={res.id}
                                type="button"
                                disabled={!supported}
                                onClick={() => {
                                  engineRef.current?.uiClick();
                                  setDisplaySavedNote(false);
                                  setDisplayDraft((d) => ({ ...d, resolution: res.id }));
                                }}
                                className={`rounded-lg border px-2.5 py-2 text-center transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                                  selected
                                    ? "border-[#EC4899] bg-[#2D1020] text-white"
                                    : "border-white/12 bg-[#141822] text-[#C8C4BC] hover:border-white/30"
                                }`}
                              >
                                <div className="font-mono text-xs font-extrabold tabular-nums" dir="ltr">
                                  {res.label}
                                </div>
                                <div className="mt-0.5 text-[10px] text-[#9E9A92]">
                                  {supported ? res.tag : "غير مدعوم"}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2. Render Resolution (Render Scale) */}
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-bold text-[#F3F0EA]">دقة الرندرة الداخلية</span>
                          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#9E9A92]">
                            Render Scale
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {RENDER_SCALE_OPTIONS.map((sc) => {
                            const active = displayDraft.renderScale === sc;
                            return (
                              <button
                                key={sc}
                                type="button"
                                onClick={() => {
                                  engineRef.current?.uiClick();
                                  setDisplaySavedNote(false);
                                  setDisplayDraft((d) => ({ ...d, renderScale: sc }));
                                }}
                                className={`flex-1 min-w-[58px] rounded-lg border py-1.5 font-mono text-xs font-bold tabular-nums cursor-pointer ${
                                  active
                                    ? "border-[#1EE3B6] bg-[#0D2A24] text-[#5EEAD4]"
                                    : "border-white/12 bg-[#141822] text-[#C8C4BC] hover:border-white/30"
                                }`}
                              >
                                {sc}%
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-1 text-[10.5px] text-[#9E9A92]" dir="ltr">
                          Preview:{" "}
                          {Math.round((getResolutionDims(displayDraft.resolution).w * displayDraft.renderScale) / 100)}×
                          {Math.round((getResolutionDims(displayDraft.resolution).h * displayDraft.renderScale) / 100)}{" "}
                          → {displayDraft.resolution}
                          {hud.displayStats.weakGpu && displayDraft.renderScale > 100
                            ? " (2GB VRAM Guard may clamp internal pixels)"
                            : ""}
                        </p>
                      </div>

                      {/* 3. Anti-Aliasing & Anisotropic Filtering */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-bold text-[#F3F0EA]">تنعيم الحواف</span>
                            <span className="font-mono text-[10px] uppercase text-[#9E9A92]">
                              Anti-Aliasing
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            {(
                              [
                                { id: "off", label: "Off" },
                                { id: "fxaa", label: "FXAA" },
                                { id: "smaa", label: "SMAA" },
                              ] as const
                            ).map((aa) => (
                              <button
                                key={aa.id}
                                type="button"
                                onClick={() => {
                                  engineRef.current?.uiClick();
                                  setDisplaySavedNote(false);
                                  setDisplayDraft((d) => ({ ...d, antiAliasing: aa.id }));
                                }}
                                className={`flex-1 rounded-md border py-1.5 font-mono text-[11px] font-bold cursor-pointer ${
                                  displayDraft.antiAliasing === aa.id
                                    ? "border-[#3B82F6] bg-[#132645] text-[#93C5FD]"
                                    : "border-white/12 bg-[#141822] text-[#C8C4BC]"
                                }`}
                              >
                                {aa.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-bold text-[#F3F0EA]">تصفية الخامات</span>
                            <span className="font-mono text-[10px] uppercase text-[#9E9A92]">
                              Anisotropic Filtering
                            </span>
                          </div>
                          <div className="flex gap-1">
                            {ANISO_LEVELS.map((lv) => {
                              const ok = lv <= hud.displayStats.maxAnisotropy;
                              return (
                                <button
                                  key={lv}
                                  type="button"
                                  disabled={!ok}
                                  onClick={() => {
                                    engineRef.current?.uiClick();
                                    setDisplaySavedNote(false);
                                    setDisplayDraft((d) => ({ ...d, anisotropy: lv }));
                                  }}
                                  className={`flex-1 rounded-md border py-1.5 font-mono text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
                                    displayDraft.anisotropy === lv
                                      ? "border-[#3B82F6] bg-[#132645] text-[#93C5FD]"
                                      : "border-white/12 bg-[#141822] text-[#C8C4BC]"
                                  }`}
                                >
                                  {lv}x
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* 4. Image Sharpening */}
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#F3F0EA]">
                            حدة الصورة ووضوح التفاصيل ·{" "}
                            <span className="font-mono text-[10.5px] font-normal text-[#9E9A92]">
                              Image Sharpening
                            </span>
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#FDE68A]">
                            {displayDraft.sharpening}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={displayDraft.sharpening}
                          onChange={(e) => {
                            setDisplaySavedNote(false);
                            setDisplayDraft((d) => ({ ...d, sharpening: Number(e.target.value) }));
                          }}
                          className="w-full accent-[#FDE68A] cursor-pointer"
                        />
                      </div>

                      {/* 5. Toggles: Dynamic Resolution, FPS Counter, V-Sync, Fullscreen */}
                      <div className="grid gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.uiClick();
                            setDisplaySavedNote(false);
                            setDisplayDraft((d) => ({ ...d, dynamicRes: !d.dynamicRes }));
                          }}
                          className="flex items-center justify-between rounded-lg border border-white/12 bg-[#141822] px-3 py-2 text-right cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-[#F3F0EA]">الدقة الديناميكية الذكية</div>
                            <div className="font-mono text-[10px] text-[#9E9A92]">
                              Dynamic Resolution · VRAM Guard
                            </div>
                          </div>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                              displayDraft.dynamicRes
                                ? "bg-[#0D2A24] text-[#5EEAD4]"
                                : "bg-white/10 text-[#9CA3AF]"
                            }`}
                          >
                            {displayDraft.dynamicRes ? "ON" : "OFF"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.uiClick();
                            setDisplaySavedNote(false);
                            setDisplayDraft((d) => ({ ...d, fpsCounter: !d.fpsCounter }));
                          }}
                          className="flex items-center justify-between rounded-lg border border-white/12 bg-[#141822] px-3 py-2 text-right cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-[#F3F0EA]">عداد الإطارات</div>
                            <div className="font-mono text-[10px] text-[#9E9A92]">FPS Counter</div>
                          </div>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                              displayDraft.fpsCounter
                                ? "bg-[#0D2A24] text-[#5EEAD4]"
                                : "bg-white/10 text-[#9CA3AF]"
                            }`}
                          >
                            {displayDraft.fpsCounter ? "ON" : "OFF"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.uiClick();
                            setDisplaySavedNote(false);
                            setDisplayDraft((d) => ({ ...d, vsync: !d.vsync }));
                          }}
                          className="flex items-center justify-between rounded-lg border border-white/12 bg-[#141822] px-3 py-2 text-right cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-[#F3F0EA]">المزامنة الرأسية</div>
                            <div className="font-mono text-[10px] text-[#9E9A92]">V-Sync (Refresh Sync)</div>
                          </div>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                              displayDraft.vsync
                                ? "bg-[#0D2A24] text-[#5EEAD4]"
                                : "bg-white/10 text-[#9CA3AF]"
                            }`}
                          >
                            {displayDraft.vsync ? "ON" : "OFF"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.uiClick();
                            toggleFullscreen();
                          }}
                          className="flex items-center justify-between rounded-lg border border-white/12 bg-[#141822] px-3 py-2 text-right cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-[#F3F0EA]">ملء الشاشة</div>
                            <div className="font-mono text-[10px] text-[#9E9A92]">Fullscreen Mode</div>
                          </div>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                              isFullscreen
                                ? "bg-[#2D1020] text-[#F472B6]"
                                : "bg-white/10 text-[#D8D4CC]"
                            }`}
                          >
                            {isFullscreen ? "EXIT" : "ENTER"}
                          </span>
                        </button>
                      </div>

                      {/* 6. Apply Changes & Restore Defaults */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            const def = engineRef.current?.restoreDefaultDisplaySettings();
                            if (def) setDisplayDraft(def);
                            setDisplaySavedNote(true);
                          }}
                          className="rounded-lg border border-white/20 bg-[#171C26] px-4 py-2 text-xs font-bold text-[#D8D4CC] hover:border-white/40 cursor-pointer"
                        >
                          Restore Defaults · استعادة الافتراضي
                        </button>

                        <div className="flex items-center gap-2">
                          {displaySavedNote && !draftDirty && (
                            <span className="text-[11px] font-bold text-[#5EEAD4]">
                              تم التطبيق ✓
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              engineRef.current?.applyDisplaySettings(displayDraft);
                              setDisplaySavedNote(true);
                            }}
                            className={`rounded-lg px-5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                              draftDirty
                                ? "bg-[#EC4899] text-white shadow-lg"
                                : "bg-[#1EE3B6] text-[#07261E]"
                            }`}
                          >
                            Apply Changes · تطبيق التغييرات
                          </button>
                        </div>
                      </div>

                      <p className="text-[10px] leading-relaxed text-[#8E8A84]">
                        ملاحظة تقنية: قراءة VRAM المعروضة هي تقدير دقيق لذاكرة WebGL النشطة داخل المتصفح لأن المتصفحات لا تكشف العداد الخام لذاكرة البطاقة.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4 text-xs">
                      <div>
                        <p className="mb-2 font-bold text-[#F3F0EA]">كثافة المفاجآت (Jumpscares)</p>
                        <div className="grid gap-2 sm:grid-cols-3">
                          {(
                            [
                              { id: "low", label: "منخفضة", desc: "مشاهد القصة الأساسية فقط." },
                              { id: "normal", label: "عادية", desc: "متوازنة مع أحداث الفصول." },
                              { id: "high", label: "عالية", desc: "تشمل مفاجآت الممرات الإضافية." },
                            ] as const
                          ).map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() =>
                                engineRef.current?.updateHorrorSettings({ scareIntensity: lvl.id })
                              }
                              className={`rounded-lg border p-2.5 text-right cursor-pointer ${
                                hud.horrorSettings.scareIntensity === lvl.id
                                  ? "border-[#EF4444] bg-[#2D1014]"
                                  : "border-white/12 bg-[#161A24] hover:border-white/30"
                              }`}
                            >
                              <div className="text-xs font-extrabold text-[#F8F5F0]">{lvl.label}</div>
                              <div className="mt-0.5 text-[10.5px] text-[#B8B4AC]">{lvl.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between font-bold text-[#F3F0EA]">
                          <span>شدة اهتزاز الكاميرا</span>
                          <span className="tabular-nums text-[#FDE68A]">
                            {Math.round(hud.horrorSettings.shakeIntensity * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.horrorSettings.shakeIntensity * 100)}
                          onChange={(e) =>
                            engineRef.current?.updateHorrorSettings({
                              shakeIntensity: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#EF4444] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between font-bold text-[#F3F0EA]">
                          <span>مستوى أصوات المفاجآت</span>
                          <span className="tabular-nums text-[#67E8F9]">
                            {Math.round(hud.horrorSettings.scareVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.horrorSettings.scareVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.updateHorrorSettings({
                              scareVolume: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-[#EC4899] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <span className="text-[11px] text-[#D8D4CC]">
                          تعطيل ومضات الإضاءة القوية (مناسب لحساسية الضوء):
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            engineRef.current?.updateHorrorSettings({
                              disableFlashes: !hud.horrorSettings.disableFlashes,
                            })
                          }
                          className={`rounded-md border px-3.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                            hud.horrorSettings.disableFlashes
                              ? "border-[#1EE3B6] bg-[#0D2622] text-[#5EEAD4]"
                              : "border-white/15 bg-[#161A24] text-[#C8C4BC]"
                          }`}
                        >
                          {hud.horrorSettings.disableFlashes ? "مفعّل (الومضات معطلة) ✓" : "غير مفعّل"}
                        </button>
                      </div>

                      <p className="text-[10.5px] leading-relaxed text-[#9E9A92]">
                        جميع المفاجآت مجسمات ثلاثية الأبعاد حقيقية تُحمَّل عند الحدث وتُحرر فوراً من الذاكرة بعد انتهائها لحماية الأداء على بطاقات 2GB VRAM.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {modal === "chapters" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {CHAPTERS.map((ch) => {
                    const completed = hud.completedChapters.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => startCh(ch.id)}
                        className="group overflow-hidden rounded-lg border border-white/12 bg-[#161A24] text-right hover:border-[#EC4899] transition-colors cursor-pointer"
                      >
                        <div className="relative h-24 w-full overflow-hidden bg-[#0A0D12]">
                          <img
                            src={ch.thumb}
                            alt={ch.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                          />
                          {completed && (
                            <span className="absolute top-2 left-2 rounded bg-[#07261E]/95 border border-[#1EE3B6]/60 px-2 py-0.5 text-[10px] font-bold text-[#5EEAD4]">
                              مكتمل ✓
                            </span>
                          )}
                        </div>
                        <div className="p-3">
                          <span className="text-[11px] font-bold text-[#F59E0B]">
                            الفصل {ch.num} · {ch.monsterName}
                          </span>
                          <h4 className="mt-0.5 text-sm font-extrabold text-[#F8F5F0]">{ch.title}</h4>
                          <p className="mt-1 text-[11px] text-[#A8A49E]">{ch.subtitle}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {modal === "chars" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {CHARACTERS.map((c) => (
                    <div
                      key={c.name}
                      className="overflow-hidden rounded-lg border border-white/12 bg-[#161A24]"
                    >
                      <div className="h-32 w-full overflow-hidden bg-[#0A0D12]">
                        <img
                          src={c.img}
                          alt={c.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-3">
                        <h4 className="text-sm font-extrabold" style={{ color: c.accent }}>
                          {c.name}
                        </h4>
                        <p className="text-[11px] text-[#F59E0B]">{c.role}</p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#C9C5BD]">{c.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {modal === "tapes" && (
                <div className="flex flex-col gap-3">
                  {DREAM_TAPES.map((tp) => {
                    const got = hud.tapes.includes(tp.id);
                    return (
                      <div key={tp.id} className="rounded-lg border border-white/10 bg-[#161A24] p-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#F8F5F0]">{tp.title}</span>
                          <div className="flex items-center gap-2">
                            {got && (
                              <button
                                type="button"
                                onClick={() => engineRef.current?.playTapeVoice(tp)}
                                className="inline-flex items-center gap-1 rounded bg-[#1EE3B6]/15 px-2.5 py-1 text-[11px] font-bold text-[#5EEAD4] hover:bg-[#1EE3B6]/25 cursor-pointer"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>استماع</span>
                              </button>
                            )}
                            <span className="text-[#F59E0B]">فصل {tp.chapter} · {tp.year}</span>
                          </div>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#C8C4BC]">
                          {got
                            ? tp.text
                            : "لم يُعثر على هذا التسجيل بعد — ابحث عنه داخل الفصل والتقطه مباشرة."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {modal === "notes" && (
                <div className="flex flex-col gap-3">
                  {DREAM_NOTES.map((note) => {
                    const got = hud.notes.includes(note.id);
                    return (
                      <div key={note.id} className="rounded-lg border border-white/10 bg-[#161A24] p-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#F8F5F0]">{note.title}</span>
                          <span className="text-[#60A5FA]">
                            فصل {note.chapter} · {got ? note.author : "مقفل"}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#C8C4BC]">
                          {got
                            ? note.text
                            : "لم يُعثر على هذه الوثيقة بعد — استكشف زوايا الفصل لالتقاطها."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {modal === "inventory" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {hud.inventory.length === 0 ? (
                    <p className="col-span-full py-6 text-center text-xs text-[#9E9A92]">
                      الحقيبة فارغة حالياً. التقط البطاقات والمفاتيح والمصاهر وقطع الآلات أثناء اللعب.
                    </p>
                  ) : (
                    hud.inventory.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#161A24] p-3.5"
                      >
                        <span
                          className="mt-1 h-4 w-4 shrink-0 rounded-sm border border-white/25"
                          style={{ backgroundColor: it.color }}
                        />
                        <div>
                          <h4 className="text-sm font-extrabold text-[#F8F5F0]">{it.name}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-[#B8B4AC]">{it.desc}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ ACTIVE PLAYING HUD ═══════════════ */}
        {hud.mode === "playing" && (
          <>
            {/* Center Crosshair */}
            <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/65" />

            {/* Optional FPS Counter (visible only when enabled in DISPLAY SETTINGS) */}
            {hud.displaySettings.fpsCounter && (
              <div
                className="pointer-events-none absolute top-3 left-3 z-10 rounded-md border border-white/15 bg-[#07090E]/85 px-2.5 py-1 font-mono text-[10.5px] font-bold tabular-nums text-[#5EEAD4]"
                dir="ltr"
              >
                {hud.displayStats.fps} FPS · {hud.displayStats.internalW}×{hud.displayStats.internalH} ({hud.displayStats.effectiveScale}%)
              </div>
            )}

            {/* Top-Right Compact Objective & Live Task Checklist */}
            <div className="pointer-events-none absolute top-3 right-3 z-10 max-w-[66%] sm:max-w-xs rounded-lg border border-white/12 bg-[#080B10]/88 px-3 py-2">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#F472B6]">
                <span>الفصل {curCh.num}: {hud.chapterTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#1EE3B6] tabular-nums">
                  {hud.targetDone}/{hud.targetTotal}
                </span>
              </div>
              {hud.tasks.length > 0 && (
                <ul className="mt-1.5 flex flex-col gap-0.5 text-[10.5px] leading-snug">
                  {hud.tasks.map((tk) => (
                    <li
                      key={tk.id}
                      className={`flex items-center gap-1.5 ${
                        tk.done ? "text-[#1EE3B6] line-through opacity-80" : "text-[#E5E2DC]"
                      }`}
                    >
                      {tk.done ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                      ) : (
                        <Circle className="h-3 w-3 shrink-0 text-[#9CA3AF]" />
                      )}
                      <span>{tk.label}</span>
                    </li>
                  ))}
                </ul>
              )}
              {hud.colorHint && (
                <div className="mt-1.5 flex items-center gap-1.5 border-t border-white/10 pt-1 text-[10px] text-[#FDE68A]">
                  <span>الألوان:</span>
                  {(["blue", "red", "green", "yellow"] as const).map((col, idx) => {
                    const hex =
                      col === "blue" ? "#3b82f6" : col === "red" ? "#ef4444" : col === "green" ? "#22c55e" : "#eab308";
                    const filled = idx < hud.colorSeq.length;
                    return (
                      <span
                        key={col}
                        className="inline-block h-2.5 w-2.5 rounded-sm border border-white/30"
                        style={{ backgroundColor: filled ? hex : "transparent", borderColor: hex }}
                      />
                    );
                  })}
                </div>
              )}
              {hud.codeHint && (
                <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-white/10 pt-1 text-[10px] text-[#FDE68A]">
                  <span>الرمز: {hud.codeHint}</span>
                  <span className="tabular-nums font-bold text-[#5EEAD4]">
                    {hud.codeSeq.length > 0 ? hud.codeSeq.join(" - ") : "—"}
                  </span>
                </div>
              )}
            </div>

            {/* Chapter 1 Surveillance Screen Cutscene Overlay */}
            {hud.vexorScreen && (
              <div className="pointer-events-none absolute top-14 left-1/2 z-20 w-[260px] -translate-x-1/2 overflow-hidden rounded-lg border-2 border-[#60A5FA]/80 bg-[#050C16] shadow-2xl sm:w-[340px]">
                <div className="relative h-36 w-full sm:h-44">
                  <img
                    src={ART_VEXOR}
                    alt="شاشة المراقبة — VEXOR"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top opacity-85"
                    style={{ filter: "contrast(1.2) brightness(0.9)" }}
                  />
                  <div className="absolute inset-0 bg-[#0A2540]/30" />
                  <div className="absolute top-2 right-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-[#EF4444]">
                    CAM 04 · REC · LIVE
                  </div>
                  <div className="absolute bottom-1.5 right-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-bold text-[#93C5FD]">
                    VEXOR — شاشة المراقبة
                  </div>
                </div>
              </div>
            )}

            {/* Aimed Target Prompt */}
            {hud.prompt && (
              <div className="pointer-events-none absolute inset-x-0 bottom-28 z-10 flex justify-center">
                <span className="rounded-md border border-[#F59E0B]/55 bg-[#0C0E14]/92 px-3 py-1 text-xs font-bold text-[#FDE68A]">
                  {hud.prompt}
                </span>
              </div>
            )}

            {/* Subtitles with distinct Arabic speaker labels */}
            {hud.subtitle && (
              <div className="pointer-events-none absolute inset-x-0 bottom-16 z-10 flex justify-center px-4">
                <div className="max-w-xl rounded-lg border border-white/15 bg-[#07090E]/94 px-4 py-2 text-center shadow-lg">
                  <p className="text-xs sm:text-sm font-bold text-[#F4F0E8]">
                    {hud.subtitleSpeaker && hud.subtitleSpeaker !== "system" && (
                      <span
                        className="ml-1.5"
                        style={{ color: SPEAKER_META[hud.subtitleSpeaker].color }}
                      >
                        {SPEAKER_META[hud.subtitleSpeaker].label}
                      </span>
                    )}
                    {hud.subtitle}
                  </p>
                </div>
              </div>
            )}

            {/* Desktop Direct Interaction Status Bar */}
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-3 rounded-lg border border-white/12 bg-[#080B10]/86 px-4 py-1.5 text-xs font-bold sm:flex">
              <span className="inline-flex items-center gap-1 text-[#FDE68A]">
                <Hand className="h-3.5 w-3.5" />
                <span>تفاعل (E / نقر / مسافة)</span>
              </span>
              <span className="text-white/25">|</span>
              <span className="inline-flex items-center gap-1 text-[#93C5FD]">
                <Flashlight className="h-3.5 w-3.5" />
                <span>المصباح (F)</span>
              </span>
              <span className="text-white/25">|</span>
              <span className="text-[#CBD5E1]">انحناء (C)</span>
              {hud.powerCharged && (
                <>
                  <span className="text-white/25">|</span>
                  <span className="text-[#4ADE80]">⚡ طاقة مشحونة</span>
                </>
              )}
              <span className="text-white/25">|</span>
              <span className="text-[#B8B4AC] tabular-nums">اللياقة: {hud.stamina}%</span>
            </div>

            {/* Mobile Touch Controls */}
            {showPad && (
              <>
                <div
                  onPointerDown={handleStickDown}
                  onPointerMove={handleStickMove}
                  onPointerUp={handleStickUp}
                  onPointerCancel={handleStickUp}
                  className="absolute bottom-4 left-4 z-20 grid h-24 w-24 place-items-center rounded-full border-2 border-white/25 bg-[#090B10]/72 touch-none"
                >
                  <div
                    className="h-10 w-10 rounded-full border border-white/40 bg-[#EC4899]/80"
                    style={{ transform: `translate(${stickPos.x}px, ${stickPos.y}px)` }}
                  />
                </div>
                <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => { e.stopPropagation(); engineRef.current?.interact(); }}
                    className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#2D1D06]/90 text-[11px] font-extrabold text-[#FDE68A] cursor-pointer"
                  >
                    <Hand className="h-5 w-5" />
                    <span>تفاعل</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => { e.stopPropagation(); engineRef.current?.setTouchSprint(true); }}
                    onPointerUp={() => engineRef.current?.setTouchSprint(false)}
                    onPointerCancel={() => engineRef.current?.setTouchSprint(false)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-[#141821]/85 text-[10px] font-bold text-white cursor-pointer"
                  >
                    ركض
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* ═══════════════ PAUSED ═══════════════ */}
        {hud.mode === "paused" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06080C]/92 p-4">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#10141C] p-6 text-center">
              <h3 className="font-display text-2xl font-extrabold text-[#F8F5F0]">إيقاف مؤقت</h3>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="rounded-lg bg-[#BE185D] py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  متابعة
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.restartChapter()}
                  className="rounded-lg border border-white/20 py-2.5 text-sm font-bold text-[#F3F0EA] cursor-pointer"
                >
                  إعادة الفصل
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/15 py-2.5 text-sm font-bold text-[#B8B4AC] cursor-pointer"
                >
                  القائمة الرئيسية
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ CAUGHT ═══════════════ */}
        {hud.mode === "caught" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#280812]/94 p-4">
            <div className="w-full max-w-md rounded-xl border border-[#EC4899]/60 bg-[#17050C] p-6 text-center">
              <h3 className="font-display text-3xl font-extrabold text-[#F472B6]">أمسكت بك الدمية</h3>
              <p className="mt-2 text-sm text-[#E5CDD6]">
                «لماذا تحاول الهرب مجددًا يا آدم؟ أنت وعدتنا أن تبقى!»
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.restartChapter()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#BE185D] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>إعادة المحاولة</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  القائمة
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ CHAPTER CLEAR ═══════════════ */}
        {hud.mode === "chapter_clear" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#061412]/94 p-4">
            <div className="w-full max-w-md rounded-xl border border-[#1EE3B6]/45 bg-[#0C1D1A] p-6 text-center">
              <p className="text-xs font-bold text-[#1EE3B6]">اكتمل الفصل {curCh.num}</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-[#F8F5F0]">{hud.chapterTitle}</h3>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.nextChapter()}
                  className="rounded-lg bg-[#1EE3B6] px-6 py-2.5 text-sm font-extrabold text-[#07261E] cursor-pointer"
                >
                  الفصل التالي
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  القائمة
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ CHAPTER 5 FINAL CHOICE ═══════════════ */}
        {hud.mode === "choice" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06090F]/96 p-4">
            <div className="w-full max-w-xl rounded-xl border border-[#F59E0B]/50 bg-[#0E121B] p-6 text-center">
              <p className="text-xs font-bold text-[#F59E0B]">PROJECT DREAM · القرار الأخير</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-[#F8F5F0]">
                كيف تنهي الليلة الأخيرة في مدينة نوران؟
              </h3>
              <div className="mt-5 grid gap-2.5">
                <button
                  type="button"
                  onClick={() => pickEnding("liberation")}
                  className="rounded-lg border border-[#1EE3B6]/50 bg-[#0D2622] px-4 py-3 text-sm font-bold text-[#5EEAD4] hover:bg-[#134E4A] cursor-pointer"
                >
                  تحرير الأرواح وإطفاء النواة بسلام (النهاية الحقيقية)
                </button>
                <button
                  type="button"
                  onClick={() => pickEnding("escape")}
                  className="rounded-lg border border-[#3B82F6]/50 bg-[#0E1D3B] px-4 py-3 text-sm font-bold text-[#93C5FD] hover:bg-[#1E3A8A] cursor-pointer"
                >
                  الهروب فورًا من مصانع أرض الأحلام
                </button>
                <button
                  type="button"
                  onClick={() => pickEnding("project_dream")}
                  className="rounded-lg border border-[#EC4899]/50 bg-[#2E0F21] px-4 py-3 text-sm font-bold text-[#F9A8D4] hover:bg-[#701A4B] cursor-pointer"
                >
                  فتح الملفات السرية لـ PROJECT DREAM (مفاجأة)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ ENDING ═══════════════ */}
        {hud.mode === "ending" && hud.ending && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06080D]/96 p-5">
            <div className="w-full max-w-xl rounded-xl border border-[#F59E0B]/55 bg-[#0F1219] p-6 text-center">
              <p className="text-xs font-bold text-[#F59E0B]">{hud.ending.kicker}</p>
              <h3 className="mt-1.5 font-display text-3xl font-extrabold text-[#F8F5F0]">
                {hud.ending.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#D0CCC6]">{hud.ending.text}</p>
              <p className="mt-3 text-xs text-[#9E9A92]">
                الأشرطة المجمعة: {hud.tapes.length} / {DREAM_TAPES.length}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startChapter(1)}
                  className="rounded-lg bg-[#BE185D] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  العب من البداية
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  القائمة والفصول
                </button>
              </div>
            </div>
          </div>
        )}

        <RotateLandscapeHint visible={isPortraitFullscreen} />
      </div>

      {/* Info Row Below Stage */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <h3 className="font-display text-sm font-bold text-[#F472B6]">
            DREAMLAND INDUSTRIES (1998–2006)
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            العب بدور <strong>آدم</strong> العائد إلى مدينة <strong>نوران</strong> بحثًا عن أخيه <strong>ياسين</strong> وسر <strong>PROJECT DREAM</strong> عبر 10 فصول مترابطة: الاستقبال، قسم الإنتاج، الملاهي، مدرسة الشخصيات، المختبر الأزرق، الأرشيف، السيد قمر، المدينة السفلية، الغرفة صفر، والليلة الأخيرة.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <h3 className="font-display text-sm font-bold text-[#60A5FA]">
            التحكم والتفاعل المباشر
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            <strong>التفاعل:</strong> E أو مسافة أو نقر الماوس أو زر اللمس · <strong>إبهار الوحش بالمصباح:</strong> تفاعل قريب أمامه · <strong>الحركة:</strong> WASD أو العصا اليسرى · <strong>المصباح:</strong> F · <strong>الانحناء:</strong> C.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <h3 className="font-display text-sm font-bold text-[#F59E0B]">
            الشخصيات والألغاز ونقاط الحفظ
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            <strong>السيد قمر</strong>، <strong>VEXOR</strong> الأرنب الأزرق، <strong>GRIMLOCK</strong> الدب الأصفر، و<strong>JINX</strong> المهرج الصغير — مع حقيبة أدوات، 10 ملاحظات، 10 تسجيلات صوتية عربية، نقاط حفظ، و3 نهايات مختلفة.
          </p>
        </div>
      </section>
    </div>
  );
}
