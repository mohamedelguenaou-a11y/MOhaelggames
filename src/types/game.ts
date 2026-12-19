export type DifficultyLevel = 0 | 1 | 2;

export type GameMode = 1 | 2;

export interface MatchRecord {
  id: string;
  playedAt: number;
  mode: GameMode;
  difficulty: DifficultyLevel;
  score0: number;
  score1: number;
  isPenalty: boolean;
  penaltyScore0?: number;
  penaltyScore1?: number;
  winner: 0 | 1;
}

export interface SiteStats {
  matchesPlayed: number;
  player1Wins: number;
  goalsScored: number;
  penaltiesWon: number;
  recentMatches: MatchRecord[];
}
