"""Imports the duel music of the fan game "Duelist World" as personal assets (user, 2026-12-06: "Unpack and put as
personal assets into our game. Extend the cosmetics with music ... The additionals are unlockable").

Reads the 7-Zip archive Duelist World.exe (it is never run) or a folder already extracted from it, and copies the
music, not the sound effects, into assets/personal/music:
  Duelists of the Roses, Tag Force 5, The Sacred Cards, Reshef of Destruction, Forbidden Memories, Link Evolution and
  7 Trials to Glory: every .ogg of at least 45 seconds; a file the same length as one already taken in the same game
  (within a second and 5 % in size) is a copy and is skipped. EDOPro's default music (freely licensed tracks with their
  own titles): the six songs, not the short loss jingle.
assets/personal/music/index.json lists them in game order: {tracks: [{id, title, game, file, seconds}]}. The files
keep their format (Ogg Vorbis, MP3); nothing is re-encoded (no encoder on this PC).

    python -B tools/import_duelist_world_music.py "C:/Users/vietn/Downloads/Duelist World.exe"
    python -B tools/import_duelist_world_music.py <folder holding "Duelist World">
"""
import json
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/personal/music'
SEVEN_ZIP = Path('C:/Program Files/7-Zip/7z.exe')
# (folder in the archive, id prefix, game name)
GAMES = [
    ('build/dotr-native-port/reference/assets/dotr/audio/musicdor', 'dotr', 'Duelists of the Roses'),
    ('assets/tf5/audio', 'tf5', 'Tag Force 5'),
    ('assets/campaigns/sacred-cards/audio', 'sacred', 'The Sacred Cards'),
    ('assets/campaigns/reshef/audio', 'reshef', 'Reshef of Destruction'),
    ('assets/fm/audio', 'fm', 'Forbidden Memories'),
    ('assets/link_evolution/audio', 'le', 'Link Evolution'),
    ('assets/campaigns/seven-trials/audio', 'trials', '7 Trials to Glory'),
]
# Link Evolution's files have names; these are what its menus call them.
LE_TITLES = {'mus_title': 'Title', 'mus_duel_01': 'Main Duel', 'mus_duel_04': 'Duel 04', 'mus_ng_duel_09': 'Duel 09',
             'duel_1_y': 'Advantage', 'duel_1_r': 'Disadvantage', 'duel_2_y': 'Advantage 2', 'duel_2_r': 'Disadvantage 2',
             'mus_arc_v': 'ARC-V', 'mus_vrains': 'VRAINS', 'mus_tutorial': 'Tutorial', 'mus_results': 'Results',
             'music_battle_low': 'Battle (Low)', 'music_ui_01': 'Menu', 'system_deck': 'Deck Edit', 'system_result': 'Result'}
EDOPRO = [('duel', 'edopro-duel', 'Chad Crouch – Algorithms'), ('advantage', 'edopro-advantage', 'Ketsa – Mission Ready'),
          ('disadvantage', 'edopro-disadvantage', 'Mid-Air Machine – Underneath the World'),
          ('deck', 'edopro-deck', 'Chad Crouch – Bon Journée'), ('menu', 'edopro-menu', 'Chad Crouch – Barefoot'),
          ('win', 'edopro-win', 'Steve Combs – Small Victory')]
MIN_SECONDS = 45


def ogg_seconds(path):
    d = path.read_bytes()
    if d[:4] != b'OggS':
        return 0
    i = d.find(b'\x01vorbis')
    if i < 0:
        return 0
    rate = struct.unpack('<I', d[i + 12:i + 16])[0]
    k = d.rfind(b'OggS')
    return struct.unpack('<q', d[k + 6:k + 14])[0] / rate


def mp3_seconds(path):
    """Rough length of a constant-bitrate MP3 from its first frame header."""
    d = path.read_bytes()
    i = 10 + ((d[6] & 127) << 21 | (d[7] & 127) << 14 | (d[8] & 127) << 7 | d[9] & 127) if d[:3] == b'ID3' else 0
    while i < len(d) - 4 and not (d[i] == 0xFF and d[i + 1] & 0xE0 == 0xE0):
        i += 1
    rates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
    kbps = rates[d[i + 2] >> 4] or 128
    return (len(d) - i) * 8 / (kbps * 1000)


def source_folder(arg):
    p = Path(arg)
    if p.is_dir():
        return (p / 'Duelist World') if (p / 'Duelist World').is_dir() else p, None
    tmp = Path(tempfile.mkdtemp(prefix='duelist-world-'))
    patterns = [f'Duelist World\\{g[0]}\\*'.replace('/', '\\') for g in GAMES] + ['Duelist World\\assets\\audio\\edopro\\BGM\\*']
    subprocess.run([str(SEVEN_ZIP), 'x', str(p), f'-o{tmp}', '-y', '-r', *patterns], check=True, stdout=subprocess.DEVNULL)
    return tmp / 'Duelist World', tmp


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src, tmp = source_folder(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    tracks = []
    for folder, prefix, game in GAMES:
        taken = []
        for f in sorted((src / folder).glob('*.ogg')):
            sec = ogg_seconds(f)
            if sec < MIN_SECONDS:
                continue
            size = f.stat().st_size
            if any(abs(sec - s) < 1 and abs(size - z) <= .05 * max(size, z) for s, z in taken):
                continue
            taken.append((sec, size))
            stem = f.stem.lower().replace('_', '-')
            for p in (prefix + '-', 'bgm-'):
                stem = stem[len(p):] if stem.startswith(p) else stem
            tid = f'dw-{prefix}-{stem}'
            title = LE_TITLES.get(f.stem, f.stem) if prefix == 'le' else f'Track {len(taken):02d}'
            shutil.copy2(f, OUT / f'{tid}.ogg')
            tracks.append(dict(id=tid, title=title, game=game, file=f'{tid}.ogg', seconds=round(sec)))
    for folder, tid, title in EDOPRO:
        f = next((src / 'assets/audio/edopro/BGM' / folder).glob('*.mp3'), None)
        if f:
            shutil.copy2(f, OUT / f'{tid}.mp3')
            tracks.append(dict(id=tid, title=title, game='EDOPro', file=f'{tid}.mp3', seconds=round(mp3_seconds(f))))
    keep = {t['file'] for t in tracks} | {'index.json'}
    for old in OUT.iterdir():
        if old.name not in keep:
            old.unlink()
    (OUT / 'index.json').write_text(json.dumps(dict(
        _note='Written by tools/import_duelist_world_music.py: duel music from the fan game Duelist World (personal use).',
        tracks=tracks), ensure_ascii=False, indent=0) + '\n', encoding='utf8')
    if tmp:
        shutil.rmtree(tmp, ignore_errors=True)
    from collections import Counter
    print(len(tracks), 'tracks,', round(sum((OUT / t['file']).stat().st_size for t in tracks) / 1e6), 'MB:', dict(Counter(t['game'] for t in tracks)))


if __name__ == '__main__':
    main()
