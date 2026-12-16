/*
 * Shift reports: a portable CSV export and a print/PDF HTML document.
 * Pure functions, so the renderer and the tests use exactly the same text.
 */
import { computeAppCounts, computeShiftCounts, formatBytes, formatElapsed } from './format';
import type { Dictionary } from './i18n';
import type { Language, ShiftSessionState } from './types';

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch
  ));
}

function csvCell(value: string | number | undefined | null): string {
  const text = value === undefined || value === null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvLine(cells: Array<string | number | undefined | null>): string {
  return cells.map(csvCell).join(',');
}

function durationOf(start: string | null, end: string): string {
  if (!start) return '—';
  return formatElapsed(Math.max(0, (Date.parse(end) - Date.parse(start)) / 1000));
}

function formatWhen(iso: string | null | undefined, formatter: Intl.DateTimeFormat): string {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : formatter.format(date);
}

function fileStatusLabel(status: string, dict: Dictionary): string {
  if (status === 'kept') return dict.files.statusKept;
  if (status === 'deleted') return dict.files.statusDeleted;
  return dict.files.statusPending;
}

function appStatusLabel(status: string, dict: Dictionary): string {
  if (status === 'trusted') return dict.apps.statusTrusted;
  if (status === 'removed') return dict.apps.statusRemoved;
  return dict.apps.statusPending;
}

/** Excel-compatible CSV (UTF-8 with BOM, CRLF) of the current shift and the shift history. */
export function buildReportCsv(state: ShiftSessionState, lang: Language, dict: Dictionary): string {
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const r = dict.report;
  const files = computeShiftCounts(state.files);
  const apps = computeAppCounts(state.apps);
  const browsersCleared = state.browsers.sessions.filter((session) => session.status === 'cleared').length;
  const lines: string[] = [];

  lines.push(csvLine(['ZamuVault', r.documentTitle]));
  lines.push(csvLine([r.generatedAt.replace('{time}', when.format(new Date()))]));
  lines.push('');

  lines.push(csvLine([r.summaryTitle]));
  lines.push(csvLine([
    r.colType,
    dict.ui.colDate,
    dict.ui.colDuration,
    dict.shiftStatus.operatorLabel,
    dict.history.keptLabel,
    dict.history.deletedLabel,
    dict.history.appsLabel,
    dict.history.browsersLabel,
    dict.history.locksLabel,
  ]));
  if (state.active && state.startedAt) {
    const now = new Date().toISOString();
    lines.push(csvLine([
      `${r.currentShift} (${r.activeShift})`,
      when.format(new Date(state.startedAt)),
      durationOf(state.startedAt, now),
      state.operatorLabel,
      files.kept,
      files.deleted,
      apps.trusted,
      browsersCleared,
      '',
    ]));
  }
  for (const entry of state.shiftHistory) {
    lines.push(csvLine([
      r.completedShift,
      when.format(new Date(entry.endedAt)),
      durationOf(entry.startedAt, entry.endedAt),
      entry.operatorLabel,
      entry.filesKept,
      entry.filesDeleted,
      entry.appsReviewed,
      entry.browsersCleared,
      entry.lockCount,
    ]));
  }
  if (!state.active && state.shiftHistory.length === 0) lines.push(r.noShifts);

  lines.push('');
  lines.push(csvLine([r.filesTitle]));
  lines.push(csvLine([
    r.colName, r.colFolder, r.colPath, r.colSize, r.colStatus, r.colDetected, r.colReviewed,
  ]));
  if (state.files.length === 0) {
    lines.push(r.noFiles);
  } else {
    for (const file of state.files) {
      lines.push(csvLine([
        file.name,
        file.folderLabel,
        file.path,
        formatBytes(file.sizeBytes),
        fileStatusLabel(file.status, dict),
        formatWhen(file.detectedAt, when),
        formatWhen(file.reviewedAt, when),
      ]));
    }
  }

  lines.push('');
  lines.push(csvLine([r.appsTitle]));
  lines.push(csvLine([
    r.colName, r.colType, r.colPublisher, r.colPath, r.colStatus, r.colDetected, r.colReviewed,
  ]));
  if (state.apps.length === 0) {
    lines.push(r.noApps);
  } else {
    for (const app of state.apps) {
      lines.push(csvLine([
        app.name,
        app.appType,
        app.publisher,
        app.installPath,
        appStatusLabel(app.status, dict),
        formatWhen(app.detectedAt, when),
        formatWhen(app.reviewedAt, when),
      ]));
    }
  }

  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function table(headers: string[], rows: string[][], emptyText: string): string {
  if (rows.length === 0) return `<p class="rp-empty">${escapeHtml(emptyText)}</p>`;
  const head = headers.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('');
  return `<table class="rp-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/** Printable report document (print / Save as PDF through the Windows print dialog). */
export function buildReportHtml(
  state: ShiftSessionState,
  lang: Language,
  dict: Dictionary,
  version: string,
): string {
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const r = dict.report;
  const files = computeShiftCounts(state.files);
  const apps = computeAppCounts(state.apps);
  const browsersCleared = state.browsers.sessions.filter((session) => session.status === 'cleared').length;
  const nowIso = new Date().toISOString();

  const stats: Array<[string, string | number]> = [];
  let filesTable = '';
  let appsTable = '';
  if (state.active && state.startedAt) {
    stats.push(
      [dict.shiftStatus.shiftDuration, durationOf(state.startedAt, nowIso)],
      [dict.metrics.pendingFiles, files.pending],
      [dict.history.keptLabel, files.kept],
      [dict.history.deletedLabel, files.deleted],
      [dict.metrics.newApps, apps.pending],
      [dict.history.browsersLabel, browsersCleared],
    );
    filesTable = table(
      [r.colName, r.colFolder, r.colSize, r.colStatus, r.colDetected, r.colReviewed],
      state.files.map((file) => [
        file.name,
        file.folderLabel,
        formatBytes(file.sizeBytes),
        fileStatusLabel(file.status, dict),
        formatWhen(file.detectedAt, when),
        formatWhen(file.reviewedAt, when),
      ]),
      r.noFiles,
    );
    appsTable = table(
      [r.colName, r.colType, r.colPublisher, r.colStatus, r.colDetected],
      state.apps.map((app) => [
        app.name,
        app.appType,
        app.publisher,
        appStatusLabel(app.status, dict),
        formatWhen(app.detectedAt, when),
      ]),
      r.noApps,
    );
  }

  const statsHtml = stats.length
    ? `<div class="rp-grid">${stats
        .map(([label, value]) => `<div class="rp-stat"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`)
        .join('')}</div>`
    : '';

  const currentHtml = state.active && state.startedAt
    ? `<section class="rp-section">
        <h2>${escapeHtml(r.currentShift)} <span class="rp-badge">${escapeHtml(r.activeShift)}</span></h2>
        <p class="rp-meta">
          ${escapeHtml(dict.shiftStatus.startedAt)}: ${escapeHtml(formatWhen(state.startedAt, when))}
          &nbsp;·&nbsp; ${escapeHtml(dict.shiftStatus.operatorLabel)}: ${escapeHtml(state.operatorLabel)}
        </p>
        ${statsHtml}
        <h3>${escapeHtml(r.filesTitle)}</h3>
        ${filesTable}
        <h3>${escapeHtml(r.appsTitle)}</h3>
        ${appsTable}
      </section>`
    : '';

  const historyTable = table(
    [
      dict.ui.colDate,
      dict.ui.colDuration,
      dict.shiftStatus.operatorLabel,
      dict.history.keptLabel,
      dict.history.deletedLabel,
      dict.history.appsLabel,
      dict.history.browsersLabel,
      dict.history.locksLabel,
    ],
    state.shiftHistory.map((entry) => [
      formatWhen(entry.endedAt, when),
      durationOf(entry.startedAt, entry.endedAt),
      entry.operatorLabel,
      String(entry.filesKept),
      String(entry.filesDeleted),
      String(entry.appsReviewed),
      String(entry.browsersCleared),
      String(entry.lockCount),
    ]),
    r.noShifts,
  );

  return `<article class="rp-doc">
    <header class="rp-head">
      <div>
        <p class="rp-brand">ZamuVault <span>v${escapeHtml(version)}</span></p>
        <h1>${escapeHtml(r.documentTitle)}</h1>
      </div>
      <div class="rp-head-meta">
        <p>${escapeHtml(r.generatedAt.replace('{time}', when.format(new Date())))}</p>
        <p>${escapeHtml(dict.shiftStatus.operatorLabel)}: ${escapeHtml(state.operatorLabel)}</p>
      </div>
    </header>
    ${currentHtml}
    <section class="rp-section">
      <h2>${escapeHtml(r.historyTitle)}</h2>
      ${historyTable}
    </section>
    <footer class="rp-foot">${escapeHtml(r.footer)}</footer>
  </article>`;
}
