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
import { formatElapsed } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import type { NavSection } from '../shared/types';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  dict: Dictionary;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  pendingFilesCount: number;
  pendingAppsCount: number;
  activeBrowsersCount: number;
  shiftActive: boolean;
  shiftStartedAt: string | null;
  shiftHolder?: string;
  onStartShift: () => void;
  onEndShift: () => void;
  busy: boolean;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: LucideIcon;
  count?: number;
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
  shiftHolder,
  onStartShift,
  onEndShift,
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
        { id: 'files', label: dict.nav.files, icon: FolderSearch, count: pendingFilesCount },
        { id: 'apps', label: dict.nav.apps, icon: AppWindow, count: pendingAppsCount },
        { id: 'browsers', label: dict.nav.browsers, icon: Globe, count: activeBrowsersCount },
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
    <aside className="zv-sidebar z-20 flex w-full shrink-0 flex-col lg:sticky lg:top-0 lg:h-screen lg:w-64">
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <BrandMark size={42} />
        <span className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight">{dict.appName}</span>
      </div>

      <div className="zv-shift-card mx-4 mb-4 hidden p-3.5 lg:block">
        <div className="flex items-center gap-2">
          {shiftActive ? (
            <span className="zv-live-dot" aria-hidden="true" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-white/40" aria-hidden="true" />
          )}
          <span className="text-[13px] font-semibold">
            {shiftActive ? dict.shiftStatus.active : dict.ui.shiftNone}
          </span>
        </div>
        {shiftActive && shiftHolder && (
          <p className="mt-1 truncate pl-4 text-xs font-medium text-white/90" title={shiftHolder}>{shiftHolder}</p>
        )}
        <p className="mt-1 pl-4 text-xs text-white/65">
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
          className={`${shiftActive ? 'zv-btn-on-dark' : 'zv-btn-light'} zv-sm mt-3 w-full`}
        >
          {shiftActive ? <ClipboardCheck size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {shiftActive ? dict.topBar.cleanWizardBtn : dict.shiftStatus.startShift}
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:pb-4">
        {groups.map((group, index) => (
          <div key={index} className="flex gap-1 lg:flex-col">
            {group.label && (
              <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45 lg:block">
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
                    <span className="zv-nav-count">{item.count > 99 ? '99+' : item.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="hidden space-y-1 border-t border-white/10 px-3 py-3 lg:block">
        <p className="flex items-center gap-2 px-3 pt-1 text-[11.5px] text-white/55">
          <ShieldCheck size={14} aria-hidden="true" className="shrink-0 text-emerald-300" />
          <span>{dict.ui.dataLocal}</span>
        </p>
      </div>
    </aside>
  );
}
