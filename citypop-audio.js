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
  let currentIndex = Math.floor(Math.random() * getPlaylist().length);

  function getPlaylist() {
    return typeof CITYPOP_PLAYLIST !== "undefined" && CITYPOP_PLAYLIST.length
      ? CITYPOP_PLAYLIST
      : [{ id: "Eqr1OzsH5cQ", title: "Tokyo FM - Track 01", artist: "City Pop Selection" }];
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
    ytPlayer = new window.YT.Player("bgm-yt-player", {
      height: "1",
      width: "1",
      videoId: list[currentIndex].id,
      playerVars: {
        autoplay: 1,
        loop: 1,
        playlist: list[currentIndex].id,
        controls: 0
      },
      events: {
        onReady: function (e) {
          ytReady = true;
          e.target.setVolume(36);
          if (wantPlay && !userPaused) {
            e.target.playVideo();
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

  function selectTrack(idx) {
    const list = getPlaylist();
    if (!list[idx]) return;
    currentIndex = idx;
    wantPlay = true;
    userPaused = false;
    if (ytReady && ytPlayer && typeof ytPlayer.loadVideoById === "function") {
      ytPlayer.loadVideoById(list[idx].id);
      ytPlayer.setVolume(36);
      isPlaying = true;
    }
    renderPlaylist();
    updateUI();
  }

  function start() {
    wantPlay = true;
    userPaused = false;
    if (ytReady && ytPlayer && typeof ytPlayer.playVideo === "function") {
      ytPlayer.setVolume(36);
      ytPlayer.playVideo();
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
      <div class="bgm-dropdown-head">TOKYO FM PLAYLIST</div>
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
    if (!btn) return;
    btn.classList.toggle("playing", isPlaying);
    const label = btn.querySelector(".bgm-label");
    if (label && window.currentLang && window.I18N_REF) {
      label.textContent = isPlaying
        ? window.I18N_REF[window.currentLang]["bgm.on"]
        : window.I18N_REF[window.currentLang]["bgm.off"];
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
    getCurrentIndex: () => currentIndex,
    isPlaying: () => isPlaying,
    updateUI
  };
})();
