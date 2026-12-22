import {
  AppWindow,
  Check,
  Clock,
  Download,
  FileClock,
  FileText,
  Globe,
  History,
  KeyRound,
  Lock,
  LockOpen,
  Printer,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { computeAppCounts, computeShiftCounts, formatElapsed } from '../shared/format';
import { api } from '../client/api';
import type { Dictionary } from '../shared/i18n';
import { buildReportCsv } from '../shared/report';
import type { Language, ShiftHistoryEntry, ShiftSessionState } from '../shared/types';
import { ConfirmClearHistoryModal } from './ConfirmClearHistoryModal';
import { ReportPreviewModal } from './ReportPreviewModal';
import { ActivityRecord } from './ActivityRecord';
import { EmptyState, SectionHeader, StatStrip, type Stat } from './ui';

interface ReportsPanelProps {
  dict: Dictionary;
  lang: Language;
  state: ShiftSessionState;
  onClearHistory: (onSuccess: () => void) => void;
  /** Asks for the owner PIN and shows the finished shifts. */
  onOpenHistory: () => void;
  onLockHistory: () => void;
  onSetPin: () => void;
  busy: boolean;
}

const durationOf = (start: string, end: string) =>
  formatElapsed(Math.max(0, (Date.parse(end) - Date.parse(start)) / 1000));

const HISTORY_PAGE_SIZE = 8;

export function ReportsPanel({ dict, lang, state, onClearHistory, onOpenHistory, onLockHistory, onSetPin, busy }: ReportsPanelProps) {
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pastShift, setPastShift] = useState<ShiftHistoryEntry | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(HISTORY_PAGE_SIZE);
  const locked = state.historyLocked;
  const opened = state.ownerSecurity.pinEnabled && !locked;

  // The history closes behind the owner: when leaving this page, and with everything shown from it.
  const leave = useRef(() => {});
  useEffect(() => { leave.current = () => { if (opened) onLockHistory(); }; });
  useEffect(() => () => leave.current(), []);
  useEffect(() => {
    if (!locked) return;
    setPastShift(null);
    setPreviewOpen(false);
    setClearHistoryOpen(false);
    setVisibleHistoryCount(HISTORY_PAGE_SIZE);
  }, [locked]);

  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const files = computeShiftCounts(state.files);

  const handleSaveCsv = async () => {
    setNotice(null);
    const activity = state.active && state.shiftId
      ? await api.getActivity(state.shiftId).catch(() => state.activity)
      : state.activity;
    const csv = buildReportCsv({ ...state, activity }, lang, dict);
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    const suggestedName = `ZamuVault-ripoti-${stamp}.csv`;
    try {
      const save = window.zamudeskDesktop?.saveTextFile;
      if (save) {
        const result = await save(suggestedName, csv, 'csv');
        if (result.ok && !result.canceled && result.path) {
          setNotice({ ok: true, text: dict.report.savedTo.replace('{path}', result.path) });
        } else if (!result.ok) {
          setNotice({ ok: false, text: dict.report.saveFailed });
        }
        return;
      }
      // Browser fallback when the desktop bridge is not present (development preview).
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = suggestedName;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice({ ok: true, text: dict.report.savedTo.replace('{path}', suggestedName) });
    } catch {
      setNotice({ ok: false, text: dict.report.saveFailed });
    }
  };
  const apps = computeAppCounts(state.apps);
  const browsersCleared = state.browsers.sessions.filter((session) => session.status === 'cleared').length;
  const history = state.shiftHistory;
  const visibleHistory = history.slice(0, visibleHistoryCount);

  const current: Stat[] = [
    {
      label: dict.shiftStatus.shiftDuration,
      value: state.active && state.startedAt ? durationOf(state.startedAt, new Date().toISOString()) : '—',
      icon: Clock,
      tone: 'accent',
    },
    { label: dict.metrics.pendingFiles, value: files.pending, icon: FileClock, tone: files.pending ? 'warn' : 'neutral' },
    { label: dict.history.keptLabel, value: files.kept, icon: Check, tone: 'ok' },
    { label: dict.history.deletedLabel, value: files.deleted, icon: Trash2, tone: 'neutral' },
    { label: dict.metrics.newApps, value: apps.pending, icon: AppWindow, tone: apps.pending ? 'warn' : 'neutral' },
    { label: dict.history.browsersLabel, value: browsersCleared, icon: Globe, tone: 'neutral' },
  ];

  const totals: Stat[] = [
    { label: dict.ui.completedShifts, value: history.length, icon: History, tone: 'accent' },
    { label: dict.ui.filesRemovedTotal, value: history.reduce((sum, entry) => sum + entry.filesDeleted, 0), icon: Trash2, tone: 'neutral' },
    { label: dict.ui.filesKeptTotal, value: history.reduce((sum, entry) => sum + entry.filesKept, 0), icon: Check, tone: 'ok' },
    { label: dict.ui.locksTotal, value: history.reduce((sum, entry) => sum + entry.lockCount, 0), icon: Lock, tone: 'neutral' },
  ];

  // A finished shift that was chosen from the history, else the running one, else the latest finished one.
  const shownPast = pastShift ?? (state.active ? null : history[0] ?? null);
  const recordShiftId = shownPast?.shiftId ?? (state.active ? state.shiftId : null);
  const showRecord = (entry: ShiftHistoryEntry | null) => {
    setPastShift(entry);
    document.getElementById('activity-record')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="@container space-y-6">
      <section aria-label={dict.report.documentTitle} className="zv-card flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="zv-tile h-9 w-9 shrink-0" data-tone="accent">
            <FileText size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              {dict.report.documentTitle}
              {state.active && <span className="zv-badge" data-tone="ok"><span className="zv-live-dot" />{dict.shiftStatus.active}</span>}
            </p>
            <p className="text-xs text-ink-3">{state.active && state.startedAt
              ? `${dict.shiftStatus.startedAt}: ${dateFormat.format(new Date(state.startedAt))}`
              : dict.shiftStatus.standby}</p>
          </div>
        </div>
        {(state.active || !locked) && <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="zv-btn" onClick={() => void handleSaveCsv()}>
            <Download size={16} aria-hidden="true" />
            {dict.report.exportCsv}
          </button>
          <button type="button" className="zv-btn-primary" onClick={() => setPreviewOpen(true)}>
            <Printer size={16} aria-hidden="true" />
            {dict.report.printPdf}
          </button>
        </div>}
      </section>

      {notice && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-sm font-medium break-all ${
            notice.ok ? 'border-ok/30 bg-ok-soft text-ok' : 'border-danger/30 bg-danger-soft text-danger'
          }`}
        >
          {notice.text}
        </p>
      )}

      {state.active && <StatStrip label={dict.history.currentTitle} stats={current} />}

      {recordShiftId && (
        <ActivityRecord
          key={recordShiftId}
          dict={dict}
          lang={lang}
          shiftId={recordShiftId}
          past={shownPast ?? undefined}
          revision={shownPast ? '' : `${state.activityCount}:${state.activity[0]?.at ?? ''}:${state.activity[0]?.count ?? 1}`}
          onShowCurrent={pastShift && state.active ? () => showRecord(null) : undefined}
        />
      )}

      <section aria-labelledby="history-heading" className="zv-card overflow-hidden">
        <div className="p-5 sm:p-6">
          <SectionHeader
            id="history-heading"
            icon={History}
            tone="neutral"
            title={dict.history.title}
            description={dict.ui.recentShiftsNote}
            actions={history.length > 0 ? (<>
              {opened && (
                <button type="button" className="zv-btn zv-sm" disabled={busy} onClick={onLockHistory}>
                  <Lock size={15} aria-hidden="true" />
                  {dict.history.lockBtn}
                </button>
              )}
              <button
                type="button"
                className="zv-btn-ghost zv-sm zv-text-danger"
                disabled={busy}
                onClick={() => setClearHistoryOpen(true)}
              >
                <Trash2 size={15} aria-hidden="true" />
                {dict.report.clearHistoryButton}
              </button>
            </>) : undefined}
          />
          {history.length > 0 && (
            <div className="mt-5"><StatStrip label={dict.history.title} stats={totals} /></div>
          )}
        </div>
        {!state.ownerSecurity.pinEnabled && history.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-warn-soft px-5 py-3 sm:px-6">
            <p className="flex min-w-0 flex-1 items-start gap-2 text-sm text-ink-2">
              <LockOpen size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" />
              {dict.history.openNote}
            </p>
            <button type="button" className="zv-btn zv-sm" onClick={onSetPin}>
              <KeyRound size={15} aria-hidden="true" />
              {dict.pin.setBtn}
            </button>
          </div>
        )}
        {locked && state.completedShifts > 0 ? (
          <div className="border-t border-line">
            <EmptyState
              icon={Lock}
              tone="accent"
              title={dict.history.lockedTitle}
              description={dict.history.lockedDesc}
              action={(
                <button type="button" className="zv-btn-primary" disabled={busy} onClick={onOpenHistory}>
                  <KeyRound size={16} aria-hidden="true" />
                  {dict.history.unlockBtn}
                </button>
              )}
            />
          </div>
        ) : history.length === 0 ? (
          <div className="border-t border-line">
            <EmptyState icon={History} title={dict.history.empty} />
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-line">
            <table className="zv-table">
              <thead>
                <tr>
                  <th>{dict.ui.colDate}</th>
                  <th>{dict.ui.colDuration}</th>
                  <th className="text-right">{dict.history.keptLabel}</th>
                  <th className="text-right">{dict.history.deletedLabel}</th>
                  <th className="hidden text-right @2xl:table-cell">{dict.history.appsLabel}</th>
                  <th className="hidden text-right @2xl:table-cell">{dict.history.browsersLabel}</th>
                  <th className="text-right">{dict.history.locksLabel}</th>
                  <th><span className="sr-only">{dict.records.title}</span></th>
                </tr>
              </thead>
              <tbody className="font-mono text-[13px] tabular-nums">
                {visibleHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td className="font-sans text-sm font-semibold whitespace-nowrap text-ink">
                      <time dateTime={entry.endedAt}>{dateFormat.format(new Date(entry.endedAt))}</time>
                      {entry.operatorName && <span className="block max-w-48 truncate text-xs font-normal text-ink-3">{entry.operatorName}</span>}
                    </td>
                    <td className="text-ink-2">{durationOf(entry.startedAt, entry.endedAt)}</td>
                    <td className="text-right text-ink-2">{entry.filesKept}</td>
                    <td className="text-right text-ink-2">{entry.filesDeleted}</td>
                    <td className="hidden text-right text-ink-2 @2xl:table-cell">{entry.appsReviewed}</td>
                    <td className="hidden text-right text-ink-2 @2xl:table-cell">{entry.browsersCleared}</td>
                    <td className="text-right text-ink-2">{entry.lockCount}</td>
                    <td className="text-right font-sans">
                      <button type="button" onClick={() => showRecord(entry)} aria-pressed={shownPast?.id === entry.id} className="zv-btn-ghost zv-sm">
                        <ScrollText size={15} aria-hidden="true" />
                        {dict.records.viewBtn}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visibleHistory.length < history.length && (
              <div className="flex justify-center border-t border-line p-3">
                <button
                  type="button"
                  className="zv-btn"
                  onClick={() => setVisibleHistoryCount((count) => Math.min(count + HISTORY_PAGE_SIZE, history.length))}
                >
                  {dict.report.showMoreHistory}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {clearHistoryOpen && (
        <ConfirmClearHistoryModal
          dict={dict}
          busy={busy}
          historyCount={history.length}
          onCancel={() => setClearHistoryOpen(false)}
          onConfirm={() => onClearHistory(() => {
            setClearHistoryOpen(false);
            setVisibleHistoryCount(HISTORY_PAGE_SIZE);
            setNotice({ ok: true, text: dict.report.historyCleared });
          })}
        />
      )}

      {previewOpen && (
        <ReportPreviewModal
          dict={dict}
          lang={lang}
          state={state}
          onSaved={(path) => {
            setPreviewOpen(false);
            setNotice({ ok: true, text: dict.report.savedTo.replace('{path}', path) });
          }}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  );
}
