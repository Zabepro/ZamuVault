import { TriangleAlert } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Dictionary } from '../shared/i18n';
import { fill } from './ui';

interface ConfirmClearHistoryModalProps {
  dict: Dictionary;
  onCancel: () => void;
  onConfirm: () => void;
  busy: boolean;
  historyCount: number;
}

export function ConfirmClearHistoryModal({ dict, onCancel, onConfirm, busy, historyCount }: ConfirmClearHistoryModalProps) {
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButton.current?.focus();
  }, []);

  return (
    <div
      className="zv-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="clear-history-title"
      aria-describedby="clear-history-description"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !busy) onCancel();
      }}
    >
      <div className="zv-modal max-w-md">
        <div className="space-y-5 p-6">
          <div className="flex items-start gap-3.5">
            <span className="zv-tile h-11 w-11 rounded-xl" data-tone="danger">
              <TriangleAlert size={21} aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 id="clear-history-title" className="text-lg font-bold text-ink">{dict.report.clearHistoryTitle}</h2>
              <p id="clear-history-description" className="text-sm leading-relaxed text-ink-3">
                {fill(dict.report.clearHistoryDesc, { count: historyCount })}
              </p>
            </div>
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
          <button type="button" disabled={busy} onClick={onCancel} ref={cancelButton} className="zv-btn">
            {dict.files.cancelButton}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="zv-btn-danger">
            <TriangleAlert size={16} aria-hidden="true" />
            {dict.report.clearHistoryConfirm}
          </button>
        </footer>
      </div>
    </div>
  );
}
