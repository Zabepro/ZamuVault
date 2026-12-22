import { AppWindow, BellOff, CheckCheck, ChevronRight, FolderClock, FolderPlus, PackageMinus, ShieldAlert, Trash2, UserRound, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { formatRelativeTime } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import { describeNotification } from '../shared/notifications';
import type { Language, NavSection, NotificationItem } from '../shared/types';
import { BrowserIcon, FileTypeIcon } from './ui';

interface NotificationCenterDrawerProps {
  dict: Dictionary;
  lang: Language;
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onClear: (id: string) => void;
  onClearAll: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export function NotificationIcon({ item, size = 30 }: { item: NotificationItem; size?: number }) {
  const tile = (icon: ReactNode, tone: string) => (
    <span className="zv-tile rounded-lg" style={{ width: size, height: size }} data-tone={tone} aria-hidden="true">{icon}</span>
  );
  if (item.titleKey === 'newFolder') return tile(<FolderPlus size={size * 0.53} />, 'warn');
  if (item.titleKey === 'whileClosed' || item.titleKey === 'betweenShifts') return tile(<FolderClock size={size * 0.53} />, 'warn');
  if (item.titleKey === 'newFile' || item.titleKey === 'newInstaller') return <FileTypeIcon name={item.subject} size={size - 4} />;
  if (item.kind === 'browser') {
    const edge = /edge/i.test(item.subject) || item.targetId?.startsWith('edge');
    return (
      <span className="relative inline-flex">
        <BrowserIcon kind={edge ? 'edge' : 'chrome'} size={size - 4} />
        {item.titleKey !== 'browserOpened' && (
          <span className="absolute -right-1 -bottom-1 grid h-4 w-4 place-items-center rounded-full border border-surface bg-accent text-white">
            <UserRound size={10} strokeWidth={2.5} />
          </span>
        )}
      </span>
    );
  }
  if (item.titleKey === 'settingChanged') return tile(<ShieldAlert size={size * 0.53} />, 'warn');
  if (item.titleKey === 'appUninstalled') return tile(<PackageMinus size={size * 0.53} />, 'warn');
  return tile(<AppWindow size={size * 0.53} />, 'accent');
}

export function NotificationCenterDrawer({
  dict,
  lang,
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onClear,
  onClearAll,
  onSelectNotification,
}: NotificationCenterDrawerProps) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement;
    closeButton.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [open]);
  if (!open) return null;

  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const n = dict.notifications;
  const unreadCount = notifications.filter((item) => !item.read).length;

  const unread = notifications.filter((item) => !item.read);
  const read = notifications.filter((item) => item.read);
  const sectionLabel = (section: NavSection) =>
    section === 'files' ? dict.nav.files
      : section === 'apps' ? dict.nav.apps
        : section === 'browsers' ? dict.nav.browsers
          : section === 'settings' ? dict.nav.settings
            : section === 'reports' ? dict.nav.reports
              : dict.nav.overview;

  return (
    <div className="fixed inset-0 z-40 bg-black/10 dark:bg-black/30" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={n.title}
        onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
        onClick={(event) => event.stopPropagation()}
        className="zv-modal absolute top-16 right-4 flex max-h-[calc(100dvh-5rem)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden sm:right-6"
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold text-ink">{n.title}</h2>
          {unreadCount > 0 && <span className="zv-badge font-mono" data-tone="accent">{unreadCount}</span>}
          <button type="button" onClick={onClose} ref={closeButton} aria-label={dict.ui.closeLabel} className="zv-btn-ghost zv-sm zv-icon-btn ml-auto">
            <X size={17} aria-hidden="true" />
          </button>
        </header>

        {notifications.length > 0 && (
          <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-3 py-1.5">
            <button type="button" onClick={onMarkAllRead} disabled={unreadCount === 0} className="zv-btn-ghost zv-sm">
              <CheckCheck size={15} aria-hidden="true" />
              {n.markAllRead}
            </button>
            <button type="button" onClick={onClearAll} title={n.clearHint} className="zv-btn-ghost zv-sm zv-text-danger">
              <Trash2 size={15} aria-hidden="true" />
              {n.clearAll}
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span className="zv-tile h-12 w-12 rounded-2xl"><BellOff size={22} aria-hidden="true" /></span>
              <p className="text-sm text-ink-3">{n.empty}</p>
            </div>
          ) : (
            <>
              {[{ label: n.unreadLabel, items: unread }, { label: n.earlierLabel, items: read }]
                .filter((group) => group.items.length > 0)
                .map((group) => (
                  <section key={group.label}>
                    <h3 className="sticky top-0 z-10 border-b border-line bg-surface-2 px-5 py-1.5 text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
                      {group.label}
                    </h3>
                    <ul className="zv-divider">
                      {group.items.map((item) => {
                        const text = describeNotification(item, dict);
                        return (
                          <li key={item.id} className={`relative ${item.read ? '' : 'bg-accent-soft/40'}`}>
                            <button
                              type="button"
                              onClick={() => onSelectNotification(item)}
                              className="flex w-full items-start gap-3 py-3.5 pr-12 pl-5 text-left transition-colors hover:bg-surface-2"
                            >
                              <span className="mt-0.5 shrink-0"><NotificationIcon item={item} /></span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                  <span className={`truncate text-xs ${item.read ? 'text-ink-3' : 'font-semibold text-ink-2'}`}>{text.title}</span>
                                  <span className="shrink-0 text-[11px] text-ink-3">{formatRelativeTime(item.createdAt, locale)}</span>
                                </span>
                                <span className="block truncate text-sm font-semibold text-ink" title={text.subject}>{text.subject}</span>
                                {text.detail && <span className="block truncate text-xs text-ink-3">{text.detail}</span>}
                                <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-semibold text-accent-ink">
                                  {n.openSection}: {sectionLabel(item.targetSection)}
                                  <ChevronRight size={13} aria-hidden="true" />
                                </span>
                              </span>
                            </button>
                            {!item.read && <span className="pointer-events-none absolute top-5 left-2 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
                            <button
                              type="button"
                              onClick={() => onClear(item.id)}
                              aria-label={`${n.clearOne}: ${text.subject}`}
                              title={n.clearOne}
                              className="zv-btn-ghost zv-sm zv-icon-btn absolute top-1/2 right-2.5 -translate-y-1/2"
                            >
                              <X size={15} aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
