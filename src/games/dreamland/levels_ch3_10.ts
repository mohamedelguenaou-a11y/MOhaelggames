import * as THREE from "three";
import { buildVexor, buildGrimlock, buildMrMoon, buildJinx } from "./models";
import { DreamTextures } from "./textures";
import { ChapterId } from "./types";
import type { BuiltDreamChapter, LevelHelpers } from "./levels";

/**
 * Builds Chapters 3 through 10 as distinct, fully playable interconnected 3D levels:
 * 3. مدينة الملاهي المهجورة (Carousel & Jinx)
 * 4. مدرسة الشخصيات (Classrooms, Locker Code 1-2-3-4 & Grimlock)
 * 5. المختبر الأزرق (Cryogenic Lab, Power Conduction & Vexor)
 * 6. الأرشيف المفقود (Archive Vault 2-4-1-3 & Vexor)
 * 7. السيد قمر (Colossal Assembly Hall & Mr. Moon)
 * 8. المدينة السفلية (BAY 09 Pipes & Railway & Jinx)
 * 9. الغرفة صفر (PROJECT DREAM Core Chamber & Grimlock)
 * 10. الليلة الأخيرة (Multi-Encounter Finale Arena & 3 Endings)
 */
export function buildExtraChapter(
  cid: ChapterId,
  built: BuiltDreamChapter,
  h: LevelHelpers,
  tex: DreamTextures
): BuiltDreamChapter {
  const { group } = built;
  const { addCol, addWall, makeTarget, makeExitDoor, addSaveAndNote, mats } = h;

  // ════════════════════════════════════════════════════════════════
  // CH 3: مدينة الملاهي المهجورة (Amusement City & Jinx)
  // ════════════════════════════════════════════════════════════════
  if (cid === 3) {
    built.bounds = { minX: -16.0, maxX: 16.0, minZ: -19.0, maxZ: 17.5 };
    built.spawn.set(0, 0, 15.5);
    built.exitPos.set(0, 0, -19.2);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 40), mats.factory);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(36, 40), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 11.0;
    group.add(ceil);

    addWall(0, -20, 36, 11, 0.5, mats.slate);
    addWall(0, 18.5, 36, 11, 0.5, mats.slate);
    addWall(-17, 0, 0.5, 11, 40, mats.slate);
    addWall(17, 0, 0.5, 11, 40, mats.slate);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 3.2),
      new THREE.MeshBasicMaterial({ map: tex.carouselSign })
    );
    sign.position.set(0, 6.2, -19.6);
    group.add(sign);

    // Center spinning Carousel platform!
    const carousel = new THREE.Group();
    carousel.position.set(0, 0, -2.0);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 0.5, 20),
      new THREE.MeshStandardMaterial({ color: 0x5c244f, roughness: 0.5, metalness: 0.4 })
    );
    base.position.y = 0.25;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.8, 2.2, 20),
      new THREE.MeshStandardMaterial({ color: 0x99264e, roughness: 0.5 })
    );
    roof.position.y = 4.6;
    const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.2, 12), mats.steel);
    centerPole.position.y = 2.2;
    carousel.add(base, roof, centerPole);
    const horseCols = [0xf59e0b, 0x3b82f6, 0x22c55e, 0xec4899, 0xef4444, 0x38bdf8];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8), mats.steel);
      pole.position.set(Math.cos(a) * 3.1, 2.1, Math.sin(a) * 3.1);
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.65, 1.15),
        new THREE.MeshStandardMaterial({ color: horseCols[i], roughness: 0.4 })
      );
      seat.position.set(Math.cos(a) * 3.1, 1.55 + (i % 2) * 0.45, Math.sin(a) * 3.1);
      seat.rotation.y = -a;
      carousel.add(pole, seat);
    }
    group.add(carousel);
    built.carouselGroup = carousel;
    addCol(-4.3, 4.3, -6.3, 2.3);

    const pinkSpot = new THREE.PointLight(0xf472b6, 3.0, 26, 1.4);
    pinkSpot.position.set(0, 8.2, -2.0);
    group.add(pinkSpot);

    // Ticket booths flanking plaza
    [
      [-11.5, 6.0],
      [11.5, 6.0],
      [-11.5, -10.5],
      [11.5, -10.5],
    ].forEach(([bx, bz]) => {
      addWall(bx, bz, 3.4, 3.2, 2.8, mats.wood);
    });

    makeTarget("ch3_fuse_1", -11.5, 1.5, 10.5, "fuse", 0xf59e0b, "مصهر كهربائي 1", "any", {
      invId: "inv_fuse_1",
      invName: "مصهر الملاهي #1",
      invDesc: "مصهر عالي الجهد لتشغيل مولد الأرجوحة.",
      invColor: "#F59E0B",
    });
    makeTarget("ch3_fuse_2", 11.5, 1.5, 1.5, "fuse", 0xf59e0b, "مصهر كهربائي 2", "any", {
      invId: "inv_fuse_2",
      invName: "مصهر الملاهي #2",
      invDesc: "مصهر كهربائي من كشك التذاكر الشرقي.",
      invColor: "#F59E0B",
    });
    makeTarget("ch3_fuse_3", -11.5, 1.5, -14.5, "fuse", 0xf59e0b, "مصهر كهربائي 3", "any", {
      invId: "inv_fuse_3",
      invName: "مصهر الملاهي #3",
      invDesc: "مصهر كهربائي بجوار بوابة المدرسة.",
      invColor: "#F59E0B",
    });
    makeTarget("ch3_switch", 0, 1.6, -13.5, "carousel_switch", 0xec4899, "تشغيل مولّد الملاهي");
    makeTarget("tape_3", 11.5, 1.25, -14.5, "tape", 0xe5383b, "تسجيل صوتي #03", "any", { tapeId: "dl_tape_3" });
    addSaveAndNote(13.5, 14.0, -13.2, 1.5, 14.0, 3);

    const jinx = buildJinx(tex);
    jinx.position.set(0, 0, -10.5);
    group.add(jinx);
    built.monster = jinx;
    built.monsterHome.set(0, 0, -10.5);
    built.monsterSpeed = 3.15;
    built.monsterActive = true;

    built.exitLight = makeExitDoor(0, -19.55);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 4: مدرسة الشخصيات (Classroom, Lockers 1-2-3-4 & Grimlock)
  // ════════════════════════════════════════════════════════════════
  if (cid === 4) {
    built.bounds = { minX: -12.8, maxX: 12.8, minZ: -17.5, maxZ: 15.8 };
    built.spawn.set(0, 0, 14.0);
    built.exitPos.set(0, 0, -17.6);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 36), mats.checkered);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 36), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 6.2;
    group.add(ceil);

    addWall(0, -18.2, 28, 6.2, 0.5, mats.teal);
    addWall(0, 16.5, 28, 6.2, 0.5, mats.teal);
    addWall(-13.6, 0, 0.5, 6.2, 36, mats.teal);
    addWall(13.6, 0, 0.5, 6.2, 36, mats.teal);

    // Huge green chalkboard
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 3.2),
      new THREE.MeshBasicMaterial({ map: tex.schoolBoard })
    );
    board.position.set(0, 3.3, -17.85);
    group.add(board);

    const warmLight = new THREE.PointLight(0xfde68a, 2.2, 28, 1.5);
    warmLight.position.set(0, 5.2, 0);
    group.add(warmLight);

    // Rows of wooden classroom desks
    [-6.2, 6.2].forEach((dx) => {
      [-6.5, 0.5, 7.5].forEach((dz) => {
        addWall(dx, dz, 2.8, 0.95, 1.4, mats.wood);
      });
    });

    // Numbered Locker Puzzle (1 → 2 → 3 → 4)
    const lockPos = [
      { n: 1, x: -9.8, z: -12.5, c: 0x3b82f6 },
      { n: 2, x: -3.2, z: -12.5, c: 0x22c55e },
      { n: 3, x: 3.2, z: -12.5, c: 0xf59e0b },
      { n: 4, x: 9.8, z: -12.5, c: 0xef4444 },
    ];
    lockPos.forEach((lk) => {
      makeTarget(`ch4_lock_${lk.n}`, lk.x, 1.8, lk.z, "code_btn", lk.c, `خزانة رقم ${lk.n}`, "any", {
        codeNum: lk.n,
      });
    });

    makeTarget("ch4_key", 0, 1.45, -15.0, "school_key", 0xfde68a, "مفتاح المدرسة الرئيسي", "any", {
      invId: "inv_school_key",
      invName: "مفتاح مدرسة الشخصيات",
      invDesc: "مفتاح نحاسي يفتح مصعد المختبر الأزرق.",
      invColor: "#FDE68A",
    });
    makeTarget("tape_4", 9.8, 1.25, 10.5, "tape", 0xe5383b, "تسجيل صوتي #04", "any", { tapeId: "dl_tape_4" });
    addSaveAndNote(-10.5, 11.5, 6.2, 1.35, 7.5, 4);

    // Lumbering Grimlock patrolling the classroom
    const grimlock = buildGrimlock(tex);
    grimlock.position.set(0, 0, -4.0);
    group.add(grimlock);
    built.monster = grimlock;
    built.monsterHome.set(0, 0, -4.0);
    built.monsterSpeed = 2.6;
    built.monsterActive = true;

    built.exitLight = makeExitDoor(0, -17.85);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 5: المختبر الأزرق (Cryogenic Lab, Power Conduction & Vexor)
  // ════════════════════════════════════════════════════════════════
  if (cid === 5) {
    built.bounds = { minX: -12.8, maxX: 12.8, minZ: -17.5, maxZ: 15.8 };
    built.spawn.set(0, 0, 14.0);
    built.exitPos.set(0, 0, -17.6);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 36), mats.labFloor);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 36), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 6.8;
    group.add(ceil);

    addWall(0, -18.2, 28, 6.8, 0.5, mats.slate);
    addWall(0, 16.5, 28, 6.8, 0.5, mats.slate);
    addWall(-13.6, 0, 0.5, 6.8, 36, mats.slate);
    addWall(13.6, 0, 0.5, 6.8, 36, mats.slate);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 2.9),
      new THREE.MeshBasicMaterial({ map: tex.blueLabSign })
    );
    sign.position.set(0, 4.7, -17.85);
    group.add(sign);

    // Glowing cryogenic containment pods
    const podMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.65,
    });
    [
      [-7.5, -5.0],
      [7.5, -5.0],
      [-7.5, 5.0],
      [7.5, 5.0],
    ].forEach(([px, pz]) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.2, 16), podMat);
      pod.position.set(px, 2.2, pz);
      group.add(pod);
      addCol(px - 1.2, px + 1.2, pz - 1.2, pz + 1.2);
      const l = new THREE.PointLight(0x38bdf8, 1.5, 10, 2);
      l.position.set(px, 2.6, pz);
      group.add(l);
    });

    makeTarget("pwr_src_5", -11.2, 1.9, 10.2, "power_source", 0x3b82f6, "اشحن الطاقة الزرقاء", "blue");
    makeTarget("node_5_1", 11.2, 1.9, 10.2, "power_node", 0x22c55e, "محول المختبر 1", "green");
    makeTarget("node_5_2", -11.2, 1.9, -12.2, "power_node", 0x22c55e, "محول المختبر 2", "green");
    makeTarget("node_5_3", 11.2, 1.9, -12.2, "power_node", 0x22c55e, "محول المختبر 3", "green");
    makeTarget("tape_5", 0, 1.2, 2.5, "tape", 0xe5383b, "تسجيل صوتي #05", "any", { tapeId: "dl_tape_5" });
    addSaveAndNote(0, 10.5, 0, 1.35, -9.5, 5);

    const vexor = buildVexor(tex);
    vexor.position.set(0, 0, -12.0);
    group.add(vexor);
    built.monster = vexor;
    built.monsterHome.set(0, 0, -12.0);
    built.monsterSpeed = 3.05;
    built.monsterActive = true;

    built.exitLight = makeExitDoor(0, -17.85);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 6: الأرشيف المفقود (Racks, Vault Code 2-4-1-3 & Vexor)
  // ════════════════════════════════════════════════════════════════
  if (cid === 6) {
    built.bounds = { minX: -13.2, maxX: 13.2, minZ: -17.5, maxZ: 15.8 };
    built.spawn.set(0, 0, 14.2);
    built.exitPos.set(0, 0, -17.6);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 36), mats.checkered);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 36), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 7.0;
    group.add(ceil);

    addWall(0, -18.2, 28, 7.0, 0.5, mats.wood);
    addWall(0, 16.5, 28, 7.0, 0.5, mats.wood);
    addWall(-14.0, 0, 0.5, 7.0, 36, mats.wood);
    addWall(14.0, 0, 0.5, 7.0, 36, mats.wood);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 2.9),
      new THREE.MeshBasicMaterial({ map: tex.archiveSign })
    );
    sign.position.set(0, 4.9, -17.85);
    group.add(sign);

    // Towering archive filing shelves
    [-8.5, 8.5].forEach((rx) => {
      [-6.5, 2.0].forEach((rz) => {
        addWall(rx, rz, 2.2, 5.2, 5.0, mats.steel);
      });
    });

    const amberLamp = new THREE.PointLight(0xd4a428, 2.2, 26, 1.5);
    amberLamp.position.set(0, 5.6, 0);
    group.add(amberLamp);

    // Vault Keypad Code Puzzle (2 → 4 → 1 → 3)
    [
      { n: 1, x: -7.5, c: 0x3b82f6 },
      { n: 2, x: -2.5, c: 0xf59e0b },
      { n: 3, x: 2.5, c: 0x22c55e },
      { n: 4, x: 7.5, c: 0xec4899 },
    ].forEach((b) => {
      makeTarget(`ch6_code_${b.n}`, b.x, 1.8, -14.2, "code_btn", b.c, `مفتاح رمز ${b.n}`, "any", {
        codeNum: b.n,
      });
    });

    makeTarget("ch6_file_1", -11.8, 1.45, -2.2, "archive_file", 0xfde68a, "ملف سري #1", "any", {
      invId: "inv_file_1",
      invName: "ملف أطفال 2006",
      invDesc: "سجل رسمي مخفي يوثّق اختفاء ياسين.",
      invColor: "#FDE68A",
    });
    makeTarget("ch6_file_2", 11.8, 1.45, 6.2, "archive_file", 0xfde68a, "ملف سري #2", "any", {
      invId: "inv_file_2",
      invName: "خريطة الغرفة صفر",
      invDesc: "مخطط مسحوب من الأرشيف الرسمي للمصنع.",
      invColor: "#FDE68A",
    });
    makeTarget("tape_6", -11.8, 1.25, 10.5, "tape", 0xe5383b, "تسجيل صوتي #06", "any", { tapeId: "dl_tape_6" });
    addSaveAndNote(11.6, 12.2, 0, 1.35, 8.5, 6);

    const vexor = buildVexor(tex);
    vexor.position.set(0, 0, -9.5);
    group.add(vexor);
    built.monster = vexor;
    built.monsterHome.set(0, 0, -9.5);
    built.monsterSpeed = 3.1;
    built.monsterActive = true;

    built.exitLight = makeExitDoor(0, -17.85);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 7: السيد قمر (Colossal Assembly Hall & Mr. Moon)
  // ════════════════════════════════════════════════════════════════
  if (cid === 7) {
    built.bounds = { minX: -17.2, maxX: 17.2, minZ: -21.2, maxZ: 17.2 };
    built.spawn.set(0, 0, 14.5);
    built.exitPos.set(0, 0, -21.4);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 40), mats.factory);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(36, 40), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 11.5;
    group.add(ceil);

    addWall(0, -22, 36, 11.5, 0.5, mats.steel);
    addWall(0, 18, 36, 11.5, 0.5, mats.steel);
    addWall(-18, 0, 0.5, 11.5, 40, mats.steel);
    addWall(18, 0, 0.5, 11.5, 40, mats.steel);

    const skyLight = new THREE.SpotLight(0xd9ecff, 4.2, 45, Math.PI / 3.2, 0.5, 0.8);
    skyLight.position.set(0, 11.2, -5.0);
    skyLight.target.position.set(0, 2.5, -14.0);
    group.add(skyLight, skyLight.target);

    [0x9e3b58, 0x246b75, 0x8f2c2c].forEach((col, i) => {
      const ban = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 4.8),
        new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.9 })
      );
      ban.position.set(-9 + i * 9, 8.8, 2.0);
      group.add(ban);
    });

    const moon = buildMrMoon(tex);
    moon.position.set(0, 0, -14.2);
    group.add(moon);
    built.mrMoonHero = moon;
    addCol(-3.0, 3.0, -17.0, -11.5);

    [
      [-8, 4],
      [8, 4],
      [-10, -6],
      [10, -6],
    ].forEach(([cx, cz]) => addWall(cx, cz, 2.8, 2.0, 2.4, mats.steel));

    const vexor = buildVexor(tex);
    vexor.position.set(-10, 0, -10);
    group.add(vexor);
    built.monster = vexor;
    built.monsterHome.set(-10, 0, -10);
    built.monsterSpeed = 3.35;
    built.monsterActive = true;

    makeTarget("ch7_lk_1", -14, 2.5, 8, "lock_switch", 0xec4899, "قفل البوابة 1");
    makeTarget("ch7_lk_2", 14, 2.5, 8, "lock_switch", 0x3b82f6, "قفل البوابة 2", "blue");
    makeTarget("ch7_lk_3", -14, 2.5, -14, "lock_switch", 0x22c55e, "قفل البوابة 3", "green");
    makeTarget("ch7_lk_4", 14, 2.5, -14, "lock_switch", 0xf59e0b, "قفل البوابة 4");
    makeTarget("tape_7", 0, 1.2, 6.0, "tape", 0xe5383b, "تسجيل صوتي #07", "any", { tapeId: "dl_tape_7" });
    addSaveAndNote(14.5, 13.5, -14.5, 1.45, 13.5, 7);

    built.exitLight = makeExitDoor(0, -21.6);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 8: المدينة السفلية (BAY 09 Underground Tunnel & Jinx)
  // ════════════════════════════════════════════════════════════════
  if (cid === 8) {
    built.bounds = { minX: -12.6, maxX: 12.6, minZ: -19.2, maxZ: 15.8 };
    built.spawn.set(0, 0, 14.0);
    built.exitPos.set(0, 0, -19.4);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 38), mats.factory);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 38), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 6.8;
    group.add(ceil);

    addWall(0, -20, 28, 6.8, 0.5, mats.brick);
    addWall(0, 16.5, 28, 6.8, 0.5, mats.brick);
    addWall(-13.5, 0, 0.5, 6.8, 38, mats.brick);
    addWall(13.5, 0, 0.5, 6.8, 38, mats.brick);

    const b9 = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.55),
      new THREE.MeshBasicMaterial({ map: tex.bay09Sign })
    );
    b9.position.set(0, 4.4, -7.2);
    group.add(b9);
    const b9Glow = new THREE.PointLight(0xf5b822, 2.2, 18, 2);
    b9Glow.position.set(0, 4.0, -5.8);
    group.add(b9Glow);

    // Overhead pipes + floor rails
    const rPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 28, 12),
      new THREE.MeshStandardMaterial({ color: 0xa62624, metalness: 0.55, roughness: 0.45 })
    );
    rPipe.rotation.x = Math.PI / 2;
    rPipe.position.set(-7.5, 5.2, -2);
    const cPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 28, 12),
      new THREE.MeshStandardMaterial({ color: 0x207b94, metalness: 0.55, roughness: 0.45 })
    );
    cPipe.rotation.x = Math.PI / 2;
    cPipe.position.set(7.5, 5.2, -2);
    group.add(rPipe, cPipe);

    [-1.4, 1.4].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 34), mats.steel);
      rail.position.set(rx, 0.07, -1);
      group.add(rail);
    });

    addWall(-4.2, -4, 1.3, 6.8, 1.3, mats.steel);
    addWall(4.2, -4, 1.3, 6.8, 1.3, mats.steel);

    makeTarget("ch8_tk_1", -10.5, 1.5, 6.5, "turbine_key", 0xf59e0b, "مفتاح التوربين 1", "any", {
      invId: "inv_turb_1",
      invName: "مفتاح التوربين #1",
      invDesc: "يُستخدم لتشغيل مصعد الغرفة صفر.",
      invColor: "#F59E0B",
    });
    makeTarget("ch8_tk_2", 10.5, 1.5, -13.5, "turbine_key", 0xf59e0b, "مفتاح التوربين 2", "any", {
      invId: "inv_turb_2",
      invName: "مفتاح التوربين #2",
      invDesc: "مفتاح احتياطي من نفق السكة القديم.",
      invColor: "#F59E0B",
    });
    makeTarget("ch8_j_1", 10.5, 1.9, 6.5, "junction", 0x38bdf8, "محول النفق 1");
    makeTarget("ch8_j_2", -10.5, 1.9, -12.5, "junction", 0x38bdf8, "محول النفق 2");
    makeTarget("ch8_j_3", 0, 1.9, -14.8, "junction", 0x22c55e, "محول المصعد الرئيسي");
    makeTarget("tape_8", 0, 1.2, 4.0, "tape", 0xe5383b, "تسجيل صوتي #08", "any", { tapeId: "dl_tape_8" });
    addSaveAndNote(10.5, 12.2, -10.5, 1.45, 12.2, 8);

    const jinx = buildJinx(tex);
    jinx.position.set(0, 0, -11.5);
    group.add(jinx);
    built.monster = jinx;
    built.monsterHome.set(0, 0, -11.5);
    built.monsterSpeed = 3.5;
    built.monsterActive = true;

    built.exitLight = makeExitDoor(0, -19.55);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 9: الغرفة صفر (PROJECT DREAM Core Chamber & Grimlock)
  // ════════════════════════════════════════════════════════════════
  if (cid === 9) {
    built.bounds = { minX: -12.5, maxX: 12.5, minZ: -14.8, maxZ: 14.5 };
    built.spawn.set(0, 0, 12.2);
    built.exitPos.set(0, 0, -15.0);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 32), mats.labFloor);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(28, 32), mats.ceil);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 7.4;
    group.add(ceil);

    addWall(0, -15.5, 28, 7.4, 0.5, mats.slate);
    addWall(0, 15.5, 28, 7.4, 0.5, mats.slate);
    addWall(-13.5, 0, 0.5, 7.4, 32, mats.slate);
    addWall(13.5, 0, 0.5, 7.4, 32, mats.slate);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.0, 2.9),
      new THREE.MeshBasicMaterial({ map: tex.roomZeroSign })
    );
    sign.position.set(0, 5.2, -15.1);
    group.add(sign);

    const coreBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.8, 24), mats.steel);
    coreBase.position.set(0, 0.4, -3.5);
    const coreGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.3, 5.4, 20),
      new THREE.MeshStandardMaterial({
        color: 0x1ee3b6,
        emissive: 0x0e8f6d,
        emissiveIntensity: 1.3,
        transparent: true,
        opacity: 0.72,
      })
    );
    coreGlow.position.set(0, 3.3, -3.5);
    const coreLight = new THREE.PointLight(0x1ee3b6, 3.5, 24, 2);
    coreLight.position.set(0, 3.5, -3.5);
    group.add(coreBase, coreGlow, coreLight);
    addCol(-2.4, 2.4, -5.9, -1.1);

    makeTarget("ch9_key_adam", -8.5, 1.8, -3.5, "core_key", 0x3b82f6, "مفتاح آدم", "blue", {
      invId: "inv_key_adam",
      invName: "مفتاح آدم",
      invDesc: "أحد مفاتيح نواة PROJECT DREAM.",
      invColor: "#60A5FA",
    });
    makeTarget("ch9_key_yassin", 8.5, 1.8, -3.5, "core_key", 0x22c55e, "مفتاح ياسين", "green", {
      invId: "inv_key_yassin",
      invName: "مفتاح ياسين",
      invDesc: "مفتاح محفوظ باسم الأخ المفقود.",
      invColor: "#4ADE80",
    });
    makeTarget("ch9_key_moon", 0, 1.8, -10.5, "core_key", 0xec4899, "مفتاح السيد قمر", "any", {
      invId: "inv_key_moon",
      invName: "مفتاح السيد قمر",
      invDesc: "القطعة الأخيرة لفتح الليلة الأخيرة.",
      invColor: "#F472B6",
    });
    makeTarget("tape_9", 0, 1.2, 6.2, "tape", 0xe5383b, "تسجيل صوتي #09", "any", { tapeId: "dl_tape_9" });
    addSaveAndNote(10.2, 10.2, -10.2, 1.45, 10.2, 9);

    const grimlock = buildGrimlock(tex);
    grimlock.position.set(-7.5, 0, -10.5);
    group.add(grimlock);
    built.monster = grimlock;
    built.monsterHome.set(-7.5, 0, -10.5);
    built.monsterSpeed = 2.8;
    built.monsterActive = true;

    built.exitLight = makeExitDoor(0, -15.15);
    return built;
  }

  // ════════════════════════════════════════════════════════════════
  // CH 10: الليلة الأخيرة (Multi-Encounter Finale & 3 Endings)
  // ════════════════════════════════════════════════════════════════
  built.bounds = { minX: -16.8, maxX: 16.8, minZ: -20.5, maxZ: 17.5 };
  built.spawn.set(0, 0, 15.2);
  built.exitPos.set(0, 0, -20.6);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 42), mats.factory);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(36, 42), mats.ceil);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 12.0;
  group.add(ceil);

  addWall(0, -21.2, 36, 12, 0.5, mats.slate);
  addWall(0, 18.2, 36, 12, 0.5, mats.slate);
  addWall(-17.8, 0, 0.5, 12, 42, mats.slate);
  addWall(17.8, 0, 0.5, 12, 42, mats.slate);

  const pinkKey = new THREE.PointLight(0xec4899, 3.6, 36, 1.3);
  pinkKey.position.set(0, 8.5, -5.0);
  group.add(pinkKey);

  // Towering Mr. Moon watching the finale!
  const moon = buildMrMoon(tex);
  moon.position.set(0, 0, -14.8);
  group.add(moon);
  built.mrMoonHero = moon;
  addCol(-3.0, 3.0, -17.5, -12.0);

  // 4 Containment Pillars
  makeTarget("ch10_p1", -12.0, 1.6, 9.0, "pillar", 0x3b82f6, "عمود الاحتواء 1");
  makeTarget("ch10_p2", 12.0, 1.6, 9.0, "pillar", 0x22c55e, "عمود الاحتواء 2");
  makeTarget("ch10_p3", -12.0, 1.6, -9.0, "pillar", 0xf59e0b, "عمود الاحتواء 3");
  makeTarget("ch10_p4", 12.0, 1.6, -9.0, "pillar", 0xec4899, "عمود الاحتواء 4");
  makeTarget("tape_10", 0, 1.2, 5.2, "tape", 0xe5383b, "تسجيل صوتي #10", "any", { tapeId: "dl_tape_10" });
  addSaveAndNote(14.0, 14.5, -14.0, 1.45, 14.5, 10);

  // Both Vexor AND Jinx actively patrol during the finale!
  const vexor = buildVexor(tex);
  vexor.position.set(-10.0, 0, -6.0);
  group.add(vexor);
  built.monster = vexor;
  built.monsterHome.set(-10.0, 0, -6.0);
  built.monsterSpeed = 3.2;
  built.monsterActive = true;

  const jinx = buildJinx(tex);
  jinx.position.set(10.0, 0, -6.0);
  group.add(jinx);
  built.extraMonsters.push({ mesh: jinx, speed: 3.45 });

  built.exitLight = makeExitDoor(0, -20.85);
  return built;
}
