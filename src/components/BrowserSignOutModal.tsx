import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleCheck, Eraser, ExternalLink, LoaderCircle, LogOut, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { BrowserProfileAction } from '../shared/browserSignOut';
import type { Dictionary } from '../shared/i18n';
import type { BrowserAccountSummary } from '../shared/types';
import { BrowserIcon, fill } from './ui';

interface BrowserSignOutModalProps {
  dict: Dictionary;
  /** The accounts of one browser profile, as they were when the dialog opened. */
  accounts: BrowserAccountSummary[];
  /** The ones that still show in the profile; checked every few seconds. */
  remainingIds: string[];
  /** Opens the browser's own page in this profile; resolves to whether it opened. */
  onOpen: (action: BrowserProfileAction) => Promise<boolean>;
  onMarkReviewed: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

const LAST_STEP = 2;

/**
 * Signs a person out of one browser profile, one step at a time: the provider's sign-out page, the
 * account in the browser itself, and a check that it is gone. ZamuVault only opens the browser; it
 * never reads or deletes passwords, cookies or history.
 */
export function BrowserSignOutModal({ dict, accounts, remainingIds, onOpen, onMarkReviewed, onRefresh, onClose }: BrowserSignOutModalProps) {
  const t = dict.browsers;
  const [step, setStep] = useState(0);
  const [opened, setOpened] = useState<BrowserProfileAction[]>([]);
  const [pending, setPending] = useState<BrowserProfileAction | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const profile = accounts[0];
  const chrome = profile.browser === 'chrome';
  const browser = chrome ? 'Chrome' : 'Edge';
  const provider = chrome ? 'Google' : 'Microsoft';
  const signedOut = remainingIds.length === 0;

  useEffect(() => closeButton.current?.focus(), []);
  // The account is gone: nothing is left to do, whatever step this was.
  useEffect(() => {
    if (!signedOut) return;
    setMore(false);
    setStep(LAST_STEP);
  }, [signedOut]);

  const open = async (action: BrowserProfileAction) => {
    setPending(action);
    setFailed(false);
    const ok = await onOpen(action);
    setPending(null);
    if (ok) setOpened((current) => [...current, action]);
    else setFailed(true);
  };
  const goTo = (next: number) => {
    setFailed(false);
    setMore(false);
    setStep(next);
    if (next === LAST_STEP) onRefresh();
  };
  const openIcon = (action: BrowserProfileAction, icon: ReactNode) =>
    pending === action ? <LoaderCircle size={16} className="zv-scan-spin" aria-hidden="true" /> : icon;

  const steps = [t.stepWeb, t.stepBrowser, t.stepDone];

  /** Open first; once opened, moving on becomes the main button. */
  const stepButtons = (action: BrowserProfileAction, openLabel: string, nextLabel: string, icon: ReactNode) =>
    opened.includes(action) ? (
      <>
        <button type="button" disabled={pending !== null} onClick={() => void open(action)} className="zv-btn">
          {openIcon(action, <ExternalLink size={15} aria-hidden="true" />)}
          {t.openAgain}
        </button>
        <button type="button" onClick={() => goTo(step + 1)} className="zv-btn-primary">
          {nextLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </>
    ) : (
      <button type="button" disabled={pending !== null} onClick={() => void open(action)} className="zv-btn-primary">
        {openIcon(action, icon)}
        {openLabel}
      </button>
    );

  return (
    <div
      className="zv-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signout-title"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="zv-modal max-w-lg overflow-hidden!">
        <header className="flex items-center gap-3.5 px-6 pt-5 pb-4">
          <BrowserIcon kind={profile.browser} size={38} />
          <div className="min-w-0 flex-1">
            <h2 id="signout-title" className="text-lg leading-tight font-bold text-ink">{fill(t.signOutTitle, { browser })}</h2>
            <p className="truncate text-sm text-ink-3">
              {profile.profileName} · {accounts.length === 1 ? t.accountsCountOne : fill(t.accountsCount, { n: accounts.length })}
            </p>
          </div>
          <button type="button" ref={closeButton} onClick={onClose} aria-label={t.closeBtn} className="zv-btn-ghost zv-sm zv-icon-btn self-start">
            <X size={17} aria-hidden="true" />
          </button>
        </header>

        <ol className="zv-steps" aria-label={fill(t.signOutTitle, { browser })}>
          {steps.map((label, index) => {
            const complete = index < step || (index === LAST_STEP && signedOut);
            return (
              <li key={label} data-state={complete ? 'complete' : index === step ? 'current' : undefined} aria-current={index === step ? 'step' : undefined}>
                <span>{complete ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : index + 1}</span>
                {label}
              </li>
            );
          })}
        </ol>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {step === 0 && (
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-ink">{fill(t.webTitle, { provider })}</h3>
              <p className="text-sm leading-relaxed text-ink-2">
                {fill(t.webDesc, { provider, services: chrome ? 'Gmail, YouTube, Drive' : 'Outlook, OneDrive, Bing' })}
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-ink">{fill(t.accountTitle, { browser })}</h3>
              <ol className="space-y-2.5">
                {[fill(t.accountSteps1, { browser }), t.accountSteps2, chrome ? t.accountSteps3Chrome : t.accountSteps3Edge].map((text, index) => (
                  <li key={text} className="flex items-start gap-3 text-sm leading-relaxed text-ink-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft font-mono text-xs font-semibold text-accent-ink">{index + 1}</span>
                    {text}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {step === LAST_STEP && (
            <div role="status" className="flex flex-col items-center gap-2.5 py-2 text-center">
              <span className="zv-tile h-14 w-14 rounded-2xl" data-tone={signedOut ? 'ok' : 'warn'}>
                {signedOut ? <CircleCheck size={28} aria-hidden="true" /> : <TriangleAlert size={26} aria-hidden="true" />}
              </span>
              <h3 className="text-base font-bold text-ink">{signedOut ? t.doneTitle : t.stillTitle}</h3>
              <p className="max-w-sm text-sm leading-relaxed text-ink-2">{signedOut ? t.doneDesc : fill(t.stillDesc, { browser })}</p>
            </div>
          )}

          <ul className="flex flex-wrap gap-2">
            {accounts.map((account) => {
              const gone = !remainingIds.includes(account.id);
              return (
                <li key={account.id} className="zv-badge font-mono" data-tone={gone ? 'ok' : undefined}>
                  {gone && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                  <span className={gone ? 'line-through' : undefined}>{account.maskedIdentity || account.profileName}</span>
                </li>
              );
            })}
          </ul>

          {failed && <p role="alert" className="text-sm font-medium text-danger">{dict.errors.browserOpenFailed}</p>}

          <div className="border-t border-line pt-3">
            <button type="button" aria-expanded={more} onClick={() => setMore((current) => !current)} className="flex w-full items-center justify-between text-sm font-semibold text-ink-3 hover:text-ink">
              {t.moreOptions}
              <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${more ? 'rotate-180' : ''}`} />
            </button>
            {more && (
              <div className="mt-3 space-y-3.5">
                <div className="flex items-start gap-3">
                  <Eraser size={17} className="mt-0.5 shrink-0 text-ink-3" aria-hidden="true" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-ink">{t.actionClearTitle}</p>
                    <p className="text-xs leading-relaxed text-ink-3">{t.actionClearDesc}</p>
                  </div>
                  <button type="button" disabled={pending !== null} onClick={() => void open('clear')} className="zv-btn zv-sm shrink-0">
                    {openIcon('clear', <ExternalLink size={14} aria-hidden="true" />)}
                    {t.openBtn}
                  </button>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck size={17} className="mt-0.5 shrink-0 text-ink-3" aria-hidden="true" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-ink">{t.guestTipTitle}</p>
                    <p className="text-xs leading-relaxed text-ink-3">{t.guestTipDesc}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="flex flex-wrap items-center gap-2.5 border-t border-line bg-surface-2 px-6 py-4">
          {step > 0 && !signedOut && (
            <button type="button" onClick={() => goTo(step - 1)} className="zv-btn-ghost">
              <ArrowLeft size={16} aria-hidden="true" />
              {t.back}
            </button>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            {step === 0 && stepButtons('web', t.webOpen, t.webNext, <LogOut size={16} aria-hidden="true" />)}
            {step === 1 && stepButtons('account', fill(t.accountOpen, { browser }), t.accountNext, <ExternalLink size={16} aria-hidden="true" />)}
            {step === LAST_STEP && (
              <button type="button" onClick={signedOut ? onClose : onMarkReviewed} className={signedOut ? 'zv-btn-primary' : 'zv-btn'}>
                <Check size={16} aria-hidden="true" />
                {signedOut ? t.finish : t.markAnyway}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
