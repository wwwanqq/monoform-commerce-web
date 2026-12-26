param(
    [switch]$RebuildBackend,
    [int]$Port = 5173
)

$ErrorActionPreference = "Stop"
$WebDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ParentDir = Split-Path -Parent $WebDir

Write-Host "[1/2] Ensuring backend services (Java :8080 & Python :8000) are running..." -ForegroundColor Cyan
$demoUp = Join-Path $ParentDir "demo-up.ps1"
if (Test-Path $demoUp) {
    if ($RebuildBackend) {
        & $demoUp -Rebuild
    } else {
        & $demoUp
    }
}

Write-Host "[2/2] Starting MONOFORM independent frontend on http://127.0.0.1:$Port ..." -ForegroundColor Cyan
Set-Location $WebDir
if (!(Test-Path "node_modules")) {
    npm install
}
npx vite --host 127.0.0.1 --port $Port
