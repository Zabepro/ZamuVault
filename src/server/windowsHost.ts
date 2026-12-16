import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import crypto from 'node:crypto';
import { mkdirSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type {
  AppInstallType, BrowserAccountSummary, BrowserKind, BrowserMonitorState,
} from '../shared/types';
import { isPathInsideRoots, isForbiddenSensitiveBrowserArtifact, sanitizeBrowserPreferences } from './privacyGuard';

const exec = promisify(execFile);
const sys = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');
const powershell = path.join(sys, 'WindowsPowerShell', 'v1.0', 'powershell.exe');

async function runPowerShell(script: string, timeout = 10000) {
  return exec(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], {
    windowsHide: true, timeout, maxBuffer: 8 * 1024 * 1024, encoding: 'utf8',
  });
}

export async function resolveWindowsDownloads(electronPath: string): Promise<string> {
  const homeDownloads = path.join(os.homedir(), 'Downloads');
  const { stdout: registered = '' } = await runPowerShell(`
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$key = Get-Item -LiteralPath 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders' -ErrorAction SilentlyContinue
if ($key) { $key.GetValue('{374DE290-123F-4565-9164-39C4925E467B}', '') }
`, 3000).catch(() => ({ stdout: '' }));
  const candidates = [registered.trim(), electronPath, homeDownloads].filter(dir =>
    path.isAbsolute(dir) && path.parse(dir).root !== dir && !dir.startsWith('\\\\'));
  return candidates.find(dir => {
    try { return statSync(dir).isDirectory(); } catch { return false; }
  }) ?? candidates[0] ?? homeDownloads;
}

/*
 * Locking calls LockWorkStation through rundll32, which starts in milliseconds. (Compiling a
 * PowerShell helper first took several seconds and could time out on a busy computer, so the idle
 * lock came late or not at all.) Windows reports the lock through the lock-screen event.
 */
export async function triggerWindowsLock(): Promise<{ executed: boolean; detail: string }> {
  if (process.platform !== 'win32') return { executed: false, detail: 'Windows locking is unavailable here.' };
  try {
    await exec(path.join(sys, 'rundll32.exe'), ['user32.dll,LockWorkStation'], { windowsHide: true, timeout: 10000 });
    return { executed: true, detail: 'Windows accepted the lock request.' };
  } catch {
    return { executed: false, detail: 'Windows could not lock this session.' };
  }
}

const browserInfo = {
  chrome: { name: 'Google Chrome', process: 'chrome', folders: ['Google', 'Chrome'] },
  edge: { name: 'Microsoft Edge', process: 'msedge', folders: ['Microsoft', 'Edge'] },
} as const;

const localAppDataPaths = [...new Set(
  [process.env.LOCALAPPDATA, path.join(os.homedir(), 'AppData', 'Local')]
    .filter((base): base is string => !!base)
)];

async function browserStatus(browser: BrowserKind, running: boolean) {
  const info = browserInfo[browser];
  const profileRoots = await Promise.all(localAppDataPaths.map(async base => {
    const candidate = path.join(base, ...info.folders, 'User Data');
    const resolved = await fs.realpath(candidate).catch(() => null);
    return resolved && path.relative(candidate, resolved) === '' ? resolved : null;
  }));
  const root = profileRoots.find((folder): folder is string => folder !== null);
  const expectedExecutable = info.process + '.exe';
  const installed = !!root || running || (await Promise.all(
    [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], ...localAppDataPaths]
      .filter((base): base is string => !!base)
      .map(base => fs.access(path.join(base, ...info.folders, 'Application', expectedExecutable))
        .then(() => true, () => false))
  )).some(Boolean);
  const sessions: BrowserAccountSummary[] = [];
  if (root) {
    const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
    const profiles = entries.filter(entry => entry.isDirectory() && /^(Default|Profile \d+)$/.test(entry.name));
    for (const profile of profiles) {
      const prefs = path.join(root, profile.name, 'Preferences');
      try {
        const real = await fs.realpath(prefs);
        const stat = await fs.lstat(prefs);
        if (path.relative(prefs, real) !== '' || !isPathInsideRoots(real, [root]) ||
            isForbiddenSensitiveBrowserArtifact(real) || !stat.isFile() || stat.size > 16 * 1024 * 1024) continue;
        const safe = sanitizeBrowserPreferences(JSON.parse(await fs.readFile(real, 'utf8')), browser);
        const now = new Date().toISOString();
        for (const account of safe.accounts) {
          sessions.push({
            id: `${browser}:${profile.name}:${account.maskedIdentity}`, browser, browserLabel: info.name,
            profileFolder: profile.name, profileName: account.profileName, maskedIdentity: account.maskedIdentity,
            syncActive: account.syncActive, verificationSource: 'browser-preferences', detectedAt: now, status: 'detected',
          });
        }
      } catch {
        // An unavailable profile contributes no account data.
      }
    }
  }
  return {
    status: { installed, running, activeProfilesCount: running ? new Set(sessions.map(s => s.profileFolder)).size : 0 },
    sessions,
  };
}

/*
 * The Windows helper: one PowerShell process that stays open while ZamuVault needs it and answers
 * one line per request. It replaces a new PowerShell process every few seconds, which kept a busy
 * computer busier (a full app scan took 3 CPU seconds and 7-30 s on a loaded PC).
 *
 * Browser windows. A browser counts as open only when one of its real browser windows is on screen.
 * Chrome and Edge also run without browser windows: installed web apps (for example TikTok or YouTube
 * opened from the Start menu) run inside msedge.exe / chrome.exe, and Startup boost or background apps
 * keep the process alive with hidden windows. Each web app window carries its own AppUserModelID
 * ("…_crx_…" for web apps, "Family!App" for Store-installed ones), while a browser window carries the
 * browser's ID ("MSEdge", "Chrome…"). The helper lists visible, uncloaked, unowned Chromium top-level
 * windows with a title, and skips web app windows. Window titles are never read out.
 *
 * Installed apps. Desktop programs are read straight from the Uninstall registry keys (milliseconds),
 * leaving out the entries Windows hides from its own Apps list (system components and updates).
 * Store apps come from Get-AppxPackage, which is slow, so it runs only when the per-user Packages
 * folder changes, and at least every two minutes.
 *
 * The compiled helper is kept as a DLL in %LOCALAPPDATA%\ZamuVault\helper, named after a hash of its
 * source, so later starts skip the C# compile. The helper quits after two idle minutes.
 */
const HELPER_SOURCE = String.raw`
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32;

public static class ZvHelper {
  delegate bool EnumProc(IntPtr hwnd, IntPtr lParam);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb, IntPtr lParam);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr hwnd, uint cmd);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr hwnd, int index);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr hwnd);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd, StringBuilder name, int max);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd, uint msg, IntPtr w, IntPtr l);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);
  [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref PropVariant value);

  [StructLayout(LayoutKind.Sequential)] struct PropertyKey { public Guid fmtid; public uint pid; }
  [StructLayout(LayoutKind.Sequential)] struct PropVariant { public ushort vt; ushort r1, r2, r3; public IntPtr p; IntPtr p2; }

  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IPropertyStore {
    int GetCount(out uint count);
    int GetAt(uint index, out PropertyKey key);
    int GetValue(ref PropertyKey key, out PropVariant value);
    int SetValue(ref PropertyKey key, ref PropVariant value);
    int Commit();
  }

  static string WindowAppId(IntPtr hwnd) {
    Guid iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
    IPropertyStore store;
    if (SHGetPropertyStoreForWindow(hwnd, ref iid, out store) != 0 || store == null) return "";
    try {
      PropertyKey key = new PropertyKey { fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = 5 };
      PropVariant value;
      if (store.GetValue(ref key, out value) != 0) return "";
      string id = value.vt == 31 ? Marshal.PtrToStringUni(value.p) : "";
      PropVariantClear(ref value);
      return id ?? "";
    } finally { Marshal.ReleaseComObject(store); }
  }

  static bool IsWebApp(string appId) {
    return appId.IndexOf("_crx_", StringComparison.OrdinalIgnoreCase) >= 0 || appId.IndexOf('!') >= 0;
  }

  // Real browser windows of chrome.exe / msedge.exe in this session, as "name|hwnd".
  public static List<string> BrowserWindows(int session) {
    var rows = new List<string>();
    EnumWindows((hwnd, l) => {
      if (!IsWindowVisible(hwnd) || GetWindow(hwnd, 4) != IntPtr.Zero) return true;  // GW_OWNER
      if ((GetWindowLong(hwnd, -20) & 0x80) != 0) return true;                        // WS_EX_TOOLWINDOW
      int cloaked;
      if (DwmGetWindowAttribute(hwnd, 14, out cloaked, 4) == 0 && (cloaked & 1) != 0) return true; // hidden by the app
      if (GetWindowTextLength(hwnd) == 0) return true;
      var cls = new StringBuilder(64);
      GetClassName(hwnd, cls, 64);
      if (cls.ToString() != "Chrome_WidgetWin_1") return true;
      uint pid; GetWindowThreadProcessId(hwnd, out pid);
      string name;
      try {
        var process = Process.GetProcessById((int)pid);
        if (process.SessionId != session) return true;
        name = process.ProcessName.ToLowerInvariant();
      } catch { return true; }
      if (name != "chrome" && name != "msedge") return true;
      if (IsWebApp(WindowAppId(hwnd))) return true;
      rows.Add(name + "|" + hwnd.ToInt64());
      return true;
    }, IntPtr.Zero);
    return rows;
  }

  public static void Close(long hwnd) { PostMessage(new IntPtr(hwnd), 0x0010, IntPtr.Zero, IntPtr.Zero); } // WM_CLOSE

  static string Json(string value) {
    if (value == null) return "\"\"";
    var text = new StringBuilder("\"");
    foreach (char c in value) {
      if (c == '"') text.Append("\\\"");
      else if (c == '\\') text.Append("\\\\");
      else if (c < ' ') text.Append("\\u").Append(((int)c).ToString("x4"));
      else text.Append(c);
    }
    return text.Append('"').ToString();
  }

  static bool IsOne(object value) { return value is int && (int)value == 1; }

  static void AddUninstallEntries(StringBuilder rows, RegistryKey hive, string hiveName, string keyPath) {
    using (var root = hive.OpenSubKey(keyPath)) {
      if (root == null) return;
      foreach (var name in root.GetSubKeyNames()) {
        try {
          using (var key = root.OpenSubKey(name)) {
            if (key == null) continue;
            var display = key.GetValue("DisplayName") as string;
            if (String.IsNullOrWhiteSpace(display)) continue;
            // Windows leaves these out of its Apps list: parts of other programs and updates.
            if (IsOne(key.GetValue("SystemComponent")) || key.GetValue("ParentKeyName") != null) continue;
            if (rows.Length > 1) rows.Append(',');
            rows.Append("{\"Key\":").Append(Json(hiveName + "\\" + keyPath + "\\" + name))
              .Append(",\"Name\":").Append(Json(display.Trim()))
              .Append(",\"Location\":").Append(Json(key.GetValue("InstallLocation") as string))
              .Append(",\"Publisher\":").Append(Json(key.GetValue("Publisher") as string))
              .Append(",\"Type\":").Append(IsOne(key.GetValue("WindowsInstaller")) ? "\"MSI\"" : "\"EXE\"")
              .Append('}');
          }
        } catch { }
      }
    }
  }

  public static string UninstallEntries() {
    var rows = new StringBuilder("[");
    const string uninstall = @"Software\Microsoft\Windows\CurrentVersion\Uninstall";
    AddUninstallEntries(rows, Registry.CurrentUser, "HKCU", uninstall);
    AddUninstallEntries(rows, Registry.LocalMachine, "HKLM", uninstall);
    AddUninstallEntries(rows, Registry.LocalMachine, "HKLM", @"Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall");
    return rows.Append(']').ToString();
  }
}
`;

const HELPER_SCRIPT = String.raw`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$source = @'
` + HELPER_SOURCE + String.raw`
'@
# Load the compiled helper kept from an earlier start, or compile it once and keep it.
$dll = $env:ZV_HELPER_DLL
$loaded = $false
if ($dll -and (Test-Path -LiteralPath $dll)) { try { Add-Type -LiteralPath $dll; $loaded = $true } catch { } }
if (-not $loaded -and $dll) {
  $temp = [IO.Path]::ChangeExtension($dll, "$PID.dll")
  try {
    Add-Type -TypeDefinition $source -OutputAssembly $temp -OutputType Library
    Move-Item -LiteralPath $temp -Destination $dll -Force
    Add-Type -LiteralPath $dll
    $loaded = $true
  } catch { Remove-Item -LiteralPath $temp -ErrorAction SilentlyContinue }
}
if (-not $loaded) { Add-Type -TypeDefinition $source }

$session=(Get-Process -Id $PID).SessionId
function Get-OpenBrowsers { 'open ' + (@([ZvHelper]::BrowserWindows($session) | ForEach-Object { $_.Split('|')[0] } | Sort-Object -Unique) -join ',') }
function Get-PackagedApps {
  $rows = @(Get-AppxPackage -PackageTypeFilter Main | Where-Object { -not $_.IsFramework } | ForEach-Object {
    [pscustomobject]@{ Key=$_.PackageFamilyName; Name=$_.Name; Location=$_.InstallLocation; Publisher=$_.Publisher }
  })
  ConvertTo-Json -InputObject $rows -Compress
}
[Console]::Out.WriteLine('ready'); [Console]::Out.Flush()
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $id, $command = $line.Split(' ', 2)
  try {
    if ($command -eq 'list') { $reply = Get-OpenBrowsers }
    elseif ($command -match '^close (chrome|msedge)$') {
      $name = $Matches[1]
      foreach ($row in [ZvHelper]::BrowserWindows($session)) {
        $parts = $row.Split('|')
        if ($parts[0] -eq $name) { [ZvHelper]::Close([long]$parts[1]) }
      }
      Start-Sleep -Milliseconds 1500
      $reply = Get-OpenBrowsers
    }
    elseif ($command -eq 'apps') { $reply = [ZvHelper]::UninstallEntries() }
    elseif ($command -eq 'appx') { $reply = Get-PackagedApps }
    else { $reply = 'error' }
  } catch { $reply = 'error' }
  [Console]::Out.WriteLine("$id $reply"); [Console]::Out.Flush()
}
`;

const HELPER_IDLE_MS = 120_000;
/** A helper that has said nothing for this long while a request waits is stuck and is restarted. */
const HELPER_STUCK_MS = 60_000;

function helperDll(): string {
  const base = process.env.LOCALAPPDATA;
  if (!base) return '';
  const folder = path.join(base, 'ZamuVault', 'helper');
  try {
    mkdirSync(folder, { recursive: true });
  } catch {
    return '';
  }
  const hash = crypto.createHash('sha256').update(HELPER_SOURCE).digest('hex').slice(0, 16);
  const name = `ZvHelper-${hash}.dll`;
  // Helpers compiled by earlier versions of ZamuVault are no longer used.
  void fs.readdir(folder).then(files => Promise.all(files
    .filter(file => /^ZvHelper-[0-9a-f]{16}\.dll$/i.test(file) && file !== name)
    .map(file => fs.unlink(path.join(folder, file)).catch(() => {})))).catch(() => {});
  return path.join(folder, name);
}

class WindowsHelper {
  private child: ChildProcessWithoutNullStreams | null = null;
  private ready: Promise<boolean> | null = null;
  private onReady: ((ok: boolean) => void) | null = null;
  private buffer = '';
  private nextId = 1;
  private pending = new Map<number, (reply: string | null) => void>();
  private lastOutputAt = 0;
  private idleTimer: NodeJS.Timeout | null = null;

  private start(): Promise<boolean> {
    if (this.ready) return this.ready;
    const encoded = Buffer.from(HELPER_SCRIPT, 'utf16le').toString('base64');
    const child = spawn(powershell, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], {
      windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, ZV_HELPER_DLL: helperDll() },
    });
    this.child = child;
    this.lastOutputAt = Date.now();
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => this.read(child, chunk));
    child.stderr.resume();
    const stop = () => this.reset(child);
    child.on('exit', stop);
    child.on('error', stop);
    child.stdin.on('error', stop);
    this.ready = new Promise<boolean>(resolve => {
      // The first start compiles the helper; on a loaded computer that can take a while.
      const timer = setTimeout(() => this.reset(child), 90_000);
      this.onReady = ok => { clearTimeout(timer); this.onReady = null; resolve(ok); };
    });
    return this.ready;
  }

  private read(child: ChildProcessWithoutNullStreams, chunk: string) {
    if (this.child !== child) return;
    this.lastOutputAt = Date.now();
    this.buffer += chunk;
    let index: number;
    while ((index = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, index).trim();
      this.buffer = this.buffer.slice(index + 1);
      if (line === 'ready') { this.onReady?.(true); continue; }
      const match = /^(\d+) (.*)$/s.exec(line);
      if (!match) continue;
      const id = Number(match[1]);
      const resolve = this.pending.get(id);
      this.pending.delete(id);
      resolve?.(match[2]); // A reply that arrives after its request timed out is dropped.
    }
  }

  private reset(child: ChildProcessWithoutNullStreams) {
    if (this.child !== child) return;
    this.child = null;
    this.ready = null;
    this.buffer = '';
    this.onReady?.(false);
    for (const resolve of this.pending.values()) resolve(null);
    this.pending.clear();
    try { child.kill(); } catch { /* already gone */ }
  }

  private keepAlive() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (this.pending.size > 0) this.keepAlive();
      else this.dispose();
    }, HELPER_IDLE_MS);
    this.idleTimer.unref();
  }

  /** Sends one request; resolves to the reply line, or null when the helper is unavailable or too slow. */
  async request(command: string, timeout: number): Promise<string | null> {
    this.keepAlive();
    if (!(await this.start()) || !this.child) return null;
    const child = this.child;
    const id = this.nextId++;
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        if (this.pending.delete(id)) resolve(null);
        if (this.child === child && Date.now() - this.lastOutputAt > HELPER_STUCK_MS) this.reset(child);
      }, timeout);
      this.pending.set(id, reply => { clearTimeout(timer); resolve(reply); });
      child.stdin.write(`${id} ${command}\n`);
    });
  }

  dispose() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    if (this.child) this.reset(this.child);
  }
}

const helper = new WindowsHelper();

export function disposeWindowsHelper(): void {
  helper.dispose();
}

/** The set of browsers with a real window open ('chrome', 'msedge'), or null when Windows could not be asked. */
async function openBrowsers(command: 'list' | 'close chrome' | 'close msedge'): Promise<Set<string> | null> {
  const reply = await helper.request(command, command === 'list' ? 10_000 : 15_000);
  if (!reply?.startsWith('open')) return null;
  return new Set(reply.slice(4).trim().split(',').filter(Boolean));
}

export async function inspectAllBrowsersActivity(enabled: boolean): Promise<BrowserMonitorState> {
  const privacyGuarantee = 'Reads only current-user profile display metadata when enabled.';
  if (!enabled || process.platform !== 'win32') {
    const status = { installed: false, running: false, activeProfilesCount: 0 };
    return { autoDetectEnabled: enabled, lastCheckedAt: null, chrome: status, edge: status, sessions: [], privacyGuarantee };
  }
  const open = await openBrowsers('list');
  const [chrome, edge] = await Promise.all([
    browserStatus('chrome', !!open?.has('chrome')), browserStatus('edge', !!open?.has('msedge')),
  ]);
  return {
    autoDetectEnabled: enabled, lastCheckedAt: open ? new Date().toISOString() : null, chrome: chrome.status,
    edge: edge.status, sessions: [...chrome.sessions, ...edge.sessions], privacyGuarantee,
  };
}

/** Asks the real browser windows of one browser to close (like clicking X); web app windows stay open. */
export async function closeWindowsBrowser(browser: BrowserKind): Promise<{
  closed: boolean; detail: string; code?: 'browserStillOpen' | 'browserCloseFailed';
}> {
  if (process.platform !== 'win32') {
    return { closed: false, detail: 'Browser closing is available on Windows.', code: 'browserCloseFailed' };
  }
  const name = browserInfo[browser].process;
  const open = await openBrowsers(name === 'chrome' ? 'close chrome' : 'close msedge');
  if (!open) return { closed: false, detail: 'Windows could not close the browser windows.', code: 'browserCloseFailed' };
  if (open.has(name)) {
    return { closed: false, detail: 'Browser windows remain open. Finish saving your work and close them.', code: 'browserStillOpen' };
  }
  return { closed: true, detail: 'Browser windows closed.' };
}

export interface OsInstalledAppSnapshot {
  key: string;
  name: string;
  installPath: string;
  publisher: string;
  appType: AppInstallType;
  source: 'windows-registry' | 'windows-appx';
}

function parseApps(reply: string | null, packaged: boolean): OsInstalledAppSnapshot[] | null {
  if (!reply || reply === 'error') return null;
  try {
    const rows: unknown = JSON.parse(reply);
    if (!Array.isArray(rows)) return null;
    return rows.flatMap((row: Record<string, unknown> | null) => {
      if (!row || typeof row !== 'object' || typeof row.Name !== 'string' || typeof row.Key !== 'string') return [];
      return [{
        key: `${packaged ? 'msix' : 'registry'}:${row.Key}`,
        name: row.Name,
        installPath: typeof row.Location === 'string' ? row.Location : '',
        publisher: typeof row.Publisher === 'string' ? row.Publisher : '',
        appType: packaged ? 'MSIX' : row.Type === 'MSI' ? 'MSI' : 'EXE',
        source: packaged ? 'windows-appx' : 'windows-registry',
      } satisfies OsInstalledAppSnapshot];
    });
  } catch {
    return null;
  }
}

/** Changes when a Store app is installed or removed for this user (each one has a folder there). */
async function packagesSignature(): Promise<string> {
  const base = process.env.LOCALAPPDATA;
  if (!base) return '';
  try {
    const names = await fs.readdir(path.join(base, 'Packages'));
    return crypto.createHash('sha256').update(names.sort().join('|')).digest('hex');
  } catch {
    return '';
  }
}

const PACKAGED_MAX_AGE_MS = 120_000;
let packagedApps: { rows: OsInstalledAppSnapshot[]; signature: string; at: number } | null = null;

export async function scanInstalledAppsSnapshot(): Promise<OsInstalledAppSnapshot[] | null> {
  if (process.platform !== 'win32') return null;
  const registry = parseApps(await helper.request('apps', 20_000), false);
  if (!registry) return null;
  const signature = await packagesSignature();
  if (!packagedApps || packagedApps.signature !== signature || Date.now() - packagedApps.at > PACKAGED_MAX_AGE_MS) {
    const rows = parseApps(await helper.request('appx', 60_000), true);
    if (rows) packagedApps = { rows, signature, at: Date.now() };
    else if (!packagedApps) return null; // No Store app list yet: a partial snapshot would look like new apps later.
  }
  return [...registry, ...packagedApps.rows];
}
