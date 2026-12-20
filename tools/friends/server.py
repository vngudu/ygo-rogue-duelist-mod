# Serves "game files" on this PC only (http://localhost:@PORT@) for Rogue Duelist TCG. Started by Start Rogue Duelist.sh.
# It also installs updates (tools/update_files.py, user 2026-12-20: "only Download differences Files" ... "make IT Auto
# restart in PC"): the game asks it to compare this folder's update-files.json with a release's file list, it fetches
# only the changed files' bytes from the release zip on GitHub, checks each one's SHA-256, swaps them in and starts
# itself again (same process, so the starter keeps waiting on it), and the game reloads. Nothing is changed until every
# file has arrived and checked out.
import gzip, hashlib, http.server, json, os, re, shutil, signal, sys, threading, time, urllib.request, uuid, zlib
ROOT = os.path.dirname(os.path.abspath(__file__))
FOLDER = os.path.dirname(ROOT)
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else @PORT@
# This PC only; the Docker image sets RD_HOST=0.0.0.0 so other devices on the network can play.
HOST = os.environ.get('RD_HOST', '127.0.0.1')
RELEASES = 'https://github.com/@REPO@/releases/download/'
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
         '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm', '.zip': 'application/zip',
         '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
         '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4',
         '.webm': 'video/webm', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
         '.webmanifest': 'application/manifest+json', '.lua': 'text/plain; charset=utf-8', '.py': 'text/plain; charset=utf-8', '.data': 'application/octet-stream'}

UPDATE = {'state': 'idle', 'done': 0, 'total': 0, 'error': ''}
PLAN = {}
APPLY = threading.Event()


def safe(p):
    return bool(p) and not p.startswith('/') and '\\' not in p and ':' not in p and all(x not in ('', '.', '..') for x in p.split('/'))


def writable():
    if '@' in RELEASES:
        return False
    try:
        probe = os.path.join(FOLDER, f'.update-probe-{uuid.uuid4().hex}')
        open(probe, 'w').close()
        os.remove(probe)
        return True
    except OSError:
        return False


def fetch(url, first=None, last=None, total=None, count=False):
    if not url.startswith(RELEASES):
        raise ValueError('Unexpected download address.')
    req = urllib.request.Request(url, headers={'User-Agent': 'Rogue-Duelist-Updater', 'Accept-Encoding': 'identity'})
    if first is not None:
        req.add_header('Range', f'bytes={first}-{last}')
    with urllib.request.urlopen(req, timeout=60) as r:
        if first is not None and (r.status != 206 or r.headers.get('Content-Range') != f'bytes {first}-{last}/{total}'):
            raise OSError('GitHub did not send the requested part of the update.')
        parts = []
        while True:
            chunk = r.read(262144)
            if not chunk:
                break
            parts.append(chunk)
            if count:
                UPDATE['done'] += len(chunk)
        return b''.join(parts)


def plan(list_url, archive_url):
    if not archive_url.startswith(RELEASES):
        raise ValueError('Unexpected download address.')
    remote = json.loads(gzip.decompress(fetch(list_url)))
    if remote.get('format') != 1 or not remote.get('archive'):
        raise ValueError('This update needs the full download.')
    with open(os.path.join(ROOT, 'update-files.json'), encoding='utf8') as f:
        local = json.load(f)['files']
    need, removed = [], []
    for p, v in remote['files'].items():
        if not safe(p):
            raise ValueError('The update lists an unsafe file name.')
        same = local.get(p) == v[:2]
        if same:
            try:
                same = os.path.getsize(os.path.join(FOLDER, p)) == v[0]
            except OSError:
                same = False
        if not same:
            need.append((p, *v))
    removed = [p for p in local if p not in remote['files'] and safe(p)]
    # Neighbouring files in the zip come in one request (gaps under 256 KB, at most 32 MB a request).
    groups = []
    for e in sorted(need, key=lambda e: e[3]):
        end = e[3] + e[4] - 1
        if groups and e[3] - groups[-1][1] <= 262144 and end - groups[-1][0] < 33554432:
            groups[-1][1] = max(groups[-1][1], end)
            groups[-1][2].append(e)
        else:
            groups.append([e[3], end, [e]])
    PLAN.clear()
    PLAN.update(archive=archive_url, size=remote['archive']['size'], version=remote['version'], groups=groups, need=need, removed=removed,
                files={p: v[:2] for p, v in remote['files'].items()})
    return {'version': remote['version'], 'files': len(need), 'removed': len(removed), 'bytes': sum(g[1] - g[0] + 1 for g in groups)}


def download():
    stage = os.path.join(FOLDER, '.update')
    new = os.path.join(stage, 'new')
    try:
        shutil.rmtree(stage, ignore_errors=True)
        os.makedirs(new)
        UPDATE.update(state='downloading', done=0, total=sum(g[1] - g[0] + 1 for g in PLAN['groups']), error='')
        for first, last, items in PLAN['groups']:
            data = fetch(PLAN['archive'], first, last, PLAN['size'], count=True)
            for p, size, digest, offset, stored, method in items:
                chunk = data[offset - first:offset - first + stored]
                body = chunk if method == 0 else zlib.decompress(chunk, -15)
                if len(body) != size or hashlib.sha256(body).hexdigest() != digest:
                    raise OSError(f'A downloaded file is damaged ({p}). Please try again.')
                target = os.path.join(new, p)
                os.makedirs(os.path.dirname(target), exist_ok=True)
                with open(target, 'wb') as f:
                    f.write(body)
        UPDATE['state'] = 'restarting'
        time.sleep(0.7)  # let the page read "restarting"
        APPLY.set()
        threading.Thread(target=server.shutdown, daemon=True).start()
    except Exception as error:  # shown in the game
        UPDATE.update(state='error', error=str(error) or 'The update could not be downloaded.')


def install():
    """Swaps the checked files in (old ones kept in .update/old until all are in place, put back on any failure), writes
    the new update-files.json last and removes .update."""
    stage = os.path.join(FOLDER, '.update')
    new, old = os.path.join(stage, 'new'), os.path.join(stage, 'old')
    moved, placed = [], []

    def move(a, b):
        os.makedirs(os.path.dirname(b), exist_ok=True)
        os.replace(a, b)
    try:
        for p in [e[0] for e in PLAN['need']] + PLAN['removed']:
            if os.path.isfile(os.path.join(FOLDER, p)):
                move(os.path.join(FOLDER, p), os.path.join(old, p))
                moved.append(p)
        for e in PLAN['need']:
            move(os.path.join(new, e[0]), os.path.join(FOLDER, e[0]))
            placed.append(e[0])
            if e[0].endswith('.sh'):
                os.chmod(os.path.join(FOLDER, e[0]), 0o755)
        listed = os.path.join(ROOT, 'update-files.json')
        with open(listed + '.new', 'w', encoding='utf8') as f:
            json.dump({'format': 1, 'version': PLAN['version'], 'files': PLAN['files']}, f, separators=(',', ':'), ensure_ascii=False)
        os.replace(listed + '.new', listed)
        shutil.rmtree(stage, ignore_errors=True)
    except Exception as error:
        print(f'The update could not be installed: {error}. The previous version is kept.', flush=True)
        for p in placed:
            try:
                os.remove(os.path.join(FOLDER, p))
            except OSError:
                pass
        for p in moved:
            try:
                move(os.path.join(old, p), os.path.join(FOLDER, p))
            except OSError:
                pass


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

    def json(self, obj, code=200):
        body = json.dumps(obj).encode('utf8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def update(self, post):
        # Only the game's own page: a custom header other sites cannot send without a CORS answer this server never gives.
        host = (self.headers.get('Host') or '').split(':')[0]
        if self.headers.get('X-Rogue-Update') != '1' or host not in ('localhost', '127.0.0.1'):
            return self.json({'error': 'Forbidden'}, 403)
        path = self.path.split('?')[0]
        if path == '/__update/info':
            return self.json({'ok': True, 'writable': writable(), 'state': UPDATE['state']})
        if path == '/__update/status':
            return self.json(UPDATE)
        if not post:
            return self.json({'error': 'POST only'}, 405)
        busy = UPDATE['state'] in ('downloading', 'restarting')
        if path == '/__update/plan':
            if busy:
                return self.json({'error': 'An update is already running.'}, 409)
            try:
                ask = json.loads(self.rfile.read(int(self.headers.get('Content-Length') or 0)) or b'{}')
                UPDATE.update(state='idle', error='')
                return self.json(plan(str(ask.get('list')), str(ask.get('archive'))))
            except Exception as error:
                return self.json({'error': str(error) or 'Could not read the update.'}, 502)
        if path == '/__update/start':
            if busy or not PLAN:
                return self.json({'error': 'Nothing to download.'}, 409)
            UPDATE.update(state='downloading', done=0, error='')
            threading.Thread(target=download, daemon=True).start()
            return self.json({'state': 'downloading'})
        return self.json({'error': 'Unknown'}, 404)

    def do_GET(self):
        if self.path.startswith('/__update/'):
            return self.update(False)
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith('/__update/'):
            return self.update(True)
        self.send_error(405)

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
    allow_reuse_address = True

    def handle_error(self, request, client_address):
        pass  # a closed tab mid-download is not an error


for attempt in range(40):  # after an update the old server may still be letting go of the port
    try:
        server = Server((HOST, PORT), Handler)
        break
    except OSError:
        if attempt == 39:
            print(f'The game could not start on port {PORT}. Is it already running?')
            sys.exit(1)
        time.sleep(0.25)
print(f'Rogue Duelist TCG is running on http://localhost:{PORT}/' + (' (open to this network)' if HOST != '127.0.0.1' else '') + ' - close this to stop the game.', flush=True)
signal.signal(signal.SIGTERM, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt))  # docker stop
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
server.server_close()
if APPLY.is_set():
    print('Installing the update ...', flush=True)
    install()
    again = [sys.executable, os.path.join(ROOT, 'server.py'), str(PORT)]
    if os.name == 'nt':  # Windows has no real exec (and it does not quote "game files")
        import subprocess
        subprocess.Popen(again)
    else:  # the same process, so the starter's wait and kill still apply
        os.execv(sys.executable, again)
