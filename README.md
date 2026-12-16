# ZamuVault

ZamuVault is a Windows desktop app, in Swahili and English, for handing over a shared computer. An operator starts a shift. ZamuVault then shows what changed on the computer during the shift: new files, newly installed apps, and accounts signed in to Chrome or Edge. At the end of the shift, the operator reviews these changes, and the computer is left clean for the next person.

It runs as an Electron window with a local service on a private loopback port that needs a secret created for each run. All data stays on the computer.

## What it does

- **Files**: new files in Downloads and other folders you enable appear once they stop changing. Partial downloads and Windows/Office housekeeping files are skipped. Each file can be kept, moved to the Recycle Bin, or removed permanently, always after confirmation.
- **Apps**: new desktop programs come from the Windows Uninstall registry keys, and new Store apps from the current user's package list. Installers saved to a watched folder are listed too. Use Installed apps in Windows Settings to remove a program.
- **Browsers**: this check is optional and is off until you turn it on. A browser counts as open only while one of its real windows is on screen; web apps such as TikTok or YouTube that run on Edge or Chrome are not counted. Only profile display names and masked account names are read, never passwords, cookies, tokens or history.
- **Notifications** cover meaningful events only: a new file, a new folder (one notification with a file count), a saved installer, an installed app, or an account signed in to a browser. Events a few seconds apart become one Windows notification.
- **Shift continuity**: a running shift is saved in `active-shift.json` and continues after ZamuVault closes and opens again, for example after an update, a Windows restart or a crash. Files saved while ZamuVault was closed are found when it opens.
- **Auto-lock**: after the idle time you choose, a warning appears, and then Windows locks the screen. The end-of-shift wizard can close browser windows, apply review decisions and lock Windows.
- **Reports**: the Reports page saves the current shift, files, apps and shift history as an Excel-friendly CSV file, or opens a print-ready document for printing or saving as PDF. It shows the 8 newest shifts first, lets you expand the list, and can clear history after confirmation; an active shift is not affected.
- **Owner PIN (optional)**: when set, the PIN is needed to end or clean a running shift, turn auto-lock or browser checks off, disable or remove a watched folder, clear shift history, or import settings. The PIN is stored only as a salted scrypt hash and is never exported.
- **Settings backup**: export folders, trusted names, auto-lock and startup settings, and shift history to a JSON file, and restore them on this or another PC.
- **Quick actions and first run**: a first-run welcome screen, tray and Windows Jump List actions (start shift, review files, reports, lock), and toast buttons to open the review or lock Windows.

Settings and shift history are in `%APPDATA%\ZamuVault` (`config.json`, `appearance.json`, and `active-shift.json` while a shift runs). In `appearance.json`, `onboardingDone` records that the welcome screen was dismissed. A small helper that ZamuVault compiles is cached in `%LOCALAPPDATA%\ZamuVault\helper`.

## Run on Windows

Use Windows 10 version 1809 or later, with Node.js 22.12+ or Node.js 24 for development.

```powershell
npm ci
npm run lint
npm test
npm run build
npm start
```

## Build and install the Windows setup

```powershell
.\Build-Setup.ps1
```

This runs the type check and the tests, then always writes the installer to `setup\ZamuVault-Setup.exe`. The guided setup installs for the current Windows user, lets them choose an install folder and whether to create a desktop shortcut, and offers a launch-after-install checkbox. A first install shows the English proprietary-software license. During installation, the progress details list the installer steps and files. If ZamuVault is open during an update, it closes automatically and is selected to reopen when setup finishes; if it was not open, it stays closed unless the user selects the launch checkbox. Settings, shift history and a running shift are kept.

> **Coming from 1.4.0 or older:** end any running shift before installing. Those versions did not save a running shift, so an update would lose it. From 1.5.0 on, a running shift survives updates, restarts and crashes.

## Updates

ZamuVault checks for updates by itself: 7 seconds after launch, then every 6 hours. A newer version shows a professional update card in the left sidebar (a banner on narrow screens), plus one Windows notification. **Update now** downloads the setup in place with a filling progress bar and percentage, verifies its SHA-256 hash, and at 100% shows a processing screen with the four steps (download, verify, install, reopen). ZamuVault then closes, installs silently and opens by itself on the new version; the first launch confirms the new version. Settings, shift history and a running shift survive the update.

- **Settings → App updates** shows the installed version, the newest published version, release notes, and download, verification and installation progress.
- The update is a small static `update.json` checked against a SHA-256 hash, so a tampered download is refused.
- Publishing a version: bump `package.json`, run `.\Publish-Update.ps1 -NotesSw ... -NotesEn ...`, then attach `updates\update.json` and the setup to a release. Full steps are in [`project-notes/UPDATES.md`](project-notes/UPDATES.md). The release repository is [Zabepro/ZamuVault](https://github.com/Zabepro/ZamuVault).
- To watch the whole flow on this PC without publishing anything: `.\project-notes\update-demo.ps1`.
- Installs from the Microsoft Store are updated by Windows; the app shows that update channel in the sidebar and offers **Open Microsoft Store** instead of downloading or launching the standalone installer.

## Build an x64 MSIX

Install the Windows SDK and run the following from the project folder.

```powershell
.\Build-StorePackage.ps1 -ValidationOnly
```

For Store submission, take the package name, publisher subject and publisher display name from the existing ZamuDesk Product identity in Partner Center and use them with `-PackageName`, `-Publisher` and `-PublisherDisplayName`. Upload the package **unsigned**: Microsoft re-signs MSIX/AppX packages with a Microsoft certificate after certification, so no code-signing certificate is needed for the Store. Signing (`-CertPath`/`-CertPassword` or `-CertThumbprint`) is only needed when the same package is installed outside the Store. Use a package version higher than the published one, and reserve the display name `ZamuVault` in Partner Center so it matches the manifest.

The output is `release\ZamuDesk-<version>-x64.msix`. Never upload a `*-x64-validation.msix` file (the validation identity is only for local testing). Before you submit, test the signed installation, the update from the live Store version, and use by a standard (non-admin) user, on Windows 10 and Windows 11. The full listing text, assets checklist and Partner Center steps are in [`project-notes/STORE_LISTING.md`](project-notes/STORE_LISTING.md).

## Tests, CI and package managers

`npm run lint`, `npm test` and `npm run build` are also run by GitHub Actions (`.github/workflows/ci.yml`) on Windows for every push and pull request. A draft manifest for publishing the setup with `winget` is in [`project-notes/winget/`](project-notes/winget/README.md).

## Check on Windows before release

- Start a shift, download a file, and confirm the file appears with one Windows notification. End the shift and check the shift history.
- Remove one file to the Recycle Bin and confirm it can be restored. Confirm that a kept file stays in place.
- Turn on browser checks. Open and close Chrome and Edge; with only a web app (such as TikTok) open, Edge must show as closed.
- Close ZamuVault from the tray during a shift and open it again: the shift and its review decisions continue.
- Turn on auto-lock and check the warning, the cancellation when you move the mouse, and the Windows lock and unlock.
- Install an app during a shift. Check the tray, the startup option, and both interface languages.
- Save a report as CSV and print it as PDF; set an owner PIN and confirm that ending the shift asks for it; export and import a settings backup.
- Run `project-notes\update-demo.ps1`: the left update card appears, the notes are readable in both languages, the progress fills, the processing screen shows all four steps, and the verified update installs and reopens the app automatically.
- Use the tray and Jump List quick actions and the toast buttons (Open review, Lock).
