import { Bell, Maximize2, TriangleAlert, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { version } from '../package.json';
import { ApiError, api, errorText } from './client/api';
import { updaterBridge, useUpdateStatus } from './client/updates';
import { BrowserActivityPanel } from './components/BrowserActivityPanel';
import { BrandMark } from './components/BrandMark';
import { CleanShiftWizardModal } from './components/CleanShiftWizardModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { FileReviewTable } from './components/FileReviewTable';
import { IdleWarningOverlay } from './components/IdleWarningOverlay';
import { InstalledAppsPanel } from './components/InstalledAppsPanel';
import { NotificationCenterDrawer } from './components/NotificationCenterDrawer';
import { OverviewPanel } from './components/OverviewPanel';
import { PinPromptModal } from './components/PinPromptModal';
import { ReportsPanel } from './components/ReportsPanel';
import { SettingsPanel, type SettingsSectionId } from './components/SettingsPanel';
import { SetupWizard } from './components/SetupWizard';
import { LeftAccountsPanel } from './components/LeftAccountsPanel';
import { StartShiftModal } from './components/StartShiftModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { updateErrorText } from './components/UpdateSection';
import { AssistantBuddy } from './components/AssistantBuddy';
import { AssistantPanel } from './components/AssistantPanel';
import type { AssistantAction, AssistantContext } from './shared/assistant/knowledge';
import { WhatsNewModal } from './components/WhatsNewModal';
import { ScanModal } from './components/ScanModal';
import { computeAppCounts, computeShiftCounts } from './shared/format';
import { DICTIONARIES } from './shared/i18n';
import { pendingSettings } from './shared/systemSettings';
import { releaseNoteFor } from './shared/releaseNotes';
import type {
  DetectedFile,
  Language,
  NavSection,
  NotificationItem,
  ProtectionConfig,
  SettingsBackup,
  ShiftSessionState,
  ThemeMode,
} from './shared/types';

/** Runs one request per id, one after another, and returns the last state. */
async function inTurn(ids: string[], request: (id: string) => Promise<ShiftSessionState>): Promise<ShiftSessionState> {
  let state: ShiftSessionState | undefined;
  for (const id of ids) state = await request(id);
  return state ?? api.getState();
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => window.zamudeskDesktop?.getAppearance()?.lang ?? 'sw');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => window.zamudeskDesktop?.getAppearance()?.theme ?? 'system');
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const [section, setSection] = useState<NavSection>('overview');
  const [state, setState] = useState<ShiftSessionState | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<DetectedFile[]>([]);
  const [scanOpen, setScanOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [trayOverviewDismissed, setTrayOverviewDismissed] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<string>();
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId>('settings-folders');
  const [connectionFailed, setConnectionFailed] = useState(false);
  // In a plain browser preview (no desktop bridge) the welcome screen is skipped.
  const [onboardingDone, setOnboardingDone] = useState<boolean>(
    () => window.zamudeskDesktop?.getAppearance()?.onboardingDone ?? true
  );
  const [lockSound, setLockSound] = useState(() => window.zamudeskDesktop?.getAppearance()?.lockSound ?? true);
  const [pinPrompt, setPinPrompt] = useState<{
    id: number;
    action: (pin?: string) => Promise<ShiftSessionState>;
    onSuccess?: () => void;
    error?: string;
  } | null>(null);
  const pinPromptCounter = useRef(0);

  const dict = DICTIONARIES[lang];

  const resolvedTheme: 'light' | 'dark' =
    themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (!media) return;
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    window.zamudeskDesktop?.saveAppearance({ lang, theme: themeMode, onboardingDone, lockSound });
  }, [lang, themeMode, onboardingDone, lockSound]);

  useEffect(() => window.zamudeskDesktop?.onAppearanceSaved(ok => {
    if (!ok) setErrorMsg(DICTIONARIES[lang].ui.saveAppearanceFailed);
  }), [lang]);

  const fetchState = useCallback(async () => {
    try {
      const next = await api.getState();
      setState(next);
      setConnectionFailed(false);
    } catch {
      setConnectionFailed(true);
    }
  }, []);

  // The state is read every second while the window is visible. Hidden in the tray, nothing is read
  // (the service keeps working and shows Windows notifications itself), and a slow answer on a busy
  // computer is awaited instead of sending more requests behind it.
  useEffect(() => {
    let inFlight = false;
    const refresh = async () => {
      if (inFlight || document.hidden) return;
      inFlight = true;
      try {
        await fetchState();
      } finally {
        inFlight = false;
      }
    };
    void refresh();
    const interval = setInterval(() => void refresh(), 1000);
    const onVisible = () => void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchState]);

  useEffect(() => {
    if (state || connectionFailed) window.zamudeskDesktop?.markWindowReady();
  }, [state, connectionFailed]);

  /**
   * Runs a service action. When an owner PIN protects it, the PIN prompt opens and the same action
   * is retried with the entered PIN. Returns true when the action was applied.
   */
  const runAction = useCallback(async (
    action: (pin?: string) => Promise<ShiftSessionState>,
    pin?: string,
    onSuccess?: () => void
  ): Promise<boolean> => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const next = await action(pin);
      setState(next);
      setPinPrompt(null);
      onSuccess?.();
      return true;
    } catch (err) {
      const code = err instanceof ApiError ? err.code : 'generic';
      if (code === 'pinLocked') {
        if (pin !== undefined) setPinPrompt((current) => (current ? { ...current, error: dict.errors.pinLocked } : current));
        else setErrorMsg(dict.errors.pinLocked);
        return false;
      }
      if (code === 'pinRequired' || code === 'pinInvalid') {
        if (pin === undefined) {
          pinPromptCounter.current += 1;
          setPinPrompt({
            id: pinPromptCounter.current,
            action,
            onSuccess,
            error: code === 'pinInvalid' ? dict.errors.pinInvalid : undefined,
          });
        } else if (code === 'pinInvalid') {
          setPinPrompt((current) => (current ? { ...current, error: dict.errors.pinInvalid } : current));
        } else {
          setPinPrompt(null);
          setErrorMsg(errorText(err, dict.errors));
        }
        return false;
      }
      if (pin !== undefined) setPinPrompt(null);
      if (code === 'accountsLeft') {
        // The start window itself shows these accounts and how to sign them out.
        const next = await api.getState().catch(() => null);
        if (next?.leftAccounts.length) {
          setState(next);
          return false;
        }
      }
      setErrorMsg(errorText(err, dict.errors));
      return false;
    } finally {
      setBusy(false);
    }
  }, [dict.errors]);

  const fileCounts = useMemo(
    () => (state ? computeShiftCounts(state.files) : { total: 0, pending: 0, kept: 0, deleted: 0 }),
    [state]
  );

  const appCounts = useMemo(
    () => (state ? computeAppCounts(state.apps) : { total: 0, pending: 0, trusted: 0, removed: 0 }),
    [state]
  );

  const activeBrowsers = useMemo(
    () => (state ? state.browsers.sessions.filter((s) => s.status === 'detected') : []),
    [state]
  );

  const changedSettings = useMemo(() => (state ? pendingSettings(state.settings) : []), [state]);

  const unreadNotifications = useMemo(
    () => (state ? state.notifications.filter((n) => !n.read).length : 0),
    [state]
  );

  const sectionTitle = useMemo(() => {
    if (section === 'overview') return dict.nav.overview;
    if (section === 'files') return dict.nav.files;
    if (section === 'apps') return dict.nav.apps;
    if (section === 'browsers') return dict.nav.browsers;
    if (section === 'reports') return dict.nav.reports;
    return dict.nav.settings;
  }, [dict, section]);

  const sectionDescription = {
    overview: dict.ui.descOverview,
    files: dict.ui.descFiles,
    apps: dict.ui.descApps,
    browsers: dict.ui.descBrowsers,
    reports: dict.ui.descReports,
    settings: dict.ui.descSettings,
  }[section];

  const handleConfirmDelete = async (files: DetectedFile[], permanent: boolean) => {
    await runAction(() =>
      files.length === 1
        ? api.deleteFile(files[0].id, true, permanent)
        : api.deleteFilesBatch(
            files.map((f) => f.id),
            true,
            permanent
          )
    );
    // Also after a failure: the error message is on the page behind this dialog.
    setDeleteTargets([]);
  };

  const handleRemoveApp = (appId: string) => {
    if (!state) return;
    const appItem = state.apps.find((a) => a.id === appId);
    if (appItem?.linkedFileId) {
      const linkedFile = state.files.find((f) => f.id === appItem.linkedFileId);
      if (linkedFile) {
        setDeleteTargets([linkedFile]);
        return;
      }
    }
    void runAction(() => api.removeApp(appId, true));
  };

  const handleUpdateProtection = (partial: Partial<ProtectionConfig>) => {
    void runAction((pin) => api.updateProtection(partial, pin));
  };

  const handleSetOwnerPin = async (newPin: string, currentPin: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      setState(await api.setOwnerPin(newPin, currentPin));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveOwnerPin = async (pin: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      setState(await api.removeOwnerPin(pin));
    } finally {
      setBusy(false);
    }
  };

  const handleImportSettings = (backup: unknown, onSuccess: () => void) =>
    runAction((pin) => api.importSettings(backup, pin), undefined, onSuccess);

  const handleExportSettings = (onReady: (backup: SettingsBackup) => void) => {
    let backup: SettingsBackup | null = null;
    void runAction(async (pin) => {
      backup = await api.exportSettings(pin);
      return api.getState();
    }, undefined, () => { if (backup) onReady(backup); });
  };

  const handleClearHistory = (onSuccess: () => void) => {
    void runAction((pin) => api.clearShiftHistory(pin), undefined, onSuccess);
  };

  const handleAddFolder = async (folderPath: string, label?: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const next = await api.addFolder(folderPath, label);
      setState(next);
    } finally {
      setBusy(false);
    }
  };

  const navigate = (next: NavSection) => {
    setSection(next);
    setReviewTarget(undefined);
    window.scrollTo({ top: 0 });
  };

  const openFolderSettings = () => {
    setSettingsSection('settings-folders');
    navigate('settings');
  };

  const openActivityRecord = () => {
    navigate('reports');
    window.setTimeout(() => document.getElementById('activity-record')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  // After an update (in-app or by the Store in the background) the new version introduces itself once.
  const updateStatus = useUpdateStatus();
  const updatedNote = updateStatus?.updatedFrom ? releaseNoteFor(updateStatus.currentVersion) : null;
  useEffect(() => {
    if (updateStatus?.updatedFrom && !updatedNote) void updaterBridge.markSeen();
  }, [updateStatus?.updatedFrom, updatedNote]);

  const openUpdates = useCallback(() => {
    setNotificationsOpen(false);
    setSection('settings');
    setSettingsSection('settings-updates');
    window.scrollTo({ top: 0 });
    void updaterBridge.check();
  }, []);

  // The button has no room for a reason, so a failed update says it at the top of the page.
  const updateFailure = updateStatus?.phase === 'error' && updateStatus.latestVersion ? updateErrorText(updateStatus, dict) : null;
  useEffect(() => {
    if (updateFailure) setErrorMsg(updateFailure);
  }, [updateFailure]);

  // F1 opens and closes the ZamuVault Assistant, as Help does in other Windows apps.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'F1') return;
      event.preventDefault();
      setAssistantOpen((current) => !current);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const assistantContext = useMemo<AssistantContext>(() => ({
    shiftActive: Boolean(state?.active),
    startedAt: state?.startedAt ?? null,
    pendingFiles: fileCounts.pending,
    pendingApps: appCounts.pending,
    openBrowsers: state
      ? [state.browsers.chrome.running ? 'Chrome' : null, state.browsers.edge.running ? 'Edge' : null].filter((name): name is string => name !== null)
      : [],
    watchedFolders: state ? state.watchedFolders.filter((folder) => folder.enabled && folder.exists).length : 0,
    autoLockEnabled: Boolean(state?.protection.enabled),
    autoLockMinutes: state?.protection.idleTimeoutMinutes ?? 0,
    pinEnabled: Boolean(state?.ownerSecurity.pinEnabled),
    runAtStartup: Boolean(state?.background.runAtStartup),
    version,
    updateAvailable: updateStatus?.phase === 'available',
    completedShifts: state?.completedShifts ?? 0,
  }), [state, fileCounts.pending, appCounts.pending, updateStatus?.phase]);

  // The Assistant only opens places; the owner still makes every change.
  const handleAssistantAction = useCallback((action: AssistantAction) => {
    setAssistantOpen(false);
    if (action.kind === 'updates') {
      openUpdates();
      return;
    }
    if (action.kind === 'endShift') {
      if (state?.active) setWizardOpen(true);
      else navigate('overview');
      return;
    }
    navigate(action.section);
    if (action.anchor) setSettingsSection(action.anchor as SettingsSectionId);
  }, [openUpdates, state?.active]);

  useEffect(() => {
    if (!reviewTarget) return;
    const row = document.getElementById('review-' + reviewTarget);
    row?.scrollIntoView({ block: 'nearest' });
    row?.focus({ preventScroll: true });
  }, [section, reviewTarget]);

  const handleSelectNotification = useCallback((item: NotificationItem) => {
    setTrayOverviewDismissed(true);
    setNotificationsOpen(false);
    setSection(item.targetSection);
    setReviewTarget(item.targetId);
    if (!item.read) {
      void runAction(() => api.markNotificationRead(item.id));
    }
  }, [runAction]);

  useEffect(() => window.zamudeskDesktop?.onNotificationOpened(handleSelectNotification), [handleSelectNotification]);

  // Quick actions from the tray, the Windows Jump List and launch arguments. Registered once the
  // first state is loaded, so an action such as Start shift cannot race with the first refresh.
  const stateReady = state !== null;
  const shiftRunning = Boolean(state?.active);
  useEffect(() => {
    const bridge = window.zamudeskDesktop;
    if (!bridge?.onAction || !stateReady) return;
    return bridge.onAction((action) => {
      setTrayOverviewDismissed(true);
      if (action === 'start-shift') {
        setSection('overview');
        setReviewTarget(undefined);
        if (!shiftRunning) setStartOpen(true);
      } else if (action === 'open-review') {
        setSection('files');
        setReviewTarget(undefined);
      } else if (action === 'open-reports') {
        setSection('reports');
        setReviewTarget(undefined);
      } else if (action === 'lock') {
        void runAction(() => api.lockNow());
      } else if (action === 'open-updates') {
        openUpdates();
      }
    });
  }, [openUpdates, runAction, shiftRunning, stateReady]);

  const handlePinSubmit = (pin: string) => {
    if (pinPrompt) void runAction(pinPrompt.action, pin, pinPrompt.onSuccess);
  };

  if (!state) {
    if (!connectionFailed) return null;
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="zv-card w-full max-w-sm space-y-5 p-7">
          <div className="flex items-center gap-3">
            <BrandMark size={48} />
            <div>
              <p className="text-base font-bold tracking-tight text-ink">{dict.appName}</p>
              <p className="font-mono text-xs text-ink-3">{version}</p>
            </div>
          </div>
          <div role="alert" className="space-y-3 rounded-xl border border-line bg-surface-2 p-4 text-sm text-ink-2">
            <p className="flex items-start gap-2"><WifiOff size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />{dict.ui.waitingService}</p>
            <button type="button" className="zv-btn zv-sm" onClick={() => void fetchState()}>
              {dict.ui.retry}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const leftAccountsPanel = state.leftAccounts.length > 0 ? (
    <LeftAccountsPanel
      dict={dict}
      accounts={state.leftAccounts}
      pinEnabled={state.ownerSecurity.pinEnabled}
      busy={busy}
      onOpen={(key, action) => runAction(() => api.openLeftAccount(key, action))}
      onKeep={(key) => void runAction((pin) => api.keepLeftAccount(key, pin))}
    />
  ) : null;

  if (!onboardingDone) {
    return (
      <SetupWizard
        dict={dict}
        lang={lang}
        version={version}
        state={state}
        themeMode={themeMode}
        onChangeLang={setLang}
        onChangeTheme={setThemeMode}
        onFinish={async ({ folders, lockMinutes, pin, startWithWindows }) => {
          let next = state;
          for (const folder of state.watchedFolders) {
            const enabled = folders.includes(folder.id);
            if (folder.exists && folder.enabled !== enabled) next = await api.toggleFolder(folder.id, enabled);
          }
          next = await api.updateProtection(lockMinutes > 0 ? { enabled: true, idleTimeoutMinutes: lockMinutes } : { enabled: false });
          // Windows may refuse; it can be switched on later in Settings.
          if (startWithWindows && !next.background.runAtStartup) next = await api.updateBackground({ runAtStartup: true }).catch(() => next);
          // Last, so that the PIN is not asked for the answers above.
          if (pin) next = await api.setOwnerPin(pin);
          setState(next);
          setOnboardingDone(true);
        }}
      />
    );
  }

  if (state.background.trayModeActive && !trayOverviewDismissed && state.idle.phase === 'active') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="zv-card w-full max-w-md space-y-5 p-7 text-center">
          <BrandMark size={58} className="mx-auto" />
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-ink">
              {dict.topBar.trayActiveTitle}
            </h1>
            <p className="text-sm leading-relaxed text-ink-3">
              {state.active ? dict.topBar.trayActiveDesc : dict.files.inactiveDesc}
            </p>
          </div>

          <div className="zv-well grid grid-cols-3 gap-2.5 p-3 text-xs">
            <div>
              <div className="text-ink-3">{dict.metrics.pendingFiles}</div>
              <div className="font-mono text-lg font-semibold text-ink tabular-nums">{fileCounts.pending}</div>
            </div>
            <div>
              <div className="text-ink-3">{dict.metrics.newApps}</div>
              <div className="font-mono text-lg font-semibold text-ink tabular-nums">{appCounts.pending}</div>
            </div>
            <div>
              <div className="text-ink-3">{dict.topBar.notificationsBtn}</div>
              <div className="font-mono text-lg font-semibold text-accent-ink tabular-nums">{unreadNotifications}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => setTrayOverviewDismissed(true)}
              className="zv-btn-primary"
            >
              <Maximize2 size={16} aria-hidden="true" />
              <span>{dict.topBar.restoreWindowBtn}</span>
            </button>
            {unreadNotifications > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setTrayOverviewDismissed(true);
                  setNotificationsOpen(true);
                }}
                className="zv-btn"
              >
                <Bell size={16} aria-hidden="true" />
                <span>{dict.topBar.notificationsBtn} ({unreadNotifications})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const downloadsCanBeEnabled = state.watchedFolders.some(
    (folder) => folder.id === 'win-downloads' && !folder.enabled && folder.exists
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink lg:flex-row">
      <Sidebar
        dict={dict}
        activeSection={section}
        onSelectSection={navigate}
        pendingFilesCount={fileCounts.pending}
        pendingAppsCount={appCounts.pending + changedSettings.length}
        activeBrowsersCount={new Set(activeBrowsers.map((account) => `${account.browser}:${account.profileFolder}`)).size}
        shiftActive={state.active}
        shiftStartedAt={state.startedAt}
        shiftHolder={state.operatorName}
        onStartShift={() => setStartOpen(true)}
        onEndShift={() => setWizardOpen(true)}
        busy={busy}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          dict={dict}
          sectionTitle={sectionTitle}
          sectionDescription={sectionDescription}
          lang={lang}
          resolvedTheme={resolvedTheme}
          shiftActive={state.active}
          unreadNotifications={unreadNotifications}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((prev) => !prev)}
          onChangeLanguage={setLang}
          onToggleTheme={() => setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark')}
          onStartShift={() => setStartOpen(true)}
          onOpenCleanWizard={() => setWizardOpen(true)}
          onLockNow={() => void runAction(() => api.lockNow())}
          busy={busy}
        />

        <main className="mx-auto w-full max-w-[1560px] flex-1 space-y-5 px-4 pt-6 pb-24 sm:px-6 lg:px-8">
          {connectionFailed && (
            <p role="status" className="flex items-center gap-2.5 rounded-xl border border-warn/30 bg-warn-soft px-4 py-2.5 text-sm font-medium text-warn">
              <WifiOff size={16} className="shrink-0" aria-hidden="true" />
              {dict.ui.connectionLost}
            </p>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger-soft px-4 py-2.5 text-sm font-medium text-danger"
            >
              <TriangleAlert size={16} className="shrink-0" aria-hidden="true" />
              <span className="flex-1">{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label={dict.ui.dismiss}
                className="zv-btn-ghost zv-sm zv-icon-btn shrink-0"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          <div key={section} className="zv-page">
          {section === 'overview' && (
            <OverviewPanel
              dict={dict}
              lang={lang}
              state={state}
              onNavigate={navigate}
              onOpenRecord={openActivityRecord}
              onOpenFolders={openFolderSettings}
              onUpdateProtection={handleUpdateProtection}
              onStartShift={() => setStartOpen(true)}
              onOpenCleanWizard={() => setWizardOpen(true)}
              onScanNow={() => setScanOpen(true)}
              onEnableDownloads={downloadsCanBeEnabled
                ? () => void runAction(() => api.toggleFolder('win-downloads', true))
                : undefined}
              busy={busy}
            />
          )}

          {section === 'files' && (
            <FileReviewTable
              key={reviewTarget ?? 'files'}
              reviewTarget={reviewTarget}
              dict={dict}
              lang={lang}
              closedPeriods={state.closedPeriods ?? []}
              files={state.files}
              onEnableDownloads={downloadsCanBeEnabled
                ? () => void runAction(() => api.toggleFolder('win-downloads', true))
                : undefined}
              shiftActive={state.active}
              watchedFolders={state.watchedFolders}
              onWatchFolders={(ids) => void runAction(() => inTurn(ids, (id) => api.toggleFolder(id, true)))}
              onKeep={(id) => void runAction(() => api.keepFile(id))}
              onKeepBatch={(ids) => void runAction(() => api.keepFilesBatch(ids))}
              onTrustFile={(file) =>
                void runAction(() => api.addTrustedItem('file', file.name, file.name))
              }
              onRequestDelete={setDeleteTargets}
              onScanNow={() => setScanOpen(true)}
              onManageFolders={openFolderSettings}
              busy={busy}
            />
          )}

          {section === 'apps' && (
            <InstalledAppsPanel
              reviewTarget={reviewTarget}
              dict={dict}
              lang={lang}
              apps={state.apps}
              settings={state.settings}
              onReviewSettings={(ids) => void runAction(() => api.reviewSettings(ids))}
              onOpenSetting={(id) => void runAction(() => api.openWindowsSetting(id))}
              shiftActive={state.active}
              onTrustApp={(id) => void runAction(() => api.trustApp(id))}
              onRemoveApp={handleRemoveApp}
              onScanNow={() => setScanOpen(true)}
              busy={busy}
            />
          )}

          {section === 'browsers' && (
            <BrowserActivityPanel
              reviewTarget={reviewTarget}
              dict={dict}
              lang={lang}
              browsers={state.browsers}
              onToggleAutoDetect={(enabled) =>
                void runAction((pin) => api.toggleBrowserAutoDetect(enabled, pin))
              }
              onRefresh={() => void runAction(() => api.refreshBrowsers())}
              onClearSessions={(ids) => void runAction(() => inTurn(ids, (id) => api.clearBrowserSession(id, false)))}
              onClearAll={() => void runAction(() => api.clearAllBrowsers(false))}
              onOpenProfile={(id, action) => runAction(() => api.openBrowserProfile(id, action))}
              busy={busy}
            />
          )}

          {section === 'reports' && (
            <ReportsPanel
              dict={dict}
              lang={lang}
              state={state}
              onClearHistory={handleClearHistory}
              onOpenHistory={() => void runAction((pin) => api.openHistory(pin))}
              onLockHistory={() => void api.lockHistory().then(setState).catch(() => undefined)}
              onSetPin={() => { setSettingsSection('settings-security'); navigate('settings'); }}
              busy={busy}
            />
          )}

          {section === 'settings' && (
            <SettingsPanel
              section={settingsSection}
              onChangeSection={setSettingsSection}
              version={version}
              lang={lang}
              onChangeLang={setLang}
              dict={dict}
              themeMode={themeMode}
              onChangeTheme={setThemeMode}
              protection={state.protection}
              onUpdateProtection={handleUpdateProtection}
              background={state.background}
              onUpdateBackground={(partial) => void runAction((pin) => api.updateBackground(partial, pin))}
              trustedItems={state.trustedItems}
              onAddTrusted={(val) => void runAction(() => api.addTrustedItem('file', val, val))}
              onRemoveTrusted={(id) => void runAction(() => api.removeTrustedItem(id))}
              folders={state.watchedFolders}
              onAddFolder={handleAddFolder}
              onToggleFolder={(id) => void runAction((pin) => api.toggleFolder(id, undefined, pin))}
              onRemoveFolder={(id) => void runAction((pin) => api.removeFolder(id, pin))}
              ownerSecurity={state.ownerSecurity}
              onSetOwnerPin={handleSetOwnerPin}
              onRemoveOwnerPin={handleRemoveOwnerPin}
              onImportSettings={handleImportSettings}
              onExportSettings={handleExportSettings}
              busy={busy}
            />
          )}
          </div>
        </main>
      </div>

      {!assistantOpen && (
        <AssistantBuddy label={dict.assistant.launcherLabel} onOpen={() => setAssistantOpen(true)} />
      )}
      {/* A new key at every shift change: the next person never sees the questions of the one before. */}
      <AssistantPanel
        key={state.active ? state.shiftId : 'no-shift'}
        dict={dict}
        lang={lang}
        open={assistantOpen}
        context={assistantContext}
        onOpenChange={setAssistantOpen}
        onAction={handleAssistantAction}
      />

      {updatedNote && (
        <WhatsNewModal dict={dict} lang={lang} note={updatedNote} onClose={() => void updaterBridge.markSeen()} />
      )}

      <NotificationCenterDrawer
        dict={dict}
        lang={lang}
        open={notificationsOpen}
        notifications={state.notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() => void runAction(() => api.markAllNotificationsRead())}
        onClear={(id) => void runAction(() => api.clearNotifications(id))}
        onClearAll={() => void runAction(() => api.clearNotifications())}
        onSelectNotification={handleSelectNotification}
      />

      {scanOpen && (
        <ScanModal
          dict={dict}
          lang={lang}
          before={state}
          current={state}
          onScan={async () => {
            const next = await api.scanFiles();
            setState(next);
            return next;
          }}
          onNavigate={navigate}
          onClose={() => setScanOpen(false)}
        />
      )}

      {startOpen && !state.active && (
        <StartShiftModal
          dict={dict}
          recentNames={[...new Set(state.shiftHistory.flatMap((entry) => entry.operatorName ?? []))].slice(0, 4)}
          busy={busy}
          blocked={leftAccountsPanel}
          browserCheck={state.browsers.autoDetectEnabled}
          onBrowserCheck={(on) => void runAction((pin) => api.toggleBrowserAutoDetect(on, pin))}
          onStart={(name) => void runAction(() => api.startShift(name), undefined, () => setStartOpen(false))}
          onCancel={() => setStartOpen(false)}
        />
      )}

      {wizardOpen && <CleanShiftWizardModal
        dict={dict}
        open={wizardOpen}
        pendingFiles={state.files.filter((f) => f.status === 'pending')}
        pendingApps={state.apps.filter((a) => a.status === 'pending')}
        changedSettings={changedSettings}
        detectedBrowsers={activeBrowsers}
        leftAccounts={leftAccountsPanel}
        onClose={() => setWizardOpen(false)}
        lang={lang}
        onExecuteClean={(payload) => void runAction(async (pin) => {
          const next = await api.completeCleanWizard(pin ? { ...payload, pin } : payload);
          setWizardOpen(false);
          return next;
        })}
        busy={busy}
      />}

      <ConfirmDeleteModal
        dict={dict}
        files={deleteTargets}
        onCancel={() => setDeleteTargets([])}
        lang={lang}
        onConfirm={(files, permanent) => void handleConfirmDelete(files, permanent)}
        busy={busy}
      />

      <IdleWarningOverlay
        dict={dict}
        visible={state.idle.phase === 'warning'}
        secondsUntilLock={state.idle.secondsUntilLock}
        warningTotalSeconds={state.idle.warningTotalSeconds}
        sound={lockSound}
        onToggleSound={() => setLockSound((on) => !on)}
        onCancelLock={() => void runAction(() => api.pingActivity())}
        onLockNow={() => void runAction(() => api.lockNow())}
        busy={busy}
      />

      {pinPrompt && (
        <PinPromptModal
          key={pinPrompt.id}
          dict={dict}
          error={pinPrompt.error}
          busy={busy}
          onSubmit={handlePinSubmit}
          onCancel={() => { if (!busy) setPinPrompt(null); }}
        />
      )}


    </div>
  );
}
