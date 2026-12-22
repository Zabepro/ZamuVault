# ZamuVault – Microsoft Store listing kit

This folder is for the Partner Center submission of the Windows (MSIX) app. The existing Partner
Center product was created as **ZamuDesk** (Store ID `9PJ2RTB3QJDJ`, Submission 1 on 03/12/2026,
unavailable on the Store). The app itself has been called **ZamuVault** since stage 3, so the listing
below uses ZamuVault. The product identity (package name, publisher) never changes.

## 0. Values needed before the package can be built

From Partner Center → **Product management** → **Product Identity**, copy these exactly:

1. **Package/Identity/Name** (for example `12345ZamuDesk.ZamuVault`)
2. **Package/Identity/Publisher** (the full `CN=...` value)
3. **Package/Properties/PublisherDisplayName**

Also open **Manage app names** and reserve **ZamuVault** (or confirm it is already reserved), because the
manifest display name is `ZamuVault`. No code-signing certificate is needed for a Store MSIX.

## 1. Product identity (copy from Partner Center → Product Identity)

| Field | Partner Center name | Used in |
| --- | --- | --- |
| Package name | `Package/Identity/Name` (for example `XXXX.ZamuDesk`) | `.\Build-StorePackage.ps1 -PackageName` |
| Publisher | `Package/Identity/Publisher` (`CN=...`) | `-Publisher` |
| Publisher display name | `Package/Properties/PublisherDisplayName` | `-PublisherDisplayName` |

Never upload the validation package (`release\ZamuVault-*-x64-validation.msix`). It uses
`ZamuDesk.Validation` / `CN=ZamuDesk Validation` and is only for local testing.

## 2. Store name

1. Partner Center → **Manage app names** → reserve **ZamuVault** (if it is free) and choose it for the
   submission. The listing name is separate from the package identity; no rebuild is needed for it.
2. To make the product available again: **Pricing and availability** → set the markets (for example
   Tanzania and all other markets) and availability to **available** → Save. The **Make product
   available** button on the overview opens the same place.

## 3. Build the package to submit

Install the Windows SDK, or download only the packaging tools (no admin needed):

```powershell
$dir = '.cache\windows-sdk-buildtools'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.windows.sdk.buildtools/10.0.28000.3231/microsoft.windows.sdk.buildtools.10.0.28000.3231.nupkg' -OutFile "$dir\tools.nupkg"
Expand-Archive "$dir\tools.nupkg" -DestinationPath "$dir\extracted" -Force
```

`Build-StorePackage.ps1` finds `makeappx.exe` there automatically, or use `-MakeAppxPath`.

Version in `package.json` must be higher than the version already published (the live version is
`1.6.2.0`, so this package is `2.0.0.0`).

```powershell
.\Build-StorePackage.ps1 `
  -PackageName '<Package/Identity/Name>' `
  -Publisher 'CN=<publisher>' `
  -PublisherDisplayName '<PublisherDisplayName>'
```

- **Do not sign the Store package.** Microsoft re-signs MSIX/AppX packages with a Microsoft
  certificate after certification, so Partner Center does not need a `.pfx` or certificate thumbprint.
  An unsigned MSIX is the normal Store submission.
- Signing (`-CertPath` + `-CertPassword`, or `-CertThumbprint`) is only for installing the same package
  outside the Store (sideloading/enterprise), where the certificate subject must match the Publisher.
- `DisplayName` in the manifest is `ZamuVault`. Reserve **ZamuVault** under **Manage app names** and use
  it as the product display name, otherwise package validation fails even though the identity name is
  still `ZamuDesk...`.
- Test the generated `release\ZamuVault-2.0.0-x64.msix` on Windows 10 and 11 (install, open, start a
  shift) before uploading. For local install, use a self-signed test certificate; never upload that
  signed copy to the Store.

## 4. Submit an update

1. Partner Center → **Start update** (the blue button on the Overview).
2. **Packages** → upload the **unsigned** `ZamuVault-2.0.0-x64.msix` → wait for **Package validation**
   to pass.
3. **Store listing** → set the product name to **ZamuVault** (a reserved name), then update the
   descriptions, screenshots and logo (below).
4. **Pricing and availability** → **Make product available**, select the markets (for example Tanzania
   and all other markets), then Save.
5. **Submit** and wait for certification (usually 1–3 working days). After publishing, the Store signs
   the package and handles updates automatically.

### What's new in this version (Partner Center field)

2.0.5 — Kiswahili:

> Mtu akisahau kutoka kwenye akaunti yake ya Chrome au Edge, zamu mpya inasubiri mpaka itoke. Jina lake halionyeshwi.
> Akaunti za mmiliki zinabaki, na zinalindwa kwa PIN.
> Maliza Zamu inaonyesha akaunti ambazo hazijatoka na faili zinazosubiri, na inaweza kuzifuta kabisa.

2.0.5 — English:

> If someone forgets to sign out of Chrome or Edge, a new shift waits until that account is signed out. It never shows whose it is.
> The owner's accounts stay, protected by the owner PIN.
> End Shift lists the accounts still signed in and the files that wait, and can delete the files for good.

2.0.4 — Kiswahili:

> Zamu zilizopita sasa zinalindwa kwa PIN ya mmiliki: majina, kumbukumbu na nakala rudufu havionekani kwa mtu anayefuata.
> Kumbukumbu za kila zamu iliyokamilika zinafunguka zikiwa na matukio na saa zake.
> Mazungumzo na Msaidizi yanafutika zamu inapoanza au kuisha.

2.0.4 — English:

> Past shifts are now protected by the owner PIN: names, records and the settings backup are hidden from the next person.
> The record of every finished shift opens, with its events and their times.
> The chat with the Assistant is erased when a shift starts or ends.

2.0.3 — Kiswahili:

> Msaidizi mpya: roboti mdogo chini kulia (au F1) anayejibu maswali kuhusu ZamuVault na kukushauri hatua inayofuata, bila mtandao.
> ZamuVault sasa inaangalia mipangilio ya usalama ya Windows wakati wa zamu, kama firewall na kinga ya virusi, na kukujulisha ikibadilika.
> Zamu inaweza kuwa na jina la anayeishika, na kumbukumbu ya matukio na saa zake. Ripoti mpya ya PDF.
> Mwonekano mpya, mwongozo rahisi wa kuanza, na folda za kawaida za Windows zinafuatiliwa tangu mwanzo.

2.0.3 — English:

> A new Assistant: a small robot at the bottom right (or F1) answers questions about ZamuVault and advises the next step, with no internet.
> ZamuVault now watches Windows safety settings during a shift, such as the firewall and virus protection, and tells you when one changes.
> A shift can carry the name of the person who holds it, with a record of events and their times. A new PDF report.
> A new look, a simpler first start, and the usual Windows folders watched from the beginning.

2.0.2 — Kiswahili:

> Msaidizi wa ZamuVault: bonyeza Msaada (au F1) na uulize lolote kuhusu ZamuVault, kwa Kiswahili au
> Kiingereza. Majibu yanatoka ndani ya kompyuta, bila mtandao. Kitufe kipya cha Sasisha juu kulia,
> chenye alama ya wingu; sasisho linaonyesha hatua na asilimia, kisha ZamuVault inajifungua upya.
> Kagua Sasa inaonyesha hatua za ukaguzi na muhtasari wa vilivyopatikana. Kwenye Vivinjari, kitufe
> kipya cha Toka kinamsaidia mtumiaji kutoka kwenye Google au Microsoft moja kwa moja.

2.0.2 — English:

> ZamuVault Assistant: press Help (or F1) and ask anything about ZamuVault, in Swahili or English.
> Answers come from the computer itself, with no internet. A new Update button with a cloud icon at
> the top right; updating shows the steps and a percentage, then ZamuVault reopens by itself.
> Scan Now shows the scan steps and a summary of what it found. On Browsers, a new Sign out button
> helps a person sign out of Google or Microsoft straight from ZamuVault.

2.0.0:

Kiswahili:

> Toleo la Krismasi. Sasisho sasa linafanyika ndani ya ZamuVault na app inajifungua upya yenyewe.
> Mwongozo mpya wa kuanza (lugha, makubaliano ya matumizi, PIN), PIN imara zaidi, nembo ya sikukuu,
> na chaguo la kuanza na Windows limerekebishwa.

English:

> Holiday edition. Updates now happen inside ZamuVault and the app reopens by itself. A new setup
> guide (language, terms of use, PIN), a stronger owner PIN, a holiday logo, and a fixed "start with
> Windows" option.

## 5. Listing assets

| Asset | Requirement | Where it comes from |
| --- | --- | --- |
| Store logo | 300×300 PNG, transparent background | `packaging\Assets\StoreListingLogo.png` (drawn by `packaging/make-logo.py`) |
| Screenshots (desktop) | 1366×768 or larger, PNG; at least 1, up to 10 | Capture the installed app (see below) |
| Promotional art (optional) | 720×1080 or 1080×1920 | Optional for MSIX/PWA |
| Package tiles | 44, 150, 310, wide 310×150 + scale variants | `packaging\Assets\` (already included) |

Screenshot set to capture (Kiswahili and/or English, light theme reads best in the Store):

1. Home during an active shift (status banner, checklist, activity).
2. Review (Ukaguzi) with a few pending files and the real file icons.
3. End-shift wizard (Maliza Zamu).
4. Programu (new apps list).
5. Vivinjari (Chrome/Edge status and privacy promises).
6. Ripoti (summary tiles, history, export/print buttons).
7. Mipangilio (appearance, owner PIN, backup section).

Capture from the installed build at 100% scaling, window maximised (1920×1080 screen gives
1920×1080 screenshots; 1366×768 also accepted). Do not use mock screenshots with test data that
contains real-looking personal paths — use a clean demo PC or the `ZAMUVAULT_DATA_DIR` development
folder.

## 6. Listing text (copy/paste)

### Kiswahili

**Jina:** ZamuVault

**Maelezo mafupi (short description, ≤ 270 herufi):**
> Usimamizi salama wa zamu kwenye kompyuta inayotumiwa kwa pamoja. Kagua faili na programu mpya, funga vivinjari na kabidhi PC safi kwa mtu anayefuata.

**Maelezo (description):**
> ZamuVault ni msaidizi wa Windows kwa maduka ya mtandao, maofisi ya pamoja na kompyuta zinazotumiwa na watu wengi. Anza zamu, kisha programu ifuatilie kila kitu muhimu kinachobadilika kwenye kompyuta hadi zamu ifungwe.
>
> **Faili mpya:** Faili zinazojitokeza kwenye Downloads na folda unazochagua zinaonekana kwenye Ukaguzi. Unaweza kuziacha, kuzihamisha kwenye Recycle Bin au kuzifuta kwa uthibitisho.
>
> **Programu na vivinjari:** Programu mpya zilizosakinishwa na akaunti zinazoingia kwenye Chrome au Edge zinaonekana kwenye orodha. Kitufe cha **Toka** kinafungua ukurasa rasmi wa kutoka wa Google au Microsoft kwenye wasifu huo huo. ZamuVault haisomi manenosiri, cookies wala historia ya kivinjari.
>
> **Kujifunga kiotomatiki:** Baada ya muda usio na matumizi, onyo linaonekana kisha Windows inafunga skrini yenyewe.
>
> **Zamu inaendelea:** Hata ZamuVault ikifungwa au kompyuta izimwe, zamu inayoendelea inahifadhiwa na kuendelea mara inapofunguliwa.
>
> **Usalama wa Windows:** Wakati wa zamu, ZamuVault inaangalia mipangilio kama firewall, kinga ya virusi na Remote Desktop, na inakujulisha ikibadilika. Haibadilishi mpangilio wowote yenyewe.
>
> **Jina na kumbukumbu za zamu:** Unaweza kuandika jina la anayeshika zamu. Matukio ya zamu yanahifadhiwa na saa zake, kwenye kompyuta hiyo tu.
>
> **Msaidizi wa ZamuVault:** Bofya roboti mdogo chini kulia (au F1) na uulize kuhusu ZamuVault. Anajibu kwa Kiswahili au Kiingereza kulingana na hali ya kompyuta, na anashauri hatua inayofuata.
>
> **Sasisho kwa mbofyo mmoja:** Toleo jipya likitoka, kitufe cha Sasisha kinaonekana juu kulia. Zamu inayoendelea haipotei.
>
> **Ripoti na faragha:** Ripoti za zamu zinaweza kuhifadhiwa kwa CSV au kuchapishwa/kuhamishiwa PDF. Data yote inabaki kwenye kompyuta yako — hakuna akaunti, hakuna cloud.
>
> Inapatikana kwa Kiswahili na Kiingereza, na ina hali ya mwanga na giza.

**Vipengele (features, one per line, ≤ 200 herufi):**
- Fuatilia faili mpya kwenye folda ulizochagua wakati wa zamu
- Orodha ya programu mpya zilizosakinishwa au kuondolewa
- Arifa mipangilio ya usalama ya Windows ikibadilika
- Jina la anayeshika zamu na kumbukumbu za matukio
- Onyo la akaunti zinazoingia kwenye Chrome na Edge bila kusoma manenosiri
- Kitufe cha Toka: mtoe mtumiaji kwenye Google au Microsoft moja kwa moja
- Kujifunga kiotomatiki kwa muda usio na matumizi
- Zamu inaendelea hata baada ya programu kufungwa au kuanzishwa upya
- Ripoti za CSV, kuchapisha na kuhamisha PDF
- Arifa za Windows na menyu ya tray kwa vitendo vya haraka
- Msaidizi wa ZamuVault: uliza lolote kuhusu programu (F1)
- Sasisho ndani ya programu kwa mbofyo mmoja kupitia Microsoft Store
- Data yote inabaki kwenye kompyuta (faragha kamili)
- Kiswahili na Kiingereza, mwanga na giza

### English

**Name:** ZamuVault

**Short description (≤ 270 characters):**
> Safe shift handover for shared Windows PCs. Review new files and apps, close browsers and hand over a clean computer to the next person.

**Description:**
> ZamuVault is a Windows assistant for internet cafés, shared offices and computers used by several people. Start a shift and let the app track what matters on the PC until the shift is closed.
>
> **New files:** Files that appear in Downloads and the folders you choose are listed in Review. Keep them, move them to the Recycle Bin or delete them after confirmation.
>
> **Apps and browsers:** Newly installed apps and accounts signed in to Chrome or Edge are listed. The **Sign out** button opens the official Google or Microsoft sign-out page in that same profile. ZamuVault never reads passwords, cookies or browser history.
>
> **Auto-lock:** After the idle time you choose a warning appears, then Windows locks the screen by itself.
>
> **Shifts survive restarts:** Even if ZamuVault closes or the computer restarts, the running shift is saved and continues when the app opens again.
>
> **Windows safety:** During a shift ZamuVault watches settings such as the firewall, virus protection and Remote Desktop, and tells you when one changes. It never changes a setting itself.
>
> **Names and records:** You can type who holds the shift. The events of a shift are kept with their times, on that computer only.
>
> **ZamuVault Assistant:** Select the small robot at the bottom right (or press F1) and ask about ZamuVault. It answers in Swahili or English using the live state of the PC, and advises the next step.
>
> **One-click updates:** When a new version is out, an Update button appears at the top right. A running shift is kept.
>
> **Reports and privacy:** Save shift reports as CSV or print/save them as PDF. All data stays on this computer — no accounts, no cloud.
>
> Available in Swahili and English, with light and dark themes.

**Features:**
- Track new files in the folders you choose during a shift
- List newly installed and uninstalled apps
- Alerts when a Windows safety setting changes
- The name of the shift holder and a record of events
- Alerts for accounts signed in to Chrome and Edge, never passwords
- Sign out button: sign a person out of Google or Microsoft in one click
- Auto-lock after idle time with a warning
- Shifts continue after the app closes or restarts
- CSV reports, print and save as PDF
- Windows notifications and tray quick actions
- ZamuVault Assistant: ask anything about the app (F1)
- One-click in-app updates through the Microsoft Store
- All data stays on the computer (privacy by design)
- Swahili and English, light and dark themes

## 7. Other listing fields

- **Category:** Business (or Utilities & tools if Business is not offered for your account).
- **Support URL / Privacy policy URL:** host the text of `project-notes/PRIVACY.md`.
- **Age rating:** complete the questionnaire (no user-generated content, no ads, no purchases).
- **Pricing:** Free. No in-app purchases, no add-ons.
- **System requirements:** Windows 10 version 1809 (build 17763) or later, Windows 11, x64.
- **Copyright:** © 2026 ZamuVault.

## 8. Common reasons the first upload looked wrong

1. Old submission (03/12/2026) was made before the ZamuVault rename and the 1.2–1.6 redesign, so
   the Store showed the old ZamuDesk app and old icon.
2. The validation MSIX has a different identity (`ZamuDesk.Validation`) and a different Publisher.
3. Missing screenshots, a 300×300 Store logo and a description in the listing.
4. Availability not set to available, so the product showed "Unavailable on Store".
