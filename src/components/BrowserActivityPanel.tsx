import { CheckCheck, ChevronDown, CircleCheck, Lock, LogOut, RefreshCw, ScanEye, UserRound } from 'lucide-react';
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
  onClearSessions: (ids: string[]) => void;
  onClearAll: () => void;
  onOpenProfile: (id: string, action: BrowserProfileAction) => Promise<boolean>;
  busy: boolean;
}

const BROWSERS: Array<[BrowserKind, string]> = [
  ['chrome', 'Google Chrome'],
  ['edge', 'Microsoft Edge'],
];

/** All accounts of one browser profile: signing out works on the whole profile. */
interface ProfileGroup {
  key: string;
  accounts: BrowserAccountSummary[];
  open: boolean;
  status: BrowserAccountSummary['status'];
}

function groupProfiles(sessions: BrowserAccountSummary[]): ProfileGroup[] {
  const groups = new Map<string, BrowserAccountSummary[]>();
  for (const session of sessions) {
    const key = `${session.browser}:${session.profileFolder}`;
    groups.set(key, [...(groups.get(key) ?? []), session]);
  }
  return [...groups].map(([key, accounts]) => ({
    key,
    accounts,
    open: accounts.some((account) => account.open),
    status: accounts.some((account) => account.status === 'detected')
      ? 'detected'
      : accounts.some((account) => account.status === 'cleared') ? 'cleared' : 'idle',
  }));
}

export function BrowserActivityPanel({
  dict,
  lang,
  browsers,
  reviewTarget,
  onToggleAutoDetect,
  onRefresh,
  onClearSessions,
  onClearAll,
  onOpenProfile,
  busy,
}: BrowserActivityPanelProps) {
  // The profile being signed out; its accounts are kept, so the dialog can show which ones are gone.
  const [signOut, setSignOut] = useState<BrowserAccountSummary[] | null>(null);
  const t = dict.browsers;
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const [showIdle, setShowIdle] = useState(false);
  // Profiles on screen first, then those opened earlier in this shift. The rest exist on this computer only.
  const profiles = groupProfiles(browsers.sessions);
  const used = profiles
    .filter((profile) => profile.status !== 'idle')
    .sort((a, b) => Number(b.open) - Number(a.open));
  const idle = profiles.filter((profile) => profile.status === 'idle');
  const isTarget = (profile: ProfileGroup) => profile.accounts.some((account) => account.id === reviewTarget);
  const rows = showIdle || idle.some(isTarget) ? [...used, ...idle] : used;
  const detectedCount = profiles.filter((profile) => profile.status === 'detected').length;
  const checkedText = browsers.lastCheckedAt
    ? fill(dict.ui.lastChecked, { time: formatRelativeTime(browsers.lastCheckedAt, locale) })
    : dict.ui.notChecked;

  return (
    <div className="@container space-y-6">
      {/* Browser status and detection */}
      <section aria-labelledby="browsers-status-heading" className="zv-card overflow-hidden">
        <div className="p-5 sm:p-6">
          <SectionHeader
            id="browsers-status-heading"
            icon={ScanEye}
            tone={browsers.autoDetectEnabled ? 'accent' : 'neutral'}
            title={dict.ui.detectionTitle}
            description={`${dict.ui.detectionDesc} ${checkedText}`}
            actions={
              <>
                <button type="button" disabled={busy} onClick={onRefresh} className="zv-btn zv-sm">
                  <RefreshCw size={15} aria-hidden="true" />
                  {t.refreshBtn}
                </button>
                <Switch
                  checked={browsers.autoDetectEnabled}
                  label={t.autoDetectLabel}
                  disabled={busy}
                  onChange={onToggleAutoDetect}
                />
              </>
            }
          />
          <div className="mt-5 grid gap-3 @2xl:grid-cols-2">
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
                    {browsers.autoDetectEnabled && browser.running && (
                      <p className="truncate text-xs font-semibold text-ink-2">
                        {!browser.openProfiles ? t.openNow : browser.openProfiles.length
                          ? fill(t.openProfilesLine, { names: browser.openProfiles.map((profile) => profile.name).join(', ') })
                          : t.guestWindow}
                      </p>
                    )}
                    <p className="text-xs text-ink-3">
                      {!browser.installed
                        ? t.missingLabel
                        : browser.knownProfilesCount === 1
                          ? t.knownProfilesOne
                          : fill(t.knownProfiles, { n: browser.knownProfilesCount ?? 0 })}
                    </p>
                  </div>
                  <span className="zv-badge" data-tone={tone}>{status}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="space-y-2.5 border-t border-line bg-surface-2 px-5 py-3.5 sm:px-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {t.neverReadList.map((item) => (
              <li key={item} className="flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
                <Lock size={13} aria-hidden="true" className="shrink-0 text-ok" />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-ink-3">{t.webAppsHint} {t.downloadsHint}</p>
        </div>
      </section>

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
        {rows.length === 0 ? (
          <div className="border-t border-line">
            <EmptyState
              icon={UserRound}
              title={idle.length > 0 ? t.noneOpenTitle : t.emptyTitle}
              description={idle.length > 0 ? t.noneOpenDesc : t.emptyDesc}
            />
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
                {rows.map((profile) => {
                  const [first] = profile.accounts;
                  const target = isTarget(profile);
                  return (
                    <tr
                      key={profile.key}
                      id={target ? 'review-' + reviewTarget : undefined}
                      tabIndex={target ? -1 : undefined}
                      className={target ? 'review-highlight' : undefined}
                    >
                      <td className="w-full max-w-0 min-w-44">
                        <div className="flex items-center gap-3">
                          <BrowserIcon kind={first.browser} size={28} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{first.profileName}</p>
                            <p className="truncate text-xs text-ink-3">{first.browserLabel} · {first.profileFolder}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden font-mono text-xs whitespace-nowrap text-ink-2 @2xl:table-cell">
                        <ul className="space-y-0.5">
                          {profile.accounts.map((account) => <li key={account.id}>{account.maskedIdentity || '—'}</li>)}
                        </ul>
                      </td>
                      <td>
                        <div className="flex flex-col items-start gap-1">
                          {profile.open && <span className="zv-badge" data-tone="accent"><span className="zv-live-dot" />{t.openNow}</span>}
                          {profile.status === 'cleared' ? (
                            <span className="zv-badge" data-tone="ok"><CircleCheck size={12} aria-hidden="true" />{t.statusCleared}</span>
                          ) : profile.status === 'idle' ? (
                            <span className="zv-badge">{t.statusIdle}</span>
                          ) : !profile.open && (
                            <span className="zv-badge" data-tone="warn">{t.usedInShift}</span>
                          )}
                        </div>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {profile.status === 'detected' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onClearSessions(profile.accounts.map((account) => account.id))}
                              className="zv-btn-ghost zv-sm"
                              title={t.clearSessionBtn}
                              aria-label={`${t.clearSessionBtn}: ${first.profileName}`}
                            >
                              <CheckCheck size={15} aria-hidden="true" />
                              <span className="hidden @4xl:inline">{t.clearSessionBtn}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setSignOut(profile.accounts)}
                            className={profile.status === 'idle' ? 'zv-btn zv-sm' : 'zv-btn-primary zv-sm'}
                          >
                            <LogOut size={15} aria-hidden="true" />
                            {t.signOutBtn}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {idle.length > 0 && (
          <div className="border-t border-line p-2">
            <button type="button" aria-expanded={showIdle} onClick={() => setShowIdle((current) => !current)} className="zv-btn-ghost zv-sm w-full justify-center">
              <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${showIdle ? 'rotate-180' : ''}`} />
              {showIdle ? t.hideIdle : fill(t.showIdle, { n: idle.length })}
            </button>
          </div>
        )}
      </section>

      {signOut && (
        <BrowserSignOutModal
          dict={dict}
          accounts={signOut}
          remainingIds={signOut.filter((account) => browsers.sessions.some((session) => session.id === account.id)).map((account) => account.id)}
          onOpen={(action) => onOpenProfile(signOut[0].id, action)}
          onMarkReviewed={() => {
            onClearSessions(signOut.map((account) => account.id));
            setSignOut(null);
          }}
          onRefresh={onRefresh}
          onClose={() => setSignOut(null)}
        />
      )}
    </div>
  );
}
