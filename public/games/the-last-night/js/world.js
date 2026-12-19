/**
 * THE LAST NIGHT — 8 Connected 3D Environments Builder (Three.js r128)
 * 1. Abandoned Village (Blackwood)    [X:-22..22, Z:16..46, Y:0]
 * 2. Orphanage Entrance (Saint Mary)  [X:-12..12, Z:10..17, Y:0]
 * 3. Reception Area (Main Hub)        [X:-9..9,   Z:-6..10, Y:0]
 * 4. Children's Bedrooms (West Wing)  [X:-23..-9, Z:-6..9,  Y:0]
 * 5. Dining Room (East Wing)          [X:9..23,   Z:-6..9,  Y:0]
 * 6. Director's Office (North Admin)  [X:-6..6,   Z:-18..-6,Y:0]
 * 7. Underground Basement (Level B1)  [Stairs X:-9.2..-6.2, Z:-6..-16, Y:0->-3.8]
 *                                     [Hall   X:-18..6,    Z:-30..-16, Y:-3.8]
 * 8. Secret Laboratory (Project B2)   [X:-15..3,  Z:-46..-30,Y:-3.8]
 */
window.TLN_WORLD = (function () {
  function build(scene, textures, isSoftwareGl) {
    const colliders = [];
    const interactables = [];
    const doors = {};
    const flickeringLights = [];
    const labLights = [];
    const labTankFluids = [];
    let rockingChair = null;
    let fuseBoxLever = null;
    let fuseSlotMeshes = [];

    function addCollider(minX, maxX, minZ, maxZ, minY, maxY, tag) {
      const col = {
        minX, maxX, minZ, maxZ,
        minY: minY === undefined ? -1 : minY,
        maxY: maxY === undefined ? 4.5 : maxY,
        enabled: true,
        tag: tag || "solid"
      };
      colliders.push(col);
      return col;
    }

    function addWall(x, y, z, w, h, d, mat, collide, castSh) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y + h / 2, z);
      mesh.receiveShadow = true;
      mesh.castShadow = !!castSh;
      scene.add(mesh);
      if (collide !== false) {
        addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h);
      }
      return mesh;
    }

    // Shared PBR materials
    const matGravel = new THREE.MeshStandardMaterial({ map: textures.gravel, roughness: 0.96, metalness: 0.0 });
    const matRoad = new THREE.MeshStandardMaterial({ map: textures.road, roughness: 0.92, metalness: 0.04 });
    const matBrick = new THREE.MeshStandardMaterial({ map: textures.brick, roughness: 0.88, metalness: 0.05 });
    const matWallRec = new THREE.MeshStandardMaterial({ map: textures.wallReception, roughness: 0.9, metalness: 0.0 });
    const matWallBed = new THREE.MeshStandardMaterial({ map: textures.wallBed, roughness: 0.92, metalness: 0.0 });
    const matWallOff = new THREE.MeshStandardMaterial({ map: textures.wallOffice, roughness: 0.88, metalness: 0.04 });
    const matWoodFloor = new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.78, metalness: 0.04 });
    const matDarkWood = new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.7, metalness: 0.06 });
    const matDiningTile = new THREE.MeshStandardMaterial({ map: textures.diningTile, roughness: 0.56, metalness: 0.08 });
    const matLabTile = new THREE.MeshStandardMaterial({ map: textures.labTile, roughness: 0.38, metalness: 0.14 });
    const matConcrete = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.92, metalness: 0.05 });
    const matCeiling = new THREE.MeshStandardMaterial({ color: 0x19191b, roughness: 0.95, metalness: 0.0 });
    const matMetalRust = new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.76, metalness: 0.72 });
    const matIron = new THREE.MeshStandardMaterial({ color: 0x1f2326, roughness: 0.52, metalness: 0.82 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xb99142, roughness: 0.32, metalness: 0.88 });
    const matDoorWood = new THREE.MeshStandardMaterial({ map: textures.doorWood, roughness: 0.78, metalness: 0.04 });
    const matDoorSteel = new THREE.MeshStandardMaterial({ map: textures.doorSteel, roughness: 0.48, metalness: 0.78 });
    const matMattress = new THREE.MeshStandardMaterial({ color: 0x6b6355, roughness: 0.95, metalness: 0.0 });
    const matBlanket = new THREE.MeshStandardMaterial({ color: 0x2e3b42, roughness: 0.96, metalness: 0.0 });
    const matPaper = new THREE.MeshStandardMaterial({ color: 0xd8cdb4, roughness: 0.86, metalness: 0.0, emissive: 0x241d14, emissiveIntensity: 0.45 });
    const matGlass = new THREE.MeshStandardMaterial({ color: 0x6ba8a2, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.28, depthWrite: false });
    const matPuddle = new THREE.MeshStandardMaterial({ color: 0x18262b, roughness: 0.08, metalness: 0.65, transparent: true, opacity: 0.62 });

    function addCeilingLight(x, y, z, color, intensity, distance, flicker, isLab) {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), matIron);
      cord.position.y = -0.175;
      group.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.14, 10, 1, true), matIron);
      shade.material.side = THREE.DoubleSide;
      shade.position.y = -0.35;
      group.add(shade);
      const bulbMat = new THREE.MeshBasicMaterial({ color: color });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bulbMat);
      bulb.position.y = -0.4;
      group.add(bulb);
      scene.add(group);

      const light = new THREE.PointLight(color, intensity, distance, 2);
      light.position.set(x, y - 0.55, z);
      scene.add(light);

      const rec = { light, bulbMat, baseIntensity: intensity, phase: Math.random() * 100, rate: 0.8 + Math.random() * 1.4 };
      if (flicker) flickeringLights.push(rec);
      if (isLab) labLights.push(rec);
      return rec;
    }

    function addDoor(id, x, y, z, width, height, axis, mat, lockedKey, label, openAngle) {
      const pivot = new THREE.Group();
      const thickness = 0.14;
      const hingeX = axis === "z" ? x - width / 2 : x;
      const hingeZ = axis === "x" ? z - width / 2 : z;
      pivot.position.set(hingeX, y, hingeZ);

      const panel = new THREE.Mesh(
        axis === "z"
          ? new THREE.BoxGeometry(width, height, thickness)
          : new THREE.BoxGeometry(thickness, height, width),
        mat
      );
      if (axis === "z") {
        panel.position.set(width / 2, height / 2, 0);
      } else {
        panel.position.set(0, height / 2, width / 2);
      }
      panel.castShadow = !isSoftwareGl;
      panel.receiveShadow = true;
      pivot.add(panel);

      // Door handle
      const handleGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const h1 = new THREE.Mesh(handleGeo, matBrass);
      const h2 = new THREE.Mesh(handleGeo, matBrass);
      if (axis === "z") {
        h1.position.set(width - 0.2, 1.05, 0.1);
        h2.position.set(width - 0.2, 1.05, -0.1);
      } else {
        h1.position.set(0.1, 1.05, width - 0.2);
        h2.position.set(-0.1, 1.05, width - 0.2);
      }
      pivot.add(h1, h2);
      scene.add(pivot);

      const col = axis === "z"
        ? addCollider(x - width / 2, x + width / 2, z - 0.18, z + 0.18, y, y + height, "door_" + id)
        : addCollider(x - 0.18, x + 0.18, z - width / 2, z + width / 2, y, y + height, "door_" + id);

      const doorObj = {
        id,
        label: label || "Door",
        pivot,
        panel,
        collider: col,
        lockedKey: lockedKey || null,
        unlocked: !lockedKey,
        requiresPower: false,
        open: false,
        openProgress: 0,
        targetAngle: openAngle !== undefined ? openAngle : Math.PI * 0.56
      };
      doors[id] = doorObj;

      panel.userData.interact = {
        type: "door",
        doorId: id,
        label: label || "Door"
      };
      interactables.push(panel);
      return doorObj;
    }

    function addPickupDocument(docId, x, y, z, rotY) {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.rotation.y = rotY || 0;
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.42), matPaper);
      sheet.receiveShadow = true;
      group.add(sheet);
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.04), new THREE.MeshBasicMaterial({ color: 0x3b2a22 }));
      line.position.set(0, 0.005, -0.09);
      group.add(line);
      scene.add(group);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.65), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.12, z);
      hit.userData.interact = {
        type: "document",
        docId,
        label: "Read Document",
        meshGroup: group
      };
      scene.add(hit);
      interactables.push(hit);
      return hit;
    }

    function addPickupTape(tapeId, x, y, z, rotY) {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.rotation.y = rotY || 0;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.24), matIron);
      const labelMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.12, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xb03e32, roughness: 0.7, emissive: 0x330d0a, emissiveIntensity: 0.4 })
      );
      labelMesh.position.y = 0.01;
      const reel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 10), matBrass);
      reel1.position.set(-0.08, 0.01, 0.03);
      const reel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 10), matBrass);
      reel2.position.set(0.08, 0.01, 0.03);
      group.add(body, labelMesh, reel1, reel2);
      scene.add(group);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 0.65), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.15, z);
      hit.userData.interact = {
        type: "tape",
        tapeId,
        label: "Play Cassette Tape",
        meshGroup: group
      };
      scene.add(hit);
      interactables.push(hit);
      return hit;
    }

    function addPickupItem(itemId, x, y, z, colorHex, shape) {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      if (shape === "key") {
        const keyMat = new THREE.MeshStandardMaterial({
          color: colorHex || 0xd4a948,
          roughness: 0.25,
          metalness: 0.9,
          emissive: colorHex === 0x9aa6b2 ? 0x202a30 : 0x3d2a08,
          emissiveIntensity: 0.55
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16), keyMat);
        ring.rotation.x = Math.PI / 2;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), keyMat);
        shaft.rotation.z = Math.PI / 2;
        shaft.position.x = 0.19;
        const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.06), keyMat);
        teeth.position.set(0.28, 0, 0.035);
        group.add(ring, shaft, teeth);
      } else if (shape === "fuse") {
        const capMat = new THREE.MeshStandardMaterial({ color: 0xc29e52, roughness: 0.3, metalness: 0.85, emissive: 0x33240a, emissiveIntensity: 0.5 });
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 0.45, emissive: 0x2c4b44, emissiveIntensity: 0.65 }));
        core.rotation.z = Math.PI / 2;
        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.06, 12), capMat);
        c1.rotation.z = Math.PI / 2; c1.position.x = -0.14;
        const c2 = c1.clone(); c2.position.x = 0.14;
        group.add(core, c1, c2);
      } else {
        // Battery
        const bMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.4, metalness: 0.6 });
        const topMat = new THREE.MeshStandardMaterial({ color: 0xd49b2f, roughness: 0.28, metalness: 0.82, emissive: 0x3d2a08, emissiveIntensity: 0.5 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12), bMat);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.061, 0.06, 12), topMat);
        cap.position.y = 0.08;
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), topMat);
        tip.position.y = 0.12;
        group.add(body, cap, tip);
      }
      // Subtle glow beacon so collectibles read fairly in dark rooms
      const glow = new THREE.PointLight(shape === "fuse" ? 0x6ce8cf : 0xffd27a, 0.55, 3.0);
      glow.position.y = 0.2;
      group.add(glow);
      scene.add(group);

      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(x, y + 0.18, z);
      const itemMeta = window.TLN_STORY.items[itemId] || { name: "Item" };
      hit.userData.interact = {
        type: "item",
        itemId,
        shape,
        label: "Take " + itemMeta.name,
        meshGroup: group
      };
      scene.add(hit);
      interactables.push(hit);
      return hit;
    }

    function addDeadTree(x, z, scale) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const s = scale || 1;
      const bark = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.96, metalness: 0.0 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.36 * s, 5.4 * s, 7), bark);
      trunk.position.y = 2.7 * s;
      trunk.rotation.z = (Math.random() - 0.5) * 0.12;
      g.add(trunk);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.12 * s, 2.4 * s, 6), bark);
        b.position.set((Math.random() - 0.5) * 0.4, (3.2 + i * 0.55) * s, (Math.random() - 0.5) * 0.4);
        b.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.65 + Math.random() * 0.35);
        b.rotation.y = (i * Math.PI) / 2;
        g.add(b);
      }
      scene.add(g);
      addCollider(x - 0.4 * s, x + 0.4 * s, z - 0.4 * s, z + 0.4 * s, 0, 4.5);
    }

    // ══════════════════════════════════════════════════════════════
    // ZONE 1 & 2: ABANDONED VILLAGE (BLACKWOOD) & ORPHANAGE ENTRANCE
    // ══════════════════════════════════════════════════════════════
    const outdoorGround = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), matGravel);
    outdoorGround.rotation.x = -Math.PI / 2;
    outdoorGround.position.set(0, -0.02, 26);
    outdoorGround.receiveShadow = true;
    scene.add(outdoorGround);

    // Cobblestone road leading from village straight to porch
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 34), matRoad);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.002, 31);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Outer village stone/fence boundaries (natural perimeter fading in fog)
    addCollider(-23, -22, 10, 48, 0, 4);
    addCollider(22, 23, 10, 48, 0, 4);
    addCollider(-23, 23, 46, 47, 0, 4);

    // Low crumbling courtyard wall & iron gate at Z=24
    addWall(-13, 0, 24, 19.8, 1.35, 0.55, matBrick, true, true);
    addWall(13, 0, 24, 19.8, 1.35, 0.55, matBrick, true, true);
    addWall(-2.8, 0, 24, 0.85, 2.5, 0.85, matBrick, true, true);
    addWall(2.8, 0, 24, 0.85, 2.5, 0.85, matBrick, true, true);
    // Open iron gate leaves swung outward
    const gateL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.12), matIron);
    gateL.position.set(-3.2, 1.1, 22.8);
    gateL.rotation.y = 0.85;
    scene.add(gateL);
    const gateR = gateL.clone();
    gateR.position.set(3.2, 1.1, 22.8);
    gateR.rotation.y = -0.85;
    scene.add(gateR);

    // Dead trees surrounding Blackwood road & yard
    [
      [-9, 38, 1.2], [10, 36, 1.05], [-14, 29, 1.3], [13, 28, 1.15],
      [-11, 18, 1.0], [11.5, 19, 1.22], [-18, 36, 1.35], [17, 40, 1.1],
      [-16, 20, 1.2], [16, 17, 1.0], [-7, 44, 0.9], [8, 43, 1.25]
    ].forEach(function (t) { addDeadTree(t[0], t[1], t[2]); });

    // Abandoned cottage silhouettes on sides of village road
    [-16, 16].forEach(function (cx, idx) {
      const cottage = new THREE.Group();
      cottage.position.set(cx, 0, 33 + idx * 3);
      const body = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.8, 5.2), matBrick);
      body.position.y = 1.9;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.4, 4), matDarkWood);
      roof.position.y = 4.9;
      roof.rotation.y = Math.PI / 4;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), matIron);
      win.position.set(idx === 0 ? 3.26 : -3.26, 2.0, 0.8);
      win.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      cottage.add(body, roof, win);
      scene.add(cottage);
      addCollider(cx - 3.3, cx + 3.3, 30.3 + idx * 3, 35.7 + idx * 3, 0, 4);
    });

    // Blackwood wooden sign
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8), matDarkWood);
    signPost.position.set(-4.2, 1.25, 36.5);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.95, 0.12),
      new THREE.MeshStandardMaterial({ map: textures.signBlackwood, roughness: 0.85 })
    );
    signBoard.position.set(-4.2, 2.2, 36.5);
    signBoard.rotation.y = 0.25;
    scene.add(signPost, signBoard);

    // Abandoned Sedan Car on village road (holds Anonymous Lure Letter — Evidence 1!)
    const car = new THREE.Group();
    car.position.set(1.8, 0, 35.8);
    car.rotation.y = -0.22;
    const carPaint = new THREE.MeshStandardMaterial({ color: 0x20272b, roughness: 0.52, metalness: 0.65 });
    const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.66, 4.2), carPaint);
    carBody.position.y = 0.62;
    const carCabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.62, 2.05), carPaint);
    carCabin.position.set(0, 1.22, 0.15);
    const windMat = new THREE.MeshStandardMaterial({ color: 0x10181d, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.82 });
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 2.1), windMat);
    windshield.position.set(0, 1.22, 0.15);
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.92 });
    [[-0.96, 1.35], [0.96, 1.35], [-0.96, -1.35], [0.96, -1.35]].forEach(function (wp) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wp[0], 0.36, wp[1]);
      car.add(w);
    });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xffebb8 });
    [-0.68, 0.68].forEach(function (hx) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.08), headLightMat);
      hl.position.set(hx, 0.68, -2.11);
      car.add(hl);
    });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xb92222 });
    [-0.68, 0.68].forEach(function (tx) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), tailMat);
      tl.position.set(tx, 0.68, 2.11);
      car.add(tl);
    });
    car.add(carBody, carCabin, windshield);
    scene.add(car);
    const carHeadBeam = new THREE.PointLight(0xffdca0, 1.2, 12, 2);
    carHeadBeam.position.set(1.2, 1.0, 32.8);
    scene.add(carHeadBeam);
    const carTailGlow = new THREE.PointLight(0xa62020, 0.6, 5, 2);
    carTailGlow.position.set(2.3, 0.9, 38.4);
    scene.add(carTailGlow);
    addCollider(0.6, 3.0, 33.5, 38.1, 0, 1.8);
    // Anonymous Lure Letter resting on the car's hood
    addPickupDocument("doc_lure_letter", 1.55, 0.98, 34.4, -0.2);

    // Streetlamp + Wooden Bench near spawn (with Adam's note & battery)
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.4, 8), matIron);
    lampPole.position.set(4.1, 2.2, 33.5);
    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), new THREE.MeshBasicMaterial({ color: 0xffc878 }));
    lampHead.position.set(3.8, 4.25, 33.5);
    scene.add(lampPole, lampHead);
    const streetLight = new THREE.PointLight(0xffb563, 1.45, 18, 2);
    streetLight.position.set(3.6, 4.1, 33.5);
    scene.add(streetLight);
    flickeringLights.push({ light: streetLight, bulbMat: lampHead.material, baseIntensity: 1.45, phase: 2.1, rate: 0.7 });

    // Wooden mailbox at road entrance with Adam's opening note
    const mPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), matDarkWood);
    mPost.position.set(-3.2, 0.575, 39.2);
    const mBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.62), matMetalRust);
    mBox.position.set(-3.2, 1.18, 39.2);
    scene.add(mPost, mBox);
    addCollider(-3.5, -2.9, 38.8, 39.6, 0, 1.6);
    addPickupDocument("doc_letter", -3.2, 1.37, 39.2, 0.2);

    // Bench with village battery
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 2.0), matDarkWood);
    benchSeat.position.set(4.2, 0.5, 32.0);
    const benchLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.1), matIron);
    benchLeg1.position.set(4.2, 0.25, 31.2);
    const benchLeg2 = benchLeg1.clone(); benchLeg2.position.z = 32.8;
    scene.add(benchSeat, benchLeg1, benchLeg2);
    addCollider(3.8, 4.6, 30.9, 33.1, 0, 1.0);
    addPickupItem("battery", 4.2, 0.64, 32.1, 0xd49b2f, "battery");

    // Saint Mary Orphanage Exterior Facade & Gable Roof
    const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 5.2), matConcrete);
    porchFloor.position.set(0, 0.01, 12.6);
    porchFloor.receiveShadow = true;
    scene.add(porchFloor);

    // Porch pillars & canopy
    [-3.6, 3.6].forEach(function (px) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.0, 0.42), matBrick);
      col.position.set(px, 2.0, 14.8);
      col.castShadow = !isSoftwareGl;
      scene.add(col);
      addCollider(px - 0.25, px + 0.25, 14.55, 15.05, 0, 4);
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.45, 5.4), matDarkWood);
    canopy.position.set(0, 4.15, 12.6);
    scene.add(canopy);
    // Upper building facade for imposing silhouette
    const upperBlock = new THREE.Mesh(new THREE.BoxGeometry(46, 5.2, 16), matBrick);
    upperBlock.position.set(0, 6.7, 2);
    scene.add(upperBlock);
    const gable = new THREE.Mesh(new THREE.ConeGeometry(8.5, 4.2, 4), matDarkWood);
    gable.position.set(0, 11.1, 9.8);
    gable.rotation.y = Math.PI / 4;
    gable.scale.set(1.3, 1, 0.35);
    scene.add(gable);

    // Orphanage Signboard
    const orphanSign = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.4, 0.14),
      new THREE.MeshStandardMaterial({ map: textures.signOrphanage, roughness: 0.8 })
    );
    orphanSign.position.set(0, 5.3, 10.35);
    scene.add(orphanSign);

    // Flickering porch lantern
    addCeilingLight(0, 3.92, 13.0, 0xffaa55, 1.65, 16, true, false);

    // Cool moonlight fill outside
    const moonLight = new THREE.DirectionalLight(0x5b7699, 0.36);
    moonLight.position.set(-22, 36, 42);
    scene.add(moonLight);
    const hemi = new THREE.HemisphereLight(0x283649, 0x10130f, 0.28);
    scene.add(hemi);

    // ══════════════════════════════════════════════════════════════
    // ZONE 3: RECEPTION AREA (X:-9..9, Z:-6..10, Y:0..4.0)
    // ══════════════════════════════════════════════════════════════
    const recFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), matWoodFloor);
    recFloor.rotation.x = -Math.PI / 2;
    recFloor.position.set(0, 0.01, 2);
    recFloor.receiveShadow = true;
    scene.add(recFloor);
    const recCeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), matCeiling);
    recCeil.rotation.x = Math.PI / 2;
    recCeil.position.set(0, 4.0, 2);
    scene.add(recCeil);

    // South exterior wall with front doorway gap X:[-1.3, 1.3]
    addWall(-5.2, 0, 10, 7.6, 4.2, 0.5, matBrick, true, true);
    addWall(5.2, 0, 10, 7.6, 4.2, 0.5, matBrick, true, true);
    addWall(0, 2.75, 10, 2.8, 1.45, 0.5, matBrick, false);
    // Double front door (single big swinging oak door for effortless FPS traversal)
    addDoor("entrance", 0, 0, 10, 2.6, 2.75, "z", matDoorWood, null, "Front Entrance Door", -Math.PI * 0.58);

    // North wall of Reception with two doorway gaps:
    //   Basement stairwell gap X:[-8.6, -6.8] (center -7.7, w=1.8)
    //   Director's Office gap X:[-1.0, 1.0] (center 0, w=2.0)
    addWall(-8.8, 0, -6, 0.5, 4.0, 0.4, matWallRec, true);
    addWall(-3.9, 0, -6, 5.8, 4.0, 0.4, matWallRec, true);
    addWall(5.0, 0, -6, 8.0, 4.0, 0.4, matWallRec, true);
    addWall(-7.7, 2.6, -6, 2.0, 1.4, 0.4, matWallRec, false);
    addWall(0, 2.6, -6, 2.2, 1.4, 0.4, matWallRec, false);
    addDoor("director", 0, 0, -6, 2.0, 2.6, "z", matDoorWood, "key_director", "Director's Office", Math.PI * 0.55);
    addDoor("basement", -7.7, 0, -6, 1.8, 2.6, "z", matDoorSteel, "key_basement", "Basement Stairwell (B1)", Math.PI * 0.55);

    // West wall separating Reception from Children's Bedrooms (doorway Z:[0.6, 2.4])
    addWall(-9, 0, -2.7, 0.35, 4.0, 6.6, matWallRec, true);
    addWall(-9, 0, 6.2, 0.35, 4.0, 7.6, matWallRec, true);
    addWall(-9, 2.6, 1.5, 0.35, 1.4, 2.0, matWallRec, false);
    addDoor("bedrooms", -9, 0, 1.5, 1.8, 2.6, "x", matDoorWood, null, "Children's Bedrooms", -Math.PI * 0.55);

    // East wall separating Reception from Dining Room (doorway Z:[0.6, 2.4])
    addWall(9, 0, -2.7, 0.35, 4.0, 6.6, matWallRec, true);
    addWall(9, 0, 6.2, 0.35, 4.0, 7.6, matWallRec, true);
    addWall(9, 2.6, 1.5, 0.35, 1.4, 2.0, matWallRec, false);
    addDoor("dining", 9, 0, 1.5, 1.8, 2.6, "x", matDoorWood, null, "Dining Room", Math.PI * 0.55);

    // Reception desk (centered, player can walk smoothly around left/right)
    addWall(0, 0, 2.2, 4.6, 1.05, 1.0, matDarkWood, true, false);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.08, 1.2), matWoodFloor);
    deskTop.position.set(0, 1.08, 2.2);
    scene.add(deskTop);
    // Brass reception bell
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.1, 14), matBrass);
    bell.position.set(1.5, 1.17, 2.35);
    scene.add(bell);
    // Desk lamp glow
    const recDeskLamp = new THREE.PointLight(0xffb870, 0.85, 8, 2);
    recDeskLamp.position.set(-1.7, 1.55, 2.2);
    scene.add(recDeskLamp);

    // Directory sign on north wall
    const dirBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.05, 0.08),
      new THREE.MeshStandardMaterial({ map: textures.signDirectory, roughness: 0.82 })
    );
    dirBoard.position.set(4.5, 2.3, -5.75);
    scene.add(dirBoard);

    // Lobby items: Visitor Ledger, Fuse I, Battery
    addPickupDocument("doc_ledger", 0.3, 1.13, 2.25, -0.15);
    addPickupItem("fuse_1", -1.45, 1.2, 2.15, 0xd9d2c0, "fuse");
    addPickupItem("battery", 6.2, 0.15, 7.6, 0xd49b2f, "battery");
    // Side waiting bench
    addWall(6.5, 0, 6.2, 1.2, 0.52, 2.6, matDarkWood, true, false);
    addCeilingLight(0, 4.0, 2.2, 0xffd088, 1.15, 15, true, false);
    addCeilingLight(-5.2, 4.0, -3.2, 0x8ea6b5, 0.5, 9, false, false);

    // ══════════════════════════════════════════════════════════════
    // ZONE 4: CHILDREN'S BEDROOMS (X:-23..-9, Z:-6..9, Y:0..3.8)
    // ══════════════════════════════════════════════════════════════
    const bedFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 15), matWoodFloor);
    bedFloor.rotation.x = -Math.PI / 2;
    bedFloor.position.set(-16, 0.01, 1.5);
    bedFloor.receiveShadow = true;
    scene.add(bedFloor);
    const bedCeil = new THREE.Mesh(new THREE.PlaneGeometry(14, 15), matCeiling);
    bedCeil.rotation.x = Math.PI / 2;
    bedCeil.position.set(-16, 3.8, 1.5);
    scene.add(bedCeil);

    // Outer bedroom walls
    addWall(-23, 0, 1.5, 0.4, 3.8, 15.2, matWallBed, true);
    addWall(-16, 0, -6, 14.2, 3.8, 0.4, matWallBed, true);
    addWall(-16, 0, 9, 14.2, 3.8, 0.4, matBrick, true);

    // 4 multi-part rusted iron beds
    [[-19.5, -2.5], [-19.5, 1.5], [-19.5, 5.5], [-13.2, -3.2]].forEach(function (pos) {
      const g = new THREE.Group();
      g.position.set(pos[0], 0, pos[1]);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.3), matMetalRust);
      frame.position.y = 0.42;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 1.32), matMetalRust);
      head.position.set(-1.38, 0.65, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 1.32), matMetalRust);
      foot.position.set(1.38, 0.48, 0);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.24, 1.18), matMattress);
      mattress.position.y = 0.58;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.27, 1.2), matBlanket);
      blanket.position.set(-0.45, 0.6, 0);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.72), matPaper);
      pillow.position.set(-1.02, 0.74, 0);
      g.add(frame, head, foot, mattress, blanket, pillow);
      scene.add(g);
      addCollider(pos[0] - 1.45, pos[0] + 1.45, pos[1] - 0.7, pos[1] + 0.7, 0, 1.5);
    });

    // Wooden Crib (holds Director's Key nearby!)
    const crib = new THREE.Group();
    crib.position.set(-14.2, 0, 6.4);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.1), matDarkWood);
    cBase.position.y = 0.48;
    crib.add(cBase);
    for (let i = -3; i <= 3; i++) {
      const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), matDarkWood);
      bar1.position.set(i * 0.25, 0.85, 0.52);
      const bar2 = bar1.clone(); bar2.position.z = -0.52;
      crib.add(bar1, bar2);
    }
    scene.add(crib);
    addCollider(-15.2, -13.2, 5.8, 7.0, 0, 1.3);

    // Rocking chair (animates gently during horror event!)
    rockingChair = new THREE.Group();
    rockingChair.position.set(-16.2, 0, 6.5);
    const rcSeat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), matDarkWood);
    rcSeat.position.y = 0.5;
    const rcBack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.82, 0.08), matDarkWood);
    rcBack.position.set(0, 0.9, -0.32);
    const rcRunL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.05), matDarkWood);
    rcRunL.position.set(-0.3, 0.04, 0);
    const rcRunR = rcRunL.clone(); rcRunR.position.x = 0.3;
    rockingChair.add(rcSeat, rcBack, rcRunL, rcRunR);
    scene.add(rockingChair);

    // Framed Child's Drawing ("IT WATCHES" + "04:19")
    const drawing = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.38, 0.06),
      new THREE.MeshStandardMaterial({ map: textures.childDrawing, roughness: 0.85 })
    );
    drawing.position.set(-22.76, 1.9, 1.5);
    drawing.rotation.y = Math.PI / 2;
    scene.add(drawing);

    // Bedside table with Director's Key + Torn Diary + Tape #1 + Battery
    addWall(-12.2, 0, 6.8, 0.75, 0.78, 0.75, matDarkWood, true);
    addPickupItem("key_director", -12.2, 0.86, 6.8, 0xd4a948, "key");
    addPickupDocument("doc_child_diary", -19.5, 0.73, 1.6, 0.3);
    addPickupDocument("doc_photo_1998", -19.5, 0.74, 5.5, -0.22);
    addPickupTape("tape_lullaby", -19.5, 0.73, -2.4, -0.25);
    addPickupItem("battery", -13.2, 0.78, -3.1, 0xd49b2f, "battery");
    addCeilingLight(-16.2, 3.8, 1.2, 0xa8c0d4, 0.82, 14, true, false);

    // ══════════════════════════════════════════════════════════════
    // ZONE 5: DINING ROOM (X:9..23, Z:-6..9, Y:0..3.8)
    // ══════════════════════════════════════════════════════════════
    const dinFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 15), matDiningTile);
    dinFloor.rotation.x = -Math.PI / 2;
    dinFloor.position.set(16, 0.01, 1.5);
    dinFloor.receiveShadow = true;
    scene.add(dinFloor);
    const dinCeil = new THREE.Mesh(new THREE.PlaneGeometry(14, 15), matCeiling);
    dinCeil.rotation.x = Math.PI / 2;
    dinCeil.position.set(16, 3.8, 1.5);
    scene.add(dinCeil);

    addWall(23, 0, 1.5, 0.4, 3.8, 15.2, matWallRec, true);
    // North wall split for Secret Archive door gap X:[18.1, 19.9] (center 19.0, w=1.8)
    addWall(13.5, 0, -6, 9.2, 3.8, 0.4, matWallRec, true);
    addWall(21.45, 0, -6, 3.1, 3.8, 0.4, matWallRec, true);
    addWall(19.0, 2.6, -6, 2.0, 1.2, 0.4, matWallRec, false);
    addDoor("archive", 19.0, 0, -6, 1.8, 2.6, "z", matDoorWood, "key_archive", "Secret Archive Room", Math.PI * 0.56);
    addWall(16, 0, 9, 14.2, 3.8, 0.4, matBrick, true);

    // ── Secret Archive Room (X:15.5..22.5, Z:-13.5..-6, Y:0..3.8) ──
    const arcFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 7.5), matDarkWood);
    arcFloor.rotation.x = -Math.PI / 2;
    arcFloor.position.set(19.0, 0.01, -9.75);
    arcFloor.receiveShadow = true;
    scene.add(arcFloor);
    const arcCeil = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 7.5), matCeiling);
    arcCeil.rotation.x = Math.PI / 2;
    arcCeil.position.set(19.0, 3.8, -9.75);
    scene.add(arcCeil);
    addWall(15.5, 0, -9.75, 0.35, 3.8, 7.6, matWallOff, true);
    addWall(22.5, 0, -9.75, 0.35, 3.8, 7.6, matWallOff, true);
    addWall(19.0, 0, -13.5, 7.2, 3.8, 0.35, matWallOff, true);
    addWall(19.0, 0, -11.4, 2.2, 0.9, 1.1, matDarkWood, true);
    addPickupDocument("doc_secret_archive", 19.0, 0.93, -11.4, 0.08);
    addPickupItem("battery", 21.2, 0.16, -12.1, 0xd49b2f, "battery");
    addCeilingLight(19.0, 3.8, -9.8, 0xd99b52, 0.72, 9, true, false);

    // Two long refectory dining tables
    [14.0, 18.6].forEach(function (tx) {
      addWall(tx, 0, 1.6, 1.6, 0.78, 6.2, matDarkWood, true, false);
      // Tin plates
      [-1.8, -0.4, 1.1, 2.3].forEach(function (pz) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 12), matIron);
        plate.position.set(tx + (Math.random() - 0.5) * 0.4, 0.8, 1.6 + pz);
        scene.add(plate);
      });
    });

    // Overturned chair for environmental storytelling
    const ovChair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.55), matDarkWood);
    ovChair.position.set(16.2, 0.3, 4.6);
    ovChair.rotation.set(1.2, 0.4, 0.6);
    scene.add(ovChair);

    // Serving counter along east wall
    addWall(21.6, 0, -2.5, 1.1, 0.96, 4.6, matConcrete, true);

    // Stopped Wall Clock showing 04:19 (SAFE COMBINATION CLUE!)
    const clockMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.12, 24),
      new THREE.MeshStandardMaterial({ map: textures.clockFace, roughness: 0.45 })
    );
    clockMesh.rotation.x = Math.PI / 2;
    clockMesh.position.set(16.2, 2.35, -5.72);
    scene.add(clockMesh);
    const clockGlow = new THREE.PointLight(0xffd9a0, 0.65, 6, 2);
    clockGlow.position.set(16.2, 2.4, -4.7);
    scene.add(clockGlow);

    // Collectibles: Fuse II, Incident Clock Note, Tape #2, Battery
    addPickupItem("fuse_2", 21.6, 1.06, -1.5, 0xd9d2c0, "fuse");
    addPickupDocument("doc_clock_note", 14.0, 0.8, -0.5, 0.12);
    addPickupTape("tape_nurse", 21.6, 1.04, -3.5, -0.1);
    addPickupItem("battery", 18.6, 0.88, 3.8, 0xd49b2f, "battery");
    addCeilingLight(16.2, 3.8, 1.6, 0xffc97d, 1.0, 14, true, false);

    // ══════════════════════════════════════════════════════════════
    // ZONE 6: DIRECTOR'S OFFICE (X:-6..6, Z:-18..-6, Y:0..4.0)
    // ══════════════════════════════════════════════════════════════
    const offFloor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), matDarkWood);
    offFloor.rotation.x = -Math.PI / 2;
    offFloor.position.set(0, 0.01, -12);
    offFloor.receiveShadow = true;
    scene.add(offFloor);
    const offCeil = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), matCeiling);
    offCeil.rotation.x = Math.PI / 2;
    offCeil.position.set(0, 4.0, -12);
    scene.add(offCeil);

    // Perimeter walls (west at X=-6 cleanly clears stairwell right wall X=-6.2!)
    addWall(-6, 0, -12, 0.35, 4.0, 12.2, matWallOff, true);
    addWall(6, 0, -12, 0.35, 4.0, 12.2, matWallOff, true);
    addWall(0, 0, -18, 12.2, 4.0, 0.4, matWallOff, true);

    // Mahogany executive desk
    addWall(0, 0, -13.5, 3.2, 0.86, 1.35, matDarkWood, true, false);
    // Tall Bookshelf
    addWall(-4.9, 0, -14.8, 1.2, 2.9, 3.4, matDarkWood, true, false);

    // Faded 1998 Carter Family portrait on north wall
    const portrait = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.45, 0.08),
      new THREE.MeshStandardMaterial({ map: textures.portrait, roughness: 0.72 })
    );
    portrait.position.set(0, 2.15, -17.75);
    scene.add(portrait);

    // Interactive Wall Safe (Keypad Lock: Code 0419 -> grants Basement Key + Confession!)
    const safeGroup = new THREE.Group();
    safeGroup.position.set(3.8, 1.25, -17.3);
    const safeBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.85), matIron);
    const safePad = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.36, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x2c3f3d, emissive: 0x16423d, emissiveIntensity: 0.75, roughness: 0.3 })
    );
    safePad.position.set(0.28, 0.08, 0.44);
    const safeWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), matBrass);
    safeWheel.rotation.x = Math.PI / 2;
    safeWheel.position.set(-0.18, 0, 0.45);
    safeGroup.add(safeBody, safePad, safeWheel);
    scene.add(safeGroup);
    addCollider(3.15, 4.45, -17.8, -16.8, 0, 2.0);
    const safeHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
    safeHit.position.set(3.8, 1.25, -17.15);
    safeHit.userData.interact = { type: "safe", label: "Director's Wall Safe (Code)" };
    scene.add(safeHit);
    interactables.push(safeHit);

    // Collectibles on Director's desk & side cabinet (Archive Key!)
    addPickupDocument("doc_project_memo", -0.5, 0.88, -13.5, 0.18);
    addPickupTape("tape_director", 0.7, 0.92, -13.4, -0.2);
    addWall(-4.2, 0, -9.5, 0.9, 0.82, 0.9, matDarkWood, true);
    addPickupItem("key_archive", -4.2, 0.92, -9.5, 0x9aa6b2, "key");
    addPickupItem("battery", 4.6, 0.15, -8.5, 0xd49b2f, "battery");
    addCeilingLight(0, 4.0, -12.5, 0xffaa60, 0.95, 12, false, false);

    // ══════════════════════════════════════════════════════════════
    // ZONE 7: UNDERGROUND BASEMENT + STAIRWELL (Y: 0 -> -3.8)
    // ══════════════════════════════════════════════════════════════
    // Sloped concrete ramp from Z=-6 (Y=0) to Z=-16 (Y=-3.8) along X:[-9.2, -6.2]
    const rampLen = Math.hypot(10, 3.8);
    const rampSlope = Math.atan2(3.8, 10);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, rampLen), matConcrete);
    ramp.position.set(-7.7, -1.9 - 0.12, -11);
    ramp.rotation.x = -rampSlope;
    ramp.receiveShadow = true;
    scene.add(ramp);

    // Stairwell walls & sloped ceiling
    addWall(-9.3, -4.0, -11, 0.35, 8.0, 10.4, matConcrete, true);
    addWall(-6.15, -4.0, -11, 0.28, 8.0, 10.4, matConcrete, true);
    const stairCeil = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, rampLen), matCeiling);
    stairCeil.position.set(-7.7, 1.55, -11);
    stairCeil.rotation.x = -rampSlope;
    scene.add(stairCeil);

    // Visual stair treads along ramp for tactile depth
    for (let i = 0; i < 16; i++) {
      const f = i / 16;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 0.62), matConcrete);
      step.position.set(-7.7, -0.12 - f * 3.8, -6.3 - f * 9.6);
      scene.add(step);
    }

    // Main Basement Hall (X:-18..6, Z:-30..-16, Y:-3.8..0.0)
    const BY = -3.8;
    const baseFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), matConcrete);
    baseFloor.rotation.x = -Math.PI / 2;
    baseFloor.position.set(-6, BY + 0.01, -23);
    baseFloor.receiveShadow = true;
    scene.add(baseFloor);
    const baseCeil = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), matCeiling);
    baseCeil.rotation.x = Math.PI / 2;
    baseCeil.position.set(-6, -0.18, -23);
    scene.add(baseCeil);

    // Basement outer walls
    addWall(-18, BY, -23, 0.4, 3.8, 14.2, matConcrete, true);
    addWall(6, BY, -23, 0.4, 3.8, 14.2, matConcrete, true);
    // South wall of basement with stairwell opening X:[-9.2, -6.2]
    addWall(-13.6, BY, -16, 8.8, 3.8, 0.4, matConcrete, true);
    addWall(-0.1, BY, -16, 12.2, 3.8, 0.4, matConcrete, true);
    // North wall of basement with Lab steel door gap X:[-7.2, -4.8] (center -6.0, w=2.4)
    addWall(-12.6, BY, -30, 10.8, 3.8, 0.4, matConcrete, true);
    addWall(0.6, BY, -30, 11.2, 3.8, 0.4, matConcrete, true);
    addWall(-6.0, BY + 2.7, -30, 2.6, 1.1, 0.4, matConcrete, false);

    // Heavy Secret Laboratory Steel Door (unlocked by Fuse Box power!)
    const labDoor = addDoor("lab", -6.0, BY, -30, 2.2, 2.7, "z", matDoorSteel, null, "Secret Laboratory (Powered Lock)", Math.PI * 0.56);
    labDoor.unlocked = false;
    labDoor.requiresPower = true;

    // Support pillars & rusted overhead pipes
    [[-12, -23], [0, -23]].forEach(function (p) {
      addWall(p[0], BY, p[1], 0.85, 3.7, 0.85, matConcrete, true);
    });
    const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 22, 10), matMetalRust);
    pipe1.rotation.z = Math.PI / 2;
    pipe1.position.set(-6, -0.55, -20.5);
    scene.add(pipe1);
    const pipe2 = pipe1.clone(); pipe2.position.z = -25.8; scene.add(pipe2);

    // Glossy damp water puddles
    [[-5, -21], [-12, -26], [1, -24]].forEach(function (p) {
      const pud = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16), matPuddle);
      pud.rotation.x = -Math.PI / 2;
      pud.position.set(p[0], BY + 0.025, p[1]);
      scene.add(pud);
    });

    // Storage crates in west corner (holds Fuse III!)
    addWall(-16.2, BY, -27.5, 1.5, 1.15, 1.5, matDarkWood, true);
    addWall(-16.0, BY, -25.6, 1.2, 0.85, 1.2, matDarkWood, true);
    addPickupItem("fuse_3", -16.2, BY + 1.24, -27.5, 0xd9d2c0, "fuse");
    addPickupDocument("doc_maintenance", 4.6, BY + 1.12, -21.2, 1.2);
    addWall(4.8, BY, -21.2, 0.9, 1.05, 1.1, matMetalRust, true);
    addPickupItem("battery", -11.8, BY + 0.15, -19.2, 0xd49b2f, "battery");

    // Interactive Fuse Box Breaker Panel (East Wall X=5.55, Z=-23.5)
    const fbGroup = new THREE.Group();
    fbGroup.position.set(5.55, BY + 1.55, -23.5);
    const fbBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 1.15), matIron);
    fbGroup.add(fbBox);
    fuseSlotMeshes = [];
    for (let i = 0; i < 3; i++) {
      const ind = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.12, 0.18),
        new THREE.MeshBasicMaterial({ color: 0x8a1c1c })
      );
      ind.position.set(-0.24, 0.3, -0.3 + i * 0.3);
      fbGroup.add(ind);
      fuseSlotMeshes.push(ind);
    }
    fuseBoxLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), matBrass);
    fuseBoxLever.position.set(-0.26, -0.18, 0);
    fuseBoxLever.rotation.z = 0.55;
    fbGroup.add(fuseBoxLever);
    scene.add(fbGroup);

    const fbHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
    fbHit.position.set(5.3, BY + 1.5, -23.5);
    fbHit.userData.interact = { type: "fusebox", label: "Breaker Fuse Box (0/3)" };
    scene.add(fbHit);
    interactables.push(fbHit);

    // Emergency crimson-amber basement bulbs
    addCeilingLight(-7.7, -0.45, -18.5, 0xff7548, 0.85, 12, true, false);
    addCeilingLight(2.0, -0.45, -23.5, 0xffaa55, 0.9, 13, false, false);
    addCeilingLight(-13.5, -0.45, -25.8, 0xc93b3b, 0.75, 12, true, false);

    // ══════════════════════════════════════════════════════════════
    // ZONE 8: SECRET LABORATORY (X:-15..3, Z:-46..-30, Y:-3.8..-0.2)
    // ══════════════════════════════════════════════════════════════
    const labFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), matLabTile);
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.position.set(-6, BY + 0.01, -38);
    labFloor.receiveShadow = true;
    scene.add(labFloor);
    const labCeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), matCeiling);
    labCeil.rotation.x = Math.PI / 2;
    labCeil.position.set(-6, -0.18, -38);
    scene.add(labCeil);

    addWall(-15, BY, -38, 0.4, 3.8, 16.2, matConcrete, true);
    addWall(3, BY, -38, 0.4, 3.8, 16.2, matConcrete, true);
    addWall(-6, BY, -46, 18.2, 3.8, 0.4, matConcrete, true);

    // Observation Glass Wall across Z=-39.5 (separates containment tanks visually!)
    addWall(-13.2, BY, -39.5, 3.6, 3.8, 0.25, matConcrete, true);
    addWall(1.2, BY, -39.5, 3.6, 3.8, 0.25, matConcrete, true);
    addWall(-6, BY, -39.5, 10.8, 0.95, 0.25, matConcrete, true);
    addWall(-6, BY + 3.0, -39.5, 10.8, 0.8, 0.25, matConcrete, false);
    const obsGlass = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.05, 0.08), matGlass);
    obsGlass.position.set(-6, BY + 1.98, -39.5);
    scene.add(obsGlass);
    addCollider(-11.4, -0.6, -39.75, -39.25, BY, BY + 3.8);

    // Three tall containment tanks behind the glass (00, 01, 04)
    [-9.6, -6.0, -2.4].forEach(function (tx, idx) {
      const tank = new THREE.Group();
      tank.position.set(tx, BY, -42.8);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.45, 18), matIron);
      base.position.y = 0.225;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.95, 0.4, 18), matIron);
      cap.position.y = 3.15;
      const glassCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 2.6, 18), matGlass);
      glassCyl.position.y = 1.75;
      const fluidColor = idx === 1 ? 0x6c1d22 : 0x1a5a52;
      const fluidMat = new THREE.MeshStandardMaterial({
        color: fluidColor,
        emissive: fluidColor,
        emissiveIntensity: idx === 1 ? 0.55 : 0.4,
        transparent: true,
        opacity: idx === 2 ? 0.14 : 0.52,
        roughness: 0.2
      });
      const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, idx === 2 ? 0.8 : 2.35, 16), fluidMat);
      fluid.position.y = idx === 2 ? 0.85 : 1.65;
      labTankFluids.push({ mat: fluidMat, base: fluidMat.emissiveIntensity });
      tank.add(base, cap, glassCyl, fluid);
      scene.add(tank);
    });

    // Surgical Exam Table in center of Lab (holds final Subject 04 Revelation!)
    addWall(-6.0, BY, -35.2, 2.4, 0.88, 1.05, matIron, true);
    const examTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.15), matLabTile);
    examTop.position.set(-6.0, BY + 0.9, -35.2);
    scene.add(examTop);
    const stainDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.4),
      new THREE.MeshBasicMaterial({ map: textures.stain, transparent: true, opacity: 0.75, depthWrite: false })
    );
    stainDecal.rotation.x = -Math.PI / 2;
    stainDecal.position.set(-6.0, BY + 0.025, -35.2);
    scene.add(stainDecal);

    // Monitoring Console with CRT Waveform Screen
    addWall(-11.8, BY, -35.5, 1.1, 1.0, 2.6, matIron, true);
    const crt = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.55, 0.8),
      new THREE.MeshStandardMaterial({ map: textures.monitor, emissive: 0x164c3e, emissiveIntensity: 0.85, roughness: 0.28 })
    );
    crt.position.set(-11.75, BY + 1.32, -35.5);
    crt.rotation.y = Math.PI / 2;
    scene.add(crt);

    // Final Documents & Tape
    addPickupDocument("doc_subject04", -6.0, BY + 0.96, -35.2, 0.08);
    addPickupTape("tape_final", -11.6, BY + 1.08, -34.6, 0.5);
    addPickupItem("battery", 1.2, BY + 0.16, -33.0, 0xd49b2f, "battery");

    // Emergency Exit Door (East Lab wall X=2.72, Z=-34.5) — unlocks after power + Subject 04!
    const exitFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 2.05), matDoorSteel);
    exitFrame.position.set(2.72, BY + 1.375, -34.5);
    scene.add(exitFrame);
    const exitSignMat = new THREE.MeshBasicMaterial({ color: 0xb02626 });
    const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.9), exitSignMat);
    exitSign.position.set(2.68, BY + 3.05, -34.5);
    scene.add(exitSign);
    const exitGlow = new THREE.PointLight(0xb02626, 0.8, 7.5, 2);
    exitGlow.position.set(1.8, BY + 2.8, -34.5);
    scene.add(exitGlow);
    const exitHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 2.2), new THREE.MeshBasicMaterial({ visible: false }));
    exitHit.position.set(2.35, BY + 1.3, -34.5);
    exitHit.userData.interact = { type: "exit", label: "Emergency Exit (Locked)" };
    scene.add(exitHit);
    interactables.push(exitHit);

    // Lab fluorescent lights (dim until breaker power is restored!)
    addCeilingLight(-6.0, -0.35, -34.5, 0x6ce8cf, 0.22, 16, true, true);
    addCeilingLight(-6.0, -0.35, -42.5, 0x4dbca8, 0.2, 16, false, true);

    // ══════════════════════════════════════════════════════════════
    // ATMOSPHERIC DUST MOTES (Floating inside interior & foggy air)
    // ══════════════════════════════════════════════════════════════
    const dustCount = isSoftwareGl ? 140 : 280;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 44;
      dustPos[i * 3 + 1] = Math.random() * 6.5 - 3.2;
      dustPos[i * 3 + 2] = Math.random() * 88 - 44;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      map: textures.dust,
      size: 0.18,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      color: 0xc8d4d0
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // ══════════════════════════════════════════════════════════════
    // HELPER API FOR GAME LOOP
    // ══════════════════════════════════════════════════════════════
    function getFloorHeight(x, z) {
      if (x >= -9.35 && x <= -6.05 && z <= -6.0 && z >= -16.0) {
        const t = Math.max(0, Math.min(1, (-6.0 - z) / 10.0));
        return -3.8 * t;
      }
      if (z < -16.0) return -3.8;
      return 0.0;
    }

    function getZoneId(x, y, z) {
      if (y < -2.0 || z < -16.0) {
        return z < -30.0 ? "lab" : "basement";
      }
      if (z > 16.0) return "village";
      if (z > 10.0) return "entrance";
      if (z < -6.0) {
        if (x > 14.5) return "archive";
        return "office";
      }
      if (x < -9.0) return "bedrooms";
      if (x > 9.0) return "dining";
      return "reception";
    }

    function setExitUnlocked(on) {
      exitSignMat.color.setHex(on ? 0x39e6a8 : 0xb02626);
      exitGlow.color.setHex(on ? 0x39e6a8 : 0xb02626);
      exitHit.userData.interact.label = on
        ? "Emergency Exit — Escape Blackwood"
        : "Emergency Exit (Locked — Read Subject 04 File)";
    }

    function setPowerRestored(on) {
      if (fuseBoxLever) fuseBoxLever.rotation.z = on ? -0.55 : 0.55;
      fuseSlotMeshes.forEach(function (m) {
        m.material.color.setHex(on ? 0x39e6a8 : 0x8a1c1c);
      });
      labLights.forEach(function (l) {
        l.baseIntensity = on ? 1.55 : 0.22;
        l.light.intensity = l.baseIntensity;
      });
      if (doors.lab) {
        doors.lab.requiresPower = false;
        doors.lab.unlocked = true;
      }
    }

    function updateFuseIndicators(count) {
      fuseSlotMeshes.forEach(function (m, i) {
        m.material.color.setHex(i < count ? 0x39e6a8 : 0x8a1c1c);
      });
    }

    function update(dt, elapsed, tension, chairScare) {
      // Animate swinging doors smoothly
      Object.keys(doors).forEach(function (key) {
        const d = doors[key];
        const target = d.open ? 1 : 0;
        d.openProgress += (target - d.openProgress) * Math.min(1, dt * 4.5);
        d.pivot.rotation.y = d.openProgress * d.targetAngle;
        d.collider.enabled = d.openProgress < 0.5;
      });

      // Flickering bulbs (accelerates when Watcher is near!)
      const stressMult = 1 + tension * 3.5;
      for (let i = 0; i < flickeringLights.length; i++) {
        const fl = flickeringLights[i];
        const wave = Math.sin(elapsed * 4.5 * fl.rate * stressMult + fl.phase)
          * Math.sin(elapsed * 13.7 + fl.phase * 2.1);
        const dim = wave > 0.72 - tension * 0.28 ? 0.16 : 1.0;
        fl.light.intensity = fl.baseIntensity * dim;
      }

      // Gently drift dust motes
      dustPoints.position.y = Math.sin(elapsed * 0.25) * 0.22;

      // Subtle fluid pulse in lab containment tanks
      for (let i = 0; i < labTankFluids.length; i++) {
        labTankFluids[i].mat.emissiveIntensity =
          labTankFluids[i].base + Math.sin(elapsed * 2.2 + i) * 0.12;
      }

      // Rocking chair horror event in Children's Bedrooms
      if (rockingChair && chairScare > 0) {
        rockingChair.rotation.x = Math.sin(elapsed * 5.2) * 0.22 * chairScare;
      }
    }

    function resetDoors() {
      Object.keys(doors).forEach(function (key) {
        const d = doors[key];
        d.open = false;
        d.openProgress = 0;
        d.pivot.rotation.y = 0;
        d.collider.enabled = true;
      });
    }

    return {
      colliders,
      interactables,
      doors,
      getFloorHeight,
      getZoneId,
      setPowerRestored,
      setExitUnlocked,
      updateFuseIndicators,
      update,
      resetDoors
    };
  }

  return { build };
})();
