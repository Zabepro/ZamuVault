# Security

ZamuVault is a local Windows desktop app. It has no server, no account and no telemetry: settings,
shift history and browser labels stay in `%APPDATA%\ZamuVault` on the computer.

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately to the repository owner with:

- the ZamuVault version (shown in Settings and About),
- Windows version,
- what an attacker could do, and
- the shortest steps that reproduce it.

You will get an acknowledgement, and a fix will be prepared before any public description.

## Scope

In scope:

- the local service and its access token, the loopback-only HTTP surface, and the desktop bridge;
- reading of browser profiles (display names and masked accounts only), the Windows helper, and the
  owner PIN (salted scrypt hash);
- the in-app updater: feed validation, HTTPS-only downloads, size limits and the SHA-256 check.

Out of scope:

- a person with administrator rights reading files directly from the user profile;
- the Microsoft Store channel, which Windows and Partner Center maintain;
- reports about the setup being unsigned (Windows SmartScreen may warn on the standalone setup).

## Supported versions

Only the newest released version receives fixes. Update from inside the app
(**Settings → App updates → Update now**) or install the newest setup from the release page.
