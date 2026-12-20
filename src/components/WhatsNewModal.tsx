import { Check, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Dictionary } from '../shared/i18n';
import type { ReleaseNote } from '../shared/releaseNotes';
import type { Language } from '../shared/types';
import { BrandMark } from './BrandMark';
import { fill } from './ui';

/** Shown once after ZamuVault was updated, and from Settings on request. */
export function WhatsNewModal({ dict, lang, note, onClose }: { dict: Dictionary; lang: Language; note: ReleaseNote; onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const s = dict.updates;
  const text = note[lang];

  useEffect(() => {
    const trigger = document.activeElement;
    button.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
      onClick={onClose}
    >
      <div className="zv-modal zv-whats-new max-w-md" onClick={(event) => event.stopPropagation()}>
        <div className="zv-whats-new-hero">
          <BrandMark size={56} />
          <span className="zv-badge" data-tone="accent">
            <Sparkles size={12} aria-hidden="true" />
            {text.title}
          </span>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pt-5 pb-2">
          <div className="space-y-1 text-center">
            <h2 id="whats-new-title" className="text-lg font-bold text-ink">{fill(s.whatsNewTitle, { version: note.version })}</h2>
            <p className="text-sm text-ink-3">{s.whatsNewSubtitle}</p>
          </div>
          <ul className="zv-divider rounded-2xl border border-line bg-surface-2">
            {text.items.map((item) => (
              <li key={item} className="flex items-start gap-3 px-4 py-3">
                <span className="zv-tile h-6 w-6 shrink-0 rounded-full" data-tone="ok">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
                <p className="text-[13px] leading-relaxed text-ink-2">{item}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-end px-6 pt-3 pb-6">
          <button ref={button} type="button" className="zv-btn-primary w-full" onClick={onClose}>{s.whatsNewBtn}</button>
        </div>
      </div>
    </div>
  );
}
