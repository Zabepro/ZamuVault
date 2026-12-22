# Changelog

All notable changes to ZamuVault are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [2.0.5] - 2026-12-22

### Added
- **A forgotten browser account stops the next shift.** When a person signs in to Chrome or Edge and leaves
  without signing out, Start Shift asks for that account to be signed out first. One button opens the
  official sign-out page of every such profile, and ZamuVault watches until the account is gone. It never
  says whose account it is. The local service itself refuses the shift, not only the page.
- **Accounts of this computer stay.** Accounts that were here before ZamuVault first checked are never
  touched. The owner can add another one, with the owner PIN when it is set.
- **End Shift lists the accounts still signed in** and the files that wait, and can delete the files for good.
- Start Shift offers the Chrome and Edge check when it is off.

- An account of this computer that signs out is no longer one: signed in again, it must sign out or be kept.
- Two accounts that look the same once masked are told apart by a short fingerprint, never by the address.

### Security
- Between shifts, no profile or account names are given to the page.
- With an account still signed in, switching the browser check off needs the owner PIN.

## [2.0.4] - 2026-12-22

### Security
- **Past shifts need the owner PIN.** When a PIN is set, the shift history, its activity records, the
  names of earlier shift holders and the settings backup open only with it. They lock again after five
  minutes, when Reports is left, when a shift starts or ends, and when Windows locks. The local service
  itself holds the data back, not only the page. Without a PIN, Reports says that anyone can see them.
- **The Assistant starts fresh at every shift change**, so nobody sees the questions of the person before.

### Fixed
- The activity record of a finished shift opened empty although its events were saved.

## [2.0.3] - 2026-12-22

### Changed
- **Updates show up sooner.** ZamuVault now checks the Microsoft Store quietly when its window is
  opened or focused, after sleep or unlock (at most every 20 minutes) and at least once an hour,
  instead of only at launch and every six hours. A new version shows the update button by itself.
- **Browsers show the profile that is really open.** ZamuVault used to list every profile that had
  ever signed in as soon as the browser was open. It now reads which profile each window belongs to.
  Only profiles opened during the shift wait for review; the others are listed on request.
- **Sign out** is a short guide that shows one step at a time, ends with a check that the account is
  gone, and works on the whole profile. The Browsers page has one row per profile with its accounts.
  Edge now uses the Microsoft page that confirms the sign-out; the old one stayed empty.
- **A new printed report** with a preview, a choice of parts, page numbers, browsers used in the
  shift and handover signatures.

- **A new look.** A branded sidebar, key numbers at the top of Apps and Reports, folder
  tiles that filter the Review list, one card for browser status, and Settings that show one section
  at a time. The handover score on Home now counts the same checks as the list below it.

- **One button for updates.** A cloud appears when an update is ready. One press starts it, and the button
  itself becomes a disc that fills up until the new version is in. The side panel is gone; **Settings →
  App updates** has the details.

- **The auto-lock countdown** is a full-screen clock. The number, the hand and the tick now move at the
  same instant, one mark for each second, and the sound can be switched off.

- **A new Assistant.** A small character stands at the bottom right of the window instead of the Help
  button. Its eyes follow the cursor. It can be picked up, and it always goes home by itself: down with a
  parachute, or back from the side with its rocket. The chat is simpler: a greeting, the question box, and
  short answers with **More** for the details.
- **An Assistant that knows the idea of ZamuVault.** It explains how the whole system works, who it is for
  and how it differs from an antivirus, and it advises the next step from the state of the computer. It
  understands small typing mistakes, two questions in one message, and "more", "take me there" and "in
  English" after an answer. A question that is not about ZamuVault gets a kind reply that says where to
  find help.
- **What's new after an update** is a small window with three short lines.
- **A longer auto-lock time during a shift needs the owner PIN.** A shorter one stays free.

### Added
- **Who holds the shift.** Starting a shift asks for a name (optional). It is shown during the shift, in
  the history, the activity record, the CSV and the printed report, and stays on this computer.
- **A first start in steps.** One question on each page (language and look, terms, folders, auto-lock, PIN,
  opening with Windows) with Back and Continue. A last page lists the answers, each with **Change**;
  nothing is saved and ZamuVault does not open before it is confirmed.
- **Owner PIN** is now also needed to stop ZamuVault from opening with Windows.
- **Clear notifications**, one at a time or all together. Files and apps are not touched.
- **Save PDF** for the shift report, without going through the print dialog.
- **Files saved while ZamuVault was closed** during a shift are marked "While closed", share one
  notification, and the report says when ZamuVault was not running.
- **Files saved between two shifts** (up to 24 hours apart) are shown in the next shift, marked
  "Before this shift".
- **The usual folders are watched from the start**: Downloads, Desktop, Documents, Pictures, Videos
  and Music. An update turns them on once for existing installs; Downloads stays off if the owner had
  turned it off. New files show up within about two seconds.
- **Windows safety settings.** During a shift ZamuVault compares the firewall, virus protection, Tamper Protection, UAC,
  Remote Desktop, startup programs, proxy, DNS, hosts file and default browser with how they were at
  the start, reports changes, and marks what is unsafe. It never changes a setting itself.
  Firewalls from other makers, office policies and UAC set to "Never notify" are recognised.
- **Uninstalled apps** are reported, not only new ones.
- **Activity record.** Every event of a shift is kept with its time (files, apps, settings, browsers,
  accounts, locks, sleep, wrong PIN). It has filters, is kept for past shifts, and is part of the
  printed report and the CSV. Names and times only.

### Fixed
- **Files that are already gone leave the review list.** A file deleted or moved outside ZamuVault
  stayed in the list, could not be removed, and stopped **End shift** when pending files were to be
  deleted. It is now marked as removed within a few seconds, and removing it succeeds.
- A file restored from the Recycle Bin during a shift waits for review again.
- The remove dialog closes after a failure, so the error message can be read.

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
