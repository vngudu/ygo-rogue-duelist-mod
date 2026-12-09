"""Favourite cosmetics (cosmetic-favorites.js, 2026-12-01: the stars in the Cosmetics pickers and the overview the mode
run screens open) and the mode summary image's new stats (run-card.js: DUELS / LOSSES, DAMAGE TAKEN). Adds them to the
catalog and all 8 languages."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh']
T = {
    'DUELS / LOSSES': ['DUELLE / NIEDERLAGEN', 'DUELOS / DERROTAS', 'DUELS / DÉFAITES', 'DUELLI / SCONFITTE', 'デュエル / 敗北', '듀얼 / 패배', 'DUELOS / DERROTAS', '决斗 / 失败'],
    'DAMAGE TAKEN': ['ERLITTENER SCHADEN', 'DAÑO RECIBIDO', 'DÉGÂTS SUBIS', 'DANNI SUBITI', '受けたダメージ', '받은 데미지', 'DANO SOFRIDO', '受到的伤害'],
    'Favorite cosmetics': ['Lieblings-Kosmetik', 'Cosméticos favoritos', 'Cosmétiques favoris', 'Cosmetici preferiti', 'お気に入りの外観', '즐겨찾는 꾸미기', 'Cosméticos favoritos', '收藏的外观'],
    'Star options on the Cosmetics page to add them here. Choosing one equips it.': [
        'Markiere Optionen auf der Kosmetik-Seite mit einem Stern, um sie hier hinzuzufügen. Eine Auswahl wird sofort ausgerüstet.',
        'Marca opciones con una estrella en la página de Cosméticos para añadirlas aquí. Elegir una la equipa.',
        'Ajoutez une étoile aux options de la page Cosmétiques pour les retrouver ici. En choisir une l’équipe.',
        'Aggiungi una stella alle opzioni nella pagina Cosmetici per trovarle qui. Sceglierne una la equipaggia.',
        '外観ページで星を付けた項目がここに表示されます。選ぶとすぐに装備されます。',
        '꾸미기 페이지에서 별표한 항목이 여기에 표시됩니다. 고르면 바로 장착됩니다.',
        'Marque opções com uma estrela na página de Cosméticos para adicioná-las aqui. Escolher uma a equipa.',
        '在外观页面为选项加星即可添加到这里。选择后立即装备。'],
    'No favorites here yet.': ['Hier noch keine Favoriten.', 'Aún no hay favoritos aquí.', 'Pas encore de favoris ici.', 'Ancora nessun preferito qui.', 'まだお気に入りはありません。', '아직 즐겨찾기가 없습니다.', 'Ainda não há favoritos aqui.', '这里还没有收藏。'],
    'Added to favorites.': ['Zu den Favoriten hinzugefügt.', 'Añadido a favoritos.', 'Ajouté aux favoris.', 'Aggiunto ai preferiti.', 'お気に入りに追加しました。', '즐겨찾기에 추가했습니다.', 'Adicionado aos favoritos.', '已加入收藏。'],
    'Removed from favorites.': ['Aus den Favoriten entfernt.', 'Quitado de favoritos.', 'Retiré des favoris.', 'Rimosso dai preferiti.', 'お気に入りから外しました。', '즐겨찾기에서 제거했습니다.', 'Removido dos favoritos.', '已移出收藏。'],
    'Add to favorites': ['Zu Favoriten hinzufügen', 'Añadir a favoritos', 'Ajouter aux favoris', 'Aggiungi ai preferiti', 'お気に入りに追加', '즐겨찾기에 추가', 'Adicionar aos favoritos', '加入收藏'],
    'Remove from favorites': ['Aus Favoriten entfernen', 'Quitar de favoritos', 'Retirer des favoris', 'Rimuovi dai preferiti', 'お気に入りから外す', '즐겨찾기에서 제거', 'Remover dos favoritos', '移出收藏'],
}
CTX = 'favourite cosmetics / mode summary image stats, 2026-12-01'


def main():
    for i, lang in enumerate(LANGS):
        path = ROOT / f'data/i18n/ui/{lang}.json'
        table = json.loads(path.read_text(encoding='utf-8-sig'))
        for key, texts in T.items():
            table.setdefault(key, texts[i])
        path.write_text(json.dumps(table, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    path = ROOT / 'data/i18n/catalog.json'
    catalog = json.loads(path.read_text(encoding='utf-8-sig'))
    have = {r.get('en') for r in catalog}
    for key in T:
        if key not in have:
            catalog.append({'group': 'ui', 'en': key, 'kind': 'pattern' if '{' in key else 'exact', 'ctx': CTX})
    path.write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
