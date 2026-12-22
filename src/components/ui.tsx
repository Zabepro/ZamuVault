import {
  Download,
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Film,
  Globe,
  Image,
  Monitor,
  Music,
  Package,
  type LucideIcon,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

// ── Text helpers ──

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

export type Tone = 'accent' | 'warn' | 'ok' | 'danger' | 'neutral';

// ── Controls ──

interface SwitchProps {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function Switch({ checked, label, onChange, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="zv-switch"
    />
  );
}

interface SectionHeaderProps {
  id?: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  tone?: Tone;
  actions?: ReactNode;
}

export function SectionHeader({ id, title, description, icon: Icon, tone = 'accent', actions }: SectionHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="zv-tile" data-tone={tone}>
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 space-y-0.5">
          <h2 id={id} className="text-[15px] font-semibold leading-snug text-ink">{title}</h2>
          {description && <p className="text-sm leading-relaxed text-ink-3">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export interface Stat {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: Tone;
  /** A few words next to the number. */
  note?: string;
}

/** The key numbers of a page in one row, in the same place on every page. */
export function StatStrip({ stats, label }: { stats: Stat[]; label: string }) {
  return (
    <dl aria-label={label} className="zv-stats">
      {stats.map(({ label: name, value, icon: Icon, tone = 'neutral', note }) => (
        <div key={name}>
          <span className="zv-tile" data-tone={tone}><Icon size={18} strokeWidth={1.9} aria-hidden="true" /></span>
          <div className="min-w-0">
            <dd>{value}{note && <span data-tone={tone}>{note}</span>}</dd>
            <dt>{name}</dt>
          </div>
        </div>
      ))}
    </dl>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  tone?: Tone;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, tone = 'neutral', action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <span className="zv-tile h-12 w-12 rounded-2xl" data-tone={tone}>
        <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
      </span>
      <div className="max-w-md space-y-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {description && <p className="text-sm leading-relaxed text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Icons of the standard Windows folders, by folder id. */
export const FOLDER_ICONS: Record<string, LucideIcon> = {
  'win-downloads': Download, 'win-desktop': Monitor, 'win-documents': FileText,
  'win-pictures': Image, 'win-videos': Film, 'win-music': Music,
};

// ── Real Windows icons ──

const iconRequests = new Map<string, Promise<string | null>>();

function cachedIcon(key: string, load: () => Promise<string | null>) {
  let request = iconRequests.get(key);
  if (!request) {
    request = load().catch(() => null);
    iconRequests.set(key, request);
  }
  return request;
}

function useAsyncIcon(key: string | null, load: () => Promise<string | null>) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setUrl(null);
    if (!key) return;
    void cachedIcon(key, load).then((value) => {
      if (live) setUrl(value);
    });
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
};

const OWN_ICON = new Set(['exe', 'lnk', 'ico', 'msi', 'msix', 'appx', 'msixbundle', 'appxbundle']);

function fallbackFileIcon(name: string): LucideIcon {
  const ext = extensionOf(name);
  if (['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'md'].includes(ext)) return FileText;
  if (['xls', 'xlsx', 'csv', 'ods'].includes(ext)) return FileSpreadsheet;
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'heic', 'tif', 'tiff'].includes(ext)) return FileImage;
  if (['mp4', 'mkv', 'avi', 'mov', 'wmv', 'webm'].includes(ext)) return FileVideo;
  if (['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg'].includes(ext)) return FileAudio;
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return FileArchive;
  if (OWN_ICON.has(ext)) return Package;
  if (['js', 'ts', 'py', 'html', 'css', 'json', 'xml', 'bat', 'ps1'].includes(ext)) return FileCode;
  return File;
}

interface FileTypeIconProps {
  name: string;
  path?: string;
  size?: number;
}

/** The icon Windows shows for this file type; a matching outline icon when Windows has none. */
export function FileTypeIcon({ name, path, size = 32 }: FileTypeIconProps) {
  const ext = extensionOf(name);
  const loader = window.zamudeskDesktop?.getFileIcon;
  const key = loader && path ? (OWN_ICON.has(ext) ? 'path:' + path.toLowerCase() : 'ext:' + ext) : null;
  const url = useAsyncIcon(key, () => (loader && path ? loader(path) : Promise.resolve(null)));
  if (url) {
    return <img src={url} width={size} height={size} alt="" className="shrink-0 object-contain" draggable={false} />;
  }
  const Icon = fallbackFileIcon(name);
  return (
    <span className="zv-tile" style={{ width: size + 4, height: size + 4 }} aria-hidden="true">
      <Icon size={Math.round(size * 0.55)} strokeWidth={1.7} />
    </span>
  );
}

export function BrowserIcon({ kind, size = 32 }: { kind: 'chrome' | 'edge'; size?: number }) {
  const loader = window.zamudeskDesktop?.getBrowserIcon;
  const url = useAsyncIcon(loader ? 'browser:' + kind : null, () => (loader ? loader(kind) : Promise.resolve(null)));
  if (url) {
    return <img src={url} width={size} height={size} alt="" className="shrink-0 object-contain" draggable={false} />;
  }
  return (
    <span className="zv-tile" data-tone="accent" style={{ width: size + 4, height: size + 4 }} aria-hidden="true">
      <Globe size={Math.round(size * 0.55)} strokeWidth={1.7} />
    </span>
  );
}
