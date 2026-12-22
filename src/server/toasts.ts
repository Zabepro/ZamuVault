/*
 * Windows notifications ("toasts").
 * A toast says what happened and to what ("New file in Downloads" / "CV.pdf"). Events that arrive
 * within a few seconds of each other (for example a folder of files copied at once, or the files
 * found when a shift continues after ZamuVault was closed) are shown as one summary toast, so the
 * operator is not flooded. The full list stays in the app's notification panel.
 *
 * Bundled into dist/server.cjs and used by electron-main.cjs, which shows the toast.
 */
import { DICTIONARIES } from '../shared/i18n';
import type { Language, NotificationItem, SettingId } from '../shared/types';

const TOAST_TEXT = {
  sw: {
    newFile: 'Faili mpya kwenye {folder}',
    newFolder: 'Folda mpya kwenye {folder}',
    newInstaller: 'Kisakinishi kimehifadhiwa kwenye {folder}',
    newApp: 'Programu mpya imesakinishwa',
    appUninstalled: 'Programu imeondolewa kwenye Windows',
    settingChanged: 'Mpangilio wa Windows umebadilika',
    browserAccount: 'Akaunti imeingia kwenye {browser}',
    whileClosed: 'Zilihifadhiwa ZamuVault ikiwa imezimwa',
    betweenShifts: 'Zilihifadhiwa kabla ya zamu hii',
    files: 'Faili {n}',
    summary: 'Matukio {n} mapya katika zamu',
    summaryBody: 'Faili: {files} · Programu: {apps} · Akaunti: {accounts}. Bofya kukagua.',
  },
  en: {
    newFile: 'New file in {folder}',
    newFolder: 'New folder in {folder}',
    newInstaller: 'Installer saved in {folder}',
    newApp: 'New app installed',
    appUninstalled: 'App uninstalled from Windows',
    settingChanged: 'A Windows setting changed',
    browserAccount: 'Account signed in to {browser}',
    whileClosed: 'Saved while ZamuVault was closed',
    betweenShifts: 'Saved before this shift',
    files: '{n} files',
    summary: '{n} new events in this shift',
    summaryBody: 'Files: {files} · Apps: {apps} · Accounts: {accounts}. Click to review.',
  },
} satisfies Record<Language, Record<string, string>>;

type ToastText = (typeof TOAST_TEXT)['sw'];

export interface Toast {
  title: string;
  body: string;
  /** The notification the app opens when the toast is clicked. */
  target: NotificationItem;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

function single(item: NotificationItem, text: ToastText): { title: string; body: string } | null {
  switch (item.titleKey) {
    case 'newFile': return { title: fill(text.newFile, { folder: item.detail }), body: item.subject };
    case 'newFolder': return { title: fill(text.newFolder, { folder: item.detail }), body: item.subject };
    case 'newInstaller': return { title: fill(text.newInstaller, { folder: item.detail }), body: item.subject };
    case 'newApp': return { title: text.newApp, body: item.subject };
    case 'appUninstalled': return { title: text.appUninstalled, body: item.subject };
    case 'settingChanged':
      return { title: text.settingChanged, body: DICTIONARIES[text === TOAST_TEXT.en ? 'en' : 'sw'].system.names[item.subject as SettingId] ?? item.subject };
    case 'browserAccount': return { title: fill(text.browserAccount, { browser: item.subject }), body: item.detail };
    case 'whileClosed':
    case 'betweenShifts':
      return { title: text[item.titleKey], body: (item.count ?? 1) > 1 ? fill(text.files, { n: item.count! }) : item.subject };
    default: return null; // Older kinds (browser opened/activity) are no longer shown as toasts.
  }
}

const TOAST_ACTION_TEXT = {
  sw: { openReview: 'Kagua', lock: 'Funga' },
  en: { openReview: 'Open review', lock: 'Lock' },
};

/** Labels of the buttons shown on a Windows toast. Action 0 opens the target, action 1 locks Windows. */
export function toastActions(lang: Language): { openReview: string; lock: string } {
  return TOAST_ACTION_TEXT[lang === 'en' ? 'en' : 'sw'];
}

/** One toast for a batch of notifications: the event itself when there is one, a summary otherwise. */
export function toastFor(items: NotificationItem[], lang: Language): Toast | null {
  const text = TOAST_TEXT[lang === 'en' ? 'en' : 'sw'];
  const shown = items.filter(item => single(item, text));
  if (shown.length === 0) return null;
  const target = shown[shown.length - 1];
  if (shown.length === 1) return { ...single(target, text)!, target };
  const count = (kind: NotificationItem['kind']) => shown.filter(item => item.kind === kind).length;
  return {
    title: fill(text.summary, { n: shown.length }),
    body: fill(text.summaryBody, { files: count('file'), apps: count('app'), accounts: count('browser') }),
    target,
  };
}

/** Collects notifications for `delayMs` after the first one, then hands the batch to `show`. */
export function createToastQueue(show: (items: NotificationItem[]) => void, delayMs = 2500) {
  let pending: NotificationItem[] = [];
  let timer: NodeJS.Timeout | null = null;
  const flush = () => {
    timer = null;
    const items = pending;
    pending = [];
    if (items.length) show(items);
  };
  return {
    add(item: NotificationItem) {
      pending.push(item);
      timer ??= setTimeout(flush, delayMs);
    },
    dispose() {
      if (timer) clearTimeout(timer);
      timer = null;
      pending = [];
    },
  };
}
