# Convenience script to launch all 3 Hassle-Free Visa Assistance services in separate PowerShell windows
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodePath = "$env:LOCALAPPDATA\Programs\nodejs"

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\ocr-service'; python server.py"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH = '$nodePath;' + `$env:PATH; cd '$root\backend'; npm.cmd run dev:standalone"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH = '$nodePath;' + `$env:PATH; cd '$root\frontend'; npm.cmd run dev -- --port 5173"

Write-Host "Started OCR Service (8000), Backend + MongoDB (5000), and Frontend (5173)." -ForegroundColor Cyan
Write-Host "Open http://localhost:5173 in your browser." -ForegroundColor Green
