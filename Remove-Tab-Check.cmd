@echo off
powershell.exe -NoProfile -NoLogo -File "%~dp0Setup.ps1" -Remove
set "result=%errorlevel%"
pause
exit /b %result%
