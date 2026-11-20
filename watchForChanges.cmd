@echo off
REM Double-click launcher for watchForChanges.ps1
REM Location: %APPDATA%\spicetify\Extensions\watchForChanges\watchForChanges.cmd

setlocal
set "SCRIPT_DIR=%~dp0"

where pwsh >nul 2>nul
if %ERRORLEVEL%==0 (
    pwsh -NoExit -ExecutionPolicy Bypass -File "%SCRIPT_DIR%watchForChanges.ps1"
) else (
    powershell -NoExit -ExecutionPolicy Bypass -File "%SCRIPT_DIR%watchForChanges.ps1"
)
