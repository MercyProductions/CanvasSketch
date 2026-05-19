$ErrorActionPreference = "Stop"

$root = Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "..")
$releaseRoot = Join-Path $root "release"
$portableRoot = Join-Path $releaseRoot "Aegis Canvas Portable"
$appRoot = Join-Path $portableRoot "resources\app"
$electronDist = Join-Path $root "node_modules\electron\dist"

if (-not (Test-Path -LiteralPath (Join-Path $root "dist"))) {
  Push-Location $root
  npm run build
  Pop-Location
}

if (-not (Test-Path -LiteralPath $electronDist)) {
  throw "Electron runtime was not found. Run npm install first."
}

if (Test-Path -LiteralPath $portableRoot) {
  Remove-Item -LiteralPath $portableRoot -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $appRoot | Out-Null
Copy-Item -Path (Join-Path $electronDist "*") -Destination $portableRoot -Recurse -Force

$electronExe = Join-Path $portableRoot "electron.exe"
if (Test-Path -LiteralPath $electronExe) {
  Rename-Item -LiteralPath $electronExe -NewName "Aegis Canvas.exe"
}

Copy-Item -LiteralPath (Join-Path $root "dist") -Destination $appRoot -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root "electron") -Destination $appRoot -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root "package.json") -Destination $appRoot -Force
Copy-Item -LiteralPath (Join-Path $root "package-lock.json") -Destination $appRoot -Force
Copy-Item -LiteralPath (Join-Path $root "node_modules") -Destination $appRoot -Recurse -Force

$manifest = [ordered]@{
  name = "Aegis Canvas"
  version = "1.0.0"
  type = "portable"
  entry = "Aegis Canvas.exe"
  builtAt = (Get-Date).ToUniversalTime().ToString("o")
}

$manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $portableRoot "aegis-canvas-package.json") -Encoding UTF8
Write-Host "Portable package created at $portableRoot"
