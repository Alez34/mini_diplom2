@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 LTS or newer from https://nodejs.org/
  pause
  exit /b 1
)
node server.js --open
if errorlevel 1 pause
