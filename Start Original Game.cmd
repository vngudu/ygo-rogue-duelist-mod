@echo off
rem Starts the unmodded game: the plain v0.2.47 web build in releases\web-local, on http://127.0.0.1:8000.
rem Close this window to stop the server.
cd /d "%~dp0"
set PY=python
where python >nul 2>nul || set PY=py
if not exist "releases\web-local\index.html" (
  echo releases\web-local is missing. Build it first with "Build Android and Web.cmd".
  pause
  exit /b 1
)
echo Starting the original game on http://127.0.0.1:8000 ...
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:8000"
%PY% -B tools\serve_local.py --port 8000 --directory "%~dp0releases\web-local"
pause
