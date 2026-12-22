import {
  AppWindow, Check, ClipboardCheck, FolderMinus, FolderPlus, Globe, KeyRound, LogIn, LogOut, Lock, LockOpen, Moon,
  PackageMinus, PackagePlus, Play, Power, PowerOff, ShieldAlert, ShieldCheck, Sun, Trash2, FilePlus2,
  type LucideIcon,
} from 'lucide-react';
import { describeActivity } from '../shared/activity';
import type { Dictionary } from '../shared/i18n';
import type { ActivityEntry, ActivityKind, Language } from '../shared/types';
import type { Tone } from './ui';

const LOOK: Record<ActivityKind, [LucideIcon, Tone]> = {
  shiftStarted: [Play, 'accent'],
  shiftEnded: [ClipboardCheck, 'accent'],
  vaultClosed: [PowerOff, 'warn'],
  vaultOpened: [Power, 'neutral'],
  fileFound: [FilePlus2, 'accent'],
  fileKept: [Check, 'ok'],
  fileRemoved: [Trash2, 'neutral'],
  appInstalled: [PackagePlus, 'warn'],
  appUninstalled: [PackageMinus, 'warn'],
  appReviewed: [AppWindow, 'ok'],
  settingChanged: [ShieldAlert, 'warn'],
  settingRestored: [ShieldCheck, 'ok'],
  settingReviewed: [ShieldCheck, 'neutral'],
  browserOpened: [Globe, 'neutral'],
  browserClosed: [Globe, 'neutral'],
  accountSignedIn: [LogIn, 'warn'],
  accountSignedOut: [LogOut, 'ok'],
  browserReviewed: [Check, 'ok'],
  screenLocked: [Lock, 'neutral'],
  screenUnlocked: [LockOpen, 'neutral'],
  computerSlept: [Moon, 'neutral'],
  computerWoke: [Sun, 'neutral'],
  folderOn: [FolderPlus, 'neutral'],
  folderOff: [FolderMinus, 'warn'],
  pinFailed: [KeyRound, 'danger'],
};

/** The record of a shift as a timeline, newest first. */
export function ActivityTimeline({ dict, lang, entries }: { dict: Dictionary; lang: Language; entries: ActivityEntry[] }) {
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-GB';
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const exact = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
  return (
    <ol className="zv-timeline">
      {entries.map((entry, index) => {
        const [Icon, tone] = LOOK[entry.kind];
        const text = describeActivity(entry, dict);
        return (
          <li key={`${entry.at}-${entry.kind}-${entries.length - index}`}>
            <time dateTime={entry.at} title={exact.format(new Date(entry.at))}>{time.format(new Date(entry.at))}</time>
            <span className="zv-tile" data-tone={tone}><Icon size={14} strokeWidth={2.1} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ink">{text.title}</p>
              {(text.subject || text.detail) && (
                <p className="truncate text-xs text-ink-3" title={[text.subject, text.detail].filter(Boolean).join(' · ')}>
                  {text.subject && <span className="text-ink-2">{text.subject}</span>}
                  {text.subject && text.detail && ' · '}
                  {text.detail}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
