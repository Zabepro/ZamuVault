# Changelog

All notable changes to ZamuVault are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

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
