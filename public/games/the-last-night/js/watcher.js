/**
 * THE LAST NIGHT — THE WATCHER (Humanoid Shadow Entity & AI)
 * Observes, stalks, chases, and retreats from focused direct flashlight beam.
 */
window.TLN_WATCHER = (function () {
  function create(scene) {
    const group = new THREE.Group();
    group.visible = false;

    const shadowMat = new THREE.MeshStandardMaterial({
      color: 0x060608,
      roughness: 0.95,
      metalness: 0.1,
      transparent: true,
      opacity: 0.96
    });
    const wispMat = new THREE.MeshBasicMaterial({
      color: 0x0b0a10,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe4d6 });

    // Gaunt elongated torso & ribbed shroud
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 1.55, 10), shadowMat);
    torso.position.y = 1.68;
    group.add(torso);

    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.54, 2.0, 9, 1, true), wispMat);
    cloak.position.y = 1.08;
    group.add(cloak);

    // Tall hunched shoulders
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.24), shadowMat);
    shoulder.position.y = 2.38;
    group.add(shoulder);

    // Elongated skull/head with pinpoint glowing eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), shadowMat);
    head.scale.set(0.84, 1.28, 0.92);
    head.position.set(0, 2.68, 0.08);
    group.add(head);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
    eyeL.position.set(-0.072, 2.71, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.072;
    group.add(eyeL, eyeR);

    // Long slender arms dangling low
    const armGeo = new THREE.CylinderGeometry(0.045, 0.032, 1.38, 7);
    const armL = new THREE.Group();
    armL.position.set(-0.38, 2.34, 0.04);
    const armLMesh = new THREE.Mesh(armGeo, shadowMat);
    armLMesh.position.y = -0.66;
    armL.add(armLMesh);
    const armR = new THREE.Group();
    armR.position.set(0.38, 2.34, 0.04);
    const armRMesh = new THREE.Mesh(armGeo, shadowMat);
    armRMesh.position.y = -0.66;
    armR.add(armRMesh);
    group.add(armL, armR);

    // Subtle cold shadow aura light
    const aura = new THREE.PointLight(0x7c1f24, 0.65, 6.5, 2);
    aura.position.set(0, 2.4, 0.4);
    group.add(aura);

    scene.add(group);

    let state = "dormant"; // dormant | observing | stalking | chasing | retreating
    let stateTimer = 0;
    let exposure = 0;
    let stepTimer = 0;
    let activePatrolFloor = "upper"; // upper | basement
    const patrolUpper = [
      new THREE.Vector3(-16, 0, -2.5),
      new THREE.Vector3(-12, 0, 4.0),
      new THREE.Vector3(0, 0, -1.5),
      new THREE.Vector3(16, 0, 4.0),
      new THREE.Vector3(16, 0, -2.5)
    ];
    const patrolBasement = [
      new THREE.Vector3(-14, -3.8, -24),
      new THREE.Vector3(-6, -3.8, -27.5),
      new THREE.Vector3(2.5, -3.8, -26.5),
      new THREE.Vector3(-2, -3.8, -19.5)
    ];
    let patrolIdx = 0;

    function appearAt(x, y, z, mode, duration) {
      group.position.set(x, y, z);
      group.visible = true;
      state = mode || "observing";
      stateTimer = duration || 4.5;
      exposure = 0;
    }

    function hide() {
      group.visible = false;
      state = "dormant";
      stateTimer = 0;
      exposure = 0;
    }

    function startHunting(floor) {
      activePatrolFloor = floor || "basement";
      const pts = activePatrolFloor === "basement" ? patrolBasement : patrolUpper;
      patrolIdx = 0;
      group.position.copy(pts[0]);
      group.visible = true;
      state = "stalking";
      stateTimer = 999;
      exposure = 0;
    }

    const _toPlayer = new THREE.Vector3();
    const _camForward = new THREE.Vector3();

    function update(dt, elapsed, playerPos, camera, flashlightOn, isEndingScene) {
      if (state === "dormant" || !group.visible) {
        return { tension: 0, caught: false, distance: 999 };
      }

      // Always face player eerily
      const dx = playerPos.x - group.position.x;
      const dz = playerPos.z - group.position.z;
      const dy = Math.abs(playerPos.y - group.position.y);
      const dist = Math.hypot(dx, dz);
      group.rotation.y = Math.atan2(dx, dz);

      // Sway & twitch animation
      group.position.y += Math.sin(elapsed * 2.1) * 0.002;
      head.rotation.z = Math.sin(elapsed * 1.4) * 0.09 + (state === "chasing" ? Math.sin(elapsed * 22) * 0.08 : 0);
      armL.rotation.x = Math.sin(elapsed * (state === "chasing" ? 8 : 2)) * 0.18;
      armR.rotation.x = -Math.sin(elapsed * (state === "chasing" ? 8 : 2)) * 0.18;
      eyeMat.color.setHex(state === "chasing" ? 0xff4038 : 0xffe0d0);
      aura.color.setHex(state === "chasing" ? 0xd42222 : 0x7c1f24);

      if (isEndingScene) {
        return { tension: 0.72, caught: false, distance: dist };
      }

      // Check if player shines flashlight directly on The Watcher
      let shiningOn = false;
      if (flashlightOn && dist < 14 && dy < 2.2) {
        camera.getWorldDirection(_camForward);
        _toPlayer.copy(group.position).add(new THREE.Vector3(0, 1.8, 0)).sub(camera.position).normalize();
        const dot = _camForward.dot(_toPlayer);
        if (dot > 0.88) shiningOn = true;
      }

      if (state === "observing") {
        stateTimer -= dt;
        if (shiningOn) exposure += dt * 1.4;
        if (stateTimer <= 0 || exposure > 1.2 || dist < 4.5) {
          hide();
        }
        return { tension: Math.max(0.25, Math.min(0.85, 1 - dist / 18)), caught: false, distance: dist };
      }

      if (state === "retreating") {
        stateTimer -= dt;
        // Drift away from player
        const nx = dist > 0.01 ? -dx / dist : 0;
        const nz = dist > 0.01 ? -dz / dist : 1;
        group.position.x += nx * dt * 4.4;
        group.position.z += nz * dt * 4.4;
        if (stateTimer <= 0) {
          state = "stalking";
          stateTimer = 999;
          exposure = 0;
        }
        return { tension: 0.35, caught: false, distance: dist };
      }

      // Floor separation check — Watcher stays on same level unless chasing nearby
      const sameFloor = dy < 2.2;
      if (shiningOn) {
        exposure += dt;
        if (exposure > 2.3) {
          state = "retreating";
          stateTimer = 4.2;
          exposure = 0;
          if (window.TLN_AUDIO) window.TLN_AUDIO.playWhisper();
          return { tension: 0.45, caught: false, distance: dist };
        }
      } else {
        exposure = Math.max(0, exposure - dt * 0.6);
      }

      if (state === "stalking") {
        const pts = activePatrolFloor === "basement" ? patrolBasement : patrolUpper;
        const target = pts[patrolIdx];
        const tx = target.x - group.position.x;
        const tz = target.z - group.position.z;
        const td = Math.hypot(tx, tz);
        if (td < 1.2) {
          patrolIdx = (patrolIdx + 1) % pts.length;
        } else {
          const sp = 1.65;
          group.position.x += (tx / td) * sp * dt;
          group.position.z += (tz / td) * sp * dt;
          group.position.y = target.y;
        }

        if (sameFloor && dist < 10.5) {
          state = "chasing";
          if (window.TLN_AUDIO) window.TLN_AUDIO.playSting(false);
        }
      } else if (state === "chasing") {
        if (!sameFloor || dist > 18) {
          state = "stalking";
        } else {
          const sp = shiningOn ? 1.55 : 2.95;
          if (dist > 0.2) {
            group.position.x += (dx / dist) * sp * dt;
            group.position.z += (dz / dist) * sp * dt;
          }
          stepTimer -= dt;
          if (stepTimer <= 0) {
            stepTimer = 0.42;
            if (window.TLN_AUDIO) window.TLN_AUDIO.playFootstep("basement", true);
          }
          if (dist < 1.25 && sameFloor) {
            return { tension: 1.0, caught: true, distance: dist };
          }
        }
      }

      const tension = sameFloor
        ? Math.max(0, Math.min(1, 1 - dist / 15))
        : Math.max(0, Math.min(0.28, 0.3 - dist / 30));
      return { tension, caught: false, distance: dist };
    }

    return {
      group,
      appearAt,
      hide,
      startHunting,
      update,
      getState: function () { return state; }
    };
  }

  return { create };
})();
