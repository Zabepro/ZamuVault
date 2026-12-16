import {
  AppWindow,
  Check,
  Clock,
  Download,
  FileClock,
  FileText,
  Globe,
  History,
  Lock,
  Printer,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { version } from '../../package.json';
import { computeAppCounts, computeShiftCounts, formatElapsed } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import { buildReportCsv, buildReportHtml } from '../shared/report';
import type { Language, ShiftSessionState } from '../shared/types';
import { ConfirmClearHistoryModal } from './ConfirmClearHistoryModal';
import { EmptyState, SectionHeader, type Tone } from './ui';

interface ReportsPanelProps {
  dict: Dictionary;
  lang: Language;
  state: ShiftSessionState;
  onClearHistory: (onSuccess: () => void) => void;
  busy: boolean;
}

interface Metric {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone: Tone;
}

function MetricTile({ label, value, icon: Icon, tone }: Metric) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-4">
      <span className="zv-tile" data-tone={tone}>
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-xl font-medium leading-tight text-ink tabular-nums">{value}</p>
        <p className="truncate text-xs text-ink-3">{label}</p>
      </div>
    </div>
  );
}

const durationOf = (start: string, end: string) =>
  formatElapsed(Math.max(0, (Date.parse(end) - Date.parse(start)) / 1000));

const HISTORY_PAGE_SIZE = 8;

export function ReportsPanel({ dict, lang, state, onClearHistory, busy }: ReportsPanelProps) {
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(HISTORY_PAGE_SIZE);
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const files = computeShiftCounts(state.files);

  const handleSaveCsv = async () => {
    setNotice(null);
    const csv = buildReportCsv(state, lang, dict);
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

  const current: Metric[] = [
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

  const totals: Metric[] = [
    { label: dict.ui.completedShifts, value: history.length, icon: History, tone: 'accent' },
    { label: dict.ui.filesRemovedTotal, value: history.reduce((sum, entry) => sum + entry.filesDeleted, 0), icon: Trash2, tone: 'neutral' },
    { label: dict.ui.filesKeptTotal, value: history.reduce((sum, entry) => sum + entry.filesKept, 0), icon: Check, tone: 'ok' },
    { label: dict.ui.locksTotal, value: history.reduce((sum, entry) => sum + entry.lockCount, 0), icon: Lock, tone: 'neutral' },
  ];

  return (
    <div className="@container space-y-6">
      <section aria-label={dict.report.documentTitle} className="zv-card flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="zv-tile h-9 w-9 shrink-0" data-tone="accent">
            <FileText size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{dict.report.documentTitle}</p>
            <p className="text-xs text-ink-3">{dict.ui.recentShiftsNote}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="zv-btn" onClick={() => void handleSaveCsv()}>
            <Download size={16} aria-hidden="true" />
            {dict.report.exportCsv}
          </button>
          <button type="button" className="zv-btn-primary" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            {dict.report.printPdf}
          </button>
        </div>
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

      <section aria-labelledby="current-report-heading" className="zv-card p-5 sm:p-6">
        <SectionHeader
          id="current-report-heading"
          icon={Clock}
          title={dict.history.currentTitle}
          description={state.active && state.startedAt
            ? `${dict.shiftStatus.startedAt}: ${dateFormat.format(new Date(state.startedAt))}`
            : dict.shiftStatus.standby}
          actions={state.active ? <span className="zv-badge" data-tone="ok"><span className="zv-live-dot" />{dict.shiftStatus.active}</span> : undefined}
        />
        <div className="mt-5 grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-3">
          {current.map((metric) => <MetricTile key={metric.label} {...metric} />)}
        </div>
      </section>

      <section aria-labelledby="history-heading" className="zv-card overflow-hidden">
        <div className="p-5 sm:p-6">
          <SectionHeader
            id="history-heading"
            icon={History}
            tone="neutral"
            title={dict.history.title}
            description={dict.ui.recentShiftsNote}
            actions={history.length > 0 ? (
              <button
                type="button"
                className="zv-btn-danger zv-sm"
                disabled={busy}
                onClick={() => setClearHistoryOpen(true)}
              >
                <Trash2 size={15} aria-hidden="true" />
                {dict.report.clearHistoryButton}
              </button>
            ) : undefined}
          />
          {history.length > 0 && (
            <div className="mt-5 grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
              {totals.map((metric) => <MetricTile key={metric.label} {...metric} />)}
            </div>
          )}
        </div>
        {history.length === 0 ? (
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
                </tr>
              </thead>
              <tbody className="font-mono text-[13px] tabular-nums">
                {visibleHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td className="font-sans text-sm font-semibold whitespace-nowrap text-ink">
                      <time dateTime={entry.endedAt}>{dateFormat.format(new Date(entry.endedAt))}</time>
                    </td>
                    <td className="text-ink-2">{durationOf(entry.startedAt, entry.endedAt)}</td>
                    <td className="text-right text-ink-2">{entry.filesKept}</td>
                    <td className="text-right text-ink-2">{entry.filesDeleted}</td>
                    <td className="hidden text-right text-ink-2 @2xl:table-cell">{entry.appsReviewed}</td>
                    <td className="hidden text-right text-ink-2 @2xl:table-cell">{entry.browsersCleared}</td>
                    <td className="text-right text-ink-2">{entry.lockCount}</td>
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

      {/* Print / Save as PDF view. Hidden on screen; the print stylesheet shows only this block. */}
      <div
        id="report-print"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: buildReportHtml(state, lang, dict, version) }}
      />
    </div>
  );
}
