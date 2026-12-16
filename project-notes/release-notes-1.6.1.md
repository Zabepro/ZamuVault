## ZamuVault 1.6.1

Sasisho hili hurahisisha kusasisha ZamuVault: kadi ya sasisho upande wa kushoto, maendeleo ya upakuaji,
na usakinishaji wa kimya unaofungua app upya yenyewe.

This release makes updating ZamuVault effortless: an update card in the left sidebar, live download
progress, and a silent install that reopens the app by itself.

### Mpya / Added

- **Kadi ya sasisho upande wa kushoto** yenye toleo la sasa na toleo jipya, maelezo mafupi, upau wa
  maendeleo wenye asilimia na megabytes, na kitufe kimoja cha **Sasisha sasa**. **Baadaye** huficha
  kadi kwa toleo hilo tu.
- **Skrini ya usakinishaji** isiyofungika yenye hatua nne halisi (kupakua, kuthibitisha, kusakinisha,
  kufungua upya) na upau wa 100%.
- **Uthibitisho wa mara moja** baada ya sasisho, ukionyesha toleo jipya.
- Kadi hiyo hiyo inaonekana kama bango juu ya maudhui kwenye skrini nyembamba.

- **Update card in the left sidebar** with the current and new version, a short note, a progress bar
  with percentage and megabytes, and one **Update now** button. **Later** hides it for that version only.
- **Processing screen** with the four real steps (download, verify, install, reopen) and a 100% bar.
- **One-time confirmation** after the update, showing the new version.
- The same alert appears as a banner above the content on narrow screens.

### Mabadiliko / Changed

- Sasisho hujisakinisha kimya na kufungua ZamuVault upya yenyewe (`/S --force-run --updated`)
  badala ya kuonyesha wizard ya NSIS.
- Chanzo cha sasisho ni `Zabepro/ZamuVault` kwenye GitHub Releases.

- The update installs silently and reopens ZamuVault by itself instead of showing the NSIS wizard.
- The update feed now points at `Zabepro/ZamuVault` on GitHub Releases.

### Marekebisho / Fixed

- Kosa la kuanzisha installer hurudi kwenye hali ya "tayari" na kitufe cha kujaribu tena, badala ya
  kuacha app imefungwa.

- A failing installer launch returns to the ready state with a retry instead of leaving the app closed.

### Pakua / Download

- `ZamuVault-Setup-1.6.1-x64.exe` — Windows 10 1809+ / Windows 11, per-user install.
- `update.json` — the feed that installed copies read from **Settings → App updates**.

The setup is not code-signed, so Windows SmartScreen may show a warning. Choose **More info → Run
anyway**. Store installs are updated by Windows.

**Full changelog:** [CHANGELOG.md](https://github.com/Zabepro/ZamuVault/blob/main/CHANGELOG.md)
