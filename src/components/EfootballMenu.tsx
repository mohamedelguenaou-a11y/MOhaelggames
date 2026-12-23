import {
  Activity,
  ArrowRight,
  Box,
  Camera,
  Gift,
  Gamepad2,
  Keyboard,
  Mail,
  Maximize2,
  Moon,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import efootballBanner from "../assets/images/menu_efootball_banner_1797880000082.jpg";
import eventBanner from "../assets/images/menu_event_banner_1797880000580.jpg";
import friendBanner from "../assets/images/menu_friend_banner_1797880000918.jpg";
import campaignBanner from "../assets/images/menu_campaign_banner_1797880000189.jpg";
import { DifficultyLevel, GameMode, SiteStats } from "../types/game";
import { CameraMode, GamepadMenuInput, TimeOfDay } from "../game/mountFootballGame";
import { EF2027_SQUAD_HOME, EfootballPlayerSpec } from "../game/efootballSquads";
import {
  ControlScheme,
  FORMATION_IDS,
  FormationId,
  GRAPHICS_LABELS,
  GraphicsQuality,
  MATCH_DURATIONS,
  TEAM_PRESETS,
  TeamPresetId,
  computeOverall,
  getTeamPreset,
} from "../game/proFootballConfig";

type MenuTab = "match" | "club" | "contract" | "extras";

interface EfootballMenuProps {
  stats: SiteStats;
  difficulty: DifficultyLevel;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  isMuted: boolean;
  touchControlsEnabled: boolean;
  homeTeamId: TeamPresetId;
  awayTeamId: TeamPresetId;
  homeFormation: FormationId;
  matchDuration: number;
  graphicsQuality: GraphicsQuality;
  shadowsEnabled: boolean;
  showFps: boolean;
  controlScheme: ControlScheme;
  gamepadSignal?: { seq: number; action: GamepadMenuInput } | null;
  gamepadCount?: number;
  onStartMatch: (mode: GameMode) => void;
  onStartPenOnly: (mode: GameMode) => void;
  onSetDifficulty: (d: DifficultyLevel) => void;
  onSelectHomeTeam: (id: TeamPresetId) => void;
  onSelectAwayTeam: (id: TeamPresetId) => void;
  onSelectFormation: (f: FormationId) => void;
  onSetMatchDuration: (sec: number) => void;
  onSetGraphicsQuality: (q: GraphicsQuality) => void;
  onToggleShadows: () => void;
  onToggleShowFps: () => void;
  onSetControlScheme: (scheme: ControlScheme) => void;
  onCycleCamera: () => void;
  onToggleTimeOfDay: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onToggleFullscreen: () => void;
  onOpenAssetStudio: () => void;
}

const DIFF_LABELS: Record<DifficultyLevel, string> = {
  0: "سهل",
  1: "عادي",
  2: "صعب",
};

const CAM_LABELS: Record<CameraMode, string> = {
  dynamic: "3D ديناميكية",
  classic: "كلاسيك (شامل)",
  chase: "3D خلف اللاعب",
  wide: "واسعة",
};

function posLabel(idx: number): string {
  if (idx === 0) return "GK";
  if (idx <= 4) return "DEF";
  if (idx <= 8) return "MID";
  return "ATT";
}

function EfootballEmblem({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="14.5" stroke="#007BFF" strokeWidth="3.2" />
      <path
        d="M11 18.5h11.5M14 13.5l6.5 10M21.5 12.5h-9v11h9"
        stroke="#007BFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SoccerBallIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="#007BFF" strokeWidth="2.1" />
      <path
        d="M12 7.2l3.8 2.75-1.45 4.45h-4.7L8.2 9.95 12 7.2z"
        fill="#007BFF"
      />
      <path
        d="M12 2.5v4.7M21.1 9.2l-5.3.75M17.9 19.6l-3.55-5.2M6.1 19.6l3.55-5.2M2.9 9.2l5.3.75"
        stroke="#007BFF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EfootballMenu({
  stats,
  difficulty,
  cameraMode,
  timeOfDay,
  isMuted,
  touchControlsEnabled,
  homeTeamId,
  awayTeamId,
  homeFormation,
  matchDuration,
  graphicsQuality,
  shadowsEnabled,
  showFps,
  controlScheme,
  gamepadSignal,
  gamepadCount = 0,
  onStartMatch,
  onStartPenOnly,
  onSetDifficulty,
  onSelectHomeTeam,
  onSelectAwayTeam,
  onSelectFormation,
  onSetMatchDuration,
  onSetGraphicsQuality,
  onToggleShadows,
  onToggleShowFps,
  onSetControlScheme,
  onCycleCamera,
  onToggleTimeOfDay,
  onToggleMute,
  onToggleTouchControls,
  onToggleFullscreen,
  onOpenAssetStudio,
}: EfootballMenuProps) {
  const [activeTab, setActiveTab] = useState<MenuTab>("match");
  const [selectedPlayer, setSelectedPlayer] = useState<EfootballPlayerSpec | null>(
    EF2027_SQUAD_HOME[10]
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const focusedElRef = useRef<HTMLButtonElement | null>(null);

  const TAB_ORDER: MenuTab[] = ["match", "club", "contract", "extras"];

  const clearFocusRing = (el: HTMLButtonElement | null) => {
    if (!el) return;
    el.classList.remove("ring-4", "ring-[#007BFF]", "ring-offset-2", "scale-[1.02]");
    el.removeAttribute("data-gp-focused");
  };

  const applyFocusRing = (el: HTMLButtonElement | null) => {
    if (!el) return;
    clearFocusRing(focusedElRef.current);
    focusedElRef.current = el;
    el.classList.add("ring-4", "ring-[#007BFF]", "ring-offset-2", "scale-[1.02]");
    el.setAttribute("data-gp-focused", "true");
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  };

  const getButtons = (): HTMLButtonElement[] => {
    const root = contentRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")).filter(
      (b) => b.offsetParent !== null
    );
  };

  // Highlight first button automatically when a gamepad is connected or tab changes
  useEffect(() => {
    if (gamepadCount <= 0) {
      clearFocusRing(focusedElRef.current);
      focusedElRef.current = null;
      return;
    }
    const id = window.requestAnimationFrame(() => {
      const btns = getButtons();
      if (btns.length > 0) applyFocusRing(btns[0]);
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeTab, gamepadCount]);

  // Allow keyboard Escape / Backspace to return from sub-tabs to the main Match menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === "INPUT" || targetTag === "TEXTAREA") return;
      if ((e.code === "Escape" || e.code === "Backspace") && !e.repeat) {
        if (activeTab !== "match") {
          e.preventDefault();
          setActiveTab("match");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab]);

  // Handle directional, confirm, back, and L1/R1 tab signals from the gamepad
  useEffect(() => {
    if (!gamepadSignal) return;
    const { action } = gamepadSignal;

    if (action === "prevTab" || action === "nextTab") {
      setActiveTab((prev) => {
        const idx = TAB_ORDER.indexOf(prev);
        const nextIdx =
          action === "nextTab"
            ? (idx + 1) % TAB_ORDER.length
            : (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
        return TAB_ORDER[nextIdx];
      });
      return;
    }

    if (action === "back") {
      setActiveTab((prev) => (prev !== "match" ? "match" : prev));
      return;
    }

    const btns = getButtons();
    if (!btns.length) return;

    const current =
      focusedElRef.current && btns.includes(focusedElRef.current)
        ? focusedElRef.current
        : btns[0];

    if (action === "confirm") {
      applyFocusRing(current);
      current.click();
      return;
    }

    // Spatial 2D nearest-neighbor selection across rendered buttons
    const curRect = current.getBoundingClientRect();
    const cx = curRect.left + curRect.width / 2;
    const cy = curRect.top + curRect.height / 2;

    let best: HTMLButtonElement | null = null;
    let bestScore = Infinity;

    for (const candidate of btns) {
      if (candidate === current) continue;
      const r = candidate.getBoundingClientRect();
      const tx = r.left + r.width / 2;
      const ty = r.top + r.height / 2;
      const dx = tx - cx;
      const dy = ty - cy;

      if (action === "right" && dx <= 8) continue;
      if (action === "left" && dx >= -8) continue;
      if (action === "down" && dy <= 8) continue;
      if (action === "up" && dy >= -8) continue;

      const primary = action === "left" || action === "right" ? Math.abs(dx) : Math.abs(dy);
      const secondary = action === "left" || action === "right" ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    if (best) {
      applyFocusRing(best);
    } else if (action === "right" || action === "down") {
      const nextIdx = (btns.indexOf(current) + 1) % btns.length;
      applyFocusRing(btns[nextIdx]);
    } else if (action === "left" || action === "up") {
      const prevIdx = (btns.indexOf(current) - 1 + btns.length) % btns.length;
      applyFocusRing(btns[prevIdx]);
    }
  }, [gamepadSignal]);

  const gpValue = 27055 + stats.player1Wins * 1200 + stats.goalsScored * 150;
  const formattedGp = gpValue.toLocaleString("de-DE");
  const coinValue = stats.player1Wins * 10 + stats.penaltiesWon * 15;
  const homeTeam = getTeamPreset(homeTeamId);
  const awayTeam = getTeamPreset(awayTeamId);

  const stopProp = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      dir="ltr"
      onPointerDown={stopProp}
      onMouseDown={stopProp}
      onTouchStart={stopProp}
      className="absolute inset-0 z-20 flex flex-col overflow-hidden select-none bg-gradient-to-br from-[#f3f6fb] via-[#e4eaf3] to-[#edf2f9]"
    >
      {/* Subtle diagonal stadium glass sheen matching reference background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.58)_0%,rgba(255,255,255,0)_32%,rgba(0,123,255,0.035)_54%,rgba(255,255,255,0.45)_72%,rgba(255,255,255,0)_100%)]"
      />

      {/* Top Currency & Action Icon Bar */}
      <header className="relative z-10 flex shrink-0 items-center justify-between px-3 pt-1.5 pb-1 sm:px-7 sm:pt-3.5 sm:pb-1.5">
        {/* Left: Blue G (GP) & Gold Star (Coins) */}
        <div className="flex items-center gap-3 sm:gap-7">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0b5ed7] text-[11px] font-black text-white shadow-sm sm:h-7 sm:w-7 sm:text-sm">
              G
            </span>
            <span className="font-display text-xs font-extrabold tracking-tight text-[#1e242c] sm:text-lg">
              {formattedGp}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#e3b219] text-white shadow-sm sm:h-7 sm:w-7">
              <Star className="h-3 w-3 fill-white sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            </span>
            <span className="font-display text-xs font-extrabold tracking-tight text-[#1e242c] sm:text-lg">
              {coinValue}
            </span>
          </div>
          {gamepadCount > 0 && (
            <div
              dir="rtl"
              className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#007BFF]/10 px-2.5 py-1 text-[11px] font-bold text-[#007BFF]"
            >
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>يد التحكم ({gamepadCount}) · L1/R1 · X</span>
            </div>
          )}
        </div>

        {/* Right: Electric-Blue Minimal Icons */}
        <div className="flex items-center gap-3 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("club")}
            title="الفرق والتشكيلة والإعدادات"
            className="text-[#007BFF] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
          >
            <User className="h-4.5 w-4.5 fill-[#007BFF] sm:h-7 sm:w-7" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("contract")}
            title="معلومات اللاعبين والتشكيلة"
            className="text-[#007BFF] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
          >
            <Gift className="h-4.5 w-4.5 sm:h-7 sm:w-7" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("match")}
            title="المباريات"
            className="text-[#007BFF] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
          >
            <Mail className="h-4.5 w-4.5 sm:h-7 sm:w-7" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenAssetStudio}
            title="الأصول ثلاثية الأبعاد (.glb / .fbx)"
            className="text-[#007BFF] transition-transform hover:scale-110 active:scale-95 cursor-pointer"
          >
            <ShoppingCart className="h-4.5 w-4.5 sm:h-7 sm:w-7" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Center Tab Navigation Bar with crisp | separators */}
      <nav
        aria-label="أقسام القائمة الرئيسية"
        className="relative z-10 flex shrink-0 items-center justify-center px-2 py-1 sm:px-3 sm:py-2.5"
      >
        <div className="flex w-full max-w-4xl items-center justify-around">
          {(
            [
              ["match", "المباراة"],
              ["club", "مقر النادي"],
              ["contract", "التعاقدات"],
              ["extras", "إضافات"],
            ] as const
          ).map(([id, label], idx) => (
            <div key={id} className="contents">
              {idx > 0 && (
                <span aria-hidden="true" className="h-3.5 w-[1.5px] bg-[#9aa4b2] sm:h-5" />
              )}
              <button
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative px-1.5 py-0.5 font-display text-[11px] font-extrabold transition-colors whitespace-nowrap sm:px-5 sm:py-1 sm:text-xl cursor-pointer ${
                  activeTab === id
                    ? "text-[#007BFF]"
                    : "text-[#7c8594] hover:text-[#334155]"
                }`}
              >
                {label}
                {id === "contract" && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-1 flex items-center scale-75 sm:-right-1 sm:-top-1.5 sm:scale-100"
                  >
                    <span className="h-3 w-3 rounded-full bg-[#f59e0b] shadow-sm sm:h-4 sm:w-4" />
                    <span className="-ml-1.5 mt-1 h-2 w-2 rounded-full bg-[#ef4444] sm:h-3 sm:w-3" />
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>
      </nav>

      {/* Main Content Area — min-h-0 + my-auto on children prevents top clipping when scrolling */}
      <div
        ref={contentRef}
        className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-2.5 sm:px-7 sm:pb-5"
      >
        {activeTab !== "match" && (
          <div
            dir="rtl"
            className="mx-auto mb-1.5 flex w-full max-w-5xl shrink-0 items-center justify-between pt-0.5"
          >
            <button
              type="button"
              onClick={() => setActiveTab("match")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#007BFF]/25 bg-white px-3 py-1 text-[11px] font-extrabold text-[#007BFF] shadow-sm transition-colors hover:bg-[#eff6ff] active:scale-95 sm:px-4 sm:py-1.5 sm:text-xs cursor-pointer"
            >
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>رجوع للمباراة</span>
            </button>
          </div>
        )}
        {activeTab === "match" && (
          <div className="mx-auto my-auto flex w-full max-w-5xl flex-col gap-2 sm:gap-4 md:gap-5">
            {/* Top Row: Two Tall White Split Cards (stays 2-column even on small screens to match PES layout) */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:gap-6">
              {/* Card 1: eFootball (1P vs CPU 11v11) */}
              <button
                type="button"
                onClick={() => onStartMatch(1)}
                className="group flex flex-col overflow-hidden rounded-[14px] bg-white text-center shadow-[0_6px_20px_rgba(15,23,42,0.09)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(0,123,255,0.16)] active:translate-y-0 sm:rounded-[18px] cursor-pointer"
              >
                <div className="relative h-14 w-full overflow-hidden bg-[#0c1a36] sm:h-28 md:h-36 lg:h-40">
                  <img
                    src={efootballBanner}
                    alt="مباراة eFootball"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="relative flex flex-col items-center px-2 pb-2 pt-5 sm:px-4 sm:pb-4 sm:pt-8 md:pb-5 md:pt-10">
                  <span className="absolute -top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#eef2f7] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.14)] sm:-top-7 sm:h-14 sm:w-14 md:-top-8 md:h-16 md:w-16">
                    <EfootballEmblem className="h-5 w-5 sm:h-8 sm:w-8 md:h-9 md:w-9" />
                  </span>
                  <h2 className="font-display text-xs font-extrabold text-[#007BFF] sm:text-lg md:text-xl">
                    eFootball
                  </h2>
                  <p className="mt-0.5 line-clamp-1 text-[9px] font-medium text-[#707987] sm:mt-1 sm:text-xs md:text-sm">
                    {homeTeam.short} vs {awayTeam.short} · {homeFormation} ·{" "}
                    {Math.round(matchDuration / 60)} د
                  </p>
                </div>
              </button>

              {/* Card 2: وضع البطولة (Penalty Shootout vs CPU) */}
              <button
                type="button"
                onClick={() => onStartPenOnly(1)}
                className="group flex flex-col overflow-hidden rounded-[14px] bg-white text-center shadow-[0_6px_20px_rgba(15,23,42,0.09)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(0,123,255,0.16)] active:translate-y-0 sm:rounded-[18px] cursor-pointer"
              >
                <div className="relative h-14 w-full overflow-hidden bg-[#0c1a36] sm:h-28 md:h-36 lg:h-40">
                  <img
                    src={eventBanner}
                    alt="وضع البطولة"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="relative flex flex-col items-center px-2 pb-2 pt-5 sm:px-4 sm:pb-4 sm:pt-8 md:pb-5 md:pt-10">
                  <span className="absolute -top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#eef2f7] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.14)] sm:-top-7 sm:h-14 sm:w-14 md:-top-8 md:h-16 md:w-16">
                    <Trophy
                      className="h-4.5 w-4.5 text-[#007BFF] sm:h-7 sm:w-7 md:h-8 md:w-8"
                      aria-hidden="true"
                    />
                  </span>
                  <h2 className="font-display text-xs font-extrabold text-[#007BFF] sm:text-lg md:text-xl">
                    وضع البطولة
                  </h2>
                  <p className="mt-0.5 line-clamp-1 text-[9px] font-medium text-[#707987] sm:mt-1 sm:text-xs md:text-sm">
                    تحدي ركلات الترجيح الفورية
                  </p>
                </div>
              </button>
            </div>

            {/* Bottom Row: Two Wide Horizontal Split Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:gap-6">
              {/* Card 3: لعب مع صديق (2P Local Match) */}
              <button
                type="button"
                onClick={() => onStartMatch(2)}
                className="group relative flex h-12 items-stretch overflow-hidden rounded-[14px] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,123,255,0.15)] sm:h-20 sm:rounded-[18px] md:h-24 cursor-pointer"
              >
                <div className="relative w-[40%] shrink-0 overflow-hidden bg-[#f8fafc] sm:w-[44%]">
                  <img
                    src={friendBanner}
                    alt="لعب مع صديق"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="absolute left-[40%] top-1/2 z-10 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#eef2f7] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.14)] sm:left-[44%] sm:h-12 sm:w-12 md:h-14 md:w-14">
                  <SoccerBallIcon className="h-4 w-4 sm:h-6 sm:w-6 md:h-7 md:w-7" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-center justify-center pl-4 pr-1.5 text-center sm:pl-7 sm:pr-3">
                  <span className="truncate font-display text-[10px] font-extrabold text-[#007BFF] sm:text-base md:text-xl">
                    لعب مع صديق
                  </span>
                  <span className="hidden truncate text-[10px] font-medium text-[#707987] sm:inline sm:text-[11px]">
                    مباراة 2 لاعبين
                  </span>
                </div>
              </button>

              {/* Card 4: الحملة (2P Penalty Duel) */}
              <button
                type="button"
                onClick={() => onStartPenOnly(2)}
                className="group relative flex h-12 items-stretch overflow-hidden rounded-[14px] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,123,255,0.15)] sm:h-20 sm:rounded-[18px] md:h-24 cursor-pointer"
              >
                <div className="relative w-[40%] shrink-0 overflow-hidden bg-[#0c1a36] sm:w-[44%]">
                  <img
                    src={campaignBanner}
                    alt="الحملة"
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="absolute left-[40%] top-1/2 z-10 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#eef2f7] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.14)] sm:left-[44%] sm:h-12 sm:w-12 md:h-14 md:w-14">
                  <Shield
                    className="h-4 w-4 text-[#007BFF] sm:h-6 sm:w-6 md:h-7 md:w-7"
                    aria-hidden="true"
                  />
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-center justify-center pl-4 pr-1.5 text-center sm:pl-7 sm:pr-3">
                  <span className="truncate font-display text-[10px] font-extrabold text-[#007BFF] sm:text-base md:text-xl">
                    الحملة
                  </span>
                  <span className="hidden truncate text-[10px] font-medium text-[#707987] sm:inline sm:text-[11px]">
                    ركلات ثنائية · {DIFF_LABELS[difficulty]}
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        {activeTab === "club" && (
          <div
            className="mx-auto my-auto flex w-full max-w-5xl flex-col gap-2.5 sm:gap-3 py-1"
            dir="rtl"
          >
            {/* Team Selection Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[18px] bg-white p-3.5 shadow-[0_8px_22px_rgba(15,23,42,0.08)]">
                <h3 className="mb-2 font-display text-sm font-extrabold text-[#007BFF]">
                  اختر فريقك ({homeTeam.name})
                </h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {TEAM_PRESETS.map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => onSelectHomeTeam(team.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                        homeTeamId === team.id
                          ? "border-[#007BFF] bg-[#007BFF]/10 text-[#007BFF]"
                          : "border-[#e2e8f0] bg-[#f8fafc] text-[#334155] hover:border-[#007BFF]/40"
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ background: team.primary }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ background: team.secondary }}
                        />
                      </span>
                      <span>{team.short}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-[18px] bg-white p-3.5 shadow-[0_8px_22px_rgba(15,23,42,0.08)]">
                <h3 className="mb-2 font-display text-sm font-extrabold text-[#007BFF]">
                  اختر الخصم ({awayTeam.name})
                </h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {TEAM_PRESETS.map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => onSelectAwayTeam(team.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                        awayTeamId === team.id
                          ? "border-[#007BFF] bg-[#007BFF]/10 text-[#007BFF]"
                          : "border-[#e2e8f0] bg-[#f8fafc] text-[#334155] hover:border-[#007BFF]/40"
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ background: team.primary }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ background: team.secondary }}
                        />
                      </span>
                      <span>{team.short}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Formation + Match Settings Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-[18px] bg-white p-3.5 shadow-[0_8px_22px_rgba(15,23,42,0.08)]">
                <h3 className="mb-2 font-display text-sm font-extrabold text-[#007BFF]">
                  الخطة التكتيكية ({homeFormation})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {FORMATION_IDS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onSelectFormation(f)}
                      className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold cursor-pointer ${
                        homeFormation === f
                          ? "border-[#007BFF] bg-[#007BFF] text-white"
                          : "border-[#dbe2ec] bg-[#f4f7fb] text-[#334155] hover:border-[#007BFF]/50"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-[18px] bg-white p-3.5 shadow-[0_8px_22px_rgba(15,23,42,0.08)]">
                <h3 className="mb-2 font-display text-sm font-extrabold text-[#007BFF]">
                  الصعوبة والمدة
                </h3>
                <div className="mb-2 flex gap-1.5">
                  {([0, 1, 2] as DifficultyLevel[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onSetDifficulty(d)}
                      className={`flex-1 rounded-lg border py-1 text-xs font-bold cursor-pointer ${
                        difficulty === d
                          ? "border-[#007BFF] bg-[#007BFF] text-white"
                          : "border-[#dbe2ec] bg-[#f4f7fb] text-[#334155]"
                      }`}
                    >
                      {DIFF_LABELS[d]}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {MATCH_DURATIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onSetMatchDuration(sec)}
                      className={`flex-1 rounded-lg border py-1 text-xs font-bold cursor-pointer ${
                        matchDuration === sec
                          ? "border-[#007BFF] bg-[#007BFF] text-white"
                          : "border-[#dbe2ec] bg-[#f4f7fb] text-[#334155]"
                      }`}
                    >
                      {Math.round(sec / 60)} د
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-[18px] bg-white p-3.5 shadow-[0_8px_22px_rgba(15,23,42,0.08)]">
                <button
                  type="button"
                  onClick={onToggleTimeOfDay}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007BFF] px-3 py-2 text-xs font-bold text-white hover:bg-[#0066d6] cursor-pointer"
                >
                  {timeOfDay === "night" ? (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{timeOfDay === "night" ? "إضاءة ليلية (تبديل)" : "إضاءة نهارية (تبديل)"}</span>
                </button>
                <button
                  type="button"
                  onClick={onCycleCamera}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#007BFF]/30 bg-[#eff6ff] px-3 py-2 text-xs font-bold text-[#007BFF] hover:bg-[#dbeafe] cursor-pointer"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>كاميرا: {CAM_LABELS[cameraMode]}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "contract" && (
          <div
            className="mx-auto my-auto grid w-full max-w-5xl grid-cols-1 gap-2.5 py-1 sm:grid-cols-3 sm:gap-3"
            dir="rtl"
          >
            {/* Squad List */}
            <div className="grid grid-cols-2 gap-1.5 sm:col-span-2 sm:grid-cols-3">
              {EF2027_SQUAD_HOME.map((p, idx) => {
                const ovr = computeOverall(p);
                const active = selectedPlayer?.name === p.name;
                return (
                  <button
                    key={`${p.name}-${idx}`}
                    type="button"
                    onClick={() => setSelectedPlayer(p)}
                    className={`flex items-center gap-2 rounded-2xl border p-2.5 text-right transition-all cursor-pointer ${
                      active
                        ? "border-[#007BFF] bg-white shadow-[0_8px_20px_rgba(0,123,255,0.16)]"
                        : "border-[#e2e8f0] bg-white/90 hover:border-[#007BFF]/40"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#007BFF] font-mono text-xs font-black text-white">
                      {ovr}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-xs font-extrabold text-[#1e242c]">
                        {p.name}
                      </p>
                      <p className="text-[10px] font-semibold text-[#64748b]">
                        #{p.num} · {posLabel(idx)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Player Info Card */}
            {selectedPlayer && (
              <div className="flex flex-col justify-between rounded-[18px] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.1)]">
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#007BFF]">
                        {selectedPlayer.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#64748b]">
                        #{selectedPlayer.num} · {selectedPlayer.heightCm || 182} سم ·{" "}
                        {selectedPlayer.build || "athletic"}
                      </p>
                    </div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#007BFF] font-mono text-base font-black text-white">
                      {computeOverall(selectedPlayer)}
                    </span>
                  </div>

                  {selectedPlayer.stats && (
                    <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                      {(
                        [
                          ["السرعة", selectedPlayer.stats.pace],
                          ["التسديد", selectedPlayer.stats.shoot],
                          ["التمرير", selectedPlayer.stats.pass],
                          ["المراوغة", selectedPlayer.stats.dribble],
                          ["الدفاع", selectedPlayer.stats.defend],
                          ["البدنية", selectedPlayer.stats.physical],
                        ] as const
                      ).map(([lbl, val]) => (
                        <div
                          key={lbl}
                          className="flex items-center justify-between rounded-lg bg-[#f4f7fb] px-2.5 py-1.5"
                        >
                          <span className="text-[#64748b]">{lbl}</span>
                          <span className="font-mono text-[#007BFF]">{val}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onStartMatch(1)}
                  className="mt-3 w-full rounded-xl bg-[#007BFF] py-2 font-display text-xs font-extrabold text-white hover:bg-[#0066d6] cursor-pointer"
                >
                  ابدأ المباراة بالتشكيلة
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "extras" && (
          <div
            className="mx-auto my-auto grid w-full max-w-5xl grid-cols-2 gap-2.5 py-1 sm:grid-cols-4 sm:gap-3"
            dir="rtl"
          >
            {/* Graphics Quality Selector */}
            <div className="col-span-2 flex flex-col gap-2 rounded-[16px] bg-white p-3.5 shadow-[0_8px_22px_rgba(15,23,42,0.08)] sm:rounded-[18px] sm:p-4">
              <div className="flex items-center gap-2 text-[#007BFF]">
                <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                <span className="font-display text-sm font-extrabold">
                  جودة الرسوميات ({GRAPHICS_LABELS[graphicsQuality]})
                </span>
              </div>
              <div className="flex gap-1.5">
                {(["low", "medium", "high"] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSetGraphicsQuality(q)}
                    className={`flex-1 rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                      graphicsQuality === q
                        ? "border-[#007BFF] bg-[#007BFF] text-white"
                        : "border-[#dbe2ec] bg-[#f4f7fb] text-[#334155]"
                    }`}
                  >
                    {GRAPHICS_LABELS[q]}
                  </button>
                ))}
              </div>
            </div>

            {/* Shadows Toggle */}
            <button
              type="button"
              onClick={onToggleShadows}
              className="flex flex-col items-center justify-center gap-1.5 rounded-[18px] bg-white p-4 text-center shadow-[0_8px_22px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 cursor-pointer"
            >
              <Sun
                className={`h-6 w-6 ${shadowsEnabled ? "text-[#007BFF]" : "text-[#94a3b8]"}`}
                aria-hidden="true"
              />
              <span className="font-display text-xs font-extrabold text-[#007BFF]">
                الظلال: {shadowsEnabled ? "مفعّلة" : "موقفة"}
              </span>
              <span className="text-[10px] text-[#707987]">تحسين الأداء</span>
            </button>

            {/* FPS Counter Toggle */}
            <button
              type="button"
              onClick={onToggleShowFps}
              className="flex flex-col items-center justify-center gap-1.5 rounded-[18px] bg-white p-4 text-center shadow-[0_8px_22px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 cursor-pointer"
            >
              <Activity
                className={`h-6 w-6 ${showFps ? "text-[#007BFF]" : "text-[#94a3b8]"}`}
                aria-hidden="true"
              />
              <span className="font-display text-xs font-extrabold text-[#007BFF]">
                مؤشر FPS: {showFps ? "ظاهر" : "مخفي"}
              </span>
              <span className="text-[10px] text-[#707987]">مراقبة السرعة</span>
            </button>

            {/* Control Scheme Toggle */}
            <button
              type="button"
              onClick={() =>
                onSetControlScheme(
                  controlScheme === "classic" ? "pes2021" : "classic"
                )
              }
              className="flex flex-col items-center justify-center gap-1.5 rounded-[18px] bg-white p-4 text-center shadow-[0_8px_22px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 cursor-pointer"
            >
              <Keyboard className="h-6 w-6 text-[#007BFF]" aria-hidden="true" />
              <span className="font-display text-xs font-extrabold text-[#007BFF]">
                التحكم: {controlScheme === "pes2021" ? "PES 2021" : "كلاسيك"}
              </span>
              <span className="text-[10px] text-[#707987]">
                {controlScheme === "pes2021"
                  ? "J تسديد · K تمرير · L بينية"
                  : "J تمرير · K تسديد · L عرضية"}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAssetStudio}
              className="flex flex-col items-center justify-center gap-1.5 rounded-[18px] bg-white p-4 text-center shadow-[0_8px_22px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 cursor-pointer"
            >
              <Box className="h-6 w-6 text-[#007BFF]" aria-hidden="true" />
              <span className="font-display text-xs font-extrabold text-[#007BFF]">
                الأصول 3D
              </span>
              <span className="text-[10px] text-[#707987]">.glb · .fbx · .png</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex flex-col items-center justify-center gap-1.5 rounded-[18px] bg-white p-4 text-center shadow-[0_8px_22px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="h-6 w-6 text-[#ef4444]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-6 w-6 text-[#007BFF]" aria-hidden="true" />
              )}
              <span className="font-display text-xs font-extrabold text-[#007BFF]">
                {isMuted ? "الصوت مكتوم" : "الصوت مفعّل"}
              </span>
              <span className="text-[10px] text-[#707987]">تشغيل / كتم</span>
            </button>

            <button
              type="button"
              onClick={onToggleTouchControls}
              className="flex flex-col items-center justify-center gap-1.5 rounded-[16px] bg-white p-3.5 text-center shadow-[0_8px_22px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 sm:rounded-[18px] sm:p-4 cursor-pointer"
            >
              <Gamepad2 className="h-6 w-6 text-[#007BFF]" aria-hidden="true" />
              <span className="font-display text-xs font-extrabold text-[#007BFF]">
                أزرار الهاتف: {touchControlsEnabled ? "مفعّلة" : "مخفية"}
              </span>
              <span className="text-[10px] text-[#707987]">لمس الشاشة</span>
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="col-span-2 flex items-center justify-center gap-2 rounded-[16px] bg-[#007BFF] px-4 py-2.5 text-center text-white shadow-[0_8px_22px_rgba(0,123,255,0.22)] hover:bg-[#0066d6] sm:col-span-4 sm:rounded-[18px] cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              <span className="font-display text-xs font-extrabold sm:text-sm">
                ملء الشاشة / تكبير الملعب
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
