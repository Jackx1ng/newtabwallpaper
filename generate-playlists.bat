@echo off
echo Generating playlists.js from assets folder...
powershell -ExecutionPolicy Bypass -File "%~dp0build-playlist.ps1"
echo.
echo Done! Press any key to exit.
pause >nul