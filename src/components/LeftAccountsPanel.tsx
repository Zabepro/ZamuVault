import { CircleCheck, ExternalLink, House, LoaderCircle, LogOut } from 'lucide-react';
import { useState } from 'react';
import type { BrowserProfileAction } from '../shared/browserSignOut';
import type { Dictionary } from '../shared/i18n';
import type { LeftAccounts } from '../shared/types';
import { BrowserIcon, fill } from './ui';

interface LeftAccountsPanelProps {
  dict: Dictionary;
  accounts: LeftAccounts[];
  pinEnabled: boolean;
  busy: boolean;
  /** Opens the browser in the profile of these accounts; resolves to whether it opened. */
  onOpen: (key: string, action: BrowserProfileAction) => Promise<boolean>;
  /** The owner says that the accounts belong to this computer. Asks for the PIN when one is set. */
  onKeep: (key: string) => void;
}

/**
 * Accounts that somebody signed in and did not sign out, with one button for all of them. ZamuVault
 * opens the official sign-out page of each profile and watches until the account is gone; the
 * browser does the signing out, so nothing else in the profile is touched.
 */
export function LeftAccountsPanel({ dict, accounts, pinEnabled, busy, onOpen, onKeep }: LeftAccountsPanelProps) {
  const t = dict.leftAccounts;
  const [opened, setOpened] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  const waiting = accounts.filter((account) => !opened.includes(account.key));
  const waitingCount = waiting.reduce((sum, account) => sum + account.count, 0);

  const signOut = async (targets: LeftAccounts[]) => {
    setWorking(true);
    setFailed(false);
    for (const { key } of targets) {
      if (await onOpen(key, 'web')) setOpened((current) => [...current, key]);
      else setFailed(true);
    }
    setWorking(false);
  };

  if (accounts.length === 0) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm font-medium text-ok">
        <CircleCheck size={17} aria-hidden="true" />
        {t.allGone}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {accounts.map((account) => {
          const started = opened.includes(account.key);
          const browser = account.browser === 'chrome' ? 'Chrome' : 'Edge';
          return (
            <li key={account.key} className="space-y-2.5 rounded-xl border border-line bg-surface-2 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <BrowserIcon kind={account.browser} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{account.browserLabel}</p>
                  <p className="text-xs break-words text-ink-3">
                    {account.identities.length > 0
                      ? account.identities.join(', ')
                      : account.count === 1 ? dict.browsers.accountsCountOne : fill(dict.browsers.accountsCount, { n: account.count })}
                  </p>
                </div>
                <button type="button" disabled={busy || working} onClick={() => onKeep(account.key)} title={t.keepHint} className="zv-btn-ghost zv-sm">
                  <House size={15} aria-hidden="true" />
                  {t.keep}
                </button>
              </div>
              {account.shared && !started && <p className="text-xs leading-relaxed text-warn">{t.shared}</p>}
              {started && (
                <div role="status" className="space-y-2 border-t border-line pt-2.5">
                  <p className="flex items-center gap-2 text-xs font-semibold text-ink-2">
                    <LoaderCircle size={14} className="zv-scan-spin shrink-0" aria-hidden="true" />
                    {t.checking}
                  </p>
                  <p className="text-xs leading-relaxed text-ink-3">{fill(account.browser === 'chrome' ? t.stillChrome : t.stillEdge, { browser })}</p>
                  <button type="button" disabled={busy || working} onClick={() => void onOpen(account.key, 'account').then((ok) => setFailed(!ok))} className="zv-btn zv-sm">
                    <ExternalLink size={14} aria-hidden="true" />
                    {fill(dict.browsers.accountOpen, { browser })}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {failed && <p role="alert" className="text-sm font-medium text-danger">{dict.errors.browserOpenFailed}</p>}
      {waiting.length > 0 && (
        <button type="button" disabled={busy || working} onClick={() => void signOut(waiting)} className="zv-btn-primary w-full justify-center">
          {working ? <LoaderCircle size={16} className="zv-scan-spin" aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}
          {waitingCount === 1 ? t.signOutOne : fill(t.signOutAll, { n: waitingCount })}
        </button>
      )}
      <p className="text-xs leading-relaxed text-ink-3">{pinEnabled ? t.keepPin : t.keepNoPin}</p>
    </div>
  );
}
