@echo off
rem Starts the modded game (Locals Gauntlet and every other local change) from the working copy, on
rem http://127.0.0.1:4181. It first refreshes the game files (tools\build_android.py --sync-only), so code and data
rem changes are always included. Close this window to stop the server.
cd /d "%~dp0"
set PY=python
where python >nul 2>nul || set PY=py
if exist "C:\Program Files\nodejs\node.exe" set "PATH=C:\Program Files\nodejs;%PATH%"
set PYTHONIOENCODING=utf8
echo Refreshing the game files ...
%PY% -B tools\build_android.py --sync-only
if errorlevel 1 (
  echo.
  echo Refreshing failed, starting with the files from the last refresh.
)
echo.
echo Starting the modded game on http://127.0.0.1:4181 ...
echo If the page shows the old version, press Ctrl+Shift+R in the browser.
set PORT=4181
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:4181"
%PY% -B tools\serve_android.py
pause
