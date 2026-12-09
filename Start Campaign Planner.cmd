@echo off
rem Starts the campaign planner (tools/campaign_planner, user 2026-12-04: "build a cmd to start it") and opens it in
rem the browser at http://127.0.0.1:8010. An already running planner is reused. The planner runs in its own window:
rem close that window to stop it. Its Modes view writes data/mode-overrides.json directly (live for the game);
rem rebuild the web or Android game to ship those changes.
rem
rem   Start Campaign Planner.cmd          port 8010
rem   Start Campaign Planner.cmd 8020     another port
setlocal
cd /d "%~dp0"
set PORT=8010
if not "%~1"=="" set PORT=%~1
set URL=http://127.0.0.1:%PORT%/

curl -s -o nul %URL% >nul 2>nul
if not errorlevel 1 (
  echo The planner is already running, opening it.
  start "" %URL%
  exit /b 0
)

set "PY="
where python >nul 2>nul && set PY=python
if not defined PY where py >nul 2>nul && set PY=py
if not defined PY if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" set "PY="%LOCALAPPDATA%\Programs\Python\Python313\python.exe""
if not defined PY (
  echo Python was not found. Install Python 3 from python.org and try again.
  pause
  exit /b 1
)
set PYTHONIOENCODING=utf8
echo Starting the campaign planner on %URL% (its own window; close it to stop the planner) ...
start "Campaign planner - close to stop" %PY% -B tools\campaign_planner\server.py --port %PORT% --no-browser
set /a TRIES=0
:wait
timeout /t 1 >nul
curl -s -o nul %URL% >nul 2>nul
if not errorlevel 1 goto open
set /a TRIES+=1
if %TRIES% lss 60 goto wait
echo The planner did not start. Check its window for an error.
pause
exit /b 1

:open
start "" %URL%
endlocal
