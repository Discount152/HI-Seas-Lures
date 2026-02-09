@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0start_project.ps1" %*
if errorlevel 1 pause
