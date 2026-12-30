import { EXILE3_INSTALLER_URL } from './exile3';

/**
 * Registers the service worker that makes the published site a PWA — one a
 * player can install, and that plays offline once it has loaded
 * (src/platform/serviceWorker.js; vite.config.ts writes it into the build).
 *
 * Production builds only: under the dev server there is no `sw.js`, and a
 * worker caching the game would only get between an edit and the reload.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    .then(keepExile3Installer)
    .catch((err: unknown) => console.warn('Service worker not registered; the game will not work offline.', err));
}

/**
 * Has the worker keep the Exile III installer (3.3 MB), so that Exile III
 * plays offline whether or not it has been played online. The worker caches
 * it as it passes, so this only has to ask for it once the worker is in
 * charge of the page. Not part of the worker's install: a slow or failed
 * download of it shouldn't hold up the rest.
 */
async function keepExile3Installer(): Promise<void> {
  const sw = navigator.serviceWorker;
  await sw.ready;
  if (!sw.controller) {
    await new Promise((res) => { sw.addEventListener('controllerchange', res, { once: true }); });
  }
  if (await caches.match(EXILE3_INSTALLER_URL)) return;
  await fetch(EXILE3_INSTALLER_URL).then((r) => r.arrayBuffer())
    .catch(() => { /* offline: the next visit tries again */ });
}
