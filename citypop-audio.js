/**
 * City Pop Playlist Player (YouTube IFrame API)
 * Supports multiple tracks defined in data.js -> CITYPOP_PLAYLIST.
 */
(function () {
  let ytPlayer = null;
  let ytReady = false;
  let isPlaying = false;
  let wantPlay = false;
  let userPaused = false;
  let currentIndex = -1;
  let fadeTimer = null;
  let volume = Math.max(0, Math.min(100, Number(localStorage.getItem("lvc_bgm_vol") || 36)));

  function setVolume(val) {
    volume = Math.max(0, Math.min(100, Number(val)));
    localStorage.setItem("lvc_bgm_vol", String(volume));
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    if (ytReady && ytPlayer && typeof ytPlayer.setVolume === "function") {
      ytPlayer.setVolume(volume);
    }
    const miniSlider = document.getElementById("miniVolumeSlider");
    const dropSlider = document.getElementById("bgmVolumeSlider");
    if (miniSlider && Number(miniSlider.value) !== volume) miniSlider.value = String(volume);
    if (dropSlider && Number(dropSlider.value) !== volume) dropSlider.value = String(volume);
  }

  function getPlaylist() {
    return typeof CITYPOP_PLAYLIST !== "undefined" && CITYPOP_PLAYLIST.length
      ? CITYPOP_PLAYLIST
      : [{ id: "Eqr1OzsH5cQ", title: "Tokyo Vinyl - Track 01", vibe: { vi: "City Pop" } }];
  }

  function playNeedleDropSfx() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.85, now);
      master.connect(ctx.destination);

      // 1. ASMR damped platter thud + tonearm cue-lever micro-click
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = "sine";
      thudOsc.frequency.setValueAtTime(115, now);
      thudOsc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      thudGain.gain.setValueAtTime(0.45, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      thudOsc.connect(thudGain).connect(master);
      thudOsc.start(now);
      thudOsc.stop(now + 0.12);

      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = "triangle";
      clickOsc.frequency.setValueAtTime(1450, now + 0.03);
      clickOsc.frequency.exponentialRampToValueAtTime(320, now + 0.055);
      clickGain.gain.setValueAtTime(0.18, now + 0.03);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      clickOsc.connect(clickGain).connect(master);
      clickOsc.start(now + 0.03);
      clickOsc.stop(now + 0.07);

      // 2. Warm ASMR vinyl groove texture + crisp micro-crackles (0.10s -> 1.15s)
      const dur = 1.15;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0; // Simple pink-noise warmth filter
      for (let i = 0; i < bufSize; i++) {
        const t = i / ctx.sampleRate;
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        const pink = (b0 + b1 + b2 + white * 0.1848) * 0.065;

        const env = t < 0.08 ? 0 : Math.min(1, (t - 0.08) / 0.12) * Math.max(0.15, 1 - (t - 0.15) / dur);
        // Tactile ASMR vinyl pops & crackles
        let crackle = 0;
        if (Math.random() < 0.0042) {
          crackle = (Math.random() * 2 - 1) * (0.45 + Math.random() * 0.45);
        }
        data[i] = Math.max(-1, Math.min(1, (pink + crackle) * env));
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(160, now);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3400, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.01, now);
      noiseGain.gain.linearRampToValueAtTime(0.75, now + 0.22);
      noiseGain.gain.exponentialRampToValueAtTime(0.02, now + dur);

      noiseSrc.connect(hp).connect(lp).connect(noiseGain).connect(master);
      noiseSrc.start(now);
      setTimeout(() => ctx.close().catch(() => {}), 1350);
    } catch (_) {
      // Ignore if Web Audio is unavailable
    }
  }

  function fadeVolumeTo(targetVol) {
    if (fadeTimer) clearInterval(fadeTimer);
    if (!ytReady || !ytPlayer || typeof ytPlayer.setVolume !== "function") return;
    let vol = 0;
    ytPlayer.setVolume(0);
    fadeTimer = setInterval(() => {
      vol += 6;
      if (vol >= targetVol) {
        ytPlayer.setVolume(targetVol);
        clearInterval(fadeTimer);
        fadeTimer = null;
      } else {
        ytPlayer.setVolume(vol);
      }
    }, 65);
  }

  const holder = document.createElement("div");
  holder.id = "bgm-yt-holder";
  holder.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;bottom:0;left:0;";
  holder.innerHTML = '<div id="bgm-yt-player"></div>';
  document.body.appendChild(holder);

  const tag = document.createElement("script");
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);

  window.onYouTubeIframeAPIReady = function () {
    if (!window.YT || !window.YT.Player) return;
    const list = getPlaylist();
    const initIdx = currentIndex >= 0 ? currentIndex : 0;
    ytPlayer = new window.YT.Player("bgm-yt-player", {
      height: "1",
      width: "1",
      videoId: list[initIdx].id,
      playerVars: {
        autoplay: 0,
        loop: 1,
        playlist: list[initIdx].id,
        controls: 0
      },
      events: {
        onReady: function (e) {
          ytReady = true;
          e.target.setVolume(0);
          if (wantPlay && !userPaused && currentIndex >= 0) {
            e.target.loadVideoById(list[currentIndex].id);
            fadeVolumeTo(volume);
          }
          renderPlaylist();
          updateUI();
        },
        onStateChange: function (e) {
          if (e.data === window.YT.PlayerState.PLAYING) {
            isPlaying = true;
            updateUI();
          } else if (e.data === window.YT.PlayerState.PAUSED) {
            isPlaying = false;
            updateUI();
          } else if (e.data === window.YT.PlayerState.ENDED) {
            // Advance to next track in City Pop playlist
            const list = getPlaylist();
            selectTrack((currentIndex + 1) % list.length);
          }
        }
      }
    });
  };

  function unlockAutoplay() {
    if (wantPlay && !userPaused && !isPlaying && ytReady && ytPlayer && typeof ytPlayer.playVideo === "function") {
      ytPlayer.setVolume(36);
      ytPlayer.playVideo();
    }
    window.removeEventListener("pointerdown", unlockAutoplay);
    window.removeEventListener("keydown", unlockAutoplay);
  }
  window.addEventListener("pointerdown", unlockAutoplay, { passive: true });
  window.addEventListener("keydown", unlockAutoplay, { passive: true });

  function selectTrack(idx, opts = {}) {
    const list = getPlaylist();
    if (!list[idx]) return;
    currentIndex = idx;
    wantPlay = true;
    userPaused = false;

    const startPlayback = () => {
      if (ytReady && ytPlayer && typeof ytPlayer.loadVideoById === "function") {
        ytPlayer.loadVideoById(list[idx].id);
        fadeVolumeTo(volume);
        isPlaying = true;
      }
      renderPlaylist();
      updateUI();
    };

    if (opts.withNeedleSfx) {
      playNeedleDropSfx();
      isPlaying = true;
      renderPlaylist();
      updateUI();
      setTimeout(startPlayback, 650);
    } else {
      startPlayback();
    }
  }

  function nextTrack() {
    const list = getPlaylist();
    const nextIdx = currentIndex < 0 ? 0 : (currentIndex + 1) % list.length;
    selectTrack(nextIdx);
  }

  function prevTrack() {
    const list = getPlaylist();
    const prevIdx = currentIndex < 0 ? 0 : (currentIndex - 1 + list.length) % list.length;
    selectTrack(prevIdx);
  }

  function start() {
    if (currentIndex < 0) {
      selectTrack(0, { withNeedleSfx: true });
      return;
    }
    wantPlay = true;
    userPaused = false;
    if (ytReady && ytPlayer && typeof ytPlayer.playVideo === "function") {
      ytPlayer.playVideo();
      fadeVolumeTo(volume);
      isPlaying = true;
    }
    updateUI();
  }

  function stop() {
    wantPlay = false;
    userPaused = true;
    isPlaying = false;
    if (ytReady && ytPlayer && typeof ytPlayer.pauseVideo === "function") {
      ytPlayer.pauseVideo();
    }
    updateUI();
  }

  function toggle() {
    if (isPlaying) stop();
    else start();
  }

  function renderPlaylist() {
    const dropdown = document.getElementById("bgmDropdown");
    if (!dropdown) return;
    const list = getPlaylist();
    const lang = window.currentLang || "vi";
    dropdown.innerHTML = `
      <div class="bgm-dropdown-head">TOKYO VINYL PLAYLIST</div>
      ${list
        .map(
          (track, idx) => {
            const sub = (track.vibe && (track.vibe[lang] || track.vibe.vi)) || track.artist || "Tokyo FM";
            return `
          <button type="button" class="bgm-track-item ${idx === currentIndex ? "active" : ""}" data-track-idx="${idx}">
            <span class="bgm-track-num">0${idx + 1}</span>
            <span class="bgm-track-meta">
              <strong>${track.title}</strong>
              <small>${sub}</small>
            </span>
          </button>
        `;
          }
        )
        .join("")}
      <div class="bgm-volume-row">
        <span class="bgm-vol-label">VOL</span>
        <input type="range" class="vinyl-vol-slider" id="bgmVolumeSlider" min="0" max="100" value="${volume}" aria-label="Playlist Volume" />
        <span class="bgm-vol-val" id="bgmVolVal">${volume}%</span>
      </div>
    `;
    const dropSlider = document.getElementById("bgmVolumeSlider");
    const dropVal = document.getElementById("bgmVolVal");
    if (dropSlider) {
      dropSlider.addEventListener("input", (e) => {
        e.stopPropagation();
        setVolume(e.target.value);
        if (dropVal) dropVal.textContent = `${volume}%`;
      });
    }
    dropdown.querySelectorAll("[data-track-idx]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        selectTrack(Number(btn.dataset.trackIdx));
        dropdown.classList.remove("open");
      });
    });
  }

  function updateUI() {
    const btn = document.getElementById("bgmToggle");
    if (btn) {
      btn.classList.toggle("playing", isPlaying);
      const label = btn.querySelector(".bgm-label");
      if (label && window.currentLang && window.I18N_REF) {
        label.textContent = isPlaying
          ? window.I18N_REF[window.currentLang]["bgm.on"]
          : window.I18N_REF[window.currentLang]["bgm.off"];
      }
    }

    const mini = document.getElementById("floatingMiniPlayer");
    if (mini) {
      const list = getPlaylist();
      const idx = currentIndex >= 0 ? currentIndex : 0;
      const track = list[idx];
      const numEl = document.getElementById("miniPlayerNum");
      const titleEl = document.getElementById("miniPlayerTitle");
      const playBtn = document.getElementById("miniPlayPauseBtn");
      if (numEl) numEl.textContent = currentIndex >= 0 && track && track.kanji ? track.kanji : "完";
      if (titleEl) {
        titleEl.textContent = currentIndex >= 0 ? `Track ${String(idx + 1).padStart(2, "0")}` : "Standby";
      }
      if (playBtn) {
        playBtn.textContent = isPlaying ? "⏸" : "▶";
        playBtn.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
      }
      mini.classList.toggle("is-playing", isPlaying);
    }
  }

  // Dropdown toggle
  document.addEventListener("DOMContentLoaded", () => {
    renderPlaylist();
    const listBtn = document.getElementById("bgmListBtn");
    const dropdown = document.getElementById("bgmDropdown");
    if (listBtn && dropdown) {
      listBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        listBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        dropdown.setAttribute("aria-hidden", isOpen ? "false" : "true");
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".bgm-control")) {
          dropdown.classList.remove("open");
          listBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
  });

  window.CityPopBGM = {
    toggle,
    start,
    stop,
    selectTrack,
    nextTrack,
    prevTrack,
    setVolume,
    getVolume: () => volume,
    renderPlaylist,
    getCurrentIndex: () => currentIndex,
    isPlaying: () => isPlaying,
    updateUI
  };
})();
