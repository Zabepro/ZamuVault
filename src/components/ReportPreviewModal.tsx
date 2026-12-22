import { FileDown, LoaderCircle, Printer, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import brandIcon from '../../packaging/Assets/ZamuVault.svg';
import { version } from '../../package.json';
import { api } from '../client/api';
import type { Dictionary } from '../shared/i18n';
import { ALL_REPORT_PARTS, buildReportHtml, type ReportParts } from '../shared/report';
import type { Language, ShiftSessionState } from '../shared/types';

interface ReportPreviewModalProps {
  dict: Dictionary;
  lang: Language;
  state: ShiftSessionState;
  onSaved: (path: string) => void;
  onClose: () => void;
}

/** The report as it will be printed, with a choice of parts, Print and Save PDF. */
export function ReportPreviewModal({ dict, lang, state, onSaved, onClose }: ReportPreviewModalProps) {
  const r = dict.report;
  const [parts, setParts] = useState<ReportParts>(ALL_REPORT_PARTS);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // The report is a snapshot of the moment it was opened, so it does not change while it is read.
  const [snapshot, setSnapshot] = useState(state);
  // The live state carries only the latest events; the report needs the whole record.
  useEffect(() => {
    let live = true;
    if (snapshot.active && snapshot.shiftId) {
      api.getActivity(snapshot.shiftId)
        .then((activity) => { if (live) setSnapshot((current) => ({ ...current, activity })); })
        .catch(() => undefined);
    }
    return () => { live = false; };
  }, [snapshot.active, snapshot.shiftId]);
  const closeButton = useRef<HTMLButtonElement>(null);
  const html = useMemo(
    () => buildReportHtml(snapshot, lang, dict, version, parts, brandIcon),
    [snapshot, lang, dict, parts],
  );
  const savePdf = window.zamudeskDesktop?.saveReportPdf;

  useEffect(() => closeButton.current?.focus(), []);

  const handleSavePdf = async () => {
    if (!savePdf) return;
    setSaving(true);
    setFailed(false);
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    try {
      const result = await savePdf(`ZamuVault-ripoti-${stamp}.pdf`);
      if (!result.ok) setFailed(true);
      else if (!result.canceled && result.path) onSaved(result.path);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const choices: Array<{ id: keyof ReportParts; label: string; available: boolean }> = [
    { id: 'files', label: r.partFiles, available: snapshot.active },
    { id: 'apps', label: r.partApps, available: snapshot.active },
    { id: 'settings', label: dict.system.checkTitle, available: snapshot.active },
    { id: 'browsers', label: r.partBrowsers, available: snapshot.active },
    { id: 'activity', label: dict.records.title, available: snapshot.active },
    { id: 'history', label: r.partHistory, available: !snapshot.historyLocked },
    { id: 'signatures', label: r.partSignatures, available: snapshot.active },
  ];

  return (
    <>
      <div
        className="zv-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-preview-title"
        onKeyDown={(event) => { if (event.key === 'Escape' && !saving) onClose(); }}
      >
        <div className="zv-modal h-full max-w-5xl overflow-hidden!">
          <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 id="report-preview-title" className="text-base font-bold text-ink">{r.previewTitle}</h2>
              <p className="text-xs text-ink-3">{r.previewDesc}</p>
            </div>
            {savePdf && (
              <button type="button" disabled={saving} onClick={() => void handleSavePdf()} className="zv-btn">
                {saving
                  ? <LoaderCircle size={16} className="zv-scan-spin" aria-hidden="true" />
                  : <FileDown size={16} aria-hidden="true" />}
                {r.savePdf}
              </button>
            )}
            <button type="button" disabled={saving} onClick={() => window.print()} className="zv-btn-primary">
              <Printer size={16} aria-hidden="true" />
              {r.print}
            </button>
            <button type="button" ref={closeButton} disabled={saving} onClick={onClose} aria-label={dict.ui.closeLabel} className="zv-btn-ghost zv-sm zv-icon-btn">
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line bg-surface-2 px-5 py-2.5">
            <legend className="sr-only">{r.include}</legend>
            {choices.filter((choice) => choice.available).map((choice) => (
              <label key={choice.id} className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-2">
                <input
                  type="checkbox"
                  checked={parts[choice.id]}
                  onChange={(event) => setParts((current) => ({ ...current, [choice.id]: event.target.checked }))}
                />
                {choice.label}
              </label>
            ))}
          </fieldset>
          {failed && <p role="alert" className="border-b border-line bg-danger-soft px-5 py-2 text-sm font-medium text-danger">{r.saveFailed}</p>}
          <div className="zv-report-desk" tabIndex={0} aria-label={r.documentTitle}>
            <div className="zv-report-sheet" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      </div>
      {/* The printed copy: directly in <body>, so the print styles can hide everything else. */}
      {createPortal(<div id="report-print" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />, document.body)}
    </>
  );
}
