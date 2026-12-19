export type PlayerBuild = "lean" | "athletic" | "muscular";
export type PlayerExpressionType = "focused" | "intense" | "calm" | "confident";

export interface PlayerStats {
  pace: number; // 50..99
  shoot: number;
  pass: number;
  dribble: number;
  defend: number;
  physical: number;
}

export interface FaceScanProfile {
  faceWidth: number;       // 0.88..1.14
  headHeight: number;      // 0.92..1.12
  foreheadHeight: number;  // 0.85..1.15
  jawWidth: number;        // 0.82..1.18
  jawAngle: number;        // 0.0..1.0 (soft .. sharp angular gonion)
  chinProminence: number;  // 0.7..1.35
  chinWidth: number;       // 0.75..1.25
  cheekboneWidth: number;  // 0.85..1.18
  browStrength: number;    // 0.6..1.5
  browThickness: number;   // 0.7..1.4
  eyeSpacing: number;      // 0.9..1.12
  eyeTilt: number;         // -0.25..0.25 (canthal tilt)
  eyeSize: number;         // 0.85..1.18
  noseLength: number;      // 0.85..1.18
  noseWidth: number;       // 0.8..1.28
  noseBridge: number;      // 0.7..1.4
  lipThickness: number;    // 0.78..1.35
  mouthWidth: number;      // 0.85..1.15
  earSize: number;         // 0.82..1.18
  asymmetry: number;       // -0.04..0.04 subtle human left/right variance
  beardDensity: number;    // 0.0..1.4
  freckles?: number;       // 0.0..1.0
  skinWarmth?: number;     // -0.3..0.4
  hairlineDrop?: number;   // -0.04..0.06
}

export interface EfootballPlayerSpec {
  name: string;
  num: number;
  skin: number; // 0..5
  hair: number; // 0..5
  style: number; // 0..8
  beard: boolean;
  heightCm?: number;
  build?: PlayerBuild;
  expression?: PlayerExpressionType;
  eyeColor?: number; // 0..4
  bootColor?: number; // 0..4
  badgeColor?: string;
  stats?: PlayerStats;
  faceScan?: FaceScanProfile;
}

// 11v11 Star Lineups matching formation indices (0=GK, 1..4=DEF, 5..8=MID, 9..10=ATT)
export const EF2027_SQUAD_HOME: EfootballPlayerSpec[] = [
  {
    name: "COURTOIS",
    num: 1,
    skin: 0,
    hair: 1,
    style: 1,
    beard: true,
    heightCm: 200,
    build: "athletic",
    expression: "calm",
    eyeColor: 3,
    bootColor: 4,
    badgeColor: "#f4e81c",
    stats: { pace: 64, shoot: 45, pass: 72, dribble: 58, defend: 82, physical: 88 },
    faceScan: { faceWidth: 0.92, headHeight: 1.09, foreheadHeight: 1.08, jawWidth: 0.88, jawAngle: 0.45, chinProminence: 1.12, chinWidth: 0.84, cheekboneWidth: 0.94, browStrength: 0.95, browThickness: 0.95, eyeSpacing: 0.96, eyeTilt: -0.05, eyeSize: 0.96, noseLength: 1.14, noseWidth: 0.88, noseBridge: 1.25, lipThickness: 0.86, mouthWidth: 0.94, earSize: 1.02, asymmetry: 0.018, beardDensity: 0.65, skinWarmth: -0.08, hairlineDrop: -0.02 },
  },
  {
    name: "HAKIMI",
    num: 2,
    skin: 2,
    hair: 0,
    style: 1,
    beard: false,
    heightCm: 181,
    build: "lean",
    expression: "focused",
    eyeColor: 0,
    bootColor: 2,
    badgeColor: "#f4e81c",
    stats: { pace: 96, shoot: 78, pass: 84, dribble: 86, defend: 80, physical: 78 },
    faceScan: { faceWidth: 0.96, headHeight: 1.02, foreheadHeight: 0.98, jawWidth: 0.95, jawAngle: 0.72, chinProminence: 1.05, chinWidth: 0.92, cheekboneWidth: 1.04, browStrength: 1.05, browThickness: 1.18, eyeSpacing: 1.0, eyeTilt: 0.08, eyeSize: 1.02, noseLength: 1.0, noseWidth: 0.98, noseBridge: 1.05, lipThickness: 1.05, mouthWidth: 0.98, earSize: 0.95, asymmetry: -0.015, beardDensity: 0.3, skinWarmth: 0.14, hairlineDrop: 0.01 },
  },
  {
    name: "SALIBA",
    num: 2,
    skin: 4,
    hair: 0,
    style: 1,
    beard: true,
    heightCm: 192,
    build: "muscular",
    expression: "calm",
    eyeColor: 1,
    bootColor: 4,
    badgeColor: "#f4e81c",
    stats: { pace: 84, shoot: 54, pass: 76, dribble: 72, defend: 92, physical: 91 },
    faceScan: { faceWidth: 1.04, headHeight: 1.02, foreheadHeight: 1.02, jawWidth: 1.06, jawAngle: 0.65, chinProminence: 1.02, chinWidth: 1.08, cheekboneWidth: 1.06, browStrength: 1.0, browThickness: 1.08, eyeSpacing: 1.04, eyeTilt: 0.02, eyeSize: 1.02, noseLength: 0.94, noseWidth: 1.16, noseBridge: 0.92, lipThickness: 1.24, mouthWidth: 1.06, earSize: 0.98, asymmetry: 0.02, beardDensity: 0.75, skinWarmth: 0.08, hairlineDrop: 0.02 },
  },
  {
    name: "VAN DIJK",
    num: 4,
    skin: 3,
    hair: 0,
    style: 7,
    beard: true,
    heightCm: 195,
    build: "muscular",
    expression: "intense",
    eyeColor: 0,
    bootColor: 3,
    badgeColor: "#f4e81c",
    stats: { pace: 82, shoot: 65, pass: 78, dribble: 71, defend: 94, physical: 94 },
    faceScan: { faceWidth: 1.08, headHeight: 1.04, foreheadHeight: 1.05, jawWidth: 1.14, jawAngle: 0.85, chinProminence: 1.14, chinWidth: 1.16, cheekboneWidth: 1.08, browStrength: 1.22, browThickness: 1.15, eyeSpacing: 1.02, eyeTilt: -0.02, eyeSize: 0.96, noseLength: 1.0, noseWidth: 1.12, noseBridge: 1.0, lipThickness: 1.1, mouthWidth: 1.05, earSize: 1.0, asymmetry: -0.016, beardDensity: 1.15, skinWarmth: 0.1, hairlineDrop: -0.01 },
  },
  {
    name: "N. MENDES",
    num: 25,
    skin: 3,
    hair: 0,
    style: 1,
    beard: false,
    heightCm: 180,
    build: "lean",
    expression: "focused",
    eyeColor: 1,
    bootColor: 1,
    badgeColor: "#f4e81c",
    stats: { pace: 93, shoot: 69, pass: 80, dribble: 85, defend: 79, physical: 76 },
    faceScan: { faceWidth: 0.95, headHeight: 0.99, foreheadHeight: 0.96, jawWidth: 0.94, jawAngle: 0.58, chinProminence: 0.98, chinWidth: 0.94, cheekboneWidth: 1.02, browStrength: 0.96, browThickness: 1.02, eyeSpacing: 1.02, eyeTilt: 0.04, eyeSize: 1.04, noseLength: 0.96, noseWidth: 1.08, noseBridge: 0.9, lipThickness: 1.15, mouthWidth: 1.02, earSize: 0.92, asymmetry: 0.014, beardDensity: 0.0, skinWarmth: 0.12, hairlineDrop: 0.02 },
  },
  {
    name: "LAMINE YAMAL",
    num: 19,
    skin: 2,
    hair: 0,
    style: 2,
    beard: false,
    heightCm: 180,
    build: "lean",
    expression: "confident",
    eyeColor: 0,
    bootColor: 0,
    badgeColor: "#ff2c92",
    stats: { pace: 92, shoot: 82, pass: 88, dribble: 94, defend: 48, physical: 66 },
    faceScan: { faceWidth: 0.94, headHeight: 0.96, foreheadHeight: 0.94, jawWidth: 0.89, jawAngle: 0.35, chinProminence: 0.92, chinWidth: 0.88, cheekboneWidth: 1.0, browStrength: 0.88, browThickness: 1.08, eyeSpacing: 1.05, eyeTilt: 0.1, eyeSize: 1.1, noseLength: 0.92, noseWidth: 1.06, noseBridge: 0.88, lipThickness: 1.18, mouthWidth: 1.04, earSize: 0.96, asymmetry: -0.012, beardDensity: 0.0, skinWarmth: 0.18, hairlineDrop: 0.03 },
  },
  {
    name: "BELLINGHAM",
    num: 5,
    skin: 2,
    hair: 0,
    style: 1,
    beard: false,
    heightCm: 186,
    build: "athletic",
    expression: "intense",
    eyeColor: 0,
    bootColor: 3,
    badgeColor: "#f4e81c",
    stats: { pace: 85, shoot: 88, pass: 87, dribble: 90, defend: 82, physical: 87 },
    faceScan: { faceWidth: 0.99, headHeight: 1.02, foreheadHeight: 1.0, jawWidth: 1.02, jawAngle: 0.78, chinProminence: 1.08, chinWidth: 1.0, cheekboneWidth: 1.07, browStrength: 1.14, browThickness: 1.18, eyeSpacing: 1.0, eyeTilt: 0.06, eyeSize: 1.0, noseLength: 0.98, noseWidth: 1.06, noseBridge: 1.02, lipThickness: 1.16, mouthWidth: 1.02, earSize: 0.96, asymmetry: 0.017, beardDensity: 0.18, skinWarmth: 0.14, hairlineDrop: 0.01 },
  },
  {
    name: "RODRI",
    num: 16,
    skin: 0,
    hair: 1,
    style: 0,
    beard: true,
    heightCm: 190,
    build: "muscular",
    expression: "calm",
    eyeColor: 2,
    bootColor: 4,
    badgeColor: "#f4e81c",
    stats: { pace: 72, shoot: 79, pass: 92, dribble: 84, defend: 90, physical: 89 },
    faceScan: { faceWidth: 1.0, headHeight: 1.04, foreheadHeight: 1.04, jawWidth: 1.04, jawAngle: 0.68, chinProminence: 1.06, chinWidth: 1.04, cheekboneWidth: 0.98, browStrength: 1.08, browThickness: 1.1, eyeSpacing: 0.98, eyeTilt: -0.02, eyeSize: 0.98, noseLength: 1.04, noseWidth: 0.96, noseBridge: 1.14, lipThickness: 0.92, mouthWidth: 0.96, earSize: 1.0, asymmetry: -0.014, beardDensity: 0.92, skinWarmth: 0.02, hairlineDrop: 0.0 },
  },
  {
    name: "VINÍCIUS JR",
    num: 7,
    skin: 4,
    hair: 0,
    style: 6,
    beard: false,
    heightCm: 176,
    build: "athletic",
    expression: "confident",
    eyeColor: 0,
    bootColor: 0,
    badgeColor: "#f4e81c",
    stats: { pace: 96, shoot: 86, pass: 82, dribble: 94, defend: 45, physical: 74 },
    faceScan: { faceWidth: 1.01, headHeight: 0.98, foreheadHeight: 0.97, jawWidth: 0.96, jawAngle: 0.48, chinProminence: 0.98, chinWidth: 0.95, cheekboneWidth: 1.08, browStrength: 0.96, browThickness: 1.04, eyeSpacing: 1.06, eyeTilt: 0.05, eyeSize: 1.08, noseLength: 0.92, noseWidth: 1.2, noseBridge: 0.85, lipThickness: 1.26, mouthWidth: 1.1, earSize: 0.94, asymmetry: 0.019, beardDensity: 0.12, skinWarmth: 0.15, hairlineDrop: 0.02 },
  },
  {
    name: "MBAPPÉ",
    num: 9,
    skin: 3,
    hair: 0,
    style: 1,
    beard: false,
    heightCm: 178,
    build: "athletic",
    expression: "focused",
    eyeColor: 0,
    bootColor: 2,
    badgeColor: "#f4e81c",
    stats: { pace: 98, shoot: 92, pass: 82, dribble: 93, defend: 44, physical: 80 },
    faceScan: { faceWidth: 1.05, headHeight: 0.97, foreheadHeight: 1.04, jawWidth: 0.96, jawAngle: 0.42, chinProminence: 0.95, chinWidth: 0.94, cheekboneWidth: 1.12, browStrength: 1.02, browThickness: 1.12, eyeSpacing: 1.04, eyeTilt: 0.04, eyeSize: 1.04, noseLength: 0.93, noseWidth: 1.18, noseBridge: 0.92, lipThickness: 1.2, mouthWidth: 1.08, earSize: 0.92, asymmetry: -0.022, beardDensity: 0.18, skinWarmth: 0.16, hairlineDrop: 0.03 },
  },
  {
    name: "RONALDO",
    num: 7,
    skin: 1,
    hair: 0,
    style: 6,
    beard: false,
    heightCm: 187,
    build: "muscular",
    expression: "intense",
    eyeColor: 0,
    bootColor: 1,
    badgeColor: "#ffd23f",
    stats: { pace: 87, shoot: 95, pass: 80, dribble: 87, defend: 42, physical: 88 },
    faceScan: { faceWidth: 0.95, headHeight: 1.06, foreheadHeight: 0.96, jawWidth: 1.06, jawAngle: 0.96, chinProminence: 1.26, chinWidth: 1.04, cheekboneWidth: 1.12, browStrength: 1.32, browThickness: 1.22, eyeSpacing: 0.96, eyeTilt: 0.12, eyeSize: 0.92, noseLength: 1.08, noseWidth: 0.92, noseBridge: 1.28, lipThickness: 0.94, mouthWidth: 1.0, earSize: 0.96, asymmetry: 0.021, beardDensity: 0.22, skinWarmth: 0.2, hairlineDrop: 0.02 },
  },
];

export const EF2027_SQUAD_AWAY: EfootballPlayerSpec[] = [
  {
    name: "DONNARUMMA",
    num: 99,
    skin: 1,
    hair: 0,
    style: 0,
    beard: true,
    heightCm: 196,
    build: "muscular",
    expression: "intense",
    eyeColor: 0,
    bootColor: 4,
    badgeColor: "#2b3644",
    stats: { pace: 62, shoot: 44, pass: 68, dribble: 56, defend: 81, physical: 90 },
    faceScan: { faceWidth: 1.06, headHeight: 1.03, foreheadHeight: 1.02, jawWidth: 1.12, jawAngle: 0.72, chinProminence: 1.12, chinWidth: 1.14, cheekboneWidth: 1.04, browStrength: 1.18, browThickness: 1.26, eyeSpacing: 1.0, eyeTilt: -0.04, eyeSize: 0.98, noseLength: 1.08, noseWidth: 1.06, noseBridge: 1.18, lipThickness: 1.02, mouthWidth: 1.04, earSize: 1.05, asymmetry: -0.018, beardDensity: 0.95, skinWarmth: 0.08, hairlineDrop: 0.0 },
  },
  {
    name: "TRENT",
    num: 66,
    skin: 2,
    hair: 0,
    style: 2,
    beard: false,
    heightCm: 180,
    build: "athletic",
    expression: "calm",
    eyeColor: 0,
    bootColor: 3,
    badgeColor: "#2b3644",
    stats: { pace: 80, shoot: 78, pass: 94, dribble: 82, defend: 76, physical: 74 },
    faceScan: { faceWidth: 0.96, headHeight: 1.02, foreheadHeight: 1.02, jawWidth: 0.96, jawAngle: 0.62, chinProminence: 1.04, chinWidth: 0.96, cheekboneWidth: 1.0, browStrength: 0.95, browThickness: 1.04, eyeSpacing: 1.02, eyeTilt: 0.02, eyeSize: 1.02, noseLength: 0.98, noseWidth: 1.02, noseBridge: 1.0, lipThickness: 1.12, mouthWidth: 1.0, earSize: 0.98, asymmetry: 0.015, beardDensity: 0.2, skinWarmth: 0.12, hairlineDrop: 0.02 },
  },
  {
    name: "RÜDIGER",
    num: 22,
    skin: 4,
    hair: 0,
    style: 1,
    beard: true,
    heightCm: 190,
    build: "muscular",
    expression: "intense",
    eyeColor: 1,
    bootColor: 0,
    badgeColor: "#2b3644",
    stats: { pace: 86, shoot: 58, pass: 72, dribble: 68, defend: 90, physical: 93 },
    faceScan: { faceWidth: 1.02, headHeight: 1.06, foreheadHeight: 1.06, jawWidth: 1.08, jawAngle: 0.82, chinProminence: 1.12, chinWidth: 1.06, cheekboneWidth: 1.05, browStrength: 1.28, browThickness: 1.18, eyeSpacing: 1.04, eyeTilt: -0.04, eyeSize: 1.04, noseLength: 1.04, noseWidth: 1.18, noseBridge: 0.96, lipThickness: 1.2, mouthWidth: 1.08, earSize: 0.94, asymmetry: -0.021, beardDensity: 0.82, skinWarmth: 0.06, hairlineDrop: -0.02 },
  },
  {
    name: "CUBARSÍ",
    num: 2,
    skin: 0,
    hair: 1,
    style: 0,
    beard: false,
    heightCm: 184,
    build: "lean",
    expression: "calm",
    eyeColor: 2,
    bootColor: 4,
    badgeColor: "#2b3644",
    stats: { pace: 78, shoot: 52, pass: 84, dribble: 75, defend: 86, physical: 79 },
    faceScan: { faceWidth: 0.94, headHeight: 1.0, foreheadHeight: 0.98, jawWidth: 0.92, jawAngle: 0.45, chinProminence: 0.96, chinWidth: 0.9, cheekboneWidth: 0.96, browStrength: 0.92, browThickness: 1.0, eyeSpacing: 0.99, eyeTilt: 0.03, eyeSize: 1.06, noseLength: 0.98, noseWidth: 0.92, noseBridge: 1.06, lipThickness: 0.92, mouthWidth: 0.94, earSize: 0.98, asymmetry: 0.011, beardDensity: 0.0, freckles: 0.25, skinWarmth: 0.04, hairlineDrop: 0.02 },
  },
  {
    name: "DAVIES",
    num: 19,
    skin: 4,
    hair: 0,
    style: 1,
    beard: false,
    heightCm: 183,
    build: "athletic",
    expression: "focused",
    eyeColor: 1,
    bootColor: 1,
    badgeColor: "#2b3644",
    stats: { pace: 97, shoot: 72, pass: 79, dribble: 87, defend: 80, physical: 82 },
    faceScan: { faceWidth: 1.02, headHeight: 1.0, foreheadHeight: 0.98, jawWidth: 1.02, jawAngle: 0.65, chinProminence: 1.02, chinWidth: 1.02, cheekboneWidth: 1.06, browStrength: 1.05, browThickness: 1.08, eyeSpacing: 1.04, eyeTilt: 0.05, eyeSize: 1.04, noseLength: 0.94, noseWidth: 1.18, noseBridge: 0.9, lipThickness: 1.24, mouthWidth: 1.08, earSize: 0.94, asymmetry: 0.016, beardDensity: 0.08, skinWarmth: 0.1, hairlineDrop: 0.02 },
  },
  {
    name: "M. SALAH",
    num: 11,
    skin: 2,
    hair: 0,
    style: 2,
    beard: true,
    heightCm: 175,
    build: "athletic",
    expression: "confident",
    eyeColor: 0,
    bootColor: 1,
    badgeColor: "#2b3644",
    stats: { pace: 92, shoot: 91, pass: 84, dribble: 91, defend: 48, physical: 78 },
    faceScan: { faceWidth: 0.93, headHeight: 1.02, foreheadHeight: 0.96, jawWidth: 0.9, jawAngle: 0.56, chinProminence: 1.08, chinWidth: 0.86, cheekboneWidth: 1.0, browStrength: 1.12, browThickness: 1.32, eyeSpacing: 0.98, eyeTilt: 0.02, eyeSize: 1.04, noseLength: 1.06, noseWidth: 1.02, noseBridge: 1.18, lipThickness: 1.04, mouthWidth: 1.02, earSize: 0.96, asymmetry: -0.017, beardDensity: 1.35, skinWarmth: 0.18, hairlineDrop: 0.04 },
  },
  {
    name: "PEDRI",
    num: 8,
    skin: 0,
    hair: 1,
    style: 0,
    beard: false,
    heightCm: 174,
    build: "lean",
    expression: "calm",
    eyeColor: 2,
    bootColor: 3,
    badgeColor: "#2b3644",
    stats: { pace: 81, shoot: 76, pass: 92, dribble: 93, defend: 68, physical: 68 },
    faceScan: { faceWidth: 0.93, headHeight: 0.98, foreheadHeight: 0.95, jawWidth: 0.88, jawAngle: 0.38, chinProminence: 0.94, chinWidth: 0.86, cheekboneWidth: 0.96, browStrength: 0.9, browThickness: 1.08, eyeSpacing: 1.01, eyeTilt: 0.02, eyeSize: 1.08, noseLength: 0.96, noseWidth: 0.9, noseBridge: 1.04, lipThickness: 0.94, mouthWidth: 0.92, earSize: 0.98, asymmetry: 0.013, beardDensity: 0.0, skinWarmth: 0.06, hairlineDrop: 0.02 },
  },
  {
    name: "WIRTZ",
    num: 10,
    skin: 0,
    hair: 2,
    style: 8,
    beard: false,
    heightCm: 177,
    build: "lean",
    expression: "focused",
    eyeColor: 3,
    bootColor: 0,
    badgeColor: "#2b3644",
    stats: { pace: 84, shoot: 83, pass: 89, dribble: 91, defend: 56, physical: 70 },
    faceScan: { faceWidth: 0.94, headHeight: 1.01, foreheadHeight: 1.02, jawWidth: 0.91, jawAngle: 0.54, chinProminence: 1.0, chinWidth: 0.9, cheekboneWidth: 0.97, browStrength: 0.98, browThickness: 0.96, eyeSpacing: 0.99, eyeTilt: 0.04, eyeSize: 1.02, noseLength: 1.02, noseWidth: 0.9, noseBridge: 1.12, lipThickness: 0.88, mouthWidth: 0.95, earSize: 0.96, asymmetry: -0.013, beardDensity: 0.0, freckles: 0.18, skinWarmth: -0.04, hairlineDrop: 0.01 },
  },
  {
    name: "SAKA",
    num: 7,
    skin: 4,
    hair: 0,
    style: 1,
    beard: false,
    heightCm: 178,
    build: "athletic",
    expression: "confident",
    eyeColor: 0,
    bootColor: 2,
    badgeColor: "#2b3644",
    stats: { pace: 89, shoot: 85, pass: 85, dribble: 90, defend: 65, physical: 76 },
    faceScan: { faceWidth: 0.99, headHeight: 0.97, foreheadHeight: 0.96, jawWidth: 0.98, jawAngle: 0.44, chinProminence: 0.96, chinWidth: 0.98, cheekboneWidth: 1.08, browStrength: 0.9, browThickness: 1.05, eyeSpacing: 1.04, eyeTilt: 0.06, eyeSize: 1.08, noseLength: 0.92, noseWidth: 1.15, noseBridge: 0.88, lipThickness: 1.22, mouthWidth: 1.08, earSize: 0.95, asymmetry: 0.015, beardDensity: 0.0, skinWarmth: 0.14, hairlineDrop: 0.02 },
  },
  {
    name: "HAALAND",
    num: 9,
    skin: 0,
    hair: 3,
    style: 7,
    beard: false,
    heightCm: 195,
    build: "muscular",
    expression: "intense",
    eyeColor: 3,
    bootColor: 0,
    badgeColor: "#2b3644",
    stats: { pace: 91, shoot: 96, pass: 72, dribble: 80, defend: 48, physical: 96 },
    faceScan: { faceWidth: 1.08, headHeight: 1.05, foreheadHeight: 1.06, jawWidth: 1.16, jawAngle: 0.92, chinProminence: 1.18, chinWidth: 1.18, cheekboneWidth: 1.1, browStrength: 1.45, browThickness: 0.92, eyeSpacing: 0.94, eyeTilt: -0.08, eyeSize: 0.88, noseLength: 1.02, noseWidth: 1.08, noseBridge: 1.12, lipThickness: 1.08, mouthWidth: 1.06, earSize: 1.06, asymmetry: -0.024, beardDensity: 0.0, freckles: 0.12, skinWarmth: -0.1, hairlineDrop: -0.03 },
  },
  {
    name: "MESSI",
    num: 10,
    skin: 1,
    hair: 1,
    style: 0,
    beard: true,
    heightCm: 170,
    build: "lean",
    expression: "calm",
    eyeColor: 0,
    bootColor: 3,
    badgeColor: "#ffd23f",
    stats: { pace: 83, shoot: 94, pass: 96, dribble: 97, defend: 42, physical: 68 },
    faceScan: { faceWidth: 0.98, headHeight: 0.96, foreheadHeight: 0.98, jawWidth: 0.96, jawAngle: 0.42, chinProminence: 0.96, chinWidth: 0.94, cheekboneWidth: 1.04, browStrength: 1.02, browThickness: 1.16, eyeSpacing: 1.0, eyeTilt: -0.04, eyeSize: 1.02, noseLength: 0.98, noseWidth: 0.98, noseBridge: 1.1, lipThickness: 0.94, mouthWidth: 0.96, earSize: 1.02, asymmetry: 0.016, beardDensity: 1.25, skinWarmth: 0.16, hairlineDrop: 0.01 },
  },
];

export const EF2027_HEROES: Array<{ team: 0 | 1; spec: EfootballPlayerSpec }> = [
  { team: 0, spec: EF2027_SQUAD_HOME[10] }, // RONALDO #7
  { team: 0, spec: EF2027_SQUAD_HOME[9] },  // MBAPPÉ #9
  { team: 0, spec: EF2027_SQUAD_HOME[5] },  // LAMINE YAMAL #19
  { team: 1, spec: EF2027_SQUAD_AWAY[9] },  // HAALAND #9
];

