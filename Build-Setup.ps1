[CmdletBinding()]
param(
    [switch]$SkipChecks,
    [switch]$SeasonalBranding
)

# Builds the one ZamuVault installer and always writes it to the same place:
#   <project>\setup\ZamuVault-Setup.exe
# Running that file installs ZamuVault for the current Windows user, or updates the installed copy
# in place. Settings and shift history in %APPDATA%\ZamuVault are not touched.

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$version = (Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json).version
$builderOutput = Join-Path $PSScriptRoot 'release\builder'
$setupFolder = Join-Path $PSScriptRoot 'setup'
$setupFile = Join-Path $setupFolder 'ZamuVault-Setup.exe'

function Invoke-Step([string]$Label, [scriptblock]$Action) {
    Write-Host "==> $Label" -ForegroundColor Cyan
    & $Action
    if ($LASTEXITCODE -ne 0) { throw "$Label failed (exit code $LASTEXITCODE)." }
}

if (!(Test-Path -LiteralPath 'node_modules\electron\dist\electron.exe') -or
    !(Test-Path -LiteralPath 'node_modules\electron-builder')) {
    Invoke-Step 'Install packages' { npm.cmd ci }
}
if (!$SkipChecks) {
    Invoke-Step 'Type check' { npm.cmd run lint }
    Invoke-Step 'Tests' { npm.cmd test }
}
Invoke-Step 'Build renderer and local service' { npm.cmd run build }

if (Test-Path -LiteralPath $builderOutput) {
    Remove-Item -LiteralPath $builderOutput -Recurse -Force
}
Invoke-Step "Package ZamuVault $version installer" {
    $builderArgs = @('--win', 'nsis', '--x64', '--publish', 'never')
    if ($SeasonalBranding) {
        $holidayIcon = 'packaging/Assets/ZamuVault-Holiday.ico'
        $builderArgs += @(
            "--config.win.icon=$holidayIcon",
            "--config.nsis.installerIcon=$holidayIcon",
            "--config.nsis.uninstallerIcon=$holidayIcon"
        )
    }
    npx.cmd --no-install electron-builder @builderArgs
}

$built = Join-Path $builderOutput 'ZamuVault-Setup.exe'
if (!(Test-Path -LiteralPath $built -PathType Leaf)) {
    throw "The installer was not created at $built."
}
New-Item -ItemType Directory -Path $setupFolder -Force | Out-Null
Copy-Item -LiteralPath $built -Destination $setupFile -Force

$size = [math]::Round((Get-Item -LiteralPath $setupFile).Length / 1MB, 1)
Write-Host ''
Write-Host "ZamuVault $version setup is ready ($size MB):" -ForegroundColor Green
Write-Host "  $setupFile"
