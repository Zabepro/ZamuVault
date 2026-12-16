import { Trash2, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '../shared/i18n';
import type { DetectedFile, Language } from '../shared/types';
import { FileTypeIcon } from './ui';

interface ConfirmDeleteModalProps {
  dict: Dictionary;
  files: DetectedFile[];
  lang: Language;
  onCancel: () => void;
  onConfirm: (files: DetectedFile[], permanent: boolean) => void;
  busy: boolean;
}

export function ConfirmDeleteModal({ dict, files, onCancel, onConfirm, busy }: ConfirmDeleteModalProps) {
  const [permanent, setPermanent] = useState(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setPermanent(false);
    if (files.length) cancelButton.current?.focus();
  }, [files]);
  if (files.length === 0) return null;

  const t = dict.ui;

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onKeyDown={(event) => { if (event.key === 'Escape' && !busy) onCancel(); }}
    >
      <div className="zv-modal max-w-md">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          <div className="flex items-start gap-3.5">
            <span className="zv-tile h-11 w-11 rounded-xl" data-tone="danger">
              {permanent ? <TriangleAlert size={21} aria-hidden="true" /> : <Trash2 size={21} aria-hidden="true" />}
            </span>
            <div className="space-y-1">
              <h2 id="confirm-delete-title" className="text-lg font-bold text-ink">{t.deleteTitle}</h2>
              <p className="text-sm text-ink-3">{permanent ? t.deletePermanent : t.deleteRecycleHint}</p>
            </div>
          </div>

          <ul className="zv-well max-h-52 space-y-1 overflow-y-auto p-2">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
                <FileTypeIcon name={file.name} path={file.path} size={24} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
                  <p className="truncate font-mono text-xs text-ink-3" title={file.path}>{file.path}</p>
                </div>
              </li>
            ))}
          </ul>

          <label className="zv-choice" data-tone="danger">
            <input type="checkbox" className="mt-0.5" checked={permanent} disabled={busy} onChange={(event) => setPermanent(event.target.checked)} />
            <span className="text-sm font-medium text-danger">{t.deletePermanent}</span>
          </label>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
          <button type="button" disabled={busy} onClick={onCancel} ref={cancelButton} className="zv-btn">
            {dict.files.cancelButton}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(files, permanent)}
            className={permanent ? 'zv-btn-danger' : 'zv-btn-primary'}
          >
            <Trash2 size={16} aria-hidden="true" />
            {permanent ? dict.files.confirmDeleteButton : dict.files.recycleAction}
          </button>
        </footer>
      </div>
    </div>
  );
}
