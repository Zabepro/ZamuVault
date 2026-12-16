[CmdletBinding()]
param(
    [int]$Port = 46123,
    [string]$DemoVersion,
    [switch]$LeaveServerRunning
)

# Builds the next local preview and serves it to this PC through the in-app updater.
#
# Each run increments the local preview version, builds the installer, and serves a local-only feed.
# Nothing is uploaded to GitHub or installed until the user presses Update now.

$ErrorActionPreference = 'Stop'
$keepServer = $false
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot

$previousServers = @(
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
        Where-Object { $_.CommandLine -match 'ZamuVault-update-demo[\\/]server\.js' }
)
foreach ($previousServer in $previousServers) {
    Stop-Process -Id $previousServer.ProcessId -Force -ErrorAction Stop
    Write-Host "Stopped the previous local preview server (PID $($previousServer.ProcessId))."
}

$packagePath = Join-Path $projectRoot 'package.json'
$packageVersion = (Get-Content -LiteralPath $packagePath -Raw | ConvertFrom-Json).version
if (!$DemoVersion) {
    if ($packageVersion -match '^(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)-preview\.(?<sequence>\d+)$') {
        $DemoVersion = "$($Matches.major).$($Matches.minor).$($Matches.patch)-preview.$([int]$Matches.sequence + 1)"
    } elseif ($packageVersion -match '^(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)$') {
        $DemoVersion = "$($Matches.major).$($Matches.minor).$([int]$Matches.patch + 1)-preview.1"
    } else {
        throw "Cannot create a preview from package version '$packageVersion'."
    }
    & npm.cmd version $DemoVersion --no-git-tag-version --ignore-scripts
    if ($LASTEXITCODE -ne 0) { throw "Could not set preview version $DemoVersion." }
} elseif ($DemoVersion -ne $packageVersion) {
    throw "Preview version '$DemoVersion' must match package.json version '$packageVersion'."
}

$installedVersion = (Get-Content -LiteralPath $packagePath -Raw | ConvertFrom-Json).version
if ($DemoVersion -ne $installedVersion) {
    throw "Preview version '$DemoVersion' must match package.json version '$installedVersion'."
}

$buildScript = Join-Path $projectRoot 'Build-Setup.ps1'
$date = Get-Date
if ($date.Month -eq 12 -or ($date.Month -eq 1 -and $date.Day -le 6)) {
    & $buildScript -SeasonalBranding
} else {
    & $buildScript
}
if ($LASTEXITCODE -ne 0) { throw 'The preview installer build failed.' }

$setup = Join-Path $projectRoot 'setup\ZamuVault-Setup.exe'
if (!(Test-Path -LiteralPath $setup -PathType Leaf)) {
    throw "The preview setup was not created at $setup."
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
            'Kisakinishi sasa kinaonyesha eneo na hatua za usakinishaji kupitia Show details.',
            'Skrini ya processing imeondolewa; ZamuVault inafunguka moja kwa moja baada ya kusakinisha.',
            'Hitilafu ya JavaScript wakati wa kufunga app imerekebishwa.'
        )
        en = @(
            'The installer now shows its destination and file activity through Show details.',
            'The processing screen is removed; ZamuVault opens directly after installation.',
            'Fixed the JavaScript error that appeared when closing the app.'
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
$previewConfig = Join-Path $env:APPDATA 'ZamuVault\update-preview-feed.txt'
New-Item -ItemType Directory -Path (Split-Path -Parent $previewConfig) -Force | Out-Null
[System.IO.File]::WriteAllText(
    $previewConfig,
    "http://127.0.0.1:$Port/update.json",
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
        if ($server.HasExited) { throw 'The preview server exited during startup.' }
        $feed = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/update.json" -TimeoutSec 5
        if ($feed.version -ne $DemoVersion -or $feed.sha256 -ne $hash -or $feed.size -ne $item.Length) {
            throw 'The preview feed does not match the current build.'
        }
        Write-Host "Demo feed ready: version $($feed.version)" -ForegroundColor Green
    } catch {
        throw "The demo feed did not start on port $Port. Choose another port with -Port."
    }

    $running = @(Get-Process -Name ZamuVault -ErrorAction SilentlyContinue)
    if ($running) {
        $runningIds = @($running | Select-Object -ExpandProperty Id)
        Write-Host 'Requesting a graceful shutdown so ZamuVault can use the local preview feed...' -ForegroundColor Yellow
        Start-Process -FilePath $exe -ArgumentList '--installer-shutdown' -WindowStyle Hidden -Wait
        $deadline = [DateTime]::UtcNow.AddSeconds(30)
        do {
            $remaining = @($runningIds | Where-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
            if ($remaining.Count -eq 0) { break }
            Start-Sleep -Milliseconds 250
        } while ([DateTime]::UtcNow -lt $deadline)
        if ($remaining.Count -gt 0) {
            throw 'ZamuVault did not close gracefully. The preview was stopped without terminating the app.'
        }
    }

    $env:ZAMUVAULT_UPDATE_FEED = "http://127.0.0.1:$Port/update.json"
    Start-Process -FilePath $exe
    Write-Host ''
    Write-Host 'ZamuVault is starting with the demo update feed.' -ForegroundColor Cyan
    Write-Host '  - The update card appears in the left sidebar about 7 seconds after launch.'
    Write-Host '  - Or open Settings > App updates to see the version, notes and actions.'
    Write-Host '  - This PC keeps using the local preview feed after the app is restarted.'
    Write-Host "  - Press `"Sasisha sasa`" to verify and install preview $installedVersion; ZamuVault then reopens by itself."
    Write-Host '  - After it restarts, the same feed reports that this preview is up to date.'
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
