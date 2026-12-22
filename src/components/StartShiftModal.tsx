import { CircleCheck, Play, ShieldAlert, UserRound } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import type { Dictionary } from '../shared/i18n';
import { Switch } from './ui';

interface StartShiftModalProps {
  dict: Dictionary;
  /** People who held the last shifts, newest first. */
  recentNames: string[];
  /** Set while an account of an earlier person is still signed in: it takes the place of the form. */
  blocked: ReactNode;
  browserCheck: boolean;
  onBrowserCheck: (on: boolean) => void;
  busy: boolean;
  onStart: (name: string) => void;
  onCancel: () => void;
}

/** Starts a shift, and asks who holds it. The name is optional: an empty one starts the shift too. */
export function StartShiftModal({ dict, recentNames, blocked, browserCheck, onBrowserCheck, busy, onStart, onCancel }: StartShiftModalProps) {
  const t = dict.startShift;
  const [name, setName] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const isBlocked = Boolean(blocked);
  const [wasBlocked, setWasBlocked] = useState(isBlocked);
  const [offerCheck] = useState(!browserCheck);

  useEffect(() => {
    if (isBlocked) setWasBlocked(true);
    else input.current?.focus();
  }, [isBlocked]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy && !isBlocked) onStart(name.trim());
  };

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-shift-title"
      onKeyDown={(event) => { if (event.key === 'Escape' && !busy) onCancel(); }}
    >
      <form className="zv-modal max-w-md" onSubmit={submit}>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
          <div className="flex items-start gap-3.5">
            <span className="zv-tile h-11 w-11 rounded-xl" data-tone={isBlocked ? 'warn' : 'accent'}>
              {isBlocked ? <ShieldAlert size={21} aria-hidden="true" /> : <UserRound size={21} aria-hidden="true" />}
            </span>
            <div className="space-y-1">
              <h2 id="start-shift-title" className="text-lg font-bold text-ink">{isBlocked ? dict.leftAccounts.blockedTitle : dict.shiftStatus.startShift}</h2>
              <p className="text-sm leading-relaxed text-ink-3">{isBlocked ? dict.leftAccounts.blockedDesc : t.desc}</p>
            </div>
          </div>

          {isBlocked ? blocked : (<>
          {wasBlocked && (
            <p role="status" className="flex items-center gap-2 text-sm font-medium text-ok">
              <CircleCheck size={17} aria-hidden="true" />
              {dict.leftAccounts.allGone}
            </p>
          )}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="start-shift-name" className="text-sm font-semibold text-ink">{t.question}</label>
              <span className="text-xs text-ink-3">{t.optional}</span>
            </div>
            <input
              id="start-shift-name"
              ref={input}
              type="text"
              value={name}
              maxLength={40}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setName(event.target.value)}
              placeholder={t.placeholder}
              aria-describedby="start-shift-hint"
              className="zv-input"
            />
            <p id="start-shift-hint" className="text-xs leading-relaxed text-ink-3">{t.hint}</p>
          </div>

          {recentNames.length > 0 && (
            <div role="group" aria-label={t.recent} className="space-y-2">
              <p className="text-xs font-semibold text-ink-3">{t.recent}</p>
              <div className="flex flex-wrap gap-2">
                {recentNames.map((recent) => (
                  <button
                    key={recent}
                    type="button"
                    aria-pressed={recent === name}
                    onClick={() => setName(recent)}
                    className="zv-btn zv-sm max-w-full"
                  >
                    <span className="truncate">{recent}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {offerCheck && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface-2 p-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{t.checkTitle}</p>
                <p className="text-xs leading-relaxed text-ink-3">{t.checkDesc}</p>
              </div>
              <Switch checked={browserCheck} label={t.checkTitle} disabled={busy} onChange={onBrowserCheck} />
            </div>
          )}
          </>)}
        </div>

        <footer className="flex items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
          <button type="button" disabled={busy} onClick={onCancel} className="zv-btn">{dict.pin.promptCancel}</button>
          <button type="submit" disabled={busy || isBlocked} className="zv-btn-primary">
            <Play size={16} aria-hidden="true" />
            {dict.shiftStatus.startShift}
          </button>
        </footer>
      </form>
    </div>
  );
}
