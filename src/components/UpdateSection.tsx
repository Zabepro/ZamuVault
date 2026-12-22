import { CloudDownload, CircleCheck, LoaderCircle, RefreshCw, Sparkles, Store, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { updateIsActive, updaterBridge, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { releaseNoteFor } from '../shared/releaseNotes';
import type { Language } from '../shared/types';
import type { DesktopUpdateStatus } from '../shared/updates';
import { WhatsNewModal } from './WhatsNewModal';
import { fill } from './ui';

function checkedAtText(status: DesktopUpdateStatus | null, dict: Dictionary, lang: Language): string {
  if (!status?.checkedAt) return dict.updates.neverChecked;
  const time = new Date(status.checkedAt).toLocaleString(lang === 'sw' ? 'sw-TZ' : 'en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
  return fill(dict.updates.checkedAt, { time });
}

export function updateErrorText(status: DesktopUpdateStatus, dict: Dictionary): string {
  const s = dict.updates;
  if (status.errorCode === 'offline') return s.errorOffline;
  if (status.errorCode === 'installFailed') return s.errorInstall;
  return s.errorStore;
}

/**
 * The update card in Settings: installed version, where updates come from, and one clear action.
 * It starts the same update as the button in the top bar, which shows the progress.
 */
export function UpdateSection({
  dict,
  lang,
  version,
}: {
  dict: Dictionary;
  lang: Language;
  version: string;
}) {
  const status = useUpdateStatus();
  const [showNotes, setShowNotes] = useState(false);
  const s = dict.updates;
  const note = releaseNoteFor(version);
  const supported = Boolean(status?.supported);
  const active = updateIsActive(status);
  const checking = status?.phase === 'checking';

  const canInstall = status?.phase === 'available' || (status?.phase === 'error' && Boolean(status.latestVersion));

  const statusLine: { icon: typeof Store; tone: string; title: string; desc: string; spin?: boolean } = (() => {
    if (!supported) return { icon: Store, tone: 'neutral', title: s.channelValue, desc: s.notSupportedDesc };
    if (checking) return { icon: LoaderCircle, tone: 'accent', title: s.checkingBtn, desc: s.autoCheckNote, spin: true };
    if (active) {
      const title = status?.phase === 'available'
        ? s.availableTitleGeneric
        : status?.phase === 'restarting'
          ? s.restartingTitle
          : status?.phase === 'installing' ? s.installingTitle : s.downloadingTitle;
      return { icon: CloudDownload, tone: 'accent', title, desc: status?.phase !== 'available' ? s.shiftNote : status.errorCode === 'canceled' ? s.canceledMsg : s.availableDesc };
    }
    if (status?.phase === 'error') {
      return { icon: TriangleAlert, tone: 'danger', title: s.errorTitle, desc: updateErrorText(status, dict) };
    }
    if (status?.phase === 'upToDate') {
      return { icon: CircleCheck, tone: 'ok', title: s.upToDateTitle, desc: checkedAtText(status, dict, lang) };
    }
    return { icon: RefreshCw, tone: 'neutral', title: s.checkBtn, desc: s.autoCheckNote };
  })();
  const StatusIcon = statusLine.icon;

  return (
    <section id="settings-updates" aria-labelledby="settings-updates-title" className="zv-card scroll-mt-24 p-5 sm:p-6">
      <header className="flex min-w-0 items-start gap-3">
        <span className="zv-tile" data-tone="accent"><CloudDownload size={19} strokeWidth={1.8} aria-hidden="true" /></span>
        <div className="min-w-0 space-y-0.5">
          <h2 id="settings-updates-title" className="text-[15px] font-semibold leading-snug text-ink">{s.title}</h2>
          <p className="text-sm leading-relaxed text-ink-3">{s.description}</p>
        </div>
      </header>

      <div className="mt-5 space-y-4">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="zv-well px-4 py-3">
            <dt className="text-xs text-ink-3">{s.currentLabel}</dt>
            <dd className="font-mono font-medium text-ink">{version}</dd>
          </div>
          <div className="zv-well px-4 py-3">
            <dt className="text-xs text-ink-3">{s.channelLabel}</dt>
            <dd className="flex items-center gap-1.5 font-medium text-ink">
              <Store size={14} className="text-accent" aria-hidden="true" />
              {s.channelValue}
            </dd>
          </div>
        </dl>

        <div className="zv-well flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3" role="status" aria-live="polite">
            <span className="zv-tile h-9 w-9 shrink-0" data-tone={statusLine.tone}>
              <StatusIcon size={17} className={statusLine.spin ? 'animate-spin' : undefined} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{statusLine.title}</p>
              <p className="text-[13px] leading-relaxed text-ink-3">{statusLine.desc}</p>
            </div>
          </div>
          {supported && (canInstall ? (
            <button type="button" className="zv-btn-primary zv-sm shrink-0" onClick={() => void updaterBridge.install()}>
              <CloudDownload size={15} aria-hidden="true" />
              {status?.phase === 'error' ? s.retryBtn : s.updateBtn}
            </button>
          ) : active ? (
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-accent-ink">
              {Math.round((status?.phase === 'restarting' ? 1 : status?.progress ?? 0) * 100)}%
            </span>
          ) : (
            <button type="button" className="zv-btn zv-sm shrink-0" disabled={checking} onClick={() => void updaterBridge.check()}>
              <RefreshCw size={15} className={checking ? 'animate-spin' : undefined} aria-hidden="true" />
              {checking ? s.checkingBtn : status?.phase === 'error' ? s.retryBtn : s.checkBtn}
            </button>
          ))}
        </div>

        {note && (
          <button type="button" className="zv-btn-ghost zv-sm" onClick={() => setShowNotes(true)}>
            <Sparkles size={15} aria-hidden="true" />
            {s.whatsNewLink}
          </button>
        )}
      </div>

      {showNotes && note && <WhatsNewModal dict={dict} lang={lang} note={note} onClose={() => setShowNotes(false)} />}
    </section>
  );
}
