import { CloudDownload, RotateCw } from 'lucide-react';
import { updateIsActive, useUpdateStatus } from '../client/updates';
import type { Dictionary } from '../shared/i18n';
import { fill } from './ui';

const RING = 2 * Math.PI * 10;

/**
 * The update button in the top bar: a cloud with a down arrow (as in the Microsoft Store) and the
 * word "Update". It appears only when the Store offers a newer version or an update is running; the
 * download and install progress is drawn as a ring around the icon. Clicking it opens the panel.
 */
export function UpdateButton({ dict, onOpen }: { dict: Dictionary; onOpen: () => void }) {
  const status = useUpdateStatus();
  if (!status?.supported) return null;
  const failedInstall = status.phase === 'error' && Boolean(status.latestVersion);
  if (!updateIsActive(status) && !failedInstall) return null;

  const s = dict.updates;
  const running = status.phase === 'downloading' || status.phase === 'installing';
  const restarting = status.phase === 'restarting';
  const overall = Math.round(Math.min(1, Math.max(0, status.progress)) * 100);
  const label = running ? fill(s.iconProgress, { percent: overall }) : restarting ? s.restartingTitle : s.iconLabel;
  const text = running ? `${overall}%` : restarting ? s.pillRestarting : s.pillLabel;
  const state = running ? 'running' : restarting ? 'restarting' : failedInstall ? 'error' : 'available';

  return (
    <button type="button" onClick={onOpen} title={label} aria-label={label} data-state={state} className="zv-update-pill">
      <span className="zv-update-pill-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="zv-update-ring">
          <circle cx="12" cy="12" r="10" className="zv-update-ring-track" />
          {running && (
            <circle
              cx="12"
              cy="12"
              r="10"
              className="zv-update-ring-value"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - overall / 100)}
            />
          )}
        </svg>
        {restarting
          ? <RotateCw size={13} strokeWidth={2.4} className="animate-spin" />
          : <CloudDownload size={14} strokeWidth={2.3} />}
      </span>
      <span className={`hidden sm:inline ${running ? 'min-w-[3ch] text-right font-mono tabular-nums' : ''}`}>{text}</span>
      {state === 'available' && <span className="zv-update-btn-dot" aria-hidden="true" />}
    </button>
  );
}
