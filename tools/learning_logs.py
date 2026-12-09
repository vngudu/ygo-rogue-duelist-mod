"""The community's learning log outside the game (user, 2026-12-02: "make an importer, where the community can import to
an evergrowing log"). Works on a database folder with the game's own format (learning_log.py), so files exported from
the game (.json.gz or .json) can be merged here, and the merged log exported back for players to import.

    python tools/learning_logs.py import FILE...      [--db learning-db]   add only what the database does not have
    python tools/learning_logs.py export OUT.json.gz  [--db learning-db]   the whole merged log
    python tools/learning_logs.py summary             [--db learning-db]
"""
import argparse
import gzip
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def read(path):
    raw = Path(path).read_bytes()
    return (gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw).decode('utf8')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('action', choices=('import', 'export', 'summary'))
    ap.add_argument('files', nargs='*')
    ap.add_argument('--db', default=str(ROOT / 'learning-db'), help='database folder (default: learning-db)')
    a = ap.parse_args()
    import storage
    storage.ROOT = Path(a.db).resolve()
    import learning_log as L
    if a.action == 'import':
        if not a.files:
            ap.error('name the files to import')
        for f in a.files:
            r = L.import_log(read(f))
            print(f'{f}: {r["added"]} new, {r["already"]} already there, {r["invalid"]} unreadable; database: {r["total"]} records')
    elif a.action == 'export':
        if len(a.files) != 1:
            ap.error('name one output file')
        out = Path(a.files[0])
        data = json.dumps(L.export(), separators=(',', ':')).encode('utf8')
        out.write_bytes(gzip.compress(data) if out.suffix == '.gz' else data)
        print(f'{out}: {L.summary()["records"]} records')
    else:
        print(json.dumps(L.summary(), indent=1))


if __name__ == '__main__':
    main()
