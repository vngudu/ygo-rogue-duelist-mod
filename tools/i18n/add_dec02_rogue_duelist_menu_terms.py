"""The title menu's campaign cards are "Rogue Duelist" and "Continue Rogue Duelist" (user, 2026-12-02: "re-name new run to
Rogue duelist and continue to continue rogue duelist"). Adds them to the catalog and all 8 languages; the game's name
stays as it is."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
LANGS = ['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh']
T = {
    'Rogue Duelist': ['Rogue Duelist'] * 8,
    'Continue Rogue Duelist': ['Rogue Duelist fortsetzen', 'Continuar Rogue Duelist', 'Continuer Rogue Duelist', 'Continua Rogue Duelist',
                               'Rogue Duelistを続ける', 'Rogue Duelist 계속하기', 'Continuar Rogue Duelist', '继续 Rogue Duelist'],
    # Hover texts of the Gauntlet Collection (gauntlet-ui.js, 2026-12-01/02).
    'Found and missing duelists': ['Gefundene und fehlende Duellanten', 'Duelistas encontrados y que faltan', 'Duellistes trouvés et manquants',
                                   'Duellanti trovati e mancanti', '見つけたデュエリストと未発見のデュエリスト', '찾은 듀얼리스트와 못 찾은 듀얼리스트',
                                   'Duelistas encontrados e em falta', '已找到和未找到的决斗者'],
    'Read card': ['Karte lesen', 'Leer carta', 'Lire la carte', 'Leggi la carta', 'カードを読む', '카드 읽기', 'Ler carta', '阅读卡片'],
    'Base look': ['Grundaussehen', 'Aspecto básico', 'Apparence de base', 'Aspetto base', '基本の姿', '기본 모습', 'Visual básico', '基础造型'],
    # Settings > AI learning (learning-ui.js, 2026-12-02).
    'AI learning': ['KI-Lernen', 'Aprendizaje de la IA', 'Apprentissage de l’IA', 'Apprendimento IA', 'AI学習', 'AI 학습', 'Aprendizado da IA', 'AI 学习'],
    'Your picks, retired cards, decks and duels are logged on this device to teach the CPU. Share your log with others, or import theirs: only new entries are added.': [
        'Deine Auswahl, ausgemusterte Karten, Decks und Duelle werden auf diesem Gerät protokolliert, um die CPU zu trainieren. Teile dein Protokoll oder importiere das anderer: Nur neue Einträge werden hinzugefügt.',
        'Tus elecciones, cartas retiradas, mazos y duelos se registran en este dispositivo para enseñar a la CPU. Comparte tu registro o importa el de otros: solo se añaden las entradas nuevas.',
        'Vos choix, cartes retirées, decks et duels sont enregistrés sur cet appareil pour entraîner le CPU. Partagez votre journal ou importez celui des autres : seules les nouvelles entrées sont ajoutées.',
        'Le tue scelte, le carte ritirate, i mazzi e i duelli vengono registrati su questo dispositivo per addestrare la CPU. Condividi il tuo registro o importa quello degli altri: vengono aggiunte solo le voci nuove.',
        '選んだカード、手放したカード、デッキ、デュエルはこの端末に記録され、CPUの学習に使われます。記録を共有したり、他の人の記録を取り込んだりできます。新しい項目だけが追加されます。',
        '선택, 버린 카드, 덱, 듀얼이 이 기기에 기록되어 CPU 학습에 쓰입니다. 기록을 공유하거나 다른 사람의 기록을 가져올 수 있으며, 새 항목만 추가됩니다.',
        'Suas escolhas, cartas retiradas, decks e duelos são registrados neste dispositivo para ensinar a CPU. Compartilhe seu registro ou importe o de outros: só entradas novas são adicionadas.',
        '你的选择、退役的卡、卡组和决斗都会记录在本设备上，用于训练CPU。可以分享你的记录，或导入别人的记录：只会添加新的条目。'],
    'Your name in shared logs': ['Dein Name in geteilten Protokollen', 'Tu nombre en los registros compartidos', 'Votre nom dans les journaux partagés', 'Il tuo nome nei registri condivisi', '共有する記録での名前', '공유 기록에 표시할 이름', 'Seu nome nos registros compartilhados', '共享记录中的名字'],
    'Optional. Shown to players who import your log.': ['Optional. Wird Spielern angezeigt, die dein Protokoll importieren.', 'Opcional. Lo ven quienes importen tu registro.', 'Facultatif. Visible par les joueurs qui importent votre journal.', 'Facoltativo. Visibile a chi importa il tuo registro.', '任意。記録を取り込んだプレイヤーに表示されます。', '선택 사항. 내 기록을 가져온 플레이어에게 표시됩니다.', 'Opcional. Aparece para quem importar seu registro.', '可选。导入你记录的玩家会看到。'],
    'Export learning log': ['Lernprotokoll exportieren', 'Exportar registro de aprendizaje', 'Exporter le journal d’apprentissage', 'Esporta registro di apprendimento', '学習記録を書き出す', '학습 기록 내보내기', 'Exportar registro de aprendizado', '导出学习记录'],
    'Import learning logs': ['Lernprotokolle importieren', 'Importar registros de aprendizaje', 'Importer des journaux d’apprentissage', 'Importa registri di apprendimento', '学習記録を取り込む', '학습 기록 가져오기', 'Importar registros de aprendizado', '导入学习记录'],
    'Humans choose more often than chance': ['Von Menschen öfter gewählt als per Zufall', 'Los humanos los eligen más que el azar', 'Choisies par les humains plus que le hasard', 'Scelte dagli umani più del caso', '偶然より多く人間が選ぶカード', '사람이 우연보다 자주 고르는 카드', 'Escolhidas por humanos mais que o acaso', '人类比随机更常选择的卡'],
    'Humans avoid': ['Von Menschen gemieden', 'Los humanos las evitan', 'Évitées par les humains', 'Evitate dagli umani', '人間が避けるカード', '사람이 피하는 카드', 'Evitadas por humanos', '人类避开的卡'],
    'Not enough decisions yet.': ['Noch nicht genug Entscheidungen.', 'Aún no hay suficientes decisiones.', 'Pas encore assez de décisions.', 'Non ci sono ancora abbastanza scelte.', 'まだ判断の記録が足りません。', '아직 결정 기록이 부족합니다.', 'Ainda não há decisões suficientes.', '决策记录还不够。'],
    'Learning logs imported': ['Lernprotokolle importiert', 'Registros de aprendizaje importados', 'Journaux d’apprentissage importés', 'Registri di apprendimento importati', '学習記録を取り込みました', '학습 기록을 가져왔습니다', 'Registros de aprendizado importados', '已导入学习记录'],
    # Cosmetics > UI theme (ui-theme.js, 2026-12-02).
    'UI theme': ['Oberflächen-Design', 'Tema de la interfaz', 'Thème de l’interface', 'Tema dell’interfaccia', 'UIテーマ', 'UI 테마', 'Tema da interface', '界面主题'],
    'Colours of menus, panels and text. Custom lets you set each element yourself.': [
        'Farben von Menüs, Feldern und Text. Unter „Benutzerdefiniert“ stellst du jedes Element selbst ein.',
        'Colores de menús, paneles y texto. En Personalizado ajustas cada elemento tú mismo.',
        'Couleurs des menus, des panneaux et du texte. Personnalisé permet de régler chaque élément.',
        'Colori di menu, pannelli e testo. Con Personalizzato regoli ogni elemento.',
        'メニュー、パネル、文字の色です。カスタムでは各要素を自分で設定できます。',
        '메뉴, 패널, 글자의 색입니다. 사용자 지정에서 각 요소를 직접 정할 수 있습니다.',
        'Cores dos menus, painéis e texto. Em Personalizado você ajusta cada elemento.',
        '菜单、面板和文字的颜色。自定义可以单独设置每个元素。'],
    'Gauntlet background everywhere': ['Gauntlet-Hintergrund überall', 'Fondo del Gauntlet en todas partes', 'Fond du Gauntlet partout', 'Sfondo del Gauntlet ovunque', 'どこでもガントレットの背景', '모든 화면에 건틀릿 배경', 'Fundo do Gauntlet em todo lugar', '所有画面使用锦标赛背景'],
    'The Locals Gauntlet art behind every screen.': ['Das Bild der Locals Gauntlet hinter jedem Bildschirm.', 'La imagen del Locals Gauntlet detrás de cada pantalla.', 'L’illustration du Locals Gauntlet derrière chaque écran.', 'L’immagine del Locals Gauntlet dietro ogni schermata.', 'すべての画面の背景にローカルズ・ガントレットの絵を表示します。', '모든 화면 뒤에 로컬 건틀릿 그림을 표시합니다.', 'A arte do Locals Gauntlet atrás de cada tela.', '每个画面背后都显示本地锦标赛的图片。'],
    'Hue': ['Farbton', 'Tono', 'Teinte', 'Tonalità', '色相', '색조', 'Matiz', '色相'],
    'Saturation': ['Sättigung', 'Saturación', 'Saturation', 'Saturazione', '彩度', '채도', 'Saturação', '饱和度'],
    'Lightness': ['Helligkeit', 'Luminosidad', 'Luminosité', 'Luminosità', '明るさ', '명도', 'Luminosidade', '亮度'],
    'Brightness': ['Aufhellung', 'Brillo', 'Clarté', 'Chiarezza', '明暗', '밝기', 'Brilho', '明暗'],
    'Panels': ['Felder', 'Paneles', 'Panneaux', 'Pannelli', 'パネル', '패널', 'Painéis', '面板'],
    'Lines': ['Linien', 'Líneas', 'Lignes', 'Linee', '線', '선', 'Linhas', '线条'],
    'Text': ['Text', 'Texto', 'Texte', 'Testo', '文字', '글자', 'Texto', '文字'],
    'Accent': ['Akzent', 'Acento', 'Accent', 'Accento', 'アクセント', '강조색', 'Destaque', '强调色'],
    'Selection': ['Auswahl', 'Selección', 'Sélection', 'Selezione', '選択', '선택', 'Seleção', '选中'],
    'Start from TCG Expansion': ['Mit TCG Expansion beginnen', 'Empezar desde TCG Expansion', 'Partir de TCG Expansion', 'Parti da TCG Expansion', 'TCG Expansionから始める', 'TCG Expansion에서 시작', 'Começar do TCG Expansion', '从 TCG Expansion 开始'],
    # The TCG achievements menu card (tcg.js, 2026-12-03); the list itself stays English (card and set names).
    'TCG Achievements': ['TCG-Erfolge', 'Logros TCG', 'Succès TCG', 'Obiettivi TCG', 'TCG実績', 'TCG 업적', 'Conquistas TCG', 'TCG 成就'],
    'Earn fields, sleeves, coins, portraits and themes in the TCG modes.': [
        'Verdiene Spielfelder, Kartenhüllen, Münzen, Porträts und Designs in den TCG-Modi.',
        'Consigue campos, fundas, monedas, retratos y temas en los modos TCG.',
        'Gagnez des terrains, des protège-cartes, des pièces, des portraits et des thèmes dans les modes TCG.',
        'Ottieni campi, bustine, monete, ritratti e temi nelle modalità TCG.',
        'TCGモードでフィールド、スリーブ、コイン、肖像、テーマを手に入れよう。',
        'TCG 모드에서 필드, 슬리브, 코인, 초상화, 테마를 얻으세요.',
        'Ganhe campos, capas, moedas, retratos e temas nos modos TCG.',
        '在 TCG 模式中获得场地、卡套、硬币、头像和主题。'],
    # Settings > AI learning: the CPU's learned rules and cards (learning-ui.js, 2026-12-04).
    'None yet: the CPU learns a card after a few logged duels with it in similar situations.': ['Noch keine: Die CPU lernt eine Karte nach ein paar aufgezeichneten Duellen mit ihr in ähnlichen Lagen.', 'Ninguna todavía: la CPU aprende una carta tras algunos duelos registrados con ella en situaciones parecidas.', 'Aucune pour l’instant : le CPU apprend une carte après quelques duels enregistrés avec elle dans des situations proches.', 'Ancora nessuna: la CPU impara una carta dopo alcuni duelli registrati con essa in situazioni simili.', 'まだありません：似た状況でそのカードを使ったデュエルがいくつか記録されると、CPUが学習します。', '아직 없음: 비슷한 상황에서 그 카드로 기록된 듀얼이 몇 번 쌓이면 CPU가 배웁니다.', 'Nenhuma ainda: a CPU aprende uma carta após alguns duelos registrados com ela em situações parecidas.', '暂无：在相似局面下用这张卡记录几场决斗后，CPU 才会学会。'],
    'Abandon': ['Aufgeben', 'Abandonar', 'Abandonner', 'Abbandona', '放棄', '포기', 'Abandonar', '放弃'],
    'CPU rules learned from replays': ['Aus Replays gelernte CPU-Regeln', 'Reglas de la CPU aprendidas de repeticiones', 'Règles du CPU apprises des replays', 'Regole della CPU apprese dai replay', 'リプレイから学んだCPUのルール', '리플레이에서 배운 CPU 규칙', 'Regras da CPU aprendidas com replays', '从回放中学到的CPU规则'],
    "Behaviour the CPU took from players' duel replays. Untick one to switch it off.": [
        'Verhalten, das die CPU aus Duell-Replays von Spielern übernommen hat. Entferne den Haken, um es abzuschalten.',
        'Comportamiento que la CPU tomó de las repeticiones de duelos de jugadores. Desmárcalo para desactivarlo.',
        'Comportements que le CPU a tirés des replays de duels des joueurs. Décochez-en un pour le désactiver.',
        'Comportamenti che la CPU ha preso dai replay dei duelli dei giocatori. Togli la spunta per disattivarne uno.',
        'CPUがプレイヤーのデュエルリプレイから取り入れた行動です。チェックを外すとオフになります。',
        'CPU가 플레이어의 듀얼 리플레이에서 가져온 행동입니다. 체크를 해제하면 꺼집니다.',
        'Comportamento que a CPU tirou dos replays de duelos dos jogadores. Desmarque para desativar.',
        'CPU 从玩家的决斗回放中学到的行为。取消勾选即可关闭。'],
    'CPU cards learned from human duels': ['Aus menschlichen Duellen gelernte CPU-Karten', 'Cartas que la CPU aprendió de duelos humanos', 'Cartes apprises par le CPU des duels humains', 'Carte apprese dalla CPU dai duelli umani', '人間のデュエルから学んだCPUのカード', '사람의 듀얼에서 배운 CPU 카드', 'Cartas aprendidas pela CPU em duelos humanos', 'CPU 从人类决斗中学到的卡'],
    'Cards the CPU plays the way humans did in the same situation (LP, a stronger attacker against it, whose turn, board and hand), where its own rules had no opinion. Untick a card to switch that off.': [
        'Karten, die die CPU so spielt wie Menschen in derselben Lage (LP, ein stärkerer Angreifer gegen sie, wer am Zug ist, Feld und Hand), wo ihre eigenen Regeln keine Meinung hatten. Entferne den Haken, um das abzuschalten.',
        'Cartas que la CPU juega como los humanos en la misma situación (LP, un atacante más fuerte en su contra, de quién es el turno, campo y mano), donde sus propias reglas no opinaban. Desmarca una para desactivarlo.',
        'Cartes que le CPU joue comme les humains dans la même situation (LP, un attaquant plus fort en face, le tour de qui, terrain et main), là où ses propres règles n’avaient pas d’avis. Décochez une carte pour désactiver cela.',
        'Carte che la CPU gioca come gli umani nella stessa situazione (LP, un attaccante più forte contro di lei, di chi è il turno, campo e mano), dove le sue regole non avevano un parere. Togli la spunta per disattivarlo.',
        'CPU自身のルールに判断がないカードを、同じ状況（LP、より強い攻撃モンスターがいるか、どちらのターンか、フィールドと手札）で人間と同じように使います。チェックを外すとオフになります。',
        'CPU 자체 규칙에 판단이 없는 카드를 같은 상황(LP, 더 강한 공격 몬스터 여부, 누구의 턴인지, 필드와 패)에서 사람처럼 사용합니다. 체크를 해제하면 꺼집니다.',
        'Cartas que a CPU joga como os humanos na mesma situação (LP, um atacante mais forte contra ela, de quem é o turno, campo e mão), onde suas próprias regras não tinham opinião. Desmarque para desativar.',
        'CPU 自身规则没有判断的卡，在相同局面（LP、是否面对更强的攻击怪兽、谁的回合、场上与手牌）下按人类的方式使用。取消勾选即可关闭。'],
}
CTX = 'title menu: the campaign mode card names, 2026-12-02'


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
            catalog.append({'group': 'ui', 'en': key, 'kind': 'exact', 'ctx': CTX})
    path.write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
