import { CircleCheck, Circle, RefreshCw } from 'lucide-react';
import brandIcon from '../../packaging/Assets/ZamuVault.svg';
import { useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { fill } from './ui';

/**
 * The processing screen shown while Windows replaces the files.
 *
 * It is deliberately non-dismissible: the app is about to close and reopen by itself, so there is
 * nothing useful to press. The four steps mirror what the updater already finished and what is
 * still running, which makes the short wait feel deliberate instead of frozen.
 */
export function UpdateOverlay({ dict }: { dict: Dictionary }) {
  const status = useUpdateStatus();
  if (!status || status.phase !== 'installing') return null;

  const s = dict.updates;
  const version = status.latestVersion ?? status.currentVersion;
  const steps = [
    { label: s.overlayStepDownload, state: 'done' as const },
    { label: s.overlayStepVerify, state: 'done' as const },
    { label: s.overlayStepInstall, state: 'active' as const },
    { label: s.overlayStepRestart, state: 'pending' as const },
  ];

  return (
    <div
      className="zv-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="zv-update-overlay-title"
      aria-describedby="zv-update-overlay-desc"
    >
      <div className="zv-card w-full max-w-sm p-6 text-center">
        <div className="relative mx-auto grid h-20 w-20 place-items-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-spin rounded-full border-[3px] border-line border-t-accent [animation-duration:1.4s]"
          />
          <img src={brandIcon} alt="" width={46} height={46} className="brand-icon" />
        </div>

        <h2 id="zv-update-overlay-title" className="mt-4 text-base font-semibold text-ink">
          {s.overlayTitle}
        </h2>
        <p className="mt-1 flex items-center justify-center gap-1.5 font-mono text-xs text-accent-ink">
          <span className="tabular-nums">{status.currentVersion}</span>
          <span aria-hidden="true">→</span>
          <span className="tabular-nums">{version}</span>
        </p>
        <p id="zv-update-overlay-desc" className="mt-2 text-[13px] leading-relaxed text-ink-3">
          {fill(s.overlayDesc, { version })}
        </p>

        <ol className="mt-5 space-y-2 text-left">
          {steps.map((step) => (
            <li key={step.label} className="flex items-center gap-2.5">
              <span
                className={
                  step.state === 'done'
                    ? 'text-ok'
                    : step.state === 'active'
                      ? 'text-accent'
                      : 'text-ink-3/50'
                }
              >
                {step.state === 'done' ? (
                  <CircleCheck size={16} aria-hidden="true" />
                ) : step.state === 'active' ? (
                  <RefreshCw size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Circle size={16} aria-hidden="true" />
                )}
              </span>
              <span className={step.state === 'pending' ? 'text-[13px] text-ink-3' : 'text-[13px] font-medium text-ink'}>
                {step.label}
              </span>
              <span className="ml-auto text-[11px] text-ink-3">
                {step.state === 'done'
                  ? s.overlayStepDone
                  : step.state === 'active'
                    ? s.overlayStepActive
                    : s.overlayStepPending}
              </span>
            </li>
          ))}
        </ol>

        <div
          className="zv-progress mt-5"
          data-live="true"
          role="progressbar"
          aria-label={s.overlayTitle}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={100}
        >
          <span style={{ width: '100%' }} />
        </div>
      </div>
    </div>
  );
}
