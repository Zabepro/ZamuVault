import type { Dictionary } from './i18n';
import type { NotificationItem } from './types';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

export interface NotificationText {
  /** What happened, for example "New file in Downloads". */
  title: string;
  /** The file, folder, app or browser it is about. */
  subject: string;
  /** One supporting line, or an empty string. */
  detail: string;
}

/** Describes a notification in the current language. */
export function describeNotification(item: NotificationItem, dict: Dictionary): NotificationText {
  const n = dict.notifications;
  switch (item.titleKey) {
    case 'newFile':
      return { title: fill(n.newFileTitle, { folder: item.detail }), subject: item.subject, detail: '' };
    case 'newFolder': {
      const count = item.count ?? 1;
      return {
        title: fill(n.newFolderTitle, { folder: item.detail }),
        subject: item.subject,
        detail: count === 1 ? n.folderFilesOne : fill(n.folderFiles, { n: count }),
      };
    }
    case 'newInstaller':
      return { title: fill(n.newInstallerTitle, { folder: item.detail }), subject: item.subject, detail: '' };
    case 'newApp':
      return { title: n.newAppTitle, subject: item.subject, detail: item.detail };
    case 'browserAccount':
      return { title: fill(n.browserAccountTitle, { browser: item.subject }), subject: item.detail, detail: '' };
    case 'browserActivity':
      return { title: n.browserActivityTitle, subject: item.subject, detail: item.detail };
    default:
      return { title: n.browserOpenedTitle, subject: item.subject, detail: item.detail };
  }
}
