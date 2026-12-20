import { CheckCheck, CircleCheck, Lock, LogOut, RefreshCw, ScanEye, UserRound } from 'lucide-react';
import { useState } from 'react';
import type { BrowserProfileAction } from '../shared/browserSignOut';
import { BrowserSignOutModal } from './BrowserSignOutModal';
import { formatRelativeTime } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import type { BrowserAccountSummary, BrowserKind, BrowserMonitorState, Language } from '../shared/types';
import { BrowserIcon, EmptyState, SectionHeader, Switch, fill } from './ui';

interface BrowserActivityPanelProps {
  dict: Dictionary;
  lang: Language;
  browsers: BrowserMonitorState;
  reviewTarget?: string;
  onToggleAutoDetect: (enabled: boolean) => void;
  onRefresh: () => void;
  onClearSession: (id: string) => void;
  onClearAll: () => void;
  onOpenProfile: (id: string, action: BrowserProfileAction) => Promise<boolean>;
  busy: boolean;
}

const BROWSERS: Array<[BrowserKind, string]> = [
  ['chrome', 'Google Chrome'],
  ['edge', 'Microsoft Edge'],
];

export function BrowserActivityPanel({
  dict,
  lang,
  browsers,
  reviewTarget,
  onToggleAutoDetect,
  onRefresh,
  onClearSession,
  onClearAll,
  onOpenProfile,
  busy,
}: BrowserActivityPanelProps) {
  // The session being signed out; kept after a re-check so the dialog can confirm it is gone.
  const [signOut, setSignOut] = useState<BrowserAccountSummary | null>(null);
  const liveSignOut = signOut ? browsers.sessions.find((session) => session.id === signOut.id) : undefined;
  const t = dict.browsers;
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const detectedCount = browsers.sessions.filter((session) => session.status === 'detected').length;
  const checkedText = browsers.lastCheckedAt
    ? fill(dict.ui.lastChecked, { time: formatRelativeTime(browsers.lastCheckedAt, locale) })
    : dict.ui.notChecked;

  return (
    <div className="@container space-y-6">
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* Browser status */}
        <section aria-labelledby="browsers-status-heading" className="zv-card p-5 sm:p-6">
          <SectionHeader
            id="browsers-status-heading"
            title={t.title}
            description={checkedText}
            actions={
              <button type="button" disabled={busy} onClick={onRefresh} className="zv-btn zv-sm">
                <RefreshCw size={15} aria-hidden="true" />
                {t.refreshBtn}
              </button>
            }
          />
          <div className="mt-5 grid gap-3">
            {BROWSERS.map(([kind, label]) => {
              const browser = browsers[kind];
              const id = 'browser-' + kind;
              const tone = !browsers.autoDetectEnabled || !browsers.lastCheckedAt
                ? undefined
                : !browser.installed ? undefined : browser.running ? 'warn' : 'ok';
              const status = !browsers.autoDetectEnabled
                ? t.autoDetectOff
                : !browsers.lastCheckedAt
                  ? t.waitingForStatus
                  : !browser.installed
                    ? t.missingLabel
                    : browser.running ? t.runningLabel : t.stoppedLabel;
              return (
                <div
                  key={kind}
                  id={'review-' + id}
                  tabIndex={reviewTarget === id ? -1 : undefined}
                  className={`flex items-center gap-3.5 rounded-xl border border-line bg-surface-2 p-4 ${reviewTarget === id ? 'review-highlight' : ''}`}
                >
                  <BrowserIcon kind={kind} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{label}</p>
                    <p className="text-xs text-ink-3">
                      {browser.installed ? browser.activeProfilesCount === 1 ? dict.ui.profilesCountOne : fill(dict.ui.profilesCount, { n: browser.activeProfilesCount }) : t.missingLabel}
                    </p>
                  </div>
                  <span className="zv-badge" data-tone={tone}>{status}</span>
                </div>
              );
            })}
          </div>
          <ul className="mt-4 space-y-1 text-xs leading-relaxed text-ink-3">
            <li>{t.webAppsHint}</li>
            <li>{t.downloadsHint}</li>
          </ul>
        </section>

        {/* Detection and privacy */}
        <section aria-labelledby="browser-privacy-heading" className="zv-card p-5 sm:p-6">
          <SectionHeader
            id="browser-privacy-heading"
            icon={ScanEye}
            tone={browsers.autoDetectEnabled ? 'accent' : 'neutral'}
            title={dict.ui.detectionTitle}
            description={dict.ui.detectionDesc}
            actions={
              <Switch
                checked={browsers.autoDetectEnabled}
                label={t.autoDetectLabel}
                disabled={busy}
                onChange={onToggleAutoDetect}
              />
            }
          />
          <ul className="mt-5 space-y-2.5">
            {t.neverReadList.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-ink-2">
                <span className="zv-tile h-7 w-7 rounded-lg" data-tone="ok">
                  <Lock size={14} aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Profiles */}
      <section aria-labelledby="browsers-profiles-heading" className="zv-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <h2 id="browsers-profiles-heading" className="text-[15px] font-semibold text-ink">{dict.ui.profilesTitle}</h2>
            {detectedCount > 0 && <span className="zv-badge" data-tone="warn">{detectedCount}</span>}
          </div>
          {detectedCount > 0 && (
            <button type="button" disabled={busy} onClick={onClearAll} className="zv-btn zv-sm">
              <CheckCheck size={15} aria-hidden="true" />
              {t.clearAllBtn}
            </button>
          )}
        </div>
        {browsers.sessions.length === 0 ? (
          <div className="border-t border-line">
            <EmptyState icon={UserRound} title={t.emptyTitle} description={t.emptyDesc} />
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-line">
            <table className="zv-table">
              <thead>
                <tr>
                  <th>{t.colProfile}</th>
                  <th className="hidden @2xl:table-cell">{t.colAccount}</th>
                  <th>{t.colStatus}</th>
                  <th className="text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {browsers.sessions.map((session) => (
                  <tr
                    key={session.id}
                    id={'review-' + session.id}
                    tabIndex={reviewTarget === session.id ? -1 : undefined}
                    className={reviewTarget === session.id ? 'review-highlight' : undefined}
                  >
                    <td className="w-full max-w-0 min-w-52">
                      <div className="flex items-center gap-3">
                        <BrowserIcon kind={session.browser} size={26} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{session.profileName}</p>
                          <p className="truncate text-xs text-ink-3">{session.browserLabel} · {session.profileFolder}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden font-mono text-xs whitespace-nowrap text-ink-2 @2xl:table-cell">
                      {session.maskedIdentity || '—'}
                    </td>
                    <td>
                      {session.status === 'detected' ? (
                        <span className="zv-badge" data-tone="warn">{t.statusDetected}</span>
                      ) : (
                        <span className="zv-badge" data-tone="ok"><CircleCheck size={12} aria-hidden="true" />{t.statusCleared}</span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setSignOut(session)}
                          className="zv-btn-primary zv-sm"
                        >
                          <LogOut size={15} aria-hidden="true" />
                          {t.signOutBtn}
                        </button>
                        {session.status === 'detected' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onClearSession(session.id)}
                            className="zv-btn zv-sm"
                            title={t.clearSessionBtn}
                            aria-label={t.clearSessionBtn}
                          >
                            <CheckCheck size={15} aria-hidden="true" />
                            <span className="hidden @3xl:inline">{t.clearSessionBtn}</span>
                          </button>
                        ) : (
                          <span className="hidden text-xs whitespace-nowrap text-ink-3 @2xl:inline">{formatRelativeTime(session.detectedAt, locale)}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {signOut && (
        <BrowserSignOutModal
          key={signOut.id}
          dict={dict}
          lang={lang}
          session={liveSignOut ?? signOut}
          browserOpen={browsers[signOut.browser].running}
          signedOut={!liveSignOut && !!browsers.lastCheckedAt}
          onOpen={(action) => onOpenProfile(signOut.id, action)}
          onMarkReviewed={() => {
            onClearSession(signOut.id);
            setSignOut(null);
          }}
          onRefresh={onRefresh}
          onClose={() => setSignOut(null)}
        />
      )}
    </div>
  );
}
