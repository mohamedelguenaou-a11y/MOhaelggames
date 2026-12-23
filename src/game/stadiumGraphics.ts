import * as THREE from "three";

export interface PitchTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  netMap: THREE.CanvasTexture;
  ballMap: THREE.CanvasTexture;
  adMapHome: THREE.CanvasTexture;
  adMapAway: THREE.CanvasTexture;
  apronMap: THREE.CanvasTexture;
  fasciaMap: THREE.CanvasTexture;
  screenMap: THREE.CanvasTexture;
  northMosaicMap: THREE.CanvasTexture;
  kitHomeMap: THREE.CanvasTexture;
  kitAwayMap: THREE.CanvasTexture;
  kitGkHomeMap: THREE.CanvasTexture;
  kitGkAwayMap: THREE.CanvasTexture;
}

function drawStylizedCannon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  // Barrel
  ctx.beginPath();
  ctx.moveTo(-42, -10);
  ctx.lineTo(38, -14);
  ctx.lineTo(38, 0);
  ctx.lineTo(-42, 4);
  ctx.closePath();
  ctx.fill();
  // Breech knob
  ctx.beginPath();
  ctx.arc(-45, -3, 7, 0, Math.PI * 2);
  ctx.fill();
  // Muzzle lip
  ctx.fillRect(36, -16, 7, 18);
  // Carriage block
  ctx.beginPath();
  ctx.moveTo(-30, 4);
  ctx.lineTo(8, 2);
  ctx.lineTo(2, 18);
  ctx.lineTo(-40, 20);
  ctx.closePath();
  ctx.fill();
  // Wheel
  ctx.beginPath();
  ctx.arc(-2, 16, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(130, 12, 24, 0.9)";
  ctx.beginPath();
  ctx.arc(-2, 16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-2, 16, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createStadiumTextures(
  W: number,
  H: number,
  M: number,
  GY: number,
  maxAnisotropy: number
): PitchTextures {
  // 1. High-resolution (4096x2048 power-of-2) eFootball Mobile natural short-cut football pitch texture
  const totalPitchW = W + 2 * M;
  const tc = document.createElement("canvas");
  tc.width = 4096;
  tc.height = 2048;
  const t2 = tc.getContext("2d")!;
  const sx = tc.width / totalPitchW;
  const sy = tc.height / H;
  t2.scale(sx, sy);
  t2.translate(M, 0);

  // Deterministic PRNG for repeatable, artifact-free natural variation
  let seed = 2027;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Outer lush natural turf apron matching playable field seamlessly
  t2.fillStyle = "#3a5c22";
  t2.fillRect(-M, 0, totalPitchW, H);

  // Alternating longitudinal mowing stripes (18 FIFA-scaled bands) with unique per-stripe
  // brightness, slight hue temperature shift, grass density, and blade mowing direction
  const stripes = 18;
  const stripeW = W / stripes;
  const stripeMeta: Array<{
    isLight: boolean;
    brightMul: number;
    hueShift: number;
    densityMul: number;
    mowAngle: number;
  }> = [];

  for (let i = 0; i < stripes; i++) {
    const isLight = i % 2 === 1;
    // Gentle organic variation so no two adjacent or repeated stripes look identical
    const brightMul = 0.96 + (rnd() - 0.5) * 0.085;
    const hueShift = (rnd() - 0.5) * 9;
    const densityMul = isLight ? 0.9 + rnd() * 0.16 : 1.04 + rnd() * 0.2;
    const mowAngle = isLight ? -(0.85 + rnd() * 0.65) : 0.85 + rnd() * 0.65;
    stripeMeta.push({ isLight, brightMul, hueShift, densityMul, mowAngle });

    const x = i * stripeW;
    const rgbBase: [number, number, number] = isLight ? [92, 138, 49] : [67, 108, 36];
    const mkColor = (mul: number, rOff = 0, gOff = 0, bOff = 0) => {
      const rr = Math.max(0, Math.min(255, Math.round(rgbBase[0] * brightMul * mul + hueShift * 0.45 + rOff)));
      const gg = Math.max(0, Math.min(255, Math.round(rgbBase[1] * brightMul * mul + hueShift * 0.3 + gOff)));
      const bb = Math.max(0, Math.min(255, Math.round(rgbBase[2] * brightMul * mul - hueShift * 0.35 + bOff)));
      return `rgb(${rr},${gg},${bb})`;
    };

    // Directional mower-roller nap gradient across the stripe width
    const grad = t2.createLinearGradient(x, 0, x + stripeW, 0);
    grad.addColorStop(0, mkColor(0.94));
    grad.addColorStop(0.06, mkColor(0.985));
    grad.addColorStop(0.45, mkColor(1.03));
    grad.addColorStop(0.55, mkColor(1.02));
    grad.addColorStop(0.94, mkColor(0.98));
    grad.addColorStop(1, mkColor(0.935));
    t2.fillStyle = grad;
    t2.fillRect(x, 0, stripeW + 0.8, H);

    // Subtle longitudinal variation along the stripe length (moisture & sunlight sheen)
    const lenGrad = t2.createLinearGradient(x, 0, x, H);
    lenGrad.addColorStop(0, "rgba(18, 42, 10, 0.08)");
    lenGrad.addColorStop(0.28, isLight ? "rgba(220, 248, 152, 0.04)" : "rgba(20, 48, 12, 0.015)");
    lenGrad.addColorStop(0.62, isLight ? "rgba(235, 252, 175, 0.055)" : "rgba(18, 44, 10, 0.01)");
    lenGrad.addColorStop(1, "rgba(16, 38, 10, 0.09)");
    t2.fillStyle = lenGrad;
    t2.fillRect(x, 0, stripeW + 0.8, H);

    // Faint authentic groundsman mower-wheel track pairs inset inside each stripe
    for (const trackFrac of [0.16, 0.84]) {
      const tx = x + stripeW * trackFrac;
      t2.fillStyle = isLight ? "rgba(38, 72, 18, 0.06)" : "rgba(18, 42, 10, 0.08)";
      t2.fillRect(tx - 2.2, 0, 4.4, H);
    }

    // Feathered mower-deck overlap seam between stripes
    const seamGrad = t2.createLinearGradient(x - 3.2, 0, x + 3.2, 0);
    seamGrad.addColorStop(0, "rgba(18, 38, 10, 0)");
    seamGrad.addColorStop(0.5, "rgba(18, 38, 10, 0.16)");
    seamGrad.addColorStop(1, "rgba(18, 38, 10, 0)");
    t2.fillStyle = seamGrad;
    t2.fillRect(x - 3.2, 0, 6.4, H);
  }

  // Subtle organic low-frequency turf chlorophyll & moisture patches (zero repetitive tiling)
  for (let i = 0; i < 1200; i++) {
    const px = -M + rnd() * totalPitchW;
    const py = rnd() * H;
    const rad = 18 + rnd() * 68;
    const choice = rnd();
    t2.fillStyle =
      choice > 0.64
        ? "rgba(128, 192, 62, 0.048)"
        : choice > 0.3
          ? "rgba(22, 58, 14, 0.052)"
          : "rgba(62, 122, 38, 0.042)";
    t2.beginPath();
    t2.arc(px, py, rad, 0, Math.PI * 2);
    t2.fill();
  }

  // Delicate natural stadium sunlight warmth pooling softly near center & lower pitch
  const sunGlow = t2.createRadialGradient(
    W * 0.44,
    GY * 0.88,
    140,
    W * 0.5,
    GY,
    W * 0.7
  );
  sunGlow.addColorStop(0, "rgba(255, 248, 212, 0.04)");
  sunGlow.addColorStop(0.55, "rgba(20, 44, 18, 0.03)");
  sunGlow.addColorStop(1, "rgba(6, 16, 10, 0.24)");
  t2.fillStyle = sunGlow;
  t2.fillRect(-M, 0, totalPitchW, H);

  // Subtle match-day turf wear around goal mouths, penalty spots & center kickoff spot
  for (const gx of [76, W - 76]) {
    const worn = t2.createRadialGradient(gx, GY, 10, gx, GY, 124);
    worn.addColorStop(0, "rgba(130, 124, 68, 0.15)");
    worn.addColorStop(0.55, "rgba(92, 114, 48, 0.06)");
    worn.addColorStop(1, "rgba(92, 114, 48, 0)");
    t2.fillStyle = worn;
    t2.fillRect(gx - 130, GY - 130, 260, 260);
  }
  const penSpotRef = Math.round(W * (308 / 2940));
  for (const spx of [penSpotRef, W - penSpotRef, W / 2]) {
    const spotWear = t2.createRadialGradient(spx, GY, 4, spx, GY, spx === W / 2 ? 64 : 36);
    spotWear.addColorStop(0, "rgba(126, 130, 74, 0.09)");
    spotWear.addColorStop(1, "rgba(126, 130, 74, 0)");
    t2.fillStyle = spotWear;
    t2.fillRect(spx - 70, GY - 70, 140, 140);
  }

  // Dense multi-scale individual grass-blade strokes matched to each stripe's density & mowing angle
  t2.lineCap = "round";
  t2.lineWidth = 0.92;
  for (let i = 0; i < 82000; i++) {
    const px = -M + rnd() * totalPitchW;
    const py = rnd() * H;
    const sIdx = Math.max(0, Math.min(stripes - 1, Math.floor(px / stripeW)));
    const meta = stripeMeta[sIdx];
    // Subtle per-stripe density culling so dark & varied stripes have authentic thickness
    if (rnd() > meta.densityMul * 0.85) continue;
    const len = 2.4 + rnd() * 4.8;
    const tilt = meta.mowAngle + (rnd() - 0.5) * 1.45;
    const tone = rnd();
    t2.strokeStyle =
      tone > 0.62
        ? meta.isLight
          ? "rgba(186, 232, 112, 0.14)"
          : "rgba(148, 206, 86, 0.11)"
        : tone > 0.25
          ? "rgba(18, 48, 9, 0.14)"
          : "rgba(84, 152, 42, 0.115)";
    t2.beginPath();
    t2.moveTo(px, py);
    t2.lineTo(px + tilt, py - len);
    t2.stroke();
  }

  // Fine dark thatch & sunlit dew-tip micro-specks for crisp close-up grass texture
  for (let i = 0; i < 28000; i++) {
    const px = -M + rnd() * totalPitchW;
    const py = rnd() * H;
    t2.fillStyle =
      rnd() > 0.52 ? "rgba(12, 34, 7, 0.125)" : "rgba(192, 238, 122, 0.085)";
    t2.fillRect(px, py, 1.25, 1.25);
  }

  // Perfectly aligned FIFA/Camp Nou-proportion bold white chalk football pitch markings
  const lineW = 10.5;
  const halfLW = lineW / 2;
  const penBoxW = Math.round(W * (462 / 2940));
  const penBoxHalfH = Math.round(H * (564 / 1904));
  const goalBoxW = Math.round(W * (154 / 2940));
  const goalBoxHalfH = Math.round(H * (256 / 1904));
  const penSpotDist = Math.round(W * (308 / 2940));
  const centerR = Math.round(H * (262 / 1904));
  const cornerR = Math.round(H * (44 / 1904));
  const spotR = 17.5;

  // Faint ground ambient-edge shadow just beneath chalk paint for subtle physical lift
  const drawAllMarkings = (strokeColor: string, fillColor: string, width: number) => {
    t2.strokeStyle = strokeColor;
    t2.fillStyle = fillColor;
    t2.lineWidth = width;
    t2.lineCap = "butt";
    t2.lineJoin = "miter";

    // Touchlines & Goal lines (inset by halfLW so outer edge matches 0..W and 0..H exactly)
    t2.strokeRect(halfLW, halfLW, W - lineW, H - lineW);

    // Halfway line (exact center)
    t2.beginPath();
    t2.moveTo(W / 2, halfLW);
    t2.lineTo(W / 2, H - halfLW);
    t2.stroke();

    // Center circle
    t2.beginPath();
    t2.arc(W / 2, GY, centerR, 0, Math.PI * 2);
    t2.stroke();

    // Left & Right Penalty areas
    t2.strokeRect(halfLW, GY - penBoxHalfH, penBoxW, penBoxHalfH * 2);
    t2.strokeRect(W - halfLW - penBoxW, GY - penBoxHalfH, penBoxW, penBoxHalfH * 2);

    // Left & Right Goal areas (6-yard boxes)
    t2.strokeRect(halfLW, GY - goalBoxHalfH, goalBoxW, goalBoxHalfH * 2);
    t2.strokeRect(W - halfLW - goalBoxW, GY - goalBoxHalfH, goalBoxW, goalBoxHalfH * 2);

    // Exact mathematically joined Penalty arcs (D) intersecting penalty box line flush (zero gap)
    const arcDx = halfLW + penBoxW - penSpotDist;
    const arcHalfAngle = Math.acos(Math.max(-1, Math.min(1, arcDx / centerR)));
    t2.beginPath();
    t2.arc(penSpotDist, GY, centerR, -arcHalfAngle, arcHalfAngle);
    t2.stroke();
    t2.beginPath();
    t2.arc(W - penSpotDist, GY, centerR, Math.PI - arcHalfAngle, Math.PI + arcHalfAngle);
    t2.stroke();

    // Four Corner arcs flush with inner touchline/goal-line edges
    t2.beginPath();
    t2.arc(halfLW, halfLW, cornerR, 0, Math.PI / 2);
    t2.stroke();
    t2.beginPath();
    t2.arc(W - halfLW, halfLW, cornerR, Math.PI / 2, Math.PI);
    t2.stroke();
    t2.beginPath();
    t2.arc(W - halfLW, H - halfLW, cornerR, Math.PI, Math.PI * 1.5);
    t2.stroke();
    t2.beginPath();
    t2.arc(halfLW, H - halfLW, cornerR, Math.PI * 1.5, Math.PI * 2);
    t2.stroke();

    // Authentic 9.15m corner-kick distance hash marks outside touchlines & goal lines
    const tickDist = centerR;
    const tickLen = Math.round(H * (28 / 1904));
    const tickGap = 12;
    t2.beginPath();
    // Top & bottom goal-line outer corner ticks
    for (const ty of [halfLW, H - halfLW]) {
      const sgnY = ty < H / 2 ? -1 : 1;
      t2.moveTo(halfLW + tickDist, ty + sgnY * tickGap);
      t2.lineTo(halfLW + tickDist, ty + sgnY * (tickGap + tickLen));
      t2.moveTo(W - halfLW - tickDist, ty + sgnY * tickGap);
      t2.lineTo(W - halfLW - tickDist, ty + sgnY * (tickGap + tickLen));
    }
    // Left & right touchline outer corner ticks
    for (const tx of [halfLW, W - halfLW]) {
      const sgnX = tx < W / 2 ? -1 : 1;
      t2.moveTo(tx + sgnX * tickGap, halfLW + tickDist);
      t2.lineTo(tx + sgnX * (tickGap + tickLen), halfLW + tickDist);
      t2.moveTo(tx + sgnX * tickGap, H - halfLW - tickDist);
      t2.lineTo(tx + sgnX * (tickGap + tickLen), H - halfLW - tickDist);
    }
    t2.stroke();

    // Penalty spots & Center spot
    for (const sxPos of [penSpotDist, W - penSpotDist, W / 2]) {
      t2.beginPath();
      t2.arc(sxPos, GY, spotR, 0, Math.PI * 2);
      t2.fill();
    }
  };

  // Subtle turf-shadow rim underneath chalk lines for strong contrast in evening lighting
  drawAllMarkings("rgba(10, 24, 8, 0.34)", "rgba(10, 24, 8, 0.32)", lineW + 3.8);
  // Bright crisp white chalk paint
  drawAllMarkings("rgba(255, 255, 255, 1)", "#ffffff", lineW);

  // Delicate grass-edge blend ticks along the outermost chalk fringe only
  t2.strokeStyle = "rgba(56, 108, 30, 0.14)";
  t2.lineWidth = 0.9;
  for (let i = 0; i < 420; i++) {
    const yy = rnd() * H;
    const side = rnd() > 0.5 ? 1 : -1;
    const xx = W / 2 + side * (halfLW + 0.5 + rnd() * 2.2);
    t2.beginPath();
    t2.moveTo(xx, yy);
    t2.lineTo(xx + (rnd() - 0.5) * 1.6, yy - 2.4);
    t2.stroke();
  }

  const map = new THREE.CanvasTexture(tc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;

  // 2. Seamless 512x512 Grass Heightfield -> Tangent-Space Normal Map + Bump Map (linear NoColorSpace)
  const NSIZE = 512;
  const hc = document.createElement("canvas");
  hc.width = NSIZE;
  hc.height = NSIZE;
  const hctx = hc.getContext("2d")!;
  hctx.fillStyle = "#686868";
  hctx.fillRect(0, 0, NSIZE, NSIZE);
  hctx.lineCap = "round";
  // Soft organic base undulation
  for (let i = 0; i < 360; i++) {
    const x = rnd() * NSIZE;
    const y = rnd() * NSIZE;
    const r = 10 + rnd() * 24;
    const v = 92 + Math.floor(rnd() * 38);
    const g = hctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    hctx.fillStyle = g;
    hctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Fine overlapping directional grass blade fibers (wrapped seamlessly across edges)
  for (let i = 0; i < 18000; i++) {
    const x = rnd() * NSIZE;
    const y = rnd() * NSIZE;
    const len = 4 + rnd() * 9;
    const ang = (rnd() - 0.5) * 1.15;
    const v = 105 + Math.floor(rnd() * 145);
    const dx = Math.sin(ang) * len;
    const dy = -Math.cos(ang) * len;
    hctx.strokeStyle = `rgb(${v},${v},${v})`;
    hctx.lineWidth = 0.85 + rnd() * 1.25;
    for (const ox of [-NSIZE, 0, NSIZE]) {
      for (const oy of [-NSIZE, 0, NSIZE]) {
        if (x + ox < -14 || x + ox > NSIZE + 14 || y + oy < -14 || y + oy > NSIZE + 14) continue;
        hctx.beginPath();
        hctx.moveTo(x + ox, y + oy);
        hctx.lineTo(x + ox + dx, y + oy + dy);
        hctx.stroke();
      }
    }
  }

  const bumpMap = new THREE.CanvasTexture(hc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(42, 26);
  bumpMap.anisotropy = maxAnisotropy;

  // Derive smooth tangent-space RGB normalMap from heightfield using wrap-around Sobel derivatives
  const hData = hctx.getImageData(0, 0, NSIZE, NSIZE).data;
  const ncNorm = document.createElement("canvas");
  ncNorm.width = NSIZE;
  ncNorm.height = NSIZE;
  const normCtx = ncNorm.getContext("2d")!;
  const normImg = normCtx.createImageData(NSIZE, NSIZE);
  const nd = normImg.data;
  const sampleH = (x: number, y: number) => {
    const wx = (x + NSIZE) % NSIZE;
    const wy = (y + NSIZE) % NSIZE;
    return hData[(wy * NSIZE + wx) * 4] / 255;
  };
  const strength = 2.6;
  for (let y = 0; y < NSIZE; y++) {
    for (let x = 0; x < NSIZE; x++) {
      const gx =
        sampleH(x + 1, y - 1) + 2 * sampleH(x + 1, y) + sampleH(x + 1, y + 1) -
        (sampleH(x - 1, y - 1) + 2 * sampleH(x - 1, y) + sampleH(x - 1, y + 1));
      const gy =
        sampleH(x - 1, y + 1) + 2 * sampleH(x, y + 1) + sampleH(x + 1, y + 1) -
        (sampleH(x - 1, y - 1) + 2 * sampleH(x, y - 1) + sampleH(x + 1, y - 1));
      const nx = -gx * strength;
      const ny = -gy * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * NSIZE + x) * 4;
      nd[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;
    }
  }
  normCtx.putImageData(normImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(ncNorm);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(54, 34);
  normalMap.anisotropy = maxAnisotropy;

  // 2b. Pitch-matched 1024x512 linear roughnessMap (matte velvety grass 0.78-0.93, zero plastic gloss, ALL chalk markings 0.97)
  const rc = document.createElement("canvas");
  rc.width = 1024;
  rc.height = 512;
  const rctx = rc.getContext("2d")!;
  const rsx = rc.width / totalPitchW;
  const rsy = rc.height / H;
  rctx.scale(rsx, rsy);
  rctx.translate(M, 0);
  // Matte outer apron grass (~0.93)
  rctx.fillStyle = "rgb(237,237,237)";
  rctx.fillRect(-M, 0, totalPitchW, H);
  // Light stripes catch subtle natural diffuse sheen (~0.79-0.83), dark stripes stay rich matte (~0.90-0.94)
  for (let i = 0; i < stripes; i++) {
    const meta = stripeMeta[i];
    const v = Math.round(
      Math.max(196, Math.min(244, (meta.isLight ? 204 : 234) + (1 - meta.brightMul) * 65))
    );
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(i * stripeW, 0, stripeW + 0.8, H);
  }
  // Natural turf micro-roughness variation
  for (let i = 0; i < 8500; i++) {
    const px = -M + rnd() * totalPitchW;
    const py = rnd() * H;
    const v = 194 + Math.floor(rnd() * 50);
    rctx.fillStyle = `rgba(${v},${v},${v},0.2)`;
    rctx.fillRect(px, py, 6 + rnd() * 20, 5 + rnd() * 16);
  }
  // ALL football chalk markings at bone-dry matte chalk roughness (~0.97)
  rctx.strokeStyle = "rgb(248,248,248)";
  rctx.fillStyle = "rgb(248,248,248)";
  rctx.lineWidth = lineW + 2.4;
  rctx.strokeRect(halfLW, halfLW, W - lineW, H - lineW);
  rctx.beginPath();
  rctx.moveTo(W / 2, halfLW);
  rctx.lineTo(W / 2, H - halfLW);
  rctx.stroke();
  rctx.beginPath();
  rctx.arc(W / 2, GY, centerR, 0, Math.PI * 2);
  rctx.stroke();
  rctx.strokeRect(halfLW, GY - penBoxHalfH, penBoxW, penBoxHalfH * 2);
  rctx.strokeRect(W - halfLW - penBoxW, GY - penBoxHalfH, penBoxW, penBoxHalfH * 2);
  rctx.strokeRect(halfLW, GY - goalBoxHalfH, goalBoxW, goalBoxHalfH * 2);
  rctx.strokeRect(W - halfLW - goalBoxW, GY - goalBoxHalfH, goalBoxW, goalBoxHalfH * 2);
  const arcDxR = halfLW + penBoxW - penSpotDist;
  const arcHalfAngR = Math.acos(Math.max(-1, Math.min(1, arcDxR / centerR)));
  rctx.beginPath();
  rctx.arc(penSpotDist, GY, centerR, -arcHalfAngR, arcHalfAngR);
  rctx.stroke();
  rctx.beginPath();
  rctx.arc(W - penSpotDist, GY, centerR, Math.PI - arcHalfAngR, Math.PI + arcHalfAngR);
  rctx.stroke();
  rctx.beginPath();
  rctx.arc(halfLW, halfLW, cornerR, 0, Math.PI / 2);
  rctx.stroke();
  rctx.beginPath();
  rctx.arc(W - halfLW, halfLW, cornerR, Math.PI / 2, Math.PI);
  rctx.stroke();
  rctx.beginPath();
  rctx.arc(W - halfLW, H - halfLW, cornerR, Math.PI, Math.PI * 1.5);
  rctx.stroke();
  rctx.beginPath();
  rctx.arc(halfLW, H - halfLW, cornerR, Math.PI * 1.5, Math.PI * 2);
  rctx.stroke();
  for (const sxPos of [penSpotDist, W - penSpotDist, W / 2]) {
    rctx.beginPath();
    rctx.arc(sxPos, GY, spotR + 1, 0, Math.PI * 2);
    rctx.fill();
  }

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.anisotropy = maxAnisotropy;

  // 2c. Dedicated 1024x512 Stadium Bowl & Touchline Contact Ambient Occlusion Map (linear NoColorSpace)
  const aoc = document.createElement("canvas");
  aoc.width = 1024;
  aoc.height = 512;
  const aoctx = aoc.getContext("2d")!;
  aoctx.fillStyle = "rgb(255,255,255)";
  aoctx.fillRect(0, 0, 1024, 512);
  // Soft stadium bowl overhang AO darkening gently near perimeter touchlines and goal ends
  const aoTop = aoctx.createLinearGradient(0, 0, 0, 86);
  aoTop.addColorStop(0, "rgb(142,142,142)");
  aoTop.addColorStop(0.5, "rgb(220,220,220)");
  aoTop.addColorStop(1, "rgba(255,255,255,0)");
  aoctx.fillStyle = aoTop;
  aoctx.fillRect(0, 0, 1024, 86);
  const aoBot = aoctx.createLinearGradient(0, 512, 0, 444);
  aoBot.addColorStop(0, "rgb(165,165,165)");
  aoBot.addColorStop(0.55, "rgb(228,228,228)");
  aoBot.addColorStop(1, "rgba(255,255,255,0)");
  aoctx.fillStyle = aoBot;
  aoctx.fillRect(0, 444, 1024, 68);
  const aoLeft = aoctx.createLinearGradient(0, 0, 74, 0);
  aoLeft.addColorStop(0, "rgb(154,154,154)");
  aoLeft.addColorStop(1, "rgba(255,255,255,0)");
  aoctx.fillStyle = aoLeft;
  aoctx.fillRect(0, 0, 74, 512);
  const aoRight = aoctx.createLinearGradient(1024, 0, 950, 0);
  aoRight.addColorStop(0, "rgb(154,154,154)");
  aoRight.addColorStop(1, "rgba(255,255,255,0)");
  aoctx.fillStyle = aoRight;
  aoctx.fillRect(950, 0, 74, 512);
  // Subtle goal-net & goalpost ground contact AO shadows behind each goal line
  for (const gxPx of [14, 1010]) {
    const goalAO = aoctx.createRadialGradient(gxPx, 256, 8, gxPx, 256, 48);
    goalAO.addColorStop(0, "rgba(128,128,128,0.62)");
    goalAO.addColorStop(1, "rgba(255,255,255,0)");
    aoctx.fillStyle = goalAO;
    aoctx.fillRect(gxPx - 52, 204, 104, 104);
  }
  const aoMap = new THREE.CanvasTexture(aoc);
  aoMap.anisotropy = maxAnisotropy;

  // 3. Natural Olive-Meadow Perimeter Turf Apron (seamless stadium surround)
  const apc = document.createElement("canvas");
  apc.width = 1024;
  apc.height = 512;
  const apctx = apc.getContext("2d")!;
  apctx.fillStyle = "#3c5d22";
  apctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 16; i++) {
    apctx.fillStyle = i % 2 === 0 ? "rgba(185,220,120,0.04)" : "rgba(14,28,8,0.05)";
    apctx.fillRect((i * 1024) / 16, 0, 1024 / 16, 512);
  }
  for (let i = 0; i < 12000; i++) {
    apctx.fillStyle =
      rnd() > 0.5 ? "rgba(170,210,104,0.05)" : "rgba(16,32,8,0.08)";
    apctx.fillRect(rnd() * 1024, rnd() * 512, 2, 2);
  }
  // Dark concrete track border right against the midnight-navy LED boards
  apctx.strokeStyle = "rgba(48, 56, 72, 0.72)";
  apctx.lineWidth = 16;
  apctx.strokeRect(8, 8, 1008, 496);
  apctx.strokeStyle = "rgba(220, 228, 236, 0.22)";
  apctx.lineWidth = 2;
  apctx.strokeRect(28, 24, 968, 464);
  const apronMap = new THREE.CanvasTexture(apc);
  apronMap.colorSpace = THREE.SRGBColorSpace;
  apronMap.anisotropy = maxAnisotropy;

  // 4. Diamond-mesh Goal Net texture
  const nc = document.createElement("canvas");
  nc.width = 128;
  nc.height = 128;
  const nctx = nc.getContext("2d")!;
  nctx.clearRect(0, 0, 128, 128);
  nctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
  nctx.lineWidth = 3;
  for (let x = -128; x < 256; x += 16) {
    nctx.beginPath();
    nctx.moveTo(x, 0);
    nctx.lineTo(x + 128, 128);
    nctx.stroke();
    nctx.beginPath();
    nctx.moveTo(x + 128, 0);
    nctx.lineTo(x, 128);
    nctx.stroke();
  }
  const netMap = new THREE.CanvasTexture(nc);
  netMap.colorSpace = THREE.SRGBColorSpace;
  netMap.wrapS = THREE.RepeatWrapping;
  netMap.wrapT = THREE.RepeatWrapping;
  netMap.repeat.set(14, 5);

  // 5. Sleek eFootball geometric match ball (silver-white, royal navy & electric yellow)
  const blc = document.createElement("canvas");
  blc.width = 512;
  blc.height = 256;
  const blctx = blc.getContext("2d")!;
  blctx.fillStyle = "#e2e6ea";
  blctx.fillRect(0, 0, 512, 256);

  // Subtle geometric seam lines
  blctx.strokeStyle = "rgba(40, 52, 72, 0.34)";
  blctx.lineWidth = 3;
  for (let gx = 0; gx <= 512; gx += 64) {
    blctx.beginPath();
    blctx.moveTo(gx, 0);
    blctx.lineTo(gx, 256);
    blctx.stroke();
  }
  for (let gy = 0; gy <= 256; gy += 64) {
    blctx.beginPath();
    blctx.moveTo(0, gy);
    blctx.lineTo(512, gy);
    blctx.stroke();
  }

  // Bold royal navy & electric yellow angular speed shards (matching close-up photo)
  for (let k = 0; k < 6; k++) {
    const ox = k * 88;
    const oy = (k % 2) * 58 + 30;
    blctx.fillStyle = "#16217d";
    blctx.beginPath();
    blctx.moveTo(ox, oy);
    blctx.lineTo(ox + 48, oy - 16);
    blctx.lineTo(ox + 34, oy + 26);
    blctx.lineTo(ox - 8, oy + 34);
    blctx.closePath();
    blctx.fill();

    blctx.fillStyle = "#f2e81c";
    blctx.beginPath();
    blctx.moveTo(ox + 26, oy + 12);
    blctx.lineTo(ox + 68, oy + 2);
    blctx.lineTo(ox + 54, oy + 34);
    blctx.lineTo(ox + 18, oy + 36);
    blctx.closePath();
    blctx.fill();

    blctx.fillStyle = "#16217d";
    blctx.beginPath();
    blctx.arc(ox + 42, oy + 112, 22, 0, Math.PI * 2);
    blctx.fill();
    blctx.fillStyle = "#e2e6ea";
    blctx.beginPath();
    blctx.arc(ox + 42, oy + 112, 13, 0, Math.PI * 2);
    blctx.fill();
    blctx.fillStyle = "#16217d";
    blctx.fillRect(ox + 26, oy + 109, 32, 6);
  }

  const ballMap = new THREE.CanvasTexture(blc);
  ballMap.colorSpace = THREE.SRGBColorSpace;
  ballMap.anisotropy = maxAnisotropy;

  // 6. Sleek Midnight-Navy & White Broadcast LED Perimeter Boards (matching reference)
  const mkAd = (bgNavy: string, accentBlue: string, label: string, repeatX: number) => {
    const ac = document.createElement("canvas");
    ac.width = 1024;
    ac.height = 128;
    const actx = ac.getContext("2d")!;
    actx.fillStyle = bgNavy;
    actx.fillRect(0, 0, 1024, 128);
    // Subtle deep metallic rail bands
    actx.fillStyle = accentBlue;
    actx.fillRect(0, 0, 1024, 16);
    actx.fillRect(0, 112, 1024, 16);
    actx.fillStyle = "rgba(255, 255, 255, 0.14)";
    actx.fillRect(0, 16, 1024, 3);
    actx.fillRect(0, 109, 1024, 3);

    // Repeating minimalist white broadcast emblem + crisp text panels
    actx.textAlign = "left";
    actx.textBaseline = "middle";
    for (let px = 38; px < 1000; px += 512) {
      // Crisp stylized swoosh accent
      actx.strokeStyle = "#f1f5f9";
      actx.lineWidth = 6;
      actx.lineCap = "round";
      actx.beginPath();
      actx.moveTo(px, 60);
      actx.quadraticCurveTo(px + 22, 92, px + 84, 52);
      actx.stroke();

      actx.font = "800 34px sans-serif";
      actx.fillStyle = "#f8fafc";
      actx.fillText(label, px + 108, 66);

      // Subtle vertical divider
      actx.fillStyle = "rgba(148, 163, 184, 0.35)";
      actx.fillRect(px + 454, 30, 3, 68);
    }

    const tex = new THREE.CanvasTexture(ac);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, 1);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const adMapHome = mkAd("#0a1228", "#101b3d", "eFOOTBALL.COM", 6);
  const adMapAway = mkAd("#0a1228", "#121f45", "eFOOTBALL.COM", 4);

  // 7. Deep Navy & Gold Club Level Ribbon Fascia (Camp Nou-inspired)
  const fc = document.createElement("canvas");
  fc.width = 1024;
  fc.height = 96;
  const fctx = fc.getContext("2d")!;
  fctx.fillStyle = "#0b1433";
  fctx.fillRect(0, 0, 1024, 96);
  // Crisp gold ribbon trims
  fctx.fillStyle = "#e0b422";
  fctx.fillRect(0, 0, 1024, 8);
  fctx.fillRect(0, 88, 1024, 8);
  // Subtle garnet/royal accent blocks
  for (let bx = 0; bx < 1024; bx += 256) {
    fctx.fillStyle = "#7a142e";
    fctx.fillRect(bx, 18, 22, 60);
    fctx.fillStyle = "#163580";
    fctx.fillRect(bx + 22, 18, 22, 60);
    fctx.font = "900 30px sans-serif";
    fctx.textAlign = "center";
    fctx.textBaseline = "middle";
    fctx.fillStyle = "#f4cf4a";
    fctx.fillText("eFOOTBALL", bx + 148, 50);
  }
  const fasciaMap = new THREE.CanvasTexture(fc);
  fasciaMap.colorSpace = THREE.SRGBColorSpace;
  fasciaMap.wrapS = THREE.RepeatWrapping;
  fasciaMap.repeat.set(3, 1);
  fasciaMap.anisotropy = maxAnisotropy;

  // 8. North Stand Deep Navy Seating Tier & Wide Cool-Grey Concrete Stair Aisles
  const mc = document.createElement("canvas");
  mc.width = 1024;
  mc.height = 256;
  const mctx = mc.getContext("2d")!;
  mctx.fillStyle = "#0e173a";
  mctx.fillRect(0, 0, 1024, 256);
  // Fine horizontal seat row depth striping
  for (let y = 0; y < 256; y += 12) {
    mctx.fillStyle = y % 24 === 0 ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.05)";
    mctx.fillRect(0, y, 1024, 5);
  }
  // Iconic wide grey concrete radial stair aisles dividing the crowd
  for (let x = 96; x < 1024; x += 192) {
    mctx.fillStyle = "#5b6476";
    mctx.fillRect(x - 16, 0, 32, 256);
    mctx.fillStyle = "rgba(0,0,0,0.28)";
    for (let y = 0; y < 256; y += 12) {
      mctx.fillRect(x - 16, y, 32, 3);
    }
    mctx.fillStyle = "#8a94a6";
    mctx.fillRect(x - 1, 0, 2, 256);
  }
  // Subtle gold stadium lettering band across upper navy seats
  mctx.font = "900 58px sans-serif";
  mctx.textAlign = "center";
  mctx.textBaseline = "middle";
  mctx.fillStyle = "rgba(240, 204, 72, 0.72)";
  mctx.fillText("STADIUM  •  eFOOTBALL", 512, 134);
  const northMosaicMap = new THREE.CanvasTexture(mc);
  northMosaicMap.colorSpace = THREE.SRGBColorSpace;
  northMosaicMap.anisotropy = maxAnisotropy;

  // 9. Corner Giant LED Jumbotron Screen Texture (deep navy & gold)
  const scCanvas = document.createElement("canvas");
  scCanvas.width = 512;
  scCanvas.height = 256;
  const scCtx = scCanvas.getContext("2d")!;
  const sg = scCtx.createLinearGradient(0, 0, 512, 256);
  sg.addColorStop(0, "#080f28");
  sg.addColorStop(0.55, "#122668");
  sg.addColorStop(1, "#070d20");
  scCtx.fillStyle = sg;
  scCtx.fillRect(0, 0, 512, 256);
  scCtx.strokeStyle = "#e0b422";
  scCtx.lineWidth = 8;
  scCtx.strokeRect(10, 10, 492, 236);
  scCtx.font = "900 46px sans-serif";
  scCtx.textAlign = "center";
  scCtx.textBaseline = "middle";
  scCtx.fillStyle = "#ffffff";
  scCtx.fillText("eFOOTBALL ARENA", 256, 114);
  scCtx.font = "800 28px sans-serif";
  scCtx.fillStyle = "#f4cf4a";
  scCtx.fillText("LIVE MATCH  •  WORLD STADIUM", 256, 178);
  const screenMap = new THREE.CanvasTexture(scCanvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = maxAnisotropy;

  // 10. Broadcast eFootball Sculpted Jersey Textures (Reference: Royal Blue & Crimson Red Vertical Stripes + Gold Collar/Crest)
  const drawCrestShield = (
    kctx: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    scale = 1
  ) => {
    kctx.save();
    kctx.translate(tx, ty);
    kctx.scale(scale, scale);
    // Shield outer gold rim
    kctx.fillStyle = "#c81d28";
    kctx.beginPath();
    kctx.moveTo(-13, -14);
    kctx.lineTo(13, -14);
    kctx.lineTo(12, 3);
    kctx.lineTo(0, 17);
    kctx.lineTo(-12, 3);
    kctx.closePath();
    kctx.fill();
    // Blue inner diagonal stripe + gold star
    kctx.save();
    kctx.clip();
    kctx.fillStyle = "#0e43a8";
    kctx.fillRect(-13, -14, 13, 32);
    kctx.fillStyle = "#e6c35c";
    kctx.beginPath();
    kctx.arc(0, -1, 5.2, 0, Math.PI * 2);
    kctx.fill();
    kctx.fillStyle = "#9e151f";
    kctx.beginPath();
    kctx.arc(0, -1, 2.7, 0, Math.PI * 2);
    kctx.fill();
    kctx.restore();
    kctx.strokeStyle = "#e8c868";
    kctx.lineWidth = 2.6;
    kctx.stroke();
    kctx.restore();
  };

  const mkBlueRedStripedKit = () => {
    const kc = document.createElement("canvas");
    kc.width = 256;
    kc.height = 256;
    const kctx = kc.getContext("2d")!;

    // Rich royal blue base
    kctx.fillStyle = "#0f48b2";
    kctx.fillRect(0, 0, 256, 256);

    // Crisp vertical crimson red stripes matching reference jersey
    const stripeCount = 7;
    const stripeW = 256 / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      if (i % 2 === 1) {
        const sx = i * stripeW;
        const sg = kctx.createLinearGradient(sx, 0, sx + stripeW, 0);
        sg.addColorStop(0, "#a81520");
        sg.addColorStop(0.5, "#cc1f2b");
        sg.addColorStop(1, "#a2131e");
        kctx.fillStyle = sg;
        kctx.fillRect(sx, 0, stripeW, 256);
      } else {
        const sx = i * stripeW;
        const bg = kctx.createLinearGradient(sx, 0, sx + stripeW, 0);
        bg.addColorStop(0, "#0b3a94");
        bg.addColorStop(0.5, "#1555c9");
        bg.addColorStop(1, "#0b3a94");
        kctx.fillStyle = bg;
        kctx.fillRect(sx, 0, stripeW, 256);
      }
    }

    // Subtle vertical waist & chest contour shading for natural 3D volume
    const sideL = kctx.createLinearGradient(0, 0, 56, 0);
    sideL.addColorStop(0, "rgba(0,0,0,0.34)");
    sideL.addColorStop(1, "rgba(0,0,0,0)");
    kctx.fillStyle = sideL;
    kctx.fillRect(0, 0, 56, 256);
    const sideR = kctx.createLinearGradient(256, 0, 200, 0);
    sideR.addColorStop(0, "rgba(0,0,0,0.34)");
    sideR.addColorStop(1, "rgba(0,0,0,0)");
    kctx.fillStyle = sideR;
    kctx.fillRect(200, 0, 56, 256);
    const topV = kctx.createLinearGradient(0, 0, 0, 256);
    topV.addColorStop(0, "rgba(255,255,255,0.08)");
    topV.addColorStop(0.55, "rgba(0,0,0,0)");
    topV.addColorStop(1, "rgba(0,0,0,0.22)");
    kctx.fillStyle = topV;
    kctx.fillRect(0, 0, 256, 256);

    // Subtle silver triple shoulder accent stripes
    kctx.fillStyle = "rgba(218,225,235,0.88)";
    for (const y of [6, 13, 20]) {
      kctx.fillRect(0, y, 56, 3.2);
      kctx.fillRect(200, y, 56, 3.2);
    }

    // Fine fabric crease lines
    kctx.strokeStyle = "rgba(0,0,0,0.13)";
    kctx.lineWidth = 3;
    for (const [x1, y1, cx1, cy1, x2, y2] of [
      [78, 176, 118, 194, 158, 178],
      [72, 214, 128, 224, 184, 210],
    ]) {
      kctx.beginPath();
      kctx.moveTo(x1, y1);
      kctx.quadraticCurveTo(cx1, cy1, x2, y2);
      kctx.stroke();
    }

    // Gold/cream rounded crew-neck collar trim
    kctx.fillStyle = "rgba(8,14,38,0.64)";
    kctx.beginPath();
    kctx.arc(128, 2, 34, 0, Math.PI, false);
    kctx.fill();
    kctx.strokeStyle = "#dfd096";
    kctx.lineWidth = 7.5;
    kctx.beginPath();
    kctx.arc(128, 2, 36, 0, Math.PI, false);
    kctx.stroke();

    // Subtle bottom royal-blue hem trim
    kctx.fillStyle = "#0a327d";
    kctx.fillRect(0, 244, 256, 12);

    // Breathable athletic micro-mesh weave + double-needle stitching
    kctx.fillStyle = "rgba(255,255,255,0.032)";
    for (let y = 0; y < 256; y += 5) kctx.fillRect(0, y, 256, 1.1);
    kctx.fillStyle = "rgba(0,0,0,0.04)";
    for (let x = 0; x < 256; x += 6) kctx.fillRect(x, 0, 1, 256);

    // Small gold three-bar athletic logo on right chest
    kctx.save();
    kctx.translate(92, 82);
    kctx.fillStyle = "#e8c868";
    kctx.beginPath();
    kctx.moveTo(-10, 6);
    kctx.lineTo(-4, 6);
    kctx.lineTo(-7, 0);
    kctx.closePath();
    kctx.fill();
    kctx.beginPath();
    kctx.moveTo(-2, 6);
    kctx.lineTo(4, 6);
    kctx.lineTo(-2, -5);
    kctx.closePath();
    kctx.fill();
    kctx.beginPath();
    kctx.moveTo(6, 6);
    kctx.lineTo(12, 6);
    kctx.lineTo(4, -9);
    kctx.closePath();
    kctx.fill();
    kctx.restore();

    // Detailed red/blue/gold shield crest on left chest
    drawCrestShield(kctx, 166, 80, 1.0);

    const tex = new THREE.CanvasTexture(kc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const mkAwayRefStripedKit = () => {
    const kc = document.createElement("canvas");
    kc.width = 256;
    kc.height = 256;
    const kctx = kc.getContext("2d")!;
    // Crisp pearl-white base with matching blue & crimson central vertical stripe
    kctx.fillStyle = "#e8edf3";
    kctx.fillRect(0, 0, 256, 256);
    kctx.fillStyle = "#0e43a8";
    kctx.fillRect(102, 0, 26, 256);
    kctx.fillStyle = "#c81d28";
    kctx.fillRect(128, 0, 26, 256);
    // Subtle silver/blue side contour
    const sideL = kctx.createLinearGradient(0, 0, 56, 0);
    sideL.addColorStop(0, "rgba(0,0,0,0.22)");
    sideL.addColorStop(1, "rgba(0,0,0,0)");
    kctx.fillStyle = sideL;
    kctx.fillRect(0, 0, 56, 256);
    const sideR = kctx.createLinearGradient(256, 0, 200, 0);
    sideR.addColorStop(0, "rgba(0,0,0,0.22)");
    sideR.addColorStop(1, "rgba(0,0,0,0)");
    kctx.fillStyle = sideR;
    kctx.fillRect(200, 0, 56, 256);
    // Blue/red shoulder stripes
    kctx.fillStyle = "#0e43a8";
    for (const y of [6, 13, 20]) {
      kctx.fillRect(0, y, 56, 3.2);
      kctx.fillRect(200, y, 56, 3.2);
    }
    // Gold crew-neck trim
    kctx.fillStyle = "rgba(15,23,42,0.45)";
    kctx.beginPath();
    kctx.arc(128, 2, 34, 0, Math.PI, false);
    kctx.fill();
    kctx.strokeStyle = "#d9c275";
    kctx.lineWidth = 7.5;
    kctx.beginPath();
    kctx.arc(128, 2, 36, 0, Math.PI, false);
    kctx.stroke();
    kctx.fillStyle = "#0e43a8";
    kctx.fillRect(0, 244, 256, 12);
    drawCrestShield(kctx, 174, 80, 0.96);

    const tex = new THREE.CanvasTexture(kc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const mkKit = (primary: string, secondary: string, trim: string, crestAccent: string, darkInk = false) => {
    const kc = document.createElement("canvas");
    kc.width = 256;
    kc.height = 256;
    const kctx = kc.getContext("2d")!;
    const bg = kctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, primary);
    bg.addColorStop(0.65, primary);
    bg.addColorStop(1, secondary);
    kctx.fillStyle = bg;
    kctx.fillRect(0, 0, 256, 256);

    const sideL = kctx.createLinearGradient(0, 0, 56, 0);
    sideL.addColorStop(0, "rgba(0,0,0,0.22)");
    sideL.addColorStop(1, "rgba(0,0,0,0)");
    kctx.fillStyle = sideL;
    kctx.fillRect(0, 0, 56, 256);
    const sideR = kctx.createLinearGradient(256, 0, 200, 0);
    sideR.addColorStop(0, "rgba(0,0,0,0.22)");
    sideR.addColorStop(1, "rgba(0,0,0,0)");
    kctx.fillStyle = sideR;
    kctx.fillRect(200, 0, 56, 256);

    kctx.strokeStyle = darkInk ? "rgba(0,0,0,0.1)" : "rgba(0,0,0,0.12)";
    kctx.lineWidth = 4;
    for (const [x1, y1, cx1, cy1, x2, y2] of [
      [88, 178, 118, 196, 152, 182],
      [78, 212, 126, 224, 174, 206],
    ]) {
      kctx.beginPath();
      kctx.moveTo(x1, y1);
      kctx.quadraticCurveTo(cx1, cy1, x2, y2);
      kctx.stroke();
    }

    kctx.fillStyle = trim;
    kctx.fillRect(0, 240, 256, 16);
    kctx.strokeStyle = trim;
    kctx.lineWidth = 8;
    kctx.beginPath();
    kctx.arc(128, 2, 36, 0, Math.PI, false);
    kctx.stroke();

    kctx.fillStyle = crestAccent;
    kctx.beginPath();
    kctx.arc(166, 80, 11, 0, Math.PI * 2);
    kctx.fill();

    const tex = new THREE.CanvasTexture(kc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  return {
    map,
    bumpMap,
    normalMap,
    roughnessMap,
    aoMap,
    netMap,
    ballMap,
    adMapHome,
    adMapAway,
    apronMap,
    fasciaMap,
    screenMap,
    northMosaicMap,
    kitHomeMap: mkBlueRedStripedKit(),
    kitAwayMap: mkAwayRefStripedKit(),
    kitGkHomeMap: mkKit("#0ed3b0", "#089079", "#0c1e74", "#e8c868", false),
    kitGkAwayMap: mkKit("#ff6422", "#be3d0a", "#ffffff", "#0f172a", false),
  };
}

export function createNumberBadgeTexture(
  num: number,
  darkInk = false,
  inkHex?: string
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.font = "900 88px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 11;
  ctx.strokeStyle = inkHex
    ? "rgba(255,255,255,0.92)"
    : darkInk
      ? "rgba(255,255,255,0.88)"
      : "rgba(0,0,0,0.72)";
  ctx.strokeText(String(num), 64, 66);
  ctx.fillStyle = inkHex || (darkInk ? "#1f2937" : "#ffffff");
  ctx.fillText(String(num), 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildStadiumEnvironment(
  sc: THREE.Scene,
  W: number,
  H: number,
  M: number,
  S: number,
  textures: PitchTextures
) {
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Evening / Floodlit Stadium Sky Dome (matches deep navy stadium bowl atmosphere)
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 64;
  skyCanvas.height = 256;
  const sctx = skyCanvas.getContext("2d")!;
  const sg = sctx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0, "#040814");
  sg.addColorStop(0.38, "#09132b");
  sg.addColorStop(0.72, "#142347");
  sg.addColorStop(0.9, "#1c2d52");
  sg.addColorStop(1, "#111b33");
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 64, 256);
  const skyTexNight = new THREE.CanvasTexture(skyCanvas);
  skyTexNight.colorSpace = THREE.SRGBColorSpace;
  disposables.push(skyTexNight);

  const daySkyCanvas = document.createElement("canvas");
  daySkyCanvas.width = 64;
  daySkyCanvas.height = 256;
  const dsctx = daySkyCanvas.getContext("2d")!;
  const dsg = dsctx.createLinearGradient(0, 0, 0, 256);
  dsg.addColorStop(0, "#3b82d6");
  dsg.addColorStop(0.42, "#7ab4ec");
  dsg.addColorStop(0.78, "#c2ddf5");
  dsg.addColorStop(0.95, "#e6f1fa");
  dsg.addColorStop(1, "#c8dce8");
  dsctx.fillStyle = dsg;
  dsctx.fillRect(0, 0, 64, 256);
  const skyTexDay = new THREE.CanvasTexture(daySkyCanvas);
  skyTexDay.colorSpace = THREE.SRGBColorSpace;
  disposables.push(skyTexDay);

  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: skyTexNight,
    side: THREE.BackSide,
    fog: false,
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(860, 24, 16),
    skyDomeMat
  );
  skyDome.name = "skyDome";
  sc.add(skyDome);

  // 2. Iconic Emirates Crimson Synthetic Perimeter Track Apron
  const apronW = (W + 2 * M) * S + 22;
  const apronD = H * S + 18;
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(apronW, apronD),
    new THREE.MeshStandardMaterial({
      map: textures.apronMap,
      roughness: 0.78,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  apron.receiveShadow = true;
  sc.add(apron);

  // Thin crisp white touchline apron trim border around the grass
  const pitchEdgeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const pw = (W + 2 * M) * S;
  const pd = H * S;
  for (const sz of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.6, 0.25), pitchEdgeMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, -0.008, sz * (pd / 2 + 0.12));
    sc.add(strip);
  }

  // 3. Arsenal Crimson & White LED Perimeter Advertising Boards
  const adH = 1.7;
  const adMatHome = new THREE.MeshStandardMaterial({
    map: textures.adMapHome,
    emissiveMap: textures.adMapHome,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.52,
    roughness: 0.42,
  });
  const adMatAway = new THREE.MeshStandardMaterial({
    map: textures.adMapAway,
    emissiveMap: textures.adMapAway,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.46,
    roughness: 0.42,
  });

  const northBoardZ = -((H / 2) * S + 5.4);
  const northBoard = new THREE.Mesh(
    new THREE.BoxGeometry(pw + 12, adH, 0.45),
    adMatHome
  );
  northBoard.position.set(0, adH / 2, northBoardZ);
  sc.add(northBoard);

  for (const side of [-1, 1]) {
    const endBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, adH, pd + 8),
      adMatAway
    );
    endBoard.position.set(side * ((W / 2 + M) * S + 3.0), adH / 2, 0);
    sc.add(endBoard);
  }

  // 4. Deep Navy Team Dugouts & Central Tunnel
  const dugoutRedMat = new THREE.MeshStandardMaterial({ color: 0x101d4f, roughness: 0.48 });
  const dugoutFrameMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.65,
    roughness: 0.28,
  });
  const dugoutGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.32,
    roughness: 0.12,
    metalness: 0.2,
    depthWrite: false,
  });

  for (const side of [-1, 1]) {
    const dg = new THREE.Group();
    dg.position.set(side * 16.5, 0, northBoardZ + 1.15);
    // Raised plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.25, 1.8), dugoutFrameMat);
    base.position.y = 0.125;
    dg.add(base);
    // Red padded seats bench
    const seats = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.72, 0.8), dugoutRedMat);
    seats.position.set(0, 0.61, -0.3);
    dg.add(seats);
    // Rear backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.25, 0.18), dugoutRedMat);
    back.position.set(0, 1.15, -0.68);
    dg.add(back);
    // Glass canopy shell
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.14, 1.65), dugoutGlassMat);
    roof.position.set(0, 2.05, 0.05);
    roof.rotation.x = 0.14;
    dg.add(roof);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.9, 0.1), dugoutGlassMat);
    backGlass.position.set(0, 1.1, -0.82);
    dg.add(backGlass);
    for (const px of [-4.5, 0, 4.5]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.05, 0.16), dugoutFrameMat);
      rib.position.set(px, 1.05, -0.78);
      dg.add(rib);
    }
    sc.add(dg);
  }

  // Central Players Tunnel Archway
  const tunnel = new THREE.Group();
  tunnel.position.set(0, 0, northBoardZ - 0.5);
  const tunnelDark = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.6, 2.8),
    new THREE.MeshBasicMaterial({ color: 0x05070c })
  );
  tunnelDark.position.y = 1.8;
  tunnel.add(tunnelDark);
  const tunnelArch = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.9, 3.2), dugoutRedMat);
  tunnelArch.position.y = 3.85;
  tunnel.add(tunnelArch);
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 3.2), dugoutFrameMat);
    pillar.position.set(sx * 3.9, 1.9, 0);
    tunnel.add(pillar);
  }
  sc.add(tunnel);

  // 5. Iconic Emirates Club Level White Ribbon Fascia (wraps North, West, East)
  const fasciaMat = new THREE.MeshStandardMaterial({
    map: textures.fasciaMap,
    emissiveMap: textures.fasciaMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.34,
    roughness: 0.3,
    metalness: 0.15,
  });
  const northStandZ = -((H / 2) * S + 19.6);
  const endStandX = (W / 2 + M) * S + 18.2;
  const bowlW = (W + 2 * M) * S + 44;

  // Elevated Gleaming White Club Level Ribbon Fascia (monumental stadium proportions)
  const northFascia = new THREE.Mesh(
    new THREE.BoxGeometry(bowlW, 2.5, 1.0),
    fasciaMat
  );
  northFascia.position.set(0, 14.0, northStandZ + 1.2);
  sc.add(northFascia);

  for (const side of [-1, 1]) {
    const endFascia = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 2.5, pd + 36),
      fasciaMat
    );
    endFascia.position.set(side * (endStandX - 1.5), 14.0, -2.5);
    sc.add(endFascia);
  }

  // Warm illuminated Executive Club Level Glass Concourse behind the ribbon
  const boxGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.45,
  });
  const northBoxes = new THREE.Mesh(new THREE.BoxGeometry(bowlW, 2.1, 0.55), boxGlassMat);
  northBoxes.position.set(0, 16.0, northStandZ + 0.3);
  sc.add(northBoxes);
  for (const side of [-1, 1]) {
    const endBoxes = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, pd + 34), boxGlassMat);
    endBoxes.position.set(side * (endStandX - 0.4), 16.0, -2.5);
    sc.add(endBoxes);
  }

  // 6. Monumental Deep Navy Seating Bowl & Concrete Stair Aisles
  const mosaicMat = new THREE.MeshStandardMaterial({
    map: textures.northMosaicMap,
    roughness: 0.84,
    metalness: 0.05,
  });
  const upperRedMat = new THREE.MeshStandardMaterial({
    color: 0x0e1840,
    roughness: 0.82,
    metalness: 0.05,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x475061,
    roughness: 0.72,
    metalness: 0.14,
  });

  // Back North Tier Wall showing deep navy seating bowl + grey radial stairs
  const northBackWall = new THREE.Mesh(
    new THREE.PlaneGeometry(bowlW - 6, 18.0),
    mosaicMat
  );
  northBackWall.position.set(0, 26.2, northStandZ - 11.2);
  northBackWall.rotation.x = 0.24;
  sc.add(northBackWall);

  // Towering Outer Stadium Concrete/Glass Shell wrapping the entire bowl
  const northShell = new THREE.Mesh(
    new THREE.BoxGeometry(bowlW + 14, 38, 2.6),
    concreteMat
  );
  northShell.position.set(0, 19, northStandZ - 15.6);
  sc.add(northShell);

  for (const side of [-1, 1]) {
    const endBackWall = new THREE.Mesh(
      new THREE.PlaneGeometry(pd + 36, 17.2),
      upperRedMat
    );
    endBackWall.position.set(side * (endStandX + 9.2), 25.4, -2.5);
    endBackWall.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    endBackWall.rotation.order = "YXZ";
    endBackWall.rotation.x = 0.24;
    sc.add(endBackWall);

    const endShell = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 37, pd + 46),
      concreteMat
    );
    endShell.position.set(side * (endStandX + 13.4), 18.5, -2.5);
    sc.add(endShell);
  }

  // Grand Curved Corner Bowl Infills (connects North Stand seamlessly to West & East Stands)
  for (const sx of [-1, 1]) {
    const cornerGroup = new THREE.Group();
    cornerGroup.position.set(sx * (endStandX - 2.0), 0, northStandZ + 1.0);
    cornerGroup.rotation.y = sx === -1 ? Math.PI / 4 : -Math.PI / 4;

    const cBase = new THREE.Mesh(new THREE.BoxGeometry(34, 14.0, 12), upperRedMat);
    cBase.position.set(0, 7.0, -6.0);
    cornerGroup.add(cBase);

    const cRibbon = new THREE.Mesh(new THREE.BoxGeometry(34.2, 2.5, 1.1), fasciaMat);
    cRibbon.position.set(0, 14.0, 0.2);
    cornerGroup.add(cRibbon);

    const cUpper = new THREE.Mesh(new THREE.BoxGeometry(34.2, 19.5, 11.5), upperRedMat);
    cUpper.position.set(0, 25.5, -8.5);
    cornerGroup.add(cUpper);

    // Oversized Iconic Emirates NW & NE Corner Giant LED Video Screens
    const screenFrame = new THREE.Mesh(
      new THREE.BoxGeometry(25.6, 13.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.72 })
    );
    screenFrame.position.set(0, 27.6, -2.2);
    cornerGroup.add(screenFrame);

    const screenFace = new THREE.Mesh(
      new THREE.PlaneGeometry(24.0, 11.8),
      new THREE.MeshBasicMaterial({ map: textures.screenMap })
    );
    screenFace.position.set(0, 27.6, -1.55);
    cornerGroup.add(screenFace);

    sc.add(cornerGroup);
  }

  // 7. Signature Monumental Emirates Sweeping White/Silver Cantilever Roof & Truss Arches
  const roofDeckMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b8,
    roughness: 0.42,
    metalness: 0.52,
  });
  const roofInnerMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    emissive: new THREE.Color(0x9fbce0),
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.25,
    transparent: true,
    opacity: 0.92,
  });
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.74,
  });
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xfffaf0 });

  // Segmented colossal wave-shaped North roof canopy (grand Emirates swoosh!)
  const roofSegments = 11;
  const segW = (bowlW + 38) / roofSegments;
  for (let i = 0; i < roofSegments; i++) {
    const t = i / (roofSegments - 1);
    const wave = Math.sin(t * Math.PI) * 5.2;
    const rx = -((bowlW + 38) / 2) + segW * (i + 0.5);
    const ry = 35.0 + wave;

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(segW + 0.45, 1.15, 29),
      roofDeckMat
    );
    deck.position.set(rx, ry, northStandZ - 4.2);
    deck.rotation.x = 0.14;
    sc.add(deck);

    // Wide translucent inner polycarbonate skylight rim
    const innerLip = new THREE.Mesh(
      new THREE.BoxGeometry(segW + 0.4, 0.38, 8.2),
      roofInnerMat
    );
    innerLip.position.set(rx, ry - 1.15, northStandZ + 8.6);
    innerLip.rotation.x = 0.1;
    sc.add(innerLip);

    // Integrated stadium floodlight gantry under each roof bay
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(segW - 3.6, 0.65, 0.8),
      stripMat
    );
    lamp.position.set(rx, ry - 1.65, northStandZ + 11.4);
    sc.add(lamp);

    // Iconic white curved steel support struts along the sweeping roofline
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 3.2, 30),
      trussMat
    );
    rib.position.set(rx - segW / 2, ry + 1.65, northStandZ - 4.2);
    rib.rotation.x = 0.14;
    sc.add(rib);
  }

  // Twin colossal Emirates Primary White Tubular Arch Trusses towering over the bowl
  for (const offsetZ of [northStandZ - 2.0, northStandZ - 12.2]) {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-(bowlW / 2 + 18), 33.2, offsetZ),
      new THREE.Vector3(-(bowlW / 4), 42.2, offsetZ),
      new THREE.Vector3(0, 45.4, offsetZ),
      new THREE.Vector3(bowlW / 4, 42.2, offsetZ),
      new THREE.Vector3(bowlW / 2 + 18, 33.2, offsetZ),
    ]);
    const archMesh = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 36, 1.25, 8, false),
      trussMat
    );
    sc.add(archMesh);
  }

  // Towering Sweeping West & East End Roof Canopies
  for (const side of [-1, 1]) {
    const endRoof = new THREE.Mesh(
      new THREE.BoxGeometry(25, 1.15, pd + 46),
      roofDeckMat
    );
    endRoof.position.set(side * (endStandX + 3.2), 35.6, -2.5);
    endRoof.rotation.z = side * -0.14;
    sc.add(endRoof);

    const endLip = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.38, pd + 44),
      roofInnerMat
    );
    endLip.position.set(side * (endStandX - 7.8), 34.2, -2.5);
    sc.add(endLip);

    const endLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.65, pd + 32),
      stripMat
    );
    endLamp.position.set(side * (endStandX - 10.2), 33.6, -2.5);
    sc.add(endLamp);

    const endArch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (endStandX + 2.8), 33.2, -(pd / 2 + 21)),
      new THREE.Vector3(side * (endStandX + 2.8), 43.2, -2.5),
      new THREE.Vector3(side * (endStandX + 2.8), 33.2, pd / 2 + 15),
    ]);
    sc.add(new THREE.Mesh(new THREE.TubeGeometry(endArch, 28, 1.15, 8, false), trussMat));
  }

  // Soft Volumetric Floodlight Beams angled from the high Emirates roof eaves
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xeaf2ff,
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const sx of [-1, 1]) {
    const beamOrigin = new THREE.Group();
    beamOrigin.position.set(sx * (endStandX - 10), 34.0, northStandZ + 11);
    beamOrigin.lookAt(sx * 24, 0, 8);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(28, 86, 12, 1, true), beamMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.z = 43;
    beamOrigin.add(cone);
    sc.add(beamOrigin);
  }

  // 8. 4 Modern Navy & Gold Corner Flags
  const flagClothMat = new THREE.MeshStandardMaterial({
    color: 0x102168,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });
  const flagTipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });
  const flagPoleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.32,
  });
  const flags: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fg = new THREE.Group();
      fg.position.set(sx * ((W / 2) * S - 0.1), 0, sz * ((H / 2) * S - 0.1));
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6),
        flagPoleMat
      );
      pole.position.y = 1.15;
      fg.add(pole);

      const clothPivot = new THREE.Group();
      clothPivot.position.set(0, 1.98, 0);
      const redCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), flagClothMat);
      redCloth.position.x = 0.45;
      clothPivot.add(redCloth);
      const whiteStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.91, 0.14), flagTipMat);
      whiteStripe.position.set(0.45, 0, 0.01);
      clothPivot.add(whiteStripe);
      const whiteStripeBack = new THREE.Mesh(
        new THREE.PlaneGeometry(0.91, 0.14),
        flagTipMat
      );
      whiteStripeBack.position.set(0.45, 0, -0.01);
      clothPivot.add(whiteStripeBack);

      fg.add(clothPivot);
      flags.push(clothPivot);
      sc.add(fg);
    }
  }

  // 9. Complete 360° South Stand & Curved SW/SE Corners (kept below wide-cam sightline)
  const southBoardZ = (H / 2) * S + 5.4;
  const southBoard = new THREE.Mesh(
    new THREE.BoxGeometry(pw + 12, adH * 0.88, 0.45),
    adMatHome
  );
  southBoard.position.set(0, adH * 0.44, southBoardZ);
  sc.add(southBoard);

  const southBowlZ = (H / 2) * S + 14;
  for (let r = 0; r < 6; r++) {
    const ry = 0.9 + r * 1.15;
    const rz = southBowlZ + r * 2.1;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(bowlW - 4, ry, 2.05),
      upperRedMat
    );
    step.position.set(0, ry / 2, rz);
    sc.add(step);
  }
  const southFascia = new THREE.Mesh(
    new THREE.BoxGeometry(bowlW - 2, 1.85, 0.9),
    fasciaMat
  );
  southFascia.position.set(0, 8.2, southBowlZ + 12.6);
  sc.add(southFascia);

  const southBoxes = new THREE.Mesh(
    new THREE.BoxGeometry(bowlW - 2, 1.8, 0.6),
    boxGlassMat
  );
  southBoxes.position.set(0, 10.0, southBowlZ + 13.4);
  sc.add(southBoxes);

  // Outer South retaining shell pushed back so broadcast cameras stay unobstructed
  const southShell = new THREE.Mesh(
    new THREE.BoxGeometry(bowlW + 14, 15.5, 2.6),
    concreteMat
  );
  southShell.position.set(0, 7.75, southBowlZ + 38);
  sc.add(southShell);

  // Curved SW & SE corner infills connecting West/East stands smoothly to South Stand
  for (const sx of [-1, 1]) {
    const sCorner = new THREE.Group();
    sCorner.position.set(sx * (endStandX - 2.0), 0, southBowlZ - 1.5);
    sCorner.rotation.y = sx === -1 ? -Math.PI / 4 : Math.PI / 4;
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(30, 8.0, 10), upperRedMat);
    cBase.position.set(0, 4.0, 6.0);
    sCorner.add(cBase);
    const cRibbon = new THREE.Mesh(new THREE.BoxGeometry(30.2, 1.85, 1.0), fasciaMat);
    cRibbon.position.set(0, 8.2, 1.0);
    sCorner.add(cRibbon);
    sc.add(sCorner);
  }

  // 10. Four Monumental 3D Stadium Floodlight Pylons rising outside the corners
  const pylonSteelMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.34,
    metalness: 0.68,
  });
  const pylonHeadMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pylon = new THREE.Group();
      const px = sx * (endStandX + 16);
      const pz = sz === -1 ? northStandZ - 14 : southBowlZ + 14;
      pylon.position.set(px, 0, pz);
      pylon.lookAt(0, 12, 0);

      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.45, 56, 8),
        pylonSteelMat
      );
      mast.position.y = 28;
      pylon.add(mast);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(14, 6.5, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
      );
      head.position.set(0, 56.5, 0.5);
      pylon.add(head);

      const lampFace = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 5.2), pylonHeadMat);
      lampFace.position.set(0, 56.5, 1.25);
      pylon.add(lampFace);

      sc.add(pylon);
    }
  }

  // 11. Sculpted 3D Golden Championship Trophy & Marble Pedestal (visible on Intro & Menu)
  const trophyGroup = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.24,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd23f,
    roughness: 0.16,
    metalness: 0.94,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });
  const crimsonTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc8102e,
    roughness: 0.38,
    metalness: 0.25,
  });

  const plinthBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.7, 0.45, 24),
    marbleMat
  );
  plinthBase.position.y = 0.225;
  trophyGroup.add(plinthBase);

  const plinthCol = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.7, 1.7, 20),
    marbleMat
  );
  plinthCol.position.y = 1.3;
  trophyGroup.add(plinthCol);

  const plinthBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.56, 1.56, 0.22, 20),
    crimsonTrimMat
  );
  plinthBand.position.y = 2.04;
  trophyGroup.add(plinthBand);

  const trophyCup = new THREE.Group();
  trophyCup.position.y = 2.15;

  const cupProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.85, 0.0),
    new THREE.Vector2(0.76, 0.32),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.28, 1.45),
    new THREE.Vector2(0.55, 1.85),
    new THREE.Vector2(1.05, 2.75),
    new THREE.Vector2(1.18, 3.65),
    new THREE.Vector2(1.26, 3.85),
    new THREE.Vector2(1.08, 3.85),
    new THREE.Vector2(0.95, 3.1),
    new THREE.Vector2(0.0, 2.2),
  ];
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 28), goldMat);
  trophyCup.add(cupMesh);

  for (const side of [-1, 1]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.96, 3.35, 0),
      new THREE.Vector3(side * 1.65, 3.25, 0),
      new THREE.Vector3(side * 1.58, 2.45, 0),
      new THREE.Vector3(side * 0.72, 2.05, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 18, 0.11, 8, false), goldMat);
    trophyCup.add(handle);
  }
  const crownBall = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), goldMat);
  crownBall.position.y = 4.25;
  trophyCup.add(crownBall);

  trophyGroup.add(trophyCup);
  trophyGroup.position.set(0, 0, -4.6);
  trophyGroup.visible = false;
  sc.add(trophyGroup);

  return {
    flags,
    trophy: trophyGroup,
    trophyCup,
    applyLighting: (isDay: boolean) => {
      skyDomeMat.map = isDay ? skyTexDay : skyTexNight;
      skyDomeMat.needsUpdate = true;
      beamMat.opacity = isDay ? 0.0 : 0.055;
      adMatHome.emissiveIntensity = isDay ? 0.16 : 0.52;
      adMatAway.emissiveIntensity = isDay ? 0.14 : 0.46;
      fasciaMat.emissiveIntensity = isDay ? 0.12 : 0.34;
      boxGlassMat.emissiveIntensity = isDay ? 0.08 : 0.48;
      roofDeckMat.color.setHex(isDay ? 0xdbe4ef : 0x9aa6b8);
      roofInnerMat.color.setHex(isDay ? 0xf8fafc : 0xdbe4f0);
      roofInnerMat.emissiveIntensity = isDay ? 0.08 : 0.22;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Builds lush 3D instanced grass-blade tufts across the pitch, extra-dense around the
 * center spot, halfway line, center circle, and penalty lines — with chalk-frosted tinting
 * on blades intersecting white lines for close-up cutscene photorealism.
 */
export function build3DGrassField(W: number, H: number, S: number): THREE.InstancedMesh {
  const halfW = (W / 2) * S;
  const halfH = (H / 2) * S;
  const centerR = Math.round(H * (262 / 1904)) * S;
  const penBoxW = Math.round(W * (462 / 2940)) * S;
  const penBoxHalfH = Math.round(H * (564 / 1904)) * S;

  // Crossed-pair tapered curved grass tuft geometry with root-to-tip vertex color darkening
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const addBlade = (ox: number, oz: number, angleY: number, height: number, width: number, bend: number) => {
    const cos = Math.cos(angleY);
    const sin = Math.sin(angleY);
    const pt = (lx: number, ly: number, lz: number) => [
      ox + lx * cos - lz * sin,
      ly,
      oz + lx * sin + lz * cos,
    ];
    const p0 = pt(-width * 0.5, 0, 0);
    const p1 = pt(width * 0.5, 0, 0);
    const p2 = pt(0, height, bend);
    positions.push(...p0, ...p1, ...p2);
    uvs.push(0, 0, 1, 0, 0.5, 1);
    // Dark grounded root fading smoothly to sunlit grass tip
    colors.push(0.64, 0.72, 0.58, 0.64, 0.72, 0.58, 1.06, 1.08, 0.94);
  };
  addBlade(0, 0, 0, 0.135, 0.095, 0.042);
  addBlade(0.024, -0.02, 1.08, 0.118, 0.088, 0.036);
  addBlade(-0.028, 0.022, 2.25, 0.128, 0.092, 0.04);

  const tuftGeo = new THREE.BufferGeometry();
  tuftGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  tuftGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  tuftGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  tuftGeo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.08,
    side: THREE.DoubleSide,
  });

  // Deterministic placement: velvety short mowed tufts matched to natural alternating longitudinal stripes
  let seed = 9001;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const HERO_CENTER = 1650;
  const HERO_LINE = 1150;
  const FIELD_SCATTER = 1400;
  const total = HERO_CENTER + HERO_LINE + FIELD_SCATTER;
  const inst = new THREE.InstancedMesh(tuftGeo, mat, total);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const darkShades = [0x416823, 0x456e25, 0x497327, 0x3e6521, 0x467026];
  const lightShades = [0x58842f, 0x5d8b33, 0x629036, 0x55802d, 0x608d35];
  const chalkTint = new THREE.Color(0xf0f4eb);

  const onChalkLine = (x: number, z: number): boolean => {
    if (Math.abs(x) < 0.78) return true; // halfway line
    const d = Math.hypot(x, z);
    if (Math.abs(d - centerR) < 0.78) return true; // center circle
    if (d < 2.0) return true; // center spot
    if (Math.abs(Math.abs(x) - (halfW - penBoxW)) < 0.9 && Math.abs(z) < penBoxHalfH + 0.9) return true;
    if (Math.abs(Math.abs(z) - penBoxHalfH) < 0.9 && Math.abs(x) > halfW - penBoxW - 0.9) return true;
    if (Math.abs(Math.abs(x) - halfW) < 0.85 || Math.abs(Math.abs(z) - halfH) < 0.85) return true;
    return false;
  };

  let idx = 0;
  const place = (x: number, z: number, scaleY: number, scaleXZ: number, chalkProb = 0.78) => {
    const isLine = onChalkLine(x, z);
    dummy.position.set(x, isLine ? -0.028 : -0.015, z);
    dummy.rotation.set(
      (rnd() - 0.5) * 0.1,
      rnd() * Math.PI * 2,
      (rnd() - 0.5) * 0.1
    );
    dummy.scale.set(scaleXZ, isLine ? 0.18 : scaleY, scaleXZ);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);

    const stripeIndex = Math.floor(((x + halfW) / (halfW * 2)) * 18);
    const brightStripe = stripeIndex % 2 === 1;
    const palette = brightStripe ? lightShades : darkShades;
    color.setHex(palette[(rnd() * palette.length) | 0]);
    if (isLine && rnd() < chalkProb) {
      color.lerp(chalkTint, 0.78 + rnd() * 0.2);
    }
    inst.setColorAt(idx, color);
    idx++;
  };

  // 1. Dense flat-hugging manicured micro-turf right around the kickoff ball & center spot
  for (let i = 0; i < HERO_CENTER; i++) {
    const rad = Math.sqrt(rnd()) * 15.0;
    const ang = rnd() * Math.PI * 2;
    place(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.72 + rnd() * 0.48, 0.8 + rnd() * 0.45);
  }

  // 2. Subtle mowed tufts tracing the halfway line & center circle chalk edge
  for (let i = 0; i < HERO_LINE; i++) {
    if (i < 600) {
      const z = (rnd() - 0.5) * (halfH * 1.65);
      const x = (rnd() - 0.5) * 3.2;
      place(x, z, 0.7 + rnd() * 0.44, 0.82 + rnd() * 0.42);
    } else {
      const ang = rnd() * Math.PI * 2;
      const rad = centerR + (rnd() - 0.5) * 2.4;
      place(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.7 + rnd() * 0.42, 0.82 + rnd() * 0.42);
    }
  }

  // 3. Even full-pitch micro-texture coverage preserving a completely flat playing carpet
  for (let i = 0; i < FIELD_SCATTER; i++) {
    const x = (rnd() - 0.5) * (halfW * 1.94);
    const z = (rnd() - 0.5) * (halfH * 1.92);
    place(x, z, 0.68 + rnd() * 0.42, 0.92 + rnd() * 0.48, 0.68);
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Builds crisp 3D white pitch marking strips raised slightly above the grass plane
 * so touchlines, boxes, halfway line, circles, arcs, spots, and technical areas
 * stay razor-sharp and unmistakable from every broadcast camera angle and lighting mood.
 */
export function build3DPitchLines(W: number, H: number, S: number): THREE.Group {
  const group = new THREE.Group();
  const halfW = (W / 2) * S;
  const halfH = (H / 2) * S;
  const lw = 0.9;
  const halfLW = lw / 2;
  const y = 0.032;

  const penBoxW = Math.round(W * (462 / 2940)) * S;
  const penBoxHalfH = Math.round(H * (564 / 1904)) * S;
  const goalBoxW = Math.round(W * (154 / 2940)) * S;
  const goalBoxHalfH = Math.round(H * (256 / 1904)) * S;
  const penSpotDist = Math.round(W * (308 / 2940)) * S;
  const centerR = Math.round(H * (262 / 1904)) * S;
  const cornerR = Math.round(H * (44 / 1904)) * S;
  const spotR = 1.75;

  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.22,
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const addRect = (cx: number, cz: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    m.receiveShadow = true;
    group.add(m);
  };

  const addArc = (
    cx: number,
    cz: number,
    radius: number,
    thetaStart: number,
    thetaLength: number,
    segments: number
  ) => {
    const geo = new THREE.RingGeometry(
      radius - halfLW,
      radius + halfLW,
      segments,
      1,
      thetaStart,
      thetaLength
    );
    const m = new THREE.Mesh(geo, lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    m.receiveShadow = true;
    group.add(m);
  };

  const addSpot = (cx: number, cz: number, r = spotR) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, cz);
    m.receiveShadow = true;
    group.add(m);
  };

  // Outer Touchlines (north & south) & Goal lines (west & east)
  addRect(0, -halfH + halfLW, halfW * 2, lw);
  addRect(0, halfH - halfLW, halfW * 2, lw);
  addRect(-halfW + halfLW, 0, lw, halfH * 2);
  addRect(halfW - halfLW, 0, lw, halfH * 2);

  // Halfway line
  addRect(0, 0, lw, halfH * 2 - lw);

  // Center circle & center spot
  addArc(0, 0, centerR, 0, Math.PI * 2, 72);
  addSpot(0, 0, spotR);

  // Left & Right Penalty areas (18-yard boxes)
  for (const side of [-1, 1]) {
    const goalX = side * (halfW - halfLW);
    const boxEdgeX = side * (halfW - halfLW - penBoxW);
    const midX = (goalX + boxEdgeX) / 2;
    addRect(boxEdgeX, 0, lw, penBoxHalfH * 2 + lw);
    addRect(midX, -penBoxHalfH, penBoxW + lw, lw);
    addRect(midX, penBoxHalfH, penBoxW + lw, lw);

    // Goal areas (6-yard boxes)
    const gBoxEdgeX = side * (halfW - halfLW - goalBoxW);
    const gMidX = (goalX + gBoxEdgeX) / 2;
    addRect(gBoxEdgeX, 0, lw, goalBoxHalfH * 2 + lw);
    addRect(gMidX, -goalBoxHalfH, goalBoxW + lw, lw);
    addRect(gMidX, goalBoxHalfH, goalBoxW + lw, lw);

    // Penalty spot
    const spotX = side * (halfW - penSpotDist);
    addSpot(spotX, 0, spotR);

    // Penalty arc (D) joined flush with penalty box outer line
    const arcDx = penBoxW + halfLW - penSpotDist;
    const arcHalfAngle = Math.acos(Math.max(-1, Math.min(1, arcDx / centerR)));
    if (side === -1) {
      addArc(spotX, 0, centerR, -arcHalfAngle, arcHalfAngle * 2, 32);
    } else {
      addArc(spotX, 0, centerR, Math.PI - arcHalfAngle, arcHalfAngle * 2, 32);
    }
  }

  // Four corner arcs (inside field corners, flush with touchlines & goal lines)
  addArc(-halfW + halfLW, -halfH + halfLW, cornerR, -Math.PI / 2, Math.PI / 2, 16);
  addArc(halfW - halfLW, -halfH + halfLW, cornerR, Math.PI, Math.PI / 2, 16);
  addArc(halfW - halfLW, halfH - halfLW, cornerR, Math.PI / 2, Math.PI / 2, 16);
  addArc(-halfW + halfLW, halfH - halfLW, cornerR, 0, Math.PI / 2, 16);

  // Authentic 9.15m corner-kick distance hash marks outside touchlines & goal lines
  const tickDist = centerR;
  const tickLen = 3.2;
  const tickGap = 1.2;
  for (const sz of [-1, 1]) {
    const zTick = sz * (halfH + tickGap + tickLen / 2);
    addRect(-halfW + halfLW + tickDist, zTick, lw * 0.78, tickLen);
    addRect(halfW - halfLW - tickDist, zTick, lw * 0.78, tickLen);
  }
  for (const sx of [-1, 1]) {
    const xTick = sx * (halfW + tickGap + tickLen / 2);
    addRect(xTick, -halfH + halfLW + tickDist, tickLen, lw * 0.78);
    addRect(xTick, halfH - halfLW - tickDist, tickLen, lw * 0.78);
  }

  // Dugout technical area outlines outside the north touchline
  const taW = 11.4;
  const taZFront = -halfH - 0.8;
  const taZBack = -halfH - 3.6;
  const taDepth = taZFront - taZBack;
  const taZMid = (taZFront + taZBack) / 2;
  const taLw = lw * 0.55;
  for (const side of [-1, 1]) {
    const cx = side * 16.5;
    addRect(cx, taZFront, taW, taLw);
    addRect(cx, taZBack, taW, taLw);
    addRect(cx - taW / 2, taZMid, taLw, taDepth);
    addRect(cx + taW / 2, taZMid, taLw, taDepth);
  }

  return group;
}

