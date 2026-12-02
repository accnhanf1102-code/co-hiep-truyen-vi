@echo off
chcp 65001 >nul
title Han Hai Quy Nghia Luc - Co Hiep Truyen (Local Server)
cd /d "%~dp0"

echo ============================================================
echo   HAN HAI QUY NGHIA LUC - CO HIEP TRUYEN (BAN VIET HOA)
echo   Dang khoi dong may chu cuc bo tai http://127.0.0.1:8086/
echo ============================================================
echo.

where python >nul 2>nul
if errorlevel 1 (
    echo [LOI] Khong tim thay Python trong PATH!
    echo Vui long cai dat Python 3 hoac chay bang Node/HTTP server khac.
    pause
    exit /b 1
)

start "" "http://127.0.0.1:8086/start-screen-noST.html"
python serve.py 8086
pause
