# winget manifest (draft)

`winget` (Windows Package Manager) installs apps from the `winget-pkgs` community repository. This
folder holds a ready-to-fill manifest for the NSIS installer (`setup\ZamuVault-Setup.exe`). The
Microsoft Store MSIX is separate and does not need a winget manifest.

## Before submitting

1. Host `setup\ZamuVault-Setup.exe` at a stable HTTPS URL, for example a GitHub Release tagged
   `v1.6.0`. Winget requires a public download URL that does not need a login.
2. Replace every `<owner>/<repo>` placeholder in the three YAML files.
3. Compute the SHA256 and put it in `ZamuVault.ZamuVault.installer.yaml`:

   ```powershell
   Get-FileHash .\setup\ZamuVault-Setup.exe -Algorithm SHA256
   ```

4. Check the package identifier `ZamuVault.ZamuVault` is free in the
   [winget-pkgs repository](https://github.com/microsoft/winget-pkgs/tree/master/manifests/z/ZamuVault)
   (or pick a publisher prefix you own).
5. Validate locally (Windows 10 1809+ with App Installer / winget):

   ```powershell
   winget validate --manifest .\project-notes\winget
   winget install --manifest .\project-notes\winget
   ```

6. Copy the three files to `manifests/z/ZamuVault/ZamuVault/1.6.0/` in a fork of
   `microsoft/winget-pkgs` and open a pull request. The automated validation pipeline checks the URL,
   hash, installer type and silent install.

## Notes

- `InstallerType: nullsoft` and `Scope: user` match the per-user NSIS setup built by
  `Build-Setup.ps1`. The installer keeps `%APPDATA%\ZamuVault` on update and uninstall.
- The setup is currently not code-signed. Winget accepts unsigned installers, but Windows SmartScreen
  may warn until the setup is signed with an EV or standard code-signing certificate.
- For every new release, add a new version folder with the new version number and new SHA256. Do not
  edit old version folders.
