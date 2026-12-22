import { Bot, CloudDownload, KeyRound, ListChecks, LogOut, ScanSearch, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Dictionary } from '../shared/i18n';
import type { ReleaseIcon, ReleaseNote } from '../shared/releaseNotes';
import type { Language } from '../shared/types';
import { BrandMark } from './BrandMark';

const ICONS: Record<ReleaseIcon, LucideIcon> = {
  assistant: Bot,
  update: CloudDownload,
  scan: ScanSearch,
  signOut: LogOut,
  pin: KeyRound,
  setup: ListChecks,
  safety: ShieldCheck,
  person: UserRound,
};

/** Shown once after ZamuVault was updated, and from Settings on request. */
export function WhatsNewModal({ dict, lang, note, onClose }: { dict: Dictionary; lang: Language; note: ReleaseNote; onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const s = dict.updates;

  useEffect(() => {
    const trigger = document.activeElement;
    button.current?.focus({ preventScroll: true });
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
      <div className="zv-modal zv-whats-new" onClick={(event) => event.stopPropagation()}>
        <span className="zv-whats-new-mark"><BrandMark size={64} /></span>
        <h2 id="whats-new-title">{s.whatsNewTitle}</h2>
        <ul>
          {note.items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <li key={item.icon}>
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                {item[lang]}
              </li>
            );
          })}
        </ul>
        <button ref={button} type="button" className="zv-btn-primary" onClick={onClose}>{s.whatsNewBtn}</button>
      </div>
    </div>
  );
}
