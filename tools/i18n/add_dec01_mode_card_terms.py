"""The mode runs' shareable summary image (run-card.js modeCardData, 2026-12-01: Table One, Draft Night, Locals
Gauntlet) and the run texts it draws from run_stats.py ending() (results, subtitles, settings), which the Run summary
page shows too. Adds them to the catalog and all 8 languages. Titles are drawn in capitals, so they are keyed in
capitals as well as in the page's own spelling."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh']
T = {
    # Card labels
    'TABLE ONE · RUN OVER': ['TABLE ONE · DURCHLAUF VORBEI', 'TABLE ONE · FIN DE LA PARTIDA', 'TABLE ONE · PARTIE TERMINÉE', 'TABLE ONE · PARTITA FINITA', 'TABLE ONE · ラン終了', 'TABLE ONE · 런 종료', 'TABLE ONE · FIM DA PARTIDA', 'TABLE ONE · 挑战结束'],
    'DRAFT NIGHT · RUN OVER': ['DRAFT NIGHT · DURCHLAUF VORBEI', 'DRAFT NIGHT · FIN DE LA PARTIDA', 'DRAFT NIGHT · PARTIE TERMINÉE', 'DRAFT NIGHT · PARTITA FINITA', 'DRAFT NIGHT · ラン終了', 'DRAFT NIGHT · 런 종료', 'DRAFT NIGHT · FIM DA PARTIDA', 'DRAFT NIGHT · 挑战结束'],
    'DRAFT NIGHT · CLEARED': ['DRAFT NIGHT · GESCHAFFT', 'DRAFT NIGHT · COMPLETADO', 'DRAFT NIGHT · TERMINÉ', 'DRAFT NIGHT · COMPLETATO', 'DRAFT NIGHT · 制覇', 'DRAFT NIGHT · 클리어', 'DRAFT NIGHT · CONCLUÍDO', 'DRAFT NIGHT · 通关'],
    'LOCALS GAUNTLET · RUN OVER': ['LOCALS GAUNTLET · DURCHLAUF VORBEI', 'LOCALS GAUNTLET · FIN DE LA PARTIDA', 'LOCALS GAUNTLET · PARTIE TERMINÉE', 'LOCALS GAUNTLET · PARTITA FINITA', 'LOCALS GAUNTLET · ラン終了', 'LOCALS GAUNTLET · 런 종료', 'LOCALS GAUNTLET · FIM DA PARTIDA', 'LOCALS GAUNTLET · 挑战结束'],
    'LOCALS GAUNTLET · CLEARED': ['LOCALS GAUNTLET · GESCHAFFT', 'LOCALS GAUNTLET · COMPLETADO', 'LOCALS GAUNTLET · TERMINÉ', 'LOCALS GAUNTLET · COMPLETATO', 'LOCALS GAUNTLET · 制覇', 'LOCALS GAUNTLET · 클리어', 'LOCALS GAUNTLET · CONCLUÍDO', 'LOCALS GAUNTLET · 通关'],
    'BEST STREAK': ['BESTE SERIE', 'MEJOR RACHA', 'MEILLEURE SÉRIE', 'MIGLIOR SERIE', '最高連勝', '최고 연승', 'MELHOR SEQUÊNCIA', '最高连胜'],
    'DUELISTS BEATEN': ['BESIEGTE DUELLANTEN', 'DUELISTAS DERROTADOS', 'DUELLISTES BATTUS', 'DUELLANTI SCONFITTI', '倒したデュエリスト', '쓰러뜨린 듀얼리스트', 'DUELISTAS DERROTADOS', '击败的决斗者'],
    'TABLES CLEARED': ['GESCHAFFTE TISCHE', 'MESAS SUPERADAS', 'TABLES REMPORTÉES', 'TAVOLI SUPERATI', '突破したテーブル', '클리어한 테이블', 'MESAS VENCIDAS', '通关的桌'],
    'DUELS': ['DUELLE', 'DUELOS', 'DUELS', 'DUELLI', 'デュエル', '듀얼', 'DUELOS', '决斗'],
    'WINS': ['SIEGE', 'VICTORIAS', 'VICTOIRES', 'VITTORIE', '勝利', '승리', 'VITÓRIAS', '胜利'],
    'CARDS PICKED': ['GEWÄHLTE KARTEN', 'CARTAS ELEGIDAS', 'CARTES CHOISIES', 'CARTE SCELTE', '選んだカード', '고른 카드', 'CARTAS ESCOLHIDAS', '选择的卡'],
    'BATTLE DAMAGE': ['KAMPFSCHADEN', 'DAÑO DE BATALLA', 'DÉGÂTS DE COMBAT', 'DANNO DA COMBATTIMENTO', '戦闘ダメージ', '전투 데미지', 'DANO DE BATALHA', '战斗伤害'],
    'EFFECT DAMAGE': ['EFFEKTSCHADEN', 'DAÑO DE EFECTO', "DÉGÂTS D'EFFET", 'DANNO DA EFFETTO', '効果ダメージ', '효과 데미지', 'DANO DE EFEITO', '效果伤害'],
    'EXTRA SUMMONS': ['EXTRA-BESCHWÖRUNGEN', 'INVOCACIONES EXTRA', 'INVOCATIONS EXTRA', 'EVOCAZIONI EXTRA', 'EX召喚', '엑스트라 소환', 'INVOCAÇÕES EXTRA', '额外召唤'],
    'TURNS / DUEL': ['ZÜGE / DUELL', 'TURNOS / DUELO', 'TOURS / DUEL', 'TURNI / DUELLO', 'ターン / デュエル', '턴 / 듀얼', 'TURNOS / DUELO', '回合 / 决斗'],
    'MOST ACTIVATED': ['AM HÄUFIGSTEN AKTIVIERT', 'MÁS ACTIVADAS', 'LES PLUS ACTIVÉES', 'PIÙ ATTIVATE', '最多発動', '가장 많이 발동', 'MAIS ATIVADAS', '发动最多'],
    'No activations recorded': ['Keine Aktivierungen erfasst', 'No hay activaciones registradas', 'Aucune activation enregistrée', 'Nessuna attivazione registrata', '発動の記録なし', '발동 기록 없음', 'Nenhuma ativação registrada', '没有发动记录'],
    'Loss · run over': ['Niederlage · Durchlauf vorbei', 'Derrota · fin de la partida', 'Défaite · partie terminée', 'Sconfitta · partita finita', '敗北・ラン終了', '패배 · 런 종료', 'Derrota · fim da partida', '失败 · 挑战结束'],
    'DUELISTS BEATEN · {0}': ['BESIEGTE DUELLANTEN · {0}', 'DUELISTAS DERROTADOS · {0}', 'DUELLISTES BATTUS · {0}', 'DUELLANTI SCONFITTI · {0}', '倒したデュエリスト・{0}', '쓰러뜨린 듀얼리스트 · {0}', 'DUELISTAS DERROTADOS · {0}', '击败的决斗者 · {0}'],
    'DUELISTS BEATEN · LAST {0} OF {1}': ['BESIEGTE DUELLANTEN · LETZTE {0} VON {1}', 'DUELISTAS DERROTADOS · ÚLTIMOS {0} DE {1}', 'DUELLISTES BATTUS · {0} DERNIERS SUR {1}', 'DUELLANTI SCONFITTI · ULTIMI {0} SU {1}', '倒したデュエリスト・{1}人中最後の{0}人', '쓰러뜨린 듀얼리스트 · {1}명 중 마지막 {0}명', 'DUELISTAS DERROTADOS · ÚLTIMOS {0} DE {1}', '击败的决斗者 · {1} 人中最后 {0} 人'],
    # Results (title in capitals; the page's spelling below)
    '{0} CONSECUTIVE WINS': ['{0} SIEGE IN FOLGE', '{0} VICTORIAS SEGUIDAS', '{0} VICTOIRES CONSÉCUTIVES', '{0} VITTORIE CONSECUTIVE', '{0}連勝', '{0}연승', '{0} VITÓRIAS SEGUIDAS', '{0} 连胜'],
    '{0} CONSECUTIVE WIN': ['{0} SIEG IN FOLGE', '{0} VICTORIA SEGUIDA', '{0} VICTOIRE CONSÉCUTIVE', '{0} VITTORIA CONSECUTIVA', '{0}連勝', '{0}연승', '{0} VITÓRIA SEGUIDA', '{0} 连胜'],
    '{0} consecutive wins': ['{0} Siege in Folge', '{0} victorias seguidas', '{0} victoires consécutives', '{0} vittorie consecutive', '{0}連勝', '{0}연승', '{0} vitórias seguidas', '{0} 连胜'],
    '{0} consecutive win': ['{0} Sieg in Folge', '{0} victoria seguida', '{0} victoire consécutive', '{0} vittoria consecutiva', '{0}連勝', '{0}연승', '{0} vitória seguida', '{0} 连胜'],
    'CUBE CLEARED!': ['CUBE GESCHAFFT!', '¡CUBO COMPLETADO!', 'CUBE TERMINÉ !', 'CUBO COMPLETATO!', 'キューブ制覇！', '큐브 클리어!', 'CUBO CONCLUÍDO!', '方阵通关！'],
    'Cube cleared!': ['Cube geschafft!', '¡Cubo completado!', 'Cube terminé !', 'Cubo completato!', 'キューブ制覇！', '큐브 클리어!', 'Cubo concluído!', '方阵通关！'],
    'GAUNTLET CLEARED!': ['GAUNTLET GESCHAFFT!', '¡GAUNTLET COMPLETADO!', 'GAUNTLET TERMINÉ !', 'GAUNTLET COMPLETATO!', 'ガントレット制覇！', '건틀릿 클리어!', 'GAUNTLET CONCLUÍDO!', '连战通关！'],
    'Gauntlet cleared!': ['Gauntlet geschafft!', '¡Gauntlet completado!', 'Gauntlet terminé !', 'Gauntlet completato!', 'ガントレット制覇！', '건틀릿 클리어!', 'Gauntlet concluído!', '连战通关！'],
    'NO TABLE CLEARED': ['KEIN TISCH GESCHAFFT', 'NINGUNA MESA SUPERADA', 'AUCUNE TABLE REMPORTÉE', 'NESSUN TAVOLO SUPERATO', '突破したテーブルなし', '클리어한 테이블 없음', 'NENHUMA MESA VENCIDA', '没有通关的桌'],
    'No table cleared': ['Kein Tisch geschafft', 'Ninguna mesa superada', 'Aucune table remportée', 'Nessun tavolo superato', '突破したテーブルなし', '클리어한 테이블 없음', 'Nenhuma mesa vencida', '没有通关的桌'],
    'TABLE {0} CLEARED': ['TISCH {0} GESCHAFFT', 'MESA {0} SUPERADA', 'TABLE {0} REMPORTÉE', 'TAVOLO {0} SUPERATO', 'テーブル{0}突破', '테이블 {0} 클리어', 'MESA {0} VENCIDA', '第 {0} 桌通关'],
    'Table {0} cleared': ['Tisch {0} geschafft', 'Mesa {0} superada', 'Table {0} remportée', 'Tavolo {0} superato', 'テーブル{0}突破', '테이블 {0} 클리어', 'Mesa {0} vencida', '第 {0} 桌通关'],
    # Subtitles
    '{0} · {1} wins in this run': ['{0} · {1} Siege in diesem Durchlauf', '{0} · {1} victorias en esta partida', '{0} · {1} victoires dans cette partie', '{0} · {1} vittorie in questa partita', '{0}・このランで{1}勝', '{0} · 이번 런 {1}승', '{0} · {1} vitórias nesta partida', '{0} · 本次挑战 {1} 胜'],
    '{0} · {1} of {2} duelists': ['{0} · {1} von {2} Duellanten', '{0} · {1} de {2} duelistas', '{0} · {1} duellistes sur {2}', '{0} · {1} di {2} duellanti', '{0}・{2}人中{1}人', '{0} · {2}명 중 {1}명', '{0} · {1} de {2} duelistas', '{0} · {2} 人中 {1} 人'],
    '{0} of {1} tables': ['{0} von {1} Tischen', '{0} de {1} mesas', '{0} tables sur {1}', '{0} di {1} tavoli', '{1}卓中{0}卓', '{1}개 테이블 중 {0}개', '{0} de {1} mesas', '{1} 桌中的 {0} 桌'],
    '{0} of {1} tables · Three losses at Table {2}.': ['{0} von {1} Tischen · Drei Niederlagen an Tisch {2}.', '{0} de {1} mesas · Tres derrotas en la mesa {2}.', '{0} tables sur {1} · Trois défaites à la table {2}.', '{0} di {1} tavoli · Tre sconfitte al tavolo {2}.', '{1}卓中{0}卓・テーブル{2}で3敗。', '{1}개 테이블 중 {0}개 · 테이블 {2}에서 3패.', '{0} de {1} mesas · Três derrotas na mesa {2}.', '{1} 桌中的 {0} 桌 · 在第 {2} 桌输了三次。'],
    '{0} of {1} tables · Gauntlet cleared.': ['{0} von {1} Tischen · Gauntlet geschafft.', '{0} de {1} mesas · Gauntlet completado.', '{0} tables sur {1} · Gauntlet terminé.', '{0} di {1} tavoli · Gauntlet completato.', '{1}卓中{0}卓・ガントレット制覇。', '{1}개 테이블 중 {0}개 · 건틀릿 클리어.', '{0} de {1} mesas · Gauntlet concluído.', '{1} 桌中的 {0} 桌 · 连战通关。'],
    '{0} of {1} tables · Run abandoned.': ['{0} von {1} Tischen · Durchlauf abgebrochen.', '{0} de {1} mesas · Partida abandonada.', '{0} tables sur {1} · Partie abandonnée.', '{0} di {1} tavoli · Partita abbandonata.', '{1}卓中{0}卓・ランを放棄。', '{1}개 테이블 중 {0}개 · 런 포기.', '{0} de {1} mesas · Partida abandonada.', '{1} 桌中的 {0} 桌 · 已放弃挑战。'],
    # Settings
    '{0} format': ['Format {0}', 'Formato {0}', 'Format {0}', 'Formato {0}', '{0}フォーマット', '{0} 포맷', 'Formato {0}', '{0} 赛制'],
    '{0} cube': ['Cube {0}', 'Cubo {0}', 'Cube {0}', 'Cubo {0}', '{0}キューブ', '{0} 큐브', 'Cubo {0}', '{0} 方阵'],
    'Character deck': ['Charakterdeck', 'Mazo del personaje', 'Deck du personnage', 'Mazzo del personaggio', 'キャラクターデッキ', '캐릭터 덱', 'Deck do personagem', '角色卡组'],
    'Build your own': ['Eigenes Deck', 'Mazo propio', 'Deck personnel', 'Mazzo personale', '自作デッキ', '직접 만든 덱', 'Deck próprio', '自建卡组'],
    'Instant draft': ['Sofort-Draft', 'Draft instantáneo', 'Draft instantané', 'Draft istantaneo', 'インスタントドラフト', '즉석 드래프트', 'Draft instantâneo', '即时轮抽'],
    'LP carry over': ['LP bleiben erhalten', 'Los LP se mantienen', 'Les LP sont conservés', 'I LP si mantengono', 'LPを引き継ぐ', 'LP 유지', 'Os PV se mantêm', 'LP 延续'],
    'Full LP every duel': ['Volle LP in jedem Duell', 'LP completos en cada duelo', 'LP complets à chaque duel', 'LP pieni a ogni duello', '毎デュエルLP全快', '매 듀얼 LP 전부 회복', 'PV cheios em cada duelo', '每场决斗 LP 全满'],
    '8000 LP, standard field': ['8000 LP, normales Spielfeld', '8000 LP, campo normal', '8000 LP, terrain normal', '8000 LP, campo normale', '8000 LP、通常フィールド', '8000 LP, 일반 필드', '8000 PV, campo normal', '8000 LP，标准场地'],
    'Rush Duel rules': ['Rush-Duell-Regeln', 'Reglas de Duelo Rush', 'Règles du Rush Duel', 'Regole del Rush Duel', 'ラッシュデュエルのルール', '러시 듀얼 룰', 'Regras de Rush Duel', '速攻决斗规则'],
    'Speed duel: 4000 LP, 20+ card decks, 3 zones': ['Speed Duel: 4000 LP, Decks ab 20 Karten, 3 Zonen', 'Speed Duel: 4000 LP, mazos de 20+ cartas, 3 zonas', 'Speed Duel : 4000 LP, decks de 20+ cartes, 3 zones', 'Speed Duel: 4000 LP, mazzi da 20+ carte, 3 zone', 'スピードデュエル：4000 LP、20枚以上のデッキ、3ゾーン', '스피드 듀얼: 4000 LP, 20장 이상 덱, 3존', 'Speed Duel: 4000 PV, decks de 20+ cartas, 3 zonas', '极速决斗：4000 LP，20 张以上卡组，3 个区域'],
    'Speed duel: 4000 LP, 20–24 card decks, 3 zones': ['Speed Duel: 4000 LP, Decks mit 20–24 Karten, 3 Zonen', 'Speed Duel: 4000 LP, mazos de 20–24 cartas, 3 zonas', 'Speed Duel : 4000 LP, decks de 20 à 24 cartes, 3 zones', 'Speed Duel: 4000 LP, mazzi da 20–24 carte, 3 zone', 'スピードデュエル：4000 LP、20～24枚のデッキ、3ゾーン', '스피드 듀얼: 4000 LP, 20~24장 덱, 3존', 'Speed Duel: 4000 PV, decks de 20–24 cartas, 3 zonas', '极速决斗：4000 LP，20–24 张卡组，3 个区域'],
    'Speed run: 4000 LP, 20+ card decks, 3 zones': ['Speed-Durchlauf: 4000 LP, Decks ab 20 Karten, 3 Zonen', 'Partida Speed: 4000 LP, mazos de 20+ cartas, 3 zonas', 'Partie Speed : 4000 LP, decks de 20+ cartes, 3 zones', 'Partita Speed: 4000 LP, mazzi da 20+ carte, 3 zone', 'スピードラン：4000 LP、20枚以上のデッキ、3ゾーン', '스피드 런: 4000 LP, 20장 이상 덱, 3존', 'Partida Speed: 4000 PV, decks de 20+ cartas, 3 zonas', '极速挑战：4000 LP，20 张以上卡组，3 个区域'],
    '{0} Main + {1} Extra picks': ['{0} Main- + {1} Extra-Picks', '{0} elecciones Main + {1} Extra', '{0} choix Main + {1} Extra', '{0} scelte Main + {1} Extra', 'メイン{0}枚＋EX{1}枚のピック', '메인 {0}장 + 엑스트라 {1}장 픽', '{0} escolhas Main + {1} Extra', '{0} 张主卡组 + {1} 张额外卡组选择'],
}
CTX = 'mode run summary image / Run summary page, 2026-12-01'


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
