"""Differential Android updates (FileUpdate.java, user 2026-12-20: "only Download differences Files in both Android
and PC"), run on the PC's Java with stand-ins for the Android classes (tools/android_host_test/Stubs.java).

A fake APK v1 is "installed" (its assets folder); releases v2, v3 and v4 are served from a local stand-in for GitHub's
release downloads. Checks: only changed files are fetched; the game then gets the new files, keeps the APK's own for
unchanged ones and loses removed ones; a later update skips files it already has and goes back to the APK's file when
a release does; an app-code change asks for the full APK; installing a newer APK drops the downloaded files.

    python -B tools/test_files_update_android_dec20.py
"""
import hashlib
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import update_files  # noqa: E402
from test_files_update_dec20 import Releases, free_port  # noqa: E402

JDK = next((ROOT / 'dependencies/android/jdk').glob('jdk-*'))
SHA = lambda b: hashlib.sha256(b).hexdigest()  # noqa: E731


def apk(path, files, version, native):
    installed = update_files.installed_list(version, files, native)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('classes.dex', b'dex')
        z.writestr('assets/web/' + update_files.NAME, installed)
        for rel, data in files.items():
            z.writestr(zipfile.ZipInfo('assets/web/' + rel), data, compress_type=zipfile.ZIP_STORED if rel.endswith('.m4a') else zipfile.ZIP_DEFLATED)
    return installed


def main():
    tmp = Path(tempfile.mkdtemp(prefix='rd-android-update-'))
    rel_port = free_port()
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', rel_port), Releases)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    repo = f'http://127.0.0.1:{rel_port}/r/'
    try:
        # The host build of FileUpdate.java with the stand-ins.
        src, classes = tmp / 'src', tmp / 'classes'
        for chunk in (ROOT / 'tools/android_host_test/Stubs.java').read_text(encoding='utf8').split('//@@ ')[1:]:
            name, body = chunk.split('\n', 1)
            (src / name.strip()).parent.mkdir(parents=True, exist_ok=True)
            (src / name.strip()).write_text(body, encoding='utf8')
        fu = (ROOT / 'android/src/com/shadowrun/game/FileUpdate.java').read_text(encoding='utf8')
        assert fu.count('static final String RELEASES="";') == 1
        (src / 'com/shadowrun/game/FileUpdate.java').write_text(fu.replace('static final String RELEASES="";', f'static final String RELEASES="{repo}";'), encoding='utf8')
        subprocess.run([str(JDK / 'bin/javac.exe'), '-encoding', 'UTF-8', '-d', str(classes), *map(str, src.rglob('*.java'))], check=True)

        big = os.urandom(400000)
        v1 = {'index.html': b'<html>1</html>', 'a.js': b'export const a=1;\n' * 40, 'music/big.m4a': big, 'gone.txt': b'bye', 'img/b.png': b'\x89PNG' + b'b' * 500}
        v2 = {k: v for k, v in v1.items() if k != 'gone.txt'}
        v2.update({'a.js': b'export const a=2;\n' * 40, 'd.js': b'export const d=2;\n'})
        v3 = dict(v2)
        v3.update({'a.js': v1['a.js'], 'e.js': b'export const e=3;\n'})
        v4 = dict(v3)
        v4['index.html'] = b'<html>4</html>'
        rel = tmp / 'release'
        rel.mkdir()
        Releases.root = rel
        lists = {}
        for n, files, native in ((2, v2, 'N1'), (3, v3, 'N1'), (4, v4, 'N2')):
            p = rel / f'Rogue-Duelist-TCG-v0.2.64-1.0.{n}-Android.apk'
            inst = apk(p, files, f'0.2.64-tcg-1.0.{n}', native)
            lists[n] = (update_files.write_release_list(p, inst, 'assets/web/', rel / (p.stem + '-files.json.gz')).name, p.name)
        a1 = tmp / 'v1.apk'
        apk(a1, v1, '0.2.64-tcg-1.0.1', 'N1')
        assets = tmp / 'assets'
        with zipfile.ZipFile(a1) as z:
            for i in z.infolist():
                if i.filename.startswith('assets/'):
                    z.extract(i, tmp)
        files_dir = tmp / 'files'
        files_dir.mkdir()
        paths = ['index.html', 'a.js', 'music/big.m4a', 'gone.txt', 'img/b.png', 'd.js', 'e.js']

        def drive(stamp, *cmd):
            out = subprocess.run([str(JDK / 'bin/java.exe'), '-cp', str(classes), 'Driver', str(assets), str(files_dir), str(stamp), *cmd, ','.join(paths)],
                                 capture_output=True, text=True, timeout=120)
            assert out.returncode == 0, out.stderr
            lines = {l.split(' ', 1)[0]: l.split(' ', 1)[1] for l in out.stdout.splitlines() if ' ' in l}
            served = dict(x.split('=', 1) for x in lines['SERVED'].split())
            return {k: json.loads(v) for k, v in lines.items() if k != 'SERVED'}, served

        def expect(served, files):
            for p in paths:
                want = SHA(files[p]) if p in files else 'missing'
                assert served[p] == want, (p, served[p], want)

        _, served = drive(1, 'show')
        expect(served, v1)
        Releases.ranges = []
        res, served = drive(1, 'update', repo + lists[2][0], repo + lists[2][1])
        assert res['PLAN']['state'] == 'planned' and res['PLAN']['files'] == 2 and res['PLAN']['removed'] == 1, res
        assert res['DONE']['state'] == 'ready', res
        assert res['PLAN']['total'] < 3000 and all(b - a < 3000 for a, b in Releases.ranges), (res, Releases.ranges)
        expect(served, v2)
        _, served = drive(1, 'show')  # the app started again
        expect(served, v2)
        res, served = drive(1, 'update', repo + lists[3][0], repo + lists[3][1])
        assert res['PLAN']['files'] == 1 and res['DONE']['state'] == 'ready', res  # only e.js: a.js is the APK's again, d.js kept
        expect(served, v3)
        res, served = drive(1, 'update', repo + lists[4][0], repo + lists[4][1])
        assert res['PLAN']['state'] == 'native' and 'DONE' not in res, res
        expect(served, v3)
        _, served = drive(2, 'show')  # a newer APK was installed: its own files again
        expect(served, v1)
        assert not (files_dir / 'web-update').exists()
        print('android: update 1->2 fetched only changed files, 2->3 reused and fell back to the APK, app-code change asks for the APK, new APK drops downloads')
        print('ok')
    finally:
        httpd.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
