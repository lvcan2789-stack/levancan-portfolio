/**
 * FM 80s — City Jazz / Beach Music Player
 * Auto-plays on site load (with automatic unlock on first user interaction if browser blocks unmuted autoplay).
 */
(function () {
  let ytPlayer = null;
  let ytReady = false;
  let isPlaying = false;
  let wantPlay = true; // Auto-start FM 80s when opening site
  let userPaused = false;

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
    ytPlayer = new window.YT.Player("bgm-yt-player", {
      height: "1",
      width: "1",
      videoId: typeof CITY_JAZZ_YT_ID !== "undefined" ? CITY_JAZZ_YT_ID : "cwyA2bPocIQ",
      playerVars: {
        autoplay: 1,
        loop: 1,
        playlist: typeof CITY_JAZZ_YT_ID !== "undefined" ? CITY_JAZZ_YT_ID : "cwyA2bPocIQ",
        controls: 0
      },
      events: {
        onReady: function (e) {
          ytReady = true;
          e.target.setVolume(36);
          if (wantPlay && !userPaused) {
            e.target.playVideo();
          }
          updateUI();
        },
        onStateChange: function (e) {
          if (e.data === window.YT.PlayerState.PLAYING) {
            isPlaying = true;
            updateUI();
          } else if (e.data === window.YT.PlayerState.PAUSED || e.data === window.YT.PlayerState.ENDED) {
            isPlaying = false;
            updateUI();
          }
        }
      }
    });
  };

  // Fallback unlock on first user gesture if browser blocked initial autoplay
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

  window.CityPopBGM = {
    toggle,
    start,
    stop,
    isPlaying: () => isPlaying,
    updateUI
  };
})();
