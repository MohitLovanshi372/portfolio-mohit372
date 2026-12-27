(() => {
  'use strict';
  const video = document.getElementById('hero-background-video');
  const toggle = document.getElementById('hero-video-toggle');
  if (!video) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  let userPaused = false;
  let manualPlayback = false;
  let pendingPlay = null;
  let retryTimer = 0;
  const prefersPause = () => !manualPlayback &&
    (motion.matches || connection?.saveData);
  const shouldPlay = () => !userPaused && !prefersPause();

  video.defaultMuted = true;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';

  function update() {
    if (!toggle) return;
    const playing = !video.paused && !video.ended;
    toggle.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
    const icon = toggle.querySelector('i');
    const label = toggle.querySelector('span');
    if (icon) icon.className = playing ? 'bi bi-pause-fill' : 'bi bi-play-fill';
    if (label) label.textContent = playing ? 'Pause video' : 'Play video';
  }

  function resume() {
    if (!shouldPlay() || document.hidden || video.error ||
        !video.paused || pendingPlay) return;
    video.autoplay = true;
    const attempt = video.play();
    if (attempt) {
      pendingPlay = attempt.catch(update).finally(() => {
        pendingPlay = null;
        update();
      });
    }
  }

  function syncPreference() {
    video.autoplay = shouldPlay();
    if (!shouldPlay()) {
      clearTimeout(retryTimer);
      video.pause();
    } else {
      resume();
    }
    update();
  }

  video.addEventListener('play', update);
  video.addEventListener('playing', update);
  video.addEventListener('pause', () => {
    update();
    // Recover from incidental pauses, without overriding an explicit pause.
    clearTimeout(retryTimer);
    if (shouldPlay() && !document.hidden) {
      retryTimer = setTimeout(resume, 350);
    }
  });
  video.addEventListener('canplay', resume);
  video.addEventListener('ended', () => {
    if (shouldPlay()) {
      video.currentTime = 0;
      resume();
    }
  });
  video.addEventListener('error', () => {
    clearTimeout(retryTimer);
    if (toggle) toggle.hidden = true;
  });

  toggle?.addEventListener('click', () => {
    clearTimeout(retryTimer);
    if (video.paused) {
      userPaused = false;
      manualPlayback = true;
      video.autoplay = true;
      resume();
    } else {
      userPaused = true;
      manualPlayback = false;
      video.autoplay = false;
      video.pause();
    }
    update();
  });

  motion.addEventListener?.('change', syncPreference);
  connection?.addEventListener?.('change', syncPreference);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resume();
  });
  window.addEventListener('pageshow', resume);
  // No scroll-triggered pause: let the browser's native loop run continuously.
  syncPreference();
  update();
})();
