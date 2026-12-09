"""The duel-start coin toss (android/web/start-toss.js) and the Cosmetics preview (android/web/cosmetics-preview.js),
2026-12-01, plus the Duel Mat and Coin names the preview shows. Adds the texts to the catalog and all 8 languages.
The relic lines and "Heads · Tails" are built from the relic names and Heads/Tails each language already has."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh']
TEXT = {
    'Coin toss · who starts?': ['Münzwurf · Wer beginnt?', 'Lanzamiento de moneda · ¿Quién empieza?', 'Lancer de pièce · Qui commence ?',
                                'Lancio della moneta · Chi inizia?', 'コイントス・先攻は？', '코인 토스 · 누가 먼저?', 'Cara ou coroa · Quem começa?', '投掷硬币 · 谁先攻？'],
    'Who starts': ['Wer beginnt', 'Quién empieza', 'Qui commence', 'Chi inizia', '先攻', '선공', 'Quem começa', '谁先攻'],
    'You go first': ['Du beginnst', 'Empiezas tú', 'Tu commences', 'Inizi tu', 'あなたが先攻', '당신이 선공', 'Você começa', '你先攻'],
    'Your opponent goes first': ['Dein Gegner beginnt', 'Empieza tu adversario', 'Ton adversaire commence', "Inizia l'avversario",
                                 '相手が先攻', '상대가 선공', 'Seu oponente começa', '对手先攻'],
    'Heads: you go first!': ['Kopf: Du beginnst!', '¡Cara: empiezas tú!', 'Face : tu commences !', 'Testa: inizi tu!',
                             '表：あなたが先攻！', '앞면: 당신이 선공!', 'Cara: você começa!', '正面：你先攻！'],
    'Tails: your opponent goes first.': ['Zahl: Dein Gegner beginnt.', 'Cruz: empieza tu adversario.', 'Pile : ton adversaire commence.',
                                         "Croce: inizia l'avversario.", '裏：相手が先攻。', '뒷면: 상대가 선공.', 'Coroa: seu oponente começa.', '反面：对手先攻。'],
    'Press anywhere to continue': ['Zum Fortfahren irgendwo tippen', 'Pulsa en cualquier lugar para continuar', "Appuie n'importe où pour continuer",
                                   'Premi ovunque per continuare', 'どこかを押して続行', '아무 곳이나 눌러 계속', 'Toque em qualquer lugar para continuar', '点击任意处继续'],
    'Preview': ['Vorschau', 'Vista previa', 'Aperçu', 'Anteprima', 'プレビュー', '미리 보기', 'Pré-visualização', '预览'],
    'Your duel': ['Dein Duell', 'Tu duelo', 'Ton duel', 'Il tuo duello', 'あなたのデュエル', '나의 듀얼', 'Seu duelo', '你的决斗'],
    'Not equipped': ['Nicht ausgerüstet', 'Sin equipar', 'Non équipé', 'Non equipaggiato', '未装備', '미장착', 'Não equipado', '未装备'],
    'Duel Mat': ['Duell-Matte', 'Tapete de duelo', 'Tapis de duel', 'Tappetino da duello', 'デュエルマット', '듀얼 매트', 'Tapete de duelo', '决斗垫'],
    'Coin': ['Münze', 'Moneda', 'Pièce', 'Moneta', 'コイン', '코인', 'Moeda', '硬币'],
    'Classic': ['Klassisch', 'Clásica', 'Classique', 'Classica', 'クラシック', '클래식', 'Clássica', '经典'],
}
GO = {'you go first.': 'You go first', 'your opponent goes first.': 'Your opponent goes first'}
RELIC_LINES = [('Premature Triumph', 'you go first.'), ('Blind Fortune', 'your opponent goes first.')]
CTX = 'duel-start coin toss / Cosmetics preview, 2026-12-01'


def main():
    for i, lang in enumerate(LANGS):
        path = ROOT / f'data/i18n/ui/{lang}.json'
        table = json.loads(path.read_text(encoding='utf-8-sig'))
        for key, texts in TEXT.items():
            table[key] = texts[i]
        stop = '。' if lang in ('ja', 'zh') else '.'
        for relic, line in RELIC_LINES:
            table[f'{relic}: {line}'] = f"{table.get(relic, relic)}: {TEXT[GO[line]][i]}{stop}"
        table['Heads · Tails'] = f"{table.get('Heads', 'Heads')} · {table.get('Tails', 'Tails')}"
        path.write_text(json.dumps(table, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    path = ROOT / 'data/i18n/catalog.json'
    catalog = json.loads(path.read_text(encoding='utf-8-sig'))
    have = {r.get('en') for r in catalog}
    for key in [*TEXT, *(f'{r}: {l}' for r, l in RELIC_LINES), 'Heads · Tails']:
        if key not in have:
            catalog.append({'group': 'ui', 'en': key, 'kind': 'exact', 'ctx': CTX})
    path.write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
