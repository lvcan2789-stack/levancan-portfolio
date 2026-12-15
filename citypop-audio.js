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

      // 1. Soft mechanical tonearm click
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = "triangle";
      clickOsc.frequency.setValueAtTime(140, now);
      clickOsc.frequency.exponentialRampToValueAtTime(48, now + 0.06);
      clickGain.gain.setValueAtTime(0.08, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      clickOsc.connect(clickGain).connect(ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.08);

      // 2. Warm analog vinyl groove crackle & hiss (0.12s -> 0.72s)
      const dur = 0.68;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const env = i < ctx.sampleRate * 0.12 ? 0 : 1 - i / bufSize;
        const pop = Math.random() < 0.0028 ? (Math.random() * 2 - 1) * 0.55 : 0;
        data[i] = ((Math.random() * 2 - 1) * 0.045 + pop) * env;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1350, now);
      filter.Q.setValueAtTime(0.8, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.24, now + 0.22);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + dur);

      noiseSrc.connect(filter).connect(noiseGain).connect(ctx.destination);
      noiseSrc.start(now);
      setTimeout(() => ctx.close().catch(() => {}), 850);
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
            fadeVolumeTo(36);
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
        fadeVolumeTo(36);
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
      setTimeout(startPlayback, 450);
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
      fadeVolumeTo(36);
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
    `;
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
      if (numEl) numEl.textContent = currentIndex >= 0 ? String(idx + 1).padStart(2, "0") : "--";
      if (titleEl) titleEl.textContent = currentIndex >= 0 && track ? track.title : "TOKYO VINYL";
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
    renderPlaylist,
    getCurrentIndex: () => currentIndex,
    isPlaying: () => isPlaying,
    updateUI
  };
})();
