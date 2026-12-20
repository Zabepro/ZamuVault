import { Bell, ClipboardCheck, Lock, Moon, Play, Sun } from 'lucide-react';
import type { Dictionary } from '../shared/i18n';
import { isHolidaySeason } from '../shared/seasonal';
import type { Language } from '../shared/types';
import { UpdateButton } from './UpdateButton';

interface TopBarProps {
  dict: Dictionary;
  sectionTitle: string;
  sectionDescription: string;
  lang: Language;
  resolvedTheme: 'light' | 'dark';
  shiftActive: boolean;
  unreadNotifications: number;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onStartShift: () => void;
  onOpenCleanWizard: () => void;
  onLockNow: () => void;
  onOpenUpdates: () => void;
  busy: boolean;
}

export function TopBar({
  dict,
  sectionTitle,
  sectionDescription,
  lang,
  resolvedTheme,
  shiftActive,
  unreadNotifications,
  notificationsOpen,
  onToggleNotifications,
  onChangeLanguage,
  onToggleTheme,
  onStartShift,
  onOpenCleanWizard,
  onLockNow,
  onOpenUpdates,
  busy,
}: TopBarProps) {
  const themeLabel = resolvedTheme === 'dark' ? dict.ui.themeToLight : dict.ui.themeToDark;
  const showHolidayAccent = isHolidaySeason(new Date());
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line bg-canvas/90 px-4 py-3.5 backdrop-blur sm:px-6 lg:px-8">
      {showHolidayAccent && <span aria-hidden="true" className="zv-seasonal-accent absolute inset-x-0 bottom-0 h-0.5" />}
      <div className="min-w-0">
        <h1 className="truncate text-xl font-bold tracking-tight text-ink">{sectionTitle}</h1>
        <p className="hidden truncate text-[13px] text-ink-3 sm:block">{sectionDescription}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <UpdateButton dict={dict} onOpen={onOpenUpdates} />

        <div className="zv-seg" role="group" aria-label={dict.languageLabel}>
          {(['sw', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => onChangeLanguage(code)}
              lang={code}
              title={code === 'sw' ? 'Kiswahili' : 'English'}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          className="zv-btn zv-icon-btn"
        >
          {resolvedTheme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={onToggleNotifications}
          aria-expanded={notificationsOpen}
          aria-label={`${dict.topBar.notificationsBtn}${unreadNotifications ? ` (${unreadNotifications})` : ''}`}
          title={dict.topBar.notificationsBtn}
          className="zv-btn zv-icon-btn relative"
        >
          <Bell size={17} aria-hidden="true" />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-canvas bg-danger px-1 font-mono text-[10px] font-bold text-white tabular-nums">
              {unreadNotifications > 99 ? '99+' : unreadNotifications}
            </span>
          )}
        </button>

        <button type="button" disabled={busy} onClick={onLockNow} className="zv-btn">
          <Lock size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{dict.shiftStatus.lockNow}</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={shiftActive ? onOpenCleanWizard : onStartShift}
          className="zv-btn-primary lg:hidden"
        >
          {shiftActive ? <ClipboardCheck size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {shiftActive ? dict.topBar.cleanWizardBtn : dict.shiftStatus.startShift}
        </button>
      </div>
    </header>
  );
}
