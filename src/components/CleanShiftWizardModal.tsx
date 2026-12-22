import { AppWindow, ClipboardCheck, FolderSearch, Globe, Lock, ShieldCheck, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { settingChange } from '../shared/activity';
import type { Dictionary } from '../shared/i18n';
import type { BrowserAccountSummary, DetectedApp, DetectedFile, SystemSetting } from '../shared/types';
import { Switch } from './ui';

interface CleanShiftWizardModalProps {
  dict: Dictionary;
  lang: 'sw' | 'en';
  open: boolean;
  pendingFiles: DetectedFile[];
  pendingApps: DetectedApp[];
  changedSettings: SystemSetting[];
  detectedBrowsers: BrowserAccountSummary[];
  onClose: () => void;
  onExecuteClean: (payload: {
    keepFileIds: string[];
    deleteFileIds: string[];
    confirmDelete: boolean;
    trustAppIds: string[];
    reviewSettings: boolean;
    clearBrowsers: boolean;
    closeBrowsers: boolean;
    permanent: boolean;
    lockAfterClean: boolean;
  }) => void;
  busy: boolean;
}

function Step({ icon: Icon, title, count, children }: { icon: typeof Globe; title: string; count?: number; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-4">
      <header className="mb-3 flex items-center gap-2.5">
        <span className="zv-tile h-8 w-8 rounded-lg" data-tone="accent">
          <Icon size={16} aria-hidden="true" />
        </span>
        <h3 className="flex-1 text-sm font-semibold text-ink">{title}</h3>
        {typeof count === 'number' && (
          <span className="zv-badge font-mono" data-tone={count > 0 ? 'warn' : undefined}>{count}</span>
        )}
      </header>
      {children}
    </section>
  );
}

function SwitchRow({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (next: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <span className={`text-sm ${disabled ? 'text-ink-3' : 'text-ink-2'}`}>{label}</span>
      <Switch checked={checked} label={label} disabled={disabled} onChange={onChange} />
    </div>
  );
}

export function CleanShiftWizardModal({
  dict,
  open,
  pendingFiles,
  pendingApps,
  changedSettings,
  detectedBrowsers,
  onClose,
  onExecuteClean,
  busy,
}: CleanShiftWizardModalProps) {
  const [fileChoice, setFileChoice] = useState<'keep' | 'delete' | 'skip'>('skip');
  const [confirmedFiles, setConfirmedFiles] = useState<string>();
  const fileSelection = JSON.stringify(pendingFiles.map((file) => file.id));
  const confirmDeleteChecked = confirmedFiles === fileSelection;
  const [trustApps, setTrustApps] = useState(false);
  const [settingsSeen, setSettingsSeen] = useState(false);
  const [clearBrowsers, setClearBrowsers] = useState(true);
  const [closeBrowsers, setCloseBrowsers] = useState(false);
  const [lockAfterClean, setLockAfterClean] = useState(false);
  const w = dict.wizard;

  if (!open) return null;

  const canSubmit = fileChoice !== 'delete' || pendingFiles.length === 0 || confirmDeleteChecked;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onExecuteClean({
      keepFileIds: fileChoice === 'keep' ? pendingFiles.map((file) => file.id) : [],
      deleteFileIds: fileChoice === 'delete' ? pendingFiles.map((file) => file.id) : [],
      confirmDelete: fileChoice === 'delete' && confirmDeleteChecked,
      trustAppIds: trustApps ? pendingApps.map((app) => app.id) : [],
      reviewSettings: settingsSeen,
      clearBrowsers,
      closeBrowsers: clearBrowsers && closeBrowsers,
      permanent: false,
      lockAfterClean,
    });
  };

  const choices: Array<{ id: 'skip' | 'keep' | 'delete'; label: string }> = [
    { id: 'skip', label: w.skipFilesLabel },
    { id: 'keep', label: w.keepPendingLabel },
    { id: 'delete', label: w.deletePendingLabel },
  ];

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clean-wizard-title"
      onKeyDown={(event) => { if (event.key === 'Escape' && !busy) onClose(); }}
    >
      <div className="zv-modal max-w-xl">
        <header className="flex items-start gap-3.5 border-b border-line p-5 sm:p-6">
          <span className="zv-tile h-11 w-11 rounded-xl" data-tone="accent">
            <ClipboardCheck size={22} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 id="clean-wizard-title" className="text-lg font-bold text-ink">{w.title}</h2>
            <p className="text-sm text-ink-3">{w.subtitle}</p>
          </div>
          <button type="button" disabled={busy} onClick={onClose} aria-label={dict.ui.closeLabel} className="zv-btn-ghost zv-sm zv-icon-btn">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <Step icon={FolderSearch} title={w.stepFiles} count={pendingFiles.length}>
            {pendingFiles.length === 0 ? (
              <p className="text-sm text-ink-3">{w.nothingPending}</p>
            ) : (
              <fieldset className="space-y-2">
                <legend className="mb-2 text-[13px] text-ink-3">{dict.ui.wizardFilesQuestion}</legend>
                {choices.map((choice) => (
                  <label key={choice.id} className="zv-choice" data-tone={choice.id === 'delete' ? 'danger' : undefined}>
                    <input
                      type="radio"
                      name="wizard-file-choice"
                      className="mt-0.5"
                      checked={fileChoice === choice.id}
                      onChange={() => {
                        setFileChoice(choice.id);
                        if (choice.id !== 'delete') setConfirmedFiles(undefined);
                      }}
                    />
                    <span className={`text-sm font-medium ${choice.id === 'delete' ? 'text-danger' : 'text-ink'}`}>{choice.label}</span>
                  </label>
                ))}
                {fileChoice === 'delete' && (
                  <div className="space-y-2.5 rounded-xl border border-danger/30 bg-danger-soft p-3">
                    <ul className="max-h-28 space-y-0.5 overflow-y-auto font-mono text-xs text-ink-2">
                      {pendingFiles.map((file) => <li key={file.id} className="break-all">{file.name}</li>)}
                    </ul>
                    <label className="flex items-start gap-2 text-sm font-medium text-danger">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={confirmDeleteChecked}
                        onChange={(event) => setConfirmedFiles(event.target.checked ? fileSelection : undefined)}
                      />
                      {w.confirmDeleteCheck}
                    </label>
                  </div>
                )}
              </fieldset>
            )}
          </Step>

          <Step icon={AppWindow} title={w.stepApps} count={pendingApps.length}>
            <SwitchRow label={w.trustAppsLabel} checked={trustApps} disabled={pendingApps.length === 0} onChange={setTrustApps} />
          </Step>

          {changedSettings.length > 0 && (
            <Step icon={ShieldCheck} title={dict.system.checkTitle} count={changedSettings.length}>
              <ul className="mb-2 space-y-1 text-[13px] text-ink-2">
                {changedSettings.map((setting) => (
                  <li key={setting.id} className="break-words">
                    <span className="font-semibold text-ink">{dict.system.names[setting.id]}</span> · {settingChange(setting, dict)}
                  </li>
                ))}
              </ul>
              <SwitchRow label={dict.system.wizardLabel} checked={settingsSeen} onChange={setSettingsSeen} />
            </Step>
          )}

          <Step icon={Globe} title={w.stepBrowsers} count={detectedBrowsers.length}>
            <SwitchRow label={dict.ui.wizardClearBrowsers} checked={clearBrowsers} onChange={setClearBrowsers} />
            <SwitchRow
              label={dict.ui.wizardCloseBrowsers}
              checked={closeBrowsers && clearBrowsers}
              disabled={!clearBrowsers}
              onChange={setCloseBrowsers}
            />
          </Step>

          <Step icon={Lock} title={dict.ui.wizardLockTitle}>
            <SwitchRow label={w.lockAfterLabel} checked={lockAfterClean} onChange={setLockAfterClean} />
            <p className="mt-1 text-xs text-ink-3">{w.handoverHint}</p>
          </Step>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-5 py-4 sm:px-6">
          <button type="button" disabled={busy} onClick={onClose} className="zv-btn">
            {dict.files.cancelButton}
          </button>
          <button type="button" disabled={busy || !canSubmit} onClick={handleSubmit} className="zv-btn-primary">
            <ClipboardCheck size={16} aria-hidden="true" />
            {w.executeBtn}
          </button>
        </footer>
      </div>
    </div>
  );
}
