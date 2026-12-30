/** Starts the service worker from build/sw.js, which keeps GitMD working without a connection. */
export function setUpOffline(): void {
  if (!('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;

  // On the first visit it takes over late, so it is told what the page has loaded before.
  if (!serviceWorker.controller) {
    serviceWorker.addEventListener(
      'controllerchange',
      () => {
        const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
        serviceWorker.controller?.postMessage(loaded);
      },
      { once: true },
    );
  }
  serviceWorker.register('/sw.js').catch((error: unknown) => {
    console.warn('GitMD will need a connection.', error);
  });
}
