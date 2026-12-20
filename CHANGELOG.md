# Changelog

All notable changes to ZamuVault are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [2.0.2] - 2026-12-20

Version 2.0.1 was never published; its changes ship here as 2.0.2. The publisher name in the
package is now **Zabe_pro**.

### Changed

- The update button moved to the top bar, next to the notifications bell. It shows a cloud with a
  down arrow (as in the Microsoft Store) and the word **Update**, and the download and install
  progress as a percentage inside a ring. The update panel uses the same icon.
- Updating no longer shows version numbers: the panel shows the steps and the progress only. The
  new version appears once the update is done, in the What's new window and in
  **Settings → App updates**. The update notification no longer names a version either.

### Added

- **ZamuVault Assistant** (Msaidizi wa ZamuVault): a help panel opened from the **Help** button at
  the bottom right or with **F1**. It answers questions about shifts, files, apps, browsers,
  auto-lock, the owner PIN, reports, updates, startup and privacy, in the language of the question
  (Swahili or English). Answers use the live state of the computer (for example whether a shift is
  running or how many files wait for review), are written out with a typing animation and offer a
  button to the right page plus related questions. Everything runs on the computer: no question is
  sent anywhere. The panel has a calm design with a robot avatar, a short list of frequently asked
  questions and visible thinking steps before each answer; the Help button pulses gently.
- **Scan Now** opens a scan window: three steps (watched folders, installed apps, browsers and
  profiles) show what is being checked, then a summary shows the files, apps and signed-in profiles
  that wait for review, marks the new ones and offers a **Review** button for each.
- **Sign out** on the Browsers page, for every profile with an account. One click opens the official
  Google (Chrome) or Microsoft (Edge) sign-out page in that same profile; two more choices open a
  window of the profile with short steps to clear browsing data (Ctrl+Shift+Delete) or to remove
  the account from the browser. **Scan Browsers** then confirms that the account is gone. A tip
  suggests Guest or InPrivate windows for short-term users. ZamuVault still never reads or deletes
  passwords, cookies or history itself: it only starts the browser, with the profile folder and
  one of the two sign-out addresses, after checking both against the detected profiles.
- A rehearsal of the whole in-app update for development runs (`npm run demo:update`): the
  button appears, the install shows its progress and the app reopens with the What's new window.
  Nothing is downloaded and the Store package does not contain it.

## [2.0.0] - 2026-12-20

The holiday edition and the first version that users receive as an in-app update.

### Added

- In-app updates through the Microsoft Store: a small update arrow in the sidebar (with a progress
  ring) opens an update panel with the download, install and restart steps. The Store downloads the
  Microsoft-signed package, Windows installs it and ZamuVault reopens on the new version. The Store
  always knows the installed version.
- A "What's new" window shown once after any update, also from **Settings → App updates**.
- A first-run setup guide: welcome, language, terms of use (**I agree**), an optional owner PIN and a
  summary.
- Owner PIN entry as boxes with show/hide, and a 5-minute lock after 5 wrong attempts.
- A new holiday logo with a tilted Santa hat and a seasonal greeting on Home (December 1 to January 6).
- A ZamuVault icon on the Desktop: offered at the end of the setup guide and switchable in
  **Settings → Startup and background**. It opens the installed app and keeps working after updates.
- "Open ZamuVault when Windows starts" now uses the package's startup task; an earlier choice is
  carried over once.

### Changed

- ZamuVault is distributed through the Microsoft Store only. The standalone setup, its update feed
  and the GitHub release workflow were removed.
- The executable is now `ZamuVault.exe` with ZamuVault's name and icon in its file properties. The
  package no longer contains Electron's demo app, a debug log, development scripts or unused
  interface languages.

### Fixed

- In the Store package, the sign-in start option was written to a registry key that Windows keeps
  inside the package, so it never started ZamuVault.

## [1.6.1] - 2026-12-16

### Added

- A professional update card in the left sidebar when a newer version is published: version change,
  short note, live progress bar with percentage and megabytes, and one **Update now** action. **Later**
  hides it for that version only.
- A non-dismissible processing screen with the four real steps (download, verify, install, reopen) and a
  100% bar while Windows replaces the files.
- A one-time confirmation on the first launch after an update, showing the new version.
- The update alert also appears as a banner on narrow screens, where the sidebar is a top bar.

### Changed

- The update installs silently and reopens ZamuVault by itself (`/S --force-run --updated`), instead of
  showing the NSIS wizard and waiting for **Finish**.
- The update feed now points at `Zabepro/ZamuVault` on GitHub Releases.

### Fixed

- A failing installer launch returns to the ready state with a retry instead of leaving the app closed.

## [1.6.0] - 2026-12-15

### Added

- In-app updates from a static `update.json` feed with a SHA-256 check, a quiet check 7 seconds after
  launch and every 6 hours, a Windows notification and a Settings card.
- Reports as CSV or a print-ready document, with shift history that can be expanded and cleared.
- Optional owner PIN (salted scrypt hash) for ending or cleaning a shift, disabling protection, removing
  folders, clearing history and importing settings.
- Settings backup and restore, a first-run welcome screen, and tray / Jump List quick actions.
- A branded assisted setup: per-user by default, selectable folder, license page, shortcut choice.

### Changed

- Store installs show a Store-managed channel and open Microsoft Store instead of using the downloader.

## [1.5.0] - 2026-12-08

### Added

- A running shift survives closing ZamuVault, an update, a Windows restart or a crash
  (`active-shift.json`), and files saved while the app was closed are found.
- A reusable Windows helper for browser windows and installed apps, replacing a PowerShell process every
  five seconds.

### Fixed

- Error messages are translated instead of showing English codes in the Kiswahili interface.
- Settings files written with a UTF-8 byte order mark are read correctly.

## [1.4.0] - 2026-12-08

### Added

- The ZamuVault name, logo and icons across the window, tray, installer and Store assets.
- A redesigned Home screen and real Chrome / Edge detection that ignores web apps running in a browser.

## [1.3.0] - 2026-12-08

### Changed

- One flat design system for every page, with light and dark themes.
- A new AppUserModelID and an installer step that keeps shortcut icons correct on updates.

## [1.2.0] - 2026-12-02

### Added

- NSIS packaging, `Build-Setup.ps1`, automatic checks before packaging, and the operator-handover flow
  this project is built around.

[1.6.1]: https://github.com/Zabepro/ZamuVault/releases/tag/v1.6.1
[1.6.0]: https://github.com/Zabepro/ZamuVault/releases/tag/v1.6.0
[1.5.0]: https://github.com/Zabepro/ZamuVault/releases/tag/v1.5.0
[1.4.0]: https://github.com/Zabepro/ZamuVault/releases/tag/v1.4.0
[1.3.0]: https://github.com/Zabepro/ZamuVault/releases/tag/v1.3.0
[1.2.0]: https://github.com/Zabepro/ZamuVault/releases/tag/v1.2.0
