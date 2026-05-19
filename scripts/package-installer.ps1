$ErrorActionPreference = "Stop"

$root = Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "..")
$releaseRoot = Join-Path $root "release"
$portableRoot = Join-Path $releaseRoot "Aegis Canvas Portable"
$installerPath = Join-Path $releaseRoot "AegisCanvas-Setup.zip"

Push-Location $root
npm run package:portable
Pop-Location

if (Test-Path -LiteralPath $installerPath) {
  Remove-Item -LiteralPath $installerPath -Force
}

Compress-Archive -LiteralPath $portableRoot -DestinationPath $installerPath -Force
Write-Host "Installer archive created at $installerPath"
