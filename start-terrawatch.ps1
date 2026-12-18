# Launch TERRAWATCH Backend (FastAPI :8000) and Frontend (Vite :5173)
$ErrorActionPreference = "Stop"

Write-Host "Starting TERRAWATCH FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
$backendProc = Start-Process -FilePath "e:\doomsnight\backend\.venv\Scripts\python.exe" `
    -ArgumentList "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory "e:\doomsnight\backend" `
    -PassThru

Write-Host "Starting TERRAWATCH Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
try {
    Set-Location "e:\doomsnight\frontend"
    npm run dev
} finally {
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force
    }
}
