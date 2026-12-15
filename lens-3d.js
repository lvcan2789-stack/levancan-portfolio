/**
 * Interactive 3D Retro Objects & Kamon 5-Discipline Selector (Three.js)
 * Each discipline is represented by a distinct 80s Japanese retro 3D object.
 */
(function () {
  let renderer = null;
  let scene = null;
  let camera = null;
  let rootGroup = null;
  let outerDialGroup = null;
  let objectItems = [];
  let sealGroup = null;
  let echoRings = [];
  let sealSpringVel = 0;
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
    { id: "animation", angle: Math.PI / 2 },                       // Top
    { id: "vfx", angle: Math.PI / 2 - (Math.PI * 2) / 5 },         // Top-Right
    { id: "ai", angle: Math.PI / 2 - (Math.PI * 4) / 5 },          // Bottom-Right
    { id: "3d", angle: Math.PI / 2 - (Math.PI * 6) / 5 },          // Bottom-Left
    { id: "storyboard", angle: Math.PI / 2 - (Math.PI * 8) / 5 }   // Top-Left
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

  function buildRetroObject(id, THREE) {
    const g = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1b20, metalness: 0.55, roughness: 0.35 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf0ece1, metalness: 0.15, roughness: 0.4 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xc8c8d2, metalness: 0.85, roughness: 0.22 });
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xd93829,
      emissive: 0x3b0905,
      emissiveIntensity: 0.35,
      metalness: 0.35,
      roughness: 0.3
    });

    if (id === "animation") {
      // 80s Retro Clapperboard / Film Slate
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.1), darkMat);
      board.position.y = -0.08;
      g.add(board);

      const stripeA = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.11), creamMat);
      stripeA.position.set(0, 0.34, 0);
      stripeA.rotation.z = 0.14;
      g.add(stripeA);

      for (let i = -1; i <= 1; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.12), redMat);
        bar.position.set(i * 0.28, 0.34 + i * 0.04, 0);
        bar.rotation.z = 0.14;
        g.add(bar);
      }

      const line1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.11), silverMat);
      line1.position.set(0, 0.02, 0.01);
      const line2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.11), silverMat);
      line2.position.set(-0.08, -0.14, 0.01);
      g.add(line1, line2);
    } else if (id === "vfx") {
      // 80s Retro CRT Monitor / TV
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.74, 0.62), darkMat);
      g.add(body);

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.62, 0.06), silverMat);
      bezel.position.z = 0.31;
      g.add(bezel);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.08), redMat);
      screen.position.set(-0.04, 0, 0.32);
      g.add(screen);

      // Antennas
      const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), silverMat);
      antL.position.set(-0.16, 0.52, 0);
      antL.rotation.z = 0.42;
      const antR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), silverMat);
      antR.position.set(0.16, 0.52, 0);
      antR.rotation.z = -0.42;
      g.add(antL, antR);

      // Dials
      const dial1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), creamMat);
      dial1.rotation.x = Math.PI / 2;
      dial1.position.set(0.34, 0.14, 0.34);
      const dial2 = dial1.clone();
      dial2.position.set(0.34, -0.05, 0.34);
      g.add(dial1, dial2);
    } else if (id === "ai") {
      // 80s Cyber Neural Core (Octahedron + Orbiting Ring)
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), redMat);
      g.add(core);

      const cage = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.54, 0),
        new THREE.MeshBasicMaterial({ color: 0xf0ece1, wireframe: true, transparent: true, opacity: 0.75 })
      );
      g.add(cage);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.028, 12, 40), silverMat);
      ring.rotation.x = Math.PI / 3;
      g.add(ring);
    } else if (id === "3d") {
      // Classic 80s CAD Dual-Shell Wireframe + Solid Cube
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), redMat);
      g.add(inner);

      const outer = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.76, 0.76),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })
      );
      g.add(outer);

      const cornerGeo = new THREE.SphereGeometry(0.055, 10, 10);
      [-0.38, 0.38].forEach((cx) => {
        [-0.38, 0.38].forEach((cy) => {
          [-0.38, 0.38].forEach((cz) => {
            const dot = new THREE.Mesh(cornerGeo, creamMat);
            dot.position.set(cx, cy, cz);
            g.add(dot);
          });
        });
      });
    } else if (id === "storyboard") {
      // 80s Retro Storyboard Frame + Drafting Stylus
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.66, 0.08), creamMat);
      g.add(frame);

      const innerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.095), darkMat);
      g.add(innerPanel);

      const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 24), redMat);
      sun.rotation.x = Math.PI / 2;
      sun.position.set(0.16, 0.06, 0.01);
      g.add(sun);

      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.88, 12), silverMat);
      pen.position.set(-0.22, -0.06, 0.14);
      pen.rotation.z = -0.62;
      g.add(pen);
    }

    // Invisible spherical hit target for effortless clicking
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 16, 16),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.userData.trackId = id;
    g.add(hit);

    return { group: g, hitMesh: hit, redMat };
  }

  function spawnEcho(x, y, z, isCenter) {
    if (!scene || !rootGroup || !window.THREE) return;
    const geo = new THREE.TorusGeometry(isCenter ? 0.58 : 0.72, 0.022, 12, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: isCenter ? 0xd93829 : 0xffffff,
      transparent: true,
      opacity: 0.9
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
    objectItems = [];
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

    let w = stageEl.clientWidth || 560;
    let h = stageEl.clientHeight || 430;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (_) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    stageEl.innerHTML = "";
    stageEl.appendChild(renderer.domElement);

    const labelLayer = document.createElement("div");
    labelLayer.className = "kamon-3d-labels";
    stageEl.appendChild(labelLayer);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 50);
    camera.position.set(0, 0, 9.2);

    scene.add(new THREE.AmbientLight(0xffffff, 0.82));

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.3);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ec5ff, 1.45);
    rimLight.position.set(-6, -4, 5);
    scene.add(rimLight);

    const redGlow = new THREE.PointLight(0xd93829, 1.6, 10);
    redGlow.position.set(0, 0, 2.5);
    scene.add(redGlow);

    rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle Outer Rotating Retro Compass Dial
    outerDialGroup = new THREE.Group();
    outerDialGroup.position.z = -0.4;
    rootGroup.add(outerDialGroup);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.72, 0.015, 10, 84),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })
    );
    outerDialGroup.add(outerRing);

    const tickMat = new THREE.MeshBasicMaterial({ color: 0xd4d4dc, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.02, isMajor ? 0.18 : 0.09, 0.02), tickMat);
      tick.position.set(Math.cos(ang) * 2.6, Math.sin(ang) * 2.6, 0);
      tick.rotation.z = ang + Math.PI / 2;
      outerDialGroup.add(tick);
    }

    // 5 Retro 3D Objects in Radial Directions
    const orbitRadius = 1.92;
    NODE_LAYOUT.forEach((node, idx) => {
      const x = Math.cos(node.angle) * orbitRadius;
      const y = Math.sin(node.angle) * orbitRadius;
      const z = 0.2;

      const built = buildRetroObject(node.id, THREE);
      built.group.position.set(x, y, z);
      rootGroup.add(built.group);

      // Subtle connecting spoke line to center seal
      const spokeGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(x * 0.72, y * 0.72, 0.05)
      ]);
      const spoke = new THREE.Line(
        spokeGeo,
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16 })
      );
      rootGroup.add(spoke);

      objectItems.push({
        id: node.id,
        group: built.group,
        hitMesh: built.hitMesh,
        redMat: built.redMat,
        baseX: x,
        baseY: y,
        baseZ: z,
        phase: idx * 1.1,
        springPos: 0,
        springVel: 0
      });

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
      labelEls[node.id] = { el: btn, x, y: y - 0.62, z: z + 0.15 };
    });

    // Central Raised 3D Hanko Seal ("完")
    sealGroup = new THREE.Group();
    sealGroup.position.set(0, 0, 0.35);
    rootGroup.add(sealGroup);

    const sealRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.59, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: 0xa82217, metalness: 0.5, roughness: 0.35 })
    );
    sealRim.rotation.x = Math.PI / 2;
    sealGroup.add(sealRim);

    const sealFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 48),
      new THREE.MeshStandardMaterial({
        map: createSealTexture(),
        roughness: 0.35,
        metalness: 0.12,
        emissive: 0x3b0905,
        emissiveIntensity: 0.4
      })
    );
    sealFace.position.z = 0.075;
    sealFace.userData.trackId = "all";
    sealGroup.add(sealFace);

    // Raycaster & Mouse Parallax
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitTargets = [...objectItems.map((r) => r.hitMesh), sealFace];

    function updatePointer(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);
      targetTiltY = nx * 0.22;
      targetTiltX = -ny * 0.16;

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

    const tempVec = new THREE.Vector3();
    let t = 0;

    function animate() {
      rafId = requestAnimationFrame(animate);
      t += 0.016;

      curTiltX += (targetTiltX - curTiltX) * 0.08;
      curTiltY += (targetTiltY - curTiltY) * 0.08;

      rootGroup.rotation.x = curTiltX;
      rootGroup.rotation.y = curTiltY;
      outerDialGroup.rotation.z += 0.0012;

      objectItems.forEach((item) => {
        const isActive = currentActive === item.id;
        const isHover = hoveredTrack === item.id;

        const targetZ = item.baseZ + (isActive ? 0.55 : isHover ? 0.28 : Math.sin(t * 1.4 + item.phase) * 0.05);
        const targetScale = isActive ? 1.3 : isHover ? 1.16 : 1.04;

        // Damped spring physics for crisp elastic scale-up / scale-down bounce
        const force = (targetScale - item.group.scale.x) * 0.34;
        item.springVel = (item.springVel + force) * 0.84;
        const nextScale = Math.max(0.7, item.group.scale.x + item.springVel);

        item.group.position.z += (targetZ - item.group.position.z) * 0.16;
        item.group.scale.set(nextScale, nextScale, nextScale);

        // Gentle retro turntable spin on each individual 3D object
        item.group.rotation.y = Math.sin(t * 0.8 + item.phase) * 0.35 + (isActive ? t * 0.75 : 0);
        item.group.rotation.x = Math.cos(t * 0.6 + item.phase) * 0.15;

        item.redMat.emissiveIntensity = isActive ? 1.1 : isHover ? 0.68 : 0.3;
      });

      const sealScaleTarget = currentActive === "all" ? 1.14 : hoveredTrack === "all" ? 1.06 : 1;
      const sealForce = (sealScaleTarget - sealGroup.scale.x) * 0.34;
      sealSpringVel = (sealSpringVel + sealForce) * 0.84;
      const nextSealScale = Math.max(0.75, sealGroup.scale.x + sealSpringVel);
      sealGroup.scale.set(nextSealScale, nextSealScale, nextSealScale);

      for (let i = echoRings.length - 1; i >= 0; i--) {
        const er = echoRings[i];
        er.life += 0.058;
        const s = 1 + Math.pow(er.life, 0.72) * 0.95;
        er.mesh.scale.set(s, s, 1);
        er.mesh.material.opacity = Math.max(0, 0.95 * (1 - er.life));
        if (er.life >= 1) {
          rootGroup.remove(er.mesh);
          er.mesh.geometry.dispose();
          er.mesh.material.dispose();
          echoRings.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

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
      sealSpringVel = 0.24;
      spawnEcho(0, 0, 0.45, true);
      targetTiltX = 0;
      targetTiltY = 0;
    } else {
      const found = objectItems.find((r) => r.id === trackId);
      if (found) {
        found.springVel = 0.24;
        spawnEcho(found.baseX, found.baseY, found.baseZ + 0.25, false);
        targetTiltY = found.baseX * 0.1;
        targetTiltX = -found.baseY * 0.08;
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
