(() => {
  'use strict';
  const video = document.getElementById('hero-background-video');
  const toggle = document.getElementById('hero-video-toggle');
  if (!video || !toggle) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true;
  let userPaused = false;
  let started = false;
  let readyToPlay = false;
  const update = () => {
    const playing = !video.paused && !video.ended;
    toggle.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
    toggle.querySelector('i').className = playing ? 'bi bi-pause-fill' : 'bi bi-play-fill';
    toggle.querySelector('span').textContent = playing ? 'Pause video' : 'Play video';
  };
  video.muted = true;
  const resume = () => {
    if (!visible || document.hidden || userPaused || motion.matches || navigator.connection?.saveData) return;
    started = true;
    video.play().catch(update);
  };
  const maybePause = () => {
    if (!visible || document.hidden) video.pause();
    else if (started || readyToPlay) resume();
  };
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  video.addEventListener('error', () => { toggle.hidden = true; });
  toggle.addEventListener('click', () => {
    if (video.paused) {
      userPaused = false; started = true; video.play().catch(update);
    } else { userPaused = true; video.pause(); }
  });
  motion.addEventListener?.('change', event => {
    if (event.matches) video.pause();
    else resume();
    update();
  });
  document.addEventListener('visibilitychange', maybePause);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      maybePause();
    }, { threshold: 0.05 }).observe(video);
  }
  requestAnimationFrame(() => {
    const start = () => { readyToPlay = true; resume(); };
    if ('requestIdleCallback' in window) requestIdleCallback(start, {timeout: 700});
    else setTimeout(start, 150);
  });
  update();
})();
