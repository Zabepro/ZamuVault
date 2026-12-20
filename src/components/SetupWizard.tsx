import { AppWindow, ArrowLeft, ArrowRight, Check, CircleCheck, FileText, Folder, Globe2, Lock, Monitor, ShieldCheck, TimerReset } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ApiError, errorText } from '../client/api';
import type { Dictionary } from '../shared/i18n';
import type { Language } from '../shared/types';
import { BrandMark } from './BrandMark';
import { PinInput } from './PinInput';
import { fill } from './ui';

interface SetupWizardProps {
  dict: Dictionary;
  lang: Language;
  version: string;
  pinEnabled: boolean;
  onChangeLang: (lang: Language) => void;
  onSetPin: (pin: string) => Promise<void>;
  onComplete: () => void;
}

const LANGUAGES: Array<{ id: Language; name: string; native: string }> = [
  { id: 'sw', name: 'Kiswahili', native: 'Tanzania · Kenya · Afrika Mashariki' },
  { id: 'en', name: 'English', native: 'International' },
];

/**
 * First run: welcome, language, terms of use, an optional owner PIN, then a short summary.
 * It replaces a classic installer wizard: the Microsoft Store installs ZamuVault, and this guide
 * makes the first start feel complete and deliberate.
 */
export function SetupWizard({ dict, lang, version, pinEnabled, onChangeLang, onSetPin, onComplete }: SetupWizardProps) {
  const o = dict.onboarding;
  const p = dict.pin;
  const [step, setStep] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [savingPin, setSavingPin] = useState(false);
  const [pinSaved, setPinSaved] = useState(pinEnabled);
  const heading = useRef<HTMLHeadingElement>(null);
  const total = o.stepLabels.length;
  // Desktop shortcut: offered only in the Store install, and only when it is not there already.
  const [shortcutOffered, setShortcutOffered] = useState(false);
  const [wantShortcut, setWantShortcut] = useState(true);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    let active = true;
    void window.zamudeskDesktop?.getDesktopShortcut?.()
      .then((exists) => { if (active) setShortcutOffered(exists === false); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const finish = async () => {
    setFinishing(true);
    try {
      if (shortcutOffered && wantShortcut) await window.zamudeskDesktop?.setDesktopShortcut?.(true);
    } catch {
      // The shortcut is optional; it can still be added later in Settings.
    } finally {
      onComplete();
    }
  };

  const next = () => setStep((current) => Math.min(total - 1, current + 1));
  const back = () => setStep((current) => Math.max(0, current - 1));

  const savePin = async (event: FormEvent) => {
    event.preventDefault();
    setPinError(null);
    if (!/^\d{4,8}$/.test(pin)) return setPinError(dict.errors.pinFormat);
    if (pin !== confirm) return setPinError(p.mismatch);
    setSavingPin(true);
    try {
      await onSetPin(pin);
      setPinSaved(true);
      setPin('');
      setConfirm('');
      next();
    } catch (error) {
      setPinError(error instanceof ApiError ? errorText(error, dict.errors) : dict.errors.generic);
    } finally {
      setSavingPin(false);
    }
  };

  const features = [
    { icon: Folder, title: o.f1Title, desc: o.f1Desc, tone: 'accent' },
    { icon: AppWindow, title: o.f2Title, desc: o.f2Desc, tone: 'neutral' },
    { icon: TimerReset, title: o.f3Title, desc: o.f3Desc, tone: 'warn' },
    { icon: ShieldCheck, title: o.f4Title, desc: o.f4Desc, tone: 'ok' },
  ];

  const title = [o.title, o.languageTitle, o.termsTitle, o.pinTitle, o.doneTitle][step];
  const subtitle = [o.subtitle, o.languageDesc, o.termsDesc, o.pinDesc, o.doneDesc][step];

  const content = (() => {
    if (step === 0) {
      return (
        <>
          <ul className="zv-divider rounded-2xl border border-line bg-surface-2">
            {features.map(({ icon: Icon, title: featureTitle, desc, tone }) => (
              <li key={featureTitle} className="flex items-start gap-3.5 px-4 py-3.5">
                <span className="zv-tile h-9 w-9 shrink-0" data-tone={tone}><Icon size={17} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{featureTitle}</p>
                  <p className="text-[13px] leading-relaxed text-ink-3">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="zv-well flex items-start gap-2.5 px-4 py-3 text-[13px] leading-relaxed text-ink-2">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
            {o.privacy}
          </p>
        </>
      );
    }

    if (step === 1) {
      return (
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={o.languageTitle}>
          {LANGUAGES.map((option) => {
            const selected = option.id === lang;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChangeLang(option.id)}
                className="zv-choice"
                data-selected={selected ? '' : undefined}
              >
                <span className="zv-tile h-10 w-10 shrink-0" data-tone={selected ? 'accent' : 'neutral'}>
                  <Globe2 size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-sm font-semibold text-ink">{option.name}</span>
                  <span className="block truncate text-xs text-ink-3">{option.native}</span>
                </span>
                <span className="zv-choice-check" aria-hidden="true">{selected && <Check size={13} strokeWidth={3} />}</span>
              </button>
            );
          })}
        </div>
      );
    }

    if (step === 2) {
      return (
        <>
          <div className="zv-terms" tabIndex={0} aria-label={o.termsTitle}>
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-ink-3 uppercase">
              <FileText size={14} aria-hidden="true" />
              ZamuVault · {version}
            </p>
            {o.termsSections.map((section) => (
              <section key={section.title} className="mb-3.5 last:mb-0">
                <h3 className="text-[13px] font-semibold text-ink">{section.title}</h3>
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">{section.body}</p>
              </section>
            ))}
          </div>
          <label className="zv-agree">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            <span>{o.termsAgree}</span>
          </label>
        </>
      );
    }

    if (step === 3) {
      if (pinSaved) {
        return (
          <p className="zv-well flex items-start gap-3 px-4 py-3.5 text-sm text-ink-2">
            <CircleCheck size={18} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
            {pinEnabled ? o.pinAlreadySet : p.savedMsg}
          </p>
        );
      }
      return (
        <form id="setup-pin-form" onSubmit={(event) => void savePin(event)} className="space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="setup-pin-new" className="text-xs font-semibold text-ink-2">{p.newLabel}</label>
            <PinInput id="setup-pin-new" label={p.newLabel} value={pin} onChange={setPin} showLabel={p.showPin} hideLabel={p.hidePin} disabled={savingPin} invalid={Boolean(pinError)} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="setup-pin-confirm" className="text-xs font-semibold text-ink-2">{p.confirmLabel}</label>
            <PinInput id="setup-pin-confirm" label={p.confirmLabel} value={confirm} onChange={setConfirm} showLabel={p.showPin} hideLabel={p.hidePin} disabled={savingPin} invalid={Boolean(pinError)} describedBy={pinError ? 'setup-pin-error' : undefined} />
          </div>
          <p className="text-xs text-ink-3">{p.hint} {p.lockoutNote}</p>
          {pinError && <p id="setup-pin-error" role="alert" className="text-sm font-medium text-danger">{pinError}</p>}
        </form>
      );
    }

    const summary = [
      { label: o.doneLanguage, value: LANGUAGES.find((item) => item.id === lang)?.name ?? lang, ok: true },
      { label: o.doneTerms, value: o.doneTermsValue, ok: true },
      { label: o.donePin, value: pinSaved ? o.donePinOn : o.donePinOff, ok: pinSaved },
    ];
    return (
      <>
        <ul className="zv-divider rounded-2xl border border-line bg-surface-2">
          {summary.map((item) => (
            <li key={item.label} className="flex items-center gap-3 px-4 py-3">
              <span className="zv-tile h-7 w-7 shrink-0 rounded-full" data-tone={item.ok ? 'ok' : 'neutral'}>
                {item.ok ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Lock size={13} aria-hidden="true" />}
              </span>
              <span className="text-sm font-medium text-ink">{item.label}</span>
              <span className="ml-auto text-right text-[13px] text-ink-3">{item.value}</span>
            </li>
          ))}
        </ul>
        {shortcutOffered && (
          <label className="zv-agree">
            <input type="checkbox" checked={wantShortcut} onChange={(event) => setWantShortcut(event.target.checked)} disabled={finishing} />
            <span className="flex items-start gap-2.5">
              <Monitor size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-ink">{o.shortcutLabel}</span>
                <span className="block text-xs text-ink-3">{o.shortcutHint}</span>
              </span>
            </span>
          </label>
        )}
      </>
    );
  })();

  const primary = (() => {
    if (step === 2) {
      return <button type="button" className="zv-btn-primary zv-lg" disabled={!agreed} onClick={next}>{o.nextBtn}<ArrowRight size={17} aria-hidden="true" /></button>;
    }
    if (step === 3 && !pinSaved) {
      return (
        <button type="submit" form="setup-pin-form" className="zv-btn-primary zv-lg" disabled={savingPin || pin.length < 4 || confirm.length < 4}>
          <Lock size={16} aria-hidden="true" />
          {o.pinSave}
        </button>
      );
    }
    if (step === total - 1) {
      return <button type="button" className="zv-btn-primary zv-lg" disabled={finishing} onClick={() => void finish()}>{o.startBtn}<ArrowRight size={17} aria-hidden="true" /></button>;
    }
    return <button type="button" className="zv-btn-primary zv-lg" onClick={next}>{o.nextBtn}<ArrowRight size={17} aria-hidden="true" /></button>;
  })();

  return (
    <div className="zv-setup">
      <div className="zv-setup-card" role="dialog" aria-modal="true" aria-labelledby="setup-title">
        <aside className="zv-setup-rail">
          <div className="flex items-center gap-3">
            <BrandMark size={40} />
            <div className="min-w-0">
              <p className="text-[15px] font-bold tracking-tight text-white">{dict.appName}</p>
              <p className="font-mono text-[11px] text-white/60">{version}</p>
            </div>
          </div>
          <ol className="mt-8 hidden space-y-1 sm:block">
            {o.stepLabels.map((label, index) => (
              <li key={label} className="zv-setup-step" data-state={index < step ? 'done' : index === step ? 'active' : 'pending'}>
                <span className="zv-setup-step-dot" aria-hidden="true">
                  {index < step ? <Check size={12} strokeWidth={3} /> : index + 1}
                </span>
                {label}
              </li>
            ))}
          </ol>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 sm:p-8">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-accent-ink">{fill(o.stepOf, { step: step + 1, total })}</p>
              <h1 id="setup-title" ref={heading} tabIndex={-1} className="text-xl font-bold text-ink outline-none sm:text-2xl">{title}</h1>
              <p className="text-sm leading-relaxed text-ink-3">{subtitle}</p>
            </div>
            {content}
          </div>
          <footer className="flex items-center gap-2.5 border-t border-line bg-surface-2 px-6 py-4 sm:px-8">
            {step > 0 && step < total - 1 && (
              <button type="button" className="zv-btn" onClick={back} disabled={savingPin}>
                <ArrowLeft size={16} aria-hidden="true" />
                {o.backBtn}
              </button>
            )}
            <div className="ml-auto flex items-center gap-2.5">
              {step === 3 && !pinSaved && (
                <button type="button" className="zv-btn-ghost" onClick={next} disabled={savingPin}>{o.pinSkip}</button>
              )}
              {primary}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
