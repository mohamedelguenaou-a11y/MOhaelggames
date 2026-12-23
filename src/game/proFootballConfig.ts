import { EfootballPlayerSpec } from "./efootballSquads";

export type GraphicsQuality = "low" | "medium" | "high";
export type ControlScheme = "classic" | "pes2021";
export type FormationId = "4-4-2" | "4-3-3" | "4-2-3-1" | "3-5-2" | "5-3-2";
export type TeamPresetId =
  | "nova"
  | "royal"
  | "metro"
  | "titans"
  | "emerald"
  | "solar";

export type FormationSlot = ["gk" | "f", number, number];

export interface TeamPreset {
  id: TeamPresetId;
  name: string;
  short: string;
  city: string;
  primary: string;
  secondary: string;
  accent: string;
  att: number;
  mid: number;
  def: number;
}

export const TEAM_PRESETS: TeamPreset[] = [
  {
    id: "nova",
    name: "FC NOVA",
    short: "NOVA",
    city: "Barcelona Style",
    primary: "#15499f",
    secondary: "#b91c2e",
    accent: "#f2c138",
    att: 91,
    mid: 89,
    def: 87,
  },
  {
    id: "metro",
    name: "METRO UNITED",
    short: "MTR",
    city: "London Style",
    primary: "#dc2626",
    secondary: "#1e293b",
    accent: "#f8fafc",
    att: 88,
    mid: 86,
    def: 85,
  },
  {
    id: "royal",
    name: "ROYAL ATHLETIC",
    short: "RYL",
    city: "Madrid Style",
    primary: "#f8fafc",
    secondary: "#1e3a8a",
    accent: "#eab308",
    att: 92,
    mid: 90,
    def: 88,
  },
  {
    id: "titans",
    name: "CITY TITANS",
    short: "CTY",
    city: "Manchester Style",
    primary: "#38bdf8",
    secondary: "#0f172a",
    accent: "#ffffff",
    att: 90,
    mid: 91,
    def: 86,
  },
  {
    id: "emerald",
    name: "EMERALD SC",
    short: "EMR",
    city: "Lisbon Style",
    primary: "#059669",
    secondary: "#ffffff",
    accent: "#facc15",
    att: 84,
    mid: 85,
    def: 84,
  },
  {
    id: "solar",
    name: "SOLAR CF",
    short: "SLR",
    city: "Dortmund Style",
    primary: "#facc15",
    secondary: "#111827",
    accent: "#ffffff",
    att: 87,
    mid: 84,
    def: 82,
  },
];

export function getTeamPreset(id: TeamPresetId): TeamPreset {
  return TEAM_PRESETS.find((t) => t.id === id) || TEAM_PRESETS[0];
}

export const FORMATION_IDS: FormationId[] = [
  "4-4-2",
  "4-3-3",
  "4-2-3-1",
  "3-5-2",
  "5-3-2",
];

// Tactical 11-player coordinates (fx: 0..0.5 half-pitch depth, fy: -0.4..0.4 width)
export const FORMATIONS: Record<FormationId, FormationSlot[]> = {
  "4-4-2": [
    ["gk", 0.035, 0],
    ["f", 0.175, -0.31],
    ["f", 0.175, -0.115],
    ["f", 0.175, 0.115],
    ["f", 0.175, 0.31],
    ["f", 0.3375, -0.344],
    ["f", 0.3375, -0.125],
    ["f", 0.3375, 0.125],
    ["f", 0.3375, 0.344],
    ["f", 0.475, -0.146],
    ["f", 0.475, 0.146],
  ],
  "4-3-3": [
    ["gk", 0.035, 0],
    ["f", 0.17, -0.32],
    ["f", 0.165, -0.11],
    ["f", 0.165, 0.11],
    ["f", 0.17, 0.32],
    ["f", 0.32, -0.21],
    ["f", 0.285, 0],
    ["f", 0.32, 0.21],
    ["f", 0.445, -0.31],
    ["f", 0.475, 0],
    ["f", 0.445, 0.31],
  ],
  "4-2-3-1": [
    ["gk", 0.035, 0],
    ["f", 0.165, -0.31],
    ["f", 0.16, -0.11],
    ["f", 0.16, 0.11],
    ["f", 0.165, 0.31],
    ["f", 0.265, -0.135],
    ["f", 0.265, 0.135],
    ["f", 0.375, -0.29],
    ["f", 0.38, 0],
    ["f", 0.375, 0.29],
    ["f", 0.48, 0],
  ],
  "3-5-2": [
    ["gk", 0.035, 0],
    ["f", 0.16, -0.23],
    ["f", 0.15, 0],
    ["f", 0.16, 0.23],
    ["f", 0.31, -0.36],
    ["f", 0.29, -0.16],
    ["f", 0.27, 0],
    ["f", 0.29, 0.16],
    ["f", 0.31, 0.36],
    ["f", 0.47, -0.13],
    ["f", 0.47, 0.13],
  ],
  "5-3-2": [
    ["gk", 0.035, 0],
    ["f", 0.185, -0.35],
    ["f", 0.15, -0.18],
    ["f", 0.14, 0],
    ["f", 0.15, 0.18],
    ["f", 0.185, 0.35],
    ["f", 0.315, -0.2],
    ["f", 0.295, 0],
    ["f", 0.315, 0.2],
    ["f", 0.468, -0.135],
    ["f", 0.468, 0.135],
  ],
};

export const MATCH_DURATIONS = [60, 120, 180, 300] as const;

export const GRAPHICS_LABELS: Record<GraphicsQuality, string> = {
  low: "منخفض",
  medium: "متوسط",
  high: "عالي",
};

// Fresh substitute players for in-match tactical substitutions
export const BENCH_PLAYERS: Record<0 | 1, EfootballPlayerSpec[]> = {
  0: [
    {
      name: "V. SERRANO",
      num: 17,
      skin: 2,
      hair: 0,
      style: 2,
      beard: false,
      heightCm: 182,
      build: "athletic",
      stats: { pace: 91, shoot: 83, pass: 84, dribble: 88, defend: 62, physical: 78 },
    },
    {
      name: "T. KHALIL",
      num: 20,
      skin: 2,
      hair: 0,
      style: 1,
      beard: true,
      heightCm: 185,
      build: "lean",
      stats: { pace: 87, shoot: 79, pass: 86, dribble: 85, defend: 74, physical: 80 },
    },
    {
      name: "M. DUARTE",
      num: 24,
      skin: 1,
      hair: 1,
      style: 0,
      beard: false,
      heightCm: 188,
      build: "muscular",
      stats: { pace: 84, shoot: 82, pass: 81, dribble: 80, defend: 82, physical: 87 },
    },
  ],
  1: [
    {
      name: "D. KOVAC",
      num: 18,
      skin: 0,
      hair: 1,
      style: 0,
      beard: false,
      heightCm: 183,
      build: "athletic",
      stats: { pace: 88, shoot: 82, pass: 83, dribble: 85, defend: 64, physical: 79 },
    },
    {
      name: "K. SATO",
      num: 21,
      skin: 1,
      hair: 0,
      style: 2,
      beard: false,
      heightCm: 176,
      build: "lean",
      stats: { pace: 92, shoot: 80, pass: 85, dribble: 89, defend: 58, physical: 71 },
    },
    {
      name: "L. FERREIRA",
      num: 23,
      skin: 3,
      hair: 0,
      style: 1,
      beard: true,
      heightCm: 189,
      build: "muscular",
      stats: { pace: 83, shoot: 77, pass: 79, dribble: 78, defend: 84, physical: 88 },
    },
  ],
};

export function computeOverall(spec: EfootballPlayerSpec): number {
  const s = spec.stats;
  if (!s) return 80;
  return Math.round((s.pace + s.shoot + s.pass + s.dribble + s.defend + s.physical) / 6);
}
