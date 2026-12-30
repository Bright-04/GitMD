/** Starts the service worker from build/sw.js, which keeps GitMD working without a connection. */
export function setUpOffline(): void {
  if (!('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;

  // On the first visit it takes over late, so it is told what the page loaded without it.
  // The observer also reports files that were still on their way at that moment.
  if (!serviceWorker.controller) {
    const observer = new PerformanceObserver((list) => {
      serviceWorker.controller?.postMessage(list.getEntries().map((entry) => entry.name));
    });
    serviceWorker.addEventListener(
      'controllerchange',
      () => observer.observe({ type: 'resource', buffered: true }),
      { once: true },
    );
  }
  serviceWorker.register('/sw.js').catch((error: unknown) => {
    console.warn('GitMD will need a connection.', error);
  });
}
