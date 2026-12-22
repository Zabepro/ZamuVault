import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import crypto from 'node:crypto';
import { mkdirSync, statSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type {
  AppInstallType, BrowserAccountSummary, BrowserKind, BrowserMonitorState, SettingId, SettingReading,
} from '../shared/types';
import { isPathInsideRoots, isForbiddenSensitiveBrowserArtifact, maskIdentity, sanitizeBrowserPreferences } from './privacyGuard';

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
  const candidates = [electronPath, homeDownloads].filter(dir =>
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

async function browserStatus(browser: BrowserKind, windows: string[] | undefined) {
  const info = browserInfo[browser];
  const running = windows !== undefined;
  const windowProfiles = (windows ?? []).map(profileOfWindow);
  const openFolders = new Set(windowProfiles.filter((folder): folder is string => typeof folder === 'string'));
  const unknownWindow = windowProfiles.includes(undefined);
  const openProfiles: Array<{ folder: string; name: string }> = [];
  let knownProfilesCount = 0;
  const readProfiles: string[] = [];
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
      const open = openFolders.has(profile.name) ? true : unknownWindow ? undefined : false;
      const prefs = path.join(root, profile.name, 'Preferences');
      try {
        const real = await fs.realpath(prefs);
        const stat = await fs.lstat(prefs);
        if (path.relative(prefs, real) !== '' || !isPathInsideRoots(real, [root]) ||
            isForbiddenSensitiveBrowserArtifact(real) || !stat.isFile() || stat.size > 16 * 1024 * 1024) continue;
        const safe = sanitizeBrowserPreferences(JSON.parse(await fs.readFile(real, 'utf8')), browser);
        const now = new Date().toISOString();
        knownProfilesCount += 1;
        readProfiles.push(`${browser}:${profile.name}`);
        if (open) openProfiles.push({ folder: profile.name, name: maskIdentity(safe.profileName) });
        for (const account of safe.accounts) {
          sessions.push({
            id: `${browser}:${profile.name}:${account.maskedIdentity}#${account.tag}`, browser, browserLabel: info.name,
            profileFolder: profile.name, profileName: account.profileName, maskedIdentity: account.maskedIdentity,
            syncActive: account.syncActive, verificationSource: 'browser-preferences', detectedAt: now, status: 'detected',
            ...(open === undefined ? {} : { open }),
          });
        }
      } catch {
        // An unavailable profile contributes no account data.
      }
    }
  }
  return {
    status: { installed, running, activeProfilesCount: openFolders.size, knownProfilesCount, openProfiles },
    sessions,
    readProfiles,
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
 * browser's ID ("MSEdge", "Chrome…"), which also names the profile when it is not the first one
 * ("Chrome.UserData.Profile2"). The helper lists visible, uncloaked, unowned Chromium top-level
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
using System.IO;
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

  // Real browser windows of chrome.exe / msedge.exe in this session, as "name|hwnd|window ID".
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
      string appId = WindowAppId(hwnd);
      if (IsWebApp(appId)) return true;
      rows.Add(name + "|" + hwnd.ToInt64() + "|" + appId.Replace("|", "").Replace(",", ""));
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

  static object Read(RegistryKey hive, string path, string name) {
    try { using (var key = hive.OpenSubKey(path)) { return key == null ? null : key.GetValue(name); } } catch { return null; }
  }

  static string Number(RegistryKey hive, string path, string name) {
    var value = Read(hive, path, name);
    return value is int ? ((int)value).ToString() : "";
  }

  static void AddRunEntries(List<string> rows, RegistryKey hive, string path) {
    try {
      using (var key = hive.OpenSubKey(path)) {
        if (key == null) return;
        foreach (var name in key.GetValueNames()) rows.Add(name + "\t" + key.GetValue(name));
      }
    } catch { }
  }

  static void AddStartupFolder(List<string> rows, Environment.SpecialFolder folder) {
    try {
      foreach (var file in Directory.GetFiles(Environment.GetFolderPath(folder)))
        if (!file.EndsWith("desktop.ini", StringComparison.OrdinalIgnoreCase)) rows.Add(Path.GetFileNameWithoutExtension(file) + "\t" + file);
    } catch { }
  }

  static void AddSetting(StringBuilder text, string id, string value, List<string> items) {
    text.Append(text.Length > 1 ? "," : "").Append(Json(id)).Append(":[").Append(Json(value));
    foreach (var item in items) text.Append(',').Append(Json(item));
    text.Append(']');
  }

  // The settings that keep a shared computer safe. Read only.
  public static string SafetySettings() {
    var text = new StringBuilder("{");
    var none = new List<string>();
    // Raw values; parseSettings decides. Each row is "office policy|this computer" for one network type.
    const string policy = @"SOFTWARE\Policies\Microsoft\WindowsFirewall\";
    var firewall = new List<string>();
    foreach (var profile in new[] { "DomainProfile", "StandardProfile", "PublicProfile" }) {
      var rule = Number(Registry.LocalMachine, policy + profile, "EnableFirewall");
      if (rule == "" && profile == "StandardProfile") rule = Number(Registry.LocalMachine, policy + "PrivateProfile", "EnableFirewall");
      firewall.Add(rule + "|" + Number(Registry.LocalMachine, @"SYSTEM\CurrentControlSet\Services\SharedAccess\Parameters\FirewallPolicy\" + profile, "EnableFirewall"));
    }
    AddSetting(text, "firewall", Number(Registry.LocalMachine, @"SYSTEM\CurrentControlSet\Services\mpssvc", "Start"), firewall);
    // Odd values (1, 5) mean on, even ones (0, 4) off. Without Microsoft Defender there is no value.
    var tamper = Read(Registry.LocalMachine, @"SOFTWARE\Microsoft\Windows Defender\Features", "TamperProtection");
    AddSetting(text, "tamper", tamper is int ? ((int)tamper % 2 == 1 ? "on" : "off") : "", none);
    const string system = @"SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System";
    AddSetting(text, "uac", Number(Registry.LocalMachine, system, "EnableLUA"),
      new List<string> { Number(Registry.LocalMachine, system, "ConsentPromptBehaviorAdmin") });
    var deny = Read(Registry.LocalMachine, @"SYSTEM\CurrentControlSet\Control\Terminal Server", "fDenyTSConnections");
    AddSetting(text, "remoteDesktop", deny is int && (int)deny == 0 ? "on" : "off", none);

    var startup = new List<string>();
    const string run = @"Software\Microsoft\Windows\CurrentVersion\Run";
    AddRunEntries(startup, Registry.CurrentUser, run);
    AddRunEntries(startup, Registry.LocalMachine, run);
    AddRunEntries(startup, Registry.LocalMachine, @"Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run");
    AddStartupFolder(startup, Environment.SpecialFolder.Startup);
    AddStartupFolder(startup, Environment.SpecialFolder.CommonStartup);
    startup.Sort(StringComparer.OrdinalIgnoreCase);
    AddSetting(text, "startup", "", startup);

    const string internet = @"Software\Microsoft\Windows\CurrentVersion\Internet Settings";
    var proxy = new List<string>();
    if (IsOne(Read(Registry.CurrentUser, internet, "ProxyEnable"))) proxy.Add(Read(Registry.CurrentUser, internet, "ProxyServer") as string ?? "");
    var script = Read(Registry.CurrentUser, internet, "AutoConfigURL") as string;
    if (!String.IsNullOrEmpty(script)) proxy.Add(script);
    AddSetting(text, "proxy", "", proxy);

    var dns = new List<string>();
    try {
      using (var root = Registry.LocalMachine.OpenSubKey(@"SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces")) {
        foreach (var name in root.GetSubKeyNames()) {
          using (var key = root.OpenSubKey(name)) {
            var servers = key.GetValue("NameServer") as string;
            if (String.IsNullOrWhiteSpace(servers)) continue;
            foreach (var server in servers.Split(new[] { ',', ' ' }, StringSplitOptions.RemoveEmptyEntries)) if (!dns.Contains(server)) dns.Add(server);
          }
        }
      }
    } catch { }
    dns.Sort(StringComparer.Ordinal);
    AddSetting(text, "dns", "", dns);

    var hosts = new List<string>();
    try {
      foreach (var line in File.ReadAllLines(Path.Combine(Environment.SystemDirectory, @"drivers\etc\hosts"))) {
        var entry = line.Split('#')[0].Trim();
        if (entry.Length > 0) hosts.Add(entry);
      }
    } catch { }
    AddSetting(text, "hosts", "", hosts);
    // Newer Windows 11 builds keep the choice under UserChoiceLatest.
    const string https = @"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\";
    AddSetting(text, "defaultBrowser", Read(Registry.CurrentUser, https + @"UserChoiceLatest\ProgId", "ProgId") as string
      ?? Read(Registry.CurrentUser, https + "UserChoice", "ProgId") as string ?? "", none);
    return text.Append('}').ToString();
  }
}
`;

const HELPER_SCRIPT = String.raw`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
# The C# source arrives as the first line of input: it is too long for a command line.
$source = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadLine()))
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
function Get-OpenBrowsers { 'open ' + (@([ZvHelper]::BrowserWindows($session) | ForEach-Object { $p = $_.Split('|'); $p[0] + '|' + $p[2] } | Sort-Object -Unique) -join ',') }
function Get-PackagedApps {
  $rows = @(Get-AppxPackage -PackageTypeFilter Main | Where-Object { -not $_.IsFramework } | ForEach-Object {
    [pscustomobject]@{ Key=$_.PackageFamilyName; Name=$_.Name; Location=$_.InstallLocation; Publisher=$_.Publisher }
  })
  ConvertTo-Json -InputObject $rows -Compress
}
# Antivirus and other makers' firewalls as Windows Security reports them: "on|name" or "off|name".
function Get-SecurityProducts([string]$class) {
  $rows = @(Get-CimInstance -Namespace root/SecurityCenter2 -ClassName $class -OperationTimeoutSec 8 | ForEach-Object {
    $(if ((($_.productState -shr 12) -band 0xF) -eq 1) { 'on|' } else { 'off|' }) + $_.displayName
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
    elseif ($command -eq 'settings') { $reply = [ZvHelper]::SafetySettings() }
    elseif ($command -eq 'antivirus') { $reply = Get-SecurityProducts 'AntiVirusProduct' }
    elseif ($command -eq 'firewalls') { $reply = Get-SecurityProducts 'FirewallProduct' }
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
    child.stdin.write(Buffer.from(HELPER_SOURCE, 'utf8').toString('base64') + '\n');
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

/**
 * The profile folder a browser window belongs to, from its AppUserModelID. The browsers build the ID
 * as Name[.install suffix][.UserData.Profile2]; the part after the name is left out for the first
 * profile ("Default"). Null: a guest window or a separate data folder, which has no profile here.
 * Undefined: the window did not say.
 */
export function profileOfWindow(appId: string): string | null | undefined {
  if (!appId) return undefined;
  const named = /\.UserData\.([^.]+)$/i.exec(appId);
  if (named) {
    if (/^Default$/i.test(named[1])) return 'Default';
    const number = /^Profile(\d+)$/i.exec(named[1]);
    return number ? `Profile ${number[1]}` : null;
  }
  if (/\.(Default|Profile\d+|GuestProfile|SystemProfile)$/i.test(appId)) return null;
  return 'Default';
}

/** The browsers with a real window open ('chrome', 'msedge') and their window IDs, or null when Windows could not be asked. */
async function openBrowsers(command: 'list' | 'close chrome' | 'close msedge'): Promise<Map<string, string[]> | null> {
  const reply = await helper.request(command, command === 'list' ? 10_000 : 15_000);
  if (!reply?.startsWith('open')) return null;
  const windows = new Map<string, string[]>();
  for (const row of reply.slice(4).trim().split(',').filter(Boolean)) {
    const [name, appId = ''] = row.split('|');
    windows.set(name, [...(windows.get(name) ?? []), appId]);
  }
  return windows;
}

/** readProfiles: the profiles whose file could be read now, so that an account missing there is really gone. */
export async function inspectAllBrowsersActivity(enabled: boolean): Promise<BrowserMonitorState & { readProfiles?: string[] }> {
  const privacyGuarantee = 'Reads only current-user profile display metadata when enabled.';
  if (!enabled || process.platform !== 'win32') {
    const status = { installed: false, running: false, activeProfilesCount: 0 };
    return { autoDetectEnabled: enabled, lastCheckedAt: null, chrome: status, edge: status, sessions: [], privacyGuarantee };
  }
  const open = await openBrowsers('list');
  const [chrome, edge] = await Promise.all([
    browserStatus('chrome', open?.get('chrome')), browserStatus('edge', open?.get('msedge')),
  ]);
  return {
    autoDetectEnabled: enabled, lastCheckedAt: open ? new Date().toISOString() : null, chrome: chrome.status,
    edge: edge.status, sessions: [...chrome.sessions, ...edge.sessions],
    readProfiles: [...chrome.readProfiles, ...edge.readProfiles], privacyGuarantee,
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

/** Names of the common browsers behind a Windows "ProgId" (ChromeHTML, MSEdgeHTM, FirefoxURL-308046B0AF4A39CB). */
function browserName(progId: string): string {
  const known: Array<[RegExp, string]> = [
    [/^Chrome/i, 'Google Chrome'], [/^MSEdge/i, 'Microsoft Edge'], [/^Firefox/i, 'Mozilla Firefox'],
    [/^Opera/i, 'Opera'], [/^Brave/i, 'Brave'],
  ];
  return known.find(([pattern]) => pattern.test(progId))?.[1] ?? progId;
}

const digest = (lines: string[]) =>
  lines.length === 0 ? '' : crypto.createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16);

export type SettingsSnapshot = Map<SettingId, SettingReading>;

/** Turns the helper's replies into readings. Null when Windows could not be read. */
const activeProducts = (products: string[]) => products.filter(row => row.startsWith('on|')).map(row => row.slice(3));

/** Windows Firewall from its service start type and its "office policy|this computer" rows; null when nothing was readable. */
function windowsFirewall([service, ...profiles]: string[]): 'on' | 'off' | null {
  if (service === '4') return 'off'; // The firewall service is disabled.
  const values = profiles.map(row => row.split('|')).map(([policy, local]) => policy || local).filter(Boolean);
  return values.length === 0 ? null : values.includes('0') ? 'off' : 'on';
}

export function parseSettings(reply: string | null, antivirus: string | null, firewalls: string | null = null): SettingsSnapshot | null {
  if (!reply || reply === 'error') return null;
  try {
    const raw = JSON.parse(reply) as Record<string, string[]>;
    const settings: SettingsSnapshot = new Map();
    // A firewall from another maker protects the computer in place of the Windows one.
    const otherFirewalls = firewalls && firewalls !== 'error'
      ? activeProducts(JSON.parse(firewalls) as string[]).filter(name => !/windows|defender/i.test(name)) : [];
    const firewall = otherFirewalls.length > 0 ? 'on' : windowsFirewall(raw.firewall);
    if (firewall) settings.set('firewall', { value: firewall, items: otherFirewalls });
    // "Never notify" keeps UAC itself on (EnableLUA) but changes the computer without asking (consent 0).
    settings.set('uac', { value: raw.uac[0] === '0' || raw.uac[1] === '0' ? 'off' : 'on', items: [] });
    settings.set('remoteDesktop', { value: raw.remoteDesktop[0], items: [] });
    for (const id of ['proxy', 'dns'] as const) settings.set(id, { value: raw[id].slice(1).join(' '), items: raw[id].slice(1) });
    // ZamuVault's own entry is switched on its Settings page. Commands are compared but not shown.
    // Version numbers are left out, so an updated program is not a change.
    const startup = raw.startup.slice(1).filter(row => !/^(zamuvault|zamudesk|electron)/i.test(row))
      .map(row => row.replace(/\d+(\.\d+)+/g, ''));
    settings.set('startup', { value: digest(startup), items: startup.map(row => row.split('\t')[0]) });
    settings.set('hosts', { value: digest(raw.hosts.slice(1)), items: raw.hosts.slice(1) });
    const progId = raw.defaultBrowser[0];
    if (progId) settings.set('defaultBrowser', { value: browserName(progId), items: [browserName(progId)] });
    const products = antivirus && antivirus !== 'error' ? JSON.parse(antivirus) as string[] : [];
    if (products.length > 0) {
      const active = activeProducts(products);
      settings.set('antivirus', { value: active.length > 0 ? 'on' : 'off', items: [...new Set(active)] });
      // Tamper Protection guards Microsoft Defender only; with another antivirus it says nothing.
      const tamper = raw.tamper?.[0];
      if (tamper && (active.length === 0 || active.some(name => /defender/i.test(name)))) {
        settings.set('tamper', { value: tamper, items: [] });
      }
    }
    return settings;
  } catch {
    return null;
  }
}

let lastFirewalls: string | null = null;

export async function readSystemSettings(): Promise<SettingsSnapshot | null> {
  if (process.platform !== 'win32') return null;
  const [settings, antivirus, firewalls] = await Promise.all([
    helper.request('settings', 20_000), helper.request('antivirus', 20_000), helper.request('firewalls', 20_000),
  ]);
  // One missed answer must not look like the other firewall was switched off.
  if (firewalls && firewalls !== 'error') lastFirewalls = firewalls;
  return parseSettings(settings, antivirus, lastFirewalls);
}
