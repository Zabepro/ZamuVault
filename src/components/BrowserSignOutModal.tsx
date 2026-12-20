import { CheckCheck, CircleCheck, Eraser, ExternalLink, Globe, LoaderCircle, LogOut, RefreshCw, ShieldCheck, UserRoundX, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BrowserProfileAction } from '../shared/browserSignOut';
import { formatRelativeTime } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import type { BrowserAccountSummary, Language } from '../shared/types';
import { BrowserIcon, fill } from './ui';

interface BrowserSignOutModalProps {
  dict: Dictionary;
  lang: Language;
  session: BrowserAccountSummary;
  browserOpen: boolean;
  /** The account no longer shows in this profile (checked after signing out). */
  signedOut: boolean;
  /** Opens the browser's own page in this profile; resolves to whether it opened. */
  onOpen: (action: BrowserProfileAction) => Promise<boolean>;
  onMarkReviewed: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

/**
 * Signing someone out of a detected browser profile without leaving ZamuVault: each choice opens
 * the browser's own page in that profile (account settings, the provider's sign-out page, or
 * Clear browsing data). ZamuVault itself never reads or deletes passwords, cookies or history.
 */
export function BrowserSignOutModal({
  dict,
  lang,
  session,
  browserOpen,
  signedOut,
  onOpen,
  onMarkReviewed,
  onRefresh,
  onClose,
}: BrowserSignOutModalProps) {
  const t = dict.browsers;
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const [opened, setOpened] = useState<BrowserProfileAction[]>([]);
  const [pending, setPending] = useState<BrowserProfileAction | null>(null);
  const [failed, setFailed] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const browser = session.browserLabel;

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  const open = async (action: BrowserProfileAction) => {
    setPending(action);
    setFailed(false);
    const ok = await onOpen(action);
    setPending(null);
    if (ok) setOpened((current) => (current.includes(action) ? current : [...current, action]));
    else setFailed(true);
  };

  const actions: Array<{ id: BrowserProfileAction; icon: LucideIcon; title: string; desc: string }> = [
    {
      id: 'web',
      icon: Globe,
      title: session.browser === 'chrome' ? t.actionWebTitleChrome : t.actionWebTitleEdge,
      desc: session.browser === 'chrome' ? t.actionWebDescChrome : t.actionWebDescEdge,
    },
    { id: 'clear', icon: Eraser, title: t.actionClearTitle, desc: t.actionClearDesc },
    { id: 'account', icon: UserRoundX, title: t.actionAccountTitle, desc: t.actionAccountDesc },
  ];

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signout-title"
      aria-describedby="signout-description"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="zv-modal max-w-lg">
        <div className="space-y-5 p-6">
          <div className="flex items-start gap-3.5">
            <span className="zv-tile h-11 w-11 rounded-xl" data-tone="accent">
              <LogOut size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <h2 id="signout-title" className="text-lg font-bold text-ink">{t.signOutTitle}</h2>
              <p id="signout-description" className="text-sm leading-relaxed text-ink-3">
                {fill(t.signOutDesc, { browser })}
              </p>
            </div>
            <button
              type="button"
              ref={closeButton}
              onClick={onClose}
              aria-label={t.closeBtn}
              className="zv-btn-ghost zv-sm zv-icon-btn shrink-0"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* The profile: where the account is signed in */}
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3.5">
            <BrowserIcon kind={session.browser} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{session.profileName}</p>
              <p className="truncate text-xs text-ink-3">
                {browser} · {session.profileFolder}
                {session.maskedIdentity ? <> · <span className="font-mono">{session.maskedIdentity}</span></> : null}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <span className="zv-badge">{fill(t.detectedAtLabel, { time: formatRelativeTime(session.detectedAt, locale) })}</span>
                {session.syncActive && <span className="zv-badge" data-tone="accent"><RefreshCw size={11} aria-hidden="true" />{t.syncOn}</span>}
                {browserOpen && <span className="zv-badge" data-tone="warn">{t.browserOpenNow}</span>}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {actions.map(({ id, icon: Icon, title, desc }) => {
              const done = opened.includes(id);
              return (
                <div key={id} className="zv-signout-action" data-opened={done || undefined}>
                  <span className="zv-tile h-9 w-9 shrink-0 rounded-xl" data-tone={done ? 'ok' : 'neutral'}>
                    {done ? <CircleCheck size={17} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      {title}
                      {done && <span className="zv-badge" data-tone="ok">{t.openedLabel}</span>}
                    </p>
                    <p className="text-xs leading-relaxed text-ink-3">{desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={pending !== null}
                    onClick={() => void open(id)}
                    className="zv-btn zv-sm shrink-0"
                  >
                    {pending === id
                      ? <LoaderCircle size={15} className="zv-scan-spin" aria-hidden="true" />
                      : <ExternalLink size={15} aria-hidden="true" />}
                    {t.openBtn}
                  </button>
                </div>
              );
            })}
          </div>

          {signedOut && (
            <p role="status" className="flex items-center gap-2 rounded-xl bg-ok-soft px-3.5 py-2.5 text-sm font-medium text-ok">
              <CircleCheck size={16} aria-hidden="true" />
              {t.signedOutConfirmed}
            </p>
          )}

          {failed && (
            <p role="alert" className="text-sm text-danger">{dict.errors.browserOpenFailed}</p>
          )}

          <div className="zv-well flex items-start gap-2.5 p-3">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-ink">{t.guestTipTitle}</p>
              <p className="text-ink-3">{t.guestTipDesc}</p>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
          <button type="button" onClick={onRefresh} className="zv-btn">
            <RefreshCw size={15} aria-hidden="true" />
            {t.refreshBtn}
          </button>
          {session.status === 'detected' && !signedOut && (
            <button type="button" onClick={onMarkReviewed} className="zv-btn-primary">
              <CheckCheck size={16} aria-hidden="true" />
              {t.signOutDone}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
