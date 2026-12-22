# In-app updates (Microsoft Store)

From 2.0.0 ZamuVault is distributed through the Microsoft Store only, and updates are started and
followed inside the app. This note explains what the owner sees, how it works and how to ship a new
version.

## What the owner sees

- ZamuVault asks the Store for updates **8 seconds after it starts**, when its window is opened or
  focused, after sleep or unlock, and at least once an hour. Nothing is installed until the owner
  presses the button.
- When a newer version is published, a **cloud button** appears by itself in the top bar. A Windows
  notification is shown once if the window is hidden; it opens **Settings → App updates**.
- One press starts the update. The button turns into a disc that fills from the bottom with the
  Store's progress and ends with a check mark. No panel opens. When Windows does not allow a silent
  install, the Store first shows its own confirmation window.
- If the update fails, the button turns red (press to try again) and the reason is shown at the top
  of the page.
- When the Store has installed the package, ZamuVault closes and reopens by itself on the new version.
- On the first launch after any update (also an automatic background update by the Store) a
  **What's new** window appears once. **Settings → App updates** can show it again.
- Settings, shift history and a running shift are kept.

## How it works

1. `electron-main.cjs` creates the updater from `store-updates.cjs` when `process.windowsStore` is true
   and the helper is in the package.
2. The updater starts `resources\helper\ZamuVault.StoreUpdate.exe` (source:
   `packaging/store-helper/StoreUpdate.cs`). The helper runs inside the package identity and uses
   `Windows.Services.Store.StoreContext`:
   - `check` → `GetAppAndOptionalStorePackageUpdatesAsync`
   - `install <hwnd>` → `RequestDownloadAndInstallStorePackageUpdatesAsync` (or the silent variant when
     Windows allows it). The Store reports 0–0.8 while downloading and 0.8–1 while installing.
   - Before installing, the helper calls `RegisterApplicationRestart("relaunch")`. Windows closes the
     app while it replaces the files and then starts the helper again, which opens the new ZamuVault.
3. The helper prints one JSON object per line; the updater turns them into the phases the interface
   shows (`checking`, `available`, `downloading`, `installing`, `restarting`, `upToDate`, `error`).
4. `userData\version.json` stores the last version that ran. A higher version on launch sets
   `updatedFrom`, which shows the What's new window (`src/shared/releaseNotes.ts`).

The helper is compiled at packaging time with the .NET Framework 4 C# compiler that is part of
Windows, so users need no extra runtime. It downloads nothing itself: only the Store does.

The same helper also switches **Open ZamuVault when Windows starts** (the package's
`windows.startupTask`, id `ZamuVaultStartup`) and, when Windows starts it at sign-in without
arguments, opens ZamuVault in the notification area.

Its `shortcut get|create|remove` command manages the optional Desktop icon. The icon is a shell
link to `shell:AppsFolder\<package family>!ZamuDesk`, not to a file path, so it opens the installed
version and survives every update.

## Shipping a new version

1. Raise `version` in `package.json` (three parts, higher than the published one).
2. Add the version's notes to `src/shared/releaseNotes.ts` (Kiswahili and English) and to
   `CHANGELOG.md`.
3. `npm run lint`, `npm test`, then build the package as described in `STORE_LISTING.md`
   (`Build-StorePackage.ps1` with the Partner Center identity).
4. Partner Center → **Start update** → upload `release\ZamuVault-<version>-x64.msix` → fill in
   "What's new in this version" → submit.
5. After certification (usually 1–3 working days) installed copies see the cloud button within
   about an hour, or at the next start.

## What can only be tested after publishing

The Store answers update checks only for a package it installed itself. The full flow (button,
progress, restart, What's new) can therefore be tested only after 2.0.0 is live and a newer version
(for example 2.0.1) has been certified. Users who still run 1.6.2 receive 2.0.0 through the Store as
usual; the in-app flow applies from 2.0.0 on.

## Troubleshooting

- **No button although a version was published:** the Store may need a few hours after certification.
  **Settings → App updates → Check for updates** asks again.
- **"Microsoft Store did not respond":** the Store app or its service is busy or signed out; try again
  later or open the Store once.
- **No connection:** a message says so; the next automatic check runs within an hour.
- **The Store dialog was cancelled:** the update stays available; the button asks again.
