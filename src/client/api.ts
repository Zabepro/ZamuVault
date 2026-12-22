import type {
  ActionErrorCode, ActivityEntry, BackgroundModeConfig, ProtectionConfig, SettingId, SettingsBackup, ShiftSessionState,
  TrustedItem,
} from '../shared/types';
import type { BrowserProfileAction } from '../shared/browserSignOut';

/** An error from the local service, with the code the interface translates (see `errorText`). */
export class ApiError extends Error {
  constructor(message: string, readonly code: ActionErrorCode = 'generic') {
    super(message);
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(typeof data?.error === 'string' ? data.error : 'Request failed', data?.code ?? 'generic');
  }
  return data as T;
}

/** The message to show for a failed action, in the interface language. */
export function errorText(error: unknown, errors: Record<ActionErrorCode, string>): string {
  const code = error instanceof ApiError ? error.code : 'generic';
  return errors[code] ?? errors.generic;
}

export const api = {
  getState: () => requestJson<ShiftSessionState>('/api/state'),
  getActivity: (shiftId: string) => requestJson<ActivityEntry[]>('/api/activity/' + encodeURIComponent(shiftId)),
  reviewSettings: (ids: SettingId[]) =>
    requestJson<ShiftSessionState>('/api/settings/review', { method: 'POST', body: JSON.stringify({ ids }) }),
  openWindowsSetting: (id: SettingId) =>
    requestJson<ShiftSessionState>('/api/settings/open', { method: 'POST', body: JSON.stringify({ id }) }),
  startShift: (operatorName?: string) =>
    requestJson<ShiftSessionState>('/api/shift/start', {
      method: 'POST',
      body: JSON.stringify({ operatorName }),
    }),
  endShift: (pin?: string) =>
    requestJson<ShiftSessionState>('/api/shift/end', {
      method: 'POST',
      body: JSON.stringify(pin ? { pin } : {}),
    }),
  openHistory: (pin?: string) =>
    requestJson<ShiftSessionState>('/api/history/open', {
      method: 'POST',
      body: JSON.stringify(pin ? { pin } : {}),
    }),
  lockHistory: () => requestJson<ShiftSessionState>('/api/history/lock', { method: 'POST' }),
  clearShiftHistory: (pin?: string) =>
    requestJson<ShiftSessionState>('/api/history/clear', {
      method: 'POST',
      body: JSON.stringify(pin ? { pin } : {}),
    }),
  completeCleanWizard: (payload: {
    keepFileIds: string[];
    deleteFileIds: string[];
    confirmDelete: boolean;
    trustAppIds: string[];
    reviewSettings: boolean;
    clearBrowsers: boolean;
    closeBrowsers: boolean;
    permanent: boolean;
    lockAfterClean: boolean;
    pin?: string;
  }) =>
    requestJson<ShiftSessionState>('/api/shift/complete-clean', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  openBrowserProfile: (id: string, action: BrowserProfileAction) =>
    requestJson<ShiftSessionState>('/api/browsers/open-profile', {
      method: 'POST',
      body: JSON.stringify({ id, action }),
    }),
  scanFiles: () =>
    requestJson<ShiftSessionState>('/api/files/scan', {
      method: 'POST',
    }),
  keepFile: (id: string) =>
    requestJson<ShiftSessionState>('/api/files/keep', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
  keepFilesBatch: (ids: string[]) =>
    requestJson<ShiftSessionState>('/api/files/keep-batch', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  deleteFile: (id: string, confirmed: boolean, permanent = false) =>
    requestJson<ShiftSessionState>('/api/files/delete', {
      method: 'POST',
      body: JSON.stringify({ id, confirmed, permanent }),
    }),
  deleteFilesBatch: (ids: string[], confirmed: boolean, permanent = false) =>
    requestJson<ShiftSessionState>('/api/files/delete-batch', {
      method: 'POST',
      body: JSON.stringify({ ids, confirmed, permanent }),
    }),
  trustApp: (id: string) =>
    requestJson<ShiftSessionState>('/api/apps/trust', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
  removeApp: (id: string, confirmed: boolean) =>
    requestJson<ShiftSessionState>('/api/apps/remove', {
      method: 'POST',
      body: JSON.stringify({ id, confirmed }),
    }),
  openLeftAccount: (key: string, action: BrowserProfileAction) =>
    requestJson<ShiftSessionState>('/api/accounts/open', { method: 'POST', body: JSON.stringify({ key, action }) }),
  keepLeftAccount: (key: string, pin?: string) =>
    requestJson<ShiftSessionState>('/api/accounts/keep', { method: 'POST', body: JSON.stringify({ key, pin }) }),
  refreshBrowsers: () =>
    requestJson<ShiftSessionState>('/api/browsers/refresh', {
      method: 'POST',
    }),
  toggleBrowserAutoDetect: (enabled: boolean, pin?: string) =>
    requestJson<ShiftSessionState>('/api/browsers/toggle', {
      method: 'POST',
      body: JSON.stringify({ enabled, pin }),
    }),
  clearBrowserSession: (id: string, closeProcess = false) =>
    requestJson<ShiftSessionState>('/api/browsers/clear', {
      method: 'POST',
      body: JSON.stringify({ id, closeProcess }),
    }),
  clearAllBrowsers: (closeProcess = false) =>
    requestJson<ShiftSessionState>('/api/browsers/clear', {
      method: 'POST',
      body: JSON.stringify({ closeProcess }),
    }),
  markNotificationRead: (id: string) =>
    requestJson<ShiftSessionState>('/api/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
  markAllNotificationsRead: () =>
    requestJson<ShiftSessionState>('/api/notifications/read-all', {
      method: 'POST',
    }),
  /** One notification, or all of them when no id is given. */
  clearNotifications: (id?: string) =>
    requestJson<ShiftSessionState>('/api/notifications/clear', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
  addTrustedItem: (kind: TrustedItem['kind'], value: string, label?: string) =>
    requestJson<ShiftSessionState>('/api/trusted', {
      method: 'POST',
      body: JSON.stringify({ kind, value, label }),
    }),
  removeTrustedItem: (id: string) =>
    requestJson<ShiftSessionState>(`/api/trusted/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  updateBackground: (partial: Partial<BackgroundModeConfig>, pin?: string) =>
    requestJson<ShiftSessionState>('/api/background', {
      method: 'POST',
      body: JSON.stringify({ ...partial, pin }),
    }),
  addFolder: (path: string, label?: string) =>
    requestJson<ShiftSessionState>('/api/folders', {
      method: 'POST',
      body: JSON.stringify({ path, label }),
    }),
  toggleFolder: (id: string, enabled?: boolean, pin?: string) =>
    requestJson<ShiftSessionState>('/api/folders/' + encodeURIComponent(id) + '/toggle', {
      method: 'POST',
      body: JSON.stringify({ enabled, pin }),
    }),
  removeFolder: (id: string, pin?: string) =>
    requestJson<ShiftSessionState>(`/api/folders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify(pin ? { pin } : {}),
    }),
  updateProtection: (partial: Partial<ProtectionConfig>, pin?: string) =>
    requestJson<ShiftSessionState>('/api/protection', {
      method: 'POST',
      body: JSON.stringify({ ...partial, pin }),
    }),
  setOwnerPin: (newPin: string, currentPin?: string) =>
    requestJson<ShiftSessionState>('/api/security/pin', {
      method: 'POST',
      body: JSON.stringify({ newPin, currentPin }),
    }),
  removeOwnerPin: (pin: string) =>
    requestJson<ShiftSessionState>('/api/security/pin/remove', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
  exportSettings: (pin?: string) =>
    requestJson<SettingsBackup>('/api/settings/export', {
      method: 'POST',
      body: JSON.stringify(pin ? { pin } : {}),
    }),
  importSettings: (backup: unknown, pin?: string) =>
    requestJson<ShiftSessionState>('/api/settings/import', {
      method: 'POST',
      body: JSON.stringify({ backup, pin }),
    }),
  pingActivity: () =>
    requestJson<ShiftSessionState>('/api/activity/ping', {
      method: 'POST',
    }),
  lockNow: () =>
    requestJson<ShiftSessionState>('/api/lock', {
      method: 'POST',
    }),
};
