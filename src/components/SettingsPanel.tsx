import {
  ArrowUpCircle,
  Download,
  Folder,
  FolderPlus,
  FolderSearch,
  Info,
  Lock,
  Monitor,
  Moon,
  Palette,
  Plus,
  Power,
  ShieldCheck,
  Sun,
  TimerReset,
  Trash2,
  Upload,
  X,
  type LucideIcon,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { ApiError, api, errorText } from '../client/api';
import type { Dictionary } from '../shared/i18n';
import type {
  BackgroundModeConfig,
  Language,
  OwnerSecurityState,
  ProtectionConfig,
  SettingsBackup,
  ThemeMode,
  TrustedItem,
  WatchedFolder,
} from '../shared/types';
import { FOLDER_ICONS, SectionHeader, Switch } from './ui';
import { PinInput } from './PinInput';
import { TIMEOUT_PRESETS } from './ProtectionPanel';
import { UpdateSection } from './UpdateSection';

/** The ids are also the targets the Assistant opens. */
export type SettingsSectionId =
  | 'settings-folders' | 'settings-lock' | 'settings-security' | 'settings-startup' | 'settings-appearance'
  | 'settings-trusted' | 'settings-backup' | 'settings-updates' | 'settings-about';

interface SettingsPanelProps {
  section: SettingsSectionId;
  onChangeSection: (section: SettingsSectionId) => void;
  dict: Dictionary;
  version: string;
  lang: Language;
  onChangeLang: (language: Language) => void;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  protection: ProtectionConfig;
  onUpdateProtection: (partial: Partial<ProtectionConfig>) => void;
  background: BackgroundModeConfig;
  onUpdateBackground: (partial: Partial<BackgroundModeConfig>) => void;
  trustedItems: TrustedItem[];
  onAddTrusted: (value: string) => void;
  onRemoveTrusted: (id: string) => void;
  folders: WatchedFolder[];
  onAddFolder: (path: string, label?: string) => Promise<void>;
  onToggleFolder: (id: string) => void;
  onRemoveFolder: (id: string) => void;
  ownerSecurity: OwnerSecurityState;
  onSetOwnerPin: (newPin: string, currentPin: string) => Promise<void>;
  onRemoveOwnerPin: (pin: string) => Promise<void>;
  onImportSettings: (backup: unknown, onSuccess: () => void) => Promise<boolean>;
  onExportSettings: (onReady: (backup: SettingsBackup) => void) => void;
  busy: boolean;
}

interface InlineNotice {
  ok: boolean;
  text: string;
}

const WARNING_PRESETS = [10, 15, 30];

/** One page of the settings: only the one chosen in the menu is on screen. */
function SettingsSection({
  id,
  open,
  icon,
  title,
  description,
  children,
}: {
  id: SettingsSectionId;
  open: SettingsSectionId;
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}) {
  if (open !== id) return null;
  return (
    <section id={id} aria-labelledby={id + '-title'} className="zv-card zv-page p-5 sm:p-6">
      <SectionHeader id={id + '-title'} icon={icon} title={title} description={description} />
      <div className="mt-6">{children}</div>
    </section>
  );
}

function SettingRow({ title, hint, control }: { title: string; hint?: string; control: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {hint && <p className="text-[13px] text-ink-3">{hint}</p>}
      </div>
      {control}
    </div>
  );
}

export function SettingsPanel({
  dict,
  version,
  lang,
  onChangeLang,
  themeMode,
  onChangeTheme,
  protection,
  onUpdateProtection,
  background,
  onUpdateBackground,
  trustedItems,
  onAddTrusted,
  onRemoveTrusted,
  folders,
  onAddFolder,
  onToggleFolder,
  onRemoveFolder,
  ownerSecurity,
  onSetOwnerPin,
  onRemoveOwnerPin,
  onImportSettings,
  onExportSettings,
  busy,
  section,
  onChangeSection,
}: SettingsPanelProps) {
  const [folderPath, setFolderPath] = useState('');
  const [folderLabel, setFolderLabel] = useState('');
  const [choosingFolder, setChoosingFolder] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [trustedInput, setTrustedInput] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinNotice, setPinNotice] = useState<InlineNotice | null>(null);
  const [backupNotice, setBackupNotice] = useState<InlineNotice | null>(null);
  const [pendingImport, setPendingImport] = useState<{ path: string; backup: unknown } | null>(null);
  const backupFileInput = useRef<HTMLInputElement>(null);
  const s = dict.settings;
  const t = dict.ui;
  // Desktop shortcut of the Store install; null hides the row (development run or preview).
  const [desktopShortcut, setDesktopShortcut] = useState<boolean | null>(null);
  const [shortcutBusy, setShortcutBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void window.zamudeskDesktop?.getDesktopShortcut?.()
      .then((exists) => { if (active) setDesktopShortcut(exists ?? null); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const changeDesktopShortcut = async (present: boolean) => {
    setShortcutBusy(true);
    try {
      const exists = await window.zamudeskDesktop?.setDesktopShortcut?.(present);
      if (typeof exists === 'boolean') setDesktopShortcut(exists);
    } finally {
      setShortcutBusy(false);
    }
  };
  const p = dict.pin;
  const u = dict.updates;
  const actionErrorText = (error: unknown) =>
    error instanceof ApiError ? errorText(error, dict.errors) : dict.errors.generic;

  const handleSubmitPin = async (event: FormEvent) => {
    event.preventDefault();
    setPinNotice(null);
    if (!/^\d{4,8}$/.test(newPin)) {
      setPinNotice({ ok: false, text: dict.errors.pinFormat });
      return;
    }
    if (newPin !== confirmPin) {
      setPinNotice({ ok: false, text: p.mismatch });
      return;
    }
    try {
      await onSetOwnerPin(newPin, currentPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinNotice({ ok: true, text: p.savedMsg });
    } catch (error) {
      setPinNotice({ ok: false, text: actionErrorText(error) });
    }
  };

  const handleRemovePin = async () => {
    setPinNotice(null);
    try {
      await onRemoveOwnerPin(currentPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinNotice({ ok: true, text: p.removedMsg });
    } catch (error) {
      setPinNotice({ ok: false, text: actionErrorText(error) });
    }
  };

  const saveBackup = async (backup: SettingsBackup) => {
    try {
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
      const suggestedName = `ZamuVault-mipangilio-${stamp}.json`;
      const content = JSON.stringify(backup, null, 2) + '\n';
      const save = window.zamudeskDesktop?.saveTextFile;
      if (save) {
        const result = await save(suggestedName, content, 'json');
        if (result.ok && !result.canceled && result.path) {
          setBackupNotice({ ok: true, text: t.exportedMsg.replace('{path}', result.path) });
        } else if (!result.ok) {
          setBackupNotice({ ok: false, text: t.backupFailedMsg });
        }
        return;
      }
      // Browser fallback when the desktop bridge is not present (development preview).
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = suggestedName;
      anchor.click();
      URL.revokeObjectURL(url);
      setBackupNotice({ ok: true, text: t.exportedMsg.replace('{path}', suggestedName) });
    } catch {
      setBackupNotice({ ok: false, text: t.backupFailedMsg });
    }
  };

  const acceptBackupText = (content: string, filePath: string) => {
    try {
      const backup: unknown = JSON.parse(content.replace(/^\uFEFF/, ''));
      setPendingImport({ path: filePath, backup });
      setBackupNotice(null);
    } catch {
      setBackupNotice({ ok: false, text: t.backupFailedMsg });
    }
  };

  const handleChooseImport = async () => {
    setBackupNotice(null);
    try {
      const open = window.zamudeskDesktop?.openTextFile;
      if (open) {
        const result = await open('json');
        if (result.ok && !result.canceled && typeof result.content === 'string') {
          acceptBackupText(result.content, result.path ?? '');
        } else if (!result.ok) {
          setBackupNotice({ ok: false, text: t.backupFailedMsg });
        }
        return;
      }
      backupFileInput.current?.click();
    } catch {
      setBackupNotice({ ok: false, text: t.backupFailedMsg });
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    // The notice is shown from the success callback too, so it still appears after the owner
    // confirms the PIN prompt that opens when protected settings are imported.
    await onImportSettings(pendingImport.backup, () => setBackupNotice({ ok: true, text: t.importedMsg }));
    setPendingImport(null);
  };

  const handleSubmitFolder = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!folderPath.trim()) {
      setFormError(dict.errors.invalidFolder);
      return;
    }
    try {
      await onAddFolder(folderPath.trim(), folderLabel.trim() || undefined);
      setFolderPath('');
      setFolderLabel('');
    } catch (error) {
      setFormError(error instanceof ApiError ? errorText(error, dict.errors) : dict.errors.invalidFolder);
    }
  };

  const chooseFolder = async () => {
    setChoosingFolder(true);
    setFormError(null);
    try {
      const chosen = await window.zamudeskDesktop?.chooseFolder();
      if (chosen) await onAddFolder(chosen);
    } catch (error) {
      setFormError(error instanceof ApiError ? errorText(error, dict.errors) : dict.errors.invalidFolder);
    } finally {
      setChoosingFolder(false);
    }
  };

  const handleSubmitTrusted = (event: FormEvent) => {
    event.preventDefault();
    if (!trustedInput.trim()) return;
    onAddTrusted(trustedInput.trim());
    setTrustedInput('');
  };

  const sections: Array<{ id: SettingsSectionId; label: string; icon: LucideIcon }> = [
    { id: 'settings-folders', label: s.foldersTitle, icon: FolderSearch },
    { id: 'settings-lock', label: dict.overview.lockCardTitle, icon: TimerReset },
    { id: 'settings-security', label: p.sectionTitle, icon: Lock },
    { id: 'settings-trusted', label: s.trustedTitle, icon: ShieldCheck },
    { id: 'settings-startup', label: s.startupTitle, icon: Power },
    { id: 'settings-appearance', label: s.themeTitle, icon: Palette },
    { id: 'settings-backup', label: t.backupTitle, icon: Download },
    { id: 'settings-updates', label: u.title, icon: ArrowUpCircle },
    { id: 'settings-about', label: s.aboutTitle, icon: Info },
  ];

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: LucideIcon }> = [
    { id: 'system', label: s.themeSystem, icon: Monitor },
    { id: 'light', label: s.themeLight, icon: Sun },
    { id: 'dark', label: s.themeDark, icon: Moon },
  ];

  return (
    <div className="@container">
      <div className="grid items-start gap-6 @4xl:grid-cols-[16rem_minmax(0,1fr)]">
        <label className="sr-only @4xl:hidden" htmlFor="settings-jump">{s.title}</label>
        <select
          id="settings-jump"
          value={section}
          aria-label={s.title}
          className="zv-input w-full @4xl:hidden"
          onChange={(event) => onChangeSection(event.target.value as SettingsSectionId)}
        >
          {sections.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>

        <nav aria-label={s.title} className="zv-card sticky top-24 hidden flex-col gap-0.5 p-2 @4xl:flex">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeSection(id)}
              aria-current={section === id ? 'page' : undefined}
              className="zv-nav-item zv-settings-item"
            >
              <Icon size={16} aria-hidden="true" className="shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-6">
          <SettingsSection open={section} id="settings-appearance" icon={Palette} title={s.themeTitle} description={t.appearanceDesc}>
            <div className="grid gap-3 @xl:grid-cols-3" role="group" aria-label={s.themeTitle}>
              {themeOptions.map(({ id, label, icon: Icon }) => {
                const active = themeMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeTheme(id)}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-semibold transition-colors ${
                      active ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line bg-surface-2 text-ink hover:border-line-strong'
                    }`}
                  >
                    <span className="zv-tile h-9 w-9" data-tone={active ? 'accent' : 'neutral'}>
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 border-t border-line pt-5">
              <SettingRow
                title={t.languageTitle}
                control={
                  <div className="zv-seg" role="group" aria-label={dict.languageLabel}>
                    {(['sw', 'en'] as const).map((code) => (
                      <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => onChangeLang(code)}>
                        {code === 'sw' ? 'Kiswahili' : 'English'}
                      </button>
                    ))}
                  </div>
                }
              />
            </div>
          </SettingsSection>

          <SettingsSection open={section} id="settings-folders" icon={FolderSearch} title={s.foldersTitle} description={t.foldersDesc}>
            <ul className="zv-divider rounded-xl border border-line">
              {folders.map((folder) => {
                const FolderIcon = FOLDER_ICONS[folder.id] ?? Folder;
                return <li key={folder.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="zv-tile h-9 w-9" data-tone={folder.enabled && folder.exists ? 'accent' : 'neutral'}>
                    <FolderIcon size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">{folder.label}</span>
                      {folder.systemFolder && <span className="zv-badge">{t.systemFolder}</span>}
                      {!folder.exists && <span className="zv-badge" data-tone="danger">{s.folderMissing}</span>}
                    </div>
                    <p className="truncate font-mono text-xs text-ink-3" title={folder.path}>{folder.path}</p>
                  </div>
                  <span className="hidden text-xs font-semibold text-ink-3 @xl:inline">
                    {folder.enabled ? s.folderToggleOn : s.folderToggleOff}
                  </span>
                  <Switch
                    checked={folder.enabled}
                    label={`${folder.label}: ${folder.enabled ? s.folderToggleOn : s.folderToggleOff}`}
                    disabled={busy}
                    onChange={() => onToggleFolder(folder.id)}
                  />
                  {!folder.systemFolder && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemoveFolder(folder.id)}
                      aria-label={`${s.removeFolderBtn} ${folder.label}`}
                      title={s.removeFolderBtn}
                      className="zv-btn-ghost zv-sm zv-icon-btn zv-text-danger"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </li>;
              })}
            </ul>

            <div className="mt-4 flex flex-wrap items-start gap-3">
              {window.zamudeskDesktop?.chooseFolder && (
                <button type="button" onClick={() => void chooseFolder()} disabled={busy || choosingFolder} className="zv-btn-primary">
                  <FolderPlus size={16} aria-hidden="true" />
                  {s.chooseFolder}
                </button>
              )}
              <details className="group min-w-0 flex-1">
                <summary className="zv-btn inline-flex list-none">
                  <Plus size={16} aria-hidden="true" />
                  {dict.ui.addManually}
                </summary>
                <form onSubmit={handleSubmitFolder} className="mt-3 grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
                  <label className="sr-only" htmlFor="folder-label-input">{s.addFolderLabelPlaceholder}</label>
                  <input
                    id="folder-label-input"
                    type="text"
                    value={folderLabel}
                    onChange={(event) => setFolderLabel(event.target.value)}
                    placeholder={s.addFolderLabelPlaceholder}
                    className="zv-input"
                  />
                  <label className="sr-only" htmlFor="folder-path-input">{s.addFolderPlaceholder}</label>
                  <input
                    id="folder-path-input"
                    type="text"
                    value={folderPath}
                    onChange={(event) => setFolderPath(event.target.value)}
                    placeholder={s.addFolderPlaceholder}
                    className="zv-input font-mono"
                  />
                  <button type="submit" disabled={busy} className="zv-btn">
                    <FolderPlus size={16} aria-hidden="true" />
                    {s.addFolderBtn}
                  </button>
                </form>
              </details>
            </div>
            {formError && <p role="alert" className="mt-3 text-sm font-medium text-danger">{formError}</p>}
          </SettingsSection>

          <SettingsSection open={section} id="settings-lock" icon={TimerReset} title={dict.overview.lockCardTitle} description={dict.overview.howLockTitle}>
            <div className="zv-divider">
            <SettingRow
              title={dict.protection.enableTimerBtn}
              hint={dict.overview.howLock}
              control={
                <Switch
                  checked={protection.enabled}
                  label={dict.protection.enableTimerBtn}
                  disabled={busy}
                  onChange={(enabled) => onUpdateProtection({ enabled })}
                />
              }
            />
            <SettingRow
              title={dict.protection.timeoutLabel}
              control={
                <div className="zv-seg" role="group" aria-label={dict.protection.timeoutLabel}>
                  {TIMEOUT_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      disabled={busy || !protection.enabled}
                      aria-pressed={protection.idleTimeoutMinutes === mins}
                      onClick={() => onUpdateProtection({ idleTimeoutMinutes: mins })}
                      className="tabular-nums"
                    >
                      {mins} {dict.metrics.minutesUnit}
                    </button>
                  ))}
                </div>
              }
            />
            <SettingRow
              title={dict.protection.warningLabel}
              hint={t.lockSettingsDesc}
              control={
                <div className="zv-seg" role="group" aria-label={dict.protection.warningLabel}>
                  {WARNING_PRESETS.map((secs) => (
                    <button
                      key={secs}
                      type="button"
                      disabled={busy}
                      aria-pressed={protection.warningSeconds === secs}
                      onClick={() => onUpdateProtection({ warningSeconds: secs })}
                      className="tabular-nums"
                    >
                      {secs} {dict.protection.secondsUnit}
                    </button>
                  ))}
                </div>
              }
            />
            </div>
          </SettingsSection>

          <SettingsSection open={section} id="settings-security" icon={Lock} title={p.sectionTitle} description={p.sectionDesc}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="zv-badge" data-tone={ownerSecurity.pinEnabled ? 'ok' : 'neutral'}>
                {ownerSecurity.pinEnabled ? p.stateOn : p.stateOff}
              </span>
              <span className="text-xs text-ink-3">{p.hint} {p.lockoutNote}</span>
            </div>
            <form onSubmit={handleSubmitPin} className="mt-4 space-y-3.5">
              {ownerSecurity.pinEnabled && (
                <div className="flex flex-col gap-1.5 @xl:flex-row @xl:items-center @xl:gap-4">
                  <label htmlFor="pin-current" className="text-xs font-semibold text-ink-2 @xl:w-36 @xl:shrink-0">{p.currentLabel}</label>
                  <PinInput id="pin-current" label={p.currentLabel} value={currentPin} onChange={setCurrentPin} showLabel={p.showPin} hideLabel={p.hidePin} disabled={busy} />
                </div>
              )}
              <div className="flex flex-col gap-1.5 @xl:flex-row @xl:items-center @xl:gap-4">
                <label htmlFor="pin-new" className="text-xs font-semibold text-ink-2 @xl:w-36 @xl:shrink-0">{p.newLabel}</label>
                <PinInput id="pin-new" label={p.newLabel} value={newPin} onChange={setNewPin} showLabel={p.showPin} hideLabel={p.hidePin} disabled={busy} />
              </div>
              <div className="flex flex-col gap-1.5 @xl:flex-row @xl:items-center @xl:gap-4">
                <label htmlFor="pin-confirm" className="text-xs font-semibold text-ink-2 @xl:w-36 @xl:shrink-0">{p.confirmLabel}</label>
                <PinInput id="pin-confirm" label={p.confirmLabel} value={confirmPin} onChange={setConfirmPin} showLabel={p.showPin} hideLabel={p.hidePin} disabled={busy} />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button type="submit" disabled={busy || newPin.length < 4 || confirmPin.length < 4} className="zv-btn-primary">
                  <Lock size={16} aria-hidden="true" />
                  {ownerSecurity.pinEnabled ? p.changeBtn : p.setBtn}
                </button>
                {ownerSecurity.pinEnabled && (
                  <button
                    type="button"
                    disabled={busy || currentPin.length < 4}
                    onClick={() => void handleRemovePin()}
                    className="zv-btn zv-text-danger"
                  >
                    {p.removeBtn}
                  </button>
                )}
              </div>
            </form>
            {pinNotice && (
              <p
                role="status"
                className={`mt-3 rounded-xl border px-4 py-2.5 text-sm font-medium ${
                  pinNotice.ok ? 'border-ok/30 bg-ok-soft text-ok' : 'border-danger/30 bg-danger-soft text-danger'
                }`}
              >
                {pinNotice.text}
              </p>
            )}
          </SettingsSection>

          <SettingsSection open={section} id="settings-startup" icon={Power} title={s.startupTitle} description={t.startupDesc}>
            <div className="zv-divider">
              <SettingRow
                title={s.runAtStartupLabel}
                hint={t.runAtStartupHint}
                control={
                  <Switch
                    checked={background.runAtStartup}
                    label={s.runAtStartupLabel}
                    disabled={busy || background.windowsStartupSupported === false}
                    onChange={(runAtStartup) => onUpdateBackground({ runAtStartup })}
                  />
                }
              />
              {desktopShortcut !== null && (
                <SettingRow
                  title={t.desktopShortcutLabel}
                  hint={t.desktopShortcutHint}
                  control={
                    <Switch
                      checked={desktopShortcut}
                      label={t.desktopShortcutLabel}
                      disabled={shortcutBusy}
                      onChange={(present) => void changeDesktopShortcut(present)}
                    />
                  }
                />
              )}
            </div>
          </SettingsSection>

          <SettingsSection open={section} id="settings-backup" icon={Download} title={t.backupTitle} description={t.backupDesc}>
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" disabled={busy} onClick={() => { setBackupNotice(null); onExportSettings((backup) => void saveBackup(backup)); }} className="zv-btn">
                <Download size={16} aria-hidden="true" />
                {t.exportSettingsBtn}
              </button>
              <button type="button" disabled={busy} onClick={() => void handleChooseImport()} className="zv-btn">
                <Upload size={16} aria-hidden="true" />
                {t.importSettingsBtn}
              </button>
            </div>
            <input
              ref={backupFileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                void file
                  .text()
                  .then((content) => acceptBackupText(content, file.name))
                  .catch(() => setBackupNotice({ ok: false, text: t.backupFailedMsg }));
              }}
            />
            {backupNotice && (
              <p
                role="status"
                className={`mt-3 rounded-xl border px-4 py-2.5 text-sm font-medium break-all ${
                  backupNotice.ok ? 'border-ok/30 bg-ok-soft text-ok' : 'border-danger/30 bg-danger-soft text-danger'
                }`}
              >
                {backupNotice.text}
              </p>
            )}
          </SettingsSection>

          <SettingsSection open={section} id="settings-trusted" icon={ShieldCheck} title={s.trustedTitle} description={t.trustedDesc}>
            <form onSubmit={handleSubmitTrusted} className="flex flex-col gap-3 @xl:flex-row">
              <input
                type="text"
                value={trustedInput}
                onChange={(event) => setTrustedInput(event.target.value)}
                placeholder={s.trustedPlaceholder}
                aria-label={s.trustedPlaceholder}
                className="zv-input flex-1"
              />
              <button type="submit" disabled={busy || !trustedInput.trim()} className="zv-btn">
                <Plus size={16} aria-hidden="true" />
                {s.trustedAddBtn}
              </button>
            </form>
            {trustedItems.length === 0 ? (
              <p className="mt-4 text-sm text-ink-3">{s.trustedEmpty}</p>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-2">
                {trustedItems.map((item) => (
                  <li key={item.id} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 py-1 pr-1 pl-3 text-sm text-ink">
                    <ShieldCheck size={14} aria-hidden="true" className="text-ok" />
                    <span className="max-w-64 truncate" title={item.value}>{item.label}</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemoveTrusted(item.id)}
                      aria-label={`${s.removeFolderBtn} ${item.label}`}
                      className="grid h-6 w-6 place-items-center rounded-full text-ink-3 hover:bg-sunken hover:text-danger"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SettingsSection>

          {section === 'settings-updates' && <UpdateSection dict={dict} lang={lang} version={version} />}

          <SettingsSection open={section} id="settings-about" icon={Info} title={s.aboutTitle} description={t.aboutDesc}>
            <dl className="grid gap-3 text-sm @xl:grid-cols-2">
              <div className="zv-well px-4 py-3">
                <dt className="text-xs text-ink-3">{s.versionLabel}</dt>
                <dd className="font-mono font-medium text-ink">{version}</dd>
              </div>
              <div className="zv-well px-4 py-3">
                <dt className="text-xs text-ink-3">Windows</dt>
                <dd className="font-medium text-ink">{s.storeReadyDesc}</dd>
              </div>
            </dl>
          </SettingsSection>
        </div>
      </div>

      {pendingImport && (
        <div
          className="zv-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-confirm-title"
          onKeyDown={(event) => { if (event.key === 'Escape' && !busy) setPendingImport(null); }}
        >
          <div className="zv-modal max-w-md">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
              <div className="flex items-start gap-3.5">
                <span className="zv-tile h-11 w-11 rounded-xl" data-tone="warn">
                  <Upload size={21} aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h2 id="import-confirm-title" className="text-lg font-bold text-ink">{t.importConfirmTitle}</h2>
                  <p className="text-sm leading-relaxed text-ink-3">{t.importConfirmDesc}</p>
                  {pendingImport.path && (
                    <p className="truncate font-mono text-xs text-ink-3" title={pendingImport.path}>
                      {pendingImport.path}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
              <button type="button" disabled={busy} onClick={() => setPendingImport(null)} className="zv-btn">
                {dict.files.cancelButton}
              </button>
              <button type="button" disabled={busy} onClick={() => void confirmImport()} className="zv-btn-primary">
                {t.importConfirmBtn}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
