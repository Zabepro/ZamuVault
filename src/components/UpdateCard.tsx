import {
  ArrowRight,
  ArrowUpCircle,
  CircleCheck,
  CloudDownload,
  RefreshCw,
  Store,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { updaterBridge, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { fill } from './ui';
import { updateErrorMessage } from './UpdateSection';

/**
 * The update alert in the left sidebar. It is the main place where the owner sees a new version:
 * one click downloads, verifies, installs and reopens ZamuVault without leaving the window.
 *
 * The card hides itself for a version the owner put off ("Baadaye") and comes back for the next
 * one, so an ignored update never blocks the interface.
 */

const DISMISS_KEY = 'zv.update.dismissed';

function readDismissed(): string {
  try {
    return window.localStorage.getItem(DISMISS_KEY) ?? '';
  } catch {
    return '';
  }
}

function rememberDismissed(version: string) {
  try {
    window.localStorage.setItem(DISMISS_KEY, version);
  } catch {
    // Private mode or a locked profile: the card simply shows again next launch.
  }
}

const megabytes = (bytes: number) => `${Math.max(0, Math.round(bytes / (1024 * 1024)))} MB`;

export function UpdateCard({ dict, onOpenSettings }: { dict: Dictionary; onOpenSettings: () => void }) {
  const status = useUpdateStatus();
  const [dismissed, setDismissed] = useState(readDismissed);

  if (!status) return null;
  const s = dict.updates;

  if (status.managedByStore) {
    return (
      <div className="mx-3 mb-3 hidden lg:block">
        <button
          type="button"
          onClick={onOpenSettings}
          className="zv-update-card flex w-full items-center gap-2.5 p-3 text-left"
        >
          <span className="zv-tile h-9 w-9" data-tone="accent">
            <Store size={18} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-semibold text-ink">{s.cardStoreTitle}</span>
            <span className="block truncate text-[11px] text-ink-3">{s.cardStoreDesc}</span>
          </span>
          <ArrowRight size={14} className="shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      </div>
    );
  }

  const version = status.latestVersion ?? '';
  const percent = Math.round(status.progress * 100);
  const downloading = status.phase === 'downloading';
  const verifying = status.phase === 'verifying';
  const installing = status.phase === 'installing';
  const ready = status.phase === 'ready';
  const available = status.phase === 'available';
  const failed = status.phase === 'error' && Boolean(status.latestVersion);

  if (!available && !downloading && !verifying && !ready && !installing && !failed) return null;
  if (version && dismissed === version) return null;

  const dismiss = () => {
    if (!version) return;
    rememberDismissed(version);
    setDismissed(version);
  };

  const progress = (
    <div className="mt-2.5 space-y-1.5">
      <div
        className="zv-progress"
        data-live="true"
        role="progressbar"
        aria-label={s.cardDownloadingTitle}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
      >
        <span style={{ width: `${Math.max(3, percent)}%` }} />
      </div>
      <div className="flex items-center justify-between gap-2 text-[10px] text-ink-3">
        <span className="font-mono tabular-nums">
          {fill(s.cardSizeHint, {
            done: megabytes(status.downloadedBytes),
            total: status.sizeBytes > 0 ? megabytes(status.sizeBytes) : '—',
          })}
        </span>
        <span className="font-mono font-semibold text-accent-ink tabular-nums">{percent}%</span>
      </div>
    </div>
  );

  return (
    <div className="mx-3 mb-3 hidden lg:block">
      <section
        aria-label={s.title}
        className="zv-update-card p-3"
      >
        <div className="flex items-start gap-2.5">
          <span className="zv-tile h-9 w-9" data-tone="accent">
            {ready || installing ? (
              <RefreshCw size={17} strokeWidth={1.9} className={installing || verifying ? 'animate-spin' : ''} aria-hidden="true" />
            ) : downloading || verifying ? (
              <CloudDownload size={17} strokeWidth={1.9} aria-hidden="true" />
            ) : failed ? (
              <TriangleAlert size={17} strokeWidth={1.9} aria-hidden="true" />
            ) : (
              <ArrowUpCircle size={17} strokeWidth={1.9} aria-hidden="true" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[12px] font-semibold text-ink">
                {available
                  ? s.cardTitle
                  : downloading
                    ? s.cardDownloadingTitle
                    : verifying
                      ? s.verifyingTitle
                      : installing
                        ? s.installingTitle
                        : ready
                          ? s.cardReadyTitle
                          : s.errorTitle}
              </p>
              {available && <span className="zv-update-dot" aria-hidden="true" />}
            </div>
            <p
              className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-accent-ink"
              aria-label={fill(s.cardVersionAria, { current: status.currentVersion, latest: version })}
            >
              <span className="tabular-nums">{status.currentVersion}</span>
              <ArrowRight size={10} aria-hidden="true" className="shrink-0" />
              <span className="tabular-nums">{version}</span>
            </p>
          </div>

          {available && (
            <span className="zv-badge shrink-0 px-1.5 py-0 text-[10px]" data-tone="accent">{s.newBadge}</span>
          )}
        </div>

        {available && (
          <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
            {fill(s.cardDesc, { version })}
          </p>
        )}

        {(downloading || verifying || ready || installing) && progress}

        {installing && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-ink-3">
            <RefreshCw size={10} className="animate-spin" aria-hidden="true" />
            {s.installingDesc}
          </p>
        )}

        {status.errorCode && (
          <p
            role={failed || available ? 'alert' : undefined}
            className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-warn"
          >
            <TriangleAlert size={11} className="mt-0.5 shrink-0" aria-hidden="true" />
            {updateErrorMessage(status, dict)}
          </p>
        )}

        <div className="mt-2.5 flex items-center gap-1.5">
          {available && (
            <button
              type="button"
              className="zv-btn-primary zv-sm min-h-8 flex-1 px-2 text-[11px]"
              onClick={() => void updaterBridge.download()}
            >
              <CloudDownload size={13} aria-hidden="true" />
              {s.bannerAction}
            </button>
          )}
          {failed && (
            <button
              type="button"
              className="zv-btn zv-sm min-h-8 flex-1 px-2 text-[11px]"
              onClick={() => void updaterBridge.check()}
            >
              <RefreshCw size={13} aria-hidden="true" />
              {s.retryBtn}
            </button>
          )}
          {ready && (
            <button
              type="button"
              className="zv-btn-primary zv-sm min-h-8 flex-1 px-2 text-[11px]"
              onClick={() => void updaterBridge.install()}
            >
              <CircleCheck size={13} aria-hidden="true" />
              {s.installBtn}
            </button>
          )}
          {!downloading && !verifying && !installing && (
            <button
              type="button"
              className="zv-btn-ghost zv-sm min-h-8 px-2 text-[11px]"
              onClick={dismiss}
              aria-label={s.dismissNotice}
            >
              {s.laterBtn}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
