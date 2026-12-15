/**
 * Interactive Portfolio Logic:
 * - 3-Language Switcher (VI / JP / EN)
 * - Kamon-style 5-Discipline Venn Diagram
 * - 5-Track Project Filter & Case Study Modal (with YouTube & Drive Embeds)
 * - 80s City Jazz BGM Integration
 */
(function () {
  window.I18N_REF = I18N;
  window.currentLang = localStorage.getItem("lvc_lang") || "vi";
  let activeTrack = "all";

  const kamonWrapEl = document.getElementById("kamonVennWrap");
  const trackTabsEl = document.getElementById("trackTabs");
  const trackCodeEl = document.getElementById("trackCode");
  const trackDescEl = document.getElementById("trackDesc");
  const trackToolsEl = document.getElementById("trackTools");
  const projectsGridEl = document.getElementById("projectsGrid");
  const pipelineStepsEl = document.getElementById("pipelineSteps");
  const timelineListEl = document.getElementById("timelineList");
  const ecosystemTreeEl = document.getElementById("ecosystemTree");

  const modalOverlay = document.getElementById("projectModal");
  const modalBody = document.getElementById("modalBody");
  const modalClose = document.getElementById("modalClose");
  const bgmToggle = document.getElementById("bgmToggle");

  function t(key) {
    return (I18N[window.currentLang] && I18N[window.currentLang][key]) || key;
  }

  function applyLanguage(lang) {
    window.currentLang = lang;
    localStorage.setItem("lvc_lang", lang);
    document.documentElement.lang = lang === "jp" ? "ja" : lang;
    document.documentElement.dataset.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key === "bgm.off" || key === "bgm.on") return;
      el.textContent = t(key);
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.setLang === lang);
    });

    if (window.CityPopBGM) {
      if (typeof window.CityPopBGM.renderPlaylist === "function") window.CityPopBGM.renderPlaylist();
      window.CityPopBGM.updateUI();
    }
    if (typeof window.renderVinylRack === "function") window.renderVinylRack(false);
    renderKamonVenn();
    renderTracks();
    renderProjects();
    renderPipeline();
    renderTimeline();
    renderEcosystem();
  }

  function setTrack(trackId) {
    activeTrack = trackId;
    triggerKamonEcho(trackId);
    if (window.Kamon3D) window.Kamon3D.setActive(trackId);
    updateKamonActiveState();
    renderTracks();
    renderProjects();
    observeReveals();
  }

  function triggerKamonEcho(trackId) {
    if (!kamonWrapEl) return;
    const svg = kamonWrapEl.querySelector(".kamon-svg");
    const node = kamonWrapEl.querySelector(`[data-kamon-track="${trackId}"]`);
    if (!svg || !node) return;
    const baseCircle = node.querySelector("circle.kamon-ring") || node.querySelector("circle");
    if (!baseCircle) return;

    const echo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    echo.setAttribute("cx", baseCircle.getAttribute("cx"));
    echo.setAttribute("cy", baseCircle.getAttribute("cy"));
    echo.setAttribute("r", baseCircle.getAttribute("r"));
    echo.setAttribute("fill", "none");
    echo.setAttribute("stroke", trackId === "all" ? "#D93829" : "#FFFFFF");
    echo.setAttribute("class", "kamon-echo-ring");
    svg.appendChild(echo);
    setTimeout(() => echo.remove(), 750);
  }

  function updateKamonActiveState() {
    if (!kamonWrapEl) return;
    kamonWrapEl.querySelectorAll("[data-kamon-track]").forEach((el) => {
      const id = el.getAttribute("data-kamon-track");
      const isActive = activeTrack === id;
      el.classList.toggle("active", isActive);
      const ring = el.querySelector("circle.kamon-ring");
      if (ring) {
        ring.setAttribute("fill", isActive ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.03)");
        ring.setAttribute("stroke", isActive ? "#FFFFFF" : "#D4D4D4");
        ring.setAttribute("stroke-width", isActive ? "2.2" : "1.2");
      }
    });

    const current = TRACKS.find((tr) => tr.id === activeTrack) || TRACKS[0];
    const lcdCode = document.getElementById("cameraLcdCode");
    const lcdTitle = document.getElementById("cameraLcdTitle");
    const lcdDesc = document.getElementById("cameraLcdDesc");
    if (lcdCode) lcdCode.textContent = current.code;
    if (lcdTitle) lcdTitle.textContent = current.label[window.currentLang];
    if (lcdDesc) lcdDesc.textContent = current.desc[window.currentLang];

    kamonWrapEl.querySelectorAll(".camera-dial-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.dialTrack === activeTrack);
    });
  }

  function formatKamonLabel(label, x, y) {
    if (label.includes(" & ")) {
      const parts = label.split(" & ");
      return `<text x="${x}" y="${y}" text-anchor="middle" fill="#F5F2EB" font-family="Space Grotesk, Noto Sans JP, sans-serif" font-size="11.5" font-weight="600"><tspan x="${x}" dy="-0.35em">${parts[0]}</tspan><tspan x="${x}" dy="1.25em">&amp; ${parts[1]}</tspan></text>`;
    }
    return `<text x="${x}" y="${y + 4}" text-anchor="middle" fill="#F5F2EB" font-family="Space Grotesk, Noto Sans JP, sans-serif" font-size="11.5" font-weight="600">${label}</text>`;
  }

  function renderKamonVenn() {
    if (!kamonWrapEl) return;
    const nodes = [
      { id: "animation", cx: 300, cy: 105, lx: 300, ly: 82 },
      { id: "vfx", cx: 388, cy: 168, lx: 408, ly: 162 },
      { id: "ai", cx: 354, cy: 270, lx: 368, ly: 288 },
      { id: "3d", cx: 246, cy: 270, lx: 232, ly: 288 },
      { id: "storyboard", cx: 212, cy: 168, lx: 192, ly: 162 }
    ];

    const ticksOuterSvg = Array.from({ length: 12 }, (_, i) => {
      const deg = i * 30;
      const isCardinal = i % 3 === 0;
      const r1 = isCardinal ? 174 : 178;
      const r2 = isCardinal ? 202 : 196;
      return `<line x1="300" y1="${195 - r1}" x2="300" y2="${195 - r2}" stroke="#FFFFFF" stroke-width="${isCardinal ? "1.4" : "1"}" stroke-opacity="0.75" transform="rotate(${deg} 300 195)" />`;
    }).join("");

    const ticksInnerSvg = Array.from({ length: 24 }, (_, i) => {
      const deg = i * 15;
      return `<line x1="300" y1="${195 - 164}" x2="300" y2="${195 - 171}" stroke="#A0A0A0" stroke-width="0.9" stroke-opacity="0.65" transform="rotate(${deg} 300 195)" />`;
    }).join("");

    const circlesSvg = nodes
      .map((n) => {
        const track = TRACKS.find((tr) => tr.id === n.id);
        const label = track.shortLabel[window.currentLang];
        const isActive = activeTrack === n.id;
        return `
          <g class="kamon-node ${isActive ? "active" : ""}" data-kamon-track="${n.id}" tabindex="0" role="button" aria-label="${label}">
            <circle class="kamon-ring" cx="${n.cx}" cy="${n.cy}" r="82"
              fill="${isActive ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.03)"}"
              stroke="${isActive ? "#FFFFFF" : "#D4D4D4"}"
              stroke-width="${isActive ? "2.2" : "1.2"}" />
            ${formatKamonLabel(label, n.lx, n.ly)}
          </g>
        `;
      })
      .join("");

    kamonWrapEl.innerHTML = `
      <div class="studio-stage-box">
        <span class="vf-corner tl" aria-hidden="true"></span>
        <span class="vf-corner tr" aria-hidden="true"></span>
        <span class="vf-corner bl" aria-hidden="true"></span>
        <span class="vf-corner br" aria-hidden="true"></span>

        <div class="studio-stage-header">
          <div class="studio-stage-left">
            <span class="hanko-mini" aria-hidden="true">完</span>
            <span>DISCIPLINE_MATRIX // 3D</span>
          </div>
          <div class="studio-stage-right">
            <span>5 TRACKS • ${PROJECTS.length} WORKS</span>
          </div>
        </div>

        <div class="studio-stage-body">
          <div class="kamon-3d-stage" id="kamon3dStage"></div>
          <svg class="kamon-svg kamon-svg-fallback" viewBox="0 0 600 410" aria-label="Kamon 5-Discipline Diagram">
            <g class="kamon-outer-dial-arc">
              <circle cx="300" cy="195" r="204" fill="none" stroke="#A0A0A0" stroke-width="1" stroke-dasharray="48 16 14 16" stroke-opacity="0.45" />
              <circle cx="300" cy="195" r="198" fill="none" stroke="#FFFFFF" stroke-width="0.7" stroke-dasharray="4 10" stroke-opacity="0.35" />
            </g>
            <g class="kamon-outer-dial-cw">
              <circle cx="300" cy="195" r="190" fill="none" stroke="#E5E5E5" stroke-width="1.1" stroke-opacity="0.55" />
              <circle cx="300" cy="195" r="181" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-opacity="0.8" />
              ${ticksOuterSvg}
            </g>
            <g class="kamon-outer-dial-ccw">
              <circle cx="300" cy="195" r="171" fill="none" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="5 5" stroke-opacity="0.55" />
              ${ticksInnerSvg}
            </g>
            ${circlesSvg}
            <g class="kamon-node kamon-seal-center ${activeTrack === "all" ? "active" : ""}" data-kamon-track="all" tabindex="0" role="button" aria-label="All Works">
              <circle cx="300" cy="195" r="46" fill="#D93829" stroke="#F5F2EB" stroke-width="2" />
              <circle cx="300" cy="195" r="40" fill="none" stroke="rgba(245,242,235,0.65)" stroke-width="1" />
              <circle cx="300" cy="195" r="35" fill="none" stroke="rgba(245,242,235,0.45)" stroke-width="0.9" />
              <circle cx="300" cy="195" r="29" fill="#D93829" stroke="rgba(245,242,235,0.75)" stroke-width="1.1" />
              <text x="300" y="206" text-anchor="middle" fill="#F5F2EB" font-family="Yuji Syuku, Shippori Mincho, serif" font-size="31" font-weight="400">完</text>
            </g>
          </svg>
          <div class="kamon-caption">${t("kamon.hint")} (${PROJECTS.length})</div>
        </div>
      </div>
    `;

    kamonWrapEl.querySelectorAll(".camera-dial-btn").forEach((btn) => {
      btn.addEventListener("click", () => setTrack(btn.dataset.dialTrack));
    });

    kamonWrapEl.querySelectorAll("[data-kamon-track]").forEach((el) => {
      const handler = () => setTrack(el.getAttribute("data-kamon-track"));
      el.addEventListener("click", handler);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handler();
        }
      });
    });

    const stage3d = document.getElementById("kamon3dStage");
    const fallbackSvg = kamonWrapEl.querySelector(".kamon-svg-fallback");
    if (stage3d && window.Kamon3D) {
      const ok = window.Kamon3D.mount(stage3d, {
        activeTrack,
        tracks: TRACKS,
        lang: window.currentLang,
        onSelect: setTrack
      });
      if (ok && fallbackSvg) {
        fallbackSvg.style.display = "none";
      } else if (!ok && stage3d) {
        stage3d.style.display = "none";
      }
    } else if (stage3d) {
      stage3d.style.display = "none";
    }
  }

  function renderTracks() {
    trackTabsEl.innerHTML = "";
    TRACKS.forEach((track) => {
      const count =
        track.id === "all"
          ? PROJECTS.length
          : PROJECTS.filter((p) => p.track === track.id).length;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `track-tab ${activeTrack === track.id ? "active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", activeTrack === track.id ? "true" : "false");
      btn.innerHTML = `<span>${track.label[window.currentLang]}</span><span class="track-count">${count}</span>`;
      btn.addEventListener("click", () => setTrack(track.id));
      trackTabsEl.appendChild(btn);
    });

    const current = TRACKS.find((tr) => tr.id === activeTrack) || TRACKS[0];
    trackCodeEl.textContent = current.code;
    trackDescEl.textContent = current.desc[window.currentLang];
    trackToolsEl.innerHTML = current.tools
      .map((tool) => `<span class="mini-pill">${tool}</span>`)
      .join("");
  }

  function renderProjects() {
    const list =
      activeTrack === "all"
        ? PROJECTS
        : PROJECTS.filter((p) => p.track === activeTrack);

    projectsGridEl.innerHTML = "";
    list.forEach((proj) => {
      const card = document.createElement("article");
      card.className = "project-card";
      card.setAttribute("tabindex", "0");
      const comingLabel = t("card.comingSoon");
      let mediaHtml = "";

      if (proj.youtubeId) {
        mediaHtml = `
          <div class="card-video-wrap" data-stop-card-click="true">
            <iframe src="https://www.youtube.com/embed/${proj.youtubeId}?rel=0"
              title="${proj.title[window.currentLang]}"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen></iframe>
          </div>
        `;
      } else if (proj.thumbnail) {
        mediaHtml = `
          <div class="card-video-wrap">
            <div class="card-thumb-poster">
              <img src="${proj.thumbnail}" alt="${proj.title[window.currentLang]}" loading="lazy" />
              <span class="poster-play-btn">▶</span>
            </div>
          </div>
        `;
      } else {
        mediaHtml = `
          <div class="card-video-wrap">
            <div class="card-video-poster">
              <span class="poster-play-btn">▶</span>
              <span class="coming-badge">${comingLabel}</span>
              <span class="poster-caption">${proj.files.length} FILE${proj.files.length > 1 ? "S" : ""} • DRIVE</span>
            </div>
          </div>
        `;
      }

      const ytTag = proj.youtubeId ? "▶ YOUTUBE" : "CASE STUDY ↗";
      card.innerHTML = `
        <div>
          <div class="card-top">
            <span class="card-year">${proj.year}</span>
            <span class="card-badge ${proj.accent}">${proj.badge}</span>
          </div>
          ${mediaHtml}
          <div class="card-client">${proj.client}</div>
          <h3 class="card-title">${proj.title[window.currentLang]}</h3>
          <p class="card-summary">${proj.summary[window.currentLang]}</p>
          <p class="card-job-snippet">${proj.jobDesc[window.currentLang]}</p>
        </div>
        <div class="card-footer">
          <span>${proj.tools.slice(0, 2).join(" • ")}</span>
          <span class="card-arrow">${ytTag}</span>
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-stop-card-click]")) return;
        openProjectModal(proj);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProjectModal(proj);
        }
      });
      projectsGridEl.appendChild(card);
    });
  }

  function renderPipeline() {
    pipelineStepsEl.innerHTML = PIPELINE_STEPS.map(
      (step) => `
      <div class="step-card">
        <div class="step-head">
          <span class="step-num">${step.num}</span>
          <span class="step-level">${step.level}</span>
        </div>
        <h3>${step.title[window.currentLang]}</h3>
        <p>${step.desc[window.currentLang]}</p>
      </div>
    `
    ).join("");
  }

  function renderTimeline() {
    timelineListEl.innerHTML = TIMELINE.map((item, idx) => {
      const orgText = typeof item.org === "string" ? item.org : item.org[window.currentLang];
      const tagsHtml = (item.tags || [])
        .map((tag) => `<span class="timeline-tag">${tag}</span>`)
        .join("");
      const detailText = item.details ? item.details[window.currentLang] : "";
      return `
        <div class="timeline-item ${item.active ? "active expanded" : ""}" data-timeline-idx="${idx}" tabindex="0" role="button" aria-expanded="${item.active ? "true" : "false"}">
          <div class="timeline-top">
            <span class="timeline-period">${item.period}</span>
            <span class="timeline-chevron" aria-hidden="true">▾</span>
          </div>
          <div class="timeline-role">${item.role[window.currentLang]}</div>
          <div class="timeline-org-row">
            <span class="timeline-org">${orgText}</span>
            ${tagsHtml}
          </div>
          <div class="timeline-detail">
            <p>${detailText}</p>
          </div>
        </div>
      `;
    }).join("");

    const allItems = timelineListEl.querySelectorAll(".timeline-item");
    allItems.forEach((el) => {
      const toggle = () => {
        const wasOpen = el.classList.contains("expanded");
        allItems.forEach((other) => {
          other.classList.remove("expanded", "active");
          other.setAttribute("aria-expanded", "false");
        });
        if (!wasOpen) {
          el.classList.add("expanded", "active");
          el.setAttribute("aria-expanded", "true");
        }
      };
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    });
  }

  function renderEcosystem() {
    if (!ecosystemTreeEl || typeof TOOL_ECOSYSTEM === "undefined") return;
    const rollsHtml = TOOL_ECOSYSTEM.map((branch, bIdx) => {
      const rollNum = `ROLL 0${bIdx + 1}`;
      const framesHtml = branch.items
        .map((item, iIdx) => {
          const score = typeof item.level === "number" ? item.level : 3;
          const pct = Math.min(100, Math.round((score / 5) * 100));
          return `
          <div class="film-frame ${item.expert ? "expert" : ""}" tabindex="0">
            <div class="film-frame-meta">
              <span class="film-frame-num">${bIdx + 1}0${iIdx + 1}A ▸</span>
              ${item.expert ? '<span class="doc-stamp">EXPERT</span>' : '<span class="film-iso">ISO 400</span>'}
            </div>
            <div class="film-frame-main">
              <span class="film-badge" style="color:${item.color}; border-color:${item.color};">${item.badge}</span>
              <div class="film-frame-text">
                <strong class="doc-name">${item.name}</strong>
                <small class="doc-desc">${typeof item.desc === "string" ? item.desc : item.desc[window.currentLang]}</small>
              </div>
            </div>
            <div class="film-proficiency">
              <div class="prof-head">
                <span>${t("about.proficiency")}</span>
                <strong>${score.toFixed(1)} / 5.0</strong>
              </div>
              <div class="prof-track">
                <div class="prof-fill" style="width:${pct}%; background:${item.color};"></div>
              </div>
            </div>
          </div>
        `;
        })
        .join("");

      return `
        <div class="film-roll">
          <div class="film-canister">
            <div class="canister-label">
              <span class="drawer-id">35MM // ${rollNum}</span>
              <strong>${branch.title[window.currentLang]}</strong>
              <small>${typeof branch.sub === "string" ? branch.sub : branch.sub[window.currentLang]}</small>
            </div>
          </div>
          <div class="film-strip-body">
            <div class="film-frames">${framesHtml}</div>
          </div>
        </div>
      `;
    }).join("");

    ecosystemTreeEl.innerHTML = `
      <div class="eco-head">
        <span class="mono-label">04 // 35MM TOOL ECOSYSTEM</span>
        <h3>${t("about.toolsTitle")}</h3>
        <p>${t("about.toolsSub")}</p>
      </div>
      <div class="folders-grid">${rollsHtml}</div>
    `;
  }

  function openProjectModal(proj) {
    let embedHtml = "";
    if (proj.youtubeId) {
      if (window.CityPopBGM && window.CityPopBGM.isPlaying()) window.CityPopBGM.stop();
      embedHtml = `
        <div class="embed-wrap">
          <iframe src="https://www.youtube.com/embed/${proj.youtubeId}?rel=0"
            title="${proj.title[window.currentLang]}"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen></iframe>
        </div>
      `;
    } else if (proj.drivePreviewUrl) {
      if (window.CityPopBGM && window.CityPopBGM.isPlaying()) window.CityPopBGM.stop();
      embedHtml = `
        <div class="embed-wrap">
          <iframe src="${proj.drivePreviewUrl}" title="Showreel 2026" allow="autoplay" allowfullscreen></iframe>
        </div>
      `;
    }

    modalBody.innerHTML = `
      <span class="card-badge ${proj.accent}">${proj.badge} • ${proj.year}</span>
      <h2 style="font-family:var(--font-display); margin:12px 0 8px;">${proj.title[window.currentLang]}</h2>
      <p style="color:var(--ink-muted); margin:0 0 12px;">${proj.summary[window.currentLang]}</p>

      ${embedHtml}

      <div class="job-box">
        <h4>${t("modal.jobTitle")}</h4>
        <p>${proj.jobDesc[window.currentLang]}</p>
      </div>

      <div class="modal-meta-grid">
        <div>
          <span>${t("modal.client")}</span>
          <strong>${proj.client}</strong>
        </div>
        <div>
          <span>${t("modal.role")}</span>
          <strong>${proj.role[window.currentLang]}</strong>
        </div>
        <div>
          <span>${t("modal.tools")}</span>
          <strong>${proj.tools.join(", ")}</strong>
        </div>
      </div>

      <h4 style="font-family:var(--font-mono); font-size:0.78rem; color:var(--accent-gold); margin:0 0 8px;">
        ${t("modal.files")}
      </h4>
      <ul class="modal-files">
        ${proj.files.map((f) => `<li>🎬 ${f}</li>`).join("")}
      </ul>

      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <a href="${proj.driveUrl}" target="_blank" rel="noopener" class="btn btn-primary">${t("modal.openFolder")}</a>
        <button type="button" class="btn btn-ghost" id="innerCloseBtn">${t("modal.close")}</button>
      </div>
    `;

    document.getElementById("innerCloseBtn").addEventListener("click", closeModal);
    modalOverlay.classList.add("open");
    modalOverlay.setAttribute("aria-hidden", "false");
  }

  function openShowreelModal() {
    openProjectModal({
      year: "2026",
      client: "Lê Văn Can - Master Showreel",
      badge: "SHOWREEL 2026",
      accent: "vermilion",
      drivePreviewUrl: SHOWREEL_CONFIG.drivePreviewUrl,
      title: {
        vi: "Le Van Can - Portfolio Showreel 2026",
        jp: "Lê Văn Can - ポートフォリオ ショーリール 2026",
        en: "Le Van Can - Portfolio Showreel 2026"
      },
      summary: {
        vi: "Tổng hợp những phân cảnh xuất sắc nhất từ 2D Animation, After Effects VFX, AI Commercial Video và 3D Environment.",
        jp: "2Dアニメ、After Effects VFX、AI映像、3D空間制作のベストシーンを凝縮した2026年ショーリール。",
        en: "Highlights across 2D Animation, After Effects VFX, AI Commercial Videos, and 3D Environments."
      },
      jobDesc: {
        vi: "Biên tập, tổng hợp toàn bộ dự án tiêu biểu giai đoạn 2022–2026: từ clean-up MV triệu view, kỹ xảo VFX thị trường Nhật, TVC AI đến dựng cảnh 3D Unity.",
        jp: "2022〜2026年の代表作（数百万回再生MVの作画、日本向けVFX、AI商業映像、Unity 3D空間）を一本に凝縮して編集しました。",
        en: "Edited and curated signature highlights from 2022–2026 spanning multi-million-view 2D MVs, Japanese VFX, AI commercials, and Unity 3D environments."
      },
      role: {
        vi: "Director • Animator • VFX • Editor",
        jp: "ディレクター・アニメーター・VFX・編集",
        en: "Director • Animator • VFX • Editor"
      },
      tools: ["After Effects", "Premiere Pro", "Blender", "Higgsfield AI"],
      driveUrl: SHOWREEL_CONFIG.driveViewUrl,
      files: ["Le Van Can - Portfolio Showreel 2026.mp4"]
    });
  }

  function closeModal() {
    modalOverlay.classList.remove("open");
    modalOverlay.setAttribute("aria-hidden", "true");
    modalBody.innerHTML = "";
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.setLang));
  });

  if (bgmToggle) {
    bgmToggle.addEventListener("click", () => {
      if (window.CityPopBGM) window.CityPopBGM.toggle();
    });
  }

  document.getElementById("openShowreelBtn").addEventListener("click", openShowreelModal);
  modalClose.addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalOverlay.classList.contains("open")) closeModal();
  });

  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  menuToggle.addEventListener("click", () => {
    mobileNav.classList.toggle("open");
  });
  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => mobileNav.classList.remove("open"));
  });

  // One-shot Runner Sprint Animation when scrolled into view
  const runnerWrap = document.getElementById("runnerWrap");
  if (runnerWrap) {
    const runnerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runnerWrap.classList.add("has-sprinted");
            runnerObserver.unobserve(runnerWrap);
          }
        });
      },
      { threshold: 0.3 }
    );
    runnerObserver.observe(runnerWrap);
  }

  // Motion Reveal on Scroll
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  function observeReveals() {
    document
      .querySelectorAll(".section-head, .kamon-venn-wrap, .project-card, .step-card, .timeline-item, .pipeline-photo, .studio-photo-card, .contact-card")
      .forEach((el) => {
        if (!el.classList.contains("is-visible")) {
          el.classList.add("reveal-el");
          revealObserver.observe(el);
        }
      });
  }

  const cursor = document.getElementById("customCursor");
  if (cursor && window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("mousemove", (e) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
      const overCard =
        !modalOverlay.classList.contains("open") &&
        e.target.closest(".project-card") &&
        !e.target.closest(".card-video-wrap");
      cursor.classList.toggle("visible", Boolean(overCard));
    });
    window.addEventListener("scroll", () => cursor.classList.remove("visible"), { passive: true });
  }

  function initVinylIntro() {
    const intro = document.getElementById("vinylIntro");
    const rack = document.getElementById("vinylRack");
    const deck = document.getElementById("turntableDeck");
    const disc = document.getElementById("introVinylDisc");
    const kanjiEl = document.getElementById("introVinylKanji");
    const statusEl = document.getElementById("introTrackStatus");
    const skipBtn = document.getElementById("vinylSkipBtn");
    if (!intro || !rack || typeof CITYPOP_PLAYLIST === "undefined") {
      document.body.classList.remove("intro-locked");
      return;
    }

    let selectedIdx = -1;
    let isTransitioning = false;

    function updateTurntable(idx, spinNow) {
      if (idx < 0 || !CITYPOP_PLAYLIST[idx]) {
        if (kanjiEl) kanjiEl.textContent = "完";
        if (deck) deck.classList.add("is-empty");
        if (statusEl) statusEl.textContent = "STANDBY";
        return;
      }
      const track = CITYPOP_PLAYLIST[idx];
      if (deck) deck.classList.remove("is-empty");
      if (kanjiEl) kanjiEl.textContent = track.kanji || "完";
      if (disc) {
        disc.dataset.trackTheme = String(idx + 1);
        disc.classList.remove("is-swapping");
        void disc.offsetWidth;
        disc.classList.add("is-swapping");
      }
      rack.querySelectorAll(".vinyl-sleeve").forEach((card, cIdx) => {
        const active = cIdx === idx;
        card.classList.toggle("active", active);
        card.setAttribute("aria-checked", active ? "true" : "false");
      });
      if (spinNow && deck) {
        deck.classList.add("is-spinning");
        if (statusEl) statusEl.textContent = "NEEDLE DROP...";
        setTimeout(() => {
          if (statusEl) statusEl.textContent = "NOW PLAYING";
        }, 420);
      }
    }

    function renderVinylRack(animateReveal) {
      const lang = window.currentLang || "vi";
      rack.innerHTML = CITYPOP_PLAYLIST.map((track, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        const vibe = (track.vibe && (track.vibe[lang] || track.vibe.vi)) || "";
        const code = track.code || `KF-80${idx + 1}`;
        return `
          <button type="button" class="vinyl-sleeve ${idx === selectedIdx ? "active" : ""} ${animateReveal ? "is-animating" : "is-revealed"}" data-vinyl-idx="${idx}" role="radio" aria-checked="${idx === selectedIdx ? "true" : "false"}" style="--stagger:${idx * 95}ms">
            <span class="sleeve-disc" aria-hidden="true">
              <span class="sleeve-disc-label">${num}</span>
            </span>
            <span class="sleeve-cover sleeve-art-${idx + 1}">
              <span class="sleeve-top">
                <span class="sleeve-cat">${code}</span>
                <span class="sleeve-num">${num}</span>
              </span>
              <span class="sleeve-graphic" aria-hidden="true"></span>
              <span class="sleeve-bottom">
                <strong>${track.title}</strong>
                <small>${vibe}</small>
              </span>
            </span>
          </button>
        `;
      }).join("");

      rack.querySelectorAll(".vinyl-sleeve").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (isTransitioning) return;
          isTransitioning = true;
          selectedIdx = Number(btn.dataset.vinylIdx);
          updateTurntable(selectedIdx, true);
          if (window.CityPopBGM) {
            window.CityPopBGM.selectTrack(selectedIdx, { withNeedleSfx: true });
          }
          setTimeout(() => closeIntro(true), 1250);
        });
      });

      if (animateReveal) {
        requestAnimationFrame(() => {
          rack.querySelectorAll(".vinyl-sleeve").forEach((el) => {
            el.classList.add("is-revealed");
          });
        });
      }
    }

    window.renderVinylRack = renderVinylRack;
    renderVinylRack(true);
    updateTurntable(selectedIdx, false);

    function closeIntro(withMusic) {
      if (intro.classList.contains("is-leaving")) return;
      if (!withMusic && window.CityPopBGM) {
        window.CityPopBGM.stop();
      }
      intro.classList.add("is-leaving");
      document.body.classList.remove("intro-locked");
      setTimeout(() => {
        intro.setAttribute("hidden", "");
        intro.style.display = "none";
        observeReveals();
      }, 560);
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        if (isTransitioning) return;
        isTransitioning = true;
        closeIntro(false);
      });
    }
  }

  function initFloatingMiniPlayer() {
    const mini = document.getElementById("floatingMiniPlayer");
    const prevBtn = document.getElementById("miniPrevBtn");
    const playBtn = document.getElementById("miniPlayPauseBtn");
    const nextBtn = document.getElementById("miniNextBtn");
    const volSlider = document.getElementById("miniVolumeSlider");
    if (!mini) return;

    if (volSlider && window.CityPopBGM && typeof window.CityPopBGM.getVolume === "function") {
      volSlider.value = String(window.CityPopBGM.getVolume());
      volSlider.addEventListener("input", (e) => {
        window.CityPopBGM.setVolume(Number(e.target.value));
      });
    }

    function updateMiniVisibility() {
      const locked = document.body.classList.contains("intro-locked");
      const show = !locked && window.scrollY > 240;
      mini.classList.toggle("visible", show);
    }

    window.addEventListener("scroll", updateMiniVisibility, { passive: true });
    updateMiniVisibility();

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (window.CityPopBGM) window.CityPopBGM.prevTrack();
      });
    }
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (window.CityPopBGM) window.CityPopBGM.toggle();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (window.CityPopBGM) window.CityPopBGM.nextTrack();
      });
    }
  }

  function initDarkSparkles() {
    const shapes = [
      // 1. Sharp 4-point Y2K star (no ring)
      `<svg viewBox="0 0 64 64"><path d="M32 2 C34 23 41 30 62 32 C41 34 34 41 32 62 C30 41 23 34 2 32 C23 30 30 23 32 2 Z" fill="currentColor"/></svg>`,
      // 2. Outline 4-point Y2K star (no ring)
      `<svg viewBox="0 0 64 64"><path d="M32 4 C34 24 40 30 60 32 C40 34 34 40 32 60 C30 40 24 34 4 32 C24 30 30 24 32 4 Z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`,
      // 3. Twin 4-point Y2K stars (no ring)
      `<svg viewBox="0 0 80 64"><path d="M26 8 L30 26 L48 30 L30 34 L26 52 L22 34 L4 30 L22 26 Z" fill="currentColor"/><path d="M58 18 L60 28 L70 30 L60 32 L58 42 L56 32 L46 30 L56 28 Z" fill="currentColor"/></svg>`,
      // 4. 8-point starburst (no ring)
      `<svg viewBox="0 0 64 64"><path d="M32 2 L35 24 L52 12 L40 29 L62 32 L40 35 L52 52 L35 40 L32 62 L29 40 L12 52 L24 35 L2 32 L24 29 L12 12 L29 24 Z" fill="currentColor"/></svg>`,
      // 5. 4-point star + tilted orbit ring
      `<svg viewBox="0 0 120 80"><ellipse cx="60" cy="44" rx="50" ry="15" transform="rotate(-14 60 44)" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="140 28"/><path d="M62 6 L66 31 L91 36 L66 41 L62 66 L58 41 L33 36 L58 31 Z" fill="currentColor"/></svg>`,
      // 6. 8-point starburst + tilted orbit ring
      `<svg viewBox="0 0 120 80"><ellipse cx="60" cy="44" rx="48" ry="15" transform="rotate(14 60 44)" fill="none" stroke="currentColor" stroke-width="2.8" stroke-dasharray="130 30"/><path d="M60 8 L63 29 L80 18 L69 35 L90 40 L69 45 L80 62 L63 51 L60 72 L57 51 L40 62 L51 45 L30 40 L51 35 L40 18 L57 29 Z" fill="currentColor"/></svg>`
    ];

    const layouts = {
      hero: [
        { top: "6%", left: "3%", size: 84, shape: 4, rot: -8 },
        { top: "14%", right: "4%", size: 28, shape: 0, rot: 12 },
        { top: "48%", left: "2%", size: 24, shape: 1, rot: -15 },
        { bottom: "18%", right: "3%", size: 78, shape: 2, rot: 6 },
        { bottom: "8%", left: "42%", size: 32, shape: 3, rot: 18 }
      ],
      works: [
        { top: "3%", right: "3%", size: 88, shape: 5, rot: 10 },
        { top: "8%", left: "3%", size: 30, shape: 0, rot: -12 },
        { top: "38%", left: "2%", size: 42, shape: 2, rot: 14 },
        { top: "54%", right: "2%", size: 26, shape: 1, rot: -10 },
        { bottom: "10%", left: "4%", size: 76, shape: 4, rot: 8 },
        { bottom: "4%", right: "5%", size: 34, shape: 3, rot: -16 }
      ],
      about: [
        { top: "4%", right: "3%", size: 82, shape: 4, rot: 12 },
        { top: "18%", left: "3%", size: 26, shape: 0, rot: -8 },
        { top: "52%", right: "2.5%", size: 36, shape: 3, rot: 15 },
        { bottom: "8%", left: "4%", size: 44, shape: 2, rot: -12 }
      ],
      contact: [
        { top: "10%", left: "3%", size: 76, shape: 5, rot: -10 },
        { top: "18%", right: "4%", size: 28, shape: 1, rot: 14 },
        { bottom: "14%", right: "5%", size: 38, shape: 0, rot: -6 }
      ]
    };

    document.querySelectorAll(".y2k-dark-stars").forEach((container) => {
      const parent = container.closest("section, footer");
      const key = parent ? parent.id : "";
      const items = layouts[key] || [];
      container.innerHTML = items
        .map((item, idx) => {
          const pos = [
            item.top ? `top:${item.top}` : "",
            item.bottom ? `bottom:${item.bottom}` : "",
            item.left ? `left:${item.left}` : "",
            item.right ? `right:${item.right}` : "",
            `width:${item.size}px`,
            `--base-rot:${item.rot}deg`,
            `animation-delay:${(idx * 0.65).toFixed(2)}s`
          ]
            .filter(Boolean)
            .join(";");
          return `<div class="y2k-sparkle" style="${pos}">${shapes[item.shape % shapes.length]}</div>`;
        })
        .join("");
    });
  }

  initVinylIntro();
  initFloatingMiniPlayer();
  initDarkSparkles();
  applyLanguage(window.currentLang);
  observeReveals();
})();
