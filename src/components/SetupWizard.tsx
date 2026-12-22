import {
  AppWindow, ArrowLeft, ArrowRight, Check, FileText, Folder, Globe2, Lock, LockOpen, Monitor, MoonStar, Pencil, Power,
  ShieldCheck, Sun, SunMoon, TimerReset, type LucideIcon,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { errorText } from '../client/api';
import type { Dictionary } from '../shared/i18n';
import type { Language, ShiftSessionState, ThemeMode } from '../shared/types';
import { BrandMark } from './BrandMark';
import { PinInput } from './PinInput';
import { FOLDER_ICONS, fill } from './ui';

export interface SetupChoices {
  /** Ids of the folders to watch. */
  folders: string[];
  /** Minutes without use before the screen locks; 0 keeps auto-lock off. */
  lockMinutes: number;
  /** Empty when no PIN was chosen. */
  pin: string;
  startWithWindows: boolean;
}

interface SetupWizardProps {
  dict: Dictionary;
  lang: Language;
  version: string;
  state: ShiftSessionState;
  themeMode: ThemeMode;
  onChangeLang: (lang: Language) => void;
  onChangeTheme: (mode: ThemeMode) => void;
  /** Saves every answer at once; ZamuVault opens when it succeeds. */
  onFinish: (choices: SetupChoices) => Promise<void>;
}

const LANGUAGES: Array<{ id: Language; name: string; native: string }> = [
  { id: 'sw', name: 'Kiswahili', native: 'Tanzania · Kenya · Afrika Mashariki' },
  { id: 'en', name: 'English', native: 'International' },
];
const LOCK_MINUTES = [0, 5, 10, 15, 30];
const RECOMMENDED_MINUTES = 10;

/** In the order of `onboarding.stepLabels`. */
const STEPS = ['welcome', 'language', 'terms', 'folders', 'lock', 'pin', 'windows', 'review'] as const;
type StepId = typeof STEPS[number];
const LAST = STEPS.length - 1;

function Option({ icon: Icon, title, note, selected, disabled, kind, onSelect }: {
  icon: LucideIcon;
  title: ReactNode;
  note?: string;
  selected: boolean;
  disabled?: boolean;
  kind: 'radio' | 'checkbox';
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role={kind}
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className="zv-option"
      data-kind={kind}
      data-selected={selected ? '' : undefined}
    >
      <span className="zv-tile h-9 w-9 shrink-0" data-tone={selected ? 'accent' : 'neutral'}><Icon size={17} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        {note && <span className="block text-xs leading-relaxed text-ink-3">{note}</span>}
      </span>
      <span className="zv-option-check" aria-hidden="true">{selected && <Check size={13} strokeWidth={3} />}</span>
    </button>
  );
}

/**
 * First run: one question on each page, with Back and Continue. Answers are kept while moving between
 * the pages and are saved together at the end, so every one can still be corrected. ZamuVault opens
 * only after the last page.
 */
export function SetupWizard({
  dict, lang, version, state, themeMode, onChangeLang, onChangeTheme, onFinish,
}: SetupWizardProps) {
  const o = dict.onboarding;
  const p = dict.pin;
  const pinEnabled = state.ownerSecurity.pinEnabled;
  const startupOn = state.background.runAtStartup;
  const startupPossible = state.background.windowsStartupSupported;

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  /** Opened from the last page to correct one answer: Continue then goes straight back there. */
  const [correcting, setCorrecting] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const offered = state.watchedFolders.filter((folder) => folder.exists);
  const [folders, setFolders] = useState(() => offered.filter((folder) => folder.enabled).map((folder) => folder.id));
  const [lockMinutes, setLockMinutes] = useState(state.protection.enabled ? state.protection.idleTimeoutMinutes : 0);
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [startWithWindows, setStartWithWindows] = useState(startupOn);
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  // Desktop shortcut: offered only in the Store install, and only when it is not there already.
  const [shortcutOffered, setShortcutOffered] = useState(false);
  const [wantShortcut, setWantShortcut] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const id: StepId = STEPS[step];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    let active = true;
    void window.zamudeskDesktop?.getDesktopShortcut?.()
      .then((exists) => { if (active) setShortcutOffered(exists === false); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const go = (target: number, fromReview = false) => {
    setDirection(target > step ? 'forward' : 'back');
    setCorrecting(fromReview);
    setError(null);
    setStep(target);
  };

  const pinProblem = () => {
    if (id !== 'pin' || pinEnabled || (!pin && !confirm)) return null;
    if (!/^\d{4,8}$/.test(pin)) return dict.errors.pinFormat;
    return pin === confirm ? null : p.mismatch;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (finishing || (id === 'terms' && !agreed)) return;
    const problem = pinProblem();
    if (problem) return setError(problem);
    if (step < LAST) return go(correcting ? LAST : step + 1);

    setFinishing(true);
    setError(null);
    try {
      // The Desktop icon is optional and can be added later in Settings.
      if (shortcutOffered && wantShortcut) await window.zamudeskDesktop?.setDesktopShortcut?.(true).catch(() => null);
      await onFinish({ folders, lockMinutes, pin, startWithWindows });
    } catch (failure) {
      setError(errorText(failure, dict.errors));
      setFinishing(false);
    }
  };

  const titles: Record<StepId, [title: string, subtitle: string]> = {
    welcome: [o.title, o.subtitle],
    language: [o.languageTitle, o.languageDesc],
    terms: [o.termsTitle, o.termsDesc],
    folders: [o.foldersTitle, o.foldersDesc],
    lock: [o.lockTitle, o.lockDesc],
    pin: [o.pinTitle, o.pinDesc],
    windows: [o.windowsTitle, o.windowsDesc],
    review: [o.doneTitle, o.doneDesc],
  };
  const [title, subtitle] = titles[id];

  const themes: Array<{ id: ThemeMode; icon: LucideIcon; label: string }> = [
    { id: 'system', icon: SunMoon, label: dict.settings.themeSystem },
    { id: 'light', icon: Sun, label: dict.settings.themeLight },
    { id: 'dark', icon: MoonStar, label: dict.settings.themeDark },
  ];
  const lockLabel = (minutes: number) => (minutes === 0 ? o.lockOff : fill(o.lockAfter, { n: minutes }));
  const lockChoices = [...new Set([...LOCK_MINUTES, state.protection.enabled ? state.protection.idleTimeoutMinutes : 0])]
    .sort((a, b) => a - b);

  const pages: Record<StepId, () => ReactNode> = {
    welcome: () => (
      <>
        <ul className="zv-divider rounded-2xl border border-line bg-surface-2">
          {([
            [Folder, o.f1Title, o.f1Desc, 'accent'], [AppWindow, o.f2Title, o.f2Desc, 'neutral'],
            [TimerReset, o.f3Title, o.f3Desc, 'warn'], [ShieldCheck, o.f4Title, o.f4Desc, 'ok'],
          ] as const).map(([Icon, name, desc, tone]) => (
            <li key={name} className="flex items-start gap-3.5 px-4 py-3.5">
              <span className="zv-tile h-9 w-9 shrink-0" data-tone={tone}><Icon size={17} aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{name}</p>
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
    ),

    language: () => (
      <>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={o.languageTitle}>
          {LANGUAGES.map((option) => (
            <Option key={option.id} kind="radio" icon={Globe2} title={option.name} note={option.native} selected={option.id === lang} onSelect={() => onChangeLang(option.id)} />
          ))}
        </div>
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink">{o.themeQuestion}</p>
          <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label={o.themeQuestion}>
            {themes.map((theme) => (
              <Option key={theme.id} kind="radio" icon={theme.icon} title={theme.label} selected={theme.id === themeMode} onSelect={() => onChangeTheme(theme.id)} />
            ))}
          </div>
        </div>
      </>
    ),

    terms: () => (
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
    ),

    folders: () => (
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={o.foldersTitle}>
        {offered.map((folder) => {
          const selected = folders.includes(folder.id);
          return (
            <Option
              key={folder.id}
              kind="checkbox"
              icon={FOLDER_ICONS[folder.id] ?? Folder}
              title={folder.label}
              selected={selected}
              onSelect={() => setFolders(selected ? folders.filter((item) => item !== folder.id) : [...folders, folder.id])}
            />
          );
        })}
      </div>
    ),

    lock: () => (
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={o.lockTitle}>
        {lockChoices.map((minutes) => (
          <Option
            key={minutes}
            kind="radio"
            icon={minutes === 0 ? LockOpen : TimerReset}
            title={lockLabel(minutes)}
            note={minutes === 0 ? o.lockOffNote : minutes === RECOMMENDED_MINUTES ? o.recommended : undefined}
            selected={minutes === lockMinutes}
            onSelect={() => setLockMinutes(minutes)}
          />
        ))}
      </div>
    ),

    pin: () => pinEnabled ? (
      <p className="zv-well flex items-start gap-3 px-4 py-3.5 text-sm text-ink-2">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
        {o.pinAlreadySet}
      </p>
    ) : (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="setup-pin-new" className="text-xs font-semibold text-ink-2">{p.newLabel}</label>
          <PinInput id="setup-pin-new" label={p.newLabel} value={pin} onChange={(value) => { setPin(value); setError(null); }} showLabel={p.showPin} hideLabel={p.hidePin} invalid={Boolean(error)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="setup-pin-confirm" className="text-xs font-semibold text-ink-2">{p.confirmLabel}</label>
          <PinInput id="setup-pin-confirm" label={p.confirmLabel} value={confirm} onChange={(value) => { setConfirm(value); setError(null); }} showLabel={p.showPin} hideLabel={p.hidePin} invalid={Boolean(error)} describedBy={error ? 'setup-error' : undefined} />
        </div>
        <p className="text-xs leading-relaxed text-ink-3">{p.hint} {o.pinEmptyHint}</p>
      </div>
    ),

    windows: () => (
      <div className="space-y-3">
        <Option
          kind="checkbox"
          icon={Power}
          title={o.startupLabel}
          note={o.startupHint}
          selected={startWithWindows}
          disabled={startupOn || !startupPossible}
          onSelect={() => setStartWithWindows((on) => !on)}
        />
        {shortcutOffered && (
          <Option kind="checkbox" icon={Monitor} title={o.shortcutLabel} note={o.shortcutHint} selected={wantShortcut} onSelect={() => setWantShortcut((on) => !on)} />
        )}
      </div>
    ),

    review: () => {
      const chosen = offered.filter((folder) => folders.includes(folder.id)).map((folder) => folder.label);
      const themeName = themes.find((theme) => theme.id === themeMode)?.label ?? '';
      const rows: Array<[target: StepId, value: string, on: boolean]> = [
        ['language', `${LANGUAGES.find((item) => item.id === lang)?.name ?? lang} · ${themeName}`, true],
        ['terms', o.doneTermsValue, true],
        ['folders', chosen.length > 0 ? chosen.join(', ') : o.foldersNone, chosen.length > 0],
        ['lock', lockLabel(lockMinutes), lockMinutes > 0],
        ['pin', pinEnabled || pin ? o.donePinOn : o.donePinOff, Boolean(pinEnabled || pin)],
        ['windows', startWithWindows ? o.windowsOn : o.windowsOff, startWithWindows],
      ];
      return (
        <ul className="zv-divider rounded-2xl border border-line bg-surface-2">
          {rows.map(([target, value, on]) => {
            const label = o.stepLabels[STEPS.indexOf(target)];
            return (
              <li key={target} className="flex items-center gap-3 px-4 py-2">
                <span className="zv-tile h-7 w-7 shrink-0 rounded-full" data-tone={on ? 'ok' : 'neutral'}>
                  {on ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <span className="h-0.5 w-2.5 rounded bg-current" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-3">{label}</p>
                  <p className="text-sm font-medium text-ink">{value}</p>
                </div>
                <button type="button" disabled={finishing} onClick={() => go(STEPS.indexOf(target), true)} aria-label={`${o.changeBtn}: ${label}`} className="zv-btn-ghost zv-sm shrink-0">
                  <Pencil size={14} aria-hidden="true" />
                  {o.changeBtn}
                </button>
              </li>
            );
          })}
        </ul>
      );
    },
  };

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
              <li key={label} aria-current={index === step ? 'step' : undefined} className="zv-setup-step" data-state={index === step ? 'active' : index < step || correcting ? 'done' : 'pending'}>
                <span className="zv-setup-step-dot" aria-hidden="true">
                  {index !== step && (index < step || correcting) ? <Check size={12} strokeWidth={3} /> : index + 1}
                </span>
                {label}
              </li>
            ))}
          </ol>
        </aside>

        <form onSubmit={(event) => void submit(event)} noValidate className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-6 sm:p-8">
            <div key={id} className="zv-setup-page space-y-5" data-direction={direction}>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-accent-ink">{fill(o.stepOf, { step: step + 1, total: STEPS.length })}</p>
                <h1 id="setup-title" ref={heading} tabIndex={-1} className="text-xl font-bold text-ink outline-none sm:text-2xl">{title}</h1>
                <p className="text-sm leading-relaxed text-ink-3">{subtitle}</p>
              </div>
              {pages[id]()}
              {error && <p id="setup-error" role="alert" className="text-sm font-medium text-danger">{error}</p>}
            </div>
          </div>
          <footer className="flex items-center justify-between gap-2.5 border-t border-line bg-surface-2 px-6 py-4 sm:px-8">
            {step > 0 ? (
              <button type="button" className="zv-btn zv-lg" onClick={() => go(correcting ? LAST : step - 1)} disabled={finishing}>
                <ArrowLeft size={17} aria-hidden="true" />
                {o.backBtn}
              </button>
            ) : <span />}
            <button type="submit" className="zv-btn-primary zv-lg" disabled={finishing || (id === 'terms' && !agreed)}>
              {step === LAST ? o.startBtn : o.nextBtn}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
