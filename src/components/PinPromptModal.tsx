import { Lock } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { Dictionary } from '../shared/i18n';

interface PinPromptModalProps {
  dict: Dictionary;
  error?: string;
  busy: boolean;
  onSubmit: (pin: string) => void;
  onCancel: () => void;
}

/** Asks for the owner PIN when the local service refuses a protected action. */
export function PinPromptModal({ dict, error, busy, onSubmit, onCancel }: PinPromptModalProps) {
  const [pin, setPin] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const p = dict.pin;

  useEffect(() => {
    input.current?.focus();
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (pin && !busy) onSubmit(pin);
  };

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-prompt-title"
      onKeyDown={(event) => { if (event.key === 'Escape' && !busy) onCancel(); }}
    >
      <form className="zv-modal max-w-sm" onSubmit={handleSubmit}>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-start gap-3.5">
            <span className="zv-tile h-11 w-11 rounded-xl" data-tone="accent">
              <Lock size={21} aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 id="pin-prompt-title" className="text-lg font-bold text-ink">{p.promptTitle}</h2>
              <p className="text-sm leading-relaxed text-ink-3">{p.promptDesc}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pin-prompt-input" className="sr-only">{p.promptPlaceholder}</label>
            <input
              id="pin-prompt-input"
              ref={input}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]*"
              maxLength={8}
              value={pin}
              disabled={busy}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder={p.promptPlaceholder}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'pin-prompt-error' : undefined}
              className="zv-input text-center font-mono text-lg tracking-[0.4em] tabular-nums"
            />
            {error && (
              <p id="pin-prompt-error" role="alert" className="text-sm font-medium text-danger">{error}</p>
            )}
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
          <button type="button" disabled={busy} onClick={onCancel} className="zv-btn">
            {p.promptCancel}
          </button>
          <button type="submit" disabled={busy || !pin} className="zv-btn-primary">
            {p.promptSubmit}
          </button>
        </footer>
      </form>
    </div>
  );
}
