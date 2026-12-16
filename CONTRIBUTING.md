# Contributing

ZamuVault is proprietary software (see [LICENSE](LICENSE)). These notes describe how the project is built
and checked so a change can be reviewed quickly.

## Requirements

- Windows 10 version 1809 or later (the build and the tests use Windows behaviour).
- Node.js 22.12+ or Node.js 24.

## Set up

```powershell
npm ci
npm run lint
npm test
npm run build
npm start
```

`npm start` opens the Electron window against the bundled local service. Data is written to
`%APPDATA%\ZamuVault`, so a development run uses the same profile as an installed copy.

## Before a pull request

- `npm run lint`, `npm test` and `npm run build` must pass. CI runs the same three commands on Windows.
- Keep the interface text in both languages: every string belongs in `src/shared/i18n.ts` under `sw`
  and `en`.
- Do not rename identifiers that saved data or updates depend on: `appId: com.zamuvault.desktop`, the
  NSIS `guid`, `productName`, `executableName`, the `zamudesk:` IPC prefix, `X-ZamuDesk-Access`, and the
  `%APPDATA%\ZamuVault` folder.
- New behaviour needs a test when it can be tested without Windows UI (the service tests live in
  `src/server/*.test.ts`).

## Packaging

```powershell
.\Build-Setup.ps1          # setup\ZamuVault-Setup.exe
.\Build-StorePackage.ps1   # release\ZamuDesk-<version>-x64.msix
.\Publish-Update.ps1 -NotesSw ... -NotesEn ...   # updates\update.json + setup for a release
```

The update feed, the Store identity and the release steps are described in
[`project-notes/UPDATES.md`](project-notes/UPDATES.md) and
[`project-notes/STORE_LISTING.md`](project-notes/STORE_LISTING.md).
