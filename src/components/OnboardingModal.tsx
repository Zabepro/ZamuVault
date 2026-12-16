import { AppWindow, Folder, ShieldCheck, TimerReset } from 'lucide-react';
import { useEffect, useRef } from 'react';
import brandIcon from '../../packaging/Assets/ZamuVault.svg';
import type { Dictionary } from '../shared/i18n';

interface OnboardingModalProps {
  dict: Dictionary;
  onComplete: () => void;
}

export function OnboardingModal({ dict, onComplete }: OnboardingModalProps) {
  const startButton = useRef<HTMLButtonElement>(null);
  const o = dict.onboarding;

  useEffect(() => {
    startButton.current?.focus();
  }, []);

  const features = [
    { icon: Folder, title: o.f1Title, desc: o.f1Desc, tone: 'accent' as const },
    { icon: AppWindow, title: o.f2Title, desc: o.f2Desc, tone: 'neutral' as const },
    { icon: TimerReset, title: o.f3Title, desc: o.f3Desc, tone: 'warn' as const },
    { icon: ShieldCheck, title: o.f4Title, desc: o.f4Desc, tone: 'ok' as const },
  ];

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onKeyDown={(event) => { if (event.key === 'Escape') onComplete(); }}
    >
      <div className="zv-modal max-w-lg">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <img src={brandIcon} alt="" width={48} height={48} className="brand-icon shrink-0" />
            <div className="space-y-1">
              <h2 id="onboarding-title" className="text-xl font-bold text-ink">{o.title}</h2>
              <p className="text-sm leading-relaxed text-ink-3">{o.subtitle}</p>
            </div>
          </div>

          <ul className="zv-divider rounded-2xl border border-line bg-surface-2">
            {features.map(({ icon: Icon, title, desc, tone }) => (
              <li key={title} className="flex items-start gap-3.5 px-4 py-3.5">
                <span className="zv-tile h-9 w-9 shrink-0" data-tone={tone}>
                  <Icon size={17} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <p className="text-[13px] leading-relaxed text-ink-3">{desc}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="zv-well px-4 py-3 text-[13px] leading-relaxed text-ink-2">{o.privacy}</p>
        </div>

        <footer className="flex items-center justify-end border-t border-line bg-surface-2 px-6 py-4">
          <button type="button" ref={startButton} onClick={onComplete} className="zv-btn-primary zv-lg">
            {o.startBtn}
          </button>
        </footer>
      </div>
    </div>
  );
}
