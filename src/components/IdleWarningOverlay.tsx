import { Lock, MousePointer2, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '../shared/i18n';
import { playClockTick, unlockClockAudio } from '../utils/clockAudio';
import { alignDeadline, beatAt } from '../utils/countdown';
import { BrandMark } from './BrandMark';

interface IdleWarningOverlayProps {
  dict: Dictionary;
  visible: boolean;
  secondsUntilLock: number;
  warningTotalSeconds: number;
  sound: boolean;
  onToggleSound: () => void;
  onCancelLock: () => void;
  onLockNow: () => void;
  busy: boolean;
}

const RING = 2 * Math.PI * 140;
const URGENT_SECONDS = 5;
/** The tick is handed to the sound card this long before its moment, so it is never late. */
const AUDIO_LEAD_MS = 70;

/** Shows the time left before Windows locks the screen, as a clock that reaches twelve at the lock. */
export function IdleWarningOverlay(props: IdleWarningOverlayProps) {
  return props.visible ? <LockCountdown {...props} /> : null;
}

function LockCountdown({ dict, secondsUntilLock, warningTotalSeconds, sound, onToggleSound, onCancelLock, onLockNow, busy }: IdleWarningOverlayProps) {
  const t = dict.protection;
  const deadline = useRef<number | null>(null);
  if (deadline.current === null) deadline.current = alignDeadline(null, performance.now(), secondsUntilLock);
  const [second, setSecond] = useState(secondsUntilLock);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const keepButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    deadline.current = alignDeadline(deadline.current, performance.now(), secondsUntilLock);
  }, [secondsUntilLock]);

  useEffect(() => {
    // After the first paint: opening the sound card can take a moment and must not hold the clock back.
    const sound = window.setTimeout(unlockClockAudio, 50);
    keepButton.current?.focus({ preventScroll: true });
    let tick = 0;
    let beat = 0;
    const run = () => {
      const now = performance.now();
      const current = beatAt(deadline.current ?? now, now);
      setSecond(current.second);
      if (current.nextAt === null) {
        beat = window.setTimeout(run, 250);
        return;
      }
      const { nextAt } = current;
      tick = window.setTimeout(() => {
        if (soundRef.current) playClockTick(current.second - 1, (nextAt - performance.now()) / 1000);
      }, Math.max(0, nextAt - now - AUDIO_LEAD_MS));
      beat = window.setTimeout(run, nextAt - now);
    };
    run();
    return () => {
      window.clearTimeout(sound);
      window.clearTimeout(tick);
      window.clearTimeout(beat);
    };
  }, []);

  const total = Math.max(5, warningTotalSeconds);
  const locking = second === 0;
  // One turn of the clock is the whole countdown, so each tick moves the hand by one long mark.
  const left = Math.min(1, second / total);
  const perSecond = Math.max(1, Math.round(60 / total));
  const marks = Array.from({ length: total * perSecond }, (_, index) => index);

  return (
    <div
      className="zv-lock"
      data-urgent={second <= URGENT_SECONDS || undefined}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="idle-warning-title"
      aria-describedby="idle-warning-desc"
    >
      <header className="zv-lock-bar">
        <BrandMark size={34} />
        <span className="flex-1 text-[15px] font-bold tracking-tight">{dict.appName}</span>
        <button type="button" onClick={onToggleSound} aria-pressed={!sound} className="zv-btn-on-dark zv-sm">
          {sound ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          {sound ? t.warningSoundOn : t.warningSoundOff}
        </button>
      </header>

      <div className="zv-lock-body">
        <div className="zv-lock-dial">
          <span key={second} className="zv-lock-beat" aria-hidden="true" />
          <svg viewBox="0 0 320 320" aria-hidden="true">
            <circle cx="160" cy="160" r="140" className="zv-lock-track" />
            {/* The time left: from the hand to twelve, in the direction of the clock. */}
            <circle
              cx="160"
              cy="160"
              r="140"
              className="zv-lock-ring"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - left)}
              transform="translate(320 0) scale(-1 1) rotate(-90 160 160)"
            />
            {marks.map((mark) => {
              const major = mark % perSecond === 0;
              return (
                <line
                  key={mark}
                  x1="160"
                  y1={major ? 39 : 43}
                  x2="160"
                  y2={major ? 55 : 50}
                  transform={`rotate(${(-mark * 360) / marks.length} 160 160)`}
                  className="zv-lock-mark"
                  data-lit={(!locking && mark <= second * perSecond) || undefined}
                  data-major={major || undefined}
                />
              );
            })}
            <g className="zv-lock-hand" style={{ transform: `rotate(${-left * 360}deg)` }}>
              <path d="M160 34 L165.5 84 Q160 89 154.5 84 Z" />
            </g>
          </svg>
          <div className="zv-lock-time" role="timer">
            {locking ? (
              <Lock size={64} strokeWidth={1.8} aria-label={t.warningLocking} />
            ) : (
              <>
                <strong>{second}</strong>
                <span>{second === 1 ? t.warningSecond : t.warningSeconds}</span>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h2 id="idle-warning-title">{locking ? t.warningLocking : t.warningModalTitle}</h2>
          <p id="idle-warning-desc">{t.warningModalDesc}</p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" ref={keepButton} disabled={busy} onClick={onCancelLock} className="zv-btn-light zv-lg">
            {t.warningCancelBtn}
          </button>
          <button type="button" disabled={busy} onClick={onLockNow} className="zv-btn-on-dark zv-lg">
            <Lock size={17} aria-hidden="true" />
            {t.warningLockNowBtn}
          </button>
        </div>

        <p className="zv-lock-hint">
          <MousePointer2 size={14} aria-hidden="true" />
          {t.warningHint}
        </p>
      </div>
    </div>
  );
}
