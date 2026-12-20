"""Differential PC updates (user, 2026-12-20: "only Download differences Files" ... "make IT Auto restart in PC").

Builds an old and a new game folder, serves the new one's zip and file list from a local stand-in for GitHub's release
downloads (byte ranges, a redirect like GitHub's), runs the real server.py and, on Windows, server.ps1 on the old
folder, and asks them to update: only changed files may be fetched, the folder must end up exactly like the new one
(changed, added and removed files, update-files.json), and the server must answer again by itself afterwards.

    python -B tools/test_files_update_dec20.py
"""
import http.server
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import update_files  # noqa: E402

NAME = 'Rogue-Duelist-TCG'


def free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def make(folder, files, version):
    if folder.exists():
        shutil.rmtree(folder)
    for rel, data in files.items():
        p = folder / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
    installed = update_files.installed_list(version, {p.relative_to(folder).as_posix(): p for p in sorted(folder.rglob('*')) if p.is_file()})
    (folder / 'game files' / update_files.NAME).write_bytes(installed)
    return installed


class Releases(http.server.BaseHTTPRequestHandler):
    """/r/<name> answers with a redirect to /blob/<name>, which serves byte ranges (as GitHub's release downloads do)."""
    root = None
    ranges = []

    def log_message(self, *a):
        pass

    def do_GET(self):
        if self.path.startswith('/r/'):
            self.send_response(302)
            self.send_header('Location', '/blob/' + self.path[3:])
            self.end_headers()
            return
        f = self.root / self.path[len('/blob/'):]
        data = f.read_bytes()
        m = re.match(r'bytes=(\d+)-(\d+)$', self.headers.get('Range') or '')
        if m:
            a, b = int(m[1]), int(m[2])
            Releases.ranges.append((a, b))
            self.send_response(206)
            self.send_header('Content-Range', f'bytes {a}-{b}/{len(data)}')
            data = data[a:b + 1]
        else:
            self.send_response(200)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def call(port, path, body=None, timeout=60):
    req = urllib.request.Request(f'http://localhost:{port}/__update/{path}', data=json.dumps(body).encode() if body is not None else None,
                                 headers={'X-Rogue-Update': '1', 'Content-Type': 'application/json'}, method='POST' if body is not None else 'GET')
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


def same_list(path, installed):
    try:
        a, b = json.loads(path.read_bytes().decode('utf-8-sig')), json.loads(installed)
    except (OSError, ValueError):
        return False
    return a['version'] == b['version'] and a['files'] == b['files']


def pid_on(port):
    out = subprocess.run(['netstat', '-ano', '-p', 'TCP'], capture_output=True, encoding='oem', errors='ignore').stdout or ''
    for line in out.splitlines():
        parts = line.split()
        if len(parts) >= 5 and parts[1].endswith(f':{port}') and parts[3] == 'LISTENING':
            return int(parts[4])
    return None


def run(kind, tmp, rel_port):
    old, new = tmp / kind / 'old' / NAME, tmp / kind / 'new' / NAME
    big = os.urandom(300000)
    base = {'game files/index.html': b'<html>old</html>', 'game files/a.js': b'export const a=1;\n' * 50,
            'game files/music.m4a': big, 'game files/gone.txt': b'bye', 'game files/sub/c.json': b'{"c":1}',
            'Start Rogue Duelist.sh': b'#!/bin/sh\necho old\n', 'Start Rogue Duelist.cmd': b'@echo old\r\n'}
    changed = dict(base)
    changed.pop('game files/gone.txt')
    changed.update({'game files/a.js': b'export const a=2;\n' * 50, 'game files/new/d.js': b'export const d=4;\n',
                    'Start Rogue Duelist.sh': b'#!/bin/sh\necho new\n', 'game files/sub/c.json': b'{"c":2}'})
    repo = f'http://127.0.0.1:{rel_port}/r/'
    port = free_port()
    template = (ROOT / 'tools/friends' / ('server.py' if kind == 'py' else 'server.ps1')).read_text(encoding='utf8')
    server_text = template.replace('@PORT@', str(port)).replace('https://github.com/@REPO@/releases/download/', repo)
    server_name = 'game files/' + ('server.py' if kind == 'py' else 'server.ps1')
    encode = (lambda s: s.encode('utf8')) if kind == 'py' else (lambda s: b'\xef\xbb\xbf' + s.encode('utf8'))
    base[server_name] = changed[server_name] = encode(server_text)
    changed[server_name] += b'\n# new\n' if kind == 'py' else b'\r\n# new\r\n'
    make(old, base, '0.2.64-tcg-1.0.10')
    installed = make(new, changed, '0.2.64-tcg-1.0.11')
    out = tmp / kind / 'release'
    out.mkdir(parents=True, exist_ok=True)
    zip_path = out / f'Rogue-Duelist-TCG-v0.2.64-1.0.11-PC-{kind}.zip'
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(new.rglob('*')):
            if p.is_file():
                z.write(p, (Path(NAME) / p.relative_to(new)).as_posix(), compress_type=zipfile.ZIP_STORED if p.suffix == '.m4a' else zipfile.ZIP_DEFLATED)
    files_list = update_files.write_release_list(zip_path, installed, NAME + '/', out / (zip_path.stem + '-files.json.gz'))
    Releases.root, Releases.ranges = out, []

    if kind == 'py':
        proc = subprocess.Popen([sys.executable, '-B', str(old / server_name), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        log = open(tmp / kind / 'server.log', 'w')
        proc = subprocess.Popen(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(old / server_name), '-Port', str(port)],
                                stdout=log, stderr=subprocess.STDOUT, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try:
        for _ in range(80):
            try:
                info = call(port, 'info', timeout=2)
                break
            except OSError:
                time.sleep(0.25)
        else:
            raise AssertionError(f'{kind}: server did not start')
        assert info['ok'] and info['writable'], info
        # Other sites can't drive it: no custom header, no answer.
        try:
            urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}/__update/info'), timeout=5)
            raise AssertionError(f'{kind}: answered without the header')
        except urllib.error.HTTPError as e:
            assert e.code == 403, e.code
        plan = call(port, 'plan', {'list': repo + files_list.name, 'archive': repo + zip_path.name})
        assert plan['version'] == '0.2.64-tcg-1.0.11' and plan['files'] == 5 and plan['removed'] == 1, plan
        assert plan['bytes'] < 50000, plan  # the 300 KB song is unchanged and not fetched
        # A download address outside the releases is refused.
        try:
            call(port, 'plan', {'list': 'https://example.com/x.json.gz', 'archive': repo + zip_path.name})
            raise AssertionError(f'{kind}: accepted a foreign address')
        except urllib.error.HTTPError as e:
            assert e.code == 502, e.code
        plan = call(port, 'plan', {'list': repo + files_list.name, 'archive': repo + zip_path.name})
        call(port, 'start', {})
        seen, deadline = set(), time.time() + 90
        while time.time() < deadline:
            try:
                s = call(port, 'status', timeout=3)
                seen.add(s['state'])
                assert s['state'] != 'error', s
                if s['state'] == 'idle' and same_list(old / 'game files' / update_files.NAME, installed):
                    break
            except (OSError, ValueError):
                seen.add('down')
            time.sleep(0.2)
        else:
            log = tmp / kind / 'server.log'
            raise AssertionError(f'{kind}: no restart after the update ({seen})' + (log.read_text(errors='ignore')[-3000:] if log.exists() else ''))
        got = {p.relative_to(old).as_posix(): p.read_bytes() for p in old.rglob('*') if p.is_file()}
        want = {p.relative_to(new).as_posix(): p.read_bytes() for p in new.rglob('*') if p.is_file()}
        assert got.keys() == want.keys(), (sorted(got.keys() ^ want.keys()))
        for k in want:
            assert got[k] == want[k] or (k.endswith(update_files.NAME) and same_list(old / k, want[k])), k
        assert not (old / '.update').exists()
        assert all(b - a < 60000 for a, b in Releases.ranges), Releases.ranges
        with urllib.request.urlopen(f'http://localhost:{port}/new/d.js', timeout=5) as r:
            assert r.read() == changed['game files/new/d.js']
        print(f'{kind}: updated {plan["files"]} files, removed {plan["removed"]}, fetched {plan["bytes"]} bytes, restarted ({sorted(seen)})')
    finally:
        pid = pid_on(port) if os.name == 'nt' else None
        proc.kill()
        if pid and pid != proc.pid:
            subprocess.run(['taskkill', '/F', '/PID', str(pid)], capture_output=True)


def main():
    tmp = Path(tempfile.mkdtemp(prefix='rd-files-update-'))
    rel_port = free_port()
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', rel_port), Releases)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        run('py', tmp, rel_port)
        if os.name == 'nt':
            run('ps1', tmp, rel_port)
        print('ok')
    finally:
        httpd.shutdown()
        time.sleep(0.5)
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
