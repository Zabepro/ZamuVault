import type { DesktopUpdateStatus } from './shared/updates';
import type { DesktopAction, Language, NotificationItem, ThemeMode } from './shared/types';

export interface DesktopAppearance {
  lang: Language;
  theme: ThemeMode;
  /** False until the first-run welcome screen has been dismissed. */
  onboardingDone: boolean;
  /** The tick of the auto-lock countdown. */
  lockSound: boolean;
}

export interface DesktopSaveResult {
  ok: boolean;
  canceled?: boolean;
  path?: string;
}

export interface DesktopOpenResult {
  ok: boolean;
  canceled?: boolean;
  path?: string;
  content?: string;
}

declare global {
  interface Window {
    zamudeskDesktop?: {
      chooseFolder: () => Promise<string | null>;
      getFileIcon?: (target: string) => Promise<string | null>;
      getBrowserIcon?: (kind: 'chrome' | 'edge') => Promise<string | null>;
      getAppearance: () => DesktopAppearance | null;
      saveAppearance: (value: { lang: Language; theme: ThemeMode; onboardingDone?: boolean; lockSound?: boolean }) => void;
      saveTextFile?: (defaultName: string, content: string, kind: 'csv' | 'json') => Promise<DesktopSaveResult>;
      /** Saves the printable report as a PDF chosen in the Windows save dialog. */
      saveReportPdf?: (defaultName: string) => Promise<DesktopSaveResult>;
      openTextFile?: (kind: 'json') => Promise<DesktopOpenResult>;
      /** Null when the desktop bridge is not available (a browser preview of the interface). */
      getUpdateStatus?: () => Promise<DesktopUpdateStatus | null>;
      checkForUpdates?: () => Promise<DesktopUpdateStatus | null>;
      /** Starts the Store update; progress arrives through onUpdateStatus. */
      installUpdate?: () => Promise<DesktopUpdateStatus | null>;
      /** The "what's new" screen was seen. */
      markUpdateSeen?: () => Promise<DesktopUpdateStatus | null>;
      /** Desktop shortcut of a Store install: true/false, or null when the option is not offered. */
      getDesktopShortcut?: () => Promise<boolean | null>;
      /** Adds or removes the shortcut; returns whether it exists afterwards, or null on failure. */
      setDesktopShortcut?: (present: boolean) => Promise<boolean | null>;
      onUpdateStatus?: (listener: (status: DesktopUpdateStatus) => void) => () => void;
      onNotificationOpened: (listener: (item: NotificationItem) => void) => () => void;
      onAppearanceSaved: (listener: (saved: boolean) => void) => () => void;
      onAction?: (listener: (action: DesktopAction) => void) => () => void;
      markWindowReady: () => void;
    };
  }
}
