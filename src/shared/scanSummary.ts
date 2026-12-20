import type { ShiftSessionState } from './types';

/** What one "Scan now" found, compared with the state just before it started. */
export interface ScanSummary {
  shiftActive: boolean;
  foldersChecked: number;
  foldersMissing: number;
  newFiles: string[];
  pendingFiles: number;
  newApps: string[];
  pendingApps: number;
  newSessions: string[];
  detectedSessions: number;
  openBrowsers: string[];
  browserDetection: boolean;
}

type ScanState = Pick<ShiftSessionState, 'active' | 'files' | 'apps' | 'browsers' | 'watchedFolders'>;

export function summarizeScan(before: ScanState, after: ScanState): ScanSummary {
  const knownFiles = new Set(before.files.map((file) => file.id));
  const knownApps = new Set(before.apps.map((app) => app.id));
  const knownSessions = new Set(
    before.browsers.sessions.filter((session) => session.status === 'detected').map((session) => session.id)
  );
  const pendingFiles = after.files.filter((file) => file.status === 'pending');
  const pendingApps = after.apps.filter((app) => app.status === 'pending');
  const detected = after.browsers.sessions.filter((session) => session.status === 'detected');
  const enabledFolders = after.watchedFolders.filter((folder) => folder.enabled);
  const openBrowsers: string[] = [];
  if (after.browsers.chrome.running) openBrowsers.push('Google Chrome');
  if (after.browsers.edge.running) openBrowsers.push('Microsoft Edge');

  return {
    shiftActive: after.active,
    foldersChecked: enabledFolders.filter((folder) => folder.exists).length,
    foldersMissing: enabledFolders.filter((folder) => !folder.exists).length,
    newFiles: pendingFiles.filter((file) => !knownFiles.has(file.id)).map((file) => file.name),
    pendingFiles: pendingFiles.length,
    newApps: pendingApps.filter((app) => !knownApps.has(app.id)).map((app) => app.name),
    pendingApps: pendingApps.length,
    newSessions: detected
      .filter((session) => !knownSessions.has(session.id))
      .map((session) => `${session.browserLabel} · ${session.profileName}`),
    detectedSessions: detected.length,
    openBrowsers,
    browserDetection: after.browsers.autoDetectEnabled,
  };
}

/** True when the scan has nothing for the person to look at. */
export function scanIsClean(summary: ScanSummary): boolean {
  return summary.pendingFiles === 0 && summary.pendingApps === 0 && summary.detectedSessions === 0;
}
