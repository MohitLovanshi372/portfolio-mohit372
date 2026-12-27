/* Fetch Three.js and the 3D explorer only when a visitor explicitly opens it. */
(() => {
  'use strict';
  let pending;
  let cancelled = false;
  const proxy = {
    async show(mode = 'planets') {
      cancelled = false;
      if (pending) return;
      const buttons = [...document.querySelectorAll('[onclick*="spaceSolarExplorer.show"]')];
      buttons.forEach(b => b.setAttribute('aria-busy', 'true'));
      const message = document.createElement('div');
      message.className = 'galaxy-load-status';
      message.setAttribute('role', 'status');
      message.textContent = 'Loading 3D explorer…';
      document.body.append(message);
      try {
        pending = import('./galaxy-mode.js');
        await pending;
        const api = window.spaceSolarExplorer;
        if (api === proxy || !api?.show) throw new Error('Explorer unavailable');
        if (!cancelled) api.show(mode);
      } catch (error) {
        console.warn('3D explorer failed:', error);
        message.textContent = '3D explorer could not start. Check your connection or reload the page.';
        setTimeout(() => message.remove(), 6500);
        return;
      } finally {
        pending = null;
        buttons.forEach(b => b.removeAttribute('aria-busy'));
      }
      message.remove();
    },
    hide() { cancelled = true; },
    isInitialized() { return false; }
  };
  window.spaceSolarExplorer = window.galaxyExplorer = proxy;
})();
