# Download and verify the latest Bandstand release, then run its installer.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$PSNativeCommandUseErrorActionPreference = $false
$repository = 'literallyJoel/bandstand'
$base = "https://github.com/$repository/releases/latest/download"

function Save-BandstandAsset($Name, $Path) {
    if ($env:BANDSTAND_GITHUB_CLI -eq '1') {
        & gh release download --repo $repository --pattern $Name --output $Path
        if ($LASTEXITCODE -ne 0) { throw "Could not download $Name with GitHub CLI." }
    } else {
        Invoke-WebRequest -UseBasicParsing -Uri "$base/$Name" -OutFile $Path -TimeoutSec 60
    }
}

$node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $node) { throw 'Bandstand requires Node.js 22 or newer on your PATH.' }
& $node.Source -e 'process.exitCode = Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0'
if ($LASTEXITCODE -ne 0) { throw 'Bandstand requires Node.js 22 or newer.' }

$work = Join-Path ([System.IO.Path]::GetTempPath()) ('bandstand-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
try {
    Write-Host 'Finding the latest Bandstand release...'
    $manifest = Join-Path $work 'SHA256SUMS'
    Save-BandstandAsset 'SHA256SUMS' $manifest
    $entries = @(Select-String -LiteralPath $manifest -CaseSensitive -Pattern '^([0-9a-f]{64})\s+(bandstand-[0-9][0-9A-Za-z.+-]*\.zip)$')
    if ($entries.Count -ne 1) { throw 'The release checksum list does not identify one complete Bandstand archive.' }
    $entry = $entries[0].Matches[0]
    $archive = $entry.Groups[2].Value
    $path = Join-Path $work $archive

    Write-Host "Downloading $archive..."
    Save-BandstandAsset $archive $path
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ine $entry.Groups[1].Value) {
        throw 'The archive checksum did not match. Try the download again.'
    }

    $unpacked = Join-Path $work 'unpacked'
    Expand-Archive -LiteralPath $path -DestinationPath $unpacked
    & $node.Source (Join-Path $unpacked 'install.mjs') --copy @args
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 130) {
        throw "The Bandstand installer exited with code $LASTEXITCODE."
    }
} finally {
    Remove-Item -LiteralPath $work -Recurse -Force
}
