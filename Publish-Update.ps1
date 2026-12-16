[CmdletBinding()]
param(
    [string]$Version,
    [string[]]$NotesSw = @(),
    [string[]]$NotesEn = @(),
    [string]$BaseUrl,
    [switch]$SkipBuild
)

# Publishes a new ZamuVault version to the in-app update feed.
#
#   1. builds setup\ZamuVault-Setup.exe (unless -SkipBuild is given)
#   2. copies it to updates\ZamuVault-Setup-<version>-x64.exe
#   3. writes updates\update.json with the version, notes, size and SHA-256
#
# Upload both files of the `updates` folder to the release page, and the "Check for updates" button in
# ZamuVault finds the new version. See project-notes/UPDATES.md.

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$package = Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json
if (!$Version) { $Version = $package.version }
if ($Version -notmatch '^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$') {
    throw "Version '$Version' must look like 1.6.1 (or 1.6.1-beta.1)."
}
if ($Version -ne $package.version) {
    Write-Warning "package.json says $($package.version), but $Version was requested. Bump package.json first so the installed app reports the same version."
}
if (!$BaseUrl) {
    $BaseUrl = "https://github.com/Zabepro/ZamuVault/releases/download/v$Version"
}
$BaseUrl = $BaseUrl.TrimEnd('/')

if (!$SkipBuild) {
    Write-Host "==> Build ZamuVault $Version" -ForegroundColor Cyan
    & (Join-Path $PSScriptRoot 'Build-Setup.ps1')
    if ($LASTEXITCODE -ne 0) { throw "Build-Setup.ps1 failed (exit code $LASTEXITCODE)." }
}

$setup = Join-Path $PSScriptRoot 'setup\ZamuVault-Setup.exe'
if (!(Test-Path -LiteralPath $setup -PathType Leaf)) {
    throw "No installer at $setup. Run Build-Setup.ps1 first."
}

$updatesFolder = Join-Path $PSScriptRoot 'updates'
New-Item -ItemType Directory -Path $updatesFolder -Force | Out-Null
$fileName = "ZamuVault-Setup-$Version-x64.exe"
$published = Join-Path $updatesFolder $fileName
Copy-Item -LiteralPath $setup -Destination $published -Force

$item = Get-Item -LiteralPath $published
$hash = (Get-FileHash -LiteralPath $published -Algorithm SHA256).Hash.ToLowerInvariant()

$manifest = [ordered]@{
    version    = $Version
    releasedAt = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    notes      = [ordered]@{
        sw = @($NotesSw)
        en = @($NotesEn)
    }
    url        = "$BaseUrl/$fileName"
    size       = $item.Length
    sha256     = $hash
}
$json = $manifest | ConvertTo-Json -Depth 6
$manifestFile = Join-Path $updatesFolder 'update.json'
# Written without a byte order mark: the app reads this file as plain UTF-8 JSON.
[System.IO.File]::WriteAllText($manifestFile, $json, (New-Object System.Text.UTF8Encoding($false)))

$sizeMb = [math]::Round($item.Length / 1MB, 1)
Write-Host ''
Write-Host "ZamuVault $Version update feed is ready ($sizeMb MB):" -ForegroundColor Green
Write-Host "  $manifestFile"
Write-Host "  $published"
Write-Host ''
Write-Host 'Next steps:' -ForegroundColor Cyan
Write-Host "  1. Create a release named 'v$Version' that contains both files above."
Write-Host "  2. Check that $BaseUrl/$fileName opens in a browser."
Write-Host "  3. Open ZamuVault > Settings > App updates > Check for updates."
Write-Host ''
Write-Host 'With the GitHub CLI:'
Write-Host "  gh release create v$Version `"$published`" `"$manifestFile`" --title `"ZamuVault $Version`" --notes `"...`""
