import { ArrowUp, RotateCw } from 'lucide-react';
import { updateIsActive, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { fill } from './ui';

const RING = 2 * Math.PI * 15;

/**
 * The small update arrow in the sidebar. It appears only when the Store offers a newer version or an
 * update is running, and draws the progress as a ring around the arrow. Clicking it opens the panel.
 */
export function UpdateButton({ dict, onOpen, className = '' }: { dict: Dictionary; onOpen: () => void; className?: string }) {
  const status = useUpdateStatus();
  if (!status?.supported) return null;
  const failedInstall = status.phase === 'error' && Boolean(status.latestVersion);
  if (!updateIsActive(status) && !failedInstall) return null;

  const s = dict.updates;
  const running = status.phase === 'downloading' || status.phase === 'installing';
  const restarting = status.phase === 'restarting';
  const overall = Math.round(Math.min(1, Math.max(0, status.progress)) * 100);
  const label = running ? fill(s.iconProgress, { percent: overall }) : restarting ? s.restartingTitle : s.iconLabel;

  return (
    <button
      type="button"
      onClick={onOpen}
      title={label}
      aria-label={label}
      data-state={running ? 'running' : restarting ? 'restarting' : failedInstall ? 'error' : 'available'}
      className={`zv-update-btn ${className}`}
    >
      <svg viewBox="0 0 34 34" className="zv-update-ring" aria-hidden="true">
        <circle cx="17" cy="17" r="15" className="zv-update-ring-track" />
        {running && (
          <circle
            cx="17"
            cy="17"
            r="15"
            className="zv-update-ring-value"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - overall / 100)}
          />
        )}
      </svg>
      {restarting
        ? <RotateCw size={15} strokeWidth={2.4} className="animate-spin" aria-hidden="true" />
        : <ArrowUp size={16} strokeWidth={2.5} aria-hidden="true" />}
      {!running && !restarting && <span className="zv-update-btn-dot" aria-hidden="true" />}
    </button>
  );
}
