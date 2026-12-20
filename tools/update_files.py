"""File lists for differential updates (user, 2026-12-20: "I would prefer to only Download differences Files in both
Android and PC and update through those" ... "make IT Auto restart in PC").

Every build writes two lists:

- the installed list, inside the build: every game file with its size and SHA-256. Android: assets/web/update-files.json
  in the APK. PC: "game files/update-files.json" in the folder. The game compares it with the newest release's list.
- the release list, uploaded next to the APK or zip as <name>-files.json.gz: the same files plus where each one's bytes
  sit in that APK or zip (offset, stored size, method). The updater fetches only the changed files' bytes from the
  release's own APK or zip with HTTP range requests, checks each against its SHA-256 and swaps them in. A player who
  skipped releases jumps straight to the newest: each changed file is fetched once, in its newest form.

Android also records "native", a fingerprint of the app's own code and resources (classes.dex, res/, the manifest's
source). When it differs, files alone cannot update the app and the full APK is offered instead.
"""
import gzip
import hashlib
import json
import struct
import zipfile
from pathlib import Path

FORMAT = 1
NAME = 'update-files.json'


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def _measure(source):
    data = source if isinstance(source, bytes) else Path(source).read_bytes()
    return [len(data), sha256(data)]


def installed_list(version, files, native=None):
    """files: {relative posix path: bytes or a file path}. Returns the installed list as compact JSON bytes."""
    doc = {'format': FORMAT, 'version': version, 'files': {p: _measure(s) for p, s in sorted(files.items())}}
    if native:
        doc['native'] = native
    return json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode('utf8')


def _data_offset(fp, info):
    fp.seek(info.header_offset)
    head = fp.read(30)
    if head[:4] != b'PK\x03\x04':
        raise RuntimeError(f'{info.filename}: no local header')
    name_len, extra_len = struct.unpack('<HH', head[26:30])
    return info.header_offset + 30 + name_len + extra_len


def release_list(archive, installed, prefix):
    """The release list for archive (the final, signed APK or the zip): installed (its installed list as bytes or dict)
    plus each file's [offset, stored size, method] in archive, where the file is the entry prefix + path. Every entry is
    read back and checked against the installed list, so a list never points at the wrong bytes."""
    doc = json.loads(installed) if isinstance(installed, (bytes, str)) else dict(installed)
    archive = Path(archive)
    files = {}
    with zipfile.ZipFile(archive) as z, open(archive, 'rb') as fp:
        entries = {i.filename: i for i in z.infolist()}
        for path, (size, digest) in doc['files'].items():
            info = entries.get(prefix + path)
            if info is None:
                raise RuntimeError(f'{archive.name}: {prefix + path} is listed but not in the archive')
            if info.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
                raise RuntimeError(f'{info.filename}: unsupported compression {info.compress_type}')
            data = z.read(info)
            if len(data) != size or sha256(data) != digest:
                raise RuntimeError(f'{info.filename}: archive bytes differ from the installed list')
            files[path] = [size, digest, _data_offset(fp, info), info.compress_size, info.compress_type]
    doc['files'] = files
    doc['archive'] = {'size': archive.stat().st_size, 'prefix': prefix}
    return gzip.compress(json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode('utf8'), 9, mtime=0)


def write_release_list(archive, installed, prefix, out):
    data = release_list(archive, installed, prefix)
    Path(out).write_bytes(data)
    return out
