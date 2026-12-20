import {
  ArrowUpCircle,
  Check,
  CircleCheck,
  CloudDownload,
  LoaderCircle,
  PackageCheck,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Store,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { updaterBridge, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { releaseNoteFor } from '../shared/releaseNotes';
import type { Language } from '../shared/types';
import { type DesktopUpdateStatus, updateStep } from '../shared/updates';
import { fill } from './ui';

export function checkedAtText(status: DesktopUpdateStatus | null, dict: Dictionary, lang: Language): string {
  if (!status?.checkedAt) return dict.updates.neverChecked;
  const time = new Date(status.checkedAt).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return fill(dict.updates.checkedAt, { time });
}

export function updateErrorText(status: DesktopUpdateStatus, dict: Dictionary): string {
  const s = dict.updates;
  if (status.errorCode === 'offline') return s.errorOffline;
  if (status.errorCode === 'installFailed') return s.errorInstall;
  return s.errorStore;
}

type StepState = 'done' | 'active' | 'pending';

function Step({ icon: Icon, label, state, percent }: { icon: LucideIcon; label: string; state: StepState; percent?: number }) {
  return (
    <li className="zv-update-step" data-state={state}>
      <span className="zv-update-step-icon" aria-hidden="true">
        {state === 'done' ? <Check size={14} strokeWidth={3} /> : <Icon size={15} strokeWidth={2} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={`text-[13px] font-medium ${state === 'pending' ? 'text-ink-3' : 'text-ink'}`}>{label}</p>
          {state === 'active' && typeof percent === 'number' && (
            <span className="font-mono text-xs tabular-nums text-accent-ink">{percent}%</span>
          )}
        </div>
        {state === 'active' && (
          <div
            className="zv-progress mt-2"
            data-live=""
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? 0}
            {...(typeof percent === 'number' ? {} : { 'data-indeterminate': '' })}
          >
            <span style={{ width: `${typeof percent === 'number' ? Math.max(3, percent) : 100}%` }} />
          </div>
        )}
      </div>
    </li>
  );
}

/**
 * The update side panel. Everything happens here: the check, the consent to update, the download and
 * install progress reported by the Microsoft Store, and the restart into the new version.
 */
export function UpdateDrawer({ dict, lang, open, onClose }: { dict: Dictionary; lang: Language; open: boolean; onClose: () => void }) {
  const status = useUpdateStatus();
  const closeButton = useRef<HTMLButtonElement>(null);
  const s = dict.updates;

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement;
    closeButton.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [open]);

  // Opening the panel with nothing known yet asks the Store once.
  useEffect(() => {
    if (open && status?.supported && (status.phase === 'idle' || (status.phase === 'error' && !status.latestVersion))) {
      void updaterBridge.check();
    }
    // Runs only when the panel opens, not on every progress change.
  }, [open]);

  if (!open) return null;

  const phase = status?.phase ?? 'idle';
  const supported = Boolean(status?.supported);
  const latest = status?.latestVersion ?? null;
  const note = latest ? releaseNoteFor(latest) : null;
  const running = phase === 'downloading' || phase === 'installing' || phase === 'restarting';
  const { step, percent } = updateStep(status?.progress ?? 0);

  const stepState = (which: 'download' | 'install' | 'restart'): StepState => {
    if (phase === 'restarting') return which === 'restart' ? 'active' : 'done';
    if (which === 'restart') return 'pending';
    if (step === 'install' || phase === 'installing') return which === 'install' ? 'active' : 'done';
    return which === 'download' ? 'active' : 'pending';
  };

  const title = phase === 'downloading'
    ? s.downloadingTitle
    : phase === 'installing'
      ? s.installingTitle
      : phase === 'restarting'
        ? s.restartingTitle
        : phase === 'available' || (phase === 'error' && latest)
          ? (latest ? fill(s.availableTitle, { version: latest }) : s.availableTitleGeneric)
          : s.drawerTitle;

  const retry = () => {
    if (status?.latestVersion && status.errorCode === 'installFailed') void updaterBridge.install();
    else void updaterBridge.check();
  };

  const body = (() => {
    if (!supported) {
      return (
        <div className="zv-well flex items-start gap-3 p-4">
          <span className="zv-tile" data-tone="accent"><Store size={18} aria-hidden="true" /></span>
          <p className="text-[13px] leading-relaxed text-ink-2">{s.notSupportedDesc}</p>
        </div>
      );
    }

    if (phase === 'checking') {
      return (
        <div className="flex flex-col items-center gap-3 py-10 text-center" role="status">
          <LoaderCircle size={28} className="animate-spin text-accent" aria-hidden="true" />
          <p className="text-sm text-ink-2">{s.checkingBtn}</p>
        </div>
      );
    }

    if (running) {
      return (
        <div className="space-y-4">
          <p className="text-[13px] leading-relaxed text-ink-2" role="status" aria-live="polite">
            {phase === 'restarting' ? s.restartingDesc : s.shiftNote}
          </p>
          <ol className="zv-update-steps">
            <Step icon={CloudDownload} label={s.stepDownload} state={stepState('download')} percent={stepState('download') === 'active' ? percent : undefined} />
            <Step icon={PackageCheck} label={s.stepInstall} state={stepState('install')} percent={stepState('install') === 'active' ? percent : undefined} />
            <Step icon={RotateCw} label={s.stepRestart} state={stepState('restart')} />
          </ol>
        </div>
      );
    }

    if (phase === 'available') {
      return (
        <div className="space-y-4">
          <p className="text-[13px] leading-relaxed text-ink-2">{s.availableDesc}</p>
          {status?.errorCode === 'canceled' && (
            <p className="rounded-lg bg-sunken px-3 py-2 text-[13px] text-ink-2" role="status">{s.canceledMsg}</p>
          )}
          {note && (
            <div className="zv-well p-4">
              <p className="mb-2 text-xs font-semibold tracking-wide text-ink-3 uppercase">{note[lang].title}</p>
              <ul className="space-y-2">
                {note[lang].items.map((item) => (
                  <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-2">
                    <Check size={15} strokeWidth={2.5} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs leading-relaxed text-ink-3">{s.shiftNote}</p>
        </div>
      );
    }

    if (phase === 'error' && status) {
      return (
        <div className="flex items-start gap-3 rounded-xl border border-danger/25 bg-danger-soft p-4" role="alert">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{s.errorTitle}</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">{updateErrorText(status, dict)}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <span className="zv-tile h-12 w-12 rounded-2xl" data-tone="ok"><CircleCheck size={24} aria-hidden="true" /></span>
        <div>
          <p className="text-sm font-semibold text-ink">{s.upToDateTitle}</p>
          <p className="mt-0.5 text-[13px] text-ink-3">{s.upToDateDesc}</p>
        </div>
        <p className="text-xs text-ink-3">{checkedAtText(status, dict, lang)}</p>
      </div>
    );
  })();

  const actions = (() => {
    if (!supported || running || phase === 'checking') return null;
    if (phase === 'available') {
      return (
        <>
          <button type="button" className="zv-btn-primary flex-1" onClick={() => void updaterBridge.install()}>
            <ArrowUpCircle size={16} aria-hidden="true" />
            {s.updateBtn}
          </button>
          {!status?.mandatory && (
            <button type="button" className="zv-btn" onClick={onClose}>{s.laterBtn}</button>
          )}
        </>
      );
    }
    if (phase === 'error') {
      return (
        <button type="button" className="zv-btn-primary flex-1" onClick={retry}>
          <RefreshCw size={16} aria-hidden="true" />
          {s.retryBtn}
        </button>
      );
    }
    return (
      <button type="button" className="zv-btn flex-1" onClick={() => void updaterBridge.check()}>
        <RefreshCw size={16} aria-hidden="true" />
        {s.checkBtn}
      </button>
    );
  })();

  return (
    <div className="zv-drawer-backdrop" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-drawer-title"
        onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
        onClick={(event) => event.stopPropagation()}
        className="zv-drawer"
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="zv-tile" data-tone="accent"><ArrowUpCircle size={18} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-3">{s.drawerTitle}</p>
            <h2 id="update-drawer-title" className="truncate text-[15px] font-semibold text-ink">{title}</h2>
          </div>
          <button type="button" onClick={onClose} ref={closeButton} aria-label={dict.ui.closeLabel} className="zv-btn-ghost zv-sm zv-icon-btn">
            <X size={17} aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <dl className="grid grid-cols-2 gap-2.5">
            <div className="zv-well px-3.5 py-2.5">
              <dt className="text-[11px] text-ink-3">{s.currentLabel}</dt>
              <dd className="font-mono text-sm font-medium text-ink">{status?.currentVersion ?? '—'}</dd>
            </div>
            <div className="zv-well px-3.5 py-2.5">
              <dt className="text-[11px] text-ink-3">{latest ? s.newBadge : s.channelLabel}</dt>
              <dd className={`truncate text-sm font-medium ${latest ? 'font-mono text-accent-ink' : 'text-ink'}`}>
                {latest ?? s.channelValue}
              </dd>
            </div>
          </dl>
          {body}
        </div>

        <footer className="space-y-3 border-t border-line px-5 py-4">
          {actions && <div className="flex gap-2">{actions}</div>}
          <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-3">
            <ShieldCheck size={14} className="mt-px shrink-0 text-ok" aria-hidden="true" />
            {s.safeNote}
          </p>
          {supported && <p className="text-xs leading-relaxed text-ink-3">{s.autoCheckNote}</p>}
        </footer>
      </aside>
    </div>
  );
}
