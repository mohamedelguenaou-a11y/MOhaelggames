/**
 * THE LAST NIGHT — Procedural Canvas Textures (Zero External 404 Dependencies)
 * Compatible with Three.js r128 (sRGBEncoding).
 */
window.TLN_TEXTURES = (function () {
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function configure(tex, rx, ry, maxAniso) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    tex.encoding = THREE.sRGBEncoding;
    if (maxAniso) tex.anisotropy = Math.min(8, maxAniso);
    tex.needsUpdate = true;
    return tex;
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return { c, ctx: c.getContext("2d") };
  }

  function createGravelGround(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(11);
    ctx.fillStyle = "#181d18";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const r = 1 + rnd() * 3.5;
      const v = Math.floor(20 + rnd() * 32);
      ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v - 2})`;
      ctx.fillRect(x, y, r, r);
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 24 + rnd() * 28);
      g.addColorStop(0, "rgba(12,14,11,0.5)");
      g.addColorStop(1, "rgba(12,14,11,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 52, y - 52, 104, 104);
    }
    return configure(new THREE.CanvasTexture(c), 12, 12, maxAniso);
  }

  function createVillageRoad(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(22);
    ctx.fillStyle = "#222120";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const sz = 1 + rnd() * 3;
      const v = Math.floor(30 + rnd() * 36);
      ctx.fillStyle = `rgb(${v}, ${v - 1}, ${v - 3})`;
      ctx.fillRect(x, y, sz, sz);
    }
    // Cracks
    ctx.strokeStyle = "rgba(8,8,8,0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (rnd() - 0.5) * 60;
        y += (rnd() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return configure(new THREE.CanvasTexture(c), 2, 10, maxAniso);
  }

  function createBrickExterior(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(33);
    ctx.fillStyle = "#232120";
    ctx.fillRect(0, 0, 512, 512);
    const bh = 32;
    const bw = 64;
    for (let row = 0; row < 512 / bh; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < 512 / bw + 1; col++) {
        const tone = 44 + Math.floor(rnd() * 24);
        const r = tone + Math.floor(rnd() * 14);
        const g = tone - 2 + Math.floor(rnd() * 6);
        const b = tone - 4;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
      }
    }
    // Damp grime streaks
    for (let i = 0; i < 38; i++) {
      const x = rnd() * 512;
      const g = ctx.createLinearGradient(x, 0, x, 512);
      g.addColorStop(0, "rgba(10,12,10,0.55)");
      g.addColorStop(0.5, "rgba(12,16,12,0.12)");
      g.addColorStop(1, "rgba(8,10,8,0.62)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 12 + rnd() * 32, 512);
    }
    return configure(new THREE.CanvasTexture(c), 3, 2, maxAniso);
  }

  function createWallpaper(maxAniso, tint) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(tint === "bed" ? 44 : 55);
    ctx.fillStyle = tint === "bed" ? "#262c2b" : tint === "office" ? "#2d211d" : "#2c2924";
    ctx.fillRect(0, 0, 512, 512);
    // Vertical fading damask stripes
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = tint === "bed" ? "rgba(62,74,72,0.22)" : tint === "office" ? "rgba(74,48,38,0.24)" : "rgba(68,62,52,0.22)";
      ctx.fillRect(x + 8, 0, 16, 512);
      ctx.fillRect(x + 38, 0, 6, 512);
    }
    // Water stains & peeling patches
    for (let i = 0; i < 45; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const r = 18 + rnd() * 48;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, "rgba(12,10,9,0.52)");
      g.addColorStop(1, "rgba(12,10,9,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Wainscot baseboard trim at bottom
    ctx.fillStyle = tint === "office" ? "#1e130e" : "#1d1a16";
    ctx.fillRect(0, 396, 512, 116);
    ctx.fillStyle = "#3a3128";
    ctx.fillRect(0, 392, 512, 8);
    // Peeling edge speckles
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = `rgba(18,16,14,${0.12 + rnd() * 0.25})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 2 + rnd() * 7);
    }
    return configure(new THREE.CanvasTexture(c), 2, 1, maxAniso);
  }

  function createWoodFloor(maxAniso, dark) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(dark ? 66 : 77);
    ctx.fillStyle = dark ? "#19120e" : "#281e16";
    ctx.fillRect(0, 0, 512, 512);
    const planks = 8;
    const ph = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      const base = dark ? 28 : 42;
      const shift = Math.floor(rnd() * 14);
      ctx.fillStyle = `rgb(${base + shift}, ${Math.floor((base + shift) * 0.72)}, ${Math.floor((base + shift) * 0.5)})`;
      ctx.fillRect(0, y + 2, 512, ph - 3);
      // Grain lines
      ctx.fillStyle = "rgba(10,6,4,0.22)";
      for (let g = 0; g < 16; g++) {
        ctx.fillRect(0, y + 3 + rnd() * (ph - 6), 512, 1 + rnd() * 2);
      }
      // Plank seam
      const seamX = Math.floor(rnd() * 400 + 50);
      ctx.fillStyle = "rgba(6,4,3,0.85)";
      ctx.fillRect(seamX, y, 3, ph);
    }
    // Dust & scuff marks
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = `rgba(10,9,8,${0.1 + rnd() * 0.25})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 6 + rnd() * 18, 4 + rnd() * 12);
    }
    return configure(new THREE.CanvasTexture(c), 4, 4, maxAniso);
  }

  function createStainedTiles(maxAniso, labMode) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(labMode ? 88 : 99);
    const count = 8;
    const ts = 512 / count;
    for (let r = 0; r < count; r++) {
      for (let col = 0; col < count; col++) {
        const alt = (r + col) % 2 === 0;
        let red, grn, blu;
        if (labMode) {
          const v = alt ? 105 : 88;
          red = v - 10 + Math.floor(rnd() * 10);
          grn = v + 6 + Math.floor(rnd() * 10);
          blu = v + 4 + Math.floor(rnd() * 10);
        } else {
          const v = alt ? 72 : 34;
          red = v + Math.floor(rnd() * 10);
          grn = v - 2 + Math.floor(rnd() * 8);
          blu = v - 6 + Math.floor(rnd() * 8);
        }
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(col * ts + 2, r * ts + 2, ts - 4, ts - 4);
      }
    }
    // Grout cracks & stains
    ctx.strokeStyle = "rgba(8,10,9,0.75)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      const x = rnd() * 512;
      const y = rnd() * 512;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 70, y + (rnd() - 0.5) * 70);
      ctx.stroke();
    }
    for (let i = 0; i < 32; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const rad = 14 + rnd() * 44;
      const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
      g.addColorStop(0, labMode ? "rgba(25,18,14,0.34)" : "rgba(18,14,10,0.46)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return configure(new THREE.CanvasTexture(c), 4, 4, maxAniso);
  }

  function createConcrete(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(123);
    ctx.fillStyle = "#2b2f30";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const v = Math.floor(28 + rnd() * 32);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 3})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 4, 2 + rnd() * 4);
    }
    for (let i = 0; i < 24; i++) {
      const x = rnd() * 512;
      const g = ctx.createLinearGradient(x, 0, x, 512);
      g.addColorStop(0, "rgba(8,10,12,0.52)");
      g.addColorStop(0.6, "rgba(12,18,16,0.14)");
      g.addColorStop(1, "rgba(8,10,10,0.45)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 14 + rnd() * 28, 512);
    }
    return configure(new THREE.CanvasTexture(c), 3, 2, maxAniso);
  }

  function createDoorWood(maxAniso, steel) {
    const { c, ctx } = makeCanvas(256, 512);
    const rnd = seededRandom(steel ? 202 : 101);
    ctx.fillStyle = steel ? "#2c3235" : "#3a2518";
    ctx.fillRect(0, 0, 256, 512);
    if (steel) {
      // Riveted steel door panels
      ctx.strokeStyle = "#161a1d";
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 20, 220, 210);
      ctx.strokeRect(18, 260, 220, 232);
      ctx.fillStyle = "#5a4630";
      ctx.fillRect(0, 440, 256, 72);
      ctx.fillStyle = "#a53a2a";
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "center";
      ctx.fillText("RESTRICTED", 128, 130);
      ctx.fillStyle = "#cfd6d9";
      ctx.font = "bold 14px monospace";
      ctx.fillText("SECTOR B2 — LAB", 128, 158);
      // Hazard stripes
      ctx.save();
      ctx.beginPath();
      ctx.rect(24, 380, 208, 28);
      ctx.clip();
      ctx.fillStyle = "#c9961d";
      ctx.fillRect(24, 380, 208, 28);
      ctx.fillStyle = "#1a1a1a";
      for (let x = -40; x < 280; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 380);
        ctx.lineTo(x + 14, 380);
        ctx.lineTo(x + 2, 408);
        ctx.lineTo(x - 12, 408);
        ctx.fill();
      }
      ctx.restore();
    } else {
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(18,10,5,${0.12 + rnd() * 0.2})`;
        ctx.fillRect(rnd() * 256, 0, 3 + rnd() * 8, 512);
      }
      ctx.strokeStyle = "#1a0f08";
      ctx.lineWidth = 8;
      ctx.strokeRect(24, 28, 208, 196);
      ctx.strokeRect(24, 260, 208, 224);
      ctx.fillStyle = "rgba(85,60,40,0.3)";
      ctx.fillRect(36, 40, 184, 172);
      ctx.fillRect(36, 272, 184, 200);
    }
    return configure(new THREE.CanvasTexture(c), 1, 1, maxAniso);
  }

  function createSignTexture(title, subtitle, bg, fg) {
    const { c, ctx } = makeCanvas(512, 192);
    ctx.fillStyle = bg || "#1b1c1f";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = fg || "#c8b89b";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = fg || "#e3d6bc";
    ctx.textAlign = "center";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText(title, 256, 94);
    ctx.font = "24px monospace";
    ctx.fillStyle = "#9d927d";
    ctx.fillText(subtitle, 256, 142);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createChildDrawing() {
    const { c, ctx } = makeCanvas(256, 320);
    ctx.fillStyle = "#cdc1a5";
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = "#3a3228";
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 236, 300);
    // Scrawled tall black shadow creature
    ctx.fillStyle = "#161412";
    ctx.beginPath();
    ctx.ellipse(128, 92, 22, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(108, 120, 40, 118);
    ctx.strokeStyle = "#161412";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(108, 134);
    ctx.lineTo(66, 224);
    ctx.moveTo(148, 134);
    ctx.lineTo(192, 230);
    ctx.moveTo(116, 232);
    ctx.lineTo(104, 286);
    ctx.moveTo(140, 232);
    ctx.lineTo(154, 286);
    ctx.stroke();
    // Red eyes
    ctx.fillStyle = "#b92828";
    ctx.fillRect(118, 82, 6, 6);
    ctx.fillRect(132, 82, 6, 6);
    // Crayon text
    ctx.fillStyle = "#6c1818";
    ctx.font = "bold 22px cursive";
    ctx.textAlign = "center";
    ctx.fillText("IT WATCHES", 128, 46);
    ctx.fillStyle = "#221c18";
    ctx.font = "bold 26px monospace";
    ctx.fillText("04 : 19", 128, 302);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createClockFace() {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = "#d9ceb2";
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#261c15";
    ctx.lineWidth = 12;
    ctx.stroke();
    // Tick marks
    ctx.fillStyle = "#1a1510";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const x = 128 + Math.cos(a) * 96;
      const y = 128 + Math.sin(a) * 96;
      ctx.beginPath();
      ctx.arc(x, y, i % 3 === 0 ? 7 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Frozen at 04:19
    ctx.strokeStyle = "#14100d";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(128, 128);
    // Hour hand (4 + 19/60)
    const ha = ((4 + 19 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(128 + Math.cos(ha) * 58, 128 + Math.sin(ha) * 58);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    // Minute hand (19)
    const ma = (19 / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(128 + Math.cos(ma) * 86, 128 + Math.sin(ma) * 86);
    ctx.stroke();
    ctx.fillStyle = "#8a1f1f";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("1998", 128, 198);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createMonitorScreen() {
    const { c, ctx } = makeCanvas(256, 192);
    ctx.fillStyle = "#061513";
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = "#1a5248";
    ctx.lineWidth = 1;
    for (let x = 0; x < 256; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 192); ctx.stroke();
    }
    for (let y = 0; y < 192; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    ctx.strokeStyle = "#39e6b2";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < 256; x += 4) {
      const y = 100 + Math.sin(x * 0.14) * 26 * Math.sin(x * 0.03);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#5df0c4";
    ctx.font = "bold 14px monospace";
    ctx.fillText("HOLLOW — SUBJECT 04", 16, 26);
    ctx.fillStyle = "#e0584e";
    ctx.fillText("ANOMALY DETECTED", 16, 174);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createStainDecal() {
    const { c, ctx } = makeCanvas(256, 256);
    const rnd = seededRandom(505);
    ctx.clearRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 110);
    g.addColorStop(0, "rgba(72, 16, 14, 0.72)");
    g.addColorStop(0.55, "rgba(48, 10, 9, 0.42)");
    g.addColorStop(1, "rgba(30, 6, 6, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = "rgba(62, 12, 11, 0.55)";
      const a = rnd() * Math.PI * 2;
      const d = 40 + rnd() * 68;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 4 + rnd() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPortraitTexture() {
    const { c, ctx } = makeCanvas(256, 320);
    ctx.fillStyle = "#221e1a";
    ctx.fillRect(0, 0, 256, 320);
    // Faded 1998 photo of two silhouettes and a small child
    const g = ctx.createRadialGradient(128, 140, 20, 128, 160, 160);
    g.addColorStop(0, "rgba(130,118,98,0.45)");
    g.addColorStop(1, "rgba(16,14,12,0.9)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = "#0e0c0b";
    ctx.beginPath(); ctx.arc(88, 128, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(62, 152, 52, 130);
    ctx.beginPath(); ctx.arc(168, 132, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(142, 155, 52, 128);
    ctx.beginPath(); ctx.arc(128, 198, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(110, 214, 36, 70);
    ctx.fillStyle = "#a69578";
    ctx.font = "14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("CARTER FAMILY · 1998", 128, 304);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createDustSprite() {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(210, 220, 215, 0.75)");
    g.addColorStop(0.5, "rgba(160, 175, 170, 0.25)");
    g.addColorStop(1, "rgba(120, 130, 130, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function createAll(maxAniso) {
    return {
      gravel: createGravelGround(maxAniso),
      road: createVillageRoad(maxAniso),
      brick: createBrickExterior(maxAniso),
      wallReception: createWallpaper(maxAniso, "rec"),
      wallBed: createWallpaper(maxAniso, "bed"),
      wallOffice: createWallpaper(maxAniso, "office"),
      woodFloor: createWoodFloor(maxAniso, false),
      darkWood: createWoodFloor(maxAniso, true),
      diningTile: createStainedTiles(maxAniso, false),
      labTile: createStainedTiles(maxAniso, true),
      concrete: createConcrete(maxAniso),
      doorWood: createDoorWood(maxAniso, false),
      doorSteel: createDoorWood(maxAniso, true),
      signBlackwood: createSignTexture("BLACKWOOD", "POP. 0 — NO EXIT", "#1d1a16", "#c6b79a"),
      signOrphanage: createSignTexture("SAINT MARY", "ORPHANAGE · EST. 1954", "#1b1715", "#e0d0b2"),
      signDirectory: createSignTexture("FLOOR GUIDE", "W: BEDS · E: DINING · N: OFFICE", "#1a1f1e", "#b9c4ba"),
      childDrawing: createChildDrawing(),
      clockFace: createClockFace(),
      monitor: createMonitorScreen(),
      stain: createStainDecal(),
      portrait: createPortraitTexture(),
      dust: createDustSprite()
    };
  }

  return { createAll };
})();
