import { AppWindow, Check, CircleAlert, CircleCheck, FileText, Globe, LoaderCircle, RotateCw, ScanSearch } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { errorText } from '../client/api';
import type { Dictionary } from '../shared/i18n';
import { scanIsClean, summarizeScan, type ScanSummary } from '../shared/scanSummary';
import type { Language, NavSection, ShiftSessionState } from '../shared/types';
import { fill } from './ui';

interface ScanModalProps {
  dict: Dictionary;
  lang: Language;
  /** The state just before the scan, to tell what is new. */
  before: ShiftSessionState;
  /** The live state: the summary follows it, so files that settle just after the scan still show. */
  current: ShiftSessionState;
  onScan: () => Promise<ShiftSessionState>;
  onNavigate: (section: NavSection) => void;
  onClose: () => void;
}

type Phase = 'running' | 'done' | 'error';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * "Scan now": the scan runs while three steps show what is being checked (watched folders,
 * installed apps, browsers), then a summary shows what was found, with a way to review it.
 */
export function ScanModal({ dict, lang, before, current, onScan, onNavigate, onClose }: ScanModalProps) {
  const t = dict.scan;
  const snapshot = useRef(before);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>('running');
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [finishedAt, setFinishedAt] = useState<Date | null>(null);
  const primaryButton = useRef<HTMLButtonElement>(null);
  const scanRef = useRef(onScan);
  scanRef.current = onScan;

  useEffect(() => {
    let alive = true;
    const reduced = prefersReducedMotion();
    const minimum = reduced ? 300 : 2400;
    setPhase('running');
    setStep(0);
    setError('');
    const timers = reduced ? [] : [
      setTimeout(() => alive && setStep((current) => Math.max(current, 1)), minimum * 0.34),
      setTimeout(() => alive && setStep((current) => Math.max(current, 2)), minimum * 0.68),
    ];
    void (async () => {
      try {
        await Promise.all([scanRef.current(), wait(minimum)]);
        if (!alive) return;
        setStep(3);
        await wait(reduced ? 0 : 450);
        if (!alive) return;
        setFinishedAt(new Date());
        setPhase('done');
      } catch (err) {
        if (!alive) return;
        setError(errorText(err, dict.errors));
        setPhase('error');
      }
    })();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [attempt, dict.errors]);

  useEffect(() => {
    if (phase !== 'running') primaryButton.current?.focus();
  }, [phase]);

  const summary: ScanSummary | null = useMemo(
    () => (phase === 'done' ? summarizeScan(snapshot.current, current) : null),
    [phase, current]
  );
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const clean = summary ? scanIsClean(summary) : true;
  const close = () => {
    if (phase !== 'running') onClose();
  };
  const review = (section: NavSection) => {
    onClose();
    onNavigate(section);
  };

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-title"
      aria-describedby="scan-description"
      onKeyDown={(event) => {
        if (event.key === 'Escape') close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="zv-modal zv-scan max-w-lg">
        <div className="space-y-5 p-6">
          <div className="flex items-start gap-3.5">
            <span
              className="zv-scan-radar"
              data-phase={phase}
              data-tone={phase === 'error' ? 'danger' : phase === 'done' ? (clean ? 'ok' : 'warn') : 'accent'}
            >
              {phase === 'running' && <ScanSearch size={22} aria-hidden="true" />}
              {phase === 'done' && (clean ? <CircleCheck size={22} aria-hidden="true" /> : <ScanSearch size={22} aria-hidden="true" />)}
              {phase === 'error' && <CircleAlert size={22} aria-hidden="true" />}
            </span>
            <div className="min-w-0 space-y-1" aria-live="polite">
              <h2 id="scan-title" className="text-lg font-bold text-ink">
                {phase === 'running' ? t.runningTitle : phase === 'done' ? t.doneTitle : t.errorTitle}
              </h2>
              <p id="scan-description" className="text-sm leading-relaxed text-ink-3">
                {phase === 'running' && t.runningDesc}
                {phase === 'done' && summary && (clean ? t.doneClean : t.doneFound)}
                {phase === 'error' && error}
              </p>
              {phase === 'done' && finishedAt && (
                <p className="text-xs text-ink-3">
                  {fill(t.finishedAt, { time: finishedAt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) })}
                </p>
              )}
            </div>
          </div>

          {phase !== 'done' && (
            <>
              <div className="zv-scan-bar" data-phase={phase} aria-hidden="true">
                <span style={{ width: `${phase === 'error' ? 100 : Math.min(100, 12 + step * 29.5)}%` }} />
              </div>
              <ol className="space-y-2">
                {t.steps.map((label, index) => {
                  const state = phase === 'error'
                    ? (index < step ? 'done' : index === step ? 'failed' : 'waiting')
                    : index < step ? 'done' : index === step ? 'running' : 'waiting';
                  return (
                    <li key={label} className="zv-scan-step" data-state={state}>
                      <span className="zv-scan-step-icon">
                        {state === 'done' && <Check size={14} strokeWidth={2.6} aria-hidden="true" />}
                        {state === 'running' && <LoaderCircle size={15} className="zv-scan-spin" aria-hidden="true" />}
                        {state === 'failed' && <CircleAlert size={14} aria-hidden="true" />}
                        {state === 'waiting' && <span className="text-[11px] font-bold">{index + 1}</span>}
                      </span>
                      <span className="flex-1 text-sm font-medium text-ink">{label}</span>
                      <span className="text-xs text-ink-3">
                        {state === 'done' ? t.stepDone : state === 'running' ? t.stepRunning : state === 'waiting' ? t.stepWaiting : ''}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </>
          )}

          {phase === 'done' && summary && (
            <div className="space-y-2.5">
              {!summary.shiftActive && (
                <div className="zv-well flex items-start gap-2.5 p-3 text-sm">
                  <CircleAlert size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-ink">{t.noShiftTitle}</p>
                    <p className="text-ink-3">{t.noShiftDesc}</p>
                  </div>
                </div>
              )}
              <ResultRow
                icon={FileText}
                title={t.filesTitle}
                count={summary.pendingFiles}
                lines={[
                  fill(t.pendingCount, { n: summary.pendingFiles }),
                  summary.foldersChecked === 1 ? t.foldersCheckedOne : fill(t.foldersChecked, { n: summary.foldersChecked }),
                  ...(summary.foldersMissing > 0 ? [fill(t.foldersMissing, { n: summary.foldersMissing })] : []),
                ]}
                items={summary.newFiles}
                dict={dict}
                onReview={summary.pendingFiles > 0 ? () => review('files') : undefined}
              />
              <ResultRow
                icon={AppWindow}
                title={t.appsTitle}
                count={summary.pendingApps}
                lines={[fill(t.pendingCount, { n: summary.pendingApps })]}
                items={summary.newApps}
                dict={dict}
                onReview={summary.pendingApps > 0 ? () => review('apps') : undefined}
              />
              <ResultRow
                icon={Globe}
                title={t.browsersTitle}
                count={summary.detectedSessions}
                lines={summary.browserDetection
                  ? [
                      fill(t.sessionsCount, { n: summary.detectedSessions }),
                      ...(summary.openBrowsers.length > 0 ? [fill(t.openBrowsers, { list: summary.openBrowsers.join(', ') })] : []),
                    ]
                  : [t.detectionOff]}
                items={summary.newSessions}
                dict={dict}
                onReview={summary.detectedSessions > 0 ? () => review('browsers') : undefined}
              />
            </div>
          )}
        </div>

        {phase !== 'running' && (
          <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
            {phase === 'error' && (
              <button type="button" onClick={onClose} className="zv-btn">{dict.browsers.closeBtn}</button>
            )}
            <button
              type="button"
              ref={primaryButton}
              onClick={phase === 'error' ? () => setAttempt((n) => n + 1) : onClose}
              className="zv-btn-primary"
            >
              {phase === 'error' && <RotateCw size={16} aria-hidden="true" />}
              {phase === 'error' ? t.retryBtn : t.doneBtn}
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}

interface ResultRowProps {
  icon: LucideIcon;
  title: string;
  count: number;
  lines: string[];
  items: string[];
  dict: Dictionary;
  onReview?: () => void;
}

function ResultRow({ icon: Icon, title, count, lines, items, dict, onReview }: ResultRowProps) {
  const t = dict.scan;
  const shown = items.slice(0, 3);
  return (
    <section className="zv-scan-result" data-tone={count > 0 ? 'warn' : 'ok'}>
      <span className="zv-tile h-9 w-9 shrink-0 rounded-xl" data-tone={count > 0 ? 'warn' : 'ok'}>
        <Icon size={17} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {count === 0 && <CircleCheck size={14} className="text-ok" aria-hidden="true" />}
        </div>
        <p className="text-xs leading-relaxed text-ink-3">{lines.join(' · ')}</p>
        {shown.length > 0 && (
          <ul className="mt-1.5 space-y-1">
            {shown.map((name, index) => (
              <li key={name + index} className="flex min-w-0 items-center gap-2 text-xs text-ink-2">
                <span className="zv-badge shrink-0" data-tone="accent">{t.newBadge}</span>
                <span className="truncate">{name}</span>
              </li>
            ))}
            {items.length > shown.length && (
              <li className="text-xs text-ink-3">{fill(t.moreItems, { n: items.length - shown.length })}</li>
            )}
          </ul>
        )}
        {items.length === 0 && count === 0 && <p className="mt-0.5 text-xs text-ink-3">{t.noneNew}</p>}
      </div>
      {onReview && (
        <button type="button" onClick={onReview} className="zv-btn zv-sm shrink-0">
          {t.reviewBtn}
        </button>
      )}
    </section>
  );
}
