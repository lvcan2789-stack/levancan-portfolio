/**
 * Interactive 3D WebGL Camera Lens & Kamon 5-Discipline Selector (Three.js)
 */
(function () {
  let renderer = null;
  let scene = null;
  let camera = null;
  let rootGroup = null;
  let outerDialGroup = null;
  let innerDialGroup = null;
  let apertureGroup = null;
  let ringMeshes = [];
  let sealGroup = null;
  let echoRings = [];
  let labelEls = {};
  let rafId = null;
  let resizeObserver = null;

  let currentActive = "all";
  let hoveredTrack = null;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let curTiltX = 0;
  let curTiltY = 0;
  let onSelectCb = null;

  const NODE_LAYOUT = [
    { id: "animation", angle: -Math.PI / 2 },
    { id: "vfx", angle: -Math.PI / 2 + (Math.PI * 2) / 5 },
    { id: "ai", angle: -Math.PI / 2 + (Math.PI * 4) / 5 },
    { id: "3d", angle: -Math.PI / 2 + (Math.PI * 6) / 5 },
    { id: "storyboard", angle: -Math.PI / 2 + (Math.PI * 8) / 5 }
  ];

  function createSealTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#D93829";
    ctx.beginPath();
    ctx.arc(256, 256, 252, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Hanko rings
    [238, 206, 178, 146].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 0 ? "#F5F2EB" : "rgba(245, 242, 235, 0.58)";
      ctx.lineWidth = idx === 0 ? 10 : 4;
      ctx.stroke();
    });

    ctx.fillStyle = "#F5F2EB";
    ctx.font = '400 185px "Yuji Syuku", "Shippori Mincho", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("完", 256, 266);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function spawnEcho(x, y, z, isCenter) {
    if (!scene || !rootGroup || !window.THREE) return;
    const geo = new THREE.TorusGeometry(isCenter ? 0.62 : 0.96, 0.02, 12, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: isCenter ? 0xd93829 : 0xffffff,
      transparent: true,
      opacity: 0.85
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    rootGroup.add(mesh);
    echoRings.push({ mesh, life: 0 });
  }

  function destroy() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (renderer) {
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer = null;
    }
    ringMeshes = [];
    echoRings = [];
    labelEls = {};
  }

  function mount(stageEl, options) {
    destroy();
    if (!stageEl || !window.THREE) return false;

    const THREE = window.THREE;
    currentActive = options.activeTrack || "all";
    onSelectCb = options.onSelect;
    const tracks = options.tracks || [];
    const lang = options.lang || "vi";

    let w = stageEl.clientWidth || 540;
    let h = stageEl.clientHeight || 390;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (_) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    stageEl.innerHTML = "";
    stageEl.appendChild(renderer.domElement);

    // Crisp 3D-projected HTML label overlay
    const labelLayer = document.createElement("div");
    labelLayer.className = "kamon-3d-labels";
    stageEl.appendChild(labelLayer);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 50);
    camera.position.set(0, 0, 8.6);

    // Studio Lighting for Metallic 80s Lens Barrel
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.2);
    keyLight.position.set(4.5, 5.5, 6.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ec5ff, 1.35);
    rimLight.position.set(-5.5, -3.5, 4);
    scene.add(rimLight);

    const redGlowLight = new THREE.PointLight(0xd93829, 1.8, 9);
    redGlowLight.position.set(0, 0, 2.2);
    scene.add(redGlowLight);

    rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Anodized Matte-Black Camera Lens Barrel
    const barrelGeo = new THREE.CylinderGeometry(2.65, 2.82, 0.75, 64, 1, true);
    const barrelMat = new THREE.MeshStandardMaterial({
      color: 0x161619,
      metalness: 0.75,
      roughness: 0.36,
      side: THREE.DoubleSide
    });
    const barrel = new THREE.Mesh(barrelGeo, barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.35;
    rootGroup.add(barrel);

    // Back dark glass optic plate
    const glassGeo = new THREE.CircleGeometry(2.58, 64);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x090b0f,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.06
    });
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.z = -0.18;
    rootGroup.add(glass);

    // 2. Outer Rotating Focus Ring + 24 Chrome Ticks
    outerDialGroup = new THREE.Group();
    rootGroup.add(outerDialGroup);

    const outerBezel = new THREE.Mesh(
      new THREE.TorusGeometry(2.62, 0.06, 18, 84),
      new THREE.MeshStandardMaterial({ color: 0x3b3b42, metalness: 0.88, roughness: 0.25 })
    );
    outerBezel.position.z = 0.04;
    outerDialGroup.add(outerBezel);

    const tickMat = new THREE.MeshStandardMaterial({ color: 0xe6e6eb, metalness: 0.85, roughness: 0.22 });
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(isMajor ? 0.04 : 0.02, isMajor ? 0.22 : 0.12, 0.05), tickMat);
      const rad = 2.46;
      tick.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.06);
      tick.rotation.z = ang + Math.PI / 2;
      outerDialGroup.add(tick);
    }

    // 3. Inner Counter-Rotating Aperture Ring
    innerDialGroup = new THREE.Group();
    rootGroup.add(innerDialGroup);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.22, 0.025, 14, 72),
      new THREE.MeshStandardMaterial({ color: 0xa0a0aa, metalness: 0.8, roughness: 0.3 })
    );
    innerRing.position.z = 0.08;
    innerDialGroup.add(innerRing);

    // 4. Subtle 6-Blade Aperture Diaphragm in background
    apertureGroup = new THREE.Group();
    apertureGroup.position.z = -0.08;
    rootGroup.add(apertureGroup);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c22,
      metalness: 0.65,
      roughness: 0.45,
      transparent: true,
      opacity: 0.65
    });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.35, 3, 1, 0, Math.PI / 2.2), bladeMat);
      blade.rotation.z = ang;
      apertureGroup.add(blade);
    }

    // 5. Five Floating 3D Kamon Discipline Rings
    const ringRadius = 1.18;
    const hitGeo = new THREE.CircleGeometry(0.92, 36);
    const torusGeo = new THREE.TorusGeometry(0.92, 0.024, 14, 56);

    NODE_LAYOUT.forEach((node) => {
      const x = Math.cos(node.angle) * ringRadius;
      const y = Math.sin(node.angle) * ringRadius;
      const z = 0.34;

      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(x, y, z);
      rootGroup.add(nodeGroup);

      const torusMat = new THREE.MeshStandardMaterial({
        color: 0xd4d4dc,
        emissive: 0x000000,
        metalness: 0.8,
        roughness: 0.25
      });
      const torus = new THREE.Mesh(torusGeo, torusMat);
      nodeGroup.add(torus);

      const discMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.04,
        depthWrite: false
      });
      const disc = new THREE.Mesh(hitGeo, discMat);
      disc.userData.trackId = node.id;
      nodeGroup.add(disc);

      ringMeshes.push({
        id: node.id,
        group: nodeGroup,
        torusMat,
        discMat,
        hitMesh: disc,
        baseX: x,
        baseY: y,
        baseZ: z,
        angle: node.angle
      });

      // Label button in overlay
      const tr = tracks.find((t) => t.id === node.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "kamon-3d-label";
      btn.dataset.kamonTrack = node.id;
      btn.textContent = tr ? tr.shortLabel[lang] : node.id;
      btn.addEventListener("click", () => {
        if (onSelectCb) onSelectCb(node.id);
      });
      labelLayer.appendChild(btn);
      labelEls[node.id] = { el: btn, x: x * 1.18, y: y * 1.18, z: z + 0.1 };
    });

    // 6. Central Raised 3D Vermilion Hanko Seal ("完")
    sealGroup = new THREE.Group();
    sealGroup.position.set(0, 0, 0.56);
    rootGroup.add(sealGroup);

    const sealRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.59, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: 0xa82217, metalness: 0.55, roughness: 0.35 })
    );
    sealRim.rotation.x = Math.PI / 2;
    sealGroup.add(sealRim);

    const sealFaceMat = new THREE.MeshStandardMaterial({
      map: createSealTexture(),
      roughness: 0.35,
      metalness: 0.12,
      emissive: 0x3b0905,
      emissiveIntensity: 0.4
    });
    const sealFace = new THREE.Mesh(new THREE.CircleGeometry(0.55, 48), sealFaceMat);
    sealFace.position.z = 0.075;
    sealFace.userData.trackId = "all";
    sealGroup.add(sealFace);

    // Raycaster & Mouse Parallax
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitTargets = [...ringMeshes.map((r) => r.hitMesh), sealFace];

    function updatePointer(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);
      targetTiltY = nx * 0.24;
      targetTiltX = -ny * 0.18;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      const hitId = hits.length ? hits[0].object.userData.trackId : null;
      hoveredTrack = hitId;
      renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
    }

    renderer.domElement.addEventListener("pointermove", updatePointer);
    renderer.domElement.addEventListener("pointerleave", () => {
      hoveredTrack = null;
      targetTiltX = 0;
      targetTiltY = 0;
    });
    renderer.domElement.addEventListener("click", (e) => {
      updatePointer(e);
      if (hoveredTrack && onSelectCb) {
        onSelectCb(hoveredTrack);
      }
    });

    // Responsive ResizeObserver
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(240, Math.floor(entry.contentRect.width));
        const nh = Math.max(240, Math.floor(entry.contentRect.height));
        if (renderer && camera) {
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        }
      }
    });
    resizeObserver.observe(stageEl);

    // Animation Loop
    const tempVec = new THREE.Vector3();
    let t = 0;

    function animate() {
      rafId = requestAnimationFrame(animate);
      t += 0.016;

      curTiltX += (targetTiltX - curTiltX) * 0.08;
      curTiltY += (targetTiltY - curTiltY) * 0.08;

      rootGroup.rotation.x = curTiltX + Math.sin(t * 0.7) * 0.025;
      rootGroup.rotation.y = curTiltY + Math.cos(t * 0.55) * 0.03;

      outerDialGroup.rotation.z += 0.0018;
      innerDialGroup.rotation.z -= 0.0024;
      apertureGroup.rotation.z += 0.0008;

      // Update 5 Kamon rings (3D hover & active lift)
      ringMeshes.forEach((item, idx) => {
        const isActive = currentActive === item.id;
        const isHover = hoveredTrack === item.id;
        const targetZ = item.baseZ + (isActive ? 0.24 : isHover ? 0.14 : Math.sin(t * 1.4 + idx) * 0.025);
        const targetScale = isActive ? 1.09 : isHover ? 1.05 : 1;

        item.group.position.z += (targetZ - item.group.position.z) * 0.12;
        item.group.scale.x += (targetScale - item.group.scale.x) * 0.12;
        item.group.scale.y = item.group.scale.x;

        item.torusMat.emissive.setHex(isActive ? 0xd93829 : isHover ? 0x666670 : 0x000000);
        item.torusMat.emissiveIntensity = isActive ? 0.75 : isHover ? 0.5 : 0;
        item.discMat.opacity += ((isActive ? 0.18 : isHover ? 0.1 : 0.035) - item.discMat.opacity) * 0.12;
      });

      // Central Seal pulse
      const sealTargetScale = currentActive === "all" ? 1.08 : hoveredTrack === "all" ? 1.05 : 1;
      sealGroup.scale.x += (sealTargetScale - sealGroup.scale.x) * 0.12;
      sealGroup.scale.y = sealGroup.scale.x;

      // Expanding 3D Echo Rings
      for (let i = echoRings.length - 1; i >= 0; i--) {
        const er = echoRings[i];
        er.life += 0.032;
        const s = 1 + er.life * 0.55;
        er.mesh.scale.set(s, s, 1);
        er.mesh.material.opacity = Math.max(0, 0.85 * (1 - er.life));
        if (er.life >= 1) {
          rootGroup.remove(er.mesh);
          er.mesh.geometry.dispose();
          er.mesh.material.dispose();
          echoRings.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

      // Project 3D label positions onto 2D overlay
      const cw = stageEl.clientWidth;
      const ch = stageEl.clientHeight;
      NODE_LAYOUT.forEach((node) => {
        const info = labelEls[node.id];
        if (!info) return;
        tempVec.set(info.x, info.y, info.z);
        rootGroup.localToWorld(tempVec);
        tempVec.project(camera);
        const px = (tempVec.x * 0.5 + 0.5) * cw;
        const py = (-tempVec.y * 0.5 + 0.5) * ch;
        info.el.style.left = `${px}px`;
        info.el.style.top = `${py}px`;
        info.el.classList.toggle("active", currentActive === node.id);
      });
    }

    animate();
    return true;
  }

  function setActive(trackId) {
    currentActive = trackId;
    if (trackId === "all") {
      spawnEcho(0, 0, 0.62, true);
      targetTiltX = 0;
      targetTiltY = 0;
    } else {
      const found = ringMeshes.find((r) => r.id === trackId);
      if (found) {
        spawnEcho(found.baseX, found.baseY, found.baseZ + 0.2, false);
        targetTiltY = found.baseX * 0.14;
        targetTiltX = -found.baseY * 0.12;
      }
    }
  }

  function updateLabels(tracks, lang) {
    Object.keys(labelEls).forEach((id) => {
      const tr = tracks.find((t) => t.id === id);
      if (tr) labelEls[id].el.textContent = tr.shortLabel[lang];
    });
  }

  window.Kamon3D = {
    mount,
    setActive,
    updateLabels,
    destroy
  };
})();
