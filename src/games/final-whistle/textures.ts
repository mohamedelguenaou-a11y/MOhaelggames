import * as THREE from "three";

export interface TextureBundle {
  lockerTile: THREE.CanvasTexture;
  lockerDoor: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  woodShelf: THREE.CanvasTexture;
  mascotFur: THREE.CanvasTexture;
  zaaboolFace: THREE.CanvasTexture;
  refereeStripe: THREE.CanvasTexture;
  pitchGrass: THREE.CanvasTexture;
  ballLeather: THREE.CanvasTexture;
  conveyor: THREE.CanvasTexture;
  steamPuff: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  signExit: THREE.CanvasTexture;
  signStadium: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function noiseDots(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  alpha: number,
  dark = true
): void {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 0.8 + Math.random() * 2.6;
    ctx.fillStyle = dark
      ? `rgba(0,0,0,${(Math.random() * alpha).toFixed(3)})`
      : `rgba(255,255,255,${(Math.random() * alpha).toFixed(3)})`;
    ctx.fillRect(x, y, r, r);
  }
}

export function createTextures(maxAniso: number): TextureBundle {
  const all: THREE.Texture[] = [];

  const reg = (
    canvas: HTMLCanvasElement,
    srgb = true,
    rx = 1,
    ry = 1
  ): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = Math.max(1, maxAniso);
    if (rx !== 1 || ry !== 1) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    all.push(t);
    return t;
  };

  // 1. Grimy locker/shower tile
  const [tileC, tileX] = makeCanvas(256, 256);
  tileX.fillStyle = "#2b3538";
  tileX.fillRect(0, 0, 256, 256);
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = 38 + Math.floor(Math.random() * 18);
      tileX.fillStyle = `rgb(${shade},${shade + 8},${shade + 9})`;
      tileX.fillRect(gx * 64 + 3, gy * 64 + 3, 58, 58);
      // water streak
      if (Math.random() > 0.55) {
        const grd = tileX.createLinearGradient(0, gy * 64, 0, gy * 64 + 64);
        grd.addColorStop(0, "rgba(18,12,8,0.42)");
        grd.addColorStop(1, "rgba(18,12,8,0)");
        tileX.fillStyle = grd;
        tileX.fillRect(gx * 64 + 6 + Math.random() * 22, gy * 64 + 3, 12, 54);
      }
    }
  }
  noiseDots(tileX, 256, 256, 1200, 0.25, true);
  const lockerTile = reg(tileC, true, 4, 4);

  // 2. Rusted metal locker door
  const [lockC, lockX] = makeCanvas(128, 256);
  lockX.fillStyle = "#2d3b42";
  lockX.fillRect(0, 0, 128, 256);
  lockX.strokeStyle = "#161d21";
  lockX.lineWidth = 6;
  lockX.strokeRect(4, 4, 120, 248);
  // vents
  lockX.fillStyle = "#0e1316";
  for (let v = 0; v < 5; v++) {
    lockX.fillRect(26, 28 + v * 12, 76, 5);
    lockX.fillRect(26, 178 + v * 12, 76, 5);
  }
  // rust stains
  lockX.fillStyle = "rgba(96,42,20,0.45)";
  lockX.fillRect(8, 120, 32, 80);
  lockX.fillRect(88, 20, 28, 60);
  noiseDots(lockX, 128, 256, 650, 0.28, true);
  const lockerDoor = reg(lockC, true);

  // 3. Wet concrete & bump
  const [concC, concX] = makeCanvas(256, 256);
  concX.fillStyle = "#2d3033";
  concX.fillRect(0, 0, 256, 256);
  noiseDots(concX, 256, 256, 3200, 0.24, true);
  noiseDots(concX, 256, 256, 1200, 0.12, false);
  // dark damp cracks
  concX.strokeStyle = "rgba(10,12,14,0.65)";
  concX.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    concX.beginPath();
    let cx = Math.random() * 256;
    let cy = Math.random() * 256;
    concX.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 48;
      cy += (Math.random() - 0.5) * 48;
      concX.lineTo(cx, cy);
    }
    concX.stroke();
  }
  const concrete = reg(concC, true, 4, 4);

  const [bumpC, bumpX] = makeCanvas(256, 256);
  bumpX.fillStyle = "#808080";
  bumpX.fillRect(0, 0, 256, 256);
  noiseDots(bumpX, 256, 256, 4000, 0.35, true);
  noiseDots(bumpX, 256, 256, 4000, 0.35, false);
  const concreteBump = reg(bumpC, false, 4, 4);

  // 4. Aged trophy wood shelf
  const [woodC, woodX] = makeCanvas(256, 256);
  woodX.fillStyle = "#3f291c";
  woodX.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    woodX.fillStyle = `rgba(20,10,5,${(0.08 + Math.random() * 0.18).toFixed(3)})`;
    woodX.fillRect(0, y, 256, 2);
  }
  const woodShelf = reg(woodC, true);

  // 5. Dirty torn mascot plush fur (yellow-ochre with dark oil/blood stains)
  const [furC, furX] = makeCanvas(256, 256);
  furX.fillStyle = "#8c6d2c";
  furX.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    furX.fillStyle =
      Math.random() > 0.5 ? "rgba(62,44,16,0.45)" : "rgba(170,142,68,0.28)";
    furX.fillRect(x, y, 2, 6);
  }
  // grime patches
  for (let p = 0; p < 5; p++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const rg = furX.createRadialGradient(px, py, 4, px, py, 46);
    rg.addColorStop(0, "rgba(48,14,12,0.58)");
    rg.addColorStop(1, "rgba(48,14,12,0)");
    furX.fillStyle = rg;
    furX.fillRect(0, 0, 256, 256);
  }
  // stitched seam lines
  furX.strokeStyle = "#1c130e";
  furX.lineWidth = 3;
  furX.beginPath();
  furX.moveTo(128, 0);
  furX.lineTo(128, 256);
  furX.stroke();
  for (let sy = 12; sy < 256; sy += 20) {
    furX.beginPath();
    furX.moveTo(118, sy);
    furX.lineTo(138, sy + 6);
    furX.stroke();
  }
  const mascotFur = reg(furC, true);

  // 6. Zaabool face — creepy wide stitched grin with realistic teeth hidden behind dark opening
  const [faceC, faceX] = makeCanvas(512, 512);
  faceX.fillStyle = "#947330";
  faceX.fillRect(0, 0, 512, 512);
  noiseDots(faceX, 512, 512, 5000, 0.25, true);
  // darkened eye sockets
  [162, 350].forEach((ex) => {
    const eg = faceX.createRadialGradient(ex, 195, 16, ex, 195, 76);
    eg.addColorStop(0, "rgba(5,3,3,0.95)");
    eg.addColorStop(1, "rgba(5,3,3,0)");
    faceX.fillStyle = eg;
    faceX.fillRect(ex - 90, 110, 180, 170);
    // crooked button eye
    faceX.fillStyle = "#0b0b0c";
    faceX.beginPath();
    faceX.arc(ex, 195, 34, 0, Math.PI * 2);
    faceX.fill();
    faceX.strokeStyle = "#5c4a26";
    faceX.lineWidth = 4;
    faceX.stroke();
    // tiny eerie amber glint inside dark socket
    faceX.fillStyle = "#d99228";
    faceX.beginPath();
    faceX.arc(ex + (ex < 256 ? 6 : -6), 192, 6, 0, Math.PI * 2);
    faceX.fill();
  });
  // dark wide mouth cavity
  faceX.fillStyle = "#0e0505";
  faceX.beginPath();
  faceX.moveTo(78, 305);
  faceX.quadraticCurveTo(256, 465, 434, 305);
  faceX.quadraticCurveTo(256, 348, 78, 305);
  faceX.closePath();
  faceX.fill();
  // realistic uneven ivory teeth inside mouth!
  for (let i = 0; i < 11; i++) {
    const tx = 112 + i * 26;
    const curveY = 326 + Math.sin((i / 10) * Math.PI) * 34;
    faceX.fillStyle = i % 3 === 0 ? "#b8ad90" : "#cfc6ae";
    faceX.fillRect(tx, curveY - 12, 20, 26 + Math.random() * 8);
    // lower teeth
    faceX.fillStyle = "#a69a7e";
    faceX.fillRect(tx + 2, curveY + 28, 17, 20 + Math.random() * 6);
  }
  // thick black stitched seam across smile
  faceX.strokeStyle = "#16100e";
  faceX.lineWidth = 7;
  faceX.beginPath();
  faceX.moveTo(74, 302);
  faceX.quadraticCurveTo(256, 468, 438, 302);
  faceX.stroke();
  for (let st = 0; st < 12; st++) {
    const t = st / 11;
    const sx = 92 + t * 328;
    const sy = 315 + Math.sin(t * Math.PI) * 86;
    faceX.beginPath();
    faceX.moveTo(sx, sy - 16);
    faceX.lineTo(sx + (t - 0.5) * 8, sy + 18);
    faceX.stroke();
  }
  // crimson leak around mouth edge
  const mg = faceX.createRadialGradient(256, 375, 20, 256, 375, 165);
  mg.addColorStop(0, "rgba(110,16,16,0.42)");
  mg.addColorStop(1, "rgba(110,16,16,0)");
  faceX.fillStyle = mg;
  faceX.fillRect(60, 250, 392, 240);
  const zaaboolFace = reg(faceC, true);

  // 7. Referee striped jersey
  const [refC, refX] = makeCanvas(128, 128);
  for (let s = 0; s < 8; s++) {
    refX.fillStyle = s % 2 === 0 ? "#111316" : "#bdbdbd";
    refX.fillRect(s * 16, 0, 16, 128);
  }
  noiseDots(refX, 128, 128, 400, 0.2, true);
  const refereeStripe = reg(refC, true);

  // 8. Abandoned stadium pitch grass
  const [pitchC, pitchX] = makeCanvas(512, 512);
  for (let stripe = 0; stripe < 8; stripe++) {
    pitchX.fillStyle = stripe % 2 === 0 ? "#1b3320" : "#162b1b";
    pitchX.fillRect(0, stripe * 64, 512, 64);
  }
  noiseDots(pitchX, 512, 512, 4500, 0.22, true);
  // worn muddy patches
  for (let m = 0; m < 8; m++) {
    const mx = Math.random() * 512;
    const my = Math.random() * 512;
    const rg = pitchX.createRadialGradient(mx, my, 8, mx, my, 52);
    rg.addColorStop(0, "rgba(44,34,22,0.52)");
    rg.addColorStop(1, "rgba(44,34,22,0)");
    pitchX.fillStyle = rg;
    pitchX.fillRect(0, 0, 512, 512);
  }
  const pitchGrass = reg(pitchC, true, 3, 3);

  // 9. Worn leather soccer ball
  const [ballC, ballX] = makeCanvas(256, 128);
  ballX.fillStyle = "#b5a890";
  ballX.fillRect(0, 0, 256, 128);
  ballX.fillStyle = "#1a1917";
  for (let px = 16; px < 256; px += 48) {
    for (let py = 20; py < 128; py += 52) {
      ballX.beginPath();
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2 - Math.PI / 2;
        const x = px + Math.cos(ang) * 16;
        const y = py + Math.sin(ang) * 16;
        if (a === 0) ballX.moveTo(x, y);
        else ballX.lineTo(x, y);
      }
      ballX.closePath();
      ballX.fill();
    }
  }
  noiseDots(ballX, 256, 128, 900, 0.28, true);
  const ballLeather = reg(ballC, true);

  // 10. Industrial conveyor belt
  const [convC, convX] = makeCanvas(128, 128);
  convX.fillStyle = "#1c1f22";
  convX.fillRect(0, 0, 128, 128);
  convX.fillStyle = "#3a3529";
  for (let r = 0; r < 128; r += 32) {
    convX.fillRect(0, r, 128, 8);
  }
  convX.fillStyle = "#946f21";
  convX.fillRect(0, 0, 10, 128);
  convX.fillRect(118, 0, 10, 128);
  const conveyor = reg(convC, true, 1, 5);

  // 11. Steam puff sprite
  const [stC, stX] = makeCanvas(128, 128);
  const sg = stX.createRadialGradient(64, 64, 6, 64, 64, 62);
  sg.addColorStop(0, "rgba(215,232,235,0.68)");
  sg.addColorStop(0.55, "rgba(180,205,212,0.28)");
  sg.addColorStop(1, "rgba(180,205,212,0)");
  stX.fillStyle = sg;
  stX.fillRect(0, 0, 128, 128);
  const steamPuff = reg(stC, true);

  // 12. Radial contact shadow
  const [shC, shX] = makeCanvas(128, 128);
  const shg = shX.createRadialGradient(64, 64, 8, 64, 64, 60);
  shg.addColorStop(0, "rgba(0,0,0,0.75)");
  shg.addColorStop(1, "rgba(0,0,0,0)");
  shX.fillStyle = shg;
  shX.fillRect(0, 0, 128, 128);
  const contactShadow = reg(shC, true);

  // 13. Arabic glowing exit sign
  const [exC, exX] = makeCanvas(256, 96);
  exX.fillStyle = "#0e3b2d";
  exX.fillRect(0, 0, 256, 96);
  exX.strokeStyle = "#33e0a8";
  exX.lineWidth = 6;
  exX.strokeRect(4, 4, 248, 88);
  exX.fillStyle = "#dcfff2";
  exX.font = "bold 46px Cairo, sans-serif";
  exX.textAlign = "center";
  exX.textBaseline = "middle";
  exX.fillText("خروج ◄", 128, 50);
  const signExit = reg(exC, true);

  // 14. Abandoned academy sign
  const [stSignC, stSignX] = makeCanvas(512, 140);
  stSignX.fillStyle = "#171c24";
  stSignX.fillRect(0, 0, 512, 140);
  stSignX.strokeStyle = "#7f6333";
  stSignX.lineWidth = 8;
  stSignX.strokeRect(8, 8, 496, 124);
  stSignX.fillStyle = "#d9c9a2";
  stSignX.font = "bold 52px Cairo, sans-serif";
  stSignX.textAlign = "center";
  stSignX.textBaseline = "middle";
  stSignX.fillText("ملعب النجوم المهجور", 256, 70);
  const signStadium = reg(stSignC, true);

  return {
    lockerTile,
    lockerDoor,
    concrete,
    concreteBump,
    woodShelf,
    mascotFur,
    zaaboolFace,
    refereeStripe,
    pitchGrass,
    ballLeather,
    conveyor,
    steamPuff,
    contactShadow,
    signExit,
    signStadium,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
