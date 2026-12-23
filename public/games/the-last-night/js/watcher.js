/**
 * THE LAST NIGHT — الليلة الأخيرة
 * تصميم الكيان المرعب الأصلي: «الظل»
 * طويل ونحيف · هيئة بشرية غير واضحة · حركة بطيئة وغير منتظمة · يبتعد عن الضوء المباشر
 */
window.TLN_WATCHER = (function () {
  function create(scene) {
    const group = new THREE.Group();
    group.visible = false;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x050507,
      roughness: 0.96,
      metalness: 0.08,
      transparent: true,
      opacity: 0.94
    });
    const shroudMat = new THREE.MeshBasicMaterial({
      color: 0x07080c,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x0b0e14,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // Elongated, emaciated humanoid torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.55, 10), bodyMat);
    torso.position.y = 1.65;
    group.add(torso);

    // Lower tapering shadow legs / tattered shroud
    const lowerCloak = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.6, 10, 1, true), bodyMat);
    lowerCloak.position.y = 0.85;
    group.add(lowerCloak);

    // Outer ghostly floating shroud layers
    const outerShroud = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.35, 10, 1, true), shroudMat);
    outerShroud.position.y = 1.25;
    group.add(outerShroud);

    const trailingMist = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.88, 2.4, 8, 1, true), mistMat);
    trailingMist.position.y = 1.2;
    group.add(trailingMist);

    // Narrow hunched shoulders
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.22), bodyMat);
    shoulder.position.set(0, 2.36, 0.02);
    group.add(shoulder);

    // Neck & indistinct elongated head (NO bright cartoon eyes)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.24, 8), bodyMat);
    neck.position.set(0, 2.52, 0.04);
    group.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), bodyMat);
    head.scale.set(0.8, 1.32, 0.88);
    head.position.set(0, 2.75, 0.09);
    group.add(head);

    // Very faint hollow eye recesses only readable up close in fog
    const hollowMat = new THREE.MeshBasicMaterial({ color: 0x1a1e24, transparent: true, opacity: 0.55 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), hollowMat);
    eyeL.position.set(-0.068, 2.77, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.068;
    group.add(eyeL, eyeR);

    // Long slender arms with elbow bend
    const upperArmGeo = new THREE.CylinderGeometry(0.042, 0.034, 0.72, 7);
    const lowerArmGeo = new THREE.CylinderGeometry(0.032, 0.02, 0.78, 7);

    function makeArm(side) {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * 0.35, 2.32, 0.02);
      const upper = new THREE.Mesh(upperArmGeo, bodyMat);
      upper.position.y = -0.34;
      shoulderPivot.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.68, 0.02);
      const lower = new THREE.Mesh(lowerArmGeo, bodyMat);
      lower.position.y = -0.38;
      elbow.rotation.x = -0.18;
      elbow.add(lower);
      shoulderPivot.add(elbow);
      return { shoulderPivot, elbow };
    }

    const armL = makeArm(-1);
    const armR = makeArm(1);
    group.add(armL.shoulderPivot, armR.shoulderPivot);

    // Subtle dark-cold silhouette rim light (kept very restrained so it melts into fog)
    const aura = new THREE.PointLight(0x2d3f4d, 0.45, 5.5, 2);
    aura.position.set(0, 2.3, 0.35);
    group.add(aura);

    scene.add(group);

    let state = "dormant"; // dormant | observing | stalking | chasing | retreating | fading
    let stateTimer = 0;
    let exposure = 0;
    let stepTimer = 0;
    let baseY = 0;
    let fadeVal = 1;
    let patrolIdx = 0;
    let patrolPoints = [];

    function appearAt(x, y, z, mode, duration) {
      group.position.set(x, y, z);
      baseY = y;
      group.visible = true;
      fadeVal = 1;
      bodyMat.opacity = 0.94;
      shroudMat.opacity = 0.42;
      mistMat.opacity = 0.28;
      state = mode || "observing";
      stateTimer = duration || 5.0;
      exposure = 0;
    }

    function hide() {
      group.visible = false;
      state = "dormant";
      stateTimer = 0;
      exposure = 0;
    }

    function startHunting(points, startY) {
      patrolPoints = points || [];
      patrolIdx = 0;
      if (patrolPoints.length === 0) return;
      const p = patrolPoints[0];
      baseY = startY !== undefined ? startY : p.y;
      group.position.set(p.x, baseY, p.z);
      group.visible = true;
      fadeVal = 1;
      bodyMat.opacity = 0.94;
      shroudMat.opacity = 0.42;
      mistMat.opacity = 0.28;
      state = "stalking";
      stateTimer = 999;
      exposure = 0;
    }

    const _toShadow = new THREE.Vector3();
    const _camForward = new THREE.Vector3();

    function update(dt, elapsed, playerPos, camera, flashlightOn, isEndingScene) {
      if (state === "dormant" || !group.visible) {
        return { tension: 0, caught: false, distance: 999, state: state };
      }

      const dx = playerPos.x - group.position.x;
      const dz = playerPos.z - group.position.z;
      const dy = Math.abs(playerPos.y - baseY);
      const dist = Math.hypot(dx, dz);
      group.rotation.y = Math.atan2(dx, dz);

      // Slow, irregular, unnatural twitching sway
      const jitter = Math.sin(elapsed * 11.7) * Math.sin(elapsed * 3.1) > 0.72 ? 0.14 : 0;
      group.position.y = baseY + Math.sin(elapsed * 1.45) * 0.04;
      head.rotation.z = Math.sin(elapsed * 0.95) * 0.12 + jitter * (state === "chasing" ? 1.8 : 0.7);
      head.rotation.x = Math.sin(elapsed * 0.7) * 0.06;
      armL.shoulderPivot.rotation.x = Math.sin(elapsed * (state === "chasing" ? 5.2 : 1.3)) * 0.22;
      armR.shoulderPivot.rotation.x = -Math.sin(elapsed * (state === "chasing" ? 5.2 : 1.3)) * 0.22;
      outerShroud.rotation.y = elapsed * 0.35;

      if (isEndingScene) {
        return { tension: 0.72, caught: false, distance: dist, state: state };
      }

      // Fade out when vanishing into light
      if (state === "fading") {
        fadeVal -= dt * 1.45;
        bodyMat.opacity = Math.max(0, fadeVal * 0.94);
        shroudMat.opacity = Math.max(0, fadeVal * 0.42);
        mistMat.opacity = Math.max(0, fadeVal * 0.28);
        if (fadeVal <= 0) hide();
        return { tension: Math.max(0, fadeVal * 0.45), caught: false, distance: dist, state: state };
      }

      // Direct flashlight beam detection
      let shiningOn = false;
      if (flashlightOn && dist < 17 && dy < 3.0) {
        camera.getWorldDirection(_camForward);
        _toShadow.set(group.position.x, baseY + 1.8, group.position.z).sub(camera.position).normalize();
        if (_camForward.dot(_toShadow) > 0.87) shiningOn = true;
      }

      if (state === "observing") {
        stateTimer -= dt;
        if (shiningOn) exposure += dt * 1.65;
        if (stateTimer <= 0 || exposure > 1.05 || dist < 6.5) {
          state = "fading";
          if (window.TLN_AUDIO) window.TLN_AUDIO.playWhisper(dx > 0 ? -0.45 : 0.45);
        }
        return { tension: Math.max(0.18, Math.min(0.75, 1 - dist / 24)), caught: false, distance: dist, state: state };
      }

      if (state === "retreating") {
        stateTimer -= dt;
        const nx = dist > 0.01 ? -dx / dist : 0;
        const nz = dist > 0.01 ? -dz / dist : 1;
        group.position.x += nx * dt * 3.8;
        group.position.z += nz * dt * 3.8;
        if (stateTimer <= 0) {
          state = "stalking";
          stateTimer = 999;
          exposure = 0;
        }
        return { tension: 0.3, caught: false, distance: dist, state: state };
      }

      const sameFloor = dy < 2.4;
      if (shiningOn) {
        exposure += dt;
        if (exposure > 2.2) {
          state = "retreating";
          stateTimer = 4.6;
          exposure = 0;
          if (window.TLN_AUDIO) window.TLN_AUDIO.playWhisper(0);
          return { tension: 0.4, caught: false, distance: dist, state: state };
        }
      } else {
        exposure = Math.max(0, exposure - dt * 0.5);
      }

      if (state === "stalking" && patrolPoints.length > 0) {
        const target = patrolPoints[patrolIdx];
        const tx = target.x - group.position.x;
        const tz = target.z - group.position.z;
        const td = Math.hypot(tx, tz);
        if (td < 1.2) {
          patrolIdx = (patrolIdx + 1) % patrolPoints.length;
        } else {
          const sp = 1.45;
          group.position.x += (tx / td) * sp * dt;
          group.position.z += (tz / td) * sp * dt;
        }
        if (sameFloor && dist < 11.5) {
          state = "chasing";
          if (window.TLN_AUDIO) window.TLN_AUDIO.playSting(false, dx > 0 ? -0.3 : 0.3);
        }
      } else if (state === "chasing") {
        if (!sameFloor || dist > 19) {
          state = "stalking";
        } else {
          const sp = shiningOn ? 1.25 : 2.65;
          if (dist > 0.2) {
            group.position.x += (dx / dist) * sp * dt;
            group.position.z += (dz / dist) * sp * dt;
          }
          stepTimer -= dt;
          if (stepTimer <= 0) {
            stepTimer = 0.52;
            if (window.TLN_AUDIO) window.TLN_AUDIO.playFootstep("lab", true);
          }
          if (dist < 1.3 && sameFloor) {
            return { tension: 1.0, caught: true, distance: dist, state: state };
          }
        }
      }

      const tension = sameFloor
        ? Math.max(0, Math.min(1, 1 - dist / 17))
        : Math.max(0, Math.min(0.24, 0.28 - dist / 35));
      return { tension, caught: false, distance: dist, state: state };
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
