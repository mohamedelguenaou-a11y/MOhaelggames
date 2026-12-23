/**
 * THE LAST NIGHT — الليلة الأخيرة
 * بناء العالم ثلاثي الأبعاد الكامل لقرية وادي الظلال (8 فصول متصلة)
 * 1. الطريق المظلم       (X:-12..12,  Z:44..62,   Y:0)
 * 2. القرية المهجورة     (X:-24..24,  Z:8..44,    Y:0)
 * 3. المنزل رقم 17       (X:-27..-11, Z:11..25,   Y:0)
 * 4. المستشفى المهجور    (X:11..27,   Z:11..27,   Y:0)
 * 5. الغابة السوداء       (X:-22..22,  Z:-24..8,   Y:0)
 * 6. المختبر السري       (X:-14..14,  Z:-42..-30, Y:-4.0)
 * 7/8. المراقبة والتحكم   (X:-14..14,  Z:-54..-42, Y:-4.0)
 */
window.TLN_WORLD = (function () {
  function build(scene, tex, isSoftwareGl) {
    const colliders = [];
    const interactables = [];
    const doors = {};
    const drawers = {};
    const flickeringLights = [];
    const hospitalLights = [];
    const labLights = [];
    const controlLights = [];
    const tankFluids = [];
    const rainDrops = [];
    let hospFuseIndicators = [];
    let hospBreakerLever = null;
    let carGroup = null;
    let lightningLight = null;
    let shadowTreeMark = null;
    let emergencyMode = false;
    let rainEnabled = true;

    function addCollider(minX, maxX, minZ, maxZ, minY, maxY, tag) {
      const col = {
        minX, maxX, minZ, maxZ,
        minY: minY === undefined ? -6 : minY,
        maxY: maxY === undefined ? 6 : maxY,
        enabled: true,
        tag: tag || "solid"
      };
      colliders.push(col);
      return col;
    }

    function addWall(x, y, z, w, h, d, mat, collide, castSh) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      m.receiveShadow = true;
      m.castShadow = !!castSh && !isSoftwareGl;
      scene.add(m);
      if (collide !== false) {
        addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h);
      }
      return m;
    }

    function pbr(tObj, rough, metal, bumpScale) {
      return new THREE.MeshStandardMaterial({
        map: tObj.map,
        bumpMap: tObj.bump,
        bumpScale: bumpScale !== undefined ? bumpScale : 0.04,
        roughness: rough,
        metalness: metal
      });
    }

    // PBR Materials
    const matAsphalt = pbr(tex.asphalt, 0.42, 0.14, 0.03);
    const matMud = pbr(tex.mud, 0.88, 0.04, 0.05);
    const matForestFloor = pbr(tex.forestFloor, 0.94, 0.02, 0.05);
    const matPlasterVillage = pbr(tex.plasterVillage, 0.9, 0.02, 0.06);
    const matPlasterMosque = pbr(tex.plasterMosque, 0.86, 0.02, 0.05);
    const matPlasterSchool = pbr(tex.plasterSchool, 0.88, 0.02, 0.05);
    const matWallH17 = pbr(tex.wallHouse17, 0.86, 0.03, 0.05);
    const matWallHosp = pbr(tex.wallHospital, 0.84, 0.04, 0.05);
    const matWoodFloor = pbr(tex.woodFloor, 0.46, 0.06, 0.035);
    const matHospTile = pbr(tex.hospTile, 0.36, 0.12, 0.025);
    const matLabTile = pbr(tex.labTile, 0.32, 0.18, 0.02);
    const matConcrete = pbr(tex.concrete, 0.9, 0.05, 0.05);
    const matDoorWood = pbr(tex.doorWood, 0.72, 0.05, 0.04);
    const matDoorSteel = pbr(tex.doorSteel, 0.45, 0.8, 0.035);

    const matDarkWood = new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.7, metalness: 0.05 });
    const matCeilingDark = new THREE.MeshStandardMaterial({ color: 0x151414, roughness: 0.95, metalness: 0.0 });
    const matCeilingHosp = new THREE.MeshStandardMaterial({ color: 0x1c2828, roughness: 0.9, metalness: 0.02 });
    const matIron = new THREE.MeshStandardMaterial({ color: 0x1d2226, roughness: 0.46, metalness: 0.82 });
    const matRust = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.78, metalness: 0.65 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xc29848, roughness: 0.28, metalness: 0.9 });
    const matPaper = new THREE.MeshStandardMaterial({ color: 0xe0d5bc, roughness: 0.84, emissive: 0x281e12, emissiveIntensity: 0.45 });
    const matPuddle = new THREE.MeshStandardMaterial({ color: 0x101c22, roughness: 0.06, metalness: 0.72, transparent: true, opacity: 0.68 });
    const matGlass = new THREE.MeshStandardMaterial({ color: 0x62a8a2, roughness: 0.1, metalness: 0.16, transparent: true, opacity: 0.28, depthWrite: false });
    const matBark = new THREE.MeshStandardMaterial({ color: 0x1e1813, roughness: 0.96, metalness: 0.0 });
    const matPine = new THREE.MeshStandardMaterial({ color: 0x101d15, roughness: 0.92, metalness: 0.0 });
    const matMattress = new THREE.MeshStandardMaterial({ color: 0x6e6a62, roughness: 0.94 });
    const matBlanket = new THREE.MeshStandardMaterial({ color: 0x28403e, roughness: 0.95 });

    // ── Reusable helpers ──
    function addLightFixture(x, y, z, color, intensity, distance, opts) {
      opts = opts || {};
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (opts.fluorescent) {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.22), matIron);
        const tubeMat = new THREE.MeshBasicMaterial({ color: color });
        const tube = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.1), tubeMat);
        tube.position.y = -0.06;
        g.add(housing, tube);
        scene.add(g);
        const light = new THREE.PointLight(color, intensity, distance, 2);
        light.position.set(x, y - 0.35, z);
        scene.add(light);
        const rec = { light, bulbMat: tubeMat, baseIntensity: intensity, baseColor: color, phase: Math.random() * 100, rate: 0.9 + Math.random() * 1.4 };
        if (opts.flicker) flickeringLights.push(rec);
        if (opts.group === "hospital") hospitalLights.push(rec);
        if (opts.group === "lab") labLights.push(rec);
        if (opts.group === "control") controlLights.push(rec);
        return rec;
      } else {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), matIron);
        cord.position.y = -0.16;
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.13, 10, 1, true), matIron);
        shade.material.side = THREE.DoubleSide;
        shade.position.y = -0.32;
        const bulbMat = new THREE.MeshBasicMaterial({ color: color });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bulbMat);
        bulb.position.y = -0.36;
        g.add(cord, shade, bulb);
        scene.add(g);
        const light = new THREE.PointLight(color, intensity, distance, 2);
        light.position.set(x, y - 0.5, z);
        scene.add(light);
        const rec = { light, bulbMat, baseIntensity: intensity, baseColor: color, phase: Math.random() * 100, rate: 0.7 + Math.random() * 1.3 };
        if (opts.flicker) flickeringLights.push(rec);
        if (opts.group === "hospital") hospitalLights.push(rec);
        if (opts.group === "lab") labLights.push(rec);
        if (opts.group === "control") controlLights.push(rec);
        return rec;
      }
    }

    function addDoor(id, x, y, z, width, height, axis, mat, lockedKey, label, openAngle, opts) {
      opts = opts || {};
      const pivot = new THREE.Group();
      const hingeX = axis === "z" ? x - width / 2 : x;
      const hingeZ = axis === "x" ? z - width / 2 : z;
      pivot.position.set(hingeX, y, hingeZ);

      const panel = new THREE.Mesh(
        axis === "z" ? new THREE.BoxGeometry(width, height, 0.14) : new THREE.BoxGeometry(0.14, height, width),
        mat
      );
      if (axis === "z") panel.position.set(width / 2, height / 2, 0);
      else panel.position.set(0, height / 2, width / 2);
      panel.castShadow = !isSoftwareGl;
      panel.receiveShadow = true;
      pivot.add(panel);

      // Door handle
      const hGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const h1 = new THREE.Mesh(hGeo, matBrass);
      const h2 = new THREE.Mesh(hGeo, matBrass);
      if (axis === "z") {
        h1.position.set(width - 0.22, 1.05, 0.1);
        h2.position.set(width - 0.22, 1.05, -0.1);
      } else {
        h1.position.set(0.1, 1.05, width - 0.22);
        h2.position.set(-0.1, 1.05, width - 0.22);
      }
      pivot.add(h1, h2);
      scene.add(pivot);

      const col = axis === "z"
        ? addCollider(x - width / 2, x + width / 2, z - 0.2, z + 0.2, y, y + height, "door_" + id)
        : addCollider(x - 0.2, x + 0.2, z - width / 2, z + width / 2, y, y + height, "door_" + id);

      const dObj = {
        id,
        label: label || "باب",
        pivot,
        panel,
        collider: col,
        lockedKey: lockedKey || null,
        unlocked: !lockedKey && !opts.keypad,
        keypad: !!opts.keypad,
        open: false,
        openProgress: 0,
        targetAngle: openAngle !== undefined ? openAngle : Math.PI * 0.56
      };
      doors[id] = dObj;
      panel.userData.interact = { type: "door", doorId: id, label: dObj.label };
      interactables.push(panel);
      return dObj;
    }

    function addPickupDocument(docId, x, y, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY || 0;
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.42), matPaper);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.045), new THREE.MeshBasicMaterial({ color: 0x422d20 }));
      stripe.position.set(0, 0.004, -0.09);
      g.add(sheet, stripe);
      scene.add(g);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.14, z);
      hit.userData.interact = { type: "document", docId, label: "قراءة الوثيقة", meshGroup: g };
      scene.add(hit);
      interactables.push(hit);
      return hit;
    }

    function addPickupTape(tapeId, x, y, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY || 0;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.25), matIron);
      const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.11), new THREE.MeshStandardMaterial({ color: 0x9c3228, emissive: 0x3b0c09, emissiveIntensity: 0.5 }));
      const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 10), matBrass);
      r1.position.set(-0.08, 0.01, 0.03);
      const r2 = r1.clone(); r2.position.x = 0.08;
      g.add(body, sticker, r1, r2);
      const glow = new THREE.PointLight(0xff8c66, 0.4, 2.6, 2);
      glow.position.y = 0.22; g.add(glow);
      scene.add(g);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.16, z);
      hit.userData.interact = { type: "tape", tapeId, label: "تشغيل التسجيل الصوتي", meshGroup: g };
      scene.add(hit);
      interactables.push(hit);
      return hit;
    }

    function addPickupItem(itemId, x, y, z, colorHex, shape) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (shape === "key") {
        const km = new THREE.MeshStandardMaterial({ color: colorHex || 0xd4a948, roughness: 0.25, metalness: 0.9, emissive: 0x3d2a08, emissiveIntensity: 0.55 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16), km);
        ring.rotation.x = Math.PI / 2;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), km);
        shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.19;
        const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.06), km);
        teeth.position.set(0.28, 0, 0.035);
        g.add(ring, shaft, teeth);
      } else if (shape === "fuse") {
        const cm = new THREE.MeshStandardMaterial({ color: 0xc8a454, roughness: 0.28, metalness: 0.85, emissive: 0x263830, emissiveIntensity: 0.55 });
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xe2dfd4, roughness: 0.4, emissive: 0x2e665c, emissiveIntensity: 0.65 }));
        core.rotation.z = Math.PI / 2;
        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.06, 12), cm);
        c1.rotation.z = Math.PI / 2; c1.position.x = -0.14;
        const c2 = c1.clone(); c2.position.x = 0.14;
        g.add(core, c1, c2);
      } else {
        const bm = new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.4, metalness: 0.6 });
        const tm = new THREE.MeshStandardMaterial({ color: 0xd49b2f, roughness: 0.28, metalness: 0.82, emissive: 0x422d0a, emissiveIntensity: 0.5 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12), bm);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.06, 12), tm);
        cap.position.y = 0.08;
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10), tm);
        tip.position.y = 0.12;
        g.add(body, cap, tip);
      }
      const glow = new THREE.PointLight(shape === "fuse" ? 0x5be8c8 : 0xffcf73, 0.52, 2.8, 2);
      glow.position.y = 0.2; g.add(glow);
      scene.add(g);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.18, z);
      const meta = (window.TLN_STORY.items[itemId] || { name: "عنصر" });
      hit.userData.interact = { type: "item", itemId, shape, label: "التقاط " + meta.name, meshGroup: g };
      scene.add(hit);
      interactables.push(hit);
      return hit;
    }

    function addInteractiveDrawer(drawerId, x, y, z, itemId, label) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 0.68), matDarkWood);
      base.position.set(x, y + 0.44, z);
      base.receiveShadow = true;
      scene.add(base);
      addCollider(x - 0.6, x + 0.6, z - 0.36, z + 0.36, y, y + 1.0);

      const drawerGroup = new THREE.Group();
      drawerGroup.position.set(x, y + 0.66, z + 0.08);
      const front = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.24, 0.56), new THREE.MeshStandardMaterial({ color: 0x3a2518, roughness: 0.72 }));
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), matBrass);
      knob.position.set(0, 0, 0.3);
      drawerGroup.add(front, knob);
      scene.add(drawerGroup);

      const hit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.66, z + 0.24);
      hit.userData.interact = { type: "drawer", drawerId, itemId, label: label || "فتح الدرج" };
      scene.add(hit);
      interactables.push(hit);

      drawers[drawerId] = { id: drawerId, group: drawerGroup, baseZ: z + 0.08, open: false, progress: 0, itemId: itemId, taken: false };
      return drawers[drawerId];
    }

    function addPineTree(x, z, scale, hasMark, markRotY) {
      const s = scale || 1;
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 4.2 * s, 8), matBark);
      trunk.position.y = 2.1 * s;
      trunk.castShadow = !isSoftwareGl;
      g.add(trunk);
      for (let i = 0; i < 4; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry((1.85 - i * 0.32) * s, (2.6 - i * 0.25) * s, 8), matPine);
        cone.position.y = (3.4 + i * 1.35) * s;
        cone.rotation.y = i * 0.6;
        g.add(cone);
      }
      if (hasMark) {
        const mark = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.55),
          new THREE.MeshBasicMaterial({ map: tex.treeMark, transparent: true, opacity: 0.92, depthWrite: false })
        );
        mark.position.set(0, 1.85, 0.28 * s);
        mark.rotation.y = markRotY || 0;
        g.add(mark);
        const markGlow = new THREE.PointLight(0xd99b42, 0.55, 4.2, 2);
        markGlow.position.set(0, 1.85, 0.65 * s);
        g.add(markGlow);
        shadowTreeMark = mark;
      }
      scene.add(g);
      addCollider(x - 0.38 * s, x + 0.38 * s, z - 0.38 * s, z + 0.38 * s, 0, 4.5);
    }

    function addStreetLamp(x, z, flicker) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.5, 8), matIron);
      pole.position.y = 2.25;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), matIron);
      arm.position.set(-0.32, 4.42, 0);
      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc670 });
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), lanternMat);
      lantern.position.set(-0.62, 4.18, 0);
      g.add(pole, arm, lantern);
      scene.add(g);
      const light = new THREE.PointLight(0xffb45c, 1.55, 19, 2);
      light.position.set(x - 0.62, 4.0, z);
      scene.add(light);
      if (flicker) {
        flickeringLights.push({ light, bulbMat: lanternMat, baseIntensity: 1.55, baseColor: 0xffb45c, phase: Math.random() * 10, rate: 0.65 });
      }
      addCollider(x - 0.18, x + 0.18, z - 0.18, z + 0.18, 0, 4.5);
    }

    function addSign(t, x, y, z, w, h, rotY) {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 0.1),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 })
      );
      board.position.set(x, y, z);
      board.rotation.y = rotY || 0;
      scene.add(board);
      return board;
    }

    function addWheelchair(x, y, z, rotY) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY || 0;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.6), matIron);
      seat.position.y = 0.52;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.65, 0.07), new THREE.MeshStandardMaterial({ color: 0x262e30, roughness: 0.88 }));
      back.position.set(0, 0.86, -0.28);
      const wheelGeo = new THREE.TorusGeometry(0.32, 0.032, 8, 20);
      const wL = new THREE.Mesh(wheelGeo, matIron); wL.rotation.y = Math.PI / 2; wL.position.set(-0.34, 0.34, -0.05);
      const wR = wL.clone(); wR.position.x = 0.34;
      const smL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10), matIron);
      smL.rotation.z = Math.PI / 2; smL.position.set(-0.28, 0.11, 0.28);
      const smR = smL.clone(); smR.position.x = 0.28;
      g.add(seat, back, wL, wR, smL, smR);
      scene.add(g);
      addCollider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, y, y + 1.2);
    }

    // ══════════════════════════════════════════════════════════════
    // GLOBAL OUTDOOR GROUND, MOONLIGHT & LIGHTNING
    // ══════════════════════════════════════════════════════════════
    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), matMud);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(0, -0.03, 22);
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    const moon = new THREE.DirectionalLight(0x6382a8, 0.38);
    moon.position.set(-28, 42, 48);
    scene.add(moon);
    const hemi = new THREE.HemisphereLight(0x28384d, 0x0e120f, 0.32);
    scene.add(hemi);

    lightningLight = new THREE.DirectionalLight(0xd8ebff, 0.0);
    lightningLight.position.set(18, 55, 22);
    scene.add(lightningLight);

    // ══════════════════════════════════════════════════════════════
    // ZONE 1: الطريق الجبلي المظلم (X:-12..12, Z:44..62)
    // ══════════════════════════════════════════════════════════════
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 52), matAsphalt);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.005, 39);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Outer mountain guardrails
    addCollider(-10, -9, 44, 62, 0, 4);
    addCollider(9, 10, 44, 62, 0, 4);
    addCollider(-10, 10, 61, 62, 0, 4);
    for (let rz = 46; rz <= 60; rz += 3.5) {
      addPineTree(-8.2, rz, 1.15);
      addPineTree(8.2, rz, 1.2);
    }

    // Adam's Stalled Car (Interior & Exterior at (0, 0, 54))
    carGroup = new THREE.Group();
    carGroup.position.set(0, 0, 54);
    const paint = new THREE.MeshStandardMaterial({ color: 0x1a2228, roughness: 0.36, metalness: 0.72 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.8 });
    // Hood & trunk
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.52, 1.65), paint);
    hood.position.set(0, 0.62, -1.65);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 1.05), paint);
    trunk.position.set(0, 0.65, 1.55);
    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 2.35), dashMat);
    floorPan.position.set(0, 0.36, 0.0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.1, 2.1), paint);
    roof.position.set(0, 1.88, 0.05);
    // Windshield pillars
    [-0.94, 0.94].forEach(function (px) {
      const aP = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 0.12), paint);
      aP.position.set(px, 1.38, -0.82); aP.rotation.x = 0.25;
      const bP = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.12), paint);
      bP.position.set(px, 1.34, 0.98);
      carGroup.add(aP, bP);
    });
    // Dashboard & steering wheel
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.42, 0.55), dashMat);
    dash.position.set(0, 0.92, -0.78);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), matIron);
    wheel.position.set(-0.38, 1.12, -0.48);
    // Glowing phone sitting on dashboard showing Youssef's SMS!
    const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.24), matIron);
    phoneBody.position.set(0.28, 1.16, -0.72);
    const phoneScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.2),
      new THREE.MeshBasicMaterial({ map: tex.phoneScreen })
    );
    phoneScr.rotation.x = -Math.PI / 2;
    phoneScr.position.set(0.28, 1.175, -0.72);
    const phoneGlow = new THREE.PointLight(0x6fa8dc, 0.45, 2.2, 2);
    phoneGlow.position.set(0.28, 1.35, -0.68);
    // Wheels
    const whGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14);
    whGeo.rotateZ(Math.PI / 2);
    [[-1.02, -1.45], [1.02, -1.45], [-1.02, 1.3], [1.02, 1.3]].forEach(function (wp) {
      const w = new THREE.Mesh(whGeo, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.92 }));
      w.position.set(wp[0], 0.36, wp[1]); carGroup.add(w);
    });
    // Headlights & red taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffeec2 });
    [-0.72, 0.72].forEach(function (hx) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
      hl.position.set(hx, 0.65, -2.49); carGroup.add(hl);
    });
    const headBeam = new THREE.SpotLight(0xffe6b2, 2.6, 26, Math.PI / 4.2, 0.55, 1.4);
    headBeam.position.set(0, 0.9, -2.4);
    headBeam.target.position.set(0, 0.1, -18);
    carGroup.add(headBeam, headBeam.target);
    const tailGlow = new THREE.PointLight(0xa62020, 0.65, 5.5, 2);
    tailGlow.position.set(0, 0.85, 2.35);
    carGroup.add(tailGlow);

    carGroup.add(hood, trunk, floorPan, roof, dash, wheel, phoneBody, phoneScr, phoneGlow);
    scene.add(carGroup);

    // Phone & Exit Car interactables
    const phoneHit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ visible: false }));
    phoneHit.position.set(0.28, 1.24, 53.28);
    phoneHit.userData.interact = { type: "phone", label: "قراءة رسالة الهاتف (يوسف)" };
    scene.add(phoneHit);
    interactables.push(phoneHit);

    const exitCarHit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
    exitCarHit.position.set(-0.98, 1.25, 53.9);
    exitCarHit.userData.interact = { type: "exit_car", label: "الخروج من السيارة" };
    scene.add(exitCarHit);
    interactables.push(exitCarHit);

    // Village Gate at Z = 44
    addWall(-13, 0, 44, 20, 2.1, 0.6, matPlasterVillage, true, true);
    addWall(13, 0, 44, 20, 2.1, 0.6, matPlasterVillage, true, true);
    addWall(-3.2, 0, 44, 1.0, 3.8, 1.0, matPlasterVillage, true, true);
    addWall(3.2, 0, 44, 1.0, 3.8, 1.0, matPlasterVillage, true, true);
    const gateArch = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 0.75), matIron);
    gateArch.position.set(0, 3.7, 44); scene.add(gateArch);
    addSign(tex.signVillage, 0, 4.45, 44.2, 4.2, 1.4, 0);

    // ══════════════════════════════════════════════════════════════
    // ZONE 2: قرية وادي الظلال المهجورة (X:-24..24, Z:8..44)
    // ══════════════════════════════════════════════════════════════
    // Perimeter walls behind cottages
    addCollider(-24.5, -23.5, 8, 44, 0, 5);
    addCollider(23.5, 24.5, 8, 44, 0, 5);

    // Streetlamps & puddles in village square
    addStreetLamp(3.8, 38, true);
    addStreetLamp(-4.2, 29, true);
    addStreetLamp(4.2, 19, true);
    [[-2, 31], [3, 24], [-4, 41], [0, 14]].forEach(function (p) {
      const pud = new THREE.Mesh(new THREE.CircleGeometry(1.7, 16), matPuddle);
      pud.rotation.x = -Math.PI / 2; pud.position.set(p[0], 0.015, p[1]); scene.add(pud);
    });

    // Central Moroccan stone well / fountain
    const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.95, 14), matPlasterMosque);
    wellBase.position.set(0, 0.475, 26); scene.add(wellBase);
    addCollider(-1.45, 1.45, 24.55, 27.45, 0, 1.5);
    addPickupDocument("doc_village_notice", 0, 1.0, 26.8, 0.15);

    // Closed Shop (دكان مغلق) — West-South of Square (holds key_house17!)
    addWall(-12.5, 0, 33, 6.2, 3.8, 5.4, matPlasterVillage, true, true);
    addSign(tex.signShop, -9.3, 3.1, 33, 2.8, 0.95, Math.PI / 2);
    // Wooden counter outside shop
    addWall(-8.6, 0, 33, 1.1, 0.9, 2.8, matDarkWood, true);
    addPickupItem("key_house17", -8.6, 0.98, 33.4, 0xd4a948, "key");
    addPickupItem("battery", -8.6, 0.98, 32.1, 0xd49b2f, "battery");

    // Abandoned School (المدرسة المهجورة) — East-South of Square
    addWall(12.5, 0, 33, 6.8, 4.2, 5.8, matPlasterSchool, true, true);
    addSign(tex.signSchool, 9.0, 3.3, 33, 3.1, 1.0, -Math.PI / 2);
    addWall(8.4, 0, 33, 1.1, 0.55, 2.5, matDarkWood, true);
    addPickupDocument("doc_school_note", 8.4, 0.62, 33.2, -0.2);

    // Village Mosque (مسجد وادي الظلال) — North-West of Square (dome + minaret!)
    const mosque = new THREE.Group();
    mosque.position.set(-7.5, 0, 12.2);
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 6.2), matPlasterMosque);
    mBody.position.y = 2.2;
    const mDome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), matPlasterMosque);
    mDome.position.set(0, 4.4, 0);
    const minaret = new THREE.Mesh(new THREE.BoxGeometry(1.7, 11.2, 1.7), matPlasterMosque);
    minaret.position.set(3.2, 5.6, 2.4);
    const minTop = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), matBrass);
    minTop.position.set(3.2, 11.7, 2.4);
    mosque.add(mBody, mDome, minaret, minTop);
    scene.add(mosque);
    addCollider(-11.4, -3.6, 9.0, 15.4, 0, 5);
    addSign(tex.signMosque, -6.2, 3.3, 15.45, 3.2, 1.0, 0);
    // Stopped village square clock at 03:17!
    const villageClock = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.14, 24), new THREE.MeshStandardMaterial({ map: tex.clock0317, roughness: 0.45 }));
    villageClock.rotation.x = Math.PI / 2;
    villageClock.position.set(-4.3, 6.4, 15.48);
    scene.add(villageClock);
    // Family photo Evidence 2 near Mosque steps!
    addWall(-6.5, 0, 16.5, 1.8, 0.42, 1.0, matConcrete, true);
    addPickupDocument("doc_family_photo", -6.5, 0.5, 16.5, 0.1);

    // North barrier wall separating Village from Black Forest (gate gap X: -1.3..1.3 at Z=8)
    addWall(-13.2, 0, 8, 22.8, 3.2, 0.5, matPlasterVillage, true, true);
    addWall(13.2, 0, 8, 22.8, 3.2, 0.5, matPlasterVillage, true, true);
    addWall(0, 2.8, 8, 3.0, 0.9, 0.5, matPlasterVillage, false);
    addDoor("forest_gate", 0, 0, 8, 2.6, 2.8, "z", matDoorSteel, "key_forest_gate", "بوابة الغابة السوداء", Math.PI * 0.55);
    addSign(tex.signForest, 0, 3.9, 8.35, 3.4, 1.05, 0);

    // ══════════════════════════════════════════════════════════════
    // ZONE 3: المنزل رقم 17 (X:-27..-11, Z:11..25, Y:0)
    // ══════════════════════════════════════════════════════════════
    const hFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), matWoodFloor);
    hFloor.rotation.x = -Math.PI / 2; hFloor.position.set(-19, 0.015, 18); hFloor.receiveShadow = true; scene.add(hFloor);
    const hCeil = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), matCeilingDark);
    hCeil.rotation.x = Math.PI / 2; hCeil.position.set(-19, 3.8, 18); scene.add(hCeil);

    // Exterior & east entrance wall (door gap Z:[17.0..19.0])
    addWall(-19, 0, 11, 16.2, 3.8, 0.4, matWallH17, true, true);
    addWall(-19, 0, 25, 16.2, 3.8, 0.4, matWallH17, true, true);
    addWall(-27, 0, 18, 0.4, 3.8, 14.2, matWallH17, true, true);
    addWall(-11, 0, 14.0, 0.4, 3.8, 6.0, matPlasterVillage, true, true);
    addWall(-11, 0, 22.0, 0.4, 3.8, 6.0, matPlasterVillage, true, true);
    addWall(-11, 2.7, 18.0, 0.4, 1.1, 2.2, matPlasterVillage, false);
    addDoor("house17", -11, 0, 18, 2.0, 2.7, "x", matDoorWood, "key_house17", "باب المنزل رقم 17", -Math.PI * 0.56);
    addSign(tex.signHouse17, -10.72, 3.25, 18, 2.8, 0.9, Math.PI / 2);

    // Inner dividing wall to Locked Family Room (X = -20, door gap Z:[17.1..18.9])
    addWall(-20, 0, 14.0, 0.35, 3.8, 6.2, matWallH17, true);
    addWall(-20, 0, 22.0, 0.35, 3.8, 6.2, matWallH17, true);
    addWall(-20, 2.65, 18.0, 0.35, 1.15, 2.0, matWallH17, false);
    addDoor("family_room", -20, 0, 18, 1.8, 2.65, "x", matDoorWood, "key_family_room", "الغرفة المغلقة", -Math.PI * 0.56);

    // Warm golden peeling corridor lighting (image_57f5cf00.png atmosphere!)
    addLightFixture(-14.5, 3.8, 18, 0xffaa52, 1.35, 15, { flicker: true });
    addLightFixture(-23.5, 3.8, 18, 0xff9a44, 0.95, 12, { flicker: true });

    // Father's Study Desk + Interactive Drawer (holds key_family_room!)
    addWall(-15.5, 0, 12.8, 2.8, 0.86, 1.1, matDarkWood, true);
    addPickupDocument("doc_father_diary", -15.8, 0.92, 12.8, 0.14);
    addPickupTape("tape_father_h17", -14.8, 0.94, 12.75, -0.2);
    addInteractiveDrawer("drawer_father", -17.5, 0, 12.8, "key_family_room", "فتح درج مكتب الأب");

    // Table with Village Map
    addWall(-15.5, 0, 23.0, 2.2, 0.78, 1.2, matDarkWood, true);
    addPickupDocument("doc_map_note", -15.5, 0.84, 23.0, -0.15);

    // House 17 clock frozen at 03:17
    const hClock = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20), new THREE.MeshStandardMaterial({ map: tex.clock0317, roughness: 0.45 }));
    hClock.rotation.x = Math.PI / 2; hClock.position.set(-15.5, 2.4, 11.28); scene.add(hClock);

    // Locked back room: bed, family portrait, Youssef's letter, Hospital key, battery
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1.4), matDarkWood);
    bedFrame.position.set(-24.8, 0.225, 13.5); scene.add(bedFrame);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.2, 1.28), matMattress);
    mattress.position.set(-24.8, 0.55, 13.5); scene.add(mattress);
    addCollider(-26.2, -23.4, 12.7, 14.3, 0, 1.2);
    const hPortrait = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.3, 0.06), new THREE.MeshStandardMaterial({ map: tex.familyPhoto, roughness: 0.75 }));
    hPortrait.position.set(-26.72, 2.1, 18); hPortrait.rotation.y = Math.PI / 2; scene.add(hPortrait);
    addWall(-24.2, 0, 22.8, 1.8, 0.82, 1.0, matDarkWood, true);
    addPickupDocument("doc_youssef_letter", -24.4, 0.88, 22.8, 0.2);
    addPickupItem("key_hospital", -23.6, 0.94, 22.8, 0x9aa8b2, "key");
    addPickupItem("battery", -24.8, 0.7, 13.5, 0xd49b2f, "battery");

    // ══════════════════════════════════════════════════════════════
    // ZONE 4: المستشفى المهجور (X:11..27, Z:11..27, Y:0)
    // ══════════════════════════════════════════════════════════════
    const hsFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), matHospTile);
    hsFloor.rotation.x = -Math.PI / 2; hsFloor.position.set(19, 0.015, 19); hsFloor.receiveShadow = true; scene.add(hsFloor);
    const hsCeil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), matCeilingHosp);
    hsCeil.rotation.x = Math.PI / 2; hsCeil.position.set(19, 3.8, 19); scene.add(hsCeil);

    addWall(19, 0, 11, 16.2, 3.8, 0.4, matWallHosp, true, true);
    addWall(19, 0, 27, 16.2, 3.8, 0.4, matWallHosp, true, true);
    addWall(27, 0, 19, 0.4, 3.8, 16.2, matWallHosp, true, true);
    addWall(11, 0, 14.0, 0.4, 3.8, 6.0, matPlasterSchool, true, true);
    addWall(11, 0, 23.0, 0.4, 3.8, 8.0, matPlasterSchool, true, true);
    addWall(11, 2.7, 18.0, 0.4, 1.1, 2.2, matPlasterSchool, false);
    addDoor("hospital", 11, 0, 18, 2.0, 2.7, "x", matDoorSteel, "key_hospital", "باب المستشفى المهجور", Math.PI * 0.56);
    addSign(tex.signHospital, 10.72, 3.25, 18, 3.0, 0.95, -Math.PI / 2);

    // North Quarantine Room inside Hospital (keypad door: code 0317!)
    addWall(19, 0, 16.5, 4.2, 3.8, 0.3, matWallHosp, true); // divider west
    addWall(24.5, 0, 16.5, 5.2, 3.8, 0.3, matWallHosp, true); // divider east
    addWall(21.4, 2.65, 16.5, 2.0, 1.15, 0.3, matWallHosp, false);
    addDoor("hosp_quarantine", 21.4, 0, 16.5, 1.8, 2.65, "z", matDoorSteel, null, "غرفة الحجر (شيفرة 0317)", Math.PI * 0.56, { keypad: true });

    // Iconic abandoned wheelchair in cyan-lit corridor (image_cf4172f3.png!)
    addWheelchair(15.2, 0, 20.6, 0.55);

    // Patient Beds
    [[16.2, 24.4], [22.4, 24.4]].forEach(function (bp) {
      const bf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 1.2), matIron);
      bf.position.set(bp[0], 0.24, bp[1]); scene.add(bf);
      const mt = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 1.1), matBlanket);
      mt.position.set(bp[0], 0.56, bp[1]); scene.add(mt);
      addCollider(bp[0] - 1.35, bp[0] + 1.35, bp[1] - 0.65, bp[1] + 0.65, 0, 1.2);
    });

    // Collectibles in Hospital patient wing
    addPickupItem("fuse_h1", 16.2, 0.72, 24.4, 0xd9d2c0, "fuse");
    addPickupTape("tape_samer_hosp", 22.4, 0.7, 24.4, 0.25);

    // Quarantine room items: Dr. Samer's Report, Fuse 2, Forest Gate Key!
    addWall(23.5, 0, 12.6, 2.2, 0.85, 1.0, matIron, true);
    addPickupDocument("doc_samer_report", 23.0, 0.92, 12.6, 0.1);
    addPickupItem("fuse_h2", 24.2, 0.96, 12.6, 0xd9d2c0, "fuse");
    addPickupItem("key_forest_gate", 20.2, 0.96, 12.6, 0x9aa6b2, "key");
    addWall(20.2, 0, 12.6, 1.0, 0.84, 0.9, matIron, true);

    // Hospital Electrical Breaker Box (east wall)
    const hbp = new THREE.Group();
    hbp.position.set(26.6, 1.55, 20.5);
    hbp.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 1.1), matIron));
    hospFuseIndicators = [];
    for (let i = 0; i < 2; i++) {
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: 0x9c1e1e }));
      ind.position.set(-0.22, 0.28, -0.2 + i * 0.4);
      hbp.add(ind); hospFuseIndicators.push(ind);
    }
    hospBreakerLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), matBrass);
    hospBreakerLever.position.set(-0.24, -0.18, 0); hospBreakerLever.rotation.z = 0.55;
    hbp.add(hospBreakerLever);
    scene.add(hbp);
    const hbpHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
    hbpHit.position.set(26.2, 1.5, 20.5);
    hbpHit.userData.interact = { type: "hospital_power", label: "لوحة كهرباء المستشفى (0/2)" };
    scene.add(hbpHit); interactables.push(hbpHit);

    // Eerie Hospital cyan-teal flickering fluorescent lights
    addLightFixture(17.5, 3.74, 19.0, 0x76e0d2, 0.95, 16, { fluorescent: true, flicker: true, group: "hospital" });
    addLightFixture(22.5, 3.74, 13.8, 0x62cfc2, 0.48, 12, { fluorescent: true, flicker: false, group: "hospital" });

    // ══════════════════════════════════════════════════════════════
    // ZONE 5: الغابة السوداء (X:-22..22, Z:-24..8, Y:0)
    // ══════════════════════════════════════════════════════════════
    const forestFloor = new THREE.Mesh(new THREE.PlaneGeometry(52, 36), matForestFloor);
    forestFloor.rotation.x = -Math.PI / 2; forestFloor.position.set(0, 0.008, -8); forestFloor.receiveShadow = true; scene.add(forestFloor);

    // Outer forest natural bounds
    addCollider(-21.5, -20.5, -24, 8, 0, 5);
    addCollider(20.5, 21.5, -24, 8, 0, 5);

    // Pine forest grove with glowing carved markers guiding to Bunker!
    const treeData = [
      [-5.2, 3.5, 1.2, true, 0.3], [5.8, 2.5, 1.3, false, 0],
      [-7.8, -1.5, 1.4, false, 0], [4.2, -3.5, 1.25, true, -0.3],
      [-5.5, -8.5, 1.35, true, 0.2], [7.2, -9.5, 1.15, false, 0],
      [3.8, -14.5, 1.3, true, -0.2], [-6.8, -15.5, 1.2, false, 0],
      [-4.2, -20.0, 1.25, true, 0.1], [5.2, -20.5, 1.3, false, 0],
      [-12, 4, 1.4, false, 0], [-14, -4, 1.3, false, 0], [-13, -12, 1.4, false, 0], [-12, -20, 1.2, false, 0],
      [12, 3, 1.3, false, 0], [14, -5, 1.4, false, 0], [13, -13, 1.25, false, 0], [12, -20, 1.35, false, 0],
      [-17, -1, 1.5, false, 0], [17, -8, 1.45, false, 0]
    ];
    treeData.forEach(function (t) { addPineTree(t[0], t[1], t[2], t[3], t[4]); });

    addPickupItem("battery", 2.2, 0.18, -6.5, 0xd49b2f, "battery");

    // Concrete underground Bunker entrance at north edge of Forest (Z = -24)
    addWall(-11, 0, -24, 17.6, 3.8, 0.6, matConcrete, true, true);
    addWall(11, 0, -24, 17.6, 3.8, 0.6, matConcrete, true, true);
    addWall(0, 2.8, -24, 4.8, 1.4, 0.6, matConcrete, false);
    addSign(tex.signLab, 0, 3.55, -23.62, 3.6, 1.0, 0);
    addDoor("lab_entry", 0, 0, -24, 2.8, 2.8, "z", matDoorSteel, null, "مدخل المختبر السري (تحت الأرض)", Math.PI * 0.56);
    addLightFixture(0, 3.2, -22.2, 0x56c7b8, 1.15, 12, { flicker: true });

    // ══════════════════════════════════════════════════════════════
    // ZONE 6: المختبر السري + درج الهبوط (Y: 0 -> -4.0)
    // ══════════════════════════════════════════════════════════════
    const BY = -4.0;
    const rampLen = Math.hypot(8, 4.0);
    const rampSlope = Math.atan2(4.0, 8.0);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.25, rampLen), matConcrete);
    ramp.position.set(0, -2.0 - 0.12, -28);
    ramp.rotation.x = -rampSlope; ramp.receiveShadow = true; scene.add(ramp);
    addWall(-2.15, -4.2, -28, 0.35, 8.2, 8.4, matConcrete, true);
    addWall(2.15, -4.2, -28, 0.35, 8.2, 8.4, matConcrete, true);
    for (let i = 0; i < 14; i++) {
      const f = i / 14;
      const st = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.6), matConcrete);
      st.position.set(0, -0.15 - f * 3.85, -24.2 - f * 7.6); scene.add(st);
    }

    // Lab Main Hall (X:-14..14, Z:-42..-32, Y:-4.0)
    const labFloor = new THREE.Mesh(new THREE.PlaneGeometry(28, 12), matLabTile);
    labFloor.rotation.x = -Math.PI / 2; labFloor.position.set(0, BY + 0.015, -36.5); labFloor.receiveShadow = true; scene.add(labFloor);
    const labCeil = new THREE.Mesh(new THREE.PlaneGeometry(28, 12), matCeilingDark);
    labCeil.rotation.x = Math.PI / 2; labCeil.position.set(0, -0.2, -36.5); scene.add(labCeil);
    addWall(-14, BY, -36.5, 0.4, 3.8, 12.2, matConcrete, true);
    addWall(14, BY, -36.5, 0.4, 3.8, 12.2, matConcrete, true);
    addWall(-8, BY, -31.5, 12, 3.8, 0.4, matConcrete, true);
    addWall(8, BY, -31.5, 12, 3.8, 0.4, matConcrete, true);

    // 3 tall glass acoustic containment tanks
    [-9.5, -5.8, 6.2].forEach(function (tx, idx) {
      const tank = new THREE.Group();
      tank.position.set(tx, BY, -38.5);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.45, 18), matIron); base.position.y = 0.225;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.95, 0.4, 18), matIron); cap.position.y = 3.15;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 2.6, 18), matGlass); cyl.position.y = 1.75;
      const fColor = idx === 1 ? 0x7c1f24 : 0x165e54;
      const fm = new THREE.MeshStandardMaterial({ color: fColor, emissive: fColor, emissiveIntensity: 0.48, transparent: true, opacity: 0.5, roughness: 0.2 });
      const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 2.3, 16), fm); fluid.position.y = 1.65;
      tankFluids.push({ mat: fm, base: 0.48 });
      tank.add(base, cap, cyl, fluid); scene.add(tank);
      addCollider(tx - 1.0, tx + 1.0, -39.5, -37.5, BY, BY + 3.8);
    });

    // Lab tables holding Experiment Log #07 & Youssef's Tape!
    addWall(0, BY, -36.8, 3.4, 0.88, 1.2, matIron, true);
    addPickupDocument("doc_lab_experiment", -0.8, BY + 0.94, -36.8, 0.14);
    addPickupTape("tape_youssef_lab", 0.9, BY + 0.96, -36.8, -0.2);
    addPickupItem("battery", 9.5, BY + 0.18, -34.2, 0xd49b2f, "battery");
    addLightFixture(-4.5, -0.32, -35.8, 0x5ce0ca, 1.15, 16, { fluorescent: true, flicker: true, group: "lab" });
    addLightFixture(5.5, -0.32, -35.8, 0x5ce0ca, 0.95, 14, { fluorescent: true, flicker: false, group: "lab" });

    // Divider wall to Surveillance & Control Room (Z = -42, open/door gap X:-1.4..1.4)
    addWall(-7.7, BY, -42, 12.6, 3.8, 0.4, matConcrete, true);
    addWall(7.7, BY, -42, 12.6, 3.8, 0.4, matConcrete, true);
    addWall(0, BY + 2.8, -42, 3.2, 1.0, 0.4, matConcrete, false);
    addDoor("control_door", 0, BY, -42, 2.8, 2.8, "z", matDoorSteel, null, "غرفة المراقبة والتحكم الرئيسية", Math.PI * 0.56);

    // ══════════════════════════════════════════════════════════════
    // ZONE 7 & 8: غرفة المراقبة والتحكم الرئيسية (X:-14..14, Z:-54..-42)
    // ══════════════════════════════════════════════════════════════
    const ctrlFloor = new THREE.Mesh(new THREE.PlaneGeometry(28, 13), matLabTile);
    ctrlFloor.rotation.x = -Math.PI / 2; ctrlFloor.position.set(0, BY + 0.015, -48.2); ctrlFloor.receiveShadow = true; scene.add(ctrlFloor);
    const ctrlCeil = new THREE.Mesh(new THREE.PlaneGeometry(28, 13), matCeilingDark);
    ctrlCeil.rotation.x = Math.PI / 2; ctrlCeil.position.set(0, -0.2, -48.2); scene.add(ctrlCeil);
    addWall(-14, BY, -48.2, 0.4, 3.8, 13, matConcrete, true);
    addWall(14, BY, -48.2, 0.4, 3.8, 13, matConcrete, true);
    addWall(0, BY, -54.5, 28.4, 3.8, 0.4, matConcrete, true);

    // Surveillance Monitor Wall on West side (shows ADAM standing outside House 17!)
    addWall(-12.2, BY, -47.5, 1.2, 1.0, 5.2, matIron, true);
    const survAdamScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.45, 2.15),
      new THREE.MeshStandardMaterial({ map: tex.survAdam, emissive: 0x165242, emissiveIntensity: 0.9, roughness: 0.25 })
    );
    survAdamScreen.position.set(-12.3, BY + 1.88, -47.5); scene.add(survAdamScreen);
    const survHit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
    survHit.position.set(-11.4, BY + 1.6, -47.5);
    survHit.userData.interact = { type: "document", docId: "doc_surveillance_log", label: "فحص شاشة المراقبة (كاميرا 04)" };
    scene.add(survHit); interactables.push(survHit);

    const waveScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.05, 1.5),
      new THREE.MeshStandardMaterial({ map: tex.monitor, emissive: 0x164a3e, emissiveIntensity: 0.78, roughness: 0.28 })
    );
    waveScreen.position.set(-12.3, BY + 1.68, -45.1); scene.add(waveScreen);

    // Final Truth Record & Signal Tape near Main Control Console
    addWall(4.8, BY, -47.5, 2.2, 0.9, 1.2, matIron, true);
    addPickupDocument("doc_final_truth", 4.4, BY + 0.96, -47.5, 0.12);
    addPickupTape("tape_final_signal", 5.3, BY + 0.96, -47.5, -0.18);

    // Main Control Console (Triggers the 3 Endings choice!)
    const consoleGrp = new THREE.Group();
    consoleGrp.position.set(0, BY, -52.4);
    consoleGrp.add(new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 1.35), matIron));
    const cTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 0.12), new THREE.MeshStandardMaterial({ map: tex.monitor, emissive: 0x226658, emissiveIntensity: 0.95, roughness: 0.25 }));
    cTop.position.set(0, 1.62, -0.2); consoleGrp.add(cTop);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), matBrass);
    lever.position.set(0, 1.28, 0.35); lever.rotation.x = 0.45; consoleGrp.add(lever);
    scene.add(consoleGrp);
    addCollider(-2.5, 2.5, -53.2, -51.6, BY, BY + 2.0);
    const consoleHit = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 2.0), new THREE.MeshBasicMaterial({ visible: false }));
    consoleHit.position.set(0, BY + 1.3, -51.7);
    consoleHit.userData.interact = { type: "main_console", label: "لوحة التحكم الرئيسية — اتخاذ القرار النهائي" };
    scene.add(consoleHit); interactables.push(consoleHit);

    addLightFixture(0, -0.32, -47.5, 0x62e0cc, 1.1, 16, { fluorescent: true, flicker: true, group: "control" });
    addLightFixture(0, -0.32, -52.0, 0xd43838, 0.9, 12, { flicker: true, group: "control" });

    // ══════════════════════════════════════════════════════════════
    // RAIN & DUST PARTICLES (Configured dynamically per graphics quality!)
    // ══════════════════════════════════════════════════════════════
    const maxRain = isSoftwareGl ? 320 : 950;
    const rainPositions = new Float32Array(maxRain * 3);
    for (let i = 0; i < maxRain; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 34;
      rainPositions[i * 3 + 1] = Math.random() * 18;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      rainDrops.push(11 + Math.random() * 6);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0x99b8cf, size: 0.11, transparent: true, opacity: 0.42, depthWrite: false });
    const rainSystem = new THREE.Points(rainGeo, rainMat);
    scene.add(rainSystem);

    const maxDust = isSoftwareGl ? 130 : 280;
    const dustPos = new Float32Array(maxDust * 3);
    for (let i = 0; i < maxDust; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 52;
      dustPos[i * 3 + 1] = Math.random() * 7.5 - 3.6;
      dustPos[i * 3 + 2] = Math.random() * 110 - 52;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({ map: tex.dust, size: 0.16, transparent: true, opacity: 0.34, depthWrite: false, color: 0xcbd8d6 });
    const dustSystem = new THREE.Points(dustGeo, dustMat);
    scene.add(dustSystem);

    // ══════════════════════════════════════════════════════════════
    // HELPER API
    // ══════════════════════════════════════════════════════════════
    function getFloorHeight(x, z) {
      if (x >= -2.2 && x <= 2.2 && z <= -24.0 && z >= -32.0) {
        const t = Math.max(0, Math.min(1, (-24.0 - z) / 8.0));
        return -4.0 * t;
      }
      if (z < -32.0) return -4.0;
      return 0.0;
    }

    function getZoneId(x, y, z) {
      if (y < -2.2 || z < -31.0) {
        return z < -42.0 ? "control" : "lab";
      }
      if (z < 8.0) return "forest";
      if (z > 44.0) return "road";
      if (x < -11.0 && z >= 11.0 && z <= 25.0) return "house17";
      if (x > 11.0 && z >= 11.0 && z <= 27.0) return "hospital";
      return "village";
    }

    function setHospitalPower(on, count) {
      if (hospBreakerLever) hospBreakerLever.rotation.z = on ? -0.55 : 0.55;
      hospFuseIndicators.forEach(function (m, i) {
        m.material.color.setHex(i < (on ? 2 : count) ? 0x39e6a8 : 0x9c1e1e);
      });
      hospitalLights.forEach(function (l) {
        l.baseIntensity = on ? 1.45 : 0.65;
        l.light.intensity = l.baseIntensity;
      });
    }

    function setEmergencyMode(on) {
      emergencyMode = !!on;
      labLights.concat(controlLights).forEach(function (l) {
        l.light.color.setHex(on ? 0xcc2c2c : l.baseColor);
        l.bulbMat.color.setHex(on ? 0xff4242 : l.baseColor);
      });
    }

    function setQualityPreset(level) {
      if (level === "low") {
        rainEnabled = false;
        rainSystem.visible = false;
        dustMat.opacity = 0.16;
      } else if (level === "medium") {
        rainEnabled = true;
        rainSystem.visible = true;
        rainMat.opacity = 0.28;
        dustMat.opacity = 0.28;
      } else {
        rainEnabled = true;
        rainSystem.visible = true;
        rainMat.opacity = 0.45;
        dustMat.opacity = 0.36;
      }
    }

    function update(dt, elapsed, tension, playerPos, isOutdoor, lightningFlash) {
      // Smooth swinging doors
      Object.keys(doors).forEach(function (k) {
        const d = doors[k];
        const target = d.open ? 1 : 0;
        d.openProgress += (target - d.openProgress) * Math.min(1, dt * 4.5);
        d.pivot.rotation.y = d.openProgress * d.targetAngle;
        d.collider.enabled = d.openProgress < 0.5;
      });

      // Smooth sliding drawers
      Object.keys(drawers).forEach(function (k) {
        const dr = drawers[k];
        const target = dr.open ? 1 : 0;
        dr.progress += (target - dr.progress) * Math.min(1, dt * 5.0);
        dr.group.position.z = dr.baseZ + dr.progress * 0.42;
      });

      // Flickering lights react to tension
      const stressMult = 1 + tension * (emergencyMode ? 5.2 : 3.2);
      for (let i = 0; i < flickeringLights.length; i++) {
        const fl = flickeringLights[i];
        const wave = Math.sin(elapsed * 4.3 * fl.rate * stressMult + fl.phase) * Math.sin(elapsed * 12.1 + fl.phase * 2.0);
        const dim = wave > 0.72 - tension * 0.26 ? 0.16 : 1.0;
        fl.light.intensity = fl.baseIntensity * dim;
      }

      // Rain follows player outdoors only
      if (rainEnabled && playerPos) {
        rainSystem.visible = isOutdoor;
        if (isOutdoor) {
          rainSystem.position.set(playerPos.x, 0, playerPos.z);
          const posArr = rainGeo.attributes.position.array;
          for (let i = 0; i < maxRain; i++) {
            posArr[i * 3 + 1] -= rainDrops[i] * dt;
            if (posArr[i * 3 + 1] < 0) posArr[i * 3 + 1] = 17.5;
          }
          rainGeo.attributes.position.needsUpdate = true;
        }
      } else {
        rainSystem.visible = false;
      }

      // Lightning illumination pulse
      if (lightningLight) {
        lightningLight.intensity = lightningFlash * (isOutdoor ? 2.8 : 0.45);
      }

      // Gently float dust & pulse tank fluid
      dustSystem.position.y = Math.sin(elapsed * 0.26) * 0.24;
      for (let i = 0; i < tankFluids.length; i++) {
        tankFluids[i].mat.emissiveIntensity = tankFluids[i].base + Math.sin(elapsed * 2.1 + i) * 0.15;
      }
      if (shadowTreeMark) {
        shadowTreeMark.material.opacity = 0.72 + Math.sin(elapsed * 2.4) * 0.2;
      }
    }

    function resetDoors() {
      Object.keys(doors).forEach(function (k) {
        const d = doors[k];
        d.open = false; d.openProgress = 0; d.pivot.rotation.y = 0; d.collider.enabled = true;
      });
    }

    function resetDrawers() {
      Object.keys(drawers).forEach(function (k) {
        const dr = drawers[k];
        dr.open = false; dr.progress = 0; dr.taken = false; dr.group.position.z = dr.baseZ;
      });
    }

    return {
      colliders,
      interactables,
      doors,
      drawers,
      getFloorHeight,
      getZoneId,
      setHospitalPower,
      setEmergencyMode,
      setQualityPreset,
      update,
      resetDoors,
      resetDrawers
    };
  }

  return { build };
})();
