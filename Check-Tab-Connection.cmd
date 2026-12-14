@echo off
powershell.exe -NoProfile -NoLogo -File "%~dp0Setup.ps1" -Check
set "result=%errorlevel%"
pause
exit /b %result%
