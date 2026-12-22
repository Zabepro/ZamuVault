import { ArrowLeft, EyeOff, ScrollText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../client/api';
import { activityGroup, type ActivityGroup } from '../shared/activity';
import type { Dictionary } from '../shared/i18n';
import type { ActivityEntry, Language, ShiftHistoryEntry } from '../shared/types';
import { ActivityTimeline } from './ActivityTimeline';
import { EmptyState, SectionHeader, fill } from './ui';

interface ActivityRecordProps {
  dict: Dictionary;
  lang: Language;
  shiftId: string;
  /** Set for a finished shift. */
  past?: ShiftHistoryEntry;
  /** Changes when the running shift has a new event, so the record is read again. */
  revision: string;
  onShowCurrent?: () => void;
}

const PAGE = 12;
const GROUPS: ActivityGroup[] = ['files', 'apps', 'browsers', 'computer'];

/** The full record of one shift, with a filter. */
export function ActivityRecord({ dict, lang, shiftId, past, revision, onShowCurrent }: ActivityRecordProps) {
  const t = dict.records;
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);
  const [group, setGroup] = useState<ActivityGroup | 'all'>('all');
  const [visible, setVisible] = useState(PAGE);

  useEffect(() => {
    let live = true;
    api.getActivity(shiftId).then((value) => { if (live) setEntries(value); }).catch(() => { if (live) setEntries((old) => old ?? []); });
    return () => { live = false; };
  }, [shiftId, revision]);

  const shown = (entries ?? []).filter((entry) => group === 'all' || activityGroup(entry.kind) === group);
  const ended = past && new Intl.DateTimeFormat(lang === 'sw' ? 'sw-TZ' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(past.endedAt));

  return (
    <section id="activity-record" aria-labelledby="record-heading" className="zv-card scroll-mt-24 overflow-hidden">
      <div className="space-y-4 p-5 sm:p-6">
        <SectionHeader
          id="record-heading"
          icon={ScrollText}
          title={t.title}
          description={ended ? fill(t.pastDesc, { time: ended }) : t.desc}
          actions={onShowCurrent && (
            <button type="button" onClick={onShowCurrent} className="zv-btn zv-sm">
              <ArrowLeft size={15} aria-hidden="true" />
              {t.backToCurrent}
            </button>
          )}
        />
        {(entries?.length ?? 0) > 0 && (
          <div className="zv-seg max-w-full overflow-x-auto" role="group" aria-label={t.title}>
            {(['all', ...GROUPS] as const).map((id) => (
              <button key={id} type="button" aria-pressed={group === id} onClick={() => { setGroup(id); setVisible(PAGE); }}>
                {t[id]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-line">
        {entries !== null && shown.length === 0 ? (
          <EmptyState icon={ScrollText} title={past && entries.length === 0 ? t.noneForShift : t.empty} />
        ) : (
          <div className="px-5 py-4 sm:px-6"><ActivityTimeline dict={dict} lang={lang} entries={shown.slice(0, visible)} /></div>
        )}
        {shown.length > visible && (
          <div className="flex justify-center border-t border-line p-3">
            <button type="button" className="zv-btn zv-sm" onClick={() => setVisible((count) => count + PAGE)}>{t.showMore}</button>
          </div>
        )}
      </div>
      <p className="flex items-center gap-2 border-t border-line bg-surface-2 px-5 py-3 text-xs text-ink-3 sm:px-6">
        <EyeOff size={14} aria-hidden="true" className="shrink-0" />
        {t.privacy}
      </p>
    </section>
  );
}
