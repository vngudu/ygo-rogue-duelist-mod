"""The version to share with friends (user, 2026-12-03: "a version that I can share with friends, so only necessary files
and a game starter (other files put into single game files folder). cut all internet connections").

releases/Rogue-Duelist-TCG/   (always this name, user 2026-12-08: "use a fixed name for the zip, so I can just replace";
                              the version is on the main menu and in README.txt)
    Start Rogue Duelist.sh      Linux and Steam Deck: the same game files served by Python 3 (game files/server.py) in
                                a browser app window; README.txt says how to add it to Steam (user, 2026-12-09)
    Dockerfile, compose.yaml    the same game files as a container open to the network (docker compose up -d; user,
                                2026-12-09); README.txt explains it
    Start Rogue Duelist.cmd     double-click: serves the game on this PC and opens it in the browser; it also makes
                                the "Rogue Duelist" shortcut beside it with the game's icon (a .cmd cannot show one;
                                user 2026-12-08: "the cmd icon to the favicon", tools/friends/rogue-duelist.ico)
    game files/                 the web edition (tools/build_pwa.py) and its small server (server.ps1)
plus the same as releases/Rogue-Duelist-TCG.zip (--public: Rogue-Duelist-TCG-public). The game runs fully offline: the page may reach only its own files (data/mod-edition.json
offline), and the server answers only this PC (localhost). It needs nothing installed: the server is PowerShell, which
every Windows 10/11 PC has. The personal files (assets/personal: Master Duel fields, sleeves and coins, EDOPro skins,
Studio portraits) are included (user, 2026-12-03: "my friends need the personal files too"), with all TCG achievements;
--public builds it without them (and without the achievements that would unlock them).

    python -B tools/build_friends.py            with the personal files
    python -B tools/build_friends.py --public   without them
"""
import json
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORT = 47120  # fixed: the browser keeps the save per address, so it must not change between starts

SERVER = r'''# Serves "game files" on this PC only (http://localhost:PORT) for Rogue Duelist TCG. Started by Start Rogue Duelist.cmd.
param([int]$Port = PORT)
$root = $PSScriptRoot
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8';
  '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.wasm'='application/wasm'; '.zip'='application/zip';
  '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.gif'='image/gif'; '.svg'='image/svg+xml';
  '.ico'='image/x-icon'; '.mp3'='audio/mpeg'; '.m4a'='audio/mp4'; '.ogg'='audio/ogg'; '.wav'='audio/wav'; '.mp4'='video/mp4';
  '.webm'='video/webm'; '.ttf'='font/ttf'; '.otf'='font/otf'; '.woff'='font/woff'; '.woff2'='font/woff2'; '.txt'='text/plain; charset=utf-8';
  '.webmanifest'='application/manifest+json'; '.lua'='text/plain; charset=utf-8'; '.py'='text/plain; charset=utf-8'; '.data'='application/octet-stream' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch { Write-Host "The game could not start on port $Port. Is it already running?"; Start-Sleep 5; exit 1 }
Write-Host "Rogue Duelist TCG is running on http://localhost:$Port/"
Write-Host "Keep this window open while you play. Close it to stop the game."
while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  $req = $ctx.Request; $res = $ctx.Response
  try {
    $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
    if ($path -eq '') { $path = 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))
    if (-not $file.StartsWith([IO.Path]::GetFullPath($root)) -or -not [IO.File]::Exists($file)) {
      $res.StatusCode = 404
    } else {
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $res.AddHeader('Cache-Control', 'no-cache')
      $res.AddHeader('Accept-Ranges', 'bytes')
      $stream = [IO.File]::OpenRead($file)
      try {
        $len = $stream.Length; $start = 0; $end = $len - 1
        $range = $req.Headers['Range']
        if ($range -and $range -match '^bytes=(\d*)-(\d*)$') {
          if ($matches[1] -ne '') { $start = [int64]$matches[1] }
          if ($matches[2] -ne '') { $end = [Math]::Min([int64]$matches[2], $len - 1) }
          elseif ($matches[1] -eq '') { $start = [Math]::Max(0, $len - [int64]$matches[2]) }
          $res.StatusCode = 206
          $res.AddHeader('Content-Range', "bytes $start-$end/$len")
        }
        $res.ContentLength64 = [Math]::Max(0, $end - $start + 1)
        if ($req.HttpMethod -ne 'HEAD' -and $res.ContentLength64 -gt 0) {
          $stream.Position = $start; $left = $res.ContentLength64; $buf = New-Object byte[] 262144
          while ($left -gt 0) { $n = $stream.Read($buf, 0, [Math]::Min($buf.Length, $left)); if ($n -le 0) { break }; $res.OutputStream.Write($buf, 0, $n); $left -= $n }
        }
      } finally { $stream.Close() }
    }
  } catch { } finally { try { $res.Close() } catch { } }
}
'''.replace('PORT', str(PORT))

STARTER = r'''@echo off
rem Rogue Duelist TCG: starts the game on this PC (nothing to install, no internet needed) and opens it in your browser.
rem Keep the small "Rogue Duelist" window open while you play; close it to stop the game.
setlocal
set "RD_DIR=%~dp0"
set "RD_CMD=%~f0"
rem The "Rogue Duelist" shortcut beside this file, with the game's icon (made again on every start, so it follows the folder).
powershell -NoProfile -Command "try{$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:RD_DIR+'Rogue Duelist.lnk');$s.TargetPath=$env:RD_CMD;$s.WorkingDirectory=$env:RD_DIR;$s.IconLocation=$env:RD_DIR+'game files\rogue-duelist.ico,0';$s.WindowStyle=7;$s.Description='Rogue Duelist TCG';$s.Save()}catch{}" >nul 2>nul
cd /d "%~dp0game files"
set URL=http://localhost:PORT/
powershell -NoProfile -Command "try{(Invoke-WebRequest -UseBasicParsing -Uri '%URL%index.html' -TimeoutSec 2)|Out-Null;exit 0}catch{exit 1}" >nul 2>nul
if not errorlevel 1 goto open
start "Rogue Duelist - close this window to stop the game" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0game files\server.ps1"
set /a TRIES=0
:wait
timeout /t 1 /nobreak >nul
powershell -NoProfile -Command "try{(Invoke-WebRequest -UseBasicParsing -Uri '%URL%index.html' -TimeoutSec 2)|Out-Null;exit 0}catch{exit 1}" >nul 2>nul
if not errorlevel 1 goto open
set /a TRIES+=1
if %TRIES% lss 20 goto wait
echo The game did not start. Look at the "Rogue Duelist" window for the reason.
pause
exit /b 1
:open
start "" "%URL%"
endlocal
'''.replace('PORT', str(PORT))

# Linux and Steam Deck (user, 2026-12-09: "Can WE also provide those launchers" ... "I want it for the next release"):
# "Start Rogue Duelist.sh" serves the same game files with Python 3 (SteamOS and most Linux systems have it) on the same
# address as Windows, and opens them in a Chrome / Chromium / Brave / Edge app window (installed or Flatpak, its own
# profile so the window is its own program: closing it stops the game, which is what Steam's Game Mode expects).
# Without one of those browsers it opens the default browser and keeps serving until the terminal is closed.
LINUX_SERVER = r'''# Serves "game files" on this PC only (http://localhost:@PORT@) for Rogue Duelist TCG. Started by Start Rogue Duelist.sh.
import http.server, os, re, signal, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else @PORT@
# This PC only; the Docker image sets RD_HOST=0.0.0.0 so other devices on the network can play.
HOST = os.environ.get('RD_HOST', '127.0.0.1')
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
         '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm', '.zip': 'application/zip',
         '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
         '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4',
         '.webm': 'video/webm', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
         '.webmanifest': 'application/manifest+json', '.lua': 'text/plain; charset=utf-8', '.py': 'text/plain; charset=utf-8', '.data': 'application/octet-stream'}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def guess_type(self, path):
        return TYPES.get(os.path.splitext(path)[1].lower(), 'application/octet-stream')

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def log_message(self, *a):
        pass

    def send_head(self):  # byte ranges, so music and videos can seek
        self.left = None
        path, m = self.translate_path(self.path), re.match(r'bytes=(\d*)-(\d*)$', self.headers.get('Range') or '')
        if not m or not os.path.isfile(path):
            return super().send_head()
        size, (a, b) = os.path.getsize(path), m.groups()
        start, end = (max(0, size - int(b or 0)), size - 1) if a == '' else (int(a), min(int(b), size - 1) if b else size - 1)
        if start > end:
            self.send_error(416)
            return None
        f = open(path, 'rb')
        f.seek(start)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(end - start + 1))
        self.end_headers()
        self.left = end - start + 1
        return f

    def copyfile(self, src, dst):
        if self.left is None:
            return super().copyfile(src, dst)
        while self.left > 0:
            data = src.read(min(262144, self.left))
            if not data:
                break
            dst.write(data)
            self.left -= len(data)


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        pass  # a closed tab mid-download is not an error


try:
    server = Server((HOST, PORT), Handler)
except OSError:
    print(f'The game could not start on port {PORT}. Is it already running?')
    sys.exit(1)
print(f'Rogue Duelist TCG is running on http://localhost:{PORT}/' + (' (open to this network)' if HOST != '127.0.0.1' else '') + ' - close this to stop the game.', flush=True)
signal.signal(signal.SIGTERM, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt))  # docker stop
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
'''.replace('@PORT@', str(PORT))

LINUX_STARTER = r'''#!/bin/sh
# Rogue Duelist TCG for Linux and Steam Deck: starts the game on this PC (no internet needed) and opens it in a window.
# Steam Deck: add this file to Steam as a non-Steam game (see README.txt), then play it from Game Mode.
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PORT=@PORT@
URL="http://localhost:$PORT/"
PY=$(command -v python3 || command -v python)
say() { echo "$1"; command -v notify-send >/dev/null 2>&1 && notify-send "Rogue Duelist" "$1"; }
if [ -z "$PY" ]; then say "Rogue Duelist needs Python 3, which most Linux systems include. Install python3 and start again."; exit 1; fi
up() { "$PY" -c "import urllib.request;urllib.request.urlopen('${URL}index.html',timeout=2)" >/dev/null 2>&1; }
SERVER=
stop() { [ -n "$SERVER" ] && kill "$SERVER" 2>/dev/null; }
trap stop EXIT
trap 'exit 0' INT TERM HUP
if ! up; then
  "$PY" "$DIR/game files/server.py" "$PORT" &
  SERVER=$!
  TRIES=0
  until up; do
    TRIES=$((TRIES+1))
    if [ "$TRIES" -ge 20 ]; then say "The game did not start. Run this file from a terminal to see why."; exit 1; fi
    sleep 1
  done
fi
# The game's own window: its own browser profile, so the window stays a program of its own until you close it.
DATA=${XDG_DATA_HOME:-$HOME/.local/share}/rogue-duelist-tcg
# Fullscreen (user, 2026-12-10: "The game is not fullscreen in Steam Deck" ... "it is still vertical"): started from Steam,
# on a Steam Deck or under gamescope, the window fills the screen. The Deck's panel is a portrait 800x1280 screen turned
# sideways, and in Game Mode Chrome can take that portrait size for its window, so the window gets an explicit landscape
# size (as Steam's own Chrome shortcut on the Deck does). In Game Mode (gamescope) the window is a kiosk: no browser bar,
# no way out but Steam's own menu. Overrides: ROGUE_DUELIST_FULLSCREEN=1 or 0, ROGUE_DUELIST_SIZE=1920,1080.
FULL=
GAMEMODE=
DECK=
if [ -n "$GAMESCOPE_WAYLAND_DISPLAY" ] || [ "$XDG_CURRENT_DESKTOP" = gamescope ] || [ "$XDG_SESSION_DESKTOP" = gamescope ]; then GAMEMODE=1; fi
if [ -n "$SteamDeck" ] || [ -n "$GAMEMODE" ] || grep -qi -e jupiter -e galileo /sys/devices/virtual/dmi/id/product_name 2>/dev/null; then DECK=1; fi
SIZE=${ROGUE_DUELIST_SIZE:-}
[ -z "$SIZE" ] && [ -n "$DECK" ] && SIZE=1280,800
case "${ROGUE_DUELIST_FULLSCREEN:-auto}" in
  1|yes|true) FULL=--start-fullscreen ;;
  0|no|false) FULL= ; GAMEMODE= ;;
  *) if [ -n "$DECK" ] || [ -n "$SteamGameId" ] || [ -n "$SteamAppId" ]; then FULL=--start-fullscreen; fi ;;
esac
[ -n "$GAMEMODE" ] && FULL="--kiosk --start-fullscreen"
[ -n "$SIZE" ] && FULL="$FULL --window-size=$SIZE --window-position=0,0"
for b in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge; do
  if command -v "$b" >/dev/null 2>&1; then
    "$b" --app="$URL" --user-data-dir="$DATA/$b" --no-first-run --no-default-browser-check $FULL "$@"
    exit 0
  fi
done
if command -v flatpak >/dev/null 2>&1; then
  for id in com.google.Chrome org.chromium.Chromium com.brave.Browser com.microsoft.Edge; do
    if flatpak info "$id" >/dev/null 2>&1; then
      flatpak run "$id" --app="$URL" --user-data-dir="$HOME/.var/app/$id/rogue-duelist-tcg" --no-first-run --no-default-browser-check $FULL "$@"
      exit 0
    fi
  done
fi
# No Chromium-based browser: the default browser, and the game keeps running until this is closed.
xdg-open "$URL" >/dev/null 2>&1 || say "Open $URL in your browser."
if [ -n "$SERVER" ]; then echo "Playing at $URL - press Ctrl+C or close this window when you are done."; wait "$SERVER"; fi
'''.replace('@PORT@', str(PORT))

# Docker (user, 2026-12-09: "add the docker option"): an image that serves the same game files to the whole network
# with server.py (RD_HOST=0.0.0.0). Players open http://<that machine>:@PORT@ in their browser; saves stay in each browser.
DOCKERFILE = '''# Rogue Duelist TCG as a container: the game files and their small Python server, open to your network.
#   docker compose up -d        (or: docker build -t rogue-duelist-tcg . && docker run -d -p @PORT@:@PORT@ rogue-duelist-tcg)
FROM python:3-alpine
COPY ["game files", "/game"]
ENV RD_HOST=0.0.0.0
EXPOSE @PORT@
USER nobody
CMD ["python", "-u", "/game/server.py", "@PORT@"]
'''.replace('@PORT@', str(PORT))

COMPOSE = '''# Rogue Duelist TCG: docker compose up -d, then open http://<this machine>:@PORT@ on any device in your network.
services:
  rogue-duelist:
    build: .
    image: rogue-duelist-tcg
    ports:
      - "@PORT@:@PORT@"
    restart: unless-stopped
'''.replace('@PORT@', str(PORT))

DOCKERIGNORE = '''*.cmd
*.sh
*.lnk
README.txt
'''

README = '''Rogue Duelist TCG (version VERSION) - a fan-made Yu-Gi-Oh! game

How to play on Windows
  1. Unzip this folder anywhere.
  2. Double-click "Start Rogue Duelist.cmd". Your browser opens the game.
     It also makes a "Rogue Duelist" shortcut with the game's icon next to it: use that from then on,
     or copy it to your desktop.
  3. Keep the small "Rogue Duelist" window open while you play. Close it when you are done.

Nothing is installed and no internet connection is used. Your progress is saved in your browser on this PC
(use the same browser each time). Windows may ask once whether to allow PowerShell: the game uses it as its
small local server, reachable only from this PC.

How to play on Linux or Steam Deck
  1. Unzip this folder anywhere (on the Steam Deck: in Desktop Mode, for example into Downloads).
  2. Start "Start Rogue Duelist.sh" (or run it in a terminal). The game opens in its own window; closing the window
     stops the game. It uses Python 3, which SteamOS and most Linux systems already have, and Google Chrome,
     Chromium, Brave or Edge (on the Steam Deck: install Google Chrome from the Discover store once). Without one of
     them it opens your default browser instead.
  3. Steam Deck Game Mode: in Steam (Desktop Mode) choose "Add a Non-Steam Game", browse to this folder and pick
     "Start Rogue Duelist.sh" (set the file type filter to "All files"). The game is then in your library.
     For artwork, "game files/textures/AppIcon.png" is the game's icon. Started from Steam, the game fills the screen
     in landscape (1280x800 on the Deck). Optional launch options: ROGUE_DUELIST_FULLSCREEN=0 %command% for a window,
     or ROGUE_DUELIST_SIZE=1920,1080 %command% for another screen size (for example a TV in Game Mode).
  Your progress is saved in the game's own browser profile on that device (~/.local/share/rogue-duelist-tcg, or in
  the browser's Flatpak folder), separate from Windows.

How to run it as a Docker container (a home server, NAS or PC that others on your network can reach)
  1. In this folder: docker compose up -d
     (or: docker build -t rogue-duelist-tcg . and docker run -d -p @PORT@:@PORT@ rogue-duelist-tcg)
  2. On any device in your network, open http://<that machine's address>:@PORT@ in the browser.
  3. Stop it with: docker compose down. After a new version: unzip it and run docker compose up -d --build.
  Progress is saved in each player's browser, not in the container, and a different address keeps its own save
  (the container's address does not share the save of "Start Rogue Duelist" on that PC). Plain http works for
  playing; installing it as an app from the browser needs https.

Unofficial fan project. Card images, names and characters belong to their owners.
'''


def main():
    version = (ROOT / 'VERSION').read_text().strip()
    mod = json.loads((ROOT / 'data/mod-edition.json').read_text(encoding='utf8')).get('version')
    if mod:  # the mod's own version (data/mod-edition.json, user 2026-12-06)
        version += f' TCG {mod}'
    py = sys.executable
    public = '--public' in sys.argv
    print('Syncing the web files' + (' without the personal files' if public else ', personal files included') + ' ...', flush=True)
    subprocess.run([py, '-B', str(ROOT / 'tools/build_android.py'), '--sync-public' if public else '--sync-only'], cwd=ROOT, check=True)
    out = ROOT / 'releases' / ('Rogue-Duelist-TCG-public' if public else 'Rogue-Duelist-TCG')  # a fixed name: a new build replaces the old one
    if out.exists():
        shutil.rmtree(out)
    game = out / 'game files'
    try:
        print('Building the web edition ...', flush=True)
        subprocess.run([py, '-B', str(ROOT / 'tools/build_pwa.py'), '--output', str(game), '--local'], cwd=ROOT, check=True)
        # build_pwa also writes its own zip and build record next to its folder: only the starter and the folder stay.
        for extra in (out / 'game files.zip', out / 'game files-build.json'):
            if extra.exists():
                extra.unlink()
        personal = [p for p in game.rglob('*') if 'personal' in p.relative_to(game).parts]
        if public and personal:
            raise SystemExit(f'Personal files in the public version: {personal[:3]}')
        if not public and not personal:
            raise SystemExit('The personal files are missing from the friends version.')
        (game / 'server.ps1').write_text(SERVER, encoding='utf-8-sig')
        shutil.copy2(ROOT / 'tools/friends/rogue-duelist.ico', game / 'rogue-duelist.ico')
        (out / 'Start Rogue Duelist.cmd').write_text(STARTER.replace('\n', '\r\n'), encoding='ascii')
        (game / 'server.py').write_text(LINUX_SERVER, encoding='utf8', newline='\n')
        (out / 'Start Rogue Duelist.sh').write_text(LINUX_STARTER, encoding='utf8', newline='\n')
        (out / 'Dockerfile').write_text(DOCKERFILE, encoding='utf8', newline='\n')
        (out / 'compose.yaml').write_text(COMPOSE, encoding='utf8', newline='\n')
        (out / '.dockerignore').write_text(DOCKERIGNORE, encoding='utf8', newline='\n')
        (out / 'README.txt').write_text(README.replace('VERSION', version).replace('@PORT@', str(PORT)).replace('\n', '\r\n'), encoding='utf8')
        zip_path = out.parent / (out.name + '.zip')  # not with_suffix: the version's dots are not an extension
        if zip_path.exists():
            zip_path.unlink()
        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
            for p in sorted(out.rglob('*')):
                if p.is_file():
                    name = (Path(out.name) / p.relative_to(out)).as_posix()
                    if p.suffix == '.sh':  # executable when unzipped on Linux (Unix entry, mode 755)
                        info = zipfile.ZipInfo.from_file(p, name)
                        info.create_system, info.external_attr, info.compress_type = 3, (0o100755 << 16), zipfile.ZIP_DEFLATED
                        z.writestr(info, p.read_bytes())
                    else:
                        z.write(p, name)
        size = sum(p.stat().st_size for p in out.rglob('*') if p.is_file())
        print(f'Friends version: {out} ({size / 2**20:.0f} MiB), zip: {zip_path} ({zip_path.stat().st_size / 2**20:.0f} MiB)')
    finally:
        # Back to the full working copy (personal files included) for the user's own preview.
        subprocess.run([py, '-B', str(ROOT / 'tools/build_android.py'), '--sync-only'], cwd=ROOT, check=True)


if __name__ == '__main__':
    main()
