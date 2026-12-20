# ZamuVault

ZamuVault is a Windows desktop app, in Swahili and English, for handing over a shared computer. An operator starts a shift. ZamuVault then shows what changed on the computer during the shift: new files, newly installed apps, and accounts signed in to Chrome or Edge. At the end of the shift, the operator reviews these changes, and the computer is left clean for the next person.

It runs as an Electron window with a local service on a private loopback port that needs a secret created for each run. All data stays on the computer.

## What it does

- **Files**: new files in Downloads and other folders you enable appear once they stop changing. Partial downloads and Windows/Office housekeeping files are skipped. Each file can be kept, moved to the Recycle Bin, or removed permanently, always after confirmation.
- **Apps**: new desktop programs come from the Windows Uninstall registry keys, and new Store apps from the current user's package list. Installers saved to a watched folder are listed too. Use Installed apps in Windows Settings to remove a program.
- **Browsers**: this check is optional and is off until you turn it on. A browser counts as open only while one of its real windows is on screen; web apps such as TikTok or YouTube that run on Edge or Chrome are not counted. Only profile display names and masked account names are read, never passwords, cookies, tokens or history.
- **Sign out from ZamuVault**: each detected profile has a **Sign out** button. It opens the official Google (Chrome) or Microsoft (Edge) sign-out page in that same profile, or a window of the profile with short steps to clear browsing data or remove the account. ZamuVault only starts the browser; the browser does the signing out.
- **Scan Now** shows the scan steps (watched folders, installed apps, browsers) and then a summary of what waits for review.
- **Notifications** cover meaningful events only: a new file, a new folder (one notification with a file count), a saved installer, an installed app, or an account signed in to a browser. Events a few seconds apart become one Windows notification.
- **Shift continuity**: a running shift is saved in `active-shift.json` and continues after ZamuVault closes and opens again, for example after an update, a Windows restart or a crash. Files saved while ZamuVault was closed are found when it opens.
- **Auto-lock**: after the idle time you choose, a warning appears, and then Windows locks the screen. The end-of-shift wizard can close browser windows, apply review decisions and lock Windows.
- **Reports**: the Reports page saves the current shift, files, apps and shift history as an Excel-friendly CSV file, or opens a print-ready document for printing or saving as PDF. It shows the 8 newest shifts first, lets you expand the list, and can clear history after confirmation; an active shift is not affected.
- **Owner PIN (optional)**: when set, the PIN is needed to end or clean a running shift, turn auto-lock or browser checks off, disable or remove a watched folder, clear shift history, or import settings. The PIN is stored only as a salted scrypt hash and is never exported.
- **Settings backup**: export folders, trusted names, auto-lock and startup settings, and shift history to a JSON file, and restore them on this or another PC.
- **ZamuVault Assistant**: the **Help** button at the bottom right (or **F1**) opens a help panel that answers questions about every part of ZamuVault in Swahili or English, using the live state of the computer, with a button to the right page. It runs on the computer only (`src/shared/assistant/`); no question is sent anywhere.
- **Quick actions and first run**: a first-run setup guide (language, terms of use, optional owner PIN), tray and Windows Jump List actions (start shift, review files, reports, lock), and toast buttons to open the review or lock Windows.

Settings and shift history are in `%APPDATA%\ZamuVault` (`config.json`, `appearance.json`, and `active-shift.json` while a shift runs). In `appearance.json`, `onboardingDone` records that the setup guide was completed and the terms of use accepted; `version.json` records the last version that ran, so the next version can show what is new. A small helper that ZamuVault compiles is cached in `%LOCALAPPDATA%\ZamuVault\helper`.

## Run on Windows

Use Windows 10 version 1809 or later, with Node.js 22.12+ or Node.js 24 for development.

```powershell
npm ci
npm run lint
npm test
npm run build
npm start
```

## Distribution

ZamuVault is distributed through the **Microsoft Store only**. The Store installs the Microsoft-signed package, so Windows never blocks it with SmartScreen, and the first launch opens the setup guide (welcome, language, terms of use, optional owner PIN, summary). There is no separate setup program.

## Updates

ZamuVault asks the Microsoft Store for updates 8 seconds after launch and then every 6 hours. When a newer version is published, an **Update** button with a cloud icon (as in the Microsoft Store) appears at the top right, next to the notifications bell, and a Windows notification is shown if the window is hidden. The button opens the update panel and shows the progress as a percentage:

- **Update now** asks the Store to download and install the update. The panel shows the download and install progress, then ZamuVault closes and reopens by itself on the new version.
- A **What's new** window appears once on the first launch after any update, including updates the Store installed in the background. Release notes are in `src/shared/releaseNotes.ts`.
- Settings, shift history and a running shift are kept.

The update runs through `resources\helper\ZamuVault.StoreUpdate.exe`, a small helper built from `packaging/store-helper/StoreUpdate.cs` with the C# compiler included in Windows. It uses `Windows.Services.Store` inside the package identity and downloads nothing from anywhere else. Outside a Store install (development runs) only the version is shown; `npm run demo:update` rehearses the whole flow on a development run with its own data folder, downloading nothing. The real flow can only be tested with a published version plus a newer one; see [`project-notes/UPDATES.md`](project-notes/UPDATES.md).

## Build the Store package (x64 MSIX)

```powershell
.\Build-StorePackage.ps1 -ValidationOnly
```

The script needs `makeappx.exe` from the Windows SDK or from the `Microsoft.Windows.SDK.BuildTools` package unpacked under `.cache` (see [`project-notes/STORE_LISTING.md`](project-notes/STORE_LISTING.md)). It builds the app, compiles the update helper, gives the executable ZamuVault's name and icon (with `rcedit`), and refuses to pack if any development file (logs, source maps, `default_app.asar`) is found.

For Store submission, take the package name, publisher subject and publisher display name from the existing ZamuDesk Product identity in Partner Center and pass them with `-PackageName`, `-Publisher` and `-PublisherDisplayName`. Upload the package **unsigned**: Microsoft re-signs it after certification. The output is `release\ZamuVault-<version>-x64.msix`. Never upload a `*-x64-validation.msix` file.

## Tests, CI and package managers

`npm run lint`, `npm test` and `npm run build` are also run by GitHub Actions (`.github/workflows/ci.yml`) on Windows for every push and pull request.

## Check on Windows before release

- Start a shift, download a file, and confirm the file appears with one Windows notification. End the shift and check the shift history.
- Remove one file to the Recycle Bin and confirm it can be restored. Confirm that a kept file stays in place.
- Turn on browser checks. Open and close Chrome and Edge; with only a web app (such as TikTok) open, Edge must show as closed.
- On Browsers, press **Sign out** on a test profile and **Open** on the Google/Microsoft choice: the sign-out page opens in that profile. Press **Scan Browsers**: the account disappears and the dialog says so.
- Close ZamuVault from the tray during a shift and open it again: the shift and its review decisions continue.
- Turn on auto-lock and check the warning, the cancellation when you move the mouse, and the Windows lock and unlock.
- Install an app during a shift. Check the tray, the startup option, and both interface languages.
- Save a report as CSV and print it as PDF; set an owner PIN and confirm that ending the shift asks for it; export and import a settings backup.
- On a fresh Store install: the setup guide appears, **Continue** stays disabled until the terms are accepted, and an owner PIN set there works. After a Store update the What's new window appears once.
- Turn **Open ZamuVault when Windows starts** on, sign out and in: ZamuVault starts in the notification area (Task Manager → Startup apps lists it).
- Use the tray and Jump List quick actions and the toast buttons (Open review, Lock).
