import { useSyncExternalStore } from 'react';
import type { DesktopUpdateStatus } from '../shared/updates';

/**
 * One shared update state for the whole interface.
 *
 * The Electron main process owns the real state (checking, downloading, ready); it pushes a snapshot
 * on every change and answers the same snapshot when asked. Both the banner and the Settings card
 * read from here, so they never disagree.
 */

let snapshot: DesktopUpdateStatus | null = null;
let started = false;
const listeners = new Set<() => void>();

const bridge = () => window.zamudeskDesktop;

function publish(next: DesktopUpdateStatus | null) {
  if (!next || next === snapshot) return;
  snapshot = next;
  for (const listener of listeners) listener();
}

function start() {
  if (started) return;
  const desktop = bridge();
  if (!desktop?.onUpdateStatus) return;
  started = true;
  desktop.onUpdateStatus(publish);
  void desktop.getUpdateStatus?.()
    .then((next) => { if (next) publish(next); })
    .catch(() => {});
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Null while the desktop bridge is not available (plain browser preview) or before the first answer. */
export function useUpdateStatus(): DesktopUpdateStatus | null {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

function run(action: (() => Promise<DesktopUpdateStatus | null>) | undefined) {
  if (!action) return Promise.resolve(null);
  return action().then((next) => {
    if (next) publish(next);
    return next;
  });
}

export const updaterBridge = {
  check: () => run(bridge()?.checkForUpdates).catch(() => null),
  install: () => run(bridge()?.installUpdate).catch(() => null),
  markSeen: () => run(bridge()?.markUpdateSeen).catch(() => null),
};

/** True while an update is offered or running: the sidebar then shows the update icon. */
export function updateIsActive(status: DesktopUpdateStatus | null): boolean {
  return Boolean(status && ['available', 'downloading', 'installing', 'restarting'].includes(status.phase));
}
