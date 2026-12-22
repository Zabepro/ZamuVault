import type { Dictionary } from './i18n';
import type { ActivityEntry, ActivityKind, SettingId, SettingReading, SystemSetting } from './types';
import { listChanges } from './systemSettings';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

export type ActivityGroup = 'files' | 'apps' | 'browsers' | 'computer';

export function activityGroup(kind: ActivityKind): ActivityGroup {
  if (kind.startsWith('file')) return 'files';
  if (kind.startsWith('app') || kind.startsWith('setting')) return 'apps';
  if (kind.startsWith('browser') || kind.startsWith('account')) return 'browsers';
  return 'computer';
}

export interface ActivityText {
  title: string;
  subject: string;
  detail: string;
}

/** Describes one line of the record in the current language. */
export function describeActivity(entry: ActivityEntry, dict: Dictionary): ActivityText {
  const name = entry.kind.startsWith('setting')
    ? dict.system.names[entry.subject as SettingId] ?? entry.subject ?? ''
    : entry.subject ?? '';
  const more = (entry.count ?? 1) - 1;
  return {
    title: dict.records.kinds[entry.kind],
    subject: more > 0 ? `${name} ${fill(dict.records.andMore, { n: more })}` : name,
    detail: entry.detail ?? '',
  };
}

/** The value of a Windows setting in words: "On", "3 programs", "8.8.8.8". */
export function settingValue(id: SettingId, reading: SettingReading, dict: Dictionary): string {
  const s = dict.system;
  switch (id) {
    case 'startup': return fill(s.programs, { n: reading.items.length });
    case 'hosts': return reading.value === '' ? s.standard : fill(s.lines, { n: reading.items.length });
    case 'proxy':
    case 'dns': return reading.value === '' ? s.standard : reading.items.join(', ');
    case 'defaultBrowser': return reading.items[0] ?? reading.value;
    // Another maker's firewall is named; the Windows one is not.
    case 'firewall': return [reading.value === 'on' ? s.on : s.off, ...reading.items].join(' · ');
    default: return reading.value === 'on' ? s.on : s.off;
  }
}

/** What changed since the shift started, or null. Lists name what was added and removed. */
export function settingChange(setting: SystemSetting, dict: Dictionary): string | null {
  if (!setting.change) return null;
  const { added, removed } = listChanges(setting.change.from.items, setting.items);
  const from = settingValue(setting.id, setting.change.from, dict);
  const to = settingValue(setting.id, setting, dict);
  // Names say more than "15 programs → 15 programs".
  const list = setting.id === 'startup' || setting.id === 'dns' || from === to;
  if (list && (added.length > 0 || removed.length > 0)) {
    return [
      added.length > 0 ? fill(dict.system.added, { names: added.join(', ') }) : '',
      removed.length > 0 ? fill(dict.system.removed, { names: removed.join(', ') }) : '',
    ].filter(Boolean).join(' · ');
  }
  return from === to ? dict.system.contentChanged : fill(dict.system.changedTo, { from, to });
}
