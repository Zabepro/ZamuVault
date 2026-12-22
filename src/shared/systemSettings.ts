import type { SettingId, SettingReading, SystemSetting } from './types';

/** The Windows settings ZamuVault compares during a shift, in the order they are shown. It never changes them. */
export const SETTING_IDS: SettingId[] = [
  'firewall', 'antivirus', 'tamper', 'uac', 'remoteDesktop', 'startup', 'proxy', 'dns', 'hosts', 'defaultBrowser',
];

/** ok: as recommended · risk: the computer is less safe · info: worth knowing, not a problem by itself. */
export type SettingLevel = 'ok' | 'risk' | 'info';

export function settingLevel(id: SettingId, reading: SettingReading): SettingLevel {
  switch (id) {
    case 'firewall':
    case 'antivirus':
    case 'tamper':
    case 'uac':
      return reading.value === 'on' ? 'ok' : 'risk';
    case 'remoteDesktop':
      return reading.value === 'on' ? 'risk' : 'ok';
    case 'proxy':
    case 'dns':
    case 'hosts':
      return reading.value === '' ? 'ok' : 'info';
    default:
      return 'ok';
  }
}

/** Entries that were added to and removed from a list setting (startup programs, DNS servers). */
export function listChanges(from: string[], to: string[]): { added: string[]; removed: string[] } {
  return { added: to.filter((item) => !from.includes(item)), removed: from.filter((item) => !to.includes(item)) };
}

/** Whether a change left the computer safer, less safe, or neither (a new startup program, for example). */
export function changeEffect(setting: SystemSetting): 'better' | 'worse' | 'neutral' {
  if (!setting.change) return 'neutral';
  const rank = { ok: 0, info: 1, risk: 2 };
  const difference = rank[settingLevel(setting.id, setting)] - rank[settingLevel(setting.id, setting.change.from)];
  return difference < 0 ? 'better' : difference > 0 ? 'worse' : 'neutral';
}

export const pendingSettings = (settings: SystemSetting[]): SystemSetting[] =>
  settings.filter((setting) => setting.change?.status === 'pending');
