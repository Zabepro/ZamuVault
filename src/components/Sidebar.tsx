import {
  AppWindow,
  BarChart3,
  ClipboardCheck,
  FolderSearch,
  Globe,
  House,
  Play,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { version } from '../../package.json';
import brandIcon from '../../packaging/Assets/ZamuVault.svg';
import { formatElapsed } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import type { NavSection } from '../shared/types';
import { UpdateCard } from './UpdateCard';

interface SidebarProps {
  dict: Dictionary;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  pendingFilesCount: number;
  pendingAppsCount: number;
  activeBrowsersCount: number;
  shiftActive: boolean;
  shiftStartedAt: string | null;
  onStartShift: () => void;
  onEndShift: () => void;
  onOpenUpdates: () => void;
  busy: boolean;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: LucideIcon;
  count?: number;
  tone?: 'warn' | 'accent';
}

export function Sidebar({
  dict,
  activeSection,
  onSelectSection,
  pendingFilesCount,
  pendingAppsCount,
  activeBrowsersCount,
  shiftActive,
  shiftStartedAt,
  onStartShift,
  onEndShift,
  onOpenUpdates,
  busy,
}: SidebarProps) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!shiftActive) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [shiftActive]);

  const groups: Array<{ label?: string; items: NavItem[] }> = [
    { items: [{ id: 'overview', label: dict.nav.overview, icon: House }] },
    {
      label: dict.ui.navGroupReview,
      items: [
        { id: 'files', label: dict.nav.files, icon: FolderSearch, count: pendingFilesCount, tone: 'warn' },
        { id: 'apps', label: dict.nav.apps, icon: AppWindow, count: pendingAppsCount, tone: 'warn' },
        { id: 'browsers', label: dict.nav.browsers, icon: Globe, count: activeBrowsersCount, tone: 'accent' },
      ],
    },
    {
      label: dict.ui.navGroupManage,
      items: [
        { id: 'reports', label: dict.nav.reports, icon: BarChart3 },
        { id: 'settings', label: dict.nav.settings, icon: Settings },
      ],
    },
  ];
  const elapsed = shiftStartedAt ? (now - Date.parse(shiftStartedAt)) / 1000 : 0;

  return (
    <aside className="z-20 flex w-full shrink-0 flex-col border-b border-line bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <img src={brandIcon} alt="" width={38} height={38} className="brand-icon shrink-0" />
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[17px] font-bold tracking-tight text-ink">{dict.appName}</span>
            <span className="font-mono text-[11px] text-ink-3">{version}</span>
          </div>
          <p className="text-xs leading-snug text-ink-3">{dict.appSubtitle}</p>
        </div>
      </div>

      <div className="mx-4 mb-4 hidden rounded-xl border border-line bg-surface-2 p-3.5 lg:block">
        <div className="flex items-center gap-2">
          {shiftActive ? (
            <span className="zv-live-dot" aria-hidden="true" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-line-strong" aria-hidden="true" />
          )}
          <span className="text-[13px] font-semibold text-ink">
            {shiftActive ? dict.shiftStatus.active : dict.ui.shiftNone}
          </span>
        </div>
        <p className="mt-1 pl-4 text-xs text-ink-3">
          {shiftActive ? (
            <span className="font-mono tabular-nums">{formatElapsed(elapsed)}</span>
          ) : (
            dict.ui.shiftStartHint
          )}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={shiftActive ? onEndShift : onStartShift}
          className={`${shiftActive ? 'zv-btn' : 'zv-btn-primary'} zv-sm mt-3 w-full`}
        >
          {shiftActive ? <ClipboardCheck size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {shiftActive ? dict.topBar.cleanWizardBtn : dict.shiftStatus.startShift}
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:pb-4">
        {groups.map((group, index) => (
          <div key={index} className="flex gap-1 lg:flex-col">
            {group.label && (
              <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-3 lg:block">
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="zv-nav-item w-auto shrink-0 lg:w-full"
                >
                  <Icon size={18} strokeWidth={active ? 2 : 1.8} aria-hidden="true" className="shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="zv-badge min-w-6 justify-center px-1.5 font-mono tabular-nums" data-tone={item.tone}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <UpdateCard dict={dict} onOpenSettings={onOpenUpdates} />

      <p className="hidden items-center gap-2 border-t border-line px-5 py-3.5 text-xs text-ink-3 lg:flex">
        <ShieldCheck size={14} aria-hidden="true" className="text-ok" />
        {dict.ui.dataLocal}
      </p>
    </aside>
  );
}
