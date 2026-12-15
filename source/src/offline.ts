import { useSyncExternalStore } from 'react';
export type Availability = 'loading' | 'ready' | 'error';
let availability: Availability = 'loading';
let started = false;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function publish(state: Availability) {
  availability = state;
  listeners.forEach((fn) => fn());
}
export function useOffline() {
  return useSyncExternalStore(subscribe, () => availability);
}
export function installed() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    !!(navigator as Navigator & { standalone?: boolean }).standalone
  );
}
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted()))
      await navigator.storage.persist();
  } catch {
    /* Il backup manuale funziona anche senza spazio riservato. */
  }
}
export async function enableOffline() {
  if (!('serviceWorker' in navigator) || !isSecureContext) {
    publish('error');
    return;
  }
  if (started) return;
  started = true;
  publish('loading');
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    });
    const worker = registration.installing;
    if (worker)
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registration.active) {
          publish('error');
          started = false;
        }
      });
    const slow = window.setTimeout(() => {
      if (availability === 'loading') {
        publish('error');
        started = false;
      }
    }, 18000);
    await navigator.serviceWorker.ready;
    window.clearTimeout(slow);
    publish('ready');
  } catch {
    started = false;
    publish('error');
  }
}
export const isApplePhone =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
