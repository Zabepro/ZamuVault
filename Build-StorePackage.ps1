[CmdletBinding()]
param(
    [string]$PackageName,
    [string]$Publisher,
    [string]$PublisherDisplayName,
    [string]$MakeAppxPath,
    [string]$SignToolPath,
    # Code-signing certificate: either a .pfx file (+ password) or a thumbprint already in the certificate store.
    [string]$CertPath,
    [string]$CertPassword,
    [string]$CertThumbprint,
    [string]$TimestampUrl = 'http://timestamp.digicert.com',
    [switch]$ValidationOnly
)

$ErrorActionPreference = 'Stop'
$root = (Get-Item -LiteralPath $PSScriptRoot).FullName
$version = (Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Use a three-part version in package.json.' }
if (!$ValidationOnly -and ($PackageName -notmatch '^[A-Za-z0-9.-]{3,50}$' -or
    $Publisher -notmatch '^(CN|O|OU|C|L|S)=' -or [string]::IsNullOrWhiteSpace($PublisherDisplayName))) {
    throw 'Provide the existing Product identity fields from Partner Center.'
}
if ($CertPath -and $CertThumbprint) { throw 'Use either -CertPath or -CertThumbprint, not both.' }
if ($CertPath -and !(Test-Path -LiteralPath $CertPath -PathType Leaf)) { throw 'The certificate file was not found.' }

function Find-WindowsSdkTool([string]$toolName, [string]$givenPath) {
    if ($givenPath) { return $givenPath }
    $fromPath = Get-Command $toolName -ErrorAction SilentlyContinue
    if ($fromPath) { return $fromPath.Source }
    # A full Windows SDK install, or the much smaller Microsoft.Windows.SDK.BuildTools NuGet package
    # unpacked under .cache (see project-notes/STORE_LISTING.md).
    $roots = @(
        (Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Windows Kits\10\bin'),
        (Join-Path $root '.cache\windows-sdk-buildtools\extracted\bin')
    )
    foreach ($kit in $roots) {
        if (!(Test-Path -LiteralPath $kit)) { continue }
        $found = Get-ChildItem -LiteralPath $kit -Directory |
            Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName "x64\$toolName" } |
            Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
        if ($found) { return $found }
    }
    return $null
}

$MakeAppxPath = Find-WindowsSdkTool 'makeappx.exe' $MakeAppxPath
if (!$MakeAppxPath -or !(Test-Path -LiteralPath $MakeAppxPath -PathType Leaf)) {
    throw 'MakeAppx is required. Install Windows SDK or pass -MakeAppxPath.'
}
$wantsSignature = [bool]($CertPath -or $CertThumbprint)
if ($wantsSignature) {
    $SignToolPath = Find-WindowsSdkTool 'signtool.exe' $SignToolPath
    if (!$SignToolPath -or !(Test-Path -LiteralPath $SignToolPath -PathType Leaf)) {
        throw 'SignTool is required for signing. Install Windows SDK or pass -SignToolPath.'
    }
}
$runtime = Join-Path $root 'node_modules\electron\dist'
if (!(Test-Path -LiteralPath (Join-Path $runtime 'electron.exe') -PathType Leaf)) {
    throw 'Run npm ci on Windows x64 before packaging.'
}
$release = Join-Path $root 'release'
$stage = Join-Path $release ('msix-stage-' + [guid]::NewGuid().ToString('N'))
$pending = Join-Path $release ('msix-pending-' + [guid]::NewGuid().ToString('N') + '.msix')
$suffix = if ($ValidationOnly) { '-validation' } else { '' }
$package = Join-Path $release "ZamuVault-$version-x64$suffix.msix"
# The executable is renamed; the Application Id in the manifest stays ZamuDesk so the Store keeps
# treating 2.x as the same app (same pins, settings and update history).
$exeName = 'ZamuVault.exe'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$csc = Join-Path $framework 'csc.exe'
if (!(Test-Path -LiteralPath $csc -PathType Leaf)) { throw 'The .NET Framework 4 compiler (csc.exe) that ships with Windows was not found.' }
# Chromium interface languages that ZamuVault needs; en-US is Chromium's own fallback.
$keepLocales = @('en-US.pak', 'en-GB.pak', 'sw.pak')

Push-Location -LiteralPath $root
try {
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'The production build failed.' }
    New-Item -ItemType Directory -Path $stage -Force | Out-Null
    # The Electron runtime, without its demo app, log files or unused interface languages.
    Get-ChildItem -LiteralPath $runtime -Force |
        Where-Object { $_.Name -notin @('resources', 'locales') -and $_.Extension -ne '.log' } |
        Copy-Item -Destination $stage -Recurse
    $stageLocales = Join-Path $stage 'locales'
    New-Item -ItemType Directory -Path $stageLocales -Force | Out-Null
    foreach ($locale in $keepLocales) {
        Copy-Item -LiteralPath (Join-Path $runtime "locales\$locale") -Destination $stageLocales
    }
    Rename-Item -LiteralPath (Join-Path $stage 'electron.exe') -NewName $exeName

    $rcedit = Join-Path $root 'node_modules\rcedit\bin\rcedit-x64.exe'
    if (Test-Path -LiteralPath $rcedit -PathType Leaf) {
        & $rcedit (Join-Path $stage $exeName) --set-icon (Join-Path $root 'packaging\Assets\ZamuVault.ico') `
            --set-version-string FileDescription 'ZamuVault' --set-version-string ProductName 'ZamuVault' `
            --set-version-string CompanyName 'ZamuVault' --set-version-string OriginalFilename $exeName `
            --set-version-string InternalName 'ZamuVault' --set-version-string LegalCopyright 'Copyright (c) ZamuVault' `
            --set-file-version "$version.0" --set-product-version "$version.0"
        if ($LASTEXITCODE -ne 0) { throw 'rcedit could not set the ZamuVault name and icon on the executable.' }
    } else {
        Write-Warning 'rcedit is not installed (npm install): the executable keeps the Electron name and icon in its file properties.'
    }

    $resources = Join-Path $stage 'resources'
    $appRoot = Join-Path $resources 'app'
    New-Item -ItemType Directory -Path $appRoot -Force | Out-Null
    foreach ($name in 'electron-main.cjs', 'preload.cjs', 'store-updates.cjs', 'dist') {
        Copy-Item -LiteralPath (Join-Path $root $name) -Destination $appRoot -Recurse
    }
    # Only what Electron reads at run time: no scripts, dependency lists or development settings.
    $sourcePackage = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
    [ordered]@{
        name = $sourcePackage.name
        productName = $sourcePackage.productName
        version = $sourcePackage.version
        description = $sourcePackage.description
        author = $sourcePackage.author
        main = $sourcePackage.main
    } | ConvertTo-Json | ForEach-Object { [IO.File]::WriteAllText((Join-Path $appRoot 'package.json'), $_, [Text.UTF8Encoding]::new($false)) }
    Get-ChildItem -LiteralPath (Join-Path $appRoot 'dist') -Recurse -Filter '*.map' | Remove-Item

    # The small Microsoft Store update helper (Windows.Services.Store), built with the C# compiler
    # that is part of Windows, so it needs no extra runtime.
    $helperDirectory = Join-Path $resources 'helper'
    New-Item -ItemType Directory -Path $helperDirectory -Force | Out-Null
    $winmd = Join-Path $env:WINDIR 'System32\WinMetadata'
    & $csc -nologo -optimize+ -platform:x64 -target:exe `
        "-out:$(Join-Path $helperDirectory 'ZamuVault.StoreUpdate.exe')" `
        "-r:$(Join-Path $framework 'System.Runtime.dll')" `
        "-r:$(Join-Path $framework 'System.Runtime.InteropServices.WindowsRuntime.dll')" `
        "-r:$(Join-Path $winmd 'Windows.Foundation.winmd')" `
        "-r:$(Join-Path $winmd 'Windows.Services.winmd')" `
        "-r:$(Join-Path $winmd 'Windows.ApplicationModel.winmd')" `
        (Join-Path $root 'packaging\store-helper\StoreUpdate.cs')
    if ($LASTEXITCODE -ne 0) { throw 'The Store update helper did not compile.' }

    $runtimeAssetDirectory = Join-Path $appRoot 'packaging\Assets'
    New-Item -ItemType Directory -Path $runtimeAssetDirectory -Force | Out-Null
    foreach ($asset in 'ZamuVault.png', 'ZamuVault.ico', 'ZamuVault-Holiday.png', 'ZamuVault-Holiday.ico') {
        Copy-Item -LiteralPath (Join-Path $root "packaging\Assets\$asset") -Destination $runtimeAssetDirectory
    }

    [xml]$manifest = Get-Content -LiteralPath (Join-Path $root 'packaging\AppxManifest.xml') -Raw
    $stageAssets = Join-Path $stage 'Assets'
    New-Item -ItemType Directory -Path $stageAssets -Force | Out-Null
    $storeAssetNames = @('Square44x44Logo', 'Square150x150Logo', 'Square310x310Logo', 'Wide310x150Logo', 'StoreLogo')
    $storeAssets = Get-ChildItem -LiteralPath (Join-Path $root 'packaging\Assets') -File |
        Where-Object {
            $baseName = [IO.Path]::GetFileNameWithoutExtension($_.Name) -replace '\.scale-\d+$', ''
            [IO.Path]::GetExtension($_.Name) -eq '.png' -and $storeAssetNames -contains $baseName
        }
    if (!$storeAssets) { throw 'The Store manifest assets were not found.' }
    foreach ($asset in $storeAssets) {
        Copy-Item -LiteralPath $asset.FullName -Destination $stageAssets
    }

    $manifest.Package.Identity.SetAttribute('Version', "$version.0")
    $manifest.Package.Applications.Application.SetAttribute('Executable', $exeName)
    if (!$ValidationOnly) {
        $manifest.Package.Identity.SetAttribute('Name', $PackageName)
        $manifest.Package.Identity.SetAttribute('Publisher', $Publisher)
        $manifest.Package.Properties.PublisherDisplayName = $PublisherDisplayName
    }
    $manifest.Save((Join-Path $stage 'AppxManifest.xml'))

    # Nothing from development may end up in the package.
    $leftovers = Get-ChildItem -LiteralPath $stage -Recurse -Force -File |
        Where-Object { $_.Extension -in @('.log', '.map', '.ts', '.tsx', '.pdb') -or $_.Name -in @('default_app.asar', '.env', 'debug.log') }
    if ($leftovers) { throw "Development files found in the package: $($leftovers.FullName -join ', ')" }
    & $MakeAppxPath pack /d $stage /p $pending /o
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $pending -PathType Leaf)) { throw 'MakeAppx failed.' }

    if ($wantsSignature) {
        # Optional: only for installing outside the Store. A Store submission is uploaded unsigned;
        # Microsoft re-signs it after certification with a Microsoft certificate.
        $signArgs = @('sign', '/fd', 'SHA256')
        if ($CertPath) {
            $signArgs += @('/f', $CertPath)
            if ($CertPassword) { $signArgs += @('/p', $CertPassword) }
        } else {
            $signArgs += @('/sha1', $CertThumbprint)
        }
        if ($TimestampUrl) { $signArgs += @('/tr', $TimestampUrl, '/td', 'SHA256') }
        $signArgs += $pending
        & $SignToolPath @signArgs
        if ($LASTEXITCODE -ne 0) { throw 'SignTool failed to sign the MSIX package.' }
    } elseif (!$ValidationOnly) {
        Write-Host 'The MSIX is unsigned, which is correct for a Microsoft Store submission: the Store re-signs it after certification. Use -CertPath or -CertThumbprint only when you also install it outside the Store.' -ForegroundColor Yellow
    }

    Move-Item -LiteralPath $pending -Destination $package -Force
    Write-Output $package
} finally {
    $item = Get-Item -LiteralPath $stage -ErrorAction SilentlyContinue
    if ($item -and $item.FullName -eq $stage -and $item.Parent.FullName -eq $release -and
        ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0) {
        Remove-Item -LiteralPath $item.FullName -Recurse -Force
    }
    if (Test-Path -LiteralPath $pending -PathType Leaf) { Remove-Item -LiteralPath $pending }
    Pop-Location
}
