import {
  Check, CircleCheck, ExternalLink, FileCog, Flame, Globe, LockKeyhole, MonitorSmartphone, Network, Power, Route, ShieldCheck,
  ShieldQuestion, UserCheck, type LucideIcon,
} from 'lucide-react';
import { settingChange, settingValue } from '../shared/activity';
import type { Dictionary } from '../shared/i18n';
import { changeEffect, settingLevel } from '../shared/systemSettings';
import type { SettingId, SystemSetting } from '../shared/types';
import { EmptyState, SectionHeader, fill, type Tone } from './ui';

const ICONS: Record<SettingId, LucideIcon> = {
  firewall: Flame, antivirus: ShieldCheck, tamper: LockKeyhole, uac: UserCheck, remoteDesktop: MonitorSmartphone, startup: Power,
  proxy: Route, dns: Network, hosts: FileCog, defaultBrowser: Globe,
};

const ROW: Record<Tone, string> = {
  danger: 'bg-danger-soft/60', warn: 'bg-warn-soft/60', ok: 'bg-ok-soft/60', accent: '', neutral: '',
};
const TEXT: Record<Tone, string> = {
  danger: 'text-danger', warn: 'text-warn', ok: 'text-ok', accent: 'text-ink-2', neutral: 'text-ink-2',
};

interface SafetySettingsProps {
  dict: Dictionary;
  settings: SystemSetting[];
  shiftActive: boolean;
  reviewTarget?: string;
  onReview: (ids: SettingId[]) => void;
  onOpen: (id: SettingId) => void;
  busy: boolean;
}

/** The Windows settings that keep a shared computer safe: how they are now, and what changed in this shift. */
export function SafetySettings({ dict, settings, shiftActive, reviewTarget, onReview, onOpen, busy }: SafetySettingsProps) {
  const t = dict.system;
  const risks = settings.filter((setting) => settingLevel(setting.id, setting) === 'risk').length;
  return (
    <section aria-labelledby="safety-heading" className="@container zv-card overflow-hidden">
      <div className="p-5 sm:p-6">
        <SectionHeader
          id="safety-heading"
          icon={ShieldCheck}
          title={t.title}
          description={t.desc}
          actions={settings.length > 0 && (
            <span className="zv-badge" data-tone={risks > 0 ? 'danger' : 'ok'}>
              {risks > 0 ? fill(t.riskSummary, { n: risks }) : t.allGood}
            </span>
          )}
        />
      </div>
      {settings.length === 0 ? (
        <div className="border-t border-line"><EmptyState icon={ShieldQuestion} title={shiftActive ? t.waiting : t.inactive} /></div>
      ) : (
        <ul className="zv-divider border-t border-line">
          {settings.map((setting) => {
            const Icon = ICONS[setting.id];
            const level = settingLevel(setting.id, setting);
            const change = settingChange(setting, dict);
            const pending = setting.change?.status === 'pending';
            const effect = changeEffect(setting);
            // Red: unsafe now. Green: a change for the better. Amber: a change to look at.
            const tone: Tone = level === 'risk' ? 'danger'
              : pending ? effect === 'better' ? 'ok' : 'warn'
              : level === 'ok' ? 'ok' : 'neutral';
            const target = reviewTarget === `setting-${setting.id}`;
            return (
              <li
                key={setting.id}
                id={`review-setting-${setting.id}`}
                tabIndex={target ? -1 : undefined}
                className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 sm:px-6 ${target ? 'review-highlight' : pending ? ROW[tone] : ''}`}
              >
                <span className="zv-tile h-9 w-9" data-tone={tone}>
                  <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="min-w-40 flex-1">
                  <p className="text-sm font-semibold text-ink">{t.names[setting.id]}</p>
                  {change ? (
                    <p className={`flex items-center gap-1 text-xs font-medium break-words ${pending ? TEXT[tone] : 'text-ink-3'}`}>
                      {!pending && <Check size={12} aria-hidden="true" className="shrink-0" />}
                      {change}{!pending && ` · ${t.reviewed}`}
                    </p>
                  ) : (
                    <p className="text-xs text-ink-3">{t.hints[setting.id]}</p>
                  )}
                </div>
                <span className="max-w-56 truncate text-[13px] font-medium text-ink-2" title={setting.items.join('\n')}>
                  {settingValue(setting.id, setting, dict)}
                </span>
                <span
                  className="zv-badge @2xl:min-w-28 @2xl:justify-center"
                  data-tone={tone === 'neutral' ? undefined : tone}
                >
                  {level === 'ok' && !pending && <CircleCheck size={12} aria-hidden="true" />}
                  {level === 'risk' ? t.levelRisk : pending ? t.changed : level === 'ok' ? t.levelOk : t.levelInfo}
                </span>
                <div className="flex items-center gap-1.5">
                  {pending && (
                    <button type="button" disabled={busy} onClick={() => onReview([setting.id])} className="zv-btn zv-sm">
                      <Check size={15} aria-hidden="true" />
                      {t.reviewBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpen(setting.id)}
                    className="zv-btn-ghost zv-sm zv-icon-btn"
                    title={t.openBtn}
                    aria-label={`${t.openBtn}: ${t.names[setting.id]}`}
                  >
                    <ExternalLink size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
