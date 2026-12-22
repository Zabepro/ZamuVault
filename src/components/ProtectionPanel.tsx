import { History, TimerReset } from 'lucide-react';
import { formatCountdown } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import type { IdleStatus, LockLogEntry, ProtectionConfig } from '../shared/types';
import { SectionHeader, Switch } from './ui';

interface ProtectionPanelProps {
  dict: Dictionary;
  protection: ProtectionConfig;
  idle: IdleStatus;
  lastLock: LockLogEntry | null;
  formatTime: (iso: string) => string;
  onUpdateProtection: (partial: Partial<ProtectionConfig>) => void;
  busy: boolean;
}

export const TIMEOUT_PRESETS = [1, 2, 5, 10, 15, 30];

export function ProtectionPanel({
  dict,
  protection,
  idle,
  lastLock,
  formatTime,
  onUpdateProtection,
  busy,
}: ProtectionPanelProps) {
  const text = dict.protection;
  const progressPct = protection.enabled
    ? Math.min(100, Math.round((idle.idleSeconds / Math.max(1, idle.timeoutSeconds)) * 100))
    : 0;
  const warning = idle.phase === 'warning';
  const statusText = !protection.enabled
    ? dict.ui.lockOff
    : idle.isCounting
      ? text.activityCounting
      : text.activityPaused;

  return (
    <section aria-labelledby="protection-heading" className="zv-card p-5 sm:p-6">
      <SectionHeader
        id="protection-heading"
        icon={TimerReset}
        tone={protection.enabled ? 'accent' : 'neutral'}
        title={dict.overview.lockCardTitle}
        description={statusText}
        actions={
          <Switch
            checked={protection.enabled}
            label={protection.enabled ? text.closeTimerBtn : text.enableTimerBtn}
            disabled={busy}
            onChange={(enabled) => onUpdateProtection({ enabled })}
          />
        }
      />

      {protection.enabled ? (
        <div className="mt-5 space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="zv-eyebrow">{text.remainingLabel}</p>
              <p className={`font-mono text-[28px] font-medium leading-tight tabular-nums ${warning ? 'text-warn' : 'text-ink'}`}>
                {formatCountdown(idle.secondsUntilLock)}
              </p>
            </div>
            <p className="pb-1 text-right text-xs text-ink-3">
              {text.idleCounterLabel} <span className="font-mono tabular-nums">{formatCountdown(idle.idleSeconds)}</span>
              <span className="block">{idle.source === 'windows-input' ? text.sourceWindows : text.sourceSession}</span>
            </p>
          </div>

          <div
            className="zv-progress"
            data-tone={warning ? 'warn' : undefined}
            role="progressbar"
            aria-label={text.idleCounterLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
          >
            <span style={{ width: `${progressPct}%` }} />
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-semibold text-ink-2">{text.timeoutLabel}</p>
            <div className="zv-seg grid w-full grid-cols-6 [&>button]:px-1" role="group" aria-label={text.timeoutLabel}>
              {TIMEOUT_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={busy}
                  aria-pressed={protection.idleTimeoutMinutes === mins}
                  onClick={() => onUpdateProtection({ idleTimeoutMinutes: mins })}
                  className="px-0 tabular-nums"
                >
                  {mins} {dict.metrics.minutesUnit}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-ink-2">{dict.overview.howLock}</p>
      )}

      {lastLock && (
        <p className="mt-4 flex items-center gap-2 border-t border-line pt-3.5 text-xs text-ink-3">
          <History size={14} aria-hidden="true" />
          {dict.overview.lastLockLabel} {formatTime(lastLock.timestamp)} ·{' '}
          {lastLock.reason === 'manual' ? dict.overview.lockReasonManual : dict.overview.lockReasonIdle}
        </p>
      )}
    </section>
  );
}
