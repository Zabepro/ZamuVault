import {
  Check,
  ChevronDown,
  CircleCheck,
  FolderSearch,
  FolderX,
  Inbox,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { formatBytes, formatRelativeTime } from '../shared/format';
import type { Dictionary } from '../shared/i18n';
import type { DetectedFile, FileReviewStatus, Language, WatchedFolder } from '../shared/types';
import { EmptyState, FileTypeIcon } from './ui';

interface FileReviewTableProps {
  dict: Dictionary;
  lang: Language;
  files: DetectedFile[];
  reviewTarget?: string;
  shiftActive: boolean;
  watchedFolders: WatchedFolder[];
  onEnableDownloads?: () => void;
  onKeep: (id: string) => void;
  onKeepBatch: (ids: string[]) => void;
  onTrustFile: (file: DetectedFile) => void;
  onRequestDelete: (files: DetectedFile[]) => void;
  onScanNow: () => void;
  busy: boolean;
}

type Filter = 'all' | FileReviewStatus;

export function FileReviewTable({
  dict,
  lang,
  files,
  reviewTarget,
  shiftActive,
  watchedFolders,
  onEnableDownloads,
  onKeep,
  onKeepBatch,
  onTrustFile,
  onRequestDelete,
  onScanNow,
  busy,
}: FileReviewTableProps) {
  const [filter, setFilter] = useState<Filter>(() =>
    reviewTarget || !files.some((file) => file.status === 'pending') ? 'all' : 'pending'
  );
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | undefined>(reviewTarget);

  const t = dict.files;
  const locale = lang === 'sw' ? 'sw-TZ' : 'en-US';
  const exactTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
  const watching = watchedFolders.filter((folder) => folder.enabled && folder.exists);

  const counts = useMemo(() => {
    const result = { all: files.length, pending: 0, kept: 0, deleted: 0 };
    for (const file of files) result[file.status] += 1;
    return result;
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((file) => {
      if (filter !== 'all' && file.status !== filter) return false;
      return !q || file.name.toLowerCase().includes(q) || file.path.toLowerCase().includes(q);
    });
  }, [files, filter, query]);

  const selectableFiles = filteredFiles.filter((file) => file.status !== 'deleted');
  const selectedFiles = selectableFiles.filter((file) => selectedIds.has(file.id));
  const allChecked = selectableFiles.length > 0 && selectableFiles.every((file) => selectedIds.has(file.id));

  const toggleOne = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const tabs: Array<{ id: Filter; label: string }> = [
    { id: 'pending', label: t.filterPending },
    { id: 'kept', label: t.filterKept },
    { id: 'deleted', label: t.filterDeleted },
    { id: 'all', label: t.filterAll },
  ];

  const statusBadge = (status: FileReviewStatus) =>
    status === 'pending' ? (
      <span className="zv-badge" data-tone="warn">{t.statusPending}</span>
    ) : status === 'kept' ? (
      <span className="zv-badge" data-tone="ok"><Check size={12} aria-hidden="true" />{t.statusKept}</span>
    ) : (
      <span className="zv-badge"><Trash2 size={12} aria-hidden="true" />{t.statusDeleted}</span>
    );

  const emptyState = () => {
    if (files.length === 0) {
      if (!shiftActive) {
        return <EmptyState icon={PlayCircle} title={dict.ui.inactiveTitle} description={t.inactiveDesc} />;
      }
      if (watching.length === 0) {
        return (
          <EmptyState
            icon={FolderX}
            tone="warn"
            title={dict.ui.noWatchedTitle}
            description={t.noWatchedFoldersDesc}
            action={onEnableDownloads && (
              <button type="button" disabled={busy} onClick={onEnableDownloads} className="zv-btn-primary zv-sm">
                <FolderSearch size={15} aria-hidden="true" />
                {t.enableDownloads}
              </button>
            )}
          />
        );
      }
      return <EmptyState icon={Inbox} title={t.emptyTitle} description={t.emptyDesc} />;
    }
    if (filter === 'pending' && !query) {
      return <EmptyState icon={CircleCheck} tone="ok" title={dict.ui.allReviewedTitle} description={t.emptyDesc} />;
    }
    return <EmptyState icon={Search} title={t.emptyFilteredDesc} />;
  };

  return (
    <section aria-label={t.title} className="@container zv-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="zv-seg max-w-full overflow-x-auto" role="tablist" aria-label={t.colStatus}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => {
                setFilter(tab.id);
                setSelectedIds(new Set());
              }}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 font-mono text-[11px] tabular-nums ${
                  tab.id === 'pending' && counts.pending > 0 ? 'bg-warn-soft text-warn' : 'bg-sunken text-ink-3'
                }`}
              >
                {counts[tab.id]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 @2xl:w-auto">
          <div className="relative min-w-48 flex-1 @2xl:w-64 @2xl:flex-none">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
            <label htmlFor="file-search-input" className="sr-only">{t.searchPlaceholder}</label>
            <input
              id="file-search-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.searchPlaceholder}
              className="zv-input pl-9"
            />
          </div>
          <button type="button" disabled={busy || !shiftActive} onClick={onScanNow} className="zv-btn">
            <RefreshCw size={16} aria-hidden="true" />
            {t.actionScanNow}
          </button>
        </div>
      </div>

      {/* Watched folders */}
      <div className="flex flex-wrap items-center gap-2 border-y border-line bg-surface-2 px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-ink-2">
          <FolderSearch size={14} aria-hidden="true" />
          {dict.ui.watching}:
        </span>
        {watching.length > 0 ? (
          watching.map((folder) => (
            <span key={folder.id} className="zv-badge bg-surface" title={folder.path}>{folder.label}</span>
          ))
        ) : (
          <span className="text-warn">{dict.overview.chipNoFolders}</span>
        )}
        {onEnableDownloads && watching.length > 0 && (
          <button type="button" disabled={busy} onClick={onEnableDownloads} className="zv-btn-ghost zv-sm ml-auto">
            {t.enableDownloads}
          </button>
        )}
      </div>

      {/* Selection bar */}
      {selectedFiles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-accent-soft px-4 py-2.5" role="region" aria-live="polite">
          <span className="mr-2 text-sm font-semibold text-accent-ink">
            <span className="font-mono tabular-nums">{selectedFiles.length}</span> {t.selectedCount}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onKeepBatch(selectedFiles.map((file) => file.id));
              setSelectedIds(new Set());
            }}
            className="zv-btn zv-sm"
          >
            <Check size={15} aria-hidden="true" />
            {t.actionKeepSelected}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onRequestDelete(selectedFiles);
              setSelectedIds(new Set());
            }}
            className="zv-btn zv-sm zv-text-danger"
          >
            <Trash2 size={15} aria-hidden="true" />
            {t.actionDeleteSelected}
          </button>
          <button type="button" onClick={() => setSelectedIds(new Set())} className="zv-btn-ghost zv-sm ml-auto">
            <X size={15} aria-hidden="true" />
            {dict.ui.clearSelection}
          </button>
        </div>
      )}

      {filteredFiles.length === 0 ? (
        emptyState()
      ) : (
        <div className="overflow-x-auto">
          <table className="zv-table">
            <thead>
              <tr>
                <th className="w-10 pr-0">
                  <input
                    type="checkbox"
                    aria-label={t.selectAllLabel}
                    checked={allChecked}
                    disabled={selectableFiles.length === 0}
                    onChange={() =>
                      setSelectedIds(allChecked ? new Set() : new Set(selectableFiles.map((file) => file.id)))
                    }
                  />
                </th>
                <th>{t.colName}</th>
                <th className="hidden @3xl:table-cell">{t.colSize}</th>
                <th className="hidden @2xl:table-cell">{t.colDetectedAt}</th>
                <th>{t.colStatus}</th>
                <th className="text-right">{t.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredFiles.map((file) => {
                const expanded = expandedId === file.id;
                const selectable = file.status !== 'deleted';
                return (
                  <Fragment key={file.id}>
                    <tr
                      id={'review-' + file.id}
                      tabIndex={reviewTarget === file.id ? -1 : undefined}
                      data-selected={selectedIds.has(file.id) || undefined}
                      className={reviewTarget === file.id ? 'review-highlight' : undefined}
                    >
                      <td className="pr-0">
                        {selectable && (
                          <input
                            type="checkbox"
                            aria-label={file.name}
                            checked={selectedIds.has(file.id)}
                            onChange={() => toggleOne(file.id)}
                          />
                        )}
                      </td>
                      <td className="w-full max-w-0 min-w-56">
                        <div className="flex items-center gap-3">
                          <FileTypeIcon name={file.name} path={file.path} size={30} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink" title={file.name}>{file.name}</p>
                            <p className="truncate text-xs text-ink-3" title={file.path}>{file.folderLabel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden font-mono text-xs whitespace-nowrap text-ink-2 tabular-nums @3xl:table-cell">
                        {formatBytes(file.sizeBytes)}
                      </td>
                      <td className="hidden text-xs whitespace-nowrap text-ink-2 @2xl:table-cell" title={exactTime.format(new Date(file.detectedAt))}>
                        {formatRelativeTime(file.detectedAt, locale)}
                      </td>
                      <td>{statusBadge(file.status)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          {file.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onKeep(file.id)}
                              aria-label={`${t.actionKeep} ${file.name}`}
                              className="zv-btn zv-sm"
                            >
                              <Check size={15} aria-hidden="true" />
                              <span className="hidden @4xl:inline">{t.actionKeep}</span>
                            </button>
                          )}
                          {selectable && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onRequestDelete([file])}
                              aria-label={`${t.actionDelete} ${file.name}`}
                              className="zv-btn zv-sm zv-text-danger"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                              <span className="hidden @4xl:inline">{t.actionDelete}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? undefined : file.id)}
                            aria-expanded={expanded}
                            aria-label={`${dict.ui.moreActions} ${file.name}`}
                            title={t.detailsLabel}
                            className="zv-btn-ghost zv-sm zv-icon-btn"
                          >
                            <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expanded && (
                      <tr className="bg-surface-2 hover:bg-surface-2">
                        <td />
                        <td colSpan={5} className="pt-0">
                          <div className="flex flex-wrap items-end justify-between gap-3 pb-1">
                            <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-[auto_1fr]">
                              <dt className="font-semibold text-ink-3">{dict.ui.pathLabel}</dt>
                              <dd className="font-mono break-all text-ink-2">{file.path}</dd>
                              <dt className="font-semibold text-ink-3">{t.colSize}</dt>
                              <dd className="font-mono text-ink-2">{formatBytes(file.sizeBytes)}</dd>
                              <dt className="font-semibold text-ink-3">{t.colDetectedAt}</dt>
                              <dd className="text-ink-2">{exactTime.format(new Date(file.detectedAt))}</dd>
                            </dl>
                            {selectable && (
                              <button type="button" disabled={busy} onClick={() => onTrustFile(file)} className="zv-btn zv-sm">
                                <ShieldCheck size={15} aria-hidden="true" />
                                {t.actionTrust}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
