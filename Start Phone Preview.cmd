@echo off
rem Opens the modded game in a phone-sized window on this computer (user, 2026-12-03: "a cmd to start the mod and
rem view it in phone layout in this computer itself"). Like "Start Modded Game.cmd" it first refreshes the game files
rem and serves them on http://127.0.0.1:4181 (an already running server is reused), then opens an Edge (else Chrome)
rem app window at a phone's screen size.
rem
rem   Start Phone Preview.cmd               portrait, 412 x 915 (a typical Android phone)
rem   Start Phone Preview.cmd landscape     landscape, 915 x 412
rem   Start Phone Preview.cmd 390 844       any width and height (here an iPhone 14)
rem
rem The window uses its own browser profile (so its size always applies), which means its own game save, separate
rem from your normal browser. Close the window to stop previewing, and the server window to stop the server.
setlocal
cd /d "%~dp0"
set W=412
set H=915
if /i "%~1"=="landscape" (set W=915& set H=412)
if not "%~2"=="" (set W=%~1& set H=%~2)
set URL=http://127.0.0.1:4181/
set "PROFILE=%LOCALAPPDATA%\RogueDuelistPhonePreview"

set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" (
  echo Neither Edge nor Chrome was found. Open %URL% in a browser and use its device mode ^(F12, then Ctrl+Shift+M^).
  pause
  exit /b 1
)

curl -s -o nul %URL% >nul 2>nul
if not errorlevel 1 (
  echo The game server is already running, using it.
  goto open
)

set PY=python
where python >nul 2>nul || set PY=py
if exist "C:\Program Files\nodejs\node.exe" set "PATH=C:\Program Files\nodejs;%PATH%"
set PYTHONIOENCODING=utf8
echo Refreshing the game files ...
%PY% -B tools\build_android.py --sync-only
if errorlevel 1 echo Refreshing failed, starting with the files from the last refresh.
echo Starting the game server (its own window; close it to stop the server) ...
set PORT=4181
start "Rogue Duelist server - close to stop" %PY% -B tools\serve_android.py
set /a TRIES=0
:wait
timeout /t 1 >nul
curl -s -o nul %URL% >nul 2>nul
if not errorlevel 1 goto open
set /a TRIES+=1
if %TRIES% lss 30 goto wait
echo The server did not start. Check the server window.
pause
exit /b 1

:open
echo Opening a %W% x %H% phone window ...
start "" "%BROWSER%" --app=%URL% --window-size=%W%,%H% --user-data-dir="%PROFILE%" --touch-events=enabled --no-first-run --no-default-browser-check
endlocal
