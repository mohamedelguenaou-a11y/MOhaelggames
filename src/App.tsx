import { useCallback, useRef, useState } from "react";
import { Car, ShieldAlert, Skull, Trophy } from "lucide-react";
import { ControlsGuide } from "./components/ControlsGuide";
import { ElgWorldStage } from "./components/ElgWorldStage";
import { FinalWhistleStage } from "./components/FinalWhistleStage";
import {
  FootballStage,
  FootballStageHandle,
} from "./components/FootballStage";
import { MatchStatsSection } from "./components/MatchStatsSection";
import { TheLastNightStage } from "./components/TheLastNightStage";
import { ActiveGame, TopBar } from "./components/TopBar";
import { MatchRecord, SiteStats } from "./types/game";
import {
  loadSiteStats,
  recordMatchResult,
  resetSiteStats,
} from "./utils/statsStorage";

export default function App() {
  const stageHandleRef = useRef<FootballStageHandle>(null);
  const [stats, setStats] = useState<SiteStats>(() => loadSiteStats());
  const [activeGame, setActiveGame] = useState<ActiveGame>("football");

  const handleMatchComplete = useCallback(
    (record: Omit<MatchRecord, "id" | "playedAt">) => {
      setStats((prev) => recordMatchResult(prev, record));
    },
    []
  );

  const handleResetStats = useCallback(() => {
    setStats(resetSiteStats());
  }, []);

  const handleQuickPlay = useCallback(() => {
    setActiveGame("football");
    stageHandleRef.current?.startQuickMatch();
  }, []);

  const handleSelectGame = useCallback((game: ActiveGame) => {
    setActiveGame(game);
    document.getElementById("arena")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B120E] text-[#F3F7F4]">
      <TopBar
        activeGame={activeGame}
        onSelectGame={handleSelectGame}
        onQuickPlay={handleQuickPlay}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-8">
          {/* Primary Game Arena */}
          <section id="arena" className="scroll-mt-20 flex flex-col gap-4">
            {/* Game Switcher Tabs */}
            <div
              role="tablist"
              aria-label="اختيار اللعبة"
              className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:w-fit sm:gap-3"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeGame === "football"}
                onClick={() => setActiveGame("football")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeGame === "football"
                    ? "border-[#1EE3B6] bg-[#1EE3B6]/15 text-[#1EE3B6]"
                    : "border-white/10 bg-[#111A15] text-[#A6B8AD] hover:border-white/25 hover:text-[#F3F7F4]"
                }`}
              >
                <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>كرة القدم 3D</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeGame === "world"}
                onClick={() => setActiveGame("world")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeGame === "world"
                    ? "border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300]"
                    : "border-white/10 bg-[#111A15] text-[#A6B8AD] hover:border-white/25 hover:text-[#F3F7F4]"
                }`}
              >
                <Car className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>elg world</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeGame === "lastnight"}
                onClick={() => setActiveGame("lastnight")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs sm:px-4 sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeGame === "lastnight"
                    ? "border-[#E5383B] bg-[#E5383B]/15 text-[#E5383B]"
                    : "border-white/10 bg-[#111A15] text-[#A6B8AD] hover:border-white/25 hover:text-[#F3F7F4]"
                }`}
              >
                <Skull className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>THE LAST NIGHT</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeGame === "whistle"}
                onClick={() => setActiveGame("whistle")}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs sm:px-4 sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeGame === "whistle"
                    ? "border-[#C92A2A] bg-[#C92A2A]/20 text-[#FF8787]"
                    : "border-white/10 bg-[#111A15] text-[#A6B8AD] hover:border-white/25 hover:text-[#F3F7F4]"
                }`}
              >
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>الصافرة الأخيرة (+18)</span>
              </button>
            </div>

            {activeGame === "football" ? (
              <>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F3F7F4] sm:text-3xl">
                      كرة قدم مصغّرة ثلاثية الأبعاد
                    </h1>
                    <p className="mt-1 text-sm text-[#9FB2A7]">
                      مباريات أركيد 11 ضد 11 ضد الكمبيوتر أو ضد صديق على نفس الجهاز، مع ركلات الترجيح ولوحة بث تلفزيوني.
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#8CA094] whitespace-nowrap">
                    تطوير اللعبة: <span className="text-[#FFD23F]">محمد لكناوي</span>
                  </p>
                </div>

                <FootballStage
                  ref={stageHandleRef}
                  stats={stats}
                  onMatchComplete={handleMatchComplete}
                />
              </>
            ) : activeGame === "world" ? (
              <>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#FFB300] sm:text-3xl">
                      elg world
                    </h1>
                    <p className="mt-1 text-sm text-[#9FB2A7]">
                      لعبة عالم مفتوح ثلاثية الأبعاد في مدينة واسعة — استكشف الشوارع، قد السيارات، واهرب من مطاردات الشرطة.
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#8CA094] whitespace-nowrap">
                    تطوير الموقع: <span className="text-[#FFD23F]">محمد لكناوي</span>
                  </p>
                </div>

                <ElgWorldStage />
              </>
            ) : activeGame === "lastnight" ? (
              <>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#F472B6] sm:text-3xl">
                      THE LAST NIGHT — سر مدينة الأحلام
                    </h1>
                    <p className="mt-1 text-sm text-[#9FB2A7]">
                      مصانع أرض الأحلام (1998–2006) في مدينة نوران — استكشف سر PROJECT DREAM مع السيد قمر وVEXOR وGRIMLOCK وJINX.
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#8CA094] whitespace-nowrap">
                    تطوير الموقع: <span className="text-[#FFD23F]">محمد لكناوي</span>
                  </p>
                </div>

                <TheLastNightStage />
              </>
            ) : (
              <>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#FF6B6B] sm:text-3xl">
                      الملعب المهجور: الصافرة الأخيرة (+18)
                    </h1>
                    <p className="mt-1 text-sm text-[#9FB2A7]">
                      7 مراحل مطاردة ورعب داخل «ملعب النجوم» ضد التميمة زعبول (3 أمتار)، الحكم الصامت، وكوكي — بدعم يد تحكم PlayStation والهاتف.
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[#8CA094] whitespace-nowrap">
                    تطوير الموقع: <span className="text-[#FFD23F]">محمد لكناوي</span>
                  </p>
                </div>

                <FinalWhistleStage />
              </>
            )}
          </section>

          {activeGame === "football" && (
            <>
              {/* Controls Guide */}
              <ControlsGuide />

              {/* Match Stats & History */}
              <MatchStatsSection stats={stats} onResetStats={handleResetStats} />
            </>
          )}
        </div>
      </main>

      <footer className="mt-8 border-t border-white/10 bg-[#090E0B] py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#8CA094] sm:px-6">
          <p className="font-display text-sm font-bold text-[#F3F7F4]">
            محمد <span className="text-[#1EE3B6]">elg</span>
          </p>
          <p>
            كرة القدم 3D · elg world · THE LAST NIGHT · الصافرة الأخيرة · تطوير:{" "}
            <span className="text-[#FFD23F]">محمد لكناوي</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
