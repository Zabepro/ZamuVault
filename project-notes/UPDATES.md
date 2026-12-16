# In-app updates

ZamuVault can update itself. This note explains what the app does, what must be published once, and how
to ship every later version.

## What the owner sees

- **Settings → App updates** shows the installed version, the newest published version, the update
  channel and a **Check for updates** button.
- The app **checks quietly 7 seconds after it starts and then every 6 hours**. Nothing is downloaded
  until the owner presses a button.
- When a newer version exists, a **professional update card appears in the left sidebar**: the two
  versions, a short note and one **Update now** button. On narrow screens the same alert appears as a
  banner above the content. A **Windows notification** is shown once.
- **Update now** downloads the setup in place, with a filling progress bar, percentage and megabytes.
  The card then shows verification, and at 100% a full-window **processing screen** lists the steps
  (download, verify, install, reopen). ZamuVault closes, Windows installs the new version silently and
  **the app opens by itself** on the new version.
- The first launch after an update shows a short confirmation with the new version number. A running
  shift is saved, so it continues after the update.
- **Baadaye / Later** hides the sidebar card for that version only; the next published version shows it
  again. Settings always keeps the manual check and the release notes.
- Installs that come from the **Microsoft Store** never use this path: Windows updates them. The card
  then says so and offers **Open Microsoft Store**.

## How the restart works

The download is a normal NSIS setup. The main process starts it with:

```
ZamuVault-Setup-<version>-x64.exe --updated /S --force-run /ZamuVaultWasRunning=1
```

- `/S` keeps the NSIS wizard off screen, so the owner only sees the in-app processing screen.
- `--force-run` starts ZamuVault again when the silent install finishes.
- `--updated` tells the new copy it was just updated; the interface uses it for the confirmation.
- The installer still closes a running copy gracefully through `customCheckAppRunning` in
  `packaging/installer.nsh`, so no file is replaced while it is in use.

The install goes back to the folder recorded in `HKCU\Software\34d25f1b-26ff-5c92-8bef-502d4fe7d6ea`
(`InstallLocation`), so a custom install folder is kept on every update.

## How it works

| Part | File |
| --- | --- |
| Version compare, feed validation, download and hash check | `src/server/updater.ts` |
| Tests (feed, versions, download, checksum) | `src/server/updater.test.ts` |
| Electron wiring: automatic check, IPC, silent installer launch, notification | `electron-main.cjs` |
| Bridge used by the interface | `preload.cjs`, `src/desktop.d.ts` |
| Interface state | `src/client/updates.ts` |
| Left-side update card | `src/components/UpdateCard.tsx` |
| Processing screen | `src/components/UpdateOverlay.tsx` |
| Mobile banner, post-update notice and Settings card | `src/components/UpdateSection.tsx` |
| Publishing helper | `Publish-Update.ps1` |

The feed is one static JSON file. Only these fields matter:

```json
{
  "version": "1.6.1",
  "releasedAt": "2026-12-20T09:00:00Z",
  "notes": { "sw": ["Faili mpya"], "en": ["New files"] },
  "url": "https://github.com/Zabepro/ZamuVault/releases/download/v1.6.1/ZamuVault-Setup-1.6.1-x64.exe",
  "size": 103603783,
  "sha256": "9f2c...64 hex characters..."
}
```

Safety rules in the updater:

- the feed must be **HTTPS** (plain HTTP is accepted only for `127.0.0.1`/`localhost` during development);
- the installer must be named by the manifest and match its **SHA-256** and size, otherwise it is deleted;
- files larger than 600 MB, feeds without a checksum, and feeds without a valid version are refused;
- nothing downloads until the owner presses **Update now**. Verification and installation then complete
  automatically, and the app restarts after the silent installer finishes.

## One-time setup

The app reads its feed from `DEFAULT_UPDATE_FEED` in `src/server/updater.ts`, currently:

```
https://github.com/Zabepro/ZamuVault/releases/latest/download/update.json
```

Do one of these:

1. **GitHub Releases (recommended)**: the repository `Zabepro/ZamuVault` already exists. Upload
   `updates/update.json` and the setup file to a release. `releases/latest/download/<file>` always
   points at the newest release, so the address above keeps working.
2. **Another host**: upload the same two files to any HTTPS address (Azure static website, university
   web space) and change `DEFAULT_UPDATE_FEED` to that address before building.

If the repository name changes, update the constant in `src/server/updater.ts` **and** the default
`-BaseUrl` in `Publish-Update.ps1`.

## Publishing a new version

```powershell
# 1. Bump the version in package.json (three parts: 1.6.1) and write the notes.
notepad package.json

# 2. Build, hash and prepare the two files.
.\Publish-Update.ps1 `
  -NotesSw @('Faili mpya zinaonekana haraka zaidi', 'Marekebisho ya usalama') `
  -NotesEn @('New files appear faster', 'Security fixes')

# 3. Create the release with both files (GitHub CLI shown; the web page works too).
gh release create v1.6.1 `
  "updates\ZamuVault-Setup-1.6.1-x64.exe" `
  "updates\update.json" `
  --title "ZamuVault 1.6.1" --notes-file "project-notes\release-notes-1.6.1.md"

# Or, without gh: create the release at
#   https://github.com/Zabepro/ZamuVault/releases/new
# and attach both files.
```

The release needs **both** files, and the `sha256` in `update.json` must describe the setup that
is actually attached: the app downloads the file and refuses it unless the checksum matches. If you
rebuild the setup after writing the feed, run `Publish-Update.ps1` again before uploading.

Creating the release also creates the tag. The optional GitHub Actions workflow in
`.github/workflows/release.yml` is **manual** (`Actions → Release → Run workflow` with the tag and the
notes) on purpose: a tag trigger would build and upload a second, differently hashed setup into the
same release, and the feed and the asset would no longer match.

Then open ZamuVault → **Settings → App updates → Check for updates**. The left card appears within a
second, or by itself within 7 seconds of the next launch.

`Publish-Update.ps1` writes `updates\update.json` without a byte order mark, because the app reads it as
plain UTF-8.

## Trying it on this PC without publishing

```powershell
.\project-notes\update-demo.ps1
```

Run `.\project-notes\update-demo.ps1` after a code change. It stops the previous local preview server,
increments the local `-preview.N` version, runs checks, builds the setup (including the seasonal icon
during December and January 1–6), writes a local `update.json`, serves it from `127.0.0.1`, and starts
the installed ZamuVault with `ZAMUVAULT_UPDATE_FEED` pointing at that feed. Nothing is published or
installed automatically. Press **Update now** to test download, verification, installation and restart
on this PC. The script also writes `%APPDATA%\ZamuVault\update-preview-feed.txt`, so the installed app
continues using the local preview channel when opened from its normal shortcut. Remove that one file
to return this PC to the public GitHub update feed.

After the preview is installed, the app reports its actual version and the same local feed reports it
as up to date. Close the demo window or press Enter in the script to stop the server.

In a non-interactive terminal, use `.\project-notes\update-demo.ps1 -LeaveServerRunning`. The script
prints the server PID; stop that specific process with `Stop-Process -Id <PID>` after the preview.

To point a development run at your own feed, set the same variable:

```powershell
$env:ZAMUVAULT_UPDATE_FEED = 'http://127.0.0.1:9000/update.json'
npm start
```

## Store installs

The Microsoft Store package uses the same code, but `process.windowsStore` is true there, so the app
does not check or download anything. The Settings card explains that Windows keeps it up to date and
opens the Store page. Store updates are published by submitting a higher package version in Partner
Center (see `STORE_LISTING.md`).

## Troubleshooting

| Message | Cause |
| --- | --- |
| No update source is configured | `DEFAULT_UPDATE_FEED` is empty or the version was built without it. |
| No internet connection, or the update server did not answer | Feed not uploaded yet, wrong repository name, or the PC is offline. |
| The update information received was not valid | `update.json` is not valid JSON, has no `version`, or its `url` is not HTTPS. |
| The downloaded file failed its security check | The uploaded setup and the `sha256` in `update.json` do not match. Run `Publish-Update.ps1` again; do not hand-edit the JSON. |
| The installer could not be downloaded | The file was moved or the release asset name differs from `url`. |
| The installer could not be started | Windows blocked the setup file, the file was removed from `%TEMP%\ZamuVault-updates`, or the app was installed by another Windows user. |
| The app does not reopen after installing | The setup was started without `/S --force-run`. Let ZamuVault start it through **Update now**; do not run the downloaded setup by hand. |
