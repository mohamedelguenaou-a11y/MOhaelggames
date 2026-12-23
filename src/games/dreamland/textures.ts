import * as THREE from "three";

export interface DreamTextures {
  checkeredTile: THREE.CanvasTexture;
  factoryFloor: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  tealWall: THREE.CanvasTexture;
  rainbowSign: THREE.CanvasTexture;
  bay09Sign: THREE.CanvasTexture;
  welcomeSign: THREE.CanvasTexture;
  dreamDollsSign: THREE.CanvasTexture;
  sector07Sign: THREE.CanvasTexture;
  yassinBadge: THREE.CanvasTexture;
  posterTex: THREE.CanvasTexture;
  kidBoxTex: THREE.CanvasTexture;
  conveyorTex: THREE.CanvasTexture;
  footprintsTex: THREE.CanvasTexture;
  vexorScreenTex: THREE.CanvasTexture;
  colorBoardTex: THREE.CanvasTexture;
  carouselSign: THREE.CanvasTexture;
  schoolBoard: THREE.CanvasTexture;
  blueLabSign: THREE.CanvasTexture;
  archiveSign: THREE.CanvasTexture;
  roomZeroSign: THREE.CanvasTexture;
  saveTerminalTex: THREE.CanvasTexture;
  noteTex: THREE.CanvasTexture;
  moonFace: THREE.CanvasTexture;
  vexorFace: THREE.CanvasTexture;
  grimlockFace: THREE.CanvasTexture;
  clockGear: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dust: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  // Upgraded PBR normal, roughness & AO maps
  concreteNormal: THREE.CanvasTexture;
  concreteRoughness: THREE.CanvasTexture;
  tileNormal: THREE.CanvasTexture;
  tileRoughness: THREE.CanvasTexture;
  brickNormal: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  skinRoughness: THREE.CanvasTexture;
  furBlueAlbedo: THREE.CanvasTexture;
  furAmberAlbedo: THREE.CanvasTexture;
  furNormal: THREE.CanvasTexture;
  furRoughness: THREE.CanvasTexture;
  metalRustAlbedo: THREE.CanvasTexture;
  metalNormal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  porcelainAlbedo: THREE.CanvasTexture;
  porcelainNormal: THREE.CanvasTexture;
  fabricRedAlbedo: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  // Detailed radial fibrous eye textures with bloodshot sclera
  eyeAmber: THREE.CanvasTexture;
  eyeBlue: THREE.CanvasTexture;
  eyeRed: THREE.CanvasTexture;
  eyeBear: THREE.CanvasTexture;
  puddleAlpha: THREE.CanvasTexture;
  lightConeTex: THREE.CanvasTexture;
  dataScreenTex: THREE.CanvasTexture;
  updateDataScreen: (t: number) => void;
  setAnisotropy: (aniso: number) => void;
  dispose: () => void;
}

function make(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grime(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, alpha = 0.28, seed = 42): void {
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(0,0,0,${(rnd() * alpha).toFixed(3)})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3.5, 1 + rnd() * 3.5);
  }
}

/**
 * Convert a grayscale height canvas into a true tangent-space RGB normal map canvas.
 * Ensures realistic micro-relief specular highlights under dynamic shadows & flashlights.
 */
function heightToNormalCanvas(src: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const srcCtx = src.getContext("2d")!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;
  const [out, outCtx] = make(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return out;
}

/**
 * Generates an anatomical fibrous horror eyeball equirectangular-style texture
 * centered on +Z/front UV so irises, limbal rings, capillaries & specular depth look lifelike.
 */
function buildEyeCanvas(
  scleraCol: string,
  irisOuter: string,
  irisInner: string,
  pupilRatio: number,
  veinCol: string,
  seed: number
): HTMLCanvasElement {
  const rnd = mulberry32(seed);
  const [c, x] = make(512, 256);
  // Base sclera
  x.fillStyle = scleraCol;
  x.fillRect(0, 0, 512, 256);

  // Subtle reddish bruising & sclera shadow toward poles
  const bg = x.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "rgba(75, 18, 18, 0.52)");
  bg.addColorStop(0.22, "rgba(95, 28, 22, 0.14)");
  bg.addColorStop(0.78, "rgba(95, 28, 22, 0.14)");
  bg.addColorStop(1, "rgba(65, 14, 14, 0.56)");
  x.fillStyle = bg;
  x.fillRect(0, 0, 512, 256);

  // Fine branching bloodshot capillaries radiating away from the center
  const cx = 256;
  const cy = 128;
  x.strokeStyle = veinCol;
  for (let v = 0; v < 42; v++) {
    const ang = rnd() * Math.PI * 2;
    const startR = 54 + rnd() * 28;
    let vx = cx + Math.cos(ang) * startR;
    let vy = cy + Math.sin(ang) * startR * 0.85;
    x.lineWidth = 0.6 + rnd() * 1.4;
    x.globalAlpha = 0.25 + rnd() * 0.45;
    x.beginPath();
    x.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      const jitter = (rnd() - 0.5) * 0.7;
      vx += Math.cos(ang + jitter) * (14 + rnd() * 18);
      vy += Math.sin(ang + jitter) * (12 + rnd() * 14);
      x.lineTo(vx, vy);
    }
    x.stroke();
  }
  x.globalAlpha = 1;

  // Dark limbal outer ring
  const irR = 58;
  const lim = x.createRadialGradient(cx, cy, irR * 0.55, cx, cy, irR * 1.06);
  lim.addColorStop(0, irisInner);
  lim.addColorStop(0.62, irisOuter);
  lim.addColorStop(0.88, "#090b10");
  lim.addColorStop(1, "rgba(9,11,16,0)");
  x.fillStyle = lim;
  x.beginPath();
  x.arc(cx, cy, irR * 1.06, 0, Math.PI * 2);
  x.fill();

  // Radial fibrous iris trabeculae strands
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2 + (rnd() - 0.5) * 0.04;
    const r0 = irR * pupilRatio * 0.92;
    const r1 = irR * (0.76 + rnd() * 0.2);
    x.strokeStyle = i % 3 === 0 ? irisInner : irisOuter;
    x.globalAlpha = 0.28 + rnd() * 0.45;
    x.lineWidth = 0.8 + rnd() * 1.3;
    x.beginPath();
    x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    x.lineTo(cx + Math.cos(a + 0.03) * r1, cy + Math.sin(a + 0.03) * r1);
    x.stroke();
  }
  x.globalAlpha = 1;

  // Inner collarette ring
  x.strokeStyle = irisInner;
  x.lineWidth = 2.2;
  x.globalAlpha = 0.6;
  x.beginPath();
  x.arc(cx, cy, irR * (pupilRatio + 0.2), 0, Math.PI * 2);
  x.stroke();
  x.globalAlpha = 1;

  // Deep abyssal pupil
  x.fillStyle = "#030305";
  x.beginPath();
  x.arc(cx, cy, irR * pupilRatio, 0, Math.PI * 2);
  x.fill();

  // Crisp subtle specular glint baked softly
  x.fillStyle = "rgba(255,255,255,0.22)";
  x.beginPath();
  x.ellipse(cx - 12, cy - 14, 7, 4, -0.5, 0, Math.PI * 2);
  x.fill();

  return c;
}

export function createDreamTextures(maxAniso: number, maxTexDim = 512): DreamTextures {
  const list: THREE.Texture[] = [];
  const aniso = Math.max(1, maxAniso);

  const fitCanvas = (c: HTMLCanvasElement): HTMLCanvasElement => {
    const largest = Math.max(c.width, c.height);
    if (largest <= maxTexDim) return c;
    const scale = maxTexDim / largest;
    const [out, ox] = make(Math.max(16, Math.round(c.width * scale)), Math.max(16, Math.round(c.height * scale)));
    ox.imageSmoothingEnabled = true;
    ox.imageSmoothingQuality = "medium";
    ox.drawImage(c, 0, 0, out.width, out.height);
    return out;
  };

  const reg = (c: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(fitCanvas(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    if (rx !== 1 || ry !== 1) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    list.push(t);
    return t;
  };

  const regLinear = (c: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(fitCanvas(c));
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = aniso;
    if (rx !== 1 || ry !== 1) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    list.push(t);
    return t;
  };

  // 1. Checkered red/blue/yellow/white playroom tile (512px high-detail with chipped edges & scuff marks)
  const [chC, chX] = make(512, 512);
  const [chH, chHX] = make(512, 512);
  const [chR, chRX] = make(512, 512);
  const colors = ["#c2bba8", "#214b88", "#8e2422", "#aa8929"];
  const chRnd = mulberry32(101);
  chHX.fillStyle = "#1d1d1d";
  chHX.fillRect(0, 0, 512, 512);
  chRX.fillStyle = "#d8d8d8";
  chRX.fillRect(0, 0, 512, 512);
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const tx = gx * 128;
      const ty = gy * 128;
      chX.fillStyle = colors[(gx + gy * 2) % 4];
      chX.fillRect(tx + 4, ty + 4, 120, 120);
      // Beveled tile sheen & staining
      const grad = chX.createLinearGradient(tx, ty, tx + 128, ty + 128);
      grad.addColorStop(0, "rgba(255,255,255,0.08)");
      grad.addColorStop(0.5, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.22)");
      chX.fillStyle = grad;
      chX.fillRect(tx + 4, ty + 4, 120, 120);
      chX.strokeStyle = "rgba(15,12,10,0.85)";
      chX.lineWidth = 7;
      chX.strokeRect(tx + 1, ty + 1, 126, 126);

      // Height tile face + subtle surface pitting
      const hv = 200 + Math.floor(chRnd() * 30);
      chHX.fillStyle = `rgb(${hv},${hv},${hv})`;
      chHX.fillRect(tx + 6, ty + 6, 116, 116);

      // Roughness variation (damp glossy center vs grimy edges)
      const rv = 70 + Math.floor(chRnd() * 90);
      chRX.fillStyle = `rgb(${rv},${rv},${rv})`;
      chRX.fillRect(tx + 8, ty + 8, 112, 112);

      // Fine hairline cracks on occasional tiles
      if (chRnd() > 0.55) {
        chX.strokeStyle = "rgba(12,10,9,0.55)";
        chHX.strokeStyle = "#222";
        chX.lineWidth = 1.6;
        chHX.lineWidth = 2.4;
        let cx = tx + 12 + chRnd() * 90;
        let cy = ty + 12 + chRnd() * 90;
        chX.beginPath();
        chHX.beginPath();
        chX.moveTo(cx, cy);
        chHX.moveTo(cx, cy);
        for (let s = 0; s < 4; s++) {
          cx += (chRnd() - 0.5) * 42;
          cy += (chRnd() - 0.5) * 42;
          chX.lineTo(cx, cy);
          chHX.lineTo(cx, cy);
        }
        chX.stroke();
        chHX.stroke();
      }
    }
  }
  grime(chX, 512, 512, 3400, 0.34, 102);
  const checkeredTile = reg(chC, 5, 5);
  const tileBump = regLinear(chH, 5, 5);
  const tileNormal = regLinear(heightToNormalCanvas(chH, 3.2), 5, 5);
  const tileRoughness = regLinear(chR, 5, 5);

  // 2. Worn wet industrial concrete factory floor (512px with oil puddles & expansion joints)
  const [ffC, ffX] = make(512, 512);
  const [ffH, ffHX] = make(512, 512);
  const [ffR, ffRX] = make(512, 512);
  const ffRnd = mulberry32(202);
  ffX.fillStyle = "#24292e";
  ffX.fillRect(0, 0, 512, 512);
  ffHX.fillStyle = "#888";
  ffHX.fillRect(0, 0, 512, 512);
  ffRX.fillStyle = "#c8c8c8";
  ffRX.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = ffRnd() * 512;
    const y = ffRnd() * 512;
    const sz = 2 + ffRnd() * 6;
    const v = 32 + Math.floor(ffRnd() * 26);
    ffX.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
    ffX.fillRect(x, y, sz, sz);
    const hv = 90 + Math.floor(ffRnd() * 90);
    ffHX.fillStyle = `rgb(${hv},${hv},${hv})`;
    ffHX.fillRect(x, y, sz, sz);
  }
  // Expansion joints
  ffX.strokeStyle = "#101418";
  ffX.lineWidth = 6;
  ffHX.strokeStyle = "#161616";
  ffHX.lineWidth = 8;
  for (let i = 0; i <= 512; i += 128) {
    ffX.beginPath(); ffX.moveTo(i, 0); ffX.lineTo(i, 512); ffX.stroke();
    ffX.beginPath(); ffX.moveTo(0, i); ffX.lineTo(512, i); ffX.stroke();
    ffHX.beginPath(); ffHX.moveTo(i, 0); ffHX.lineTo(i, 512); ffHX.stroke();
    ffHX.beginPath(); ffHX.moveTo(0, i); ffHX.lineTo(512, i); ffHX.stroke();
  }
  // Cracks + dark damp oil puddles (low roughness = glossy reflections!)
  for (let k = 0; k < 14; k++) {
    let cx = ffRnd() * 512;
    let cy = ffRnd() * 512;
    ffHX.strokeStyle = "#222";
    ffHX.lineWidth = 2.6;
    ffX.strokeStyle = "rgba(8,10,12,0.7)";
    ffX.lineWidth = 1.8;
    ffHX.beginPath(); ffX.beginPath();
    ffHX.moveTo(cx, cy); ffX.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (ffRnd() - 0.5) * 58;
      cy += (ffRnd() - 0.5) * 58;
      ffHX.lineTo(cx, cy); ffX.lineTo(cx, cy);
    }
    ffHX.stroke(); ffX.stroke();
  }
  for (let p = 0; p < 6; p++) {
    const px = ffRnd() * 512;
    const py = ffRnd() * 512;
    const pr = 26 + ffRnd() * 54;
    const rg = ffRX.createRadialGradient(px, py, 4, px, py, pr);
    rg.addColorStop(0, "rgb(28,28,28)");
    rg.addColorStop(0.7, "rgb(62,62,62)");
    rg.addColorStop(1, "rgba(200,200,200,0)");
    ffRX.fillStyle = rg;
    ffRX.beginPath();
    ffRX.arc(px, py, pr, 0, Math.PI * 2);
    ffRX.fill();

    const ag = ffX.createRadialGradient(px, py, 4, px, py, pr);
    ag.addColorStop(0, "rgba(8,11,14,0.48)");
    ag.addColorStop(1, "rgba(8,11,14,0)");
    ffX.fillStyle = ag;
    ffX.beginPath();
    ffX.arc(px, py, pr, 0, Math.PI * 2);
    ffX.fill();
  }
  grime(ffX, 512, 512, 2600, 0.34, 203);
  const factoryFloor = reg(ffC, 6, 6);
  const concreteBump = regLinear(ffH, 6, 6);
  const concreteNormal = regLinear(heightToNormalCanvas(ffH, 3.0), 6, 6);
  const concreteRoughness = regLinear(ffR, 6, 6);

  // 3. Dark aged brick basement wall (512px with deep recessed mortar & grime streaks)
  const [brC, brX] = make(512, 512);
  const [brH, brHX] = make(512, 512);
  const brRnd = mulberry32(303);
  brX.fillStyle = "#19120f";
  brX.fillRect(0, 0, 512, 512);
  brHX.fillStyle = "#202020";
  brHX.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const shade = 48 + Math.floor(brRnd() * 32);
      const bx = col * 64 + off + 3;
      const by = row * 32 + 3;
      brX.fillStyle = `rgb(${shade + 22},${shade - 6},${shade - 12})`;
      brX.fillRect(bx, by, 58, 26);
      // Slight inner face texture
      brX.fillStyle = `rgba(255,220,180,${(brRnd() * 0.08).toFixed(3)})`;
      brX.fillRect(bx + 2, by + 2, 54, 10);
      const hv = 175 + Math.floor(brRnd() * 60);
      brHX.fillStyle = `rgb(${hv},${hv},${hv})`;
      brHX.fillRect(bx + 1, by + 1, 56, 24);
    }
  }
  grime(brX, 512, 512, 3400, 0.42, 304);
  const brickWall = reg(brC, 4, 2);
  const brickBump = regLinear(brH, 4, 2);
  const brickNormal = regLinear(heightToNormalCanvas(brH, 3.8), 4, 2);

  // 4. Faded teal playroom wall with peeling water stains
  const [twC, twX] = make(512, 512);
  twX.fillStyle = "#1e4048";
  twX.fillRect(0, 0, 512, 512);
  twX.fillStyle = "#142f36";
  twX.fillRect(0, 345, 512, 167);
  twX.fillStyle = "#0e2228";
  twX.fillRect(0, 340, 512, 12);
  const twRnd = mulberry32(404);
  for (let s = 0; s < 22; s++) {
    const sx = twRnd() * 512;
    const w = 8 + twRnd() * 32;
    const sg = twX.createLinearGradient(sx, 0, sx, 160 + twRnd() * 240);
    sg.addColorStop(0, "rgba(10, 12, 10, 0.45)");
    sg.addColorStop(1, "rgba(10, 12, 10, 0)");
    twX.fillStyle = sg;
    twX.fillRect(sx, 0, w, 400);
  }
  grime(twX, 512, 512, 3200, 0.36, 405);
  const tealWall = reg(twC, 3, 1);

  // ═════════════ HIGH-DETAIL CHARACTER ORGANIC PBR TEXTURES ═════════════

  // A. Organic weathered horror skin / stretched rubber mask normal & roughness (pores, wrinkles, creases)
  const [skH, skHX] = make(512, 512);
  const [skR, skRX] = make(512, 512);
  const skRnd = mulberry32(555);
  skHX.fillStyle = "#808080";
  skHX.fillRect(0, 0, 512, 512);
  skRX.fillStyle = "#9e9e9e";
  skRX.fillRect(0, 0, 512, 512);
  // Microscopic pores
  for (let i = 0; i < 8500; i++) {
    const px = skRnd() * 512;
    const py = skRnd() * 512;
    const rad = 0.6 + skRnd() * 1.4;
    skHX.fillStyle = skRnd() > 0.35 ? "rgba(42,42,42,0.55)" : "rgba(170,170,170,0.4)";
    skHX.beginPath();
    skHX.arc(px, py, rad, 0, Math.PI * 2);
    skHX.fill();
  }
  // Organic wrinkle creases & folds
  for (let w = 0; w < 65; w++) {
    let wx = skRnd() * 512;
    let wy = skRnd() * 512;
    const len = 3 + Math.floor(skRnd() * 7);
    const horizontal = skRnd() > 0.25;
    skHX.strokeStyle = `rgba(28,28,28,${(0.32 + skRnd() * 0.4).toFixed(2)})`;
    skHX.lineWidth = 1.2 + skRnd() * 2.2;
    skRX.strokeStyle = `rgba(55,55,55,0.35)`;
    skRX.lineWidth = 2.0;
    skHX.beginPath(); skRX.beginPath();
    skHX.moveTo(wx, wy); skRX.moveTo(wx, wy);
    for (let s = 0; s < len; s++) {
      wx += horizontal ? 10 + skRnd() * 16 : (skRnd() - 0.5) * 18;
      wy += horizontal ? (skRnd() - 0.5) * 14 : 10 + skRnd() * 16;
      skHX.lineTo(wx, wy); skRX.lineTo(wx, wy);
    }
    skHX.stroke(); skRX.stroke();
  }
  // Oily forehead/cheek sheen variation patches
  for (let p = 0; p < 18; p++) {
    const px = skRnd() * 512;
    const py = skRnd() * 512;
    const pr = 22 + skRnd() * 64;
    const rg = skRX.createRadialGradient(px, py, 2, px, py, pr);
    rg.addColorStop(0, skRnd() > 0.5 ? "rgba(85,85,85,0.45)" : "rgba(210,210,210,0.45)");
    rg.addColorStop(1, "rgba(155,155,155,0)");
    skRX.fillStyle = rg;
    skRX.beginPath();
    skRX.arc(px, py, pr, 0, Math.PI * 2);
    skRX.fill();
  }
  const skinNormal = regLinear(heightToNormalCanvas(skH, 3.2), 2, 2);
  const skinRoughness = regLinear(skR, 2, 2);

  // B. Matted plush horror fur (blue for Vexor, amber-ochre for Grimlock) + normal + roughness
  const buildFurCanvas = (baseHex: string, darkHex: string, lightHex: string, stainHex: string, seed: number) => {
    const [c, x] = make(512, 512);
    const rnd = mulberry32(seed);
    x.fillStyle = baseHex;
    x.fillRect(0, 0, 512, 512);
    // Clumped dark grime stains
    for (let s = 0; s < 22; s++) {
      const sx = rnd() * 512;
      const sy = rnd() * 512;
      const sr = 24 + rnd() * 68;
      const g = x.createRadialGradient(sx, sy, 4, sx, sy, sr);
      g.addColorStop(0, stainHex);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(sx, sy, sr, 0, Math.PI * 2);
      x.fill();
    }
    // Thousands of directional matted fur fibers
    for (let i = 0; i < 6500; i++) {
      const fx = rnd() * 512;
      const fy = rnd() * 512;
      const len = 8 + rnd() * 18;
      const sway = (rnd() - 0.5) * 8;
      x.strokeStyle = i % 3 === 0 ? lightHex : darkHex;
      x.globalAlpha = 0.25 + rnd() * 0.48;
      x.lineWidth = 0.8 + rnd() * 1.4;
      x.beginPath();
      x.moveTo(fx, fy);
      x.quadraticCurveTo(fx + sway * 0.5, fy + len * 0.5, fx + sway, fy + len);
      x.stroke();
    }
    x.globalAlpha = 1;
    // Subtle torn stitched seam across texture
    x.strokeStyle = "rgba(18,12,10,0.65)";
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(0, 256);
    x.lineTo(512, 256);
    x.stroke();
    for (let st = 16; st < 512; st += 24) {
      x.strokeStyle = "rgba(210,196,168,0.55)";
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(st, 246);
      x.lineTo(st + 4, 266);
      x.stroke();
    }
    return c;
  };
  const furBlueAlbedo = reg(buildFurCanvas("#1e3d69", "#0f203b", "#4773ab", "rgba(10,14,22,0.55)", 601), 2, 2);
  const furAmberAlbedo = reg(buildFurCanvas("#996822", "#5c3610", "#cf9942", "rgba(42,14,8,0.58)", 602), 2, 2);
  const furHeight = buildFurCanvas("#777777", "#2e2e2e", "#e0e0e0", "rgba(35,35,35,0.45)", 603);
  const furNormal = regLinear(heightToNormalCanvas(furHeight, 3.8), 2, 2);
  const furRoughness = regLinear(buildFurCanvas("#d8d8d8", "#9a9a9a", "#f5f5f5", "rgba(70,70,70,0.6)", 604), 2, 2);

  // C. Corroded riveted painted steel & flaking rust (Mr. Moon + mechanical joints)
  const [mrA, mrAX] = make(512, 512);
  const [mrH2, mrHX] = make(512, 512);
  const [mrR2, mrRX] = make(512, 512);
  const mRnd = mulberry32(707);
  mrAX.fillStyle = "#224e56";
  mrAX.fillRect(0, 0, 512, 512);
  mrHX.fillStyle = "#b0b0b0";
  mrHX.fillRect(0, 0, 512, 512);
  mrRX.fillStyle = "#626262";
  mrRX.fillRect(0, 0, 512, 512);
  // Panel seam grooves & corner rivets
  mrAX.strokeStyle = "#0e1c20"; mrAX.lineWidth = 6;
  mrHX.strokeStyle = "#181818"; mrHX.lineWidth = 8;
  mrAX.strokeRect(4, 4, 504, 504);
  mrAX.beginPath(); mrAX.moveTo(0, 256); mrAX.lineTo(512, 256); mrAX.stroke();
  mrHX.strokeRect(4, 4, 504, 504);
  mrHX.beginPath(); mrHX.moveTo(0, 256); mrHX.lineTo(512, 256); mrHX.stroke();
  for (let rv = 24; rv < 512; rv += 48) {
    [[rv, 20], [rv, 240], [rv, 272], [rv, 492]].forEach(([rx, ry]) => {
      mrHX.fillStyle = "#f4f4f4";
      mrHX.beginPath(); mrHX.arc(rx, ry, 6, 0, Math.PI * 2); mrHX.fill();
      mrAX.fillStyle = "#3a4648";
      mrAX.beginPath(); mrAX.arc(rx, ry, 5.5, 0, Math.PI * 2); mrAX.fill();
    });
  }
  // Rust streaks & chipped paint patches
  for (let r = 0; r < 34; r++) {
    const rx = mRnd() * 512;
    const ry = mRnd() * 512;
    const rr = 14 + mRnd() * 48;
    const g = mrAX.createRadialGradient(rx, ry, 2, rx, ry, rr);
    g.addColorStop(0, "rgba(110, 44, 18, 0.85)");
    g.addColorStop(0.55, "rgba(82, 34, 16, 0.55)");
    g.addColorStop(1, "rgba(60, 28, 12, 0)");
    mrAX.fillStyle = g;
    mrAX.beginPath(); mrAX.arc(rx, ry, rr, 0, Math.PI * 2); mrAX.fill();

    const rg = mrRX.createRadialGradient(rx, ry, 2, rx, ry, rr);
    rg.addColorStop(0, "rgb(235,235,235)");
    rg.addColorStop(1, "rgba(100,100,100,0)");
    mrRX.fillStyle = rg;
    mrRX.beginPath(); mrRX.arc(rx, ry, rr, 0, Math.PI * 2); mrRX.fill();

    mrHX.fillStyle = "rgba(48,48,48,0.5)";
    mrHX.beginPath(); mrHX.arc(rx, ry, rr * 0.7, 0, Math.PI * 2); mrHX.fill();
  }
  grime(mrAX, 512, 512, 2600, 0.34, 708);
  const metalRustAlbedo = reg(mrA, 1, 1);
  const metalNormal = regLinear(heightToNormalCanvas(mrH2, 3.6), 1, 1);
  const metalRoughness = regLinear(mrR2, 1, 1);

  // D. Cracked antique porcelain doll skin (Jinx)
  const [pcC, pcX] = make(512, 512);
  const [pcH, pcHX] = make(512, 512);
  const pRnd = mulberry32(808);
  pcX.fillStyle = "#d5ccc0";
  pcX.fillRect(0, 0, 512, 512);
  pcHX.fillStyle = "#d8d8d8";
  pcHX.fillRect(0, 0, 512, 512);
  for (let s = 0; s < 16; s++) {
    const sx = pRnd() * 512;
    const sy = pRnd() * 512;
    const g = pcX.createRadialGradient(sx, sy, 2, sx, sy, 48 + pRnd() * 52);
    g.addColorStop(0, "rgba(128, 96, 84, 0.25)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    pcX.fillStyle = g;
    pcX.beginPath(); pcX.arc(sx, sy, 90, 0, Math.PI * 2); pcX.fill();
  }
  // Hairline porcelain craze cracks
  for (let c = 0; c < 26; c++) {
    let cx = pRnd() * 512;
    let cy = pRnd() * 512;
    pcX.strokeStyle = "rgba(38, 22, 18, 0.72)";
    pcX.lineWidth = 1.0 + pRnd() * 1.4;
    pcHX.strokeStyle = "#181818";
    pcHX.lineWidth = 2.0;
    pcX.beginPath(); pcHX.beginPath();
    pcX.moveTo(cx, cy); pcHX.moveTo(cx, cy);
    for (let k = 0; k < 6; k++) {
      cx += (pRnd() - 0.5) * 48;
      cy += (pRnd() - 0.5) * 48;
      pcX.lineTo(cx, cy); pcHX.lineTo(cx, cy);
    }
    pcX.stroke(); pcHX.stroke();
  }
  const porcelainAlbedo = reg(pcC, 1, 1);
  const porcelainNormal = regLinear(heightToNormalCanvas(pcH, 3.0), 1, 1);

  // E. Woven tattered crimson velvet fabric (vests, bow ties, jester coat)
  const [fbC, fbX] = make(256, 256);
  const [fbH, fbHX] = make(256, 256);
  fbX.fillStyle = "#5c1820";
  fbX.fillRect(0, 0, 256, 256);
  fbHX.fillStyle = "#777";
  fbHX.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      fbX.fillStyle = checker ? "rgba(140,36,48,0.35)" : "rgba(25,6,8,0.35)";
      fbX.fillRect(x, y, 3, 3);
      fbHX.fillStyle = checker ? "#c8c8c8" : "#3a3a3a";
      fbHX.fillRect(x, y, 3, 3);
    }
  }
  grime(fbX, 256, 256, 1200, 0.35, 901);
  const fabricRedAlbedo = reg(fbC, 2, 2);
  const fabricNormal = regLinear(heightToNormalCanvas(fbH, 2.2), 2, 2);

  // F. Aged cracked wood planks
  const [wdC, wdX] = make(512, 256);
  const [wdH, wdHX] = make(512, 256);
  const wRnd = mulberry32(950);
  wdX.fillStyle = "#47301e";
  wdX.fillRect(0, 0, 512, 256);
  wdHX.fillStyle = "#888";
  wdHX.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = Math.floor((Math.sin(y * 0.16) * 0.5 + 0.5) * 28 + wRnd() * 14);
    wdX.fillStyle = `rgba(${shade + 22},${shade + 10},${shade},0.35)`;
    wdX.fillRect(0, y, 512, 2);
    const hv = 105 + shade * 2;
    wdHX.fillStyle = `rgb(${hv},${hv},${hv})`;
    wdHX.fillRect(0, y, 512, 2);
  }
  for (let pl = 64; pl < 256; pl += 64) {
    wdX.fillStyle = "#140c06";
    wdX.fillRect(0, pl - 2, 512, 4);
    wdHX.fillStyle = "#101010";
    wdHX.fillRect(0, pl - 3, 512, 6);
  }
  grime(wdX, 512, 256, 1500, 0.32, 951);
  const woodAlbedo = reg(wdC, 2, 2);
  const woodNormal = regLinear(heightToNormalCanvas(wdH, 2.8), 2, 2);

  // G. Multi-layer fibrous eyeball iris + bloodshot sclera textures
  const eyeAmber = reg(buildEyeCanvas("#dfd2be", "#c47d14", "#ffe48f", 0.38, "#6e1b18", 1101));
  const eyeBlue = reg(buildEyeCanvas("#d8d3c9", "#245994", "#a9dcff", 0.3, "#7f1d1d", 1102));
  const eyeRed = reg(buildEyeCanvas("#e3d6c8", "#8f191d", "#ff685c", 0.34, "#5c0f12", 1103));
  const eyeBear = reg(buildEyeCanvas("#dcd3c1", "#5a3210", "#c97d22", 0.42, "#73201b", 1104));

  // H. Soft reflective floor puddle mask
  const [pdC, pdX] = make(256, 256);
  const pdr = mulberry32(1200);
  pdX.clearRect(0, 0, 256, 256);
  pdX.fillStyle = "rgba(255,255,255,1)";
  for (let i = 0; i < 6; i++) {
    pdX.beginPath();
    pdX.ellipse(128 + (pdr() - 0.5) * 48, 128 + (pdr() - 0.5) * 48, 42 + pdr() * 48, 30 + pdr() * 42, pdr() * Math.PI, 0, Math.PI * 2);
    pdX.fill();
  }
  const puddleAlpha = regLinear(pdC);

  // 5. Rainbow Gate sign
  const [rbC, rbX] = make(512, 256);
  rbX.fillStyle = "#1e2e36";
  rbX.fillRect(0, 0, 512, 256);
  ["#b8322a", "#d48c28", "#2d7d64", "#28588c"].forEach((col, i) => {
    rbX.strokeStyle = col;
    rbX.lineWidth = 22;
    rbX.beginPath();
    rbX.arc(256, 225, 195 - i * 24, Math.PI, 0);
    rbX.stroke();
  });
  rbX.fillStyle = "#18242a";
  rbX.fillRect(46, 170, 420, 74);
  rbX.fillStyle = "#f2e5c6";
  rbX.font = "bold 44px Cairo, sans-serif";
  rbX.textAlign = "center";
  rbX.textBaseline = "middle";
  rbX.fillText("بوابة قوس قزح", 256, 207);
  grime(rbX, 512, 256, 800, 0.25);
  const rainbowSign = reg(rbC);

  // 6. BAY 09 sign
  const [b9C, b9X] = make(512, 180);
  b9X.fillStyle = "#f5b822";
  b9X.fillRect(0, 0, 512, 180);
  b9X.strokeStyle = "#3a2406";
  b9X.lineWidth = 14;
  b9X.strokeRect(10, 10, 492, 160);
  b9X.fillStyle = "#1c1305";
  b9X.font = "bold 104px sans-serif";
  b9X.textAlign = "center";
  b9X.textBaseline = "middle";
  b9X.fillText("BAY 09", 256, 94);
  grime(b9X, 512, 180, 900, 0.26);
  const bay09Sign = reg(b9C);

  // 7–9. Legacy face decals kept for full compatibility
  const [mC, mX] = make(512, 512);
  mX.fillStyle = "#c9a45c";
  mX.fillRect(0, 0, 512, 512);
  grime(mX, 512, 512, 3200, 0.32);
  const moonFace = reg(mC);

  const [lC, lX] = make(256, 256);
  lX.fillStyle = "#2b4d82";
  lX.fillRect(0, 0, 256, 256);
  grime(lX, 256, 256, 900, 0.34);
  const vexorFace = reg(lC);

  const [mrC, mrX] = make(256, 256);
  mrX.fillStyle = "#8a2920";
  mrX.fillRect(0, 0, 256, 256);
  grime(mrX, 256, 256, 800, 0.3);
  const grimlockFace = reg(mrC);

  // 10. Mechanical clock dial on Mr. Moon's chest
  const [ckC, ckX] = make(512, 512);
  ckX.fillStyle = "#1f1b16";
  ckX.fillRect(0, 0, 512, 512);
  ckX.strokeStyle = "#b89042";
  ckX.lineWidth = 18;
  ckX.beginPath();
  ckX.arc(256, 256, 214, 0, Math.PI * 2);
  ckX.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ckX.beginPath();
    ckX.moveTo(256 + Math.cos(a) * 164, 256 + Math.sin(a) * 164);
    ckX.lineTo(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204);
    ckX.stroke();
  }
  ckX.strokeStyle = "#e6d8b8";
  ckX.lineWidth = 12;
  ckX.beginPath();
  ckX.moveTo(256, 256);
  ckX.lineTo(256, 104);
  ckX.moveTo(256, 256);
  ckX.lineTo(370, 320);
  ckX.stroke();
  grime(ckX, 512, 512, 1400, 0.3, 1001);
  const clockGear = reg(ckC);

  // 11. Exit sign
  const [exC, exX] = make(256, 96);
  exX.fillStyle = "#0e3b2e";
  exX.fillRect(0, 0, 256, 96);
  exX.strokeStyle = "#1ee3b6";
  exX.lineWidth = 6;
  exX.strokeRect(4, 4, 248, 88);
  exX.fillStyle = "#dcfff2";
  exX.font = "bold 42px Cairo, sans-serif";
  exX.textAlign = "center";
  exX.textBaseline = "middle";
  exX.fillText("البوابة ◄", 128, 50);
  const exitSign = reg(exC);

  // 12. Contact shadow
  const [shC, shX] = make(128, 128);
  const shg = shX.createRadialGradient(64, 64, 6, 64, 64, 60);
  shg.addColorStop(0, "rgba(0,0,0,0.82)");
  shg.addColorStop(0.55, "rgba(0,0,0,0.42)");
  shg.addColorStop(1, "rgba(0,0,0,0)");
  shX.fillStyle = shg;
  shX.fillRect(0, 0, 128, 128);
  const contactShadow = reg(shC);

  // 13. Soft dust mote
  const [dsC, dsX] = make(64, 64);
  const dsg = dsX.createRadialGradient(32, 32, 2, 32, 32, 28);
  dsg.addColorStop(0, "rgba(255,245,225,0.85)");
  dsg.addColorStop(1, "rgba(255,245,225,0)");
  dsX.fillStyle = dsg;
  dsX.fillRect(0, 0, 64, 64);
  const dust = reg(dsC);

  // 14. Ch 1 Welcome Sign
  const [wsC, wsX] = make(1024, 300);
  wsX.fillStyle = "#10212b";
  wsX.fillRect(0, 0, 1024, 300);
  wsX.strokeStyle = "#f59e0b";
  wsX.lineWidth = 14;
  wsX.strokeRect(12, 12, 1000, 276);
  wsX.strokeStyle = "#ec4899";
  wsX.lineWidth = 5;
  wsX.strokeRect(26, 26, 972, 248);
  wsX.fillStyle = "#fde68a";
  wsX.font = "bold 62px Cairo, sans-serif";
  wsX.textAlign = "center";
  wsX.textBaseline = "middle";
  wsX.fillText("مرحباً بكم في أرض الأحلام", 512, 118);
  wsX.fillStyle = "#f9a8d4";
  wsX.font = "bold 40px Cairo, sans-serif";
  wsX.fillText("حيث لا تنتهي السعادة أبداً", 512, 204);
  grime(wsX, 1024, 300, 1200, 0.28);
  const welcomeSign = reg(wsC);

  // 15. Ch 2 DREAM DOLLS pink neon sign
  const [ddC, ddX] = make(1024, 240);
  ddX.fillStyle = "#08131f";
  ddX.fillRect(0, 0, 1024, 240);
  ddX.shadowColor = "#ff4ca8";
  ddX.shadowBlur = 32;
  ddX.fillStyle = "#ff85c4";
  ddX.font = "900 124px Georgia, serif";
  ddX.textAlign = "center";
  ddX.textBaseline = "middle";
  ddX.fillText("DREAM DOLLS", 512, 126);
  ddX.shadowBlur = 12;
  ddX.fillStyle = "#ffe0f0";
  ddX.fillText("DREAM DOLLS", 512, 126);
  const dreamDollsSign = reg(ddC);

  // 16. Sector 07 stencil
  const [s7C, s7X] = make(256, 256);
  s7X.fillStyle = "#162533";
  s7X.fillRect(0, 0, 256, 256);
  s7X.strokeStyle = "#0d161f";
  s7X.lineWidth = 10;
  s7X.strokeRect(8, 8, 240, 240);
  s7X.fillStyle = "#0b141c";
  s7X.font = "900 148px sans-serif";
  s7X.textAlign = "center";
  s7X.textBaseline = "middle";
  s7X.fillText("07", 128, 134);
  grime(s7X, 256, 256, 900, 0.32);
  const sector07Sign = reg(s7C);

  // 17. Yassin's employee badge
  const [ybC, ybX] = make(320, 200);
  ybX.fillStyle = "#e6e2d5";
  ybX.fillRect(0, 0, 320, 200);
  ybX.fillStyle = "#1d4ed8";
  ybX.fillRect(0, 0, 320, 48);
  ybX.fillStyle = "#ffffff";
  ybX.font = "bold 20px sans-serif";
  ybX.textAlign = "center";
  ybX.fillText("DREAMLAND INDUSTRIES", 160, 30);
  ybX.fillStyle = "#2b323d";
  ybX.fillRect(22, 66, 76, 94);
  ybX.fillStyle = "#94a3b8";
  ybX.beginPath(); ybX.arc(60, 98, 18, 0, Math.PI * 2); ybX.fill();
  ybX.beginPath(); ybX.arc(60, 146, 26, Math.PI, 0); ybX.fill();
  ybX.fillStyle = "#111827";
  ybX.font = "bold 40px Cairo, sans-serif";
  ybX.textAlign = "right";
  ybX.fillText("ياسين", 294, 108);
  ybX.fillStyle = "#4b5563";
  ybX.font = "bold 20px Cairo, sans-serif";
  ybX.fillText("قسم الصيانة · 2006", 294, 148);
  ybX.fillStyle = "#dc2626";
  ybX.font = "bold 16px monospace";
  ybX.fillText("ID: #0419", 294, 178);
  const yassinBadge = reg(ybC);

  // 18. Poster
  const [psC, psX] = make(256, 360);
  psX.fillStyle = "#1f2e42";
  psX.fillRect(0, 0, 256, 360);
  psX.fillStyle = "#f59e0b";
  psX.fillRect(10, 10, 236, 56);
  psX.fillStyle = "#1a1408";
  psX.font = "bold 28px Cairo, sans-serif";
  psX.textAlign = "center";
  psX.fillText("أرض الأحلام 1998", 128, 48);
  [
    { x: 76, y: 150, c: "#3b82f6", n: "VEXOR" },
    { x: 180, y: 150, c: "#f59e0b", n: "GRIMLOCK" },
    { x: 76, y: 268, c: "#ef4444", n: "JINX" },
    { x: 180, y: 268, c: "#ec4899", n: "السيد قمر" },
  ].forEach((p) => {
    psX.fillStyle = p.c;
    psX.beginPath(); psX.arc(p.x, p.y, 38, 0, Math.PI * 2); psX.fill();
    psX.fillStyle = "#111";
    psX.beginPath(); psX.arc(p.x - 12, p.y - 8, 6, 0, Math.PI * 2); psX.arc(p.x + 12, p.y - 8, 6, 0, Math.PI * 2); psX.fill();
    psX.fillStyle = "#f8fafc";
    psX.font = "bold 18px Cairo, sans-serif";
    psX.fillText(p.n, p.x, p.y + 56);
  });
  grime(psX, 256, 360, 700, 0.25);
  const posterTex = reg(psC);

  // 19. Cardboard box
  const [kbC, kbX] = make(256, 256);
  kbX.fillStyle = "#7a5b3e";
  kbX.fillRect(0, 0, 256, 256);
  kbX.fillStyle = "#5c422b";
  kbX.fillRect(0, 118, 256, 20);
  kbX.fillStyle = "#f1ead8";
  kbX.fillRect(36, 62, 184, 132);
  kbX.strokeStyle = "#dc2626";
  kbX.lineWidth = 4;
  kbX.strokeRect(42, 68, 172, 120);
  kbX.fillStyle = "#18181b";
  kbX.font = "bold 24px Cairo, sans-serif";
  kbX.textAlign = "center";
  kbX.fillText("طلب خاص — طفل", 128, 102);
  kbX.fillStyle = "#1e3a8a";
  kbX.font = "bold 32px Cairo, sans-serif";
  kbX.fillText("ياسين · #07", 128, 148);
  kbX.fillStyle = "#b91c1c";
  kbX.font = "bold 16px sans-serif";
  kbX.fillText("SPECIAL ORDER", 128, 176);
  grime(kbX, 256, 256, 600, 0.22);
  const kidBoxTex = reg(kbC);

  // 20. Conveyor belt
  const [cvC, cvX] = make(256, 256);
  cvX.fillStyle = "#1a2129";
  cvX.fillRect(0, 0, 256, 256);
  cvX.fillStyle = "#2b3745";
  for (let y = 0; y < 256; y += 32) cvX.fillRect(0, y, 256, 12);
  cvX.strokeStyle = "#f59e0b";
  cvX.lineWidth = 8;
  cvX.beginPath();
  cvX.moveTo(64, 170); cvX.lineTo(128, 110); cvX.lineTo(192, 170);
  cvX.stroke();
  const conveyorTex = reg(cvC, 1, 5);

  // 21. Footprints
  const [fpC, fpX] = make(256, 256);
  fpX.clearRect(0, 0, 256, 256);
  const drawFoot = (fx: number, fy: number, flip: number) => {
    fpX.save();
    fpX.translate(fx, fy);
    fpX.rotate(flip * 0.08);
    fpX.fillStyle = "rgba(186, 230, 253, 0.85)";
    fpX.beginPath(); fpX.ellipse(0, 14, 18, 28, 0, 0, Math.PI * 2); fpX.fill();
    fpX.beginPath(); fpX.ellipse(0, 56, 13, 18, 0, 0, Math.PI * 2); fpX.fill();
    for (let i = -2; i <= 2; i++) {
      fpX.beginPath();
      fpX.arc(i * 9, -20 + Math.abs(i) * 4, 5.5 - Math.abs(i) * 0.6, 0, Math.PI * 2);
      fpX.fill();
    }
    fpX.restore();
  };
  drawFoot(88, 120, -1);
  drawFoot(168, 72, 1);
  const footprintsTex = reg(fpC);

  // 22. VEXOR CRT surveillance screen
  const [lsC, lsX] = make(512, 320);
  lsX.fillStyle = "#081726";
  lsX.fillRect(0, 0, 512, 320);
  lsX.fillStyle = "#2b4d82";
  lsX.beginPath(); lsX.arc(256, 165, 92, 0, Math.PI * 2); lsX.fill();
  lsX.beginPath();
  lsX.ellipse(212, 58, 24, 58, -0.18, 0, Math.PI * 2);
  lsX.ellipse(300, 58, 24, 58, 0.18, 0, Math.PI * 2);
  lsX.fill();
  lsX.fillStyle = "#060a10";
  lsX.beginPath(); lsX.arc(224, 142, 18, 0, Math.PI * 2); lsX.arc(288, 142, 18, 0, Math.PI * 2); lsX.fill();
  lsX.fillStyle = "#bae6fd";
  lsX.beginPath(); lsX.arc(224, 142, 5, 0, Math.PI * 2); lsX.arc(288, 142, 5, 0, Math.PI * 2); lsX.fill();
  lsX.fillStyle = "#0f0508";
  lsX.beginPath();
  lsX.moveTo(192, 195);
  lsX.quadraticCurveTo(256, 250, 320, 195);
  lsX.quadraticCurveTo(256, 212, 192, 195);
  lsX.fill();
  lsX.fillStyle = "#ef4444";
  lsX.font = "bold 20px monospace";
  lsX.fillText("REC · CAM 04 · LIVE", 18, 30);
  for (let y = 0; y < 320; y += 6) {
    lsX.fillStyle = "rgba(0,0,0,0.28)";
    lsX.fillRect(0, y, 512, 2);
  }
  const vexorScreenTex = reg(lsC);

  // 23. Color puzzle sequence board
  const [cbC, cbX] = make(512, 180);
  cbX.fillStyle = "#0e1520";
  cbX.fillRect(0, 0, 512, 180);
  cbX.strokeStyle = "#f59e0b";
  cbX.lineWidth = 6;
  cbX.strokeRect(6, 6, 500, 168);
  cbX.fillStyle = "#fde68a";
  cbX.font = "bold 28px Cairo, sans-serif";
  cbX.textAlign = "center";
  cbX.fillText("ترتيب الألوان لفتح غرفة التحكم", 256, 44);
  [
    { c: "#3b82f6", n: "أزرق" },
    { c: "#ef4444", n: "أحمر" },
    { c: "#22c55e", n: "أخضر" },
    { c: "#eab308", n: "أصفر" },
  ].forEach((sc, i) => {
    const bx = 80 + i * 116;
    cbX.fillStyle = sc.c;
    cbX.beginPath(); cbX.arc(bx, 102, 26, 0, Math.PI * 2); cbX.fill();
    cbX.fillStyle = "#f8fafc";
    cbX.font = "bold 20px Cairo, sans-serif";
    cbX.fillText(`${i + 1}. ${sc.n}`, bx, 152);
  });
  const colorBoardTex = reg(cbC);

  // 24. Chapter 3-10 atmospheric signs
  const makeSign = (bg: string, border: string, title: string, sub: string, titleCol = "#f8fafc", subCol = "#fde68a") => {
    const [c, x] = make(640, 220);
    x.fillStyle = bg;
    x.fillRect(0, 0, 640, 220);
    x.strokeStyle = border;
    x.lineWidth = 10;
    x.strokeRect(10, 10, 620, 200);
    x.fillStyle = titleCol;
    x.font = "bold 52px Cairo, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(title, 320, 88);
    x.fillStyle = subCol;
    x.font = "bold 30px Cairo, sans-serif";
    x.fillText(sub, 320, 158);
    grime(x, 640, 220, 700, 0.22);
    return reg(c);
  };

  const carouselSign = makeSign("#21122b", "#f472b6", "مدينة الملاهي المهجورة", "DREAM CARNIVAL · 03", "#fbcfe8", "#fde68a");
  const schoolBoard = makeSign("#142b1d", "#b58d58", "مدرسة الشخصيات", "اضغط الخزائن: 1 ← 2 ← 3 ← 4", "#e6f5e8", "#fde68a");
  const blueLabSign = makeSign("#091e33", "#38bdf8", "المختبر الأزرق", "CRYOGENIC SECTOR · 05", "#bae6fd", "#5eead4");
  const archiveSign = makeSign("#1d1912", "#d4a428", "الأرشيف المفقود", "رمز الخزنة: 2 ← 4 ← 1 ← 3", "#fef3c7", "#fca5a5");
  const roomZeroSign = makeSign("#0a141c", "#1ee3b6", "الغرفة صفر", "ROOM ZERO · PROJECT DREAM", "#ecfeff", "#f9a8d4");

  const [svC, svX] = make(256, 180);
  svX.fillStyle = "#08201a";
  svX.fillRect(0, 0, 256, 180);
  svX.strokeStyle = "#1ee3b6";
  svX.lineWidth = 8;
  svX.strokeRect(8, 8, 240, 164);
  svX.fillStyle = "#5eead4";
  svX.font = "bold 36px Cairo, sans-serif";
  svX.textAlign = "center";
  svX.fillText("نقطة حفظ", 128, 76);
  svX.fillStyle = "#d1fae5";
  svX.font = "bold 22px monospace";
  svX.fillText("SAVE POINT", 128, 128);
  const saveTerminalTex = reg(svC);

  const [ntC, ntX] = make(192, 240);
  ntX.fillStyle = "#dfd2b0";
  ntX.fillRect(0, 0, 192, 240);
  ntX.fillStyle = "#5c4b36";
  for (let y = 34; y < 210; y += 22) ntX.fillRect(22, y, 148 - (y % 44), 6);
  grime(ntX, 192, 240, 400, 0.18);
  const noteTex = reg(ntC);

  // Soft vertical alpha gradient for volumetric light shafts & flashlight cone
  const [lcC, lcX] = make(64, 256);
  const lcg = lcX.createLinearGradient(0, 0, 0, 256);
  lcg.addColorStop(0, "rgba(255,255,255,0.42)");
  lcg.addColorStop(0.55, "rgba(255,255,255,0.14)");
  lcg.addColorStop(1, "rgba(255,255,255,0)");
  lcX.fillStyle = lcg;
  lcX.fillRect(0, 0, 64, 256);
  const lightConeTex = reg(lcC);

  // Live animated lab CRT data screen
  const [ds2C, ds2X] = make(256, 160);
  const dataScreenTex = reg(ds2C);
  let lastDataDraw = -1;
  const updateDataScreen = (t: number) => {
    if (t - lastDataDraw < 0.14) return;
    lastDataDraw = t;
    ds2X.fillStyle = "#04121d";
    ds2X.fillRect(0, 0, 256, 160);
    ds2X.strokeStyle = "#1ee3b6";
    ds2X.lineWidth = 2.5;
    ds2X.beginPath();
    for (let x = 0; x <= 256; x += 6) {
      const phase = x * 0.065 + t * 5.2;
      const y = 52 + Math.sin(phase) * 16 + Math.sin(phase * 2.7) * 7;
      if (x === 0) ds2X.moveTo(x, y);
      else ds2X.lineTo(x, y);
    }
    ds2X.stroke();
    for (let i = 0; i < 8; i++) {
      const h = 10 + Math.abs(Math.sin(t * 2.4 + i * 0.9)) * 42;
      ds2X.fillStyle = i % 3 === 0 ? "#ec4899" : "#38bdf8";
      ds2X.fillRect(18 + i * 28, 140 - h, 18, h);
    }
    ds2X.fillStyle = "#bae6fd";
    ds2X.font = "bold 11px monospace";
    ds2X.fillText(`PROJECT DREAM · ${(t % 99).toFixed(1)}Hz`, 12, 18);
    dataScreenTex.needsUpdate = true;
  };
  updateDataScreen(0);

  return {
    checkeredTile,
    factoryFloor,
    brickWall,
    tealWall,
    rainbowSign,
    bay09Sign,
    welcomeSign,
    dreamDollsSign,
    sector07Sign,
    yassinBadge,
    posterTex,
    kidBoxTex,
    conveyorTex,
    footprintsTex,
    vexorScreenTex,
    colorBoardTex,
    carouselSign,
    schoolBoard,
    blueLabSign,
    archiveSign,
    roomZeroSign,
    saveTerminalTex,
    noteTex,
    moonFace,
    vexorFace,
    grimlockFace,
    clockGear,
    exitSign,
    contactShadow,
    dust,
    concreteBump,
    tileBump,
    brickBump,
    concreteNormal,
    concreteRoughness,
    tileNormal,
    tileRoughness,
    brickNormal,
    skinNormal,
    skinRoughness,
    furBlueAlbedo,
    furAmberAlbedo,
    furNormal,
    furRoughness,
    metalRustAlbedo,
    metalNormal,
    metalRoughness,
    porcelainAlbedo,
    porcelainNormal,
    fabricRedAlbedo,
    fabricNormal,
    woodAlbedo,
    woodNormal,
    eyeAmber,
    eyeBlue,
    eyeRed,
    eyeBear,
    puddleAlpha,
    lightConeTex,
    dataScreenTex,
    updateDataScreen,
    setAnisotropy: (val: number) => {
      const clamped = Math.max(1, val);
      for (const tex of list) {
        if (tex.anisotropy !== clamped) {
          tex.anisotropy = clamped;
          tex.needsUpdate = true;
        }
      }
    },
    dispose: () => list.forEach((t) => t.dispose()),
  };
}
