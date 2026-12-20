import {
  AppWindow,
  ArrowRight,
  CircleAlert,
  CircleCheck,
  ClipboardCheck,
  EyeOff,
  FolderSearch,
  Globe,
  History,
  Inbox,
  Play,
  RefreshCw,
  Shield,
  Snowflake,
  Sparkles,
  TimerReset,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  computeAppCounts,
  computeShiftCounts,
  formatElapsed,
  formatRelativeTime,
} from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import { describeNotification } from '../shared/notifications';
import { isHolidaySeason } from '../shared/seasonal';
import type { Language, NavSection, NotificationItem, ProtectionConfig, ShiftSessionState } from '../shared/types';
import { HeroArt, type HeroMood } from './HeroArt';
import { NotificationIcon } from './NotificationCenterDrawer';
import { ProtectionPanel } from './ProtectionPanel';
import { EmptyState, SectionHeader, fill } from './ui';

interface OverviewPanelProps {
  dict: Dictionary;
  lang: Language;
  state: ShiftSessionState;
  onNavigate: (section: NavSection) => void;
  onUpdateProtection: (partial: Partial<ProtectionConfig>) => void;
  onStartShift: () => void;
  onOpenCleanWizard: () => void;
  onScanNow: () => void;
  onEnableDownloads?: () => void;
  onSelectNotification: (item: NotificationItem) => void;
  onOpenNotifications: () => void;
  busy: boolean;
}

const RING_COLOR: Record<HeroMood, string> = { ready: '#34d399', waiting: '#fbbf24', standby: '#8ea2ff' };

function ReadinessRing({ value, mood, label }: { value: number; mood: HeroMood; label: string }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.round(value * 100);
  return (
    <div
      className="relative h-[136px] w-[136px] shrink-0"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="rgb(255 255 255 / 0.06)" stroke="rgb(255 255 255 / 0.14)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={RING_COLOR[mood]}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.max(0.015, value))}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-mono text-[30px] leading-none font-semibold text-white tabular-nums">{percent}%</span>
        <span className="mt-1 text-[11px] font-semibold tracking-wider text-white/65 uppercase">{label}</span>
      </div>
    </div>
  );
}

function StandbyEmblem() {
  return (
    <div className="relative grid h-[136px] w-[136px] shrink-0 place-items-center rounded-full bg-white/[0.06] ring-[9px] ring-white/[0.12]" aria-hidden="true">
      <Shield size={50} strokeWidth={1.5} className="text-white/85" />
    </div>
  );
}

interface CheckItem {
  key: string;
  icon: LucideIcon;
  title: string;
  detail: string;
  done: boolean;
  action?: { label: string; onClick: () => void; primary?: boolean };
}

const RECENT_LIMIT = 8;

const HOLIDAY_SNOWFLAKES = [
  { left: 6, top: 7, size: 17, delay: -2.1, duration: 12, color: '#D8EAFF' },
  { left: 15, top: 24, size: 14, delay: -8.3, duration: 14, color: '#FFD166' },
  { left: 25, top: 10, size: 16, delay: -4.7, duration: 13, color: '#8FE3BE' },
  { left: 36, top: 42, size: 13, delay: -10.2, duration: 15, color: '#FF8D93' },
  { left: 47, top: 7, size: 18, delay: -6.4, duration: 12, color: '#D8EAFF' },
  { left: 58, top: 35, size: 14, delay: -1.5, duration: 14, color: '#FFD166' },
  { left: 69, top: 15, size: 17, delay: -9.1, duration: 15, color: '#FF8D93' },
  { left: 79, top: 48, size: 13, delay: -5.3, duration: 13, color: '#8FE3BE' },
  { left: 89, top: 5, size: 16, delay: -11.2, duration: 14, color: '#D8EAFF' },
  { left: 96, top: 34, size: 14, delay: -7.6, duration: 16, color: '#FFD166' },
];

function HolidaySnowfall() {
  if (!isHolidaySeason(new Date())) return null;
  return (
    <div aria-hidden="true" className="zv-holiday-snow">
      {HOLIDAY_SNOWFLAKES.map((flake, index) => (
        <Snowflake
          key={index}
          size={flake.size}
          strokeWidth={2.2}
          className="zv-holiday-snowflake"
          style={{
            left: `${flake.left}%`,
            top: `${flake.top}%`,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
            color: flake.color,
          }}
        />
      ))}
    </div>
  );
}

export function OverviewPanel({
  dict,
  lang,
  state,
  onNavigate,
  onUpdateProtection,
  onStartShift,
  onOpenCleanWizard,
  onScanNow,
  onEnableDownloads,
  onSelectNotification,
  onOpenNotifications,
  busy,
}: OverviewPanelProps) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), state.active ? 1000 : 30000);
    return () => clearInterval(timer);
  }, [state.active]);

  const t = dict.ui;
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  const fileCounts = computeShiftCounts(state.files);
  const appCounts = computeAppCounts(state.apps);
  const waiting = fileCounts.pending + appCounts.pending;
  const reviewable = fileCounts.total + appCounts.total;
  const readiness = reviewable === 0 ? 1 : (reviewable - waiting) / reviewable;
  const elapsed = state.startedAt ? (now - Date.parse(state.startedAt)) / 1000 : 0;
  const watched = state.watchedFolders.filter((folder) => folder.enabled && folder.exists);
  const openBrowsers = [
    state.browsers.chrome.running ? 'Chrome' : null,
    state.browsers.edge.running ? 'Edge' : null,
  ].filter((name): name is string => name !== null);

  const statusTitle = !state.active
    ? dict.overview.statusStandby
    : waiting === 0
      ? dict.overview.statusReady
      : waiting === 1
        ? dict.overview.statusWaitingOne
        : fill(dict.overview.statusWaitingMany, { n: waiting });
  const statusDesc = !state.active ? dict.overview.startDesc : waiting > 0 ? t.heroWaitingDesc : t.heroReadyDesc;

  const checklist: CheckItem[] = [
    {
      key: 'files',
      icon: FolderSearch,
      title: t.checkFilesTitle,
      done: fileCounts.pending === 0,
      detail: fileCounts.pending === 0
        ? t.checkFilesDone
        : fileCounts.pending === 1 ? t.checkFilesOne : fill(t.checkFilesMany, { n: fileCounts.pending }),
      action: { label: dict.overview.reviewAction, onClick: () => onNavigate('files'), primary: fileCounts.pending > 0 },
    },
    {
      key: 'apps',
      icon: AppWindow,
      title: t.checkAppsTitle,
      done: appCounts.pending === 0,
      detail: appCounts.pending === 0
        ? t.checkAppsDone
        : appCounts.pending === 1 ? t.checkAppsOne : fill(t.checkAppsMany, { n: appCounts.pending }),
      action: { label: dict.overview.reviewAction, onClick: () => onNavigate('apps'), primary: appCounts.pending > 0 },
    },
    {
      key: 'browsers',
      icon: Globe,
      title: t.checkBrowsersTitle,
      done: openBrowsers.length === 0,
      detail: openBrowsers.length > 0
        ? fill(t.checkBrowsersOpen, { names: openBrowsers.join(lang === 'sw' ? ' na ' : ' and ') })
        : dict.overview.browsersHintClosed,
      action: { label: t.actionOpen, onClick: () => onNavigate('browsers') },
    },
    {
      key: 'folders',
      icon: FolderSearch,
      title: t.checkFoldersTitle,
      done: watched.length > 0,
      detail: watched.length === 0
        ? dict.overview.chipNoFolders
        : watched.some((folder) => folder.systemFolder) ? dict.overview.downloadsWatching : dict.overview.foldersWatching,
      action: watched.length > 0
        ? undefined
        : onEnableDownloads
          ? { label: dict.files.enableDownloads, onClick: onEnableDownloads, primary: true }
          : { label: dict.nav.settings, onClick: () => onNavigate('settings') },
    },
    {
      key: 'lock',
      icon: TimerReset,
      title: t.checkLockTitle,
      done: state.protection.enabled,
      detail: state.protection.enabled
        ? fill(dict.overview.chipLockAfter, { n: state.protection.idleTimeoutMinutes })
        : dict.overview.chipLockOff,
      action: state.protection.enabled
        ? undefined
        : { label: t.actionTurnOn, onClick: () => onUpdateProtection({ enabled: true }), primary: true },
    },
  ];
  const doneCount = checklist.filter((item) => item.done).length;

  const recentEvents = state.notifications.slice(0, RECENT_LIMIT);
  const mood: HeroMood = !state.active ? 'standby' : waiting > 0 ? 'waiting' : 'ready';
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? t.greetMorning : hour < 17 ? t.greetAfternoon : t.greetEvening;
  const pendingNote = (n: number) => (n > 0 ? fill(t.heroPendingSuffix, { n }) : undefined);
  const stats: Array<{ label: string; value: string | number; note?: string }> = state.active
    ? [
        { label: t.heroDuration, value: formatElapsed(elapsed) },
        { label: t.heroStatFiles, value: fileCounts.total, note: pendingNote(fileCounts.pending) },
        { label: t.heroStatApps, value: appCounts.total, note: pendingNote(appCounts.pending) },
        { label: t.heroStatBrowsers, value: openBrowsers.length, note: openBrowsers.join(' · ') || undefined },
      ]
    : [
        { label: t.heroStatLastShift, value: lastShiftLabel() },
        { label: t.completedShifts, value: state.shiftHistory.length },
        { label: t.heroStatWatching, value: watched.length },
        {
          label: t.heroStatAutoLock,
          value: state.protection.enabled ? `${state.protection.idleTimeoutMinutes} ${dict.metrics.minutesUnit}` : t.lockOff,
        },
      ];
  function lastShiftLabel() {
    const last = state.shiftHistory[0];
    return last ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(last.endedAt)) : t.heroNever;
  }
  const lastShift = state.shiftHistory[0];
  const steps = [
    { icon: FolderSearch, title: dict.overview.howWatchTitle, body: dict.overview.howWatch },
    { icon: TimerReset, title: dict.overview.howLockTitle, body: dict.overview.howLock },
    { icon: ClipboardCheck, title: dict.overview.howEndTitle, body: dict.overview.howEnd },
  ];

  return (
    <div className="@container space-y-6">
      {/* ── Status card ── */}
      <section
        aria-labelledby="home-status"
        className="relative isolate overflow-hidden rounded-[22px] text-white shadow-[0_18px_40px_-18px_rgb(20_30_90_/_0.55)]"
      >
        <HeroArt mood={mood} />
        <HolidaySnowfall />
        <div className="relative z-10 flex flex-col gap-7 p-6 sm:p-8 @3xl:flex-row @3xl:items-center">
          <div className="min-w-0 flex-1 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
              <span className="font-semibold text-white/90">{greeting}</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/90 ring-1 ring-white/15">
                {state.active
                  ? <span className="zv-live-dot" aria-hidden="true" />
                  : <span className="h-2 w-2 rounded-full bg-white/50" aria-hidden="true" />}
                {state.active && state.startedAt
                  ? fill(t.heroStarted, { time: timeFormat.format(new Date(state.startedAt)) })
                  : dict.shiftStatus.standby}
              </span>
              {isHolidaySeason(new Date()) && (
                <span className="zv-holiday-chip">
                  <Sparkles size={13} aria-hidden="true" />
                  {t.holidayGreeting}
                </span>
              )}
            </div>
            <div className="space-y-2">
              <h2 id="home-status" className="text-[28px] leading-tight font-bold tracking-tight text-balance sm:text-[34px]">
                {statusTitle}
              </h2>
              <p className="max-w-xl text-[15px] leading-relaxed text-white/75">{statusDesc}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={state.active ? onOpenCleanWizard : onStartShift}
                className="zv-btn-light zv-lg"
              >
                {state.active ? <ClipboardCheck size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                {state.active ? dict.overview.endCta : dict.shiftStatus.startShift}
              </button>
              {state.active && (
                <button type="button" disabled={busy} onClick={onScanNow} className="zv-btn-on-dark zv-lg">
                  <RefreshCw size={17} aria-hidden="true" />
                  {dict.overview.scanBtn}
                </button>
              )}
            </div>
          </div>
          <div className="hidden @xl:block">
            {state.active ? <ReadinessRing value={readiness} mood={mood} label={t.readinessShort} /> : <StandbyEmblem />}
          </div>
        </div>

        <dl className="relative z-10 grid grid-cols-2 border-t border-white/10 bg-[#0b123d]/30 @3xl:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`min-w-0 px-6 py-4 sm:px-8 ${index % 2 === 1 ? 'border-l border-white/10' : ''} ${index >= 2 ? 'border-t border-white/10 @3xl:border-t-0' : ''} ${index === 2 ? '@3xl:border-l' : ''}`}
            >
              <dt className="truncate text-xs font-medium text-white/60">{stat.label}</dt>
              <dd className="mt-0.5 flex items-baseline gap-2">
                <span className={`truncate text-xl font-semibold text-white ${/^[\d:\s]+$/.test(String(stat.value)) ? 'font-mono tabular-nums' : 'tracking-tight'}`}>{stat.value}</span>
                {stat.note && <span className="truncate text-xs font-medium text-amber-200/90">{stat.note}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {state.active ? (
        <div className="grid gap-6 @5xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="space-y-6">
            <section aria-labelledby="home-checklist" className="zv-card p-5 sm:p-6">
              <SectionHeader
                id="home-checklist"
                icon={ClipboardCheck}
                title={t.checklistTitle}
                description={t.checklistDesc}
                actions={
                  <span className="zv-badge" data-tone={doneCount === checklist.length ? 'ok' : 'warn'}>
                    {fill(t.checklistDone, { done: doneCount, total: checklist.length })}
                  </span>
                }
              />
              <ul className="mt-5 zv-divider">
                {checklist.map((item) => {
                  const Mark = item.done ? CircleCheck : CircleAlert;
                  return (
                    <li key={item.key} className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                      <Mark
                        size={22}
                        strokeWidth={2}
                        aria-hidden="true"
                        className={`shrink-0 ${item.done ? 'text-ok' : 'text-warn'}`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{item.title}</p>
                        <p className={`text-[13px] ${item.done ? 'text-ink-3' : 'text-warn'}`}>{item.detail}</p>
                      </div>
                      {item.action && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={item.action.onClick}
                          className={`${item.action.primary ? 'zv-btn-primary' : 'zv-btn'} zv-sm shrink-0`}
                        >
                          {item.action.label}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
            <ProtectionPanel
              dict={dict}
              protection={state.protection}
              idle={state.idle}
              lastLock={state.lastLockEvent}
              formatTime={(iso) => timeFormat.format(new Date(iso))}
              onUpdateProtection={onUpdateProtection}
              busy={busy}
            />
          </div>
          <section aria-labelledby="home-activity" className="zv-card flex h-full flex-col overflow-hidden">
              <div className="p-5 pb-3 sm:p-6 sm:pb-3">
                <SectionHeader
                  id="home-activity"
                  title={t.activityTitle}
                  description={state.active ? t.activityDesc : undefined}
                />
              </div>
              {recentEvents.length > 0 ? (
                <ol className="relative px-5 pb-4 sm:px-6">
                  <span className="absolute top-3 bottom-7 left-[39px] w-px bg-line sm:left-[43px]" aria-hidden="true" />
                  {recentEvents.map((item) => {
                    const text = describeNotification(item, dict);
                    return (
                      <li key={item.id} className="relative">
                        <button
                          type="button"
                          onClick={() => onSelectNotification(item)}
                          className="-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-sunken"
                        >
                          <span className="relative z-10 shrink-0 rounded-lg bg-surface"><NotificationIcon item={item} size={30} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs text-ink-3">{text.title}</span>
                              <span className="shrink-0 text-[11px] text-ink-3">{formatRelativeTime(item.createdAt, locale, now)}</span>
                            </span>
                            <span className="block truncate text-sm font-semibold text-ink" title={text.subject}>{text.subject}</span>
                            {text.detail && <span className="block truncate text-xs text-ink-3">{text.detail}</span>}
                          </span>
                          {!item.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : null}
              {recentEvents.length > 0 && <div className="flex-1" aria-hidden="true" />}
              {recentEvents.length > 0 ? (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="flex items-center justify-center gap-1.5 border-t border-line bg-surface-2 px-5 py-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-sunken"
                >
                  {t.viewNotifications}
                  {state.notifications.length > recentEvents.length && (
                    <span className="zv-badge font-mono">{state.notifications.length}</span>
                  )}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <EmptyState
                  icon={Inbox}
                  title={state.active ? dict.overview.nothingWaiting : t.inactiveTitle}
                  description={!state.active
                    ? t.activityEmptyStandby
                    : watched.length === 0 ? dict.files.noWatchedFoldersDesc : t.activityEmpty}
                />
              )}
            </section>
        </div>
      ) : (
        <>
          <div className="grid items-start gap-6 @5xl:grid-cols-2">
          <section aria-labelledby="home-how" className="zv-card p-5 sm:p-6">
            <SectionHeader id="home-how" icon={Shield} title={dict.overview.howTitle} />
            <ol className="mt-5 space-y-4">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft font-mono text-sm font-medium text-accent-ink">
                    {index + 1}
                  </span>
                  <div className="space-y-0.5 pt-1">
                    <p className="text-sm font-semibold text-ink">{step.title}</p>
                    <p className="text-sm leading-relaxed text-ink-2">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <ProtectionPanel
            dict={dict}
            protection={state.protection}
            idle={state.idle}
            lastLock={state.lastLockEvent}
            formatTime={(iso) => timeFormat.format(new Date(iso))}
            onUpdateProtection={onUpdateProtection}
            busy={busy}
          />
          </div>
          {lastShift && (
            <section aria-labelledby="home-last-shift" className="zv-card p-5 sm:p-6">
              <SectionHeader
                id="home-last-shift"
                icon={History}
                tone="neutral"
                title={t.lastShiftTitle}
                description={dateFormat.format(new Date(lastShift.endedAt))}
                actions={
                  <button type="button" onClick={() => onNavigate('reports')} className="zv-btn-ghost zv-sm">
                    {dict.nav.reports}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                }
              />
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm @3xl:grid-cols-4">
                {[
                  [dict.history.keptLabel, lastShift.filesKept],
                  [dict.history.deletedLabel, lastShift.filesDeleted],
                  [dict.history.appsLabel, lastShift.appsReviewed],
                  [dict.history.locksLabel, lastShift.lockCount],
                ].map(([label, value]) => (
                  <div key={label} className="zv-well px-3.5 py-2.5">
                    <dt className="text-xs text-ink-3">{label}</dt>
                    <dd className="font-mono text-lg font-medium text-ink tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </>
      )}

      <p className="flex items-start justify-center gap-2 px-2 text-center text-xs leading-relaxed text-ink-3">
        <EyeOff size={14} aria-hidden="true" className="mt-px shrink-0" />
        <span>{dict.overview.privacyNote}</span>
      </p>
    </div>
  );
}
