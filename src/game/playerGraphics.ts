import * as THREE from "three";
import { FaceScanProfile } from "./efootballSquads";

export type BeardStyle = "none" | "stubble" | "full" | "goatee";
export type PlayerExpression = "focused" | "intense" | "calm" | "confident";

export interface PlayerAppearanceOptions {
  skinHex: number;
  hairHex: number;
  eyeHex: number;
  beardStyle: BeardStyle;
  expression?: PlayerExpression;
  faceScan?: FaceScanProfile;
  seed: number;
  style: number; // 0..8
}

function clamp(v: number, min = 0, max = 255): number {
  return v < min ? min : v > max ? max : v;
}

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function shadeRgb(rgb: [number, number, number], mul: number, addR = 0, addG = 0, addB = 0): string {
  const r = clamp(Math.round(rgb[0] * mul + addR));
  const g = clamp(Math.round(rgb[1] * mul + addG));
  const b = clamp(Math.round(rgb[2] * mul + addB));
  return `rgb(${r},${g},${b})`;
}

function rgbaRgb(rgb: [number, number, number], mul: number, a: number, addR = 0, addG = 0, addB = 0): string {
  const r = clamp(Math.round(rgb[0] * mul + addR));
  const g = clamp(Math.round(rgb[1] * mul + addG));
  const b = clamp(Math.round(rgb[2] * mul + addB));
  return `rgba(${r},${g},${b},${a})`;
}

function seededRand(seed: number) {
  let s = (Math.abs(seed) * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * Generates a 512x512 photorealistic PES-style equirectangular head/face texture.
 * Designed for SphereGeometry created with phiStart = -Math.PI / 2 so that:
 *   u = 0.5 (x = 256) sits dead-center on +Z (front face),
 *   x < 256 is viewer's left (-X), x > 256 is viewer's right (+X).
 */
export function createPlayerFaceTexture(
  opts: PlayerAppearanceOptions,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = document.createElement("canvas");
  // Render at high-resolution 1024x1024 using 2x coordinate transform for ultra-crisp pores & hairlines
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  const rand = seededRand(opts.seed * 37 + opts.style * 13 + 7);
  const fs = opts.faceScan;

  const skin = hexToRgb(opts.skinHex);
  const hair = hexToRgb(opts.hairHex);
  const iris = hexToRgb(opts.eyeHex);
  const expr: PlayerExpression = opts.expression ?? "focused";
  const warmth = fs?.skinWarmth ?? 0;
  const cx = W * 0.5; // 256

  // 1. Base skin tone + natural directional vertical shading
  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0.0, shadeRgb(skin, 0.88));
  baseGrad.addColorStop(0.28, shadeRgb(skin, 1.04, 5, 2, 0));
  baseGrad.addColorStop(0.55, shadeRgb(skin, 1.0));
  baseGrad.addColorStop(0.82, shadeRgb(skin, 0.9));
  baseGrad.addColorStop(1.0, shadeRgb(skin, 0.72, 0, -4, -6));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient side darkening around temples/cheeks/ears for sculpted 3D depth
  const sideGrad = ctx.createLinearGradient(0, 0, W, 0);
  sideGrad.addColorStop(0.0, rgbaRgb(skin, 0.55, 0.52));
  sideGrad.addColorStop(0.28, rgbaRgb(skin, 0.78, 0.28));
  sideGrad.addColorStop(0.42, "rgba(0,0,0,0)");
  sideGrad.addColorStop(0.58, "rgba(0,0,0,0)");
  sideGrad.addColorStop(0.72, rgbaRgb(skin, 0.78, 0.28));
  sideGrad.addColorStop(1.0, rgbaRgb(skin, 0.55, 0.52));
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, W, H);

  // Soft back-of-head & crown hairline base (so rear angles show seamless fade/hair)
  const hairCrown = ctx.createLinearGradient(0, 0, 0, H * 0.34);
  hairCrown.addColorStop(0.0, shadeRgb(hair, 0.78));
  hairCrown.addColorStop(0.58, shadeRgb(hair, 0.92));
  hairCrown.addColorStop(0.85, rgbaRgb(hair, 0.9, 0.45));
  hairCrown.addColorStop(1.0, rgbaRgb(hair, 0.9, 0.0));
  ctx.fillStyle = hairCrown;
  ctx.fillRect(0, 0, W, H * 0.35);

  // Back of skull tapered hair coverage (u < 0.24 and u > 0.76)
  for (const [startX, endX] of [
    [0, 145],
    [367, 512],
  ] as Array<[number, number]>) {
    const backHair = ctx.createLinearGradient(0, 0, 0, H * 0.86);
    backHair.addColorStop(0.0, shadeRgb(hair, 0.72));
    backHair.addColorStop(0.55, shadeRgb(hair, 0.88));
    backHair.addColorStop(0.78, rgbaRgb(hair, 0.92, 0.35));
    backHair.addColorStop(1.0, rgbaRgb(hair, 0.92, 0.0));
    ctx.fillStyle = backHair;
    ctx.fillRect(startX, 0, endX - startX, H * 0.88);
  }

  // Soft front hairline feather dipping slightly at forehead center
  const fLine = ctx.createRadialGradient(cx, H * 0.26, 22, cx, H * 0.27, 94);
  fLine.addColorStop(0.0, rgbaRgb(skin, 1.03, 1.0, 6, 3, 0));
  fLine.addColorStop(0.68, rgbaRgb(skin, 1.0, 0.96));
  fLine.addColorStop(1.0, rgbaRgb(skin, 1.0, 0.0));
  ctx.fillStyle = fLine;
  ctx.fillRect(cx - 102, H * 0.17, 204, H * 0.22);

  // Individual micro-hairline strands framing the forehead & temples
  ctx.save();
  for (let i = 0; i < 160; i++) {
    const t = i / 159;
    const x = cx - 96 + t * 192;
    const edgeDist = Math.abs(t - 0.5) * 2;
    const yBase = H * (0.21 + edgeDist * edgeDist * 0.085);
    const len = 8 + rand() * 14;
    ctx.strokeStyle = rgbaRgb(hair, 0.7 + rand() * 0.35, 0.32 + rand() * 0.35);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, yBase - 8);
    ctx.lineTo(x + (t - 0.5) * 6, yBase + len);
    ctx.stroke();
  }
  ctx.restore();

  // Tapered sideburns blending down cheeks (authentic PES fade look)
  for (const s of [-1, 1]) {
    const sbGrad = ctx.createLinearGradient(0, H * 0.32, 0, H * 0.62);
    sbGrad.addColorStop(0.0, rgbaRgb(hair, 0.85, 0.68));
    sbGrad.addColorStop(0.65, rgbaRgb(hair, 0.92, 0.32));
    sbGrad.addColorStop(1.0, rgbaRgb(hair, 0.95, 0.0));
    ctx.fillStyle = sbGrad;
    ctx.beginPath();
    ctx.moveTo(cx + s * 86, H * 0.29);
    ctx.lineTo(cx + s * 114, H * 0.29);
    ctx.lineTo(cx + s * 104, H * 0.62);
    ctx.lineTo(cx + s * 84, H * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Sculpted Facial Planes (forehead light, cheekbones, rosy warmth, hollows)
  const foreLight = ctx.createRadialGradient(cx, H * 0.34, 6, cx, H * 0.34, 58);
  foreLight.addColorStop(0, "rgba(255,244,230,0.28)");
  foreLight.addColorStop(1, "rgba(255,244,230,0)");
  ctx.fillStyle = foreLight;
  ctx.fillRect(cx - 70, H * 0.24, 140, H * 0.18);

  // Cheek warmth & contoured cheekbones
  for (const s of [-1, 1]) {
    const cheek = ctx.createRadialGradient(cx + s * 44, H * 0.55, 4, cx + s * 44, H * 0.55, 34);
    cheek.addColorStop(0, rgbaRgb(skin, 1.0, 0.26, 36, -6, -8));
    cheek.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cheek;
    ctx.fillRect(cx + s * 44 - 38, H * 0.48, 76, 76);

    const cheekHi = ctx.createRadialGradient(cx + s * 42, H * 0.525, 2, cx + s * 42, H * 0.525, 20);
    cheekHi.addColorStop(0, "rgba(255,246,236,0.22)");
    cheekHi.addColorStop(1, "rgba(255,246,236,0)");
    ctx.fillStyle = cheekHi;
    ctx.fillRect(cx + s * 42 - 22, H * 0.48, 44, 44);

    // Subtle lower-cheek contour shadow for sharp athletic jawline
    const hollow = ctx.createRadialGradient(cx + s * 56, H * 0.65, 4, cx + s * 56, H * 0.65, 30);
    hollow.addColorStop(0, rgbaRgb(skin, 0.52, 0.25));
    hollow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hollow;
    ctx.fillRect(cx + s * 56 - 32, H * 0.58, 64, 68);

    // Nasolabial smile/expression fold lines
    ctx.strokeStyle = rgbaRgb(skin, 0.5, 0.28);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + s * 17, H * 0.58);
    ctx.quadraticCurveTo(cx + s * 32, H * 0.625, cx + s * 31, H * 0.695);
    ctx.stroke();
  }

  // High-resolution scanned skin pore & subsurface warmth micro-texture + optional freckles
  for (let i = 0; i < 4200; i++) {
    const px = cx - 102 + rand() * 204;
    const py = H * 0.24 + rand() * (H * 0.6);
    const bright = rand() > 0.52;
    ctx.fillStyle = bright
      ? "rgba(255,248,236,0.038)"
      : rgbaRgb(skin, 0.5, 0.052);
    ctx.fillRect(px, py, 0.9, 0.9);
  }
  // Subsurface scattering warmth pools (vascular thin-skin redness on nose bridge, cheeks, temples)
  const sssAlpha = Math.max(0.08, Math.min(0.28, 0.16 + warmth * 0.35));
  const noseSSS = ctx.createRadialGradient(cx, H * 0.58, 3, cx, H * 0.58, 28);
  noseSSS.addColorStop(0, `rgba(218,78,66,${sssAlpha.toFixed(3)})`);
  noseSSS.addColorStop(1, "rgba(218,78,66,0)");
  ctx.fillStyle = noseSSS;
  ctx.fillRect(cx - 32, H * 0.52, 64, 52);

  if (fs?.freckles && fs.freckles > 0) {
    const fCount = Math.round(fs.freckles * 68);
    for (let i = 0; i < fCount; i++) {
      const fx = cx + (rand() - 0.5) * 116;
      const fy = H * 0.5 + (rand() - 0.3) * 34;
      ctx.fillStyle = rgbaRgb(skin, 0.56, 0.22 + rand() * 0.22, 16, -6, -12);
      ctx.beginPath();
      ctx.arc(fx, fy, 0.7 + rand() * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Eye Sockets, Eyelids, Detailed Iris & Natural Arched Eyebrows (profile-driven spacing & tilt)
  const eyeY = H * 0.468;
  const eyeOffX = 33.5 * (fs?.eyeSpacing ?? 1.0);
  const eyeScale = fs?.eyeSize ?? 1.0;
  const browMul = fs?.browThickness ?? 1.0;
  const tiltShift = (fs?.eyeTilt ?? 0) * 16;

  for (const s of [-1, 1]) {
    const ex = cx + s * eyeOffX;

    // Deep orbital socket shadow
    const sock = ctx.createRadialGradient(ex, eyeY - 4, 4, ex, eyeY - 2, 26);
    sock.addColorStop(0, rgbaRgb(skin, 0.54, 0.48, -6, -10, -10));
    sock.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sock;
    ctx.fillRect(ex - 28, eyeY - 28, 56, 52);

    // Subtle under-eye bag/shadow
    const under = ctx.createRadialGradient(ex, eyeY + 11, 2, ex, eyeY + 11, 18);
    under.addColorStop(0, rgbaRgb(skin, 0.66, 0.28, 10, -4, 0));
    under.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = under;
    ctx.fillRect(ex - 20, eyeY + 2, 40, 22);

    // Almond sclera shape (clipped for clean iris rendering)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - s * 16.5, eyeY + 1.2);
    ctx.quadraticCurveTo(ex, eyeY - 10.5, ex + s * 16.5, eyeY - 0.5);
    ctx.quadraticCurveTo(ex, eyeY + 7.8, ex - s * 16.5, eyeY + 1.2);
    ctx.closePath();

    const scleraGrad = ctx.createLinearGradient(0, eyeY - 8, 0, eyeY + 7);
    scleraGrad.addColorStop(0, "#cfd3d9");
    scleraGrad.addColorStop(0.32, "#f3f4f6");
    scleraGrad.addColorStop(0.85, "#eaedf0");
    scleraGrad.addColorStop(1, "#c8ccd2");
    ctx.fillStyle = scleraGrad;
    ctx.fill();
    ctx.clip();

    // Inner tear-duct pink tint
    const duct = ctx.createRadialGradient(ex - s * 15, eyeY + 1, 1, ex - s * 15, eyeY + 1, 7);
    duct.addColorStop(0, "rgba(195,95,98,0.68)");
    duct.addColorStop(1, "rgba(195,95,98,0)");
    ctx.fillStyle = duct;
    ctx.fillRect(ex - s * 15 - 8, eyeY - 6, 16, 14);

    // Detailed iris with radial texture & limbal ring
    const ir = 6.9;
    const irisGrad = ctx.createRadialGradient(ex, eyeY - 0.8, 1.4, ex, eyeY - 0.8, ir);
    irisGrad.addColorStop(0.0, "#09090b");
    irisGrad.addColorStop(0.38, shadeRgb(iris, 1.28));
    irisGrad.addColorStop(0.76, shadeRgb(iris, 0.86));
    irisGrad.addColorStop(1.0, "#101216");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, eyeY - 0.8, ir, 0, Math.PI * 2);
    ctx.fill();

    // Fine iris radial flecks
    for (let f = 0; f < 16; f++) {
      const ang = (f / 16) * Math.PI * 2;
      ctx.strokeStyle = rgbaRgb(iris, 1.45, 0.35);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * 2.5, eyeY - 0.8 + Math.sin(ang) * 2.5);
      ctx.lineTo(ex + Math.cos(ang) * 5.6, eyeY - 0.8 + Math.sin(ang) * 5.6);
      ctx.stroke();
    }

    // Crisp pupil
    ctx.fillStyle = "#040507";
    ctx.beginPath();
    ctx.arc(ex, eyeY - 0.8, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Dual studio catchlights (authentic PES eye sparkle)
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.arc(ex - 2.1, eyeY - 2.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(ex + 2.0, eyeY + 1.1, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash shadow cast onto sclera
    const lashShade = ctx.createLinearGradient(0, eyeY - 9, 0, eyeY - 2);
    lashShade.addColorStop(0, "rgba(10,12,18,0.65)");
    lashShade.addColorStop(1, "rgba(10,12,18,0)");
    ctx.fillStyle = lashShade;
    ctx.fillRect(ex - 18, eyeY - 10, 36, 9);
    ctx.restore();

    // Upper eyelid lash line & soft double-eyelid crease
    ctx.strokeStyle = "rgba(14,12,12,0.92)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ex - s * 16.5, eyeY + 1.2);
    ctx.quadraticCurveTo(ex, eyeY - 10.6, ex + s * 17.2, eyeY - 0.4);
    ctx.stroke();

    ctx.strokeStyle = rgbaRgb(skin, 0.45, 0.62);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - s * 13.5, eyeY - 6.8);
    ctx.quadraticCurveTo(ex, eyeY - 14.5, ex + s * 15, eyeY - 5.5);
    ctx.stroke();

    // Lower lid soft border
    ctx.strokeStyle = rgbaRgb(skin, 0.56, 0.42);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ex - s * 14, eyeY + 2.4);
    ctx.quadraticCurveTo(ex, eyeY + 8.6, ex + s * 14, eyeY + 1.4);
    ctx.stroke();

    // Expression-driven eye aperture & eyebrows (scaled by player's scanned browThickness & eyeTilt)
    const browLift = expr === "calm" ? 1.8 : expr === "confident" ? 1.2 : expr === "intense" ? -1.4 : 0;
    const furrowStrength = expr === "intense" ? 4.4 : expr === "calm" ? 0.9 : expr === "confident" ? 1.7 : 2.8;
    const archAmp = expr === "confident" ? 4.6 : expr === "calm" ? 2.8 : expr === "intense" ? 3.2 : 3.8;
    const browColor = shadeRgb(hair, 0.62);
    const browHairs = Math.round(46 * browMul);
    for (let b = 0; b < browHairs; b++) {
      const t = b / Math.max(1, browHairs - 1);
      const bx = ex - s * 19 * eyeScale + s * t * 39 * eyeScale;
      const arch = Math.sin(t * Math.PI * 0.92) * archAmp;
      const furrowDip = (1 - t) * furrowStrength - t * tiltShift * 0.35;
      const by = eyeY - 14.5 - browLift - arch + furrowDip + (rand() - 0.5) * 3.2 * browMul;
      const hLen = (6.2 + (1 - t * 0.4) * 4.5) * browMul;
      ctx.strokeStyle = browColor;
      ctx.globalAlpha = 0.64 + rand() * 0.32;
      ctx.lineWidth = (expr === "intense" ? 2.1 : 1.8) * Math.min(1.25, browMul);
      ctx.beginPath();
      ctx.moveTo(bx, by + hLen * 0.42);
      ctx.lineTo(bx + s * (2.6 + t * 3.0), by - hLen * 0.48);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Glabella brow-furrow crease scaled to expression intensity
  const glabAlpha = expr === "intense" ? 0.62 : expr === "calm" ? 0.16 : expr === "confident" ? 0.24 : 0.42;
  const glab = ctx.createRadialGradient(cx, eyeY - 16, 2, cx, eyeY - 15, 16);
  glab.addColorStop(0, rgbaRgb(skin, 0.52, glabAlpha));
  glab.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glab;
  ctx.fillRect(cx - 18, eyeY - 32, 36, 32);
  for (const sx of [-3.5, 3.5]) {
    ctx.strokeStyle = rgbaRgb(skin, 0.46, glabAlpha * 0.68);
    ctx.lineWidth = expr === "intense" ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + sx, eyeY - 24);
    ctx.lineTo(cx + sx * 0.75, eyeY - 10);
    ctx.stroke();
  }

  // Subtle floodlit sweat-sheen specular highlights on temples & nose bridge
  for (const s of [-1, 1]) {
    const sheen = ctx.createRadialGradient(cx + s * 46, H * 0.49, 1, cx + s * 46, H * 0.49, 16);
    sheen.addColorStop(0, "rgba(255,250,240,0.16)");
    sheen.addColorStop(1, "rgba(255,250,240,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cx + s * 46 - 18, H * 0.49 - 18, 36, 36);
  }

  // 4. Sculpted Realistic Nose (shaded bridge, highlight ridge, tip, nostrils)
  const noseTopY = H * 0.46;
  const noseTipY = H * 0.592;
  for (const s of [-1, 1]) {
    const bridgeShade = ctx.createLinearGradient(cx + s * 20, 0, cx + s * 5, 0);
    bridgeShade.addColorStop(0, "rgba(0,0,0,0)");
    bridgeShade.addColorStop(0.65, rgbaRgb(skin, 0.56, 0.42));
    bridgeShade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bridgeShade;
    ctx.fillRect(s < 0 ? cx - 22 : cx + 3, noseTopY, 19, noseTipY - noseTopY + 8);
  }
  // Nose bridge highlight
  const bridgeHi = ctx.createLinearGradient(cx - 7, 0, cx + 7, 0);
  bridgeHi.addColorStop(0, "rgba(255,248,238,0)");
  bridgeHi.addColorStop(0.5, "rgba(255,248,238,0.34)");
  bridgeHi.addColorStop(1, "rgba(255,248,238,0)");
  ctx.fillStyle = bridgeHi;
  ctx.fillRect(cx - 7, noseTopY + 2, 14, noseTipY - noseTopY - 4);

  // Tip highlight & underside shadow
  const tipHi = ctx.createRadialGradient(cx, noseTipY - 4, 1, cx, noseTipY - 4, 12);
  tipHi.addColorStop(0, "rgba(255,246,234,0.38)");
  tipHi.addColorStop(1, "rgba(255,246,234,0)");
  ctx.fillStyle = tipHi;
  ctx.fillRect(cx - 14, noseTipY - 16, 28, 26);

  const tipShadow = ctx.createRadialGradient(cx, noseTipY + 8, 2, cx, noseTipY + 8, 20);
  tipShadow.addColorStop(0, rgbaRgb(skin, 0.45, 0.58));
  tipShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = tipShadow;
  ctx.fillRect(cx - 24, noseTipY - 2, 48, 26);

  // Flared nostrils
  for (const s of [-1, 1]) {
    ctx.fillStyle = "rgba(32,14,12,0.72)";
    ctx.beginPath();
    ctx.ellipse(cx + s * 10.5, noseTipY + 4.5, 5.2, 3.0, s * -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Outer nostril wing crease
    ctx.strokeStyle = rgbaRgb(skin, 0.48, 0.45);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + s * 11, noseTipY + 1, 8.2, s < 0 ? 1.8 : 0.2, s < 0 ? 3.1 : 1.3);
    ctx.stroke();
  }

  // Philtrum indentation above upper lip
  const phil = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
  phil.addColorStop(0, "rgba(0,0,0,0)");
  phil.addColorStop(0.5, rgbaRgb(skin, 0.58, 0.36));
  phil.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = phil;
  ctx.fillRect(cx - 8, noseTipY + 9, 16, H * 0.055);

  // 5. Realistic Contoured Lips (Cupid's bow, lip seam, soft lower-lip highlight)
  const mouthY = H * 0.684;
  const lipColorUpper = [
    clamp(skin[0] * 0.72 + 46),
    clamp(skin[1] * 0.52 + 24),
    clamp(skin[2] * 0.52 + 26),
  ] as [number, number, number];
  const lipColorLower = [
    clamp(skin[0] * 0.78 + 56),
    clamp(skin[1] * 0.56 + 28),
    clamp(skin[2] * 0.58 + 30),
  ] as [number, number, number];

  // Expression-driven mouth curvature (confident smirk, intense firm press, calm relaxed, focused seal)
  const cornerDY = expr === "confident" ? -3.4 : expr === "intense" ? 2.4 : expr === "calm" ? -0.6 : 0.8;
  const mouthOpen = expr === "intense" ? 1.8 : 0;

  // Upper lip Cupid's bow
  ctx.fillStyle = rgbaRgb(lipColorUpper, 1.0, 0.92);
  ctx.beginPath();
  ctx.moveTo(cx - 26, mouthY + 2 + cornerDY);
  ctx.quadraticCurveTo(cx - 12, mouthY - 8.5, cx - 4, mouthY - 6.2);
  ctx.lineTo(cx, mouthY - 3.8);
  ctx.lineTo(cx + 4, mouthY - 6.2);
  ctx.quadraticCurveTo(cx + 12, mouthY - 8.5, cx + 26, mouthY + 2 + (expr === "confident" ? cornerDY * 1.45 : cornerDY));
  ctx.quadraticCurveTo(cx, mouthY + 4.5 - mouthOpen * 0.4, cx - 26, mouthY + 2 + cornerDY);
  ctx.closePath();
  ctx.fill();

  // Lower fuller lip
  ctx.fillStyle = rgbaRgb(lipColorLower, 1.0, 0.9);
  ctx.beginPath();
  ctx.moveTo(cx - 25, mouthY + 2.2 + cornerDY);
  ctx.quadraticCurveTo(cx, mouthY + 13.5 + mouthOpen, cx + 25, mouthY + 2.2 + (expr === "confident" ? cornerDY * 1.45 : cornerDY));
  ctx.quadraticCurveTo(cx, mouthY + 3.2 + mouthOpen, cx - 25, mouthY + 2.2 + cornerDY);
  ctx.closePath();
  ctx.fill();

  // Soft glossy highlight on lower lip
  const lipHi = ctx.createRadialGradient(cx, mouthY + 6.5 + mouthOpen * 0.5, 1, cx, mouthY + 6.5 + mouthOpen * 0.5, 12);
  lipHi.addColorStop(0, "rgba(255,235,230,0.34)");
  lipHi.addColorStop(1, "rgba(255,235,230,0)");
  ctx.fillStyle = lipHi;
  ctx.fillRect(cx - 14, mouthY + 2, 28, 12);

  // Subtle dark mid-lip seam & corners (hint of teeth/interior shadow for intense gaze)
  if (mouthOpen > 0) {
    ctx.fillStyle = "rgba(46,16,18,0.68)";
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + 3.1, 14, mouthOpen * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(38,14,14,0.82)";
  ctx.lineWidth = expr === "intense" ? 2.2 : 1.95;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 27, mouthY + 2.2 + cornerDY);
  ctx.quadraticCurveTo(cx - 8, mouthY + 1.0, cx, mouthY + 2.6);
  ctx.quadraticCurveTo(cx + 8, mouthY + 1.0, cx + 27, mouthY + 2.2 + (expr === "confident" ? cornerDY * 1.45 : cornerDY));
  ctx.stroke();

  // Shadow directly under lower lip
  const chinShade = ctx.createRadialGradient(cx, mouthY + 17, 2, cx, mouthY + 17, 20);
  chinShade.addColorStop(0, rgbaRgb(skin, 0.45, 0.48));
  chinShade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = chinShade;
  ctx.fillRect(cx - 22, mouthY + 10, 44, 18);

  // Chin highlight
  const chinHi = ctx.createRadialGradient(cx, H * 0.768, 2, cx, H * 0.768, 18);
  chinHi.addColorStop(0, "rgba(255,244,230,0.22)");
  chinHi.addColorStop(1, "rgba(255,244,230,0)");
  ctx.fillStyle = chinHi;
  ctx.fillRect(cx - 20, H * 0.73, 40, 36);

  // 6. Layered Facial Hair (Stubble / Full Pirlo-style Beard / Goatee)
  if (opts.beardStyle !== "none") {
    const isFull = opts.beardStyle === "full";
    const isGoatee = opts.beardStyle === "goatee";
    const density = isFull ? 2400 : isGoatee ? 750 : 1200;

    // Soft underlying beard tint on jaw
    if (isFull) {
      const bt = ctx.createRadialGradient(cx, H * 0.76, 18, cx, H * 0.76, 98);
      bt.addColorStop(0, rgbaRgb(hair, 0.65, 0.66));
      bt.addColorStop(0.7, rgbaRgb(hair, 0.72, 0.42));
      bt.addColorStop(1, rgbaRgb(hair, 0.72, 0.0));
      ctx.fillStyle = bt;
      ctx.fillRect(cx - 108, H * 0.61, 216, H * 0.28);
    } else if (opts.beardStyle === "stubble") {
      const st = ctx.createRadialGradient(cx, H * 0.77, 16, cx, H * 0.77, 94);
      st.addColorStop(0, rgbaRgb(hair, 0.65, 0.3));
      st.addColorStop(0.7, rgbaRgb(hair, 0.7, 0.16));
      st.addColorStop(1, rgbaRgb(hair, 0.7, 0.0));
      ctx.fillStyle = st;
      ctx.fillRect(cx - 104, H * 0.62, 208, H * 0.26);
    }

    // Individual beard & mustache hair strokes
    ctx.lineWidth = isFull ? 1.5 : 1.0;
    for (let i = 0; i < density; i++) {
      let bx = 0;
      let by = 0;
      const rZone = rand();
      if (rZone < 0.22) {
        // Mustache zone
        bx = cx + (rand() - 0.5) * 62;
        by = mouthY - 12 + rand() * 11;
        if (Math.abs(bx - cx) < 6 && by > mouthY - 6) continue;
      } else if (rZone < 0.3 && !isGoatee) {
        // Soul patch
        bx = cx + (rand() - 0.5) * 20;
        by = mouthY + 12 + rand() * 16;
      } else if (isGoatee) {
        // Chin goatee focus
        bx = cx + (rand() - 0.5) * 48;
        by = mouthY + 13 + rand() * 44;
      } else {
        // Full jawline + chin wrap
        const angle = (rand() - 0.5) * Math.PI * 1.15;
        const distX = Math.sin(angle) * (42 + rand() * 64);
        const distY = Math.cos(angle) * (24 + rand() * 54);
        bx = cx + distX;
        by = H * 0.635 + Math.abs(distX) * 0.04 + distY * 0.85;
        // Keep mouth area clear
        if (Math.abs(bx - cx) < 28 && by > mouthY - 4 && by < mouthY + 14) continue;
      }
      ctx.strokeStyle = rgbaRgb(
        hair,
        0.55 + rand() * 0.45,
        isFull ? 0.5 + rand() * 0.35 : 0.22 + rand() * 0.24
      );
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + (bx - cx) * 0.03 + (rand() - 0.5) * 2, by + (isFull ? 7 + rand() * 5 : 3 + rand() * 3));
      ctx.stroke();
    }
  }

  // Soft lower-chin to neck shadow
  const neckAO = ctx.createLinearGradient(0, H * 0.82, 0, H);
  neckAO.addColorStop(0, "rgba(0,0,0,0)");
  neckAO.addColorStop(0.55, rgbaRgb(skin, 0.45, 0.42));
  neckAO.addColorStop(1, rgbaRgb(skin, 0.35, 0.6));
  ctx.fillStyle = neckAO;
  ctx.fillRect(0, H * 0.82, W, H * 0.18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a matching 512x512 PBR face roughness map:
 * oilier specular sheen on forehead/nose bridge/cheekbones/lower lip (roughness ~0.34-0.44),
 * matte finish on cheeks/jaw/beard (roughness ~0.62-0.78).
 */
export function createFaceRoughnessTexture(
  opts: PlayerAppearanceOptions,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const cx = S * 0.5;

  // Base mid-matte skin roughness (~0.56)
  ctx.fillStyle = "rgb(144,144,144)";
  ctx.fillRect(0, 0, S, S);

  // Shinier T-zone (forehead + nose bridge + cheekbones + lower lip)
  const addGloss = (x: number, y: number, r: number, darkVal: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(${darkVal},${darkVal},${darkVal},${alpha})`);
    g.addColorStop(1, "rgba(144,144,144,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  addGloss(cx, S * 0.34, 62, 82, 0.72); // forehead sweat sheen
  addGloss(cx, S * 0.53, 28, 70, 0.8);  // nose bridge & tip
  addGloss(cx - 42, S * 0.53, 30, 88, 0.65);
  addGloss(cx + 42, S * 0.53, 30, 88, 0.65);
  addGloss(cx, S * 0.695, 22, 62, 0.85); // moist lower lip highlight

  // Matte beard zone increases roughness naturally
  if (opts.beardStyle !== "none") {
    const matte = ctx.createRadialGradient(cx, S * 0.75, 18, cx, S * 0.75, 108);
    matte.addColorStop(0, "rgba(218,218,218,0.85)");
    matte.addColorStop(1, "rgba(144,144,144,0)");
    ctx.fillStyle = matte;
    ctx.fillRect(cx - 110, S * 0.6, 220, S * 0.32);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a realistic 256x256 anisotropic strand hair texture so layered locks
 * gleam cleanly under stadium floodlights just like PES 2013/2016 hair shaders.
 */
export function createPlayerHairTexture(
  hairHex: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const rgb = hexToRgb(hairHex);
  const rand = seededRand(hairHex + 19);

  ctx.fillStyle = shadeRgb(rgb, 0.82);
  ctx.fillRect(0, 0, 256, 256);

  // Anisotropic sunlit highlight band across strands
  const sheen = ctx.createLinearGradient(0, 0, 0, 256);
  sheen.addColorStop(0.0, shadeRgb(rgb, 0.66));
  sheen.addColorStop(0.32, shadeRgb(rgb, 1.24, 14, 10, 6));
  sheen.addColorStop(0.55, shadeRgb(rgb, 0.92));
  sheen.addColorStop(0.8, shadeRgb(rgb, 1.15, 8, 6, 4));
  sheen.addColorStop(1.0, shadeRgb(rgb, 0.6));
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 256);

  // Hundreds of fine parallel hair strands with light/dark separation
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const isLight = rand() > 0.48;
    ctx.strokeStyle = isLight
      ? rgbaRgb(rgb, 1.35 + rand() * 0.35, 0.32, 16, 12, 8)
      : rgbaRgb(rgb, 0.42 + rand() * 0.25, 0.42);
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 8,
      85,
      x + (rand() - 0.5) * 8,
      170,
      x + (rand() - 0.5) * 5,
      256
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * High-resolution 48x38 vertex-sculpted human head geometry parameterized per superstar
 * via FaceScanProfile (unique skull proportions, forehead, jawline, chin, cheekbones,
 * brow ridge, eye sockets, nose bridge/nostrils, lips, and realistic left/right asymmetry).
 * Uses phiStart = -Math.PI / 2 so UV u = 0.5 faces directly down +Z.
 */
export function createSculptedHeadGeometry(fs?: FaceScanProfile): THREE.BufferGeometry {
  const R = 0.415;
  const geo = new THREE.SphereGeometry(R, 48, 38, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;

  const faceW = fs?.faceWidth ?? 1.0;
  const headH = fs?.headHeight ?? 1.0;
  const foreH = fs?.foreheadHeight ?? 1.0;
  const jawW = fs?.jawWidth ?? 1.0;
  const jawAng = fs?.jawAngle ?? 0.6;
  const chinP = fs?.chinProminence ?? 1.0;
  const chinW = fs?.chinWidth ?? 1.0;
  const cheekW = fs?.cheekboneWidth ?? 1.0;
  const browS = fs?.browStrength ?? 1.0;
  const eyeSp = fs?.eyeSpacing ?? 1.0;
  const noseL = fs?.noseLength ?? 1.0;
  const noseW = fs?.noseWidth ?? 1.0;
  const noseB = fs?.noseBridge ?? 1.0;
  const lipT = fs?.lipThickness ?? 1.0;
  const asym = fs?.asymmetry ?? 0.012;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / R; // -1 (chin) .. +1 (crown)
    const nz = z / R; // -1 (back) .. +1 (front)
    const nx = x / R; // -1 (left) .. +1 (right)
    const ax = Math.abs(nx);

    // Individual skull proportions
    y *= 1.15 * headH;
    x *= 0.87 * faceW;
    z *= 0.96;

    // Subtle realistic human left/right facial asymmetry
    if (nz > -0.1) {
      y += asym * R * nx * 0.6;
      z += asym * R * Math.sin(ny * 2.2) * (nx > 0 ? 0.55 : -0.45);
    }

    // Flatten front facial plane slightly for crisp broadcast readability
    if (nz > 0.35 && ny > -0.7 && ny < 0.65) {
      z -= (nz - 0.35) * 0.045;
    }

    // Individual forehead shape & height
    if (ny > 0.15 && ny < 0.78) {
      if (ax > 0.66) x *= 0.92;
      if (nz > 0.42 && ny > 0.32 && ny < 0.72 && ax < 0.58) {
        z += 0.014 * foreH;
        y += (foreH - 1.0) * 0.055;
      }
    }

    // Individual jawline: soft vs sharp chiseled angular gonion + chin prominence/width
    if (ny < 0.05) {
      const jt = Math.min(1, (0.05 - ny) / 1.05);
      const gonionBoost =
        ax > 0.36 && nz > -0.25 && ny > -0.7 && ny < -0.16
          ? 0.048 * jawAng * Math.exp(-Math.pow((ny + 0.44) / 0.18, 2))
          : 0;
      x *= 1.0 - jt * (0.28 - (jawW - 0.9) * 0.25);
      x += Math.sign(x) * gonionBoost;

      if (nz > 0.22 && ny < -0.44) {
        const chinY = Math.exp(-Math.pow((ny + 0.72) / 0.18, 2));
        const chinX = Math.exp(-Math.pow(ax / (0.34 * chinW), 2));
        z += 0.054 * chinP * chinY * chinX;
        if (ax < 0.18 * chinW && ny < -0.68) {
          y += 0.014 * jawAng * (1 - ax / (0.18 * chinW));
        }
      }

      if (ny < -0.66) {
        const ut = (-0.66 - ny) / 0.34;
        z *= 1.0 - ut * 0.22;
      }
    }

    // Brow ridge & recessed eye sockets matching player's eyeSpacing
    if (nz > 0.42) {
      const browBump =
        Math.exp(-Math.pow((ny - 0.19) / 0.085, 2)) *
        Math.exp(-Math.pow(ax / 0.62, 2));
      z += 0.032 * browS * browBump;

      for (const s of [-1, 1]) {
        const ex = nx - s * 0.36 * eyeSp;
        const ey = ny - 0.08;
        const socket = Math.exp(-(ex * ex) / 0.036 - (ey * ey) / 0.017);
        z -= 0.038 * socket;
      }

      // Individual cheekbone width & prominence
      if (ax > 0.26 && ax < 0.78 && ny > -0.28 && ny < 0.06) {
        const cheek =
          Math.exp(-Math.pow((ax - 0.48) / 0.16, 2)) *
          Math.exp(-Math.pow((ny + 0.1) / 0.14, 2));
        z += 0.026 * cheekW * cheek;
        x += Math.sign(x) * 0.022 * (cheekW - 0.95) * cheek;
      }

      // Custom sculpted nose bridge, length, width & flared nostril wings
      const nBot = -0.34 * noseL;
      if (ny > nBot && ny < 0.18 && ax < 0.32 * noseW) {
        const nt = (0.14 - ny) / Math.max(0.28, 0.14 - nBot + 0.08);
        const clamped = Math.max(0, Math.min(1, nt));
        const widthProfile = (0.085 + clamped * 0.075) * noseW;
        const ridgeHeight =
          ny > nBot + 0.06 ? (0.026 * noseB + Math.pow(clamped, 1.15) * 0.056 * noseB) : 0.012;
        const drop = Math.exp(-Math.pow(ax / widthProfile, 2));
        const endFade =
          ny < nBot + 0.14
            ? Math.max(0, (ny - nBot) / 0.14)
            : ny > 0.1
            ? Math.max(0, (0.18 - ny) / 0.08)
            : 1;
        z += ridgeHeight * drop * endFade;
        if (ny > nBot + 0.06 && ny < nBot + 0.2 && ax > 0.07 * noseW && ax < 0.24 * noseW) {
          z += 0.016 * noseW * Math.exp(-Math.pow((ny - (nBot + 0.13)) / 0.05, 2));
        }
      }

      // Individual lip fullness ridge
      if (ny > -0.57 && ny < -0.37 && ax < 0.3) {
        const lipShape =
          Math.exp(-Math.pow((ny + 0.47) / 0.065, 2)) *
          Math.exp(-Math.pow(ax / 0.23, 2));
        z += 0.018 * lipT * lipShape;
      }
    }

    // Natural athletic skull occiput
    if (nz < -0.18 && ny > -0.16 && ny < 0.65) {
      z -= 0.032 * Math.exp(-Math.pow((ny - 0.28) / 0.34, 2));
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted LatheGeometry realistic PES 2013 athletic male torso with loose jersey hem
 * draping slightly over shorts, defined chest/lats, wide shoulders, and smooth trapezius.
 * Local height spans y = -0.68 (hem) to y = +0.76 (neck ring).
 */
export function createSculptedTorsoGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.405, -0.68), // natural draped jersey hem
    new THREE.Vector2(0.382, -0.52), // tapered athletic waist
    new THREE.Vector2(0.376, -0.32), // lean core / obliques
    new THREE.Vector2(0.432, -0.02), // ribcage flare
    new THREE.Vector2(0.505, 0.28),  // defined pectorals & lats
    new THREE.Vector2(0.535, 0.48),  // natural broad athletic shoulder line
    new THREE.Vector2(0.425, 0.62),  // collarbone / deltoid transition
    new THREE.Vector2(0.225, 0.72),  // clean trapezius slope
    new THREE.Vector2(0.145, 0.76),  // anatomical neck collar opening
    new THREE.Vector2(0.0, 0.76),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  // Subtle vertex sculpting for pectorals, spine groove & fabric waist wrinkles
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.08) {
      const ang = Math.atan2(x, z); // 0 = front (+Z), PI = back (-Z)
      const isFront = Math.cos(ang);
      // Subtle pectoral fullness across chest
      if (isFront > 0.2 && y > 0.12 && y < 0.46) {
        const pec =
          Math.exp(-Math.pow((y - 0.3) / 0.14, 2)) *
          Math.exp(-Math.pow((Math.abs(x) - 0.21) / 0.16, 2));
        z += 0.038 * pec * isFront;
      }
      // Subtle vertical spine/shoulder-blade contour on back
      if (isFront < -0.25 && y > -0.1 && y < 0.52) {
        const spineDip = Math.exp(-Math.pow(x / 0.09, 2)) * Math.exp(-Math.pow((y - 0.22) / 0.26, 2));
        z += 0.022 * spineDip;
      }
      // Soft realistic fabric drape wrinkles around waist hem
      if (y < -0.2 && y > -0.66) {
        const wt = Math.sin(y * 26 + Math.abs(x) * 9) * 0.011;
        const k = (-0.2 - y) / 0.46;
        x += (x / r) * wt * k;
        z += (z / r) * wt * k;
      }
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.scale(0.95, 1.04, 0.57);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Wide draped PES 2013 shorts leg geometry (flared & boxy-natural like Montolivo/Traoré/El Shaarawy).
 */
export function createShortsLegGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.32),
    new THREE.Vector2(0.252, -0.32),
    new THREE.Vector2(0.244, -0.15),
    new THREE.Vector2(0.238, 0.12),
    new THREE.Vector2(0.252, 0.3),
    new THREE.Vector2(0.0, 0.3),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.08 && y < 0.08) {
      const ang = Math.atan2(x, z);
      const wave = Math.sin(ang * 6 + y * 9) * 0.009 * ((0.08 - y) / 0.4);
      pos.setX(i, x + (x / r) * wave);
      pos.setZ(i, z + (z / r) * wave);
    }
  }
  geo.scale(0.95, 1.0, 0.9);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted muscular athletic thigh (quadriceps & hamstring contour tapering smoothly to the knee).
 */
export function createThighGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.45),
    new THREE.Vector2(0.126, -0.45), // anatomical knee joint
    new THREE.Vector2(0.148, -0.24), // lower quad taper
    new THREE.Vector2(0.188, 0.06),  // quad/hamstring peak
    new THREE.Vector2(0.202, 0.36),  // upper thigh under shorts
    new THREE.Vector2(0.182, 0.48),  // tucked inside shorts
    new THREE.Vector2(0.0, 0.48),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(0.95, 1.0, 1.05);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted calf + shin-guard high sock geometry (local y: 0.0 top cuff .. -0.96 ankle).
 */
export function createSockLegGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.96),
    new THREE.Vector2(0.082, -0.96), // slim Achilles ankle entering boot
    new THREE.Vector2(0.092, -0.8),  // Achilles tendon taper
    new THREE.Vector2(0.122, -0.56), // lower calf / shin-guard flare
    new THREE.Vector2(0.15, -0.32),  // muscular gastrocnemius calf peak
    new THREE.Vector2(0.14, -0.1),   // below knee
    new THREE.Vector2(0.136, 0.0),   // top sock band
    new THREE.Vector2(0.0, 0.0),
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Natural posterior calf bulge and flat front shin-guard plane
    if (z < -0.02 && y < -0.1 && y > -0.68) {
      const calfBoost = Math.exp(-Math.pow((y + 0.34) / 0.16, 2));
      pos.setZ(i, z - 0.024 * calfBoost);
    }
  }
  geo.scale(0.93, 1.0, 1.06);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted organic human palm + curved fingers + opposing thumb geometry (replaces blocky box hands).
 */
export function createSculptedPalmGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.044, 0.068);
  s.lineTo(0.046, 0.068);
  s.quadraticCurveTo(0.056, 0.015, 0.049, -0.048);
  s.quadraticCurveTo(0.045, -0.072, 0.0, -0.074);
  s.quadraticCurveTo(-0.046, -0.072, -0.05, -0.045);
  s.quadraticCurveTo(-0.058, 0.015, -0.044, 0.068);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.018);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedFingerClusterGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.042, 0.042);
  s.lineTo(0.042, 0.042);
  s.quadraticCurveTo(0.044, -0.015, 0.028, -0.056);
  s.quadraticCurveTo(0.004, -0.068, -0.024, -0.058);
  s.quadraticCurveTo(-0.044, -0.022, -0.042, 0.042);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.013);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek contoured modern football cleat geometry (curved heel counter, arched midfoot,
 * sloped speed-knit toe box & anatomical ankle collar).
 */
export function createBootGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.185, 0.0);
  shape.lineTo(0.295, 0.0);
  shape.quadraticCurveTo(0.335, 0.012, 0.32, 0.048);
  shape.quadraticCurveTo(0.245, 0.112, 0.085, 0.145);
  shape.quadraticCurveTo(0.02, 0.195, -0.028, 0.21);
  shape.quadraticCurveTo(-0.085, 0.175, -0.145, 0.198);
  shape.quadraticCurveTo(-0.205, 0.118, -0.185, 0.0);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.182,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.022,
    bevelSegments: 4,
    curveSegments: 14,
  });
  extrude.translate(0, 0, -0.091);
  extrude.rotateY(-Math.PI / 2);
  extrude.computeBoundingBox();
  if (extrude.boundingBox) {
    extrude.translate(0, -extrude.boundingBox.min.y, 0.06);
  }
  extrude.computeVertexNormals();
  return extrude;
}

/**
 * High-resolution PES 2013 striped high football sock texture with fold-over top cuff,
 * triple horizontal club bands, subtle shin-guard contour, and crisp ankle tape.
 */
export function createSockTexture(
  baseHex: string,
  stripeHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 256);

  // Subtle ribbed knit texture & calf contour shading
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(x, 0, 2, 256);
  }
  const shade = ctx.createLinearGradient(0, 0, 128, 0);
  shade.addColorStop(0, "rgba(0,0,0,0.32)");
  shade.addColorStop(0.5, "rgba(255,255,255,0.09)");
  shade.addColorStop(1, "rgba(0,0,0,0.32)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 128, 256);

  // Reference hooped sock band: top cuff stripes + bold red band framed by gold stripes
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 10, 128, 6);
  ctx.fillRect(0, 26, 128, 6);
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 56, 128, 30);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 48, 128, 8);
  ctx.fillRect(0, 86, 128, 10);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.fillRect(0, 96, 128, 3);

  // Subtle shin-guard highlight strip down center
  const shinHi = ctx.createLinearGradient(44, 0, 84, 0);
  shinHi.addColorStop(0, "rgba(255,255,255,0)");
  shinHi.addColorStop(0.5, "rgba(255,255,255,0.12)");
  shinHi.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shinHi;
  ctx.fillRect(44, 106, 40, 110);

  // Low dark ankle transition right above cleat collar
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.fillRect(0, 240, 128, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Draped football shorts texture matching reference: clean fabric crease shading,
 * subtle hem trim, and embroidered shield crest on the right thigh.
 */
export function createShortsTexture(
  baseHex: string,
  trimHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

  // Realistic fabric fold/crease shading
  const sideAO = ctx.createLinearGradient(0, 0, 256, 0);
  sideAO.addColorStop(0, "rgba(0,0,0,0.28)");
  sideAO.addColorStop(0.5, "rgba(255,255,255,0.06)");
  sideAO.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = sideAO;
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = "rgba(0,0,0,0.16)";
  ctx.lineWidth = 4;
  for (const x of [36, 92, 164, 218]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (x < 128 ? -6 : 6), 64, x, 118);
    ctx.stroke();
  }

  // Subtle side seam & crisp bottom hem border
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 118, 256, 10);
  ctx.fillRect(125, 0, 6, 118);

  // Small red/gold crest badge on thigh
  ctx.save();
  ctx.translate(190, 82);
  ctx.fillStyle = "#c81d28";
  ctx.beginPath();
  ctx.moveTo(-10, -11);
  ctx.lineTo(10, -11);
  ctx.lineTo(9, 3);
  ctx.lineTo(0, 13);
  ctx.lineTo(-9, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e8c868";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Iconic vibrant blue & bright orange football boot texture with white triple side stripes.
 */
export function createBlueOrangeBootTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  // Electric blue main boot upper
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, "#1065e8");
  grad.addColorStop(0.6, "#1f7fff");
  grad.addColorStop(1, "#0c4fb8");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Bright orange forefoot, toe box & sole rim
  ctx.fillStyle = "#ff5b1c";
  ctx.fillRect(0, 84, 256, 44);
  ctx.fillRect(0, 0, 74, 128);

  // Crisp triple white diagonal athletic stripes on midfoot
  ctx.fillStyle = "#f4f7fb";
  for (const x of [98, 122, 146]) {
    ctx.beginPath();
    ctx.moveTo(x, 22);
    ctx.lineTo(x + 12, 22);
    ctx.lineTo(x - 6, 86);
    ctx.lineTo(x - 18, 86);
    ctx.closePath();
    ctx.fill();
  }

  // White lace highlights
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillRect(108, 10, 48, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Muscle-shaded exposed skin texture for realistic thighs/knees/forearms (subtle quad & knee depth).
 */
export function createSkinMuscleTexture(
  skinHex: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const rgb = hexToRgb(skinHex);

  ctx.fillStyle = shadeRgb(rgb, 1.0);
  ctx.fillRect(0, 0, 128, 128);

  // Cylindrical muscle shading
  const muscle = ctx.createLinearGradient(0, 0, 128, 0);
  muscle.addColorStop(0.0, rgbaRgb(rgb, 0.72, 0.55));
  muscle.addColorStop(0.32, rgbaRgb(rgb, 1.05, 0.35, 8, 4, 2));
  muscle.addColorStop(0.5, rgbaRgb(rgb, 0.85, 0.25));
  muscle.addColorStop(0.68, rgbaRgb(rgb, 1.05, 0.35, 8, 4, 2));
  muscle.addColorStop(1.0, rgbaRgb(rgb, 0.72, 0.55));
  ctx.fillStyle = muscle;
  ctx.fillRect(0, 0, 128, 128);

  // Soft warm knee/elbow shadow at bottom
  const joint = ctx.createLinearGradient(0, 88, 0, 128);
  joint.addColorStop(0, "rgba(0,0,0,0)");
  joint.addColorStop(1, rgbaRgb(rgb, 0.65, 0.45, 16, -6, -8));
  ctx.fillStyle = joint;
  ctx.fillRect(0, 88, 128, 40);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a high-res tangent-space fabric micro-knit + seam wrinkle normal map
 * for modern PBR football jerseys, shorts, and socks.
 */
export function createFabricNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const height = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Interlocked athletic polyester mesh weave
      const wx = Math.sin((x / S) * Math.PI * 64);
      const wy = Math.sin((y / S) * Math.PI * 64);
      const diag = Math.sin(((x + y) / S) * Math.PI * 12) * 0.18;
      // Soft diagonal fabric fold waves
      const crease =
        Math.sin(((x * 0.7 + y * 1.1) / S) * Math.PI * 6) * 0.28 +
        Math.sin(((x * 1.3 - y * 0.6) / S) * Math.PI * 4) * 0.22;
      height[y * S + x] = 0.5 + wx * wy * 0.26 + diag + crease;
    }
  }
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  const str = 2.4;
  for (let y = 0; y < S; y++) {
    const ym = (y - 1 + S) % S;
    const yp = (y + 1) % S;
    for (let x = 0; x < S; x++) {
      const xm = (x - 1 + S) % S;
      const xp = (x + 1) % S;
      const dx = (height[y * S + xp] - height[y * S + xm]) * str;
      const dy = (height[yp * S + x] - height[ym * S + x]) * str;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * S + x) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a subtle skin pore micro-grain normal map for lifelike floodlight subsurface bounce.
 */
export function createSkinNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const rand = seededRand(4099);
  const height = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    height[i] = rand();
  }
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  const str = 0.85;
  for (let y = 0; y < S; y++) {
    const ym = (y - 1 + S) % S;
    const yp = (y + 1) % S;
    for (let x = 0; x < S; x++) {
      const xm = (x - 1 + S) % S;
      const xp = (x + 1) % S;
      const dx = (height[y * S + xp] - height[y * S + xm]) * str;
      const dy = (height[yp * S + x] - height[ym * S + x]) * str;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * S + x) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a subtle synthetic leather grain normal map for pro football boots.
 */
export function createBootNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 128;
  const rand = seededRand(8123);
  const height = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const grip = Math.sin(x * 0.72) * Math.sin(y * 0.72) * 0.25;
      const seam = x === 48 || x === 80 || y === 64 ? -0.45 : 0;
      height[y * S + x] = 0.5 + grip + seam + (rand() - 0.5) * 0.24;
    }
  }
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  const str = 2.0;
  for (let y = 0; y < S; y++) {
    const ym = (y - 1 + S) % S;
    const yp = (y + 1) % S;
    for (let x = 0; x < S; x++) {
      const xm = (x - 1 + S) % S;
      const xp = (x + 1) % S;
      const dx = (height[y * S + xp] - height[y * S + xm]) * str;
      const dy = (height[yp * S + x] - height[ym * S + x]) * str;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * S + x) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a crisp high-resolution jersey back plate featuring the player's surname
 * curved/centered above their official squad number with clean athletic print outline.
 */
export function createPlayerBackPlateTexture(
  name: string,
  num: number,
  darkInk: boolean,
  inkHex?: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  const fill = inkHex || (darkInk ? "#1e293b" : "#ffffff");
  const stroke = darkInk ? "rgba(255,255,255,0.88)" : "rgba(0,0,0,0.68)";
  const cleanName = name.toUpperCase().slice(0, 14);

  // Crisp player name across the upper back shoulders
  ctx.save();
  ctx.font = `800 ${cleanName.length > 10 ? 28 : 32}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = stroke;
  ctx.strokeText(cleanName, 128, 42);
  ctx.fillStyle = fill;
  ctx.fillText(cleanName, 128, 42);
  ctx.restore();

  // Official bold squad number centered beneath the name
  ctx.save();
  ctx.font = "900 132px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 14;
  ctx.strokeStyle = stroke;
  ctx.strokeText(String(num), 128, 146);
  ctx.fillStyle = fill;
  ctx.fillText(String(num), 128, 146);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export interface SharedHairGeos {
  fadeShell: THREE.BufferGeometry;
  fullCap: THREE.BufferGeometry;
  buzzShell: THREE.BufferGeometry;
  lockBlade: THREE.BufferGeometry;
  curlBall: THREE.BufferGeometry;
  longLock: THREE.BufferGeometry;
  bunBall: THREE.BufferGeometry;
  spikeBlade: THREE.BufferGeometry;
  fringeBlade: THREE.BufferGeometry;
}

export function createSharedHairGeos(): SharedHairGeos {
  const fadeShell = new THREE.SphereGeometry(0.398, 24, 16, 0, Math.PI * 2, 0, 1.48);
  const fullCap = new THREE.SphereGeometry(0.415, 24, 16, 0, Math.PI * 2, 0, 1.46);
  const buzzShell = new THREE.SphereGeometry(0.39, 22, 14, 0, Math.PI * 2, 0, 1.18);

  // Curved tapered hair-lock blade (no boxy brick edges!)
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.08, 0);
  finShape.quadraticCurveTo(-0.09, 0.14, -0.025, 0.28);
  finShape.lineTo(0.02, 0.3);
  finShape.quadraticCurveTo(0.085, 0.15, 0.075, 0);
  finShape.closePath();
  const lockBlade = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  lockBlade.translate(0, -0.08, -0.14);
  lockBlade.rotateX(-Math.PI * 0.32);
  lockBlade.computeVertexNormals();

  // Sharp sculpted spiked tip fin (Ronaldo / Insigne / Neymar look)
  const spShape = new THREE.Shape();
  spShape.moveTo(-0.068, 0);
  spShape.quadraticCurveTo(-0.04, 0.12, 0.015, 0.26);
  spShape.quadraticCurveTo(0.065, 0.1, 0.068, 0);
  spShape.closePath();
  const spikeBlade = new THREE.ExtrudeGeometry(spShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  spikeBlade.translate(0, -0.04, -0.04);
  spikeBlade.computeVertexNormals();

  // Swept layered fringe bang (Lahm / Thiago / Gündoğan forehead framing)
  const frShape = new THREE.Shape();
  frShape.moveTo(-0.14, 0);
  frShape.quadraticCurveTo(-0.11, 0.1, -0.02, 0.16);
  frShape.quadraticCurveTo(0.11, 0.12, 0.14, 0.02);
  frShape.lineTo(0.12, -0.04);
  frShape.quadraticCurveTo(0.0, 0.02, -0.12, -0.03);
  frShape.closePath();
  const fringeBlade = new THREE.ExtrudeGeometry(frShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  fringeBlade.translate(0, -0.03, -0.08);
  fringeBlade.computeVertexNormals();

  const curlBall = new THREE.SphereGeometry(0.122, 10, 8);
  const longLock = new THREE.CylinderGeometry(0.075, 0.058, 0.68, 8);
  const bunBall = new THREE.SphereGeometry(0.15, 12, 10);
  return {
    fadeShell,
    fullCap,
    buzzShell,
    lockBlade,
    curlBall,
    longLock,
    bunBall,
    spikeBlade,
    fringeBlade,
  };
}

/**
 * Builds sculpted layered PES-style hairstyles inspired by the attached portraits:
 *  0: Classic Short Side-Part (Messi / Pedri / Rodri)
 *  1: Modern Textured Fade Quiff (Ramos / Mbappé / Giroud / Saka)
 *  2: Rich Curly / Wavy Volume (Salah / Lamine Yamal / Trent)
 *  3: Edgy Taper Mohawk (Neymar / Hamsik)
 *  4: Flowing Long Wavy Locks (Pirlo!)
 *  5: Clean Buzz / Close Crop (Rüdiger / Davies)
 *  6: Dynamic Swept Spiky Quiff (Ronaldo / Kadlec / Suso / Vinícius)
 *  7: Slicked-Back Man Bun (Haaland / Van Dijk / Zlatan)
 *  8: Textured Side-Swept Fringe (Holtby / Wirtz / Reus)
 */
export function buildLayeredHair(
  style: number,
  hairMat: THREE.Material,
  geos: SharedHairGeos,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const addPart = (
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) => {
    const m = new THREE.Mesh(geo, hairMat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    if (castShadow) m.castShadow = true;
    grp.add(m);
    return m;
  };

  if (style === 0) {
    // Classic neat side-part (Messi / Pedri)
    addPart(geos.fullCap, 0, 0.08, -0.025, -0.08, 0, 0, 0.96, 1.04, 1.01);
    addPart(geos.lockBlade, -0.13, 0.44, 0.14, 0.15, -0.22, -0.12, 1.4, 0.92, 1.15);
    addPart(geos.lockBlade, 0.12, 0.45, 0.11, 0.08, 0.18, 0.16, 1.3, 0.85, 1.12);
    addPart(geos.lockBlade, 0.0, 0.48, -0.06, -0.18, 0.06, 0, 2.0, 0.8, 1.2);
    addPart(geos.fringeBlade, 0.06, 0.36, 0.28, 0.42, 0.28, 0.14, 1.5, 0.72, 0.7);
  } else if (style === 1) {
    // Modern sculpted fade quiff / pompadour (Ramos / Mbappé / Giroud)
    addPart(geos.buzzShell, 0, 0.08, -0.02, -0.12, 0, 0, 0.95, 1.04, 0.98);
    // Layered swept-up top volume
    for (let i = -2; i <= 2; i++) {
      addPart(
        geos.lockBlade,
        i * 0.095,
        0.46 + (2 - Math.abs(i)) * 0.024,
        0.04 + (2 - Math.abs(i)) * 0.032,
        -0.36 - (2 - Math.abs(i)) * 0.05,
        i * 0.08 + 0.14,
        i * -0.08,
        0.92,
        1.12 + (2 - Math.abs(i)) * 0.12,
        1.22
      );
    }
    // Swept side-part flare
    addPart(geos.fringeBlade, 0.14, 0.44, 0.22, -0.45, 0.26, 0.16, 1.15, 0.9, 0.92);
  } else if (style === 2) {
    // Rich curly / wavy volume (Salah / Yamal / Trent)
    addPart(geos.fullCap, 0, 0.08, -0.02, -0.04, 0, 0, 0.99, 1.08, 1.04);
    const curlCoords: Array<[number, number, number, number]> = [
      [0, 0.52, 0.08, 1.25],
      [-0.2, 0.48, 0.12, 1.1],
      [0.2, 0.48, 0.12, 1.1],
      [-0.31, 0.36, 0.02, 1.0],
      [0.31, 0.36, 0.02, 1.0],
      [-0.18, 0.46, -0.14, 1.15],
      [0.18, 0.46, -0.14, 1.15],
      [0, 0.5, -0.16, 1.22],
      [-0.12, 0.42, 0.24, 0.92],
      [0.12, 0.42, 0.24, 0.92],
      [0, 0.44, 0.26, 0.95],
      [-0.28, 0.26, -0.22, 0.98],
      [0.28, 0.26, -0.22, 0.98],
      [0, 0.32, -0.32, 1.1],
    ];
    curlCoords.forEach(([x, y, z, s]) => addPart(geos.curlBall, x, y, z, 0, 0, 0, s, s * 0.95, s));
  } else if (style === 3) {
    // Neymar-style taper mohawk spikes
    addPart(geos.buzzShell, 0, 0.08, -0.02, -0.08, 0, 0, 0.95, 1.03, 0.99);
    for (let i = 0; i < 6; i++) {
      const z = 0.22 - i * 0.09;
      const y = 0.48 + (i === 1 ? 0.05 : i < 3 ? 0.02 : -0.02);
      addPart(
        geos.spikeBlade,
        (i % 2 === 0 ? 1 : -1) * 0.025,
        y,
        z,
        0.28 - i * 0.16,
        0,
        (i % 2 === 0 ? 1 : -1) * 0.1,
        1.25,
        1.05,
        1.25
      );
    }
    addPart(geos.lockBlade, 0, 0.45, 0.02, -0.12, 0, 0, 0.98, 1.0, 1.3);
  } else if (style === 4) {
    // Iconic Pirlo flowing wavy long hair
    addPart(geos.fullCap, 0, 0.08, -0.03, -0.08, 0, 0, 1.02, 1.08, 1.06);
    // Center-parted front swept locks
    for (const s of [-1, 1]) {
      addPart(geos.lockBlade, s * 0.17, 0.44, 0.12, 0.14, s * 0.34, s * -0.22, 1.25, 0.9, 1.2);
      // Cascading side waves past ears
      addPart(geos.longLock, s * 0.39, 0.06, -0.06, 0.08, 0, s * -0.14, 1.15, 0.92, 1.22);
      addPart(geos.longLock, s * 0.36, 0.02, -0.2, 0.16, 0, s * -0.08, 1.2, 1.02, 1.15);
      addPart(geos.longLock, s * 0.24, -0.04, -0.32, 0.18, 0, s * -0.04, 1.25, 1.0, 1.1);
    }
    addPart(geos.longLock, 0, -0.06, -0.34, 0.2, 0, 0, 1.4, 1.0, 1.08);
    addPart(geos.curlBall, 0, 0.16, -0.34, 0, 0, 0, 2.2, 1.3, 1.2);
  } else if (style === 5) {
    // Clean buzz / tight lineup
    addPart(geos.buzzShell, 0, 0.075, -0.015, -0.06, 0, 0, 0.945, 1.045, 0.985);
  } else if (style === 6) {
    // Dynamic spiky quiff (Ronaldo / Kadlec / Suso)
    addPart(geos.fadeShell, 0, 0.08, -0.02, -0.16, 0, 0, 0.955, 1.02, 0.99);
    const spikes: Array<[number, number, number, number, number]> = [
      [0, 0.54, 0.18, 0.42, 0],
      [-0.14, 0.51, 0.16, 0.36, -0.26],
      [0.14, 0.51, 0.16, 0.36, 0.26],
      [-0.08, 0.54, 0.04, 0.18, -0.14],
      [0.08, 0.54, 0.04, 0.18, 0.14],
      [0, 0.52, -0.1, -0.24, 0],
      [-0.22, 0.44, 0.06, 0.24, -0.45],
      [0.22, 0.44, 0.06, 0.24, 0.45],
    ];
    spikes.forEach(([x, y, z, rx, rz]) =>
      addPart(geos.spikeBlade, x, y, z, rx, 0, rz, 1.18, 1.08, 1.12)
    );
    addPart(geos.lockBlade, 0, 0.47, 0.06, -0.35, 0.12, 0, 1.9, 1.05, 1.15);
  } else if (style === 7) {
    // Slicked-back hair + sculpted man bun (Haaland / Van Dijk / Zlatan)
    addPart(geos.fullCap, 0, 0.08, -0.02, -0.18, 0, 0, 0.95, 1.03, 1.03);
    addPart(geos.lockBlade, 0, 0.45, -0.04, -0.22, 0, 0, 1.85, 0.72, 1.45);
    addPart(geos.bunBall, 0, 0.22, -0.43, 0, 0, 0, 1.08, 0.95, 1.02);
    // Strands pulling into bun
    addPart(geos.longLock, 0, 0.34, -0.26, 1.08, 0, 0, 1.15, 0.55, 1.15);
  } else {
    // Textured side-swept fringe quiff (Holtby / Wirtz)
    addPart(geos.fadeShell, 0, 0.08, -0.025, -0.12, 0, 0, 0.955, 1.04, 1.01);
    addPart(geos.fringeBlade, -0.06, 0.44, 0.21, 0.34, -0.35, -0.22, 1.75, 0.92, 0.96);
    addPart(geos.lockBlade, 0.08, 0.48, 0.14, -0.18, 0.28, 0.18, 1.55, 1.02, 1.15);
    addPart(geos.lockBlade, -0.16, 0.46, 0.0, -0.12, -0.15, -0.18, 1.4, 0.96, 1.2);
    addPart(geos.lockBlade, 0.0, 0.49, -0.08, -0.2, 0.1, 0, 1.8, 0.9, 1.1);
  }

  return grp;
}
