import { ArrowUpCircle, CircleCheck, CloudDownload, RefreshCw, Store, TriangleAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updaterBridge, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import type { Language } from '../shared/types';
import type { DesktopUpdateStatus } from '../shared/updates';
import { fill } from './ui';

const timeText = (iso: string, lang: Language) =>
  new Date(iso).toLocaleTimeString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { hour: '2-digit', minute: '2-digit' });

const dateText = (iso: string, lang: Language) =>
  new Date(iso).toLocaleDateString(lang === 'sw' ? 'sw-TZ' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function updateErrorMessage(status: DesktopUpdateStatus, dict: Dictionary): string {
  const s = dict.updates;
  switch (status.errorCode) {
    case 'offline':
      return s.errorOffline;
    case 'invalidManifest':
      return s.errorInvalid;
    case 'downloadFailed':
      return s.errorDownload;
    case 'checksumMismatch':
      return s.errorChecksum;
    case 'installFailed':
      return s.errorInstall;
    case 'feedMissing':
      return s.errorMissing;
    default:
      return s.errorGeneric;
  }
}

/**
 * The flat bar above the content that appears when a newer ZamuVault has been published.
 * The owner starts the update; after verification the app prepares the installer and restarts.
 */
export function UpdateBanner({ dict, lang, mobileOnly }: { dict: Dictionary; lang: Language; mobileOnly?: boolean }) {
  const status = useUpdateStatus();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const s = dict.updates;

  if (!status || status.managedByStore) return null;
  if (!['available', 'downloading', 'verifying', 'ready', 'installing'].includes(status.phase)) return null;
  if (status.latestVersion && dismissed === status.latestVersion) return null;

  const percent = Math.round(status.progress * 100);
  const version = status.latestVersion ?? '';
  const busy = ['downloading', 'verifying', 'installing'].includes(status.phase);

  const title = status.phase === 'ready'
    ? s.bannerReady
    : status.phase === 'downloading'
      ? fill(s.bannerDownloading, { percent })
      : status.phase === 'verifying'
        ? s.verifyingTitle
        : status.phase === 'installing'
          ? s.installingTitle
          : fill(s.bannerAvailable, { version });

  return (
    <section
      role="status"
      aria-live="polite"
      className={`overflow-hidden rounded-xl border border-accent/30 bg-accent-soft/70${mobileOnly ? ' lg:hidden' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <span className="zv-tile shrink-0 bg-surface/80 text-accent-ink">
          {status.phase === 'ready'
            ? <CircleCheck size={19} strokeWidth={1.9} aria-hidden="true" />
            : status.phase === 'downloading'
              ? <CloudDownload size={19} strokeWidth={1.9} aria-hidden="true" />
              : busy
                ? <RefreshCw size={19} strokeWidth={1.9} className="animate-spin" aria-hidden="true" />
              : <ArrowUpCircle size={19} strokeWidth={1.9} aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="text-[13px] leading-relaxed text-ink-2">
            {status.phase === 'ready'
              ? s.readyDesc
              : status.phase === 'verifying'
                ? s.verifyingDesc
                : status.phase === 'installing'
                  ? s.installingDesc
                  : s.restartHint}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status.phase === 'available' && (
            <button type="button" className="zv-btn-primary zv-sm" onClick={() => void updaterBridge.download()}>
              <CloudDownload size={15} aria-hidden="true" />
              {s.bannerAction}
            </button>
          )}
          {status.phase === 'ready' && (
            <button type="button" className="zv-btn-primary zv-sm" onClick={() => void updaterBridge.install()}>
              <RefreshCw size={15} aria-hidden="true" />
              {s.bannerAction}
            </button>
          )}
          {!busy && (
            <button
              type="button"
              className="zv-btn-ghost zv-sm"
              onClick={() => setDismissed(status.latestVersion)}
            >
              {s.laterBtn}
            </button>
          )}
        </div>
      </div>
      {busy && (
        <div
          className="zv-progress mx-4 mb-3"
          data-live="true"
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${Math.max(2, percent)}%` }} />
        </div>
      )}
    </section>
  );
}

/** One-time confirmation on the first launch after an update installed itself. */
const UPDATED_SEEN_KEY = 'zv.update.announced';

export function UpdatedNotice({ dict }: { dict: Dictionary }) {
  const status = useUpdateStatus();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!status?.justUpdated) return;
    let announced = false;
    try {
      announced = window.sessionStorage.getItem(UPDATED_SEEN_KEY) === '1';
    } catch {
      announced = false;
    }
    if (announced) return;
    try {
      window.sessionStorage.setItem(UPDATED_SEEN_KEY, '1');
    } catch {
      // Without session storage the notice shows once per reload, which is still harmless.
    }
    setVisible(true);
  }, [status?.justUpdated]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), 12000);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible || !status) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 rounded-xl border border-ok/30 bg-ok-soft px-4 py-3"
    >
      <CircleCheck size={18} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">
          {fill(dict.updates.updatedToast, { version: status.currentVersion })}
        </p>
        <p className="text-[13px] leading-relaxed text-ink-3">{dict.updates.updatedToastDesc}</p>
      </div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label={dict.ui.dismiss}
        className="zv-btn-ghost zv-sm zv-icon-btn shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/** The Settings card: current version, the newest published version and the update actions. */
export function UpdateSection({ dict, lang, version }: { dict: Dictionary; lang: Language; version: string }) {
  const updateStatus = useUpdateStatus();
  const [manualCheckPending, setManualCheckPending] = useState(false);
  const [manualCheckError, setManualCheckError] = useState(false);
  const [manualResult, setManualResult] = useState<DesktopUpdateStatus | null>(null);
  const s = dict.updates;
  useEffect(() => {
    if (updateStatus?.phase !== 'checking' && manualResult) setManualResult(null);
  }, [updateStatus, manualResult]);

  // A browser preview has no updater; Settings then only shows the version in the About card.
  if (!updaterBridge.available() || !updateStatus) return null;

  const status = updateStatus.phase === 'checking' && manualResult ? manualResult : updateStatus;
  const checking = manualCheckPending ||
    (updateStatus.phase === 'checking' && !manualResult && !manualCheckError);
  const percent = Math.round(status.progress * 100);
  const latest = status.latestVersion ?? status.currentVersion;
  const notes = status.notes[lang] ?? [];

  const checkNow = async () => {
    setManualCheckPending(true);
    setManualCheckError(false);
    setManualResult(null);
    const startedAt = Date.now();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        updaterBridge.check(),
        new Promise<never>((_resolve, reject) => {
          timeout = setTimeout(() => reject(new Error('The update check timed out.')), 15_000);
        }),
      ]);
      if (!result || result.phase === 'checking') {
        throw new Error('The update check did not return a final status.');
      }
      setManualResult(result);
    } catch (error) {
      console.error('Could not finish the manual update check:', error);
      setManualCheckError(true);
    } finally {
      if (timeout) clearTimeout(timeout);
      const remaining = Math.max(0, 1200 - (Date.now() - startedAt));
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      setManualCheckPending(false);
    }
  };

  const downloadUpdate = () => {
    void updaterBridge.download().catch((error: unknown) => {
      console.error('Could not download the update:', error);
    });
  };

  const state = (() => {
    if (status.managedByStore) {
      return (
        <div className="zv-well flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="zv-tile" data-tone="accent"><Store size={18} aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{s.storeTitle}</p>
              <p className="text-[13px] leading-relaxed text-ink-3">{s.storeDesc}</p>
            </div>
          </div>
          <button type="button" className="zv-btn zv-sm shrink-0" onClick={() => void updaterBridge.openStore()}>
            <Store size={15} aria-hidden="true" />
            {s.storeBtn}
          </button>
        </div>
      );
    }

    if (checking) {
      return (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="zv-well flex items-center gap-3 p-4"
        >
          <span className="zv-tile shrink-0" data-tone="accent">
            <RefreshCw size={18} className="animate-spin" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">{s.checkingBtn}</p>
            <div className="zv-progress mt-3" data-indeterminate="true" aria-hidden="true">
              <span />
            </div>
          </div>
        </div>
      );
    }

    if (manualCheckError) {
      return (
        <div role="alert" className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="zv-tile" data-tone="warn"><TriangleAlert size={18} aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{s.errorTitle}</p>
              <p className="text-[13px] leading-relaxed text-ink-3">{s.errorGeneric}</p>
            </div>
          </div>
          <button type="button" className="zv-btn zv-sm" onClick={() => void checkNow()}>
            <RefreshCw size={15} aria-hidden="true" />
            {s.retryBtn}
          </button>
        </div>
      );
    }

    if (status.phase === 'downloading') {
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-ink">{fill(s.downloadingTitle, { version: latest })}</p>
            <p className="font-mono text-xs text-ink-3 tabular-nums">
              {fill(s.downloadingHint, {
                done: `${Math.round(status.downloadedBytes / (1024 * 1024))} MB`,
                total: status.sizeBytes > 0 ? `${Math.round(status.sizeBytes / (1024 * 1024))} MB` : '—',
                percent,
              })}
            </p>
          </div>
          <div
            className="zv-progress"
            data-live="true"
            role="progressbar"
            aria-label={fill(s.downloadingTitle, { version: latest })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span style={{ width: `${Math.max(2, percent)}%` }} />
          </div>
        </div>
      );
    }

    if (status.phase === 'verifying' || status.phase === 'installing') {
      const verifying = status.phase === 'verifying';
      const title = verifying ? s.verifyingTitle : s.installingTitle;
      const description = verifying ? s.verifyingDesc : s.installingDesc;
      return (
        <div className="space-y-3" role="status" aria-live="polite">
          <div className="flex items-start gap-3">
            <span className="zv-tile" data-tone="accent">
              <RefreshCw size={18} className="animate-spin" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="text-[13px] leading-relaxed text-ink-3">{description}</p>
            </div>
            <span className="font-mono text-xs font-medium text-accent-ink tabular-nums">100%</span>
          </div>
          <div
            className="zv-progress"
            role="progressbar"
            aria-label={title}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={100}
          >
            <span style={{ width: '100%' }} />
          </div>
        </div>
      );
    }

    if (status.phase === 'ready') {
      return (
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <span className="zv-tile" data-tone="ok"><CircleCheck size={18} aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{s.readyTitle}</p>
              <p className="text-[13px] leading-relaxed text-ink-3">{s.readyDesc}</p>
            </div>
          </div>
          <p className="text-[13px] text-ink-3">{s.restartHint}</p>
          {status.errorCode && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2 text-[13px] text-warn">
              <TriangleAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              {updateErrorMessage(status, dict)}
            </p>
          )}
          <button type="button" className="zv-btn-primary" onClick={() => void updaterBridge.install()}>
            <RefreshCw size={16} aria-hidden="true" />
            {status.errorCode ? s.retryBtn : s.installBtn}
          </button>
        </div>
      );
    }

    if (status.phase === 'available') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="zv-tile" data-tone="accent"><ArrowUpCircle size={18} aria-hidden="true" /></span>
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                  {fill(s.availableTitle, { version })}
                  <span className="zv-badge" data-tone="accent">{s.newBadge}</span>
                </p>
                <p className="text-[13px] leading-relaxed text-ink-3">{s.availableDesc}</p>
                {status.releasedAt && (
                  <p className="mt-1 font-mono text-xs text-ink-3">{fill(s.releaseDate, { date: dateText(status.releasedAt, lang) })}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              className="zv-btn-primary"
              onClick={downloadUpdate}
            >
              <CloudDownload size={16} aria-hidden="true" />
              {s.bannerAction}
            </button>
          </div>
          {status.errorCode && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2 text-[13px] text-warn">
              <TriangleAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              {updateErrorMessage(status, dict)}
            </p>
          )}
          {notes.length > 0 && (
            <div className="zv-well p-4">
              <p className="text-xs font-semibold tracking-wide text-ink-3 uppercase">{s.notesTitle}</p>
              <ul className="mt-2 space-y-1.5">
                {notes.map((note) => (
                  <li key={note} className="flex gap-2 text-[13px] leading-relaxed text-ink-2">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    }

    if (status.phase === 'upToDate') {
      return (
        <div role="status" aria-live="polite" className="zv-well flex items-start gap-3 p-4">
          <span className="zv-tile shrink-0" data-tone="ok"><CircleCheck size={19} aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{s.upToDateTitle}</p>
            <p className="text-[13px] leading-relaxed text-ink-3">{s.upToDateDesc}</p>
            <p className="mt-1 font-mono text-xs text-ink-3">
              {status.checkedAt ? fill(s.checkedAt, { time: timeText(status.checkedAt, lang) }) : s.neverChecked}
            </p>
          </div>
        </div>
      );
    }

    if (status.phase === 'error') {
      return (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="zv-tile" data-tone="warn"><TriangleAlert size={18} aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">{s.errorTitle}</p>
              <p className="text-[13px] leading-relaxed text-ink-3">{updateErrorMessage(status, dict)}</p>
              {status.checkedAt && (
                <p className="mt-1 font-mono text-xs text-ink-3">{fill(s.checkedAt, { time: timeText(status.checkedAt, lang) })}</p>
              )}
            </div>
          </div>
          <button type="button" className="zv-btn zv-sm" onClick={() => void checkNow()}>
            <RefreshCw size={15} aria-hidden="true" />
            {s.retryBtn}
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-3">{s.neverChecked}</p>
        <button type="button" className="zv-btn zv-sm" onClick={() => void checkNow()}>
          <RefreshCw size={15} aria-hidden="true" />
          {s.checkBtn}
        </button>
      </div>
    );
  })();

  return (
    <section id="settings-updates" aria-labelledby="settings-updates-title" className="zv-card scroll-mt-24 p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="zv-tile" data-tone="accent"><ArrowUpCircle size={19} strokeWidth={1.8} aria-hidden="true" /></span>
          <div className="min-w-0 space-y-0.5">
            <h2 id="settings-updates-title" className="text-[15px] font-semibold leading-snug text-ink">{s.title}</h2>
            <p className="text-sm leading-relaxed text-ink-3">{s.description}</p>
          </div>
        </div>
        {status.phase === 'upToDate' && (
          <button type="button" className="zv-btn zv-sm" disabled={checking} onClick={() => void checkNow()}>
            <RefreshCw size={15} aria-hidden="true" />
            {s.checkBtn}
          </button>
        )}
      </header>

      <div className="mt-5 space-y-4">
        <dl className="grid gap-3 text-sm @xl:grid-cols-3">
          <div className="zv-well px-4 py-3">
            <dt className="text-xs text-ink-3">{s.currentLabel}</dt>
            <dd className="font-mono font-medium text-ink">{status.currentVersion || version}</dd>
          </div>
          <div className="zv-well px-4 py-3">
            <dt className="text-xs text-ink-3">{s.latestLabel}</dt>
            <dd className="font-mono font-medium text-ink">
              {status.phase === 'idle' || status.phase === 'error' ? '—' : latest}
            </dd>
          </div>
          <div className="zv-well px-4 py-3">
            <dt className="text-xs text-ink-3">{s.channelLabel}</dt>
            <dd className="font-medium text-ink">{status.managedByStore ? s.channelStore : s.channelSetup}</dd>
          </div>
        </dl>

        {state}

        <p className="text-xs leading-relaxed text-ink-3">{s.autoCheckNote}</p>
      </div>
    </section>
  );
}
