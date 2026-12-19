import { MatchRecord, SiteStats } from "../types/game";

const STORAGE_KEY = "mohamed_elg_stats_v1";

const DEFAULT_STATS: SiteStats = {
  matchesPlayed: 0,
  player1Wins: 0,
  goalsScored: 0,
  penaltiesWon: 0,
  recentMatches: [],
};

export function loadSiteStats(): SiteStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<SiteStats>;
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      player1Wins: Number(parsed.player1Wins) || 0,
      goalsScored: Number(parsed.goalsScored) || 0,
      penaltiesWon: Number(parsed.penaltiesWon) || 0,
      recentMatches: Array.isArray(parsed.recentMatches)
        ? parsed.recentMatches.slice(0, 10)
        : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function recordMatchResult(
  current: SiteStats,
  record: Omit<MatchRecord, "id" | "playedAt">
): SiteStats {
  const newMatch: MatchRecord = {
    ...record,
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    playedAt: Date.now(),
  };

  const next: SiteStats = {
    matchesPlayed: current.matchesPlayed + 1,
    player1Wins:
      current.player1Wins + (record.winner === 0 ? 1 : 0),
    goalsScored: current.goalsScored + record.score0 + record.score1,
    penaltiesWon:
      current.penaltiesWon + (record.isPenalty && record.winner === 0 ? 1 : 0),
    recentMatches: [newMatch, ...current.recentMatches].slice(0, 10),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return next;
}

export function resetSiteStats(): SiteStats {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_STATS;
}
