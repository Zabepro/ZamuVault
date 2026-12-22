/*
 * Shift reports: a portable CSV export and a print/PDF HTML document.
 * Pure functions, so the renderer and the tests use exactly the same text.
 */
import { describeActivity, settingChange, settingValue } from './activity';
import { computeAppCounts, computeShiftCounts, formatBytes, formatElapsed } from './format';
import type { Dictionary } from './i18n';
import { pendingSettings, settingLevel } from './systemSettings';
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

function appStatusLabel(status: string, dict: Dictionary, uninstalled = false): string {
  if (uninstalled) return `${dict.apps.uninstalledLabel} · ${status === 'pending' ? dict.apps.statusPending : dict.apps.ackDone}`;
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
    dict.startShift.holder,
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
      state.operatorName ?? '',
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
      entry.operatorName ?? '',
      entry.filesKept,
      entry.filesDeleted,
      entry.appsReviewed,
      entry.browsersCleared,
      entry.lockCount,
    ]));
  }
  if (!state.active && state.shiftHistory.length === 0 && !state.historyLocked) lines.push(r.noShifts);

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
        appStatusLabel(app.status, dict, app.uninstalled),
        formatWhen(app.detectedAt, when),
        formatWhen(app.reviewedAt, when),
      ]));
    }
  }

  if (state.settings.length > 0) {
    lines.push('');
    lines.push(csvLine([dict.system.title]));
    lines.push(csvLine([r.colName, r.colStatus, dict.records.colDetail]));
    for (const setting of state.settings) {
      lines.push(csvLine([dict.system.names[setting.id], settingValue(setting.id, setting, dict), settingChange(setting, dict)]));
    }
  }

  if (state.activity.length > 0) {
    const exact = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
    lines.push('');
    lines.push(csvLine([dict.records.title]));
    lines.push(csvLine([dict.records.colTime, dict.records.colEvent, dict.records.colDetail]));
    for (const entry of [...state.activity].reverse()) {
      const text = describeActivity(entry, dict);
      lines.push(csvLine([formatWhen(entry.at, exact), text.title, [text.subject, text.detail].filter(Boolean).join(' · ')]));
    }
  }

  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

type Cell = string | { html: string };

function table(headers: string[], rows: Cell[][], emptyText: string): string {
  if (rows.length === 0) return `<p class="rp-empty">${escapeHtml(emptyText)}</p>`;
  const head = headers.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${typeof cell === 'string' ? escapeHtml(cell) : cell.html}</td>`).join('')}</tr>`)
    .join('');
  return `<table class="rp-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

type StatusTone = 'ok' | 'warn' | 'muted';

function badge(text: string, tone: StatusTone): Cell {
  return { html: `<span class="rp-status rp-status-${tone}">${escapeHtml(text)}</span>` };
}

/** The parts of the printed report a person can leave out. */
export interface ReportParts {
  files: boolean;
  apps: boolean;
  settings: boolean;
  browsers: boolean;
  activity: boolean;
  history: boolean;
  signatures: boolean;
}

export const ALL_REPORT_PARTS: ReportParts = {
  files: true, apps: true, settings: true, browsers: true, activity: true, history: true, signatures: true,
};

/** Printable report document: the preview, the Windows print dialog and Save as PDF all use it. */
export function buildReportHtml(
  state: ShiftSessionState,
  lang: Language,
  dict: Dictionary,
  version: string,
  parts: ReportParts = ALL_REPORT_PARTS,
  logoUrl = '',
): string {
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const r = dict.report;
  const nowIso = new Date().toISOString();
  const section = (title: string, body: string, count?: number) => `<section class="rp-section">
      <h2>${escapeHtml(title)}${count === undefined ? '' : ` <span class="rp-count">${count}</span>`}</h2>
      ${body}
    </section>`;
  const facts = (items: Array<[string, string]>) => `<dl class="rp-facts">${items
    .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join('')}</dl>`;

  const sections: string[] = [];
  let factsHtml = '';
  if (state.active && state.startedAt) {
    const files = computeShiftCounts(state.files);
    const apps = computeAppCounts(state.apps);
    const sessions = state.browsers.sessions.filter((session) => session.status !== 'idle');
    const waiting = files.pending + apps.pending + pendingSettings(state.settings).length + sessions.filter((session) => session.status === 'detected').length;

    factsHtml = facts([
      ...(state.operatorName ? [[dict.startShift.holder, state.operatorName] as [string, string]] : []),
      [dict.shiftStatus.operatorLabel, state.operatorLabel],
      [r.started, formatWhen(state.startedAt, when)],
      [dict.shiftStatus.shiftDuration, durationOf(state.startedAt, nowIso)],
      [r.state, r.activeShift],
    ]);

    const stats: Array<[string, string | number]> = [
      [dict.metrics.pendingFiles, files.pending],
      [dict.history.keptLabel, files.kept],
      [dict.history.deletedLabel, files.deleted],
      [dict.metrics.newApps, state.apps.length],
      [dict.history.browsersLabel, sessions.length],
    ];
    const periods = (state.closedPeriods ?? [])
      .map((period) => `${formatWhen(period.from, when)} – ${formatWhen(period.to, when)}`)
      .join('; ');
    sections.push(section(r.currentShift, `
      <p class="rp-callout rp-callout-${waiting > 0 ? 'warn' : 'ok'}">${escapeHtml(waiting > 0 ? r.attention.replace('{n}', String(waiting)) : r.allReviewed)}</p>
      <div class="rp-grid">${stats
        .map(([label, value]) => `<div class="rp-stat"><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`)
        .join('')}</div>
      ${periods ? `<p class="rp-note">${escapeHtml(r.closedPeriods.replace('{list}', periods))}</p>` : ''}`));

    if (parts.files) {
      sections.push(section(r.filesTitle, table(
        [r.colName, r.colFolder, r.colSize, r.colStatus, r.colDetected, r.colReviewed],
        state.files.map((file) => [
          file.savedOutside
            ? { html: `${escapeHtml(file.name)}<small>${escapeHtml(file.savedOutside === 'closed' ? dict.files.whileClosedBadge : dict.files.betweenBadge)}</small>` }
            : file.name,
          file.folderLabel,
          formatBytes(file.sizeBytes),
          badge(fileStatusLabel(file.status, dict), file.status === 'kept' ? 'ok' : file.status === 'pending' ? 'warn' : 'muted'),
          formatWhen(file.detectedAt, when),
          formatWhen(file.reviewedAt, when) || '—',
        ]),
        r.noFiles,
      ), state.files.length));
    }
    if (parts.apps) {
      sections.push(section(r.appsTitle, table(
        [r.colName, r.colType, r.colPublisher, r.colStatus, r.colDetected],
        state.apps.map((app) => [
          app.name,
          app.appType,
          app.publisher || '—',
          badge(appStatusLabel(app.status, dict, app.uninstalled), app.status === 'trusted' ? 'ok' : app.status === 'pending' ? 'warn' : 'muted'),
          formatWhen(app.detectedAt, when),
        ]),
        r.noApps,
      ), state.apps.length));
    }
    if (parts.settings && state.settings.length > 0) {
      sections.push(section(dict.system.title, table(
        [r.colName, r.colStatus, dict.records.colDetail],
        state.settings.map((setting) => {
          const risk = settingLevel(setting.id, setting) === 'risk';
          return [
            dict.system.names[setting.id],
            badge(settingValue(setting.id, setting, dict), risk || setting.change?.status === 'pending' ? 'warn' : 'ok'),
            settingChange(setting, dict) ?? dict.system.checkDone,
          ];
        }),
        dict.system.waiting,
      )));
    }
    if (parts.browsers) {
      sections.push(section(r.browsersTitle, table(
        [dict.browsers.colBrowser, dict.browsers.colProfile, r.colAccount, r.colStatus],
        sessions.map((session) => [
          session.browserLabel,
          session.profileName,
          session.maskedIdentity || '—',
          session.status === 'cleared' ? badge(dict.browsers.statusCleared, 'ok') : badge(dict.files.statusPending, 'warn'),
        ]),
        state.browsers.autoDetectEnabled ? r.noBrowsers : r.browsersOff,
      ), sessions.length));
    }
  }

  if (parts.activity && state.active) {
    const clock = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    sections.push(section(dict.records.title, table(
      [dict.records.colTime, dict.records.colEvent, dict.records.colDetail],
      [...state.activity].reverse().map((entry) => {
        const text = describeActivity(entry, dict);
        return [formatWhen(entry.at, clock), text.title, [text.subject, text.detail].filter(Boolean).join(' · ') || '—'];
      }),
      dict.records.empty,
    ), state.activity.length));
  }

  if (parts.history && !state.historyLocked) {
    sections.push(section(r.historyTitle, table(
      [
        dict.ui.colDate,
        dict.ui.colDuration,
        state.shiftHistory.some((entry) => entry.operatorName)
          ? `${dict.startShift.holder} · ${dict.shiftStatus.operatorLabel}` : dict.shiftStatus.operatorLabel,
        dict.history.keptLabel,
        dict.history.deletedLabel,
        dict.history.appsLabel,
        dict.history.browsersLabel,
        dict.history.locksLabel,
      ],
      state.shiftHistory.map((entry) => [
        formatWhen(entry.endedAt, when),
        durationOf(entry.startedAt, entry.endedAt),
        [entry.operatorName, entry.operatorLabel].filter(Boolean).join(' · '),
        String(entry.filesKept),
        String(entry.filesDeleted),
        String(entry.appsReviewed),
        String(entry.browsersCleared),
        String(entry.lockCount),
      ]),
      r.noShifts,
    ), state.shiftHistory.length));
  }

  if (parts.signatures && state.active) {
    const side = (title: string, name = '') => `<div class="rp-sign"><h3>${escapeHtml(title)}</h3>${[r.signName, r.signature, r.signDate]
      .map((label, index) => `<p><span>${escapeHtml(label)}</span><i>${index === 0 ? escapeHtml(name) : ''}</i></p>`)
      .join('')}</div>`;
    sections.push(`<section class="rp-section rp-keep">
      <h2>${escapeHtml(r.signaturesTitle)}</h2>
      <div class="rp-signs">${side(r.handedOver, state.operatorName)}${side(r.received)}</div>
    </section>`);
  }

  const reference = state.active && state.shiftId ? state.shiftId.slice(0, 8).toUpperCase() : '';
  return `<article class="rp-doc">
    <header class="rp-head">
      <div class="rp-title">
        ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="">` : ''}
        <div>
          <p class="rp-brand">ZamuVault <span>v${escapeHtml(version)}</span></p>
          <h1>${escapeHtml(r.documentTitle)}</h1>
        </div>
      </div>
      <div class="rp-head-meta">
        <p>${escapeHtml(r.generatedAt.replace('{time}', when.format(new Date())))}</p>
        ${reference ? `<p>${escapeHtml(r.reference)}: <b>${escapeHtml(reference)}</b></p>` : ''}
      </div>
    </header>
    ${factsHtml}
    ${sections.join('')}
    <footer class="rp-foot">${escapeHtml(r.footer)}</footer>
  </article>`;
}
