import { Check, CloudDownload, RotateCw } from 'lucide-react';
import type { CSSProperties } from 'react';
import { updateIsActive, updaterBridge, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { fill } from './ui';

/**
 * The update button in the top bar. It appears by itself when the Store offers a newer version. One
 * press starts the update, and the button is then its own progress: it turns into a disc that fills
 * from the bottom until the new version is in. No panel opens.
 */
export function UpdateButton({ dict }: { dict: Dictionary }) {
  const status = useUpdateStatus();
  if (!status?.supported) return null;
  const failed = status.phase === 'error' && Boolean(status.latestVersion);
  if (!updateIsActive(status) && !failed) return null;

  const s = dict.updates;
  const running = status.phase === 'downloading' || status.phase === 'installing';
  const done = status.phase === 'restarting';
  const percent = done ? 100 : running ? Math.round(Math.min(1, Math.max(0, status.progress)) * 100) : 0;
  const state = done ? 'done' : running ? 'running' : failed ? 'error' : 'available';
  const label = done ? s.restartingTitle
    : running ? fill(s.iconProgress, { percent })
    : failed ? `${s.errorTitle}. ${s.retryBtn}` : s.iconLabel;
  const Icon = done ? Check : failed ? RotateCw : CloudDownload;
  const icon = <Icon key={state} size={19} strokeWidth={done ? 2.8 : 2.1} />;

  return (
    <button
      type="button"
      data-state={state}
      // Nothing reported yet: a turning edge shows that the update has started.
      data-waiting={running && percent < 2 ? '' : undefined}
      aria-label={label}
      title={label}
      aria-disabled={running || done || undefined}
      onClick={() => { if (!running && !done) void updaterBridge.install(); }}
      className="zv-update"
      style={{ '--fill': `${percent}%` } as CSSProperties}
    >
      <span className="zv-update-face" aria-hidden="true">{icon}</span>
      <span className="zv-update-fill" aria-hidden="true">{icon}</span>
    </button>
  );
}
