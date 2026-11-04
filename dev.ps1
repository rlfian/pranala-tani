# PRANALA-TANI One-Click Windows Development Launcher
# Usage: powershell -ExecutionPolicy Bypass -File dev.ps1

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   PRANALA-TANI // Agroklimat Cockpit System Launcher   " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

$root = $PSScriptRoot

# 1. Setup Python Virtual Environment if not exists
if (-not (Test-Path "$root\.venv")) {
    Write-Host "[1/4] Membuat Python virtual environment..." -ForegroundColor Yellow
    python -m venv "$root\.venv"
    & "$root\.venv\Scripts\pip" install --upgrade pip
    & "$root\.venv\Scripts\pip" install -r "$root\backend\requirements.txt"
    & "$root\.venv\Scripts\pip" install -r "$root\bot\requirements.txt"
    & "$root\.venv\Scripts\pip" install -r "$root\simulator\requirements.txt"
}

# 2. Check Frontend node_modules
if (-not (Test-Path "$root\frontend\node_modules")) {
    Write-Host "[2/4] Menginstall dependensi frontend..." -ForegroundColor Yellow
    Set-Location "$root\frontend"
    npm install
    Set-Location $root
}

Write-Host "[3/4] Menjalankan Backend FastAPI di port 8000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; .\.venv\Scripts\activate; uvicorn backend.app.main:app --reload --port 8000"

Start-Sleep -Seconds 2

Write-Host "[4/4] Menjalankan Frontend Vite di port 3000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"

Write-Host "`nCockpit Aktif di http://localhost:3000" -ForegroundColor Cyan
Write-Host "Untuk menjalankan simulator telemetri, buka PowerShell baru:" -ForegroundColor Yellow
Write-Host "  .\.venv\Scripts\activate; python simulator\main.py --scenario hujan_ekstrem" -ForegroundColor White
Write-Host "Untuk menjalankan bot Telegram:" -ForegroundColor Yellow
Write-Host "  .\.venv\Scripts\activate; python bot\main.py" -ForegroundColor White
