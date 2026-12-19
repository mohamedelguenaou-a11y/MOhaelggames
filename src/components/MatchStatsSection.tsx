import { Award, RotateCcw, Target, Trophy } from "lucide-react";
import { SiteStats } from "../types/game";

interface MatchStatsSectionProps {
  stats: SiteStats;
  onResetStats: () => void;
}

const DIFF_LABELS = ["سهل", "عادي", "صعب"] as const;

export function MatchStatsSection({
  stats,
  onResetStats,
}: MatchStatsSectionProps) {
  return (
    <section id="stats" className="scroll-mt-20">
      <div className="rounded-xl border border-white/10 bg-[#131D17] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F3F7F4]">
              سجل المباريات وإحصائياتك
            </h2>
            <p className="mt-1 text-sm text-[#9FB2A7]">
              تحفظ نتائج مبارياتك وركلات الترجيح تلقائياً على متصفحك.
            </p>
          </div>

          {stats.matchesPlayed > 0 && (
            <button
              type="button"
              onClick={onResetStats}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1A2820] px-3 py-1.5 text-xs font-semibold text-[#C8D4CD] hover:text-white hover:bg-[#223429] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تصفير السجل</span>
            </button>
          )}
        </div>

        {/* Stat Metrics Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
            <div className="flex items-center justify-between text-xs text-[#9FB2A7]">
              <span>المباريات المكتملة</span>
              <Trophy className="h-4 w-4 text-[#1EE3B6]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F3F7F4]">
              {stats.matchesPlayed}
            </p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
            <div className="flex items-center justify-between text-xs text-[#9FB2A7]">
              <span>انتصارات اللاعب 1</span>
              <Award className="h-4 w-4 text-[#FFD23F]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F3F7F4]">
              {stats.player1Wins}
            </p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
            <div className="flex items-center justify-between text-xs text-[#9FB2A7]">
              <span>إجمالي الأهداف</span>
              <Target className="h-4 w-4 text-[#1EE3B6]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F3F7F4]">
              {stats.goalsScored}
            </p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
            <div className="flex items-center justify-between text-xs text-[#9FB2A7]">
              <span>فوز بركلات الترجيح</span>
              <Trophy className="h-4 w-4 text-[#FF8BD0]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#F3F7F4]">
              {stats.penaltiesWon}
            </p>
          </div>
        </div>

        {/* Recent Matches List */}
        {stats.recentMatches.length > 0 ? (
          <div className="mt-5 overflow-hidden rounded-lg border border-white/8 bg-[#0E1611]">
            <div className="divide-y divide-white/8">
              {stats.recentMatches.map((m) => {
                const p1Label = m.mode === 2 ? "اللاعب 1" : "أنت";
                const p2Label = m.mode === 2 ? "اللاعب 2" : "الكمبيوتر";
                const winnerText =
                  m.mode === 1
                    ? m.winner === 0
                      ? "فوز"
                      : "خسارة"
                    : m.winner === 0
                    ? "فاز اللاعب 1"
                    : "فاز اللاعب 2";

                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-semibold ${
                          m.winner === 0 ? "text-[#1EE3B6]" : "text-[#FF7A7C]"
                        }`}
                      >
                        {winnerText}
                      </span>
                      <span className="text-[#C8D4CD]">
                        {m.mode === 1
                          ? `ضد الكمبيوتر (${DIFF_LABELS[m.difficulty]})`
                          : "ضد صديق (لاعبان)"}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 font-mono tabular-nums text-[#F3F7F4]">
                      <span>
                        {p1Label} {m.score0} - {m.score1} {p2Label}
                      </span>
                      {m.isPenalty && (
                        <span className="text-xs text-[#FFD23F]">
                          (ترجيح {m.penaltyScore0} - {m.penaltyScore1})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-white/10 bg-[#0E1611] px-4 py-5 text-center text-sm text-[#8CA094]">
            لم تكتمل أي مباراة بعد — أنهِ مباراة أو ركلات ترجيح لتظهر نتائجها هنا.
          </p>
        )}
      </div>
    </section>
  );
}
