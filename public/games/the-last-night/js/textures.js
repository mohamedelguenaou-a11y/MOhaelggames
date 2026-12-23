/**
 * THE LAST NIGHT — الليلة الأخيرة
 * مكتبة الخامات الإجرائية PBR (Albedo + Bump/Roughness Maps) — بدون أي ملفات خارجية مفقودة
 * متوافقة مع Three.js r128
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

  function configure(tex, rx, ry, maxAniso, isData) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    if (!isData) tex.encoding = THREE.sRGBEncoding;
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

  function makeBumpFromCanvas(srcCanvas, rx, ry, maxAniso) {
    const { c, ctx } = makeCanvas(srcCanvas.width, srcCanvas.height);
    ctx.drawImage(srcCanvas, 0, 0);
    return configure(new THREE.CanvasTexture(c), rx, ry, maxAniso, true);
  }

  function createWetAsphalt(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(14);
    ctx.fillStyle = "#191c1f";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const v = 22 + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    // Cracks
    ctx.strokeStyle = "rgba(6,7,9,0.8)";
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      let x = rnd() * 512, y = rnd() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += (rnd() - 0.5) * 65;
        y += (rnd() - 0.5) * 65;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Wet puddle patches
    for (let i = 0; i < 10; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 55;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, "rgba(12,18,24,0.65)");
      g.addColorStop(1, "rgba(12,18,24,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Subtle worn road centerline dashes
    ctx.fillStyle = "rgba(130, 122, 92, 0.25)";
    for (let y = 20; y < 512; y += 128) {
      ctx.fillRect(250, y, 12, 68);
    }
    const map = configure(new THREE.CanvasTexture(c), 1, 8, maxAniso, false);
    const bump = makeBumpFromCanvas(c, 1, 8, maxAniso);
    return { map, bump };
  }

  function createMudGround(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(23);
    ctx.fillStyle = "#161a15";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8000; i++) {
      const v = 16 + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${v},${v + 5},${v - 2})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 1.5 + rnd() * 3.5, 1.5 + rnd() * 3.5);
    }
    for (let i = 0; i < 65; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 18 + rnd() * 44;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, "rgba(10,12,9,0.58)");
      g.addColorStop(1, "rgba(10,12,9,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 16, 16, maxAniso, false),
      bump: makeBumpFromCanvas(c, 16, 16, maxAniso)
    };
  }

  function createForestFloor(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(39);
    ctx.fillStyle = "#131710";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) {
      const x = rnd() * 512, y = rnd() * 512;
      ctx.fillStyle = rnd() > 0.35
        ? `rgb(${26 + Math.floor(rnd() * 26)},${22 + Math.floor(rnd() * 20)},${12 + Math.floor(rnd() * 14)})`
        : `rgb(${16 + Math.floor(rnd() * 18)},${28 + Math.floor(rnd() * 24)},${14 + Math.floor(rnd() * 12)})`;
      ctx.fillRect(x, y, 2 + rnd() * 5, 1 + rnd() * 3);
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 12, 12, maxAniso, false),
      bump: makeBumpFromCanvas(c, 12, 12, maxAniso)
    };
  }

  // Aged Moroccan stone & plaster exterior
  function createMoroccanPlaster(maxAniso, tint) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(tint === "mosque" ? 71 : tint === "school" ? 73 : 67);
    ctx.fillStyle = tint === "mosque" ? "#474137" : tint === "school" ? "#3b3a34" : "#3a3128";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * 512, y = rnd() * 512;
      const d = Math.floor((rnd() - 0.5) * 32);
      ctx.fillStyle = `rgba(${68 + d},${58 + d},${48 + d},0.35)`;
      ctx.fillRect(x, y, 3 + rnd() * 8, 2 + rnd() * 6);
    }
    // Exposed stone patches underneath peeling plaster
    for (let i = 0; i < 18; i++) {
      const x = rnd() * 440, y = rnd() * 440;
      const w = 36 + rnd() * 65, h = 24 + rnd() * 44;
      ctx.fillStyle = "rgba(30,26,22,0.58)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(15,12,10,0.6)";
      ctx.lineWidth = 2;
      for (let by = y; by < y + h; by += 14) {
        ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + w, by); ctx.stroke();
      }
    }
    // Vertical rain streaks & damp bottom
    const bot = ctx.createLinearGradient(0, 330, 0, 512);
    bot.addColorStop(0, "rgba(12,14,10,0)");
    bot.addColorStop(1, "rgba(8,10,8,0.72)");
    ctx.fillStyle = bot;
    ctx.fillRect(0, 330, 512, 182);
    for (let i = 0; i < 36; i++) {
      const x = rnd() * 512;
      const g = ctx.createLinearGradient(x, 0, x, 512);
      g.addColorStop(0, "rgba(8,9,8,0.5)");
      g.addColorStop(0.5, "rgba(10,12,10,0.08)");
      g.addColorStop(1, "rgba(6,8,6,0.5)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 8 + rnd() * 24, 512);
    }
    // Cracks
    ctx.strokeStyle = "rgba(10,8,7,0.78)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      let x = rnd() * 512, y = rnd() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (rnd() - 0.5) * 44; y += rnd() * 50;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 2, 1.5, maxAniso, false),
      bump: makeBumpFromCanvas(c, 2, 1.5, maxAniso)
    };
  }

  // House 17 warm peeling hallway wallpaper (inspired by image_57f5cf00.png)
  function createPeelingWall(maxAniso, style) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(style === "hospital" ? 89 : 97);
    if (style === "hospital") {
      ctx.fillStyle = "#2b3b3a";
      ctx.fillRect(0, 0, 512, 512);
      // Lower clinical painted wainscot
      ctx.fillStyle = "#1f2e2d";
      ctx.fillRect(0, 320, 512, 192);
      ctx.fillStyle = "#3f5351";
      ctx.fillRect(0, 314, 512, 10);
      // Mold & peeling patches
      for (let i = 0; i < 65; i++) {
        const x = rnd() * 512, y = rnd() * 512, r = 14 + rnd() * 48;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, "rgba(10,16,15,0.68)");
        g.addColorStop(1, "rgba(10,16,15,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 280; i++) {
        ctx.fillStyle = `rgba(14,22,21,${0.2 + rnd() * 0.45})`;
        ctx.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 14, 6 + rnd() * 20);
      }
    } else {
      ctx.fillStyle = "#2d231a";
      ctx.fillRect(0, 0, 512, 512);
      // Aged vertical wallpaper stripes
      for (let x = 0; x < 512; x += 48) {
        ctx.fillStyle = "rgba(82,62,40,0.22)";
        ctx.fillRect(x + 6, 0, 14, 340);
      }
      // Dark carved wood wainscot panel lower half
      ctx.fillStyle = "#1c130d";
      ctx.fillRect(0, 340, 512, 172);
      ctx.fillStyle = "#362519";
      for (let x = 8; x < 512; x += 42) {
        ctx.fillRect(x, 354, 32, 144);
      }
      ctx.fillStyle = "#483322";
      ctx.fillRect(0, 334, 512, 10);
      // Heavy peeling water stains & cracks
      for (let i = 0; i < 58; i++) {
        const x = rnd() * 512, y = rnd() * 340, r = 16 + rnd() * 54;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, "rgba(10,7,5,0.68)");
        g.addColorStop(1, "rgba(10,7,5,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 2, 1, maxAniso, false),
      bump: makeBumpFromCanvas(c, 2, 1, maxAniso)
    };
  }

  function createWetWoodFloor(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(112);
    ctx.fillStyle = "#1f150e";
    ctx.fillRect(0, 0, 512, 512);
    const planks = 8, ph = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      const base = 34 + Math.floor(rnd() * 18);
      ctx.fillStyle = `rgb(${base + 14},${base},${Math.floor(base * 0.65)})`;
      ctx.fillRect(0, y + 2, 512, ph - 3);
      ctx.fillStyle = "rgba(8,5,3,0.28)";
      for (let g = 0; g < 18; g++) {
        ctx.fillRect(0, y + 2 + rnd() * (ph - 5), 512, 1 + rnd() * 2);
      }
      ctx.fillStyle = "rgba(5,3,2,0.88)";
      ctx.fillRect(Math.floor(rnd() * 400 + 40), y, 3, ph);
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = `rgba(10,7,5,${0.1 + rnd() * 0.28})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 6 + rnd() * 24, 3 + rnd() * 10);
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 4, 4, maxAniso, false),
      bump: makeBumpFromCanvas(c, 4, 4, maxAniso)
    };
  }

  function createTiles(maxAniso, labMode) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(labMode ? 131 : 127);
    const count = 8, ts = 512 / count;
    for (let r = 0; r < count; r++) {
      for (let col = 0; col < count; col++) {
        const alt = (r + col) % 2 === 0;
        const v = labMode ? (alt ? 92 : 76) : (alt ? 78 : 54);
        const red = labMode ? v - 14 : v - 6;
        const grn = labMode ? v + 4 : v + 8;
        const blu = labMode ? v + 6 : v + 4;
        ctx.fillStyle = `rgb(${red + Math.floor(rnd() * 12)},${grn + Math.floor(rnd() * 12)},${blu + Math.floor(rnd() * 12)})`;
        ctx.fillRect(col * ts + 2, r * ts + 2, ts - 4, ts - 4);
      }
    }
    ctx.strokeStyle = "rgba(6,10,9,0.78)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      const x = rnd() * 512, y = rnd() * 512;
      ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 80, y + (rnd() - 0.5) * 80);
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const x = rnd() * 512, y = rnd() * 512, rad = 16 + rnd() * 44;
      const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
      g.addColorStop(0, "rgba(12,18,16,0.48)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 4, 4, maxAniso, false),
      bump: makeBumpFromCanvas(c, 4, 4, maxAniso)
    };
  }

  function createConcrete(maxAniso) {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRandom(149);
    ctx.fillStyle = "#262b2d";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5500; i++) {
      const v = 26 + Math.floor(rnd() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 4, 2 + rnd() * 4);
    }
    for (let i = 0; i < 28; i++) {
      const x = rnd() * 512;
      const g = ctx.createLinearGradient(x, 0, x, 512);
      g.addColorStop(0, "rgba(6,9,10,0.55)");
      g.addColorStop(0.5, "rgba(10,14,14,0.12)");
      g.addColorStop(1, "rgba(6,8,9,0.52)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 12 + rnd() * 28, 512);
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 3, 2, maxAniso, false),
      bump: makeBumpFromCanvas(c, 3, 2, maxAniso)
    };
  }

  function createDoor(maxAniso, steel) {
    const { c, ctx } = makeCanvas(256, 512);
    const rnd = seededRandom(steel ? 211 : 193);
    ctx.fillStyle = steel ? "#262f33" : "#3a2417";
    ctx.fillRect(0, 0, 256, 512);
    if (steel) {
      ctx.strokeStyle = "#121719";
      ctx.lineWidth = 8;
      ctx.strokeRect(18, 20, 220, 210);
      ctx.strokeRect(18, 260, 220, 232);
      ctx.fillStyle = "#9d3228";
      ctx.font = "bold 22px Tahoma, Arial";
      ctx.textAlign = "center";
      ctx.fillText("ممنوع الدخول", 128, 124);
      ctx.fillStyle = "#c8d8d6";
      ctx.font = "bold 16px monospace";
      ctx.fillText("B2 · 03:17", 128, 160);
      ctx.save();
      ctx.beginPath(); ctx.rect(22, 392, 212, 28); ctx.clip();
      ctx.fillStyle = "#c8921e"; ctx.fillRect(22, 392, 212, 28);
      ctx.fillStyle = "#161616";
      for (let x = -40; x < 280; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 392); ctx.lineTo(x + 14, 392); ctx.lineTo(x + 2, 420); ctx.lineTo(x - 12, 420); ctx.fill();
      }
      ctx.restore();
    } else {
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = `rgba(14,8,4,${0.16 + rnd() * 0.25})`;
        ctx.fillRect(rnd() * 256, 0, 3 + rnd() * 9, 512);
      }
      // Traditional arched/paneled Moroccan wood door accent
      ctx.strokeStyle = "#180d07";
      ctx.lineWidth = 8;
      ctx.strokeRect(24, 28, 208, 196);
      ctx.strokeRect(24, 260, 208, 224);
      ctx.strokeStyle = "#5c4128";
      ctx.lineWidth = 3;
      ctx.strokeRect(38, 42, 180, 168);
      ctx.strokeRect(38, 274, 180, 196);
      // Iron studs
      ctx.fillStyle = "#1f1c18";
      for (let sy = 60; sy <= 450; sy += 65) {
        ctx.beginPath(); ctx.arc(46, sy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(210, sy, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    return {
      map: configure(new THREE.CanvasTexture(c), 1, 1, maxAniso, false),
      bump: makeBumpFromCanvas(c, 1, 1, maxAniso)
    };
  }

  function createArabicSign(title, subtitle, bg, fg, accent) {
    const { c, ctx } = makeCanvas(512, 192);
    ctx.fillStyle = bg || "#181512";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = accent || fg || "#b89f79";
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 152);
    ctx.direction = "rtl";
    ctx.fillStyle = fg || "#eadcc2";
    ctx.textAlign = "center";
    ctx.font = "bold 48px 'Cairo', 'Tajawal', Tahoma, Arial";
    ctx.fillText(title, 256, 98);
    if (subtitle) {
      ctx.font = "bold 24px 'Cairo', 'Tajawal', Tahoma, Arial";
      ctx.fillStyle = accent || "#a8987d";
      ctx.fillText(subtitle, 256, 148);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Frozen wall clock showing 03:17!
  function createClock0317() {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = "#d9ceb0";
    ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#221710"; ctx.lineWidth = 14; ctx.stroke();
    ctx.fillStyle = "#18120c";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, i % 3 === 0 ? 7 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#110d0a";
    ctx.lineCap = "round";
    // Hour hand (3 + 17/60)
    const ha = ((3 + 17 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(ha) * 58, 128 + Math.sin(ha) * 58); ctx.stroke();
    // Minute hand (17)
    const ma = (17 / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(ma) * 88, 128 + Math.sin(ma) * 88); ctx.stroke();
    ctx.fillStyle = "#8a1e1e";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("03:17", 128, 198);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPhoneScreen() {
    const { c, ctx } = makeCanvas(256, 384);
    ctx.fillStyle = "#080e14";
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = "#11202e";
    ctx.fillRect(0, 0, 256, 48);
    ctx.fillStyle = "#e05a5a";
    ctx.font = "bold 18px Tahoma, Arial";
    ctx.textAlign = "right";
    ctx.fillText("لا توجد إشارة", 240, 31);
    ctx.fillStyle = "#d9e4ea";
    ctx.textAlign = "left";
    ctx.font = "bold 18px monospace";
    ctx.fillText("03:17", 16, 31);
    ctx.fillStyle = "#1b2836";
    ctx.fillRect(16, 76, 224, 180);
    ctx.fillStyle = "#f0c97a";
    ctx.textAlign = "center";
    ctx.font = "bold 22px Tahoma, Arial";
    ctx.fillText("رسالة من: يوسف", 128, 114);
    ctx.fillStyle = "#edf2f4";
    ctx.font = "18px Tahoma, Arial";
    ctx.fillText("لا تأتِ إلى المنزل", 128, 162);
    ctx.fillText("بعد منتصف الليل...", 128, 194);
    ctx.fillText("مهما سمعت صوتي.", 128, 226);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createFamilyPhoto() {
    const { c, ctx } = makeCanvas(256, 320);
    ctx.fillStyle = "#261f19";
    ctx.fillRect(0, 0, 256, 320);
    const g = ctx.createRadialGradient(128, 145, 22, 128, 160, 175);
    g.addColorStop(0, "rgba(150,132,102,0.52)");
    g.addColorStop(1, "rgba(14,12,10,0.92)");
    ctx.fillStyle = g;
    ctx.fillRect(16, 16, 224, 240);
    // House door silhouette behind
    ctx.fillStyle = "#17130f";
    ctx.fillRect(88, 66, 80, 160);
    // Youssef figure
    ctx.fillStyle = "#0e0c0b";
    ctx.beginPath(); ctx.arc(128, 134, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(102, 158, 52, 92);
    // Tall shadow lurking on right edge
    ctx.fillStyle = "rgba(5,5,7,0.88)";
    ctx.beginPath(); ctx.ellipse(212, 84, 14, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(198, 108, 26, 145);
    ctx.fillStyle = "#cbb793";
    ctx.font = "bold 20px Tahoma, Arial";
    ctx.textAlign = "center";
    ctx.fillText("يوسف · المنزل 17", 128, 294);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Surveillance screen showing Adam standing outside House 17 before arrival!
  function createSurveillanceAdam() {
    const { c, ctx } = makeCanvas(320, 220);
    ctx.fillStyle = "#081412";
    ctx.fillRect(0, 0, 320, 220);
    // Scanlines
    for (let y = 0; y < 220; y += 4) {
      ctx.fillStyle = "rgba(255,255,255,0.035)";
      ctx.fillRect(0, y, 320, 1);
    }
    // House doorway glow
    ctx.fillStyle = "rgba(90,180,155,0.16)";
    ctx.fillRect(110, 42, 100, 140);
    // Adam silhouette holding flashlight
    ctx.fillStyle = "#040807";
    ctx.beginPath(); ctx.arc(160, 86, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(138, 108, 44, 76);
    ctx.fillStyle = "rgba(180, 255, 225, 0.72)";
    ctx.beginPath(); ctx.moveTo(182, 128); ctx.lineTo(255, 96); ctx.lineTo(255, 162); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5ee6be";
    ctx.font = "bold 14px monospace";
    ctx.fillText("CAM 04 · HOUSE 17", 14, 24);
    ctx.fillStyle = "#e0584e";
    ctx.fillText("● REC -18Y · 03:17", 14, 204);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createMonitorWaveform() {
    const { c, ctx } = makeCanvas(256, 192);
    ctx.fillStyle = "#051412";
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = "#164840";
    for (let x = 0; x < 256; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 192); ctx.stroke();
    }
    for (let y = 0; y < 192; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    ctx.strokeStyle = "#3ce8b5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < 256; x += 3) {
      const y = 96 + Math.sin(x * 0.16) * 32 * Math.sin(x * 0.032);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#76f2cd";
    ctx.font = "bold 13px monospace";
    ctx.fillText("ECHO SIGNAL · 03:17", 16, 26);
    ctx.fillStyle = "#e35b4e";
    ctx.fillText("VOICE MIMIC ACTIVE", 16, 174);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createTreeMark() {
    const { c, ctx } = makeCanvas(128, 128);
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = "#d99d45";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(64, 18); ctx.lineTo(64, 108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, 52); ctx.lineTo(64, 18); ctx.lineTo(98, 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, 78); ctx.lineTo(92, 78); ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createDustSprite() {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(218,228,224,0.82)");
    g.addColorStop(0.5, "rgba(155,175,170,0.28)");
    g.addColorStop(1, "rgba(120,130,130,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function createStainDecal() {
    const { c, ctx } = makeCanvas(256, 256);
    const rnd = seededRandom(521);
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 112);
    g.addColorStop(0, "rgba(68, 14, 12, 0.72)");
    g.addColorStop(0.55, "rgba(44, 10, 8, 0.38)");
    g.addColorStop(1, "rgba(28, 5, 5, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = "rgba(56,12,10,0.55)";
      const a = rnd() * Math.PI * 2, d = 38 + rnd() * 68;
      ctx.beginPath(); ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 4 + rnd() * 14, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createAll(maxAniso) {
    return {
      asphalt: createWetAsphalt(maxAniso),
      mud: createMudGround(maxAniso),
      forestFloor: createForestFloor(maxAniso),
      plasterVillage: createMoroccanPlaster(maxAniso, "village"),
      plasterMosque: createMoroccanPlaster(maxAniso, "mosque"),
      plasterSchool: createMoroccanPlaster(maxAniso, "school"),
      wallHouse17: createPeelingWall(maxAniso, "house"),
      wallHospital: createPeelingWall(maxAniso, "hospital"),
      woodFloor: createWetWoodFloor(maxAniso),
      hospTile: createTiles(maxAniso, false),
      labTile: createTiles(maxAniso, true),
      concrete: createConcrete(maxAniso),
      doorWood: createDoor(maxAniso, false),
      doorSteel: createDoor(maxAniso, true),
      signVillage: createArabicSign("وادي الظلال", "مغلق منذ 18 سنة", "#171411", "#eadbc0", "#b88a44"),
      signHouse17: createArabicSign("المنزل رقم 17", "منزل العائلة", "#1c130e", "#f0e0c4", "#b88a44"),
      signShop: createArabicSign("دكان مغلق", "مقفل منذ 03:17", "#191512", "#d8cdb8", "#8f6d3d"),
      signSchool: createArabicSign("المدرسة المهجورة", "وادي الظلال", "#171a16", "#d5d8ca", "#7e8a72"),
      signMosque: createArabicSign("مسجد وادي الظلال", "الساحة الرئيسية", "#151a18", "#e8e4d4", "#6b9c87"),
      signHospital: createArabicSign("المستشفى المهجور", "طوارئ · أجنحة المرضى", "#101b1b", "#d8f0ed", "#4ea398"),
      signForest: createArabicSign("الغابة السوداء", "اتبع علامات الأشجار", "#101614", "#dbe0d6", "#c49646"),
      signLab: createArabicSign("المختبر السري", "محطة الأبحاث · B2", "#0f191c", "#d6f2ee", "#c4453d"),
      clock0317: createClock0317(),
      phoneScreen: createPhoneScreen(),
      familyPhoto: createFamilyPhoto(),
      survAdam: createSurveillanceAdam(),
      monitor: createMonitorWaveform(),
      treeMark: createTreeMark(),
      dust: createDustSprite(),
      stain: createStainDecal()
    };
  }

  return { createAll };
})();
