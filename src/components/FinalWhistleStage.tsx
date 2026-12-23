import { useCallback, useEffect, useRef, useState } from "react";
import {
  Film,
  Gamepad2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { FinalWhistleEngine } from "../games/final-whistle/engine";
import {
  HudSnapshot,
  StageId,
  STAGES,
  VHS_TAPES,
} from "../games/final-whistle/types";
import { useGameFullscreen } from "../utils/useGameFullscreen";
import { RotateLandscapeHint } from "./RotateLandscapeHint";

const INITIAL_HUD: HudSnapshot = {
  mode: "menu",
  stageId: 1,
  stageTitle: STAGES[0].title,
  objective: STAGES[0].objective,
  stamina: 100,
  breath: 100,
  holdingBreath: false,
  crouching: false,
  hidden: false,
  ballReady: 1,
  danger: 0,
  distance: 15,
  whistleState: "idle",
  whistleTimer: 0,
  lightOn: true,
  noiseLevel: 0,
  progressLabel: "المفتاح",
  progressDone: 0,
  progressTotal: 1,
  subtitle: "",
  subtitleSpeaker: "",
  interactPrompt: "",
  memoryFlash: null,
  penaltyGoals: 0,
  penaltyMaxGoals: 5,
  penaltyMisses: 0,
  penaltyMaxMisses: 3,
  penaltyAimX: 0,
  penaltyCharging: false,
  penaltyCharge: 0,
  penaltyResult: "",
  tapesCollected: [],
  unlockedStage: 1,
  gamepadConnected: false,
  gamepadName: "",
  muted: false,
};

export function FinalWhistleStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FinalWhistleEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [overlay, setOverlay] = useState<"none" | "stages" | "tapes" | "controls">("none");
  const [showTouchPad, setShowTouchPad] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  });

  // Virtual thumbstick state
  const stickOrigin = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const lookTouch = useRef<{ id: number; x: number; y: number } | null>(null);

  const {
    isFullscreen,
    isPseudoFullscreen,
    isPortraitFullscreen,
    toggleFullscreen,
  } = useGameFullscreen(containerRef);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new FinalWhistleEngine(mountRef.current, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const startStage = useCallback((id: StageId) => {
    setOverlay("none");
    engineRef.current?.startStage(id);
  }, []);

  const pressBtn = useCallback(
    (
      field: "sprint" | "kick" | "holdBreath" | "crouch" | "jump" | "interact",
      down: boolean
    ) => {
      engineRef.current?.setTouchInput({ [field]: down });
    },
    []
  );

  // Virtual stick handlers
  const handleStickStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    stickOrigin.current = {
      id: e.pointerId,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOrigin.current || stickOrigin.current.id !== e.pointerId) return;
    const dx = e.clientX - stickOrigin.current.x;
    const dy = e.clientY - stickOrigin.current.y;
    const maxR = 38;
    const dist = Math.hypot(dx, dy);
    const clamp = dist > maxR ? maxR / dist : 1;
    const ox = dx * clamp;
    const oy = dy * clamp;
    setStickOffset({ x: ox, y: oy });
    engineRef.current?.setTouchInput({ moveX: ox / maxR, moveZ: oy / maxR });
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOrigin.current || stickOrigin.current.id !== e.pointerId) return;
    stickOrigin.current = null;
    setStickOffset({ x: 0, y: 0 });
    engineRef.current?.setTouchInput({ moveX: 0, moveZ: 0 });
  };

  // Swipe area for mobile camera look
  const handleLookStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookTouch.current) return;
    lookTouch.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookTouch.current || lookTouch.current.id !== e.pointerId) return;
    const dx = e.clientX - lookTouch.current.x;
    const dy = e.clientY - lookTouch.current.y;
    lookTouch.current.x = e.clientX;
    lookTouch.current.y = e.clientY;
    engineRef.current?.addTouchLook(dx, dy);
  };
  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookTouch.current?.id === e.pointerId) lookTouch.current = null;
  };

  const dangerPct = Math.round(hud.danger * 100);
  const currentStage = STAGES[hud.stageId - 1];

  return (
    <div className="flex flex-col gap-5" dir="rtl">
      <div
        ref={containerRef}
        className={`w-full overflow-hidden bg-[#050608] select-none touch-none ${
          isPseudoFullscreen
            ? "fixed inset-0 z-[60] h-[100dvh] w-screen rounded-none border-0"
            : isFullscreen
              ? "relative h-screen w-screen rounded-none border-0"
              : "relative rounded-2xl border border-[#C92A2A]/40 shadow-2xl aspect-[16/9] min-h-[450px] sm:min-h-[560px]"
        }`}
      >
        {/* Dedicated WebGL Mount Container */}
        <div ref={mountRef} className="absolute inset-0" />

        {/* Dynamic Proximity Red Vignette (no backdrop-filter) */}
        {hud.mode === "playing" && (
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-150"
            style={{
              opacity: hud.lightOn ? Math.min(0.88, hud.danger * 0.92) : 0.72,
              background: !hud.lightOn
                ? "radial-gradient(circle, rgba(0,0,0,0.45) 20%, rgba(0,0,0,0.96) 90%)"
                : "radial-gradient(circle, rgba(160,18,18,0) 40%, rgba(160,18,18,0.68) 100%)",
            }}
          />
        )}

        {/* Mobile Touch Look Surface (when playing & touch pad on) */}
        {hud.mode === "playing" && showTouchPad && (
          <div
            onPointerDown={handleLookStart}
            onPointerMove={handleLookMove}
            onPointerUp={handleLookEnd}
            onPointerCancel={handleLookEnd}
            className="absolute inset-0 z-[5]"
          />
        )}

        {/* Top-Right Compact Utility Controls */}
        <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
          {hud.mode === "playing" && (
            <>
              <button
                type="button"
                onClick={() => setShowTouchPad((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-[#090B0E]/88 px-2.5 text-[11px] font-bold text-[#DCE2DE] hover:border-[#F59E0B]/60 cursor-pointer whitespace-nowrap"
                title="إظهار / إخفاء أزرار الهاتف"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{showTouchPad ? "إخفاء الأزرار" : "أزرار اللمس"}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="grid h-8 w-8 place-items-center rounded-md border border-white/15 bg-[#090B0E]/88 text-[#DCE2DE] hover:border-[#E5383B] cursor-pointer"
                aria-label="إيقاف مؤقت"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            className="grid h-8 w-8 place-items-center rounded-md border border-white/15 bg-[#090B0E]/88 text-[#DCE2DE] hover:border-[#E5383B] cursor-pointer"
            aria-label={hud.muted ? "تشغيل الصوت" : "كتم الصوت"}
          >
            {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5383B]/50 bg-[#090B0E]/88 px-2.5 text-[11px] font-bold text-[#F87171] hover:bg-[#C92A2A] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? "خروج" : "ملء الشاشة"}</span>
          </button>
        </div>

        {/* ═══════════════ MENU OVERLAY ═══════════════ */}
        {hud.mode === "menu" && (
          <div className="absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-l from-[#06070A]/94 via-[#06070A]/72 to-[#06070A]/38 p-5 sm:p-8">
            <div className="max-w-xl">
              <p className="text-xs font-bold tracking-wide text-[#E5383B]">
                رعب بقاء ومطاردة · +18 · ملعب النجوم المهجور
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold text-[#F4F1EA] sm:text-5xl">
                الصافرة الأخيرة
              </h2>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#B8B4AC]">
                بعد 15 سنة من اختفاء الفريق والمدرب في ليلة النهائي، تصلك كرة قديمة مكتوب عليها:
                <span className="font-bold text-[#F4D35E]"> «المباراة لم تنتهِ بعد… ينقصنا لاعب»</span>.
                زعبول بانتظارك داخل الممرات… ولا يتوقف إلا إذا سجلت عليه هدفًا.
              </p>
            </div>

            <div className="flex flex-col gap-3 max-w-xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startStage(hud.unlockedStage)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C92A2A] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#E03131] transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>
                    {hud.unlockedStage > 1
                      ? `متابعة المرحلة ${hud.unlockedStage}`
                      : "ابدأ اللعب"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setOverlay("stages")}
                  className="rounded-lg border border-white/20 bg-[#0D1016]/90 px-4 py-3 text-xs sm:text-sm font-bold text-[#ECEAE4] hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
                >
                  مراحل المطاردة (7)
                </button>
                <button
                  type="button"
                  onClick={() => setOverlay("tapes")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#0D1016]/90 px-4 py-3 text-xs sm:text-sm font-bold text-[#ECEAE4] hover:border-[#E5383B] cursor-pointer whitespace-nowrap"
                >
                  <Film className="h-4 w-4" aria-hidden="true" />
                  <span>الأشرطة ({hud.tapesCollected.length}/5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOverlay("controls")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#0D1016]/90 px-4 py-3 text-xs sm:text-sm font-bold text-[#ECEAE4] hover:border-[#1EE3B6] cursor-pointer whitespace-nowrap"
                >
                  <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                  <span>التحكم</span>
                </button>
              </div>
              <p className="text-[11px] text-[#9A968E]">
                يدعم يد تحكم PlayStation ({hud.gamepadConnected ? `متصلة: ${hud.gamepadName}` : "L3 / R2 / L2 / ○ / ✕"}) · الكيبورد والماوس · وأزرار اللمس مع اهتزاز الهاتف.
              </p>
            </div>
          </div>
        )}

        {/* ═══════════════ SUB-MODALS (STAGES / TAPES / CONTROLS) ═══════════════ */}
        {overlay !== "none" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050608]/94 p-4">
            <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-xl border border-white/15 bg-[#0E1117] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-display text-lg font-extrabold text-[#F4F1EA]">
                  {overlay === "stages"
                    ? "مراحل المطاردة السبع (+18)"
                    : overlay === "tapes"
                      ? "أرشيف أشرطة الفيديو (أسرار تلك الليلة)"
                      : "التحكم — PlayStation / كيبورد / هاتف"}
                </h3>
                <button
                  type="button"
                  onClick={() => setOverlay("none")}
                  className="grid h-8 w-8 place-items-center rounded-md border border-white/15 text-[#B8B4AC] hover:text-white cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {overlay === "stages" && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {STAGES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => startStage(st.id)}
                      className="flex flex-col items-start rounded-lg border border-white/12 bg-[#141821] p-3 text-right hover:border-[#E5383B] transition-colors cursor-pointer"
                    >
                      <span className="text-[11px] font-bold text-[#F59E0B]">
                        المرحلة {st.numberLabel} · {st.mechanicTag}
                      </span>
                      <span className="mt-0.5 text-sm font-extrabold text-[#F4F1EA]">
                        {st.title}
                      </span>
                      <span className="mt-1 text-[11px] text-[#9E9A92]">
                        {st.subtitle}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {overlay === "tapes" && (
                <div className="flex flex-col gap-3">
                  {VHS_TAPES.map((tape) => {
                    const got = hud.tapesCollected.includes(tape.id);
                    return (
                      <div
                        key={tape.id}
                        className="rounded-lg border border-white/10 bg-[#141821] p-3.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#F4F1EA]">{tape.title}</span>
                          <span className="text-[#9A968E]">{tape.timestamp}</span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#C2BEB6]">
                          {got
                            ? tape.transcript
                            : "لم يُعثر على هذا الشريط بعد — ابحث عن الشريط المضيء بالأحمر داخل المرحلة."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {overlay === "controls" && (
                <div className="grid gap-3 text-xs text-[#C8C4BC] sm:grid-cols-2">
                  <div className="rounded-lg border border-white/10 bg-[#141821] p-3.5">
                    <h4 className="mb-2 font-bold text-[#F59E0B]">يد تحكم PlayStation</h4>
                    <ul className="space-y-1.5">
                      <li><strong>العصا اليسرى:</strong> الحركة والتصويب في الركلات</li>
                      <li><strong>العصا اليمنى:</strong> الكاميرا والنظر حولك</li>
                      <li><strong>L3:</strong> الجري السريع</li>
                      <li><strong>R2:</strong> تسديد الكرة لتشتيت الوحش / ضرب الأزرار والرفوف</li>
                      <li><strong>L2:</strong> حبس الأنفاس عند الاختباء</li>
                      <li><strong>○:</strong> الانحناء والاختباء</li>
                      <li><strong>✕:</strong> القفز</li>
                      <li><strong>□:</strong> التفاعل السريع (رفوف / صمامات)</li>
                    </ul>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#141821] p-3.5">
                    <h4 className="mb-2 font-bold text-[#1EE3B6]">الكيبورد والهاتف</h4>
                    <ul className="space-y-1.5">
                      <li><strong>WASD / الأسهم:</strong> الحركة</li>
                      <li><strong>سحب بالماوس:</strong> تحريك الكاميرا</li>
                      <li><strong>Shift:</strong> الجري (L3)</li>
                      <li><strong>J:</strong> تسديد الكرة (R2)</li>
                      <li><strong>Q:</strong> حبس الأنفاس (L2)</li>
                      <li><strong>C:</strong> الانحناء والاختباء (○)</li>
                      <li><strong>Space:</strong> القفز (✕) · <strong>E:</strong> تفاعل</li>
                      <li><strong>الهاتف:</strong> أزرار PS على الشاشة مع اهتزاز يشتد باقتراب زعبول.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ ACTIVE PLAYING HUD ═══════════════ */}
        {hud.mode === "playing" && (
          <>
            {/* Top-Right Stage & Objective Info */}
            <div className="pointer-events-none absolute top-3 right-3 z-10 max-w-[60%] rounded-lg border border-white/10 bg-[#080A0D]/82 px-3 py-2">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#F59E0B]">
                <span>المرحلة {currentStage.numberLabel}: {hud.stageTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#1EE3B6] tabular-nums">
                  {hud.progressLabel}: {hud.progressDone}/{hud.progressTotal}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#B8B4AC] truncate">
                {hud.objective}
              </p>
            </div>

            {/* Silent Referee Freeze Alert */}
            {hud.whistleState !== "idle" && (
              <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center">
                <div className="rounded-lg border-2 border-[#E5383B] bg-[#2D080A]/94 px-6 py-2 text-center">
                  <p className="font-display text-lg font-extrabold text-[#FFE3E3]">
                    {hud.whistleState === "warn"
                      ? "صافرة الحكم الصامت…"
                      : "لا تتحرك!"}
                  </p>
                </div>
              </div>
            )}

            {/* Stage 7 Penalty Shootout HUD & Reticle */}
            {hud.stageId === 7 && (
              <>
                <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center gap-4 text-xs font-extrabold">
                  <span className="rounded-md bg-[#0B120E]/88 border border-[#1EE3B6]/40 px-3 py-1 text-[#1EE3B6] tabular-nums">
                    الأهداف: {hud.penaltyGoals} / {hud.penaltyMaxGoals}
                  </span>
                  <span className="rounded-md bg-[#240A0B]/88 border border-[#E5383B]/40 px-3 py-1 text-[#F87171] tabular-nums">
                    اقتراب زعبول: {hud.penaltyMisses} / {hud.penaltyMaxMisses}
                  </span>
                </div>
                {/* Aim crosshair */}
                <div
                  className="pointer-events-none absolute z-10 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F59E0B]"
                  style={{
                    left: `${50 + hud.penaltyAimX * 26}%`,
                    top: "44%",
                  }}
                />
                {/* Power charge bar */}
                {hud.penaltyCharging && (
                  <div className="pointer-events-none absolute bottom-28 left-1/2 z-10 w-44 -translate-x-1/2 rounded-md bg-[#080A0D]/90 p-1.5 border border-white/15">
                    <div className="h-2.5 w-full overflow-hidden rounded bg-white/10">
                      <div
                        className="h-full bg-[#F59E0B]"
                        style={{ width: `${Math.round(hud.penaltyCharge * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
                {/* Memory Flash Reveal */}
                {hud.memoryFlash && (
                  <div className="pointer-events-none absolute inset-x-0 top-1/3 z-20 flex justify-center px-4">
                    <div className="max-w-md rounded-xl border border-[#F59E0B]/60 bg-[#0A0806]/95 p-4 text-center shadow-2xl">
                      <p className="text-xs font-bold text-[#F59E0B]">{hud.memoryFlash.title}</p>
                      <p className="mt-1.5 text-sm font-bold leading-relaxed text-[#F5F2EB]">
                        {hud.memoryFlash.text}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Center Subtle Subtitle / Cookie Hint */}
            {hud.subtitle && (
              <div className="pointer-events-none absolute inset-x-0 bottom-20 z-10 flex justify-center px-4 sm:bottom-16">
                <div className="max-w-xl rounded-lg border border-white/10 bg-[#07090C]/90 px-4 py-2 text-center">
                  <p className="text-xs sm:text-sm font-bold text-[#F2EEE6]">
                    {hud.subtitleSpeaker === "cookie" && (
                      <span className="ml-1.5 text-[#F59E0B]">كوكي:</span>
                    )}
                    {hud.subtitleSpeaker === "zaabool" && (
                      <span className="ml-1.5 text-[#E5383B]">زعبول:</span>
                    )}
                    {hud.subtitleSpeaker === "referee" && (
                      <span className="ml-1.5 text-[#CBD5E1]">الحكم:</span>
                    )}
                    {hud.subtitle}
                  </p>
                </div>
              </div>
            )}

            {/* Interact Prompt */}
            {hud.interactPrompt && (
              <div className="pointer-events-none absolute inset-x-0 bottom-32 z-10 flex justify-center">
                <span className="rounded-md border border-[#F59E0B]/50 bg-[#0B0D12]/90 px-3 py-1 text-xs font-bold text-[#FDE68A]">
                  {hud.interactPrompt}
                </span>
              </div>
            )}

            {/* Compact Status Meters (bottom-center on desktop) */}
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-3 rounded-lg border border-white/10 bg-[#080A0D]/86 px-3.5 py-2 sm:flex">
              <Meter label="اللياقة (L3)" value={hud.stamina} color="#1EE3B6" />
              <Meter label="النَّفَس (L2)" value={hud.breath} color="#60A5FA" />
              <Meter label="الكرة (R2)" value={Math.round(hud.ballReady * 100)} color="#F59E0B" />
              <span className="text-[11px] font-bold text-[#F87171] tabular-nums whitespace-nowrap">
                خطر: {dangerPct}%
              </span>
              {hud.hidden && (
                <span className="text-[11px] font-bold text-[#38BDF8] whitespace-nowrap">
                  مختبئ
                </span>
              )}
              {hud.stageId === 5 && (
                <span className="text-[11px] font-bold text-[#67E8F9] tabular-nums whitespace-nowrap">
                  ضجيج الماء: {Math.round(hud.noiseLevel * 100)}%
                </span>
              )}
            </div>

            {/* ═══ Mobile / PlayStation On-Screen Controls ═══ */}
            {showTouchPad && (
              <>
                {/* Left Virtual Stick */}
                <div
                  onPointerDown={handleStickStart}
                  onPointerMove={handleStickMove}
                  onPointerUp={handleStickEnd}
                  onPointerCancel={handleStickEnd}
                  className="absolute bottom-4 left-4 z-20 grid h-24 w-24 place-items-center rounded-full border-2 border-white/25 bg-[#090B0F]/72 touch-none"
                >
                  <div
                    className="h-10 w-10 rounded-full border border-white/40 bg-[#C92A2A]/85"
                    style={{
                      transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
                    }}
                  />
                </div>

                {/* Right PlayStation Action Buttons (L3, R2, L2, ○, ✕) */}
                <div className="absolute bottom-4 right-4 z-20 grid grid-cols-3 gap-2">
                  <PadBtn label="L2" sub="أنفاس" onPress={(d) => pressBtn("holdBreath", d)} color="#3B82F6" />
                  <PadBtn label="L3" sub="جري" onPress={(d) => pressBtn("sprint", d)} color="#10B981" />
                  <PadBtn label="R2" sub="كرة" onPress={(d) => pressBtn("kick", d)} color="#F59E0B" />
                  <PadBtn label="E" sub="تفاعل" onPress={(d) => pressBtn("interact", d)} color="#94A3B8" />
                  <PadBtn label="○" sub="اختباء" onPress={(d) => pressBtn("crouch", d)} color="#EC4899" />
                  <PadBtn label="✕" sub="قفز" onPress={(d) => pressBtn("jump", d)} color="#60A5FA" />
                </div>
              </>
            )}
          </>
        )}

        {/* ═══════════════ PAUSED OVERLAY ═══════════════ */}
        {hud.mode === "paused" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050608]/90 p-4">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0F1218] p-6 text-center">
              <h3 className="font-display text-2xl font-extrabold text-[#F4F1EA]">
                إيقاف مؤقت
              </h3>
              <p className="mt-1 text-xs text-[#9E9A92]">
                المرحلة {currentStage.numberLabel}: {hud.stageTitle}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="rounded-lg bg-[#C92A2A] py-2.5 text-sm font-bold text-white hover:bg-[#E03131] cursor-pointer"
                >
                  متابعة
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.restartStage()}
                  className="rounded-lg border border-white/20 py-2.5 text-sm font-bold text-[#ECEAE4] hover:border-[#F59E0B] cursor-pointer"
                >
                  إعادة المرحلة
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/15 py-2.5 text-sm font-bold text-[#B8B4AC] hover:text-white cursor-pointer"
                >
                  القائمة الرئيسية
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ CAUGHT OVERLAY ═══════════════ */}
        {hud.mode === "caught" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#280608]/94 p-4">
            <div className="w-full max-w-md rounded-xl border border-[#E5383B]/60 bg-[#140507] p-6 text-center">
              <h3 className="font-display text-3xl font-extrabold text-[#FF6B6B]">
                أمسك بك زعبول
              </h3>
              <p className="mt-2 text-sm text-[#E0C8C8]">
                «المباراة لم تنتهِ بعد يا سامي… حاول مرة أخرى قبل الصافرة الأخيرة.»
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.restartStage()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C92A2A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E03131] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>إعادة المرحلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-bold text-[#E0DADA] cursor-pointer"
                >
                  القائمة
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ STAGE CLEAR OVERLAY ═══════════════ */}
        {hud.mode === "stage_clear" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06120D]/92 p-4">
            <div className="w-full max-w-md rounded-xl border border-[#1EE3B6]/40 bg-[#0B1712] p-6 text-center">
              <p className="text-xs font-bold text-[#1EE3B6]">تم الهروب بنجاح</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-[#F4F1EA]">
                اجتزت {hud.stageTitle}
              </h3>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.nextStage()}
                  className="rounded-lg bg-[#1EE3B6] px-6 py-2.5 text-sm font-extrabold text-[#07261E] hover:bg-[#38ECC3] cursor-pointer"
                >
                  المرحلة التالية
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-bold text-[#DCE2DE] cursor-pointer"
                >
                  اختيار مرحلة
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TWIST ENDING OVERLAY ═══════════════ */}
        {hud.mode === "ending" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#06070B]/96 p-5">
            <div className="w-full max-w-xl rounded-xl border border-[#F59E0B]/50 bg-[#0E1017] p-6 text-center">
              <p className="text-xs font-bold text-[#F59E0B]">
                النهاية الحقيقية · الصافرة الأخيرة
              </p>
              <h3 className="mt-1.5 font-display text-3xl font-extrabold text-[#F4F1EA]">
                كوكي هو الفاعل
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#CFCBC2]">
                مع الهدف الخامس تمزق قناع زعبول وسقط على ركبتيه مشيرًا نحو الروبوت الصغير خلف المرمى.
                <strong className="text-[#FDE68A]"> كوكي</strong> هو من أطفأ أضواء الملعب قبل 15 سنة
                لأن المدرب كان سيستبدله بروبوت أحدث… أما <strong className="text-[#1EE3B6]">زعبول</strong>،
                فلم يكن شريرًا قط؛ كان يطاردك ليمنعك من الوصول إلى كوكي وليحميك حتى النهاية.
              </p>
              <p className="mt-2 text-xs text-[#9E9A92]">
                الأشرطة المجمعة: {hud.tapesCollected.length} / {VHS_TAPES.length}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(1)}
                  className="rounded-lg bg-[#C92A2A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#E03131] cursor-pointer"
                >
                  العب من البداية
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-white/20 px-5 py-2.5 text-sm font-bold text-[#ECEAE4] cursor-pointer"
                >
                  القائمة ومراحل المطاردة
                </button>
              </div>
            </div>
          </div>
        )}

        <RotateLandscapeHint visible={isPortraitFullscreen} />
      </div>

      {/* Concise Info Row Below Arena */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <h3 className="font-display text-sm font-bold text-[#E5383B]">
            مراحل المطاردة الـ 7 (+18)
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            1. غرف تبديل الملابس · 2. ممر الكؤوس · 3. حمامات اللاعبين · 4. مصنع التمائم · 5. أنفاق تحت الملعب · 6. المدرجات · 7. المباراة الأخيرة (ركلات ترجيح ضد زعبول).
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <h3 className="font-display text-sm font-bold text-[#F59E0B]">
            تحكم PlayStation والهاتف
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            <strong>L3</strong> الجري · <strong>R2</strong> تسديد الكرة وتشتيت الوحش · <strong>L2</strong> حبس الأنفاس · <strong>○</strong> الانحناء والاختباء · <strong>✕</strong> القفز. تظهر نفس الأزرار على شاشة الهاتف مع اهتزاز يشتد عند اقتراب زعبول.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <h3 className="font-display text-sm font-bold text-[#1EE3B6]">
            الكرة والأعداء
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            استخدم الكرة لإسقاط الرفوف وضرب الأزرار البعيدة وإبعاد التمائم الصغيرة. انتبه لصافرة <strong>الحكم الصامت</strong>: لا تتحرك بعد صافرتها!
          </p>
        </div>
      </section>
    </div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex flex-col gap-0.5 w-20">
      <span className="text-[10px] font-bold text-[#B8B4AC] whitespace-nowrap">{label}</span>
      <div className="h-1.5 w-full overflow-hidden rounded bg-white/15">
        <div
          className="h-full transition-all duration-100"
          style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function PadBtn({
  label,
  sub,
  color,
  onPress,
}: {
  label: string;
  sub: string;
  color: string;
  onPress: (down: boolean) => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.stopPropagation();
        onPress(true);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        onPress(false);
      }}
      onPointerCancel={() => onPress(false)}
      onPointerLeave={() => onPress(false)}
      className="flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 bg-[#0A0C12]/82 text-white active:scale-95 transition-transform touch-none cursor-pointer"
      style={{ borderColor: color }}
    >
      <span className="text-xs font-extrabold leading-none">{label}</span>
      <span className="mt-0.5 text-[9px] text-[#D1CCC4] leading-none">{sub}</span>
    </button>
  );
}
