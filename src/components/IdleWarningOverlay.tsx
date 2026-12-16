import { Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Dictionary } from '../shared/i18n';
import { playClockTick, unlockClockAudio } from '../utils/clockAudio';

interface IdleWarningOverlayProps {
  dict: Dictionary;
  visible: boolean;
  secondsUntilLock: number;
  warningTotalSeconds: number;
  onCancelLock: () => void;
  onLockNow: () => void;
  busy: boolean;
}

const DIAL_RADIUS = 86;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;
const TICK_INDICES = Array.from({ length: 60 }, (_, idx) => idx);

export function IdleWarningOverlay({
  dict,
  visible,
  secondsUntilLock,
  warningTotalSeconds,
  onCancelLock,
  onLockNow,
  busy,
}: IdleWarningOverlayProps) {
  const lastTickSecondRef = useRef<number | null>(null);

  useEffect(() => {
    if (!visible) {
      lastTickSecondRef.current = null;
      return;
    }
    unlockClockAudio();
    if (lastTickSecondRef.current === secondsUntilLock) return;
    lastTickSecondRef.current = secondsUntilLock;
    playClockTick(secondsUntilLock, false);
  }, [visible, secondsUntilLock]);

  if (!visible) return null;

  const total = Math.max(5, warningTotalSeconds);
  const clampedRemaining = Math.max(0, Math.min(total, secondsUntilLock));
  const progressRatio = clampedRemaining / total;
  const strokeOffset = DIAL_CIRCUMFERENCE * (1 - progressRatio);
  const handAngleDeg = ((total - clampedRemaining) / total) * 360;
  const isUrgent = clampedRemaining <= 5;

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="idle-warning-title"
    >
      <div className="zv-modal relative max-w-sm space-y-5 p-6 text-center">
        <div className="relative mx-auto w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center">
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full drop-shadow-sm"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="94"
              className="fill-surface-2 stroke-line"
              strokeWidth="2"
            />

            {TICK_INDICES.map((i) => {
              const angle = (i * 6 * Math.PI) / 180;
              const isMajor = i % 5 === 0;
              const r1 = isMajor ? 72 : 76;
              const r2 = 81;
              const x1 = 100 + r1 * Math.sin(angle);
              const y1 = 100 - r1 * Math.cos(angle);
              const x2 = 100 + r2 * Math.sin(angle);
              const y2 = 100 - r2 * Math.cos(angle);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  strokeWidth={isMajor ? 2.2 : 1}
                  className={
                    isMajor
                      ? 'stroke-ink-3'
                      : 'stroke-line-strong'
                  }
                />
              );
            })}

            <circle
              cx="100"
              cy="100"
              r={DIAL_RADIUS}
              fill="none"
              strokeWidth="7"
              className="stroke-sunken"
            />

            <circle
              cx="100"
              cy="100"
              r={DIAL_RADIUS}
              fill="none"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={DIAL_CIRCUMFERENCE}
              strokeDashoffset={strokeOffset}
              transform="rotate(-90 100 100)"
              className={`transition-[stroke-dashoffset] duration-700 ease-linear ${
                isUrgent ? 'stroke-danger' : 'stroke-warn'
              }`}
            />

            <g
              style={{
                transform: `rotate(${handAngleDeg}deg)`,
                transformOrigin: '100px 100px',
                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <line
                x1="100"
                y1="116"
                x2="100"
                y2="26"
                strokeWidth="2.5"
                strokeLinecap="round"
                className={isUrgent ? 'stroke-danger' : 'stroke-accent'}
              />
              <circle
                cx="100"
                cy="100"
                r="5.5"
                className={isUrgent ? 'fill-danger' : 'fill-accent'}
              />
              <circle cx="100" cy="100" r="2" className="fill-white" />
            </g>
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-end pb-7 pointer-events-none">
            <span
              className={`rounded-lg border border-line bg-surface px-2.5 py-0.5 font-mono text-2xl font-semibold tabular-nums shadow-sm ${
                isUrgent ? 'text-danger' : 'text-warn'
              }`}
            >
              {clampedRemaining} {dict.protection.secondsUnit}
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 id="idle-warning-title" className="text-lg font-bold text-ink">
            {dict.protection.warningModalTitle}
          </h2>
          <p className="text-sm text-ink-3">{dict.protection.warningModalDesc}</p>
        </div>

        <div className="flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            disabled={busy}
            onClick={onCancelLock}
            className="zv-btn-primary zv-lg"
          >
            {dict.protection.warningCancelBtn}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onLockNow}
            className="zv-btn zv-lg"
          >
            <Lock size={16} aria-hidden="true" />
            <span>{dict.protection.warningLockNowBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
