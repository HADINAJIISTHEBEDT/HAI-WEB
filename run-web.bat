@echo off
title HAI Run Web
cd /d "%~dp0"
echo ========================================
echo   HAI SOFTWARE INTELLIGENCE - RUN WEB
echo ========================================
echo.
echo Website: http://localhost:5500
echo Admin:   http://localhost:5500/admin.html
echo.
echo Keep this window open. Press Ctrl+C to stop.
echo.

if not defined ADMIN_PASSWORD if not exist ".env" (
  echo ERROR: Admin password is not configured.
  echo Copy .env.example to .env and set a unique ADMIN_PASSWORD.
  pause
  goto :eof
)

where node >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:5500"
  node web-control.js
  goto :eof
)

echo ERROR: Node.js is required.
echo Install Node.js from https://nodejs.org then run this again.
pause
