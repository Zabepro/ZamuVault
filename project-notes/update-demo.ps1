[CmdletBinding()]
param(
    [int]$Port = 46123,
    [string]$DemoVersion = '1.7.0-demo',
    [switch]$LeaveServerRunning
)

# Shows the in-app updater working on this PC without publishing anything.
#
# It serves a small update feed from 127.0.0.1 that announces $DemoVersion and points at a copy of
# setup\ZamuVault-Setup.exe, then starts the installed ZamuVault with ZAMUVAULT_UPDATE_FEED pointing at
# that feed. The banner, the release notes, the download progress, verification and automatic restart
# behave exactly as they will after the real release is uploaded.
#
# The setup is the current build, so installing the demo returns the app to its current version.

$ErrorActionPreference = 'Stop'
$keepServer = $false
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot

$setup = Join-Path $projectRoot 'setup\ZamuVault-Setup.exe'
if (!(Test-Path -LiteralPath $setup -PathType Leaf)) {
    throw "No installer at $setup. Run .\Build-Setup.ps1 first."
}
$exe = Join-Path $env:LOCALAPPDATA 'Programs\zamuvault\ZamuVault.exe'
$installKey = 'HKCU:\Software\34d25f1b-26ff-5c92-8bef-502d4fe7d6ea'
if (Test-Path -LiteralPath $installKey) {
    $installLocation = (Get-ItemProperty -LiteralPath $installKey -ErrorAction SilentlyContinue).InstallLocation
    if ($installLocation) { $exe = Join-Path $installLocation 'ZamuVault.exe' }
}
if (!(Test-Path -LiteralPath $exe -PathType Leaf)) {
    throw "ZamuVault is not installed for this user (looked for $exe). Run .\setup\ZamuVault-Setup.exe first."
}

$feedFolder = Join-Path $env:TEMP 'ZamuVault-update-demo'
if (Test-Path -LiteralPath $feedFolder) {
    Remove-Item -LiteralPath $feedFolder -Recurse -Force
}
New-Item -ItemType Directory -Path $feedFolder -Force | Out-Null

$fileName = "ZamuVault-Setup-$DemoVersion-x64.exe"
$published = Join-Path $feedFolder $fileName
Copy-Item -LiteralPath $setup -Destination $published -Force
$item = Get-Item -LiteralPath $published
$hash = (Get-FileHash -LiteralPath $published -Algorithm SHA256).Hash.ToLowerInvariant()

$manifest = [ordered]@{
    version    = $DemoVersion
    releasedAt = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    notes      = [ordered]@{
        sw = @(
            'Huu ni onyesho la sasisho la ZamuVault kwenye kompyuta hii.',
            'Bofya "Sasisha sasa" kuona maendeleo; ZamuVault itathibitisha, itajifunga na itafunguka upya yenyewe.'
        )
        en = @(
            'This is a demonstration of the ZamuVault updater on this PC.',
            'Press "Update now" to see progress; ZamuVault then verifies, closes and reopens by itself.'
        )
    }
    url        = "http://127.0.0.1:$Port/$fileName"
    size       = $item.Length
    sha256     = $hash
}
[System.IO.File]::WriteAllText(
    (Join-Path $feedFolder 'update.json'),
    ($manifest | ConvertTo-Json -Depth 6),
    (New-Object System.Text.UTF8Encoding($false))
)

$serverScript = Join-Path $feedFolder 'server.js'
$serverCode = @'
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const folder = process.env.DEMO_FEED_DIR;
const port = Number(process.env.DEMO_PORT);
http.createServer((request, response) => {
  const name = decodeURIComponent((request.url || '/').split('?')[0]).replace(/^\/+/, '') || 'update.json';
  const file = path.join(folder, name);
  fs.readFile(file, (error, data) => {
    if (error) { response.writeHead(404); response.end('not found'); return; }
    response.writeHead(200, {
      'Content-Type': name.endsWith('.json') ? 'application/json' : 'application/octet-stream',
      'Content-Length': data.length,
    });
    response.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log('demo feed on http://127.0.0.1:' + port));
'@
[System.IO.File]::WriteAllText($serverScript, $serverCode, (New-Object System.Text.UTF8Encoding($false)))

$env:DEMO_FEED_DIR = $feedFolder
$env:DEMO_PORT = "$Port"
$server = Start-Process -FilePath 'node' -ArgumentList @($serverScript) -PassThru -WindowStyle Hidden
Start-Sleep -Milliseconds 900

try {
    try {
        $feed = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/update.json" -TimeoutSec 5
        Write-Host "Demo feed ready: version $($feed.version)" -ForegroundColor Green
    } catch {
        throw "The demo feed did not start on port $Port. Choose another port with -Port."
    }

    $running = Get-Process ZamuVault -ErrorAction SilentlyContinue
    if ($running) {
        Write-Host 'Closing the running ZamuVault so it picks up the demo feed...' -ForegroundColor Yellow
        $running | Stop-Process
        Start-Sleep -Seconds 2
    }

    $env:ZAMUVAULT_UPDATE_FEED = "http://127.0.0.1:$Port/update.json"
    Start-Process -FilePath $exe
    $installedVersion = (Get-Content -LiteralPath (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json).version
    Write-Host ''
    Write-Host 'ZamuVault is starting with the demo update feed.' -ForegroundColor Cyan
    Write-Host '  - The update card appears in the left sidebar about 7 seconds after launch.'
    Write-Host '  - Or open Settings > App updates to see the version, notes and actions.'
    Write-Host "  - After you press `"Sasisha sasa`", the setup is verified, installed silently and ZamuVault reopens by itself (build $installedVersion)."
    Write-Host '  - The demo feed announces a higher version than the build it serves, so the card returns after the restart. That is expected.'
    Write-Host ''
    if ($LeaveServerRunning) {
        $keepServer = $true
        Write-Host "The local update feed is staying open for the preview. Stop it with: Stop-Process -Id $($server.Id)"
    } else {
        Read-Host 'Press Enter to stop the demo feed'
    }
} finally {
    if ($server -and !$server.HasExited -and !$keepServer) { Stop-Process -Id $server.Id -Force }
    Remove-Item Env:\DEMO_FEED_DIR -ErrorAction SilentlyContinue
    Remove-Item Env:\DEMO_PORT -ErrorAction SilentlyContinue
    Remove-Item Env:\ZAMUVAULT_UPDATE_FEED -ErrorAction SilentlyContinue
    if ($keepServer) {
        Write-Host 'Demo feed remains available for the preview.' -ForegroundColor Cyan
    } else {
        Write-Host 'Demo feed stopped.' -ForegroundColor Cyan
    }
}
