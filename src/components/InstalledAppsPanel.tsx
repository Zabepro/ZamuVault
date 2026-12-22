import { AppWindow, Check, Clock, Package, PackageMinus, PlayCircle, Puzzle, RefreshCw, Settings2, ShieldAlert, ShieldCheck, SlidersHorizontal, Store, Trash2 } from 'lucide-react';
import type { Dictionary } from '../shared/i18n';
import { settingLevel } from '../shared/systemSettings';
import type { DetectedApp, Language, SettingId, SystemSetting } from '../shared/types';
import { formatRelativeTime } from '../shared/format';
import { SafetySettings } from './SafetySettings';
import { EmptyState, FileTypeIcon, StatStrip } from './ui';

interface InstalledAppsPanelProps {
  dict: Dictionary;
  lang: Language;
  apps: DetectedApp[];
  settings: SystemSetting[];
  onReviewSettings: (ids: SettingId[]) => void;
  onOpenSetting: (id: SettingId) => void;
  reviewTarget?: string;
  shiftActive: boolean;
  onTrustApp: (id: string) => void;
  onRemoveApp: (id: string) => void;
  onScanNow: () => void;
  busy: boolean;
}

function AppIcon({ app }: { app: DetectedApp }) {
  if (app.uninstalled) {
    return (
      <span className="zv-tile h-[34px] w-[34px]" data-tone="warn" aria-hidden="true">
        <PackageMinus size={18} strokeWidth={1.8} />
      </span>
    );
  }
  if (app.source === 'installer-file' && app.installPath) {
    const name = app.installPath.split(/[\\/]/).pop() ?? app.name;
    return <FileTypeIcon name={name} path={app.installPath} size={30} />;
  }
  const Icon = app.appType === 'MSIX' ? Store : app.appType === 'Extension' ? Puzzle : app.appType === 'Desktop App' ? AppWindow : Package;
  return (
    <span className="zv-tile h-[34px] w-[34px]" data-tone="accent" aria-hidden="true">
      <Icon size={18} strokeWidth={1.8} />
    </span>
  );
}

export function InstalledAppsPanel({
  dict,
  lang,
  apps,
  settings,
  onReviewSettings,
  onOpenSetting,
  reviewTarget,
  shiftActive,
  onTrustApp,
  onRemoveApp,
  onScanNow,
  busy,
}: InstalledAppsPanelProps) {
  const t = dict.apps;
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const exactTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
  const pending = apps.filter((app) => app.status === 'pending').length;

  const changed = settings.filter((setting) => setting.change).length;
  const unseen = settings.filter((setting) => setting.change?.status === 'pending').length;
  const risks = settings.filter((setting) => settingLevel(setting.id, setting) === 'risk').length;

  return (
    <div className="space-y-6">
    <StatStrip
      label={dict.nav.apps}
      stats={[
        { label: t.statTotal, value: apps.length, icon: AppWindow, tone: 'accent' },
        { label: t.statusPending, value: pending, icon: Clock, tone: pending > 0 ? 'warn' : 'neutral' },
        {
          label: t.statSettings,
          value: changed,
          icon: SlidersHorizontal,
          tone: unseen > 0 ? 'warn' : changed > 0 ? 'ok' : 'neutral',
          note: unseen > 0 ? t.statSettingsLeft.replace('{n}', String(unseen)) : changed > 0 ? t.statSettingsDone : undefined,
        },
        { label: t.statRisk, value: settings.length > 0 ? risks : '—', icon: ShieldAlert, tone: risks > 0 ? 'danger' : 'ok' },
      ]}
    />
    <section aria-labelledby="apps-section-heading" className="@container zv-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <h2 id="apps-section-heading" className="text-[15px] font-semibold text-ink">{t.title}</h2>
          {pending > 0 && <span className="zv-badge" data-tone="warn">{pending} {t.statusPending.toLowerCase()}</span>}
        </div>
        <button type="button" disabled={busy || !shiftActive} onClick={onScanNow} className="zv-btn">
          <RefreshCw size={16} aria-hidden="true" />
          {dict.files.actionScanNow}
        </button>
      </div>

      {apps.length === 0 ? (
        <div className="border-t border-line">
          <EmptyState
            icon={shiftActive ? AppWindow : PlayCircle}
            title={shiftActive ? t.emptyTitle : dict.ui.inactiveTitle}
            description={shiftActive ? t.emptyDesc : dict.ui.appsEmptyInactive}
          />
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-line">
          <table className="zv-table">
            <thead>
              <tr>
                <th>{t.colName}</th>
                <th className="hidden @2xl:table-cell">{t.colType}</th>
                <th className="hidden @3xl:table-cell">{t.colDetectedAt}</th>
                <th>{t.colStatus}</th>
                <th className="text-right">{t.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((app) => (
                <tr
                  key={app.id}
                  id={'review-' + app.id}
                  tabIndex={reviewTarget === app.id ? -1 : undefined}
                  className={reviewTarget === app.id ? 'review-highlight' : undefined}
                >
                  <td className="w-full max-w-0 min-w-52">
                    <div className="flex items-center gap-3">
                      <AppIcon app={app} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink" title={app.name}>{app.name}</p>
                        <p className="truncate text-xs text-ink-3">{app.publisher || dict.ui.unknownPublisher}</p>
                        {app.uninstalled ? (
                          <p className="truncate text-xs text-warn">{t.uninstalledDesc}</p>
                        ) : app.installPath && (
                          <p className="truncate font-mono text-[11px] text-ink-3" title={app.installPath}>{app.installPath}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="hidden whitespace-nowrap @2xl:table-cell">
                    <span className="zv-badge font-mono" data-tone="accent">{app.appType}</span>
                    <p className="mt-1 text-xs text-ink-3">
                      {app.uninstalled ? t.uninstalledLabel : app.source === 'installer-file' ? t.installerLabel : t.installedAppLabel}
                    </p>
                  </td>
                  <td className="hidden text-xs whitespace-nowrap text-ink-2 @3xl:table-cell" title={exactTime.format(new Date(app.detectedAt))}>
                    {formatRelativeTime(app.detectedAt, locale)}
                  </td>
                  <td>
                    {app.status === 'pending' && <span className="zv-badge" data-tone="warn">{t.statusPending}</span>}
                    {app.status === 'trusted' && (
                      <span className="zv-badge" data-tone="ok"><ShieldCheck size={12} aria-hidden="true" />{app.uninstalled ? t.ackDone : t.statusTrusted}</span>
                    )}
                    {app.status === 'removed' && (
                      <span className="zv-badge"><Trash2 size={12} aria-hidden="true" />{t.statusRemoved}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    {app.status !== 'removed' && (
                      <div className="flex items-center justify-end gap-1.5">
                        {app.status !== 'trusted' && (
                          <button type="button" disabled={busy} onClick={() => onTrustApp(app.id)} className="zv-btn zv-sm">
                            <Check size={15} aria-hidden="true" />
                            {app.uninstalled ? t.ackBtn : t.actionTrust}
                          </button>
                        )}
                        {!app.uninstalled && <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRemoveApp(app.id)}
                          title={app.linkedFileId ? dict.files.recycleAction : t.openWindowsSettings}
                          className={`zv-btn zv-sm ${app.linkedFileId ? 'zv-text-danger' : ''}`}
                        >
                          {app.linkedFileId ? <Trash2 size={15} aria-hidden="true" /> : <Settings2 size={15} aria-hidden="true" />}
                          <span className="hidden @3xl:inline">
                            {app.linkedFileId ? dict.files.recycleAction : t.openWindowsSettings}
                          </span>
                        </button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
    <SafetySettings
      dict={dict}
      settings={settings}
      shiftActive={shiftActive}
      reviewTarget={reviewTarget}
      onReview={onReviewSettings}
      onOpen={onOpenSetting}
      busy={busy}
    />
    </div>
  );
}
