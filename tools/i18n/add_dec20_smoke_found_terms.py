"""Dec 20: texts the release smoke test found left in English when it played the TCG Expansion modes in German
(tools/smoke_release.mjs --lang de; user, 2026-12-20: "Yes fix").

- Whole sentences that gauntlet-ui.js, table-one-ui.js and draft-night-ui.js now translate at once (fillT): the page
  translator only sees the text between tags, so a sentence with a bold number reached it in halves.
- Short labels: Change, On, own / have / new / deck badges, the run settings summary and chips.
- The 432 Locals Gauntlet table labels ("Table 1-A" ... "Table 75-I", data/gauntlet.json), so every screen and summary
  that shows one says the language's word for table.
- "{0} loss{1} per table" no longer keeps the English plural slot: "losses" put "es" into the translation
  ("3 Niederlage(n)es pro Tisch").

Adds catalog rows and ui entries for all 11 languages; re-running changes nothing new.
After this, run tools/i18n/build_bundles.py (the release build does).
usage: add_dec20_smoke_found_terms.py [root]"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from safe_write import write_text  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ('de', 'es', 'fr', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-tw', 'ar', 'tr')
CTX = 'TCG Expansion: found by the release smoke test in German, 2026-12-20'

# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr)
TERMS = {
 'Change': ('Ändern', 'Cambiar', 'Changer', 'Cambia', 'Mudar', '変更', '변경', '更改', '更改', 'تغيير', 'Değiştir'),
 'On': ('An', 'Activados', 'Activés', 'Attivati', 'Ativados', 'オン', '켜기', '开启', '開啟', 'تشغيل', 'Açık'),
 'Fee: {0}': ('Gebühr: {0}', 'Cuota: {0}', 'Droit : {0}', 'Tassa: {0}', 'Taxa: {0}', '参加費：{0}', '참가비: {0}', '费用：{0}', '費用：{0}', 'الرسوم: {0}', 'Ücret: {0}'),
 'Fixed pool': ('Fester Pool', 'Reserva fija', 'Réserve fixe', 'Riserva fissa', 'Acervo fixo', '固定プール', '고정 풀', '固定卡池', '固定卡池', 'مخزون ثابت', 'Sabit havuz'),
 '{0} losses': ('{0} Niederlagen', '{0} derrotas', '{0} défaites', '{0} sconfitte', '{0} derrotas', '{0}敗', '{0}패', '失败{0}次', '{0}敗', '{0} خسائر', '{0} yenilgi'),
 '1 loss': ('1 Niederlage', '1 derrota', '1 défaite', '1 sconfitta', '1 derrota', '1敗', '1패', '失败1次', '1敗', 'خسارة واحدة', '1 yenilgi'),
 '1 loss per table': ('1 Niederlage pro Tisch', '1 derrota por mesa', '1 défaite par table', '1 sconfitta per tavolo', '1 derrota por mesa', 'テーブルごとに1敗', '테이블당 1패', '每桌失败1次', '每桌1敗', 'خسارة واحدة لكل طاولة', 'Masa başına 1 yenilgi'),
 '{0} losses per table': ('{0} Niederlagen pro Tisch', '{0} derrotas por mesa', '{0} défaites par table', '{0} sconfitte per tavolo', '{0} derrotas por mesa', 'テーブルごとに{0}敗', '테이블당 {0}패', '每桌失败{0}次', '每桌{0}敗', '{0} خسائر لكل طاولة', 'Masa başına {0} yenilgi'),
 '{0} plays in every duel of this run. Every opponent plays their own relic too.': (
  '{0} spielt in jedem Duell dieses Runs. Jeder Gegner spielt ebenfalls sein eigenes Relikt.',
  '{0} juega en cada duelo de esta partida. Cada adversario también juega su propia reliquia.',
  '{0} joue dans chaque duel de cette partie. Chaque adversaire joue aussi sa propre relique.',
  '{0} gioca in ogni Duello di questa partita. Anche ogni avversario gioca la propria reliquia.',
  '{0} é usada em todos os duelos desta jornada. Cada oponente também usa a própria relíquia.',
  '{0}はこのランの全てのデュエルで使われます。対戦相手もそれぞれ自分のレリックを使います。',
  '{0}이(가) 이번 런의 모든 듀얼에 적용됩니다. 모든 상대도 각자의 유물을 사용합니다.',
  '{0}会在本次挑战的每场决斗中生效。每个对手也会使用自己的遗物。',
  '{0}會在本次挑戰的每場決鬥中生效。每位對手也會使用自己的遺物。',
  'يُلعب {0} في كل مبارزة من هذه الجولة. يلعب كل خصم بأثره الخاص أيضًا.',
  '{0} bu serüvenin her düellosunda oynar. Her rakip de kendi yadigârını oynar.'),
 'A random relic, picked when the run starts, plays in every duel. Every opponent plays their own relic too.': (
  'Ein zufälliges Relikt, gewählt beim Start des Runs, spielt in jedem Duell. Jeder Gegner spielt ebenfalls sein eigenes Relikt.',
  'Una reliquia aleatoria, elegida al empezar la partida, juega en cada duelo. Cada adversario también juega su propia reliquia.',
  'Une relique au hasard, tirée au début de la partie, joue dans chaque duel. Chaque adversaire joue aussi sa propre relique.',
  "Una reliquia casuale, scelta all'inizio della partita, gioca in ogni Duello. Anche ogni avversario gioca la propria reliquia.",
  'Uma relíquia aleatória, sorteada quando a jornada começa, é usada em todos os duelos. Cada oponente também usa a própria relíquia.',
  'ランの開始時にランダムに選ばれたレリックが、全てのデュエルで使われます。対戦相手もそれぞれ自分のレリックを使います。',
  '런 시작 시 무작위로 고른 유물이 모든 듀얼에 적용됩니다. 모든 상대도 각자의 유물을 사용합니다.',
  '挑战开始时随机选出的遗物，在每场决斗中生效。每个对手也会使用自己的遗物。',
  '挑戰開始時隨機挑選的遺物，會在每場決鬥中生效。每位對手也會使用自己的遺物。',
  'أثر عشوائي، يُختار عند بدء الجولة، يُلعب في كل مبارزة. يلعب كل خصم بأثره الخاص أيضًا.',
  'Serüven başladığında seçilen rastgele bir yadigâr her düelloda oynar. Her rakip de kendi yadigârını oynar.'),
 '{0} duelists sit at this table. Fate picks one.': (
  'An diesem Tisch sitzen {0} Duellanten. Das Schicksal wählt einen.',
  'En esta mesa se sientan {0} duelistas. El destino elige a uno.',
  '{0} duellistes sont assis à cette table. Le destin en choisit un.',
  'A questo tavolo siedono {0} duellanti. Il destino ne sceglie uno.',
  '{0} duelistas estão nesta mesa. O destino escolhe um.',
  'このテーブルには{0}人のデュエリストがいます。運命が1人を選びます。',
  '이 테이블에는 듀얼리스트 {0}명이 앉아 있습니다. 운명이 한 명을 고릅니다.',
  '这一桌坐着{0}名决斗者。命运会选出一人。',
  '這一桌坐著{0}名決鬥者。命運會選出一人。',
  'يجلس {0} مبارزين على هذه الطاولة. يختار القدر واحدًا منهم.',
  'Bu masada {0} düellocu oturuyor. Kader birini seçer.'),
 'You start with your starter deck and {0} boosters of {1}.': (
  'Du beginnst mit deinem Starter-Deck und {0} Boostern von {1}.',
  'Empiezas con tu baraja de inicio y {0} sobres de {1}.',
  'Vous commencez avec votre Deck de départ et {0} boosters de {1}.',
  'Inizi con il tuo Deck iniziale e {0} buste di {1}.',
  'Você começa com seu Deck inicial e {0} boosters de {1}.',
  'スターターデッキと{1}のブースター{0}パックから始まります。',
  '스타터 덱과 {1} 부스터 {0}팩으로 시작합니다.',
  '你从你的预组卡组和{0}包{1}补充包开始。',
  '你從你的預組牌組和{0}包{1}補充包開始。',
  'تبدأ بمجموعة البداية الخاصة بك و{0} حزم معززة من {1}.',
  'Başlangıç desten ve {1} setinden {0} booster ile başlarsın.'),
 'You start with your starter deck and {0} boosters of {1} with a focus you choose.': (
  'Du beginnst mit deinem Starter-Deck und {0} Boostern von {1} mit einem Fokus deiner Wahl.',
  'Empiezas con tu baraja de inicio y {0} sobres de {1} con un enfoque que tú eliges.',
  'Vous commencez avec votre Deck de départ et {0} boosters de {1} avec un thème de votre choix.',
  'Inizi con il tuo Deck iniziale e {0} buste di {1} con un tema a tua scelta.',
  'Você começa com seu Deck inicial e {0} boosters de {1} com um foco que você escolhe.',
  'スターターデッキと、選んだフォーカスで{1}のブースター{0}パックから始まります。',
  '스타터 덱과 직접 고른 포커스의 {1} 부스터 {0}팩으로 시작합니다.',
  '你从你的预组卡组和{0}包{1}补充包开始，焦点由你选择。',
  '你從你的預組牌組和{0}包{1}補充包開始，焦點由你選擇。',
  'تبدأ بمجموعة البداية الخاصة بك و{0} حزم معززة من {1} بتركيز تختاره.',
  'Başlangıç desten ve seçtiğin bir odakla {1} setinden {0} booster ile başlarsın.'),
 "You start with a random duelist's deck and {0} boosters of {1}.": (
  'Du beginnst mit dem Deck eines zufälligen Duellanten und {0} Boostern von {1}.',
  'Empiezas con la baraja de un duelista aleatorio y {0} sobres de {1}.',
  "Vous commencez avec le deck d'un duelliste au hasard et {0} boosters de {1}.",
  'Inizi con il Deck di un duellante casuale e {0} buste di {1}.',
  'Você começa com o deck de um duelista aleatório e {0} boosters de {1}.',
  'ランダムなデュエリストのデッキと{1}のブースター{0}パックから始まります。',
  '무작위 듀얼리스트의 덱과 {1} 부스터 {0}팩으로 시작합니다.',
  '你从一名随机决斗者的卡组和{0}包{1}补充包开始。',
  '你從一名隨機決鬥者的牌組和{0}包{1}補充包開始。',
  'تبدأ بمجموعة مبارز عشوائي و{0} حزم معززة من {1}.',
  'Rastgele bir düellocunun destesi ve {1} setinden {0} booster ile başlarsın.'),
 "You start with a random duelist's deck and {0} boosters of {1} with a focus you choose.": (
  'Du beginnst mit dem Deck eines zufälligen Duellanten und {0} Boostern von {1} mit einem Fokus deiner Wahl.',
  'Empiezas con la baraja de un duelista aleatorio y {0} sobres de {1} con un enfoque que tú eliges.',
  "Vous commencez avec le deck d'un duelliste au hasard et {0} boosters de {1} avec un thème de votre choix.",
  'Inizi con il Deck di un duellante casuale e {0} buste di {1} con un tema a tua scelta.',
  'Você começa com o deck de um duelista aleatório e {0} boosters de {1} com um foco que você escolhe.',
  'ランダムなデュエリストのデッキと、選んだフォーカスで{1}のブースター{0}パックから始まります。',
  '무작위 듀얼리스트의 덱과 직접 고른 포커스의 {1} 부스터 {0}팩으로 시작합니다.',
  '你从一名随机决斗者的卡组和{0}包{1}补充包开始，焦点由你选择。',
  '你從一名隨機決鬥者的牌組和{0}包{1}補充包開始，焦點由你選擇。',
  'تبدأ بمجموعة مبارز عشوائي و{0} حزم معززة من {1} بتركيز تختاره.',
  'Rastgele bir düellocunun destesi ve seçtiğin bir odakla {1} setinden {0} booster ile başlarsın.'),
 "You start with {2}'s deck and {0} boosters of {1}.": (
  'Du beginnst mit dem Deck von {2} und {0} Boostern von {1}.',
  'Empiezas con la baraja de {2} y {0} sobres de {1}.',
  'Vous commencez avec le deck de {2} et {0} boosters de {1}.',
  'Inizi con il Deck di {2} e {0} buste di {1}.',
  'Você começa com o deck de {2} e {0} boosters de {1}.',
  '{2}のデッキと{1}のブースター{0}パックから始まります。',
  '{2}의 덱과 {1} 부스터 {0}팩으로 시작합니다.',
  '你从{2}的卡组和{0}包{1}补充包开始。',
  '你從{2}的牌組和{0}包{1}補充包開始。',
  'تبدأ بمجموعة {2} و{0} حزم معززة من {1}.',
  '{2} destesi ve {1} setinden {0} booster ile başlarsın.'),
 "You start with {2}'s deck and {0} boosters of {1} with a focus you choose.": (
  'Du beginnst mit dem Deck von {2} und {0} Boostern von {1} mit einem Fokus deiner Wahl.',
  'Empiezas con la baraja de {2} y {0} sobres de {1} con un enfoque que tú eliges.',
  'Vous commencez avec le deck de {2} et {0} boosters de {1} avec un thème de votre choix.',
  'Inizi con il Deck di {2} e {0} buste di {1} con un tema a tua scelta.',
  'Você começa com o deck de {2} e {0} boosters de {1} com um foco que você escolhe.',
  '{2}のデッキと、選んだフォーカスで{1}のブースター{0}パックから始まります。',
  '{2}의 덱과 직접 고른 포커스의 {1} 부스터 {0}팩으로 시작합니다.',
  '你从{2}的卡组和{0}包{1}补充包开始，焦点由你选择。',
  '你從{2}的牌組和{0}包{1}補充包開始，焦點由你選擇。',
  'تبدأ بمجموعة {2} و{0} حزم معززة من {1} بتركيز تختاره.',
  '{2} destesi ve seçtiğin bir odakla {1} setinden {0} booster ile başlarsın.'),
 'Your duel earned {0} Duel Points. You have {1} to spend.': (
  'Dein Duell brachte {0} Duel Points. Du hast {1} zum Ausgeben.',
  'Tu duelo te ha dado {0} Puntos de Duelo. Tienes {1} para gastar.',
  'Votre duel a rapporté {0} Duel Points. Vous avez {1} à dépenser.',
  'Il tuo Duello ha fruttato {0} Duel Points. Hai {1} da spendere.',
  'Seu duelo rendeu {0} Duel Points. Você tem {1} para gastar.',
  'このデュエルで{0}デュエルポイントを獲得しました。使えるのは{1}です。',
  '이번 듀얼에서 듀얼 포인트 {0}을(를) 얻었습니다. 사용할 수 있는 포인트: {1}.',
  '你的决斗获得了{0} Duel Points。你有{1}可以花费。',
  '你的決鬥獲得了{0}決鬥點數。你有{1}可以花費。',
  'ربحت مبارزتك {0} Duel Points. لديك {1} لتنفقها.',
  'Düellon {0} Düello Puanı kazandırdı. Harcayacak {1} puanın var.'),
 '1 card gained here: retire 1 more after the reward.': (
  'Hier 1 Karte erhalten: Mustere nach der Belohnung 1 weitere aus.',
  'Has ganado 1 carta aquí: retira 1 más después de la recompensa.',
  '1 carte gagnée ici : retirez-en 1 de plus après la récompense.',
  "1 carta ottenuta qui: ritirane un'altra dopo la ricompensa.",
  '1 card ganho aqui: aposente mais 1 depois da recompensa.',
  'ここで1枚獲得：報酬の後にもう1枚引退させます。',
  '여기서 카드 1장 획득: 보상 후 1장을 더 은퇴시킵니다.',
  '在此获得1张卡：领取奖励后再退役1张。',
  '在此獲得1張卡：領取獎勵後再退役1張。',
  'حصلت هنا على بطاقة واحدة: أخرج بطاقة إضافية بعد المكافأة.',
  'Burada 1 kart kazandın: ödülden sonra 1 kart daha çıkar.'),
 '{0} cards gained here: retire {0} more after the reward.': (
  'Hier {0} Karten erhalten: Mustere nach der Belohnung {0} weitere aus.',
  'Has ganado {0} cartas aquí: retira {0} más después de la recompensa.',
  '{0} cartes gagnées ici : retirez-en {0} de plus après la récompense.',
  "{0} carte ottenute qui: ritirane altre {0} dopo la ricompensa.",
  '{0} cards ganhos aqui: aposente mais {0} depois da recompensa.',
  'ここで{0}枚獲得：報酬の後にさらに{0}枚引退させます。',
  '여기서 카드 {0}장 획득: 보상 후 {0}장을 더 은퇴시킵니다.',
  '在此获得{0}张卡：领取奖励后再退役{0}张。',
  '在此獲得{0}張卡：領取獎勵後再退役{0}張。',
  'حصلت هنا على {0} بطاقات: أخرج {0} بطاقات إضافية بعد المكافأة.',
  'Burada {0} kart kazandın: ödülden sonra {0} kart daha çıkar.'),
 'Next: your reward.': ('Als Nächstes: deine Belohnung.', 'Siguiente: tu recompensa.', 'Ensuite : votre récompense.', 'Prossimo: la tua ricompensa.',
  'Próximo: sua recompensa.', '次：報酬。', '다음: 보상.', '下一步：你的奖励。', '下一步：你的獎勵。', 'التالي: مكافأتك.', 'Sırada: ödülün.'),
 'Next: the table fee (1 card, never a protected one), then your reward.': (
  'Als Nächstes: die Tischgebühr (1 Karte, nie eine geschützte), dann deine Belohnung.',
  'Siguiente: la cuota de mesa (1 carta, nunca una protegida) y luego tu recompensa.',
  'Ensuite : le droit de table (1 carte, jamais une protégée), puis votre récompense.',
  'Prossimo: la tassa del tavolo (1 carta, mai una protetta), poi la tua ricompensa.',
  'Próximo: a taxa da mesa (1 card, nunca um protegido), depois sua recompensa.',
  '次：テーブルの参加費（1枚、保護したカードは取られません）、その後に報酬。',
  '다음: 테이블 참가비(1장, 보호한 카드는 제외), 그다음 보상.',
  '下一步：桌位费（1张卡，绝不会是受保护的卡），然后是你的奖励。',
  '下一步：牌桌費用（1張卡，絕不會是受保護的卡），然後是你的獎勵。',
  'التالي: رسوم الطاولة (بطاقة واحدة، ليست محمية أبدًا)، ثم مكافأتك.',
  'Sırada: masa ücreti (1 kart, asla korunan bir kart değil), sonra ödülün.'),
 'Next: the table fee ({0} cards, never protected ones), then your reward.': (
  'Als Nächstes: die Tischgebühr ({0} Karten, nie geschützte), dann deine Belohnung.',
  'Siguiente: la cuota de mesa ({0} cartas, nunca protegidas) y luego tu recompensa.',
  'Ensuite : le droit de table ({0} cartes, jamais des protégées), puis votre récompense.',
  'Prossimo: la tassa del tavolo ({0} carte, mai quelle protette), poi la tua ricompensa.',
  'Próximo: a taxa da mesa ({0} cards, nunca protegidos), depois sua recompensa.',
  '次：テーブルの参加費（{0}枚、保護したカードは取られません）、その後に報酬。',
  '다음: 테이블 참가비({0}장, 보호한 카드는 제외), 그다음 보상.',
  '下一步：桌位费（{0}张卡，绝不会是受保护的卡），然后是你的奖励。',
  '下一步：牌桌費用（{0}張卡，絕不會是受保護的卡），然後是你的獎勵。',
  'التالي: رسوم الطاولة ({0} بطاقات، ليست محمية أبدًا)، ثم مكافأتك.',
  'Sırada: masa ücreti ({0} kart, asla korunanlar değil), sonra ödülün.'),
 'Next: the table fee, then your reward.': (
  'Als Nächstes: die Tischgebühr, dann deine Belohnung.', 'Siguiente: la cuota de mesa y luego tu recompensa.',
  'Ensuite : le droit de table, puis votre récompense.', 'Prossimo: la tassa del tavolo, poi la tua ricompensa.',
  'Próximo: a taxa da mesa, depois sua recompensa.', '次：テーブルの参加費、その後に報酬。', '다음: 테이블 참가비, 그다음 보상.',
  '下一步：桌位费，然后是你的奖励。', '下一步：牌桌費用，然後是你的獎勵。', 'التالي: رسوم الطاولة، ثم مكافأتك.', 'Sırada: masa ücreti, sonra ödülün.'),
 'Your table fee is 1 card.': ('Deine Tischgebühr beträgt 1 Karte.', 'Tu cuota de mesa es de 1 carta.', 'Votre droit de table est de 1 carte.',
  'La tua tassa del tavolo è di 1 carta.', 'Sua taxa da mesa é de 1 card.', 'テーブルの参加費は1枚です。', '테이블 참가비는 1장입니다.',
  '你的桌位费是1张卡。', '你的牌桌費用是1張卡。', 'رسوم طاولتك بطاقة واحدة.', 'Masa ücretin 1 kart.'),
 'Your table fee is {0} cards.': ('Deine Tischgebühr beträgt {0} Karten.', 'Tu cuota de mesa es de {0} cartas.', 'Votre droit de table est de {0} cartes.',
  'La tua tassa del tavolo è di {0} carte.', 'Sua taxa da mesa é de {0} cards.', 'テーブルの参加費は{0}枚です。', '테이블 참가비는 {0}장입니다.',
  '你的桌位费是{0}张卡。', '你的牌桌費用是{0}張卡。', 'رسوم طاولتك {0} بطاقات.', 'Masa ücretin {0} kart.'),
 'The card you got from the shop counts as kept.': (
  'Die Karte aus dem Shop zählt als behalten.', 'La carta que conseguiste en la tienda cuenta como conservada.',
  'La carte obtenue à la boutique compte comme gardée.', 'La carta presa nel negozio conta come tenuta.',
  'O card que você pegou na loja conta como mantido.', 'ショップで手に入れたカードは保持したものとして数えます。',
  '상점에서 얻은 카드는 보관한 것으로 칩니다.', '你从商店获得的卡算作已保留。', '你從商店獲得的卡算作已保留。',
  'البطاقة التي حصلت عليها من المتجر تُحسب كمحتفظ بها.', 'Dükkândan aldığın kart tutulmuş sayılır.'),
 'The {0} cards you got from the shop count as kept.': (
  'Die {0} Karten aus dem Shop zählen als behalten.', 'Las {0} cartas que conseguiste en la tienda cuentan como conservadas.',
  'Les {0} cartes obtenues à la boutique comptent comme gardées.', 'Le {0} carte prese nel negozio contano come tenute.',
  'Os {0} cards que você pegou na loja contam como mantidos.', 'ショップで手に入れた{0}枚のカードは保持したものとして数えます。',
  '상점에서 얻은 카드 {0}장은 보관한 것으로 칩니다.', '你从商店获得的{0}张卡算作已保留。', '你從商店獲得的{0}張卡算作已保留。',
  'البطاقات الـ{0} التي حصلت عليها من المتجر تُحسب كمحتفظ بها.', 'Dükkândan aldığın {0} kart tutulmuş sayılır.'),
 'Every card you keep beyond {0} means retiring one more card from your pool.': (
  'Jede Karte, die du über {0} hinaus behältst, bedeutet, eine weitere Karte aus deinem Pool auszumustern.',
  'Cada carta que conserves por encima de {0} supone retirar una carta más de tu reserva.',
  'Chaque carte gardée au-delà de {0} implique de retirer une carte de plus de votre réserve.',
  "Ogni carta che tieni oltre {0} significa ritirare un'altra carta dalla tua riserva.",
  'Cada card que você mantiver além de {0} significa aposentar mais um card do seu acervo.',
  '{0}枚を超えて保持するカード1枚ごとに、プールからもう1枚引退させます。',
  '{0}장을 넘어 보관하는 카드마다 풀에서 카드 1장을 더 은퇴시켜야 합니다.',
  '超出{0}张后你每保留1张卡，就要从卡池中多退役1张卡。',
  '超出{0}張而保留的每張卡，都代表要從你的卡池再退役一張卡。',
  'كل بطاقة تحتفظ بها فوق {0} تعني إخراج بطاقة إضافية من مخزونك.',
  '{0} sınırının üzerinde tuttuğun her kart, havuzundan bir kart daha çıkarmak demektir.'),
 'Every card you keep beyond {0} (less the {1} from the shop) means retiring one more card from your pool.': (
  'Jede Karte, die du über {0} hinaus behältst (abzüglich {1} aus dem Shop), bedeutet, eine weitere Karte aus deinem Pool auszumustern.',
  'Cada carta que conserves por encima de {0} (menos {1} de la tienda) supone retirar una carta más de tu reserva.',
  'Chaque carte gardée au-delà de {0} (moins {1} de la boutique) implique de retirer une carte de plus de votre réserve.',
  "Ogni carta che tieni oltre {0} (meno {1} dal negozio) significa ritirare un'altra carta dalla tua riserva.",
  'Cada card que você mantiver além de {0} (menos {1} da loja) significa aposentar mais um card do seu acervo.',
  '{0}枚（ショップの{1}枚を差し引く）を超えて保持するカード1枚ごとに、プールからもう1枚引退させます。',
  '{0}장(상점에서 얻은 {1}장 제외)을 넘어 보관하는 카드마다 풀에서 카드 1장을 더 은퇴시켜야 합니다.',
  '超出{0}张（扣除商店的{1}张）后你每保留1张卡，就要从卡池中多退役1张卡。',
  '超出{0}張（扣除商店的{1}張）而保留的每張卡，都代表要從你的卡池再退役一張卡。',
  'كل بطاقة تحتفظ بها فوق {0} (مطروحًا منها {1} من المتجر) تعني إخراج بطاقة إضافية من مخزونك.',
  '{0} sınırının üzerinde (dükkândan gelen {1} düşülerek) tuttuğun her kart, havuzundan bir kart daha çıkarmak demektir.'),
 'Tap to choose · hold to read.': ('Antippen zum Wählen · halten zum Lesen.', 'Toca para elegir · mantén para leer.', 'Touchez pour choisir · maintenez pour lire.',
  'Tocca per scegliere · tieni premuto per leggere.', 'Toque para escolher · segure para ler.', 'タップで選択 · 長押しで読む。', '탭하여 선택 · 길게 눌러 읽기.',
  '点击选择 · 长按查看。', '點擊選擇 · 按住閱讀。', 'انقر للاختيار · اضغط مطولًا للقراءة.', 'Seçmek için dokun · okumak için basılı tut.'),
 'Cards in your deck are marked.': ('Karten in deinem Deck sind markiert.', 'Las cartas de tu Deck están marcadas.', 'Les cartes de votre deck sont marquées.',
  'Le carte nel tuo Deck sono contrassegnate.', 'Os cards do seu deck estão marcados.', 'デッキに入っているカードには印が付いています。', '덱에 있는 카드는 표시됩니다.',
  '你卡组中的卡已标记。', '你牌組中的卡片會標示。', 'البطاقات الموجودة في مجموعتك مميّزة.', 'Destendeki kartlar işaretlidir.'),
 'Cards in your deck are marked, protected ones carry a shield.': (
  'Karten in deinem Deck sind markiert, geschützte tragen einen Schild.', 'Las cartas de tu Deck están marcadas; las protegidas llevan un escudo.',
  'Les cartes de votre deck sont marquées, les protégées portent un bouclier.', 'Le carte nel tuo Deck sono contrassegnate, quelle protette hanno uno scudo.',
  'Os cards do seu deck estão marcados, os protegidos têm um escudo.', 'デッキに入っているカードには印が、保護したカードには盾が付いています。',
  '덱에 있는 카드는 표시되고, 보호한 카드에는 방패가 붙습니다.', '你卡组中的卡已标记，受保护的卡带有盾牌。', '你牌組中的卡片會標示，受保護的卡帶有盾牌。',
  'البطاقات الموجودة في مجموعتك مميّزة، والمحمية تحمل درعًا.', 'Destendeki kartlar işaretlidir, korunanlarda kalkan vardır.'),
 'Your pool returns to its size: choose 1 card to give up.': (
  'Dein Pool kehrt zu seiner Größe zurück: Wähle 1 Karte, die du abgibst.', 'Tu reserva vuelve a su tamaño: elige 1 carta a la que renunciar.',
  'Votre réserve revient à sa taille : choisissez 1 carte à céder.', 'La tua riserva torna alla sua dimensione: scegli 1 carta a cui rinunciare.',
  'Seu acervo volta ao tamanho original: escolha 1 card para abrir mão.', 'プールを元の枚数に戻します：手放すカードを1枚選んでください。',
  '풀이 원래 크기로 돌아갑니다: 포기할 카드 1장을 고르세요.', '你的卡池恢复原有大小：选择1张卡放弃。', '你的卡池恢復原本大小：選擇1張卡放棄。',
  'يعود مخزونك إلى حجمه: اختر بطاقة واحدة للتخلي عنها.', 'Havuzun eski boyutuna döner: bırakacağın 1 kartı seç.'),
 'Your pool returns to its size: choose {0} cards to give up.': (
  'Dein Pool kehrt zu seiner Größe zurück: Wähle {0} Karten, die du abgibst.', 'Tu reserva vuelve a su tamaño: elige {0} cartas a las que renunciar.',
  'Votre réserve revient à sa taille : choisissez {0} cartes à céder.', 'La tua riserva torna alla sua dimensione: scegli {0} carte a cui rinunciare.',
  'Seu acervo volta ao tamanho original: escolha {0} cards para abrir mão.', 'プールを元の枚数に戻します：手放すカードを{0}枚選んでください。',
  '풀이 원래 크기로 돌아갑니다: 포기할 카드 {0}장을 고르세요.', '你的卡池恢复原有大小：选择{0}张卡放弃。', '你的卡池恢復原本大小：選擇{0}張卡放棄。',
  'يعود مخزونك إلى حجمه: اختر {0} بطاقات للتخلي عنها.', 'Havuzun eski boyutuna döner: bırakacağın {0} kartı seç.'),
 'own {0}': ('besitzt {0}', 'tienes {0}', 'possédées {0}', 'possiedi {0}', 'tem {0}', '所持{0}', '보유 {0}', '已有{0}', '已有{0}', 'تملك {0}', '{0} var'),
 'have {0}': ('hast {0}', 'tienes {0}', 'déjà {0}', 'hai {0}', 'tem {0}', '所持{0}', '보유 {0}', '已有{0}', '已有{0}', 'لديك {0}', '{0} var'),
 'new': ('neu', 'nueva', 'nouvelle', 'nuova', 'novo', '新規', '신규', '新', '新', 'جديدة', 'yeni'),
 'deck': ('Deck', 'Deck', 'deck', 'Deck', 'deck', 'デッキ', '덱', '卡组', '牌組', 'المجموعة', 'deste'),
 "Open a cube and draft: every round shows {0} cards, you keep {1}. After {2} Main Deck picks come the Extra Deck rounds. Build a deck from your picks, then duel the cube's duelists one by one. Every win counts; one loss ends the draft. Settings change the copies, the banlist, the cards per round and the rounds.": (
  'Öffne einen Cube und drafte: Jede Runde zeigt {0} Karten, du behältst {1}. Nach {2} Main-Deck-Picks kommen die Extra-Deck-Runden. Baue aus deinen Picks ein Deck und duelliere dann die Duellanten des Cubes nacheinander. Jeder Sieg zählt; eine Niederlage beendet den Draft. Die Einstellungen ändern die Exemplare, die Banlist, die Karten pro Runde und die Runden.',
  'Abre un cubo y haz un draft: cada ronda muestra {0} cartas y te quedas con {1}. Tras {2} elecciones del Main Deck llegan las rondas del Extra Deck. Construye un Deck con tus elecciones y luego enfréntate uno a uno a los duelistas del cubo. Cada victoria cuenta; una derrota termina el draft. Los ajustes cambian las copias, la banlist, las cartas por ronda y las rondas.',
  'Ouvrez un cube et draftez : chaque manche montre {0} cartes, vous en gardez {1}. Après {2} choix pour le Main Deck viennent les manches de l\'Extra Deck. Construisez un deck avec vos choix, puis affrontez un par un les duellistes du cube. Chaque victoire compte ; une défaite met fin au draft. Les réglages changent les exemplaires, la banlist, les cartes par manche et les manches.',
  'Apri un cubo e fai il draft: ogni round mostra {0} carte, ne tieni {1}. Dopo {2} scelte per il Main Deck arrivano i round dell\'Extra Deck. Costruisci un Deck con le tue scelte, poi affronta uno alla volta i duellanti del cubo. Ogni vittoria conta; una sconfitta termina il draft. Le impostazioni cambiano le copie, la banlist, le carte per round e i round.',
  'Abra um cubo e faça o draft: cada rodada mostra {0} cards, você fica com {1}. Depois de {2} escolhas do Main Deck vêm as rodadas do Extra Deck. Monte um deck com suas escolhas e então duele com os duelistas do cubo, um por um. Cada vitória conta; uma derrota encerra o draft. As configurações mudam as cópias, a banlist, os cards por rodada e as rodadas.',
  'キューブを開いてドラフト：各ラウンドで{0}枚が提示され、{1}枚を残します。メインデッキ{2}枚の選択の後、エクストラデッキのラウンドが続きます。選んだカードでデッキを組み、キューブのデュエリストと1人ずつデュエルします。勝利は全て数えられ、1敗でドラフト終了です。設定で枚数、禁止制限、ラウンドごとのカード数、ラウンド数を変えられます。',
  '큐브를 열고 드래프트하세요: 매 라운드 카드 {0}장이 나오고 {1}장을 가집니다. 메인 덱 {2}장을 고른 뒤 엑스트라 덱 라운드가 이어집니다. 고른 카드로 덱을 만들고 큐브의 듀얼리스트와 한 명씩 듀얼합니다. 모든 승리가 기록되며, 1패로 드래프트가 끝납니다. 설정에서 매수, 금지 제한, 라운드당 카드 수, 라운드 수를 바꿀 수 있습니다.',
  '打开一个卡池进行轮抽：每轮展示{0}张卡，你保留{1}张。选完{2}张主卡组卡后进入额外卡组轮次。用你选的卡组建卡组，然后逐一与该卡池的决斗者对战。每场胜利都会计入；输一场轮抽就结束。设置可改变张数、禁卡表、每轮卡数和轮数。',
  '打開一個方塊進行輪抽：每輪展示{0}張卡，你保留{1}張。選完{2}張主牌組卡後進入額外牌組輪次。用你選的卡組成牌組，然後逐一與該方塊的決鬥者對戰。每場勝利都會計入；輸一場輪抽就結束。設定可改變張數、禁卡表、每輪卡數和輪數。',
  'افتح مكعبًا وابدأ الدرافت: تعرض كل جولة {0} بطاقات، وتحتفظ بـ{1}. بعد {2} اختيارات للمجموعة الرئيسية تأتي جولات المجموعة الإضافية. ابنِ مجموعة من اختياراتك، ثم بارز مبارزي المكعب واحدًا تلو الآخر. كل فوز يُحتسب؛ وخسارة واحدة تنهي الدرافت. تغيّر الإعدادات النسخ وقائمة الحظر والبطاقات في كل جولة وعدد الجولات.',
  'Bir küp aç ve draft yap: her turda {0} kart gösterilir, {1} tanesini tutarsın. {2} Ana Deste seçiminden sonra Ekstra Deste turları gelir. Seçimlerinden bir deste kur, sonra küpün düellocularıyla tek tek düello yap. Her galibiyet sayılır; tek yenilgi draftı bitirir. Ayarlar kopyaları, yasak listesini, tur başına kartları ve tur sayısını değiştirir.'),
 '{0} new TCG achievements. New cosmetics are unlocked.': (
  '{0} neue TCG-Erfolge. Neue Kosmetik ist freigeschaltet.', '{0} nuevos logros TCG. Se han desbloqueado nuevos cosméticos.',
  '{0} nouveaux succès JCC. De nouveaux cosmétiques sont débloqués.', '{0} nuovi obiettivi TCG. Nuovi cosmetici sbloccati.',
  '{0} novas conquistas TCG. Novos cosméticos foram desbloqueados.', '新しいTCG実績が{0}個。新しいコスメティックが解放されました。',
  '새 TCG 업적 {0}개. 새 꾸미기 아이템이 해금되었습니다.', '{0}项新的TCG成就。新的外观已解锁。', '{0}項新的TCG成就。新的外觀已解鎖。',
  '{0} إنجازات TCG جديدة. تم فتح مظاهر جديدة.', '{0} yeni TCG başarımı. Yeni kozmetikler açıldı.'),
}

# "Table 1-A": the language's word for table, then the table's code (zh, zh-tw: 第 1-A 桌, as in "Table {0} cleared").
TABLE = {'de': 'Tisch {0}', 'es': 'Mesa {0}', 'fr': 'Table {0}', 'it': 'Tavolo {0}', 'pt': 'Mesa {0}', 'ja': 'テーブル{0}', 'ko': '테이블 {0}',
         'zh': '第 {0} 桌', 'zh-tw': '第 {0} 桌', 'ar': 'الطاولة {0}', 'tr': 'Masa {0}'}
# "{0} loss{1} per table" without the English plural slot (kept for older run summaries).
LOSS_SLOT = {'de': 'Niederlagen pro Tisch: {0}', 'es': 'Derrotas por mesa: {0}', 'fr': 'Défaites par table : {0}', 'it': 'Sconfitte per tavolo: {0}',
             'pt': 'Derrotas por mesa: {0}', 'ja': 'テーブルごとに{0}敗', 'ko': '테이블당 {0}패', 'zh': '每桌失败{0}次', 'zh-tw': '每桌{0}敗',
             'ar': 'الخسائر لكل طاولة: {0}', 'tr': 'Masa başına {0} yenilgi'}


def main(root=ROOT):
    root = Path(root)
    labels = [t['label'] for t in json.loads((root / 'data/gauntlet.json').read_text(encoding='utf8'))['tables']]
    assert all(re.fullmatch(r'Table \d+-[A-Z]', l) for l in labels), 'a table label changed its shape'
    for en, vals in TERMS.items():
        assert len(vals) == len(LANGS), en
        for lang, v in zip(LANGS, vals):
            assert set(re.findall(r'\{\d+\}', v)) == set(re.findall(r'\{\d+\}', en)), (lang, en, v)
    catalog_path = root / 'data/i18n/catalog.json'
    rows = json.loads(catalog_path.read_text(encoding='utf8'))
    have = {r['en'] for r in rows}
    added = 0
    for en in [*TERMS, *labels]:
        if en not in have:
            rows.append({'group': 'ui', 'en': en, 'kind': 'pattern' if re.search(r'\{\d+\}', en) else 'exact',
                         'ctx': CTX if en in TERMS else 'TCG Expansion: Locals Gauntlet table label (data/gauntlet.json)'})
            added += 1
    write_text(catalog_path, json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    for i, lang in enumerate(LANGS):
        path = root / f'data/i18n/ui/{lang}.json'
        ui = json.loads(path.read_text(encoding='utf8'))
        for en, vals in TERMS.items():
            ui[en] = vals[i]
        for label in labels:
            ui[label] = TABLE[lang].replace('{0}', label[len('Table '):])
        ui['{0} loss{1} per table'] = LOSS_SLOT[lang]
        write_text(path, json.dumps(ui, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    print(f'catalog rows added: {added}; {len(TERMS)} terms and {len(labels)} table labels in {len(LANGS)} languages')


if __name__ == '__main__':
    main(*sys.argv[1:2])
