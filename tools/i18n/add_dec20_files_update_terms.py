"""Dec 20: the texts of the differential update (android/web/files-update.js and the update button in mobile.js; user,
2026-12-20: "I would prefer to only Download differences Files in both Android and PC" ... "make IT Auto restart in
PC") in all 11 languages. Labels sit in their own text node next to a bold number, so each translates whole.

Adds catalog rows and ui entries; re-running changes nothing new. After this, run tools/i18n/build_bundles.py.
usage: add_dec20_files_update_terms.py [root]"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from safe_write import write_text  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ('de', 'es', 'fr', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-tw', 'ar', 'tr')
CTX = 'TCG Expansion: differential update (update button), 2026-12-20'

# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr)
TERMS = {
 'Changed files:': ('Geänderte Dateien:', 'Archivos modificados:', 'Fichiers modifiés :', 'File modificati:', 'Arquivos alterados:',
  '変更されたファイル：', '변경된 파일:', '变更的文件：', '變更的檔案：', 'الملفات المتغيرة:', 'Değişen dosyalar:'),
 'Download size:': ('Downloadgröße:', 'Tamaño de la descarga:', 'Taille du téléchargement :', 'Dimensione del download:', 'Tamanho do download:',
  'ダウンロードサイズ：', '다운로드 크기:', '下载大小：', '下載大小：', 'حجم التنزيل:', 'İndirme boyutu:'),
 'Only the changed files are downloaded. The game then restarts by itself; your progress stays.': (
  'Nur die geänderten Dateien werden heruntergeladen. Danach startet das Spiel von selbst neu; dein Fortschritt bleibt erhalten.',
  'Solo se descargan los archivos modificados. Después, el juego se reinicia solo; tu progreso se conserva.',
  'Seuls les fichiers modifiés sont téléchargés. Le jeu redémarre ensuite tout seul ; ta progression est conservée.',
  'Vengono scaricati solo i file modificati. Poi il gioco si riavvia da solo; i tuoi progressi restano.',
  'Apenas os arquivos alterados são baixados. Depois o jogo reinicia sozinho; seu progresso é mantido.',
  '変更されたファイルだけをダウンロードします。その後ゲームは自動で再起動します。進行状況はそのまま残ります。',
  '변경된 파일만 다운로드합니다. 그런 다음 게임이 자동으로 다시 시작되며, 진행 상황은 그대로 유지됩니다.',
  '只下载变更的文件。之后游戏会自动重新启动，你的进度会保留。',
  '只下載變更的檔案。之後遊戲會自動重新啟動，你的進度會保留。',
  'يتم تنزيل الملفات المتغيرة فقط. ثم تُعاد تشغيل اللعبة تلقائيًا، ويبقى تقدمك محفوظًا.',
  'Yalnızca değişen dosyalar indirilir. Ardından oyun kendiliğinden yeniden başlar; ilerlemen korunur.'),
 'Update now': ('Jetzt aktualisieren', 'Actualizar ahora', 'Mettre à jour', 'Aggiorna ora', 'Atualizar agora',
  '今すぐ更新', '지금 업데이트', '立即更新', '立即更新', 'حدّث الآن', 'Şimdi güncelle'),
 'Updating': ('Aktualisierung', 'Actualizando', 'Mise à jour', 'Aggiornamento', 'Atualizando',
  '更新中', '업데이트 중', '正在更新', '正在更新', 'جارٍ التحديث', 'Güncelleniyor'),
 'Downloading the update…': ('Update wird heruntergeladen…', 'Descargando la actualización…', 'Téléchargement de la mise à jour…',
  'Download dell\'aggiornamento…', 'Baixando a atualização…', 'アップデートをダウンロード中…', '업데이트 다운로드 중…',
  '正在下载更新…', '正在下載更新…', 'جارٍ تنزيل التحديث…', 'Güncelleme indiriliyor…'),
 'Installing the update and restarting…': ('Update wird installiert und das Spiel neu gestartet…', 'Instalando la actualización y reiniciando…',
  'Installation de la mise à jour et redémarrage…', 'Installazione dell\'aggiornamento e riavvio…', 'Instalando a atualização e reiniciando…',
  'アップデートをインストールして再起動中…', '업데이트를 설치하고 다시 시작하는 중…', '正在安装更新并重新启动…', '正在安裝更新並重新啟動…',
  'جارٍ تثبيت التحديث وإعادة التشغيل…', 'Güncelleme kuruluyor ve yeniden başlatılıyor…'),
 'You still have the previous version.': ('Du hast weiterhin die bisherige Version.', 'Sigues teniendo la versión anterior.',
  'Tu as toujours la version précédente.', 'Hai ancora la versione precedente.', 'Você continua com a versão anterior.',
  '以前のバージョンのままです。', '이전 버전이 그대로 유지됩니다.', '你仍在使用之前的版本。', '你仍在使用之前的版本。',
  'لا تزال لديك النسخة السابقة.', 'Önceki sürüm hâlâ yüklü.'),
 'Full download': ('Vollständiger Download', 'Descarga completa', 'Téléchargement complet', 'Download completo', 'Download completo',
  '完全ダウンロード', '전체 다운로드', '完整下载', '完整下載', 'تنزيل كامل', 'Tam indirme'),
 'This update changes the app itself, so the full APK is needed.': (
  'Dieses Update ändert die App selbst, daher wird die vollständige APK benötigt.',
  'Esta actualización cambia la propia app, así que se necesita el APK completo.',
  'Cette mise à jour modifie l\'application elle-même : l\'APK complet est nécessaire.',
  'Questo aggiornamento modifica l\'app stessa, quindi serve l\'APK completo.',
  'Esta atualização muda o próprio app, então o APK completo é necessário.',
  'このアップデートはアプリ自体を変更するため、APK全体が必要です。',
  '이 업데이트는 앱 자체를 변경하므로 전체 APK가 필요합니다.',
  '此更新会更改应用本身，因此需要完整的 APK。',
  '此更新會變更應用程式本身，因此需要完整的 APK。',
  'يغيّر هذا التحديث التطبيق نفسه، لذا يلزم ملف APK الكامل.',
  'Bu güncelleme uygulamanın kendisini değiştiriyor, bu yüzden tam APK gerekiyor.'),
 'The update is installed.': ('Das Update ist installiert.', 'La actualización está instalada.', 'La mise à jour est installée.',
  'L\'aggiornamento è installato.', 'A atualização foi instalada.', 'アップデートがインストールされました。', '업데이트가 설치되었습니다.',
  '更新已安装。', '更新已安裝。', 'تم تثبيت التحديث.', 'Güncelleme kuruldu.'),
 'The update could not be installed. You still have the previous version.': (
  'Das Update konnte nicht installiert werden. Du hast weiterhin die bisherige Version.',
  'No se pudo instalar la actualización. Sigues teniendo la versión anterior.',
  'La mise à jour n\'a pas pu être installée. Tu as toujours la version précédente.',
  'Non è stato possibile installare l\'aggiornamento. Hai ancora la versione precedente.',
  'Não foi possível instalar a atualização. Você continua com a versão anterior.',
  'アップデートをインストールできませんでした。以前のバージョンのままです。',
  '업데이트를 설치하지 못했습니다. 이전 버전이 그대로 유지됩니다.',
  '无法安装更新。你仍在使用之前的版本。',
  '無法安裝更新。你仍在使用之前的版本。',
  'تعذّر تثبيت التحديث. لا تزال لديك النسخة السابقة.',
  'Güncelleme kurulamadı. Önceki sürüm hâlâ yüklü.'),
 'The update could not be downloaded. Please try again.': (
  'Das Update konnte nicht heruntergeladen werden. Bitte versuche es erneut.',
  'No se pudo descargar la actualización. Inténtalo de nuevo.',
  'La mise à jour n\'a pas pu être téléchargée. Réessaie.',
  'Non è stato possibile scaricare l\'aggiornamento. Riprova.',
  'Não foi possível baixar a atualização. Tente novamente.',
  'アップデートをダウンロードできませんでした。もう一度お試しください。',
  '업데이트를 다운로드하지 못했습니다. 다시 시도해 주세요.',
  '无法下载更新。请重试。',
  '無法下載更新。請再試一次。',
  'تعذّر تنزيل التحديث. يُرجى المحاولة مرة أخرى.',
  'Güncelleme indirilemedi. Lütfen tekrar dene.'),
 'The update is installed. Close all other game windows and start the game again to finish it.': (
  'Das Update ist installiert. Schließe alle anderen Spielfenster und starte das Spiel neu, um es abzuschließen.',
  'La actualización está instalada. Cierra las demás ventanas del juego y vuelve a iniciarlo para terminar.',
  'La mise à jour est installée. Ferme les autres fenêtres du jeu et relance-le pour la terminer.',
  'L\'aggiornamento è installato. Chiudi le altre finestre del gioco e riavvialo per completarlo.',
  'A atualização foi instalada. Feche as outras janelas do jogo e inicie-o de novo para concluir.',
  'アップデートはインストールされました。完了するには、ほかのゲームウィンドウをすべて閉じてゲームを再起動してください。',
  '업데이트가 설치되었습니다. 마치려면 다른 게임 창을 모두 닫고 게임을 다시 시작하세요.',
  '更新已安装。请关闭其他所有游戏窗口并重新启动游戏以完成更新。',
  '更新已安裝。請關閉其他所有遊戲視窗並重新啟動遊戲以完成更新。',
  'تم تثبيت التحديث. أغلق جميع نوافذ اللعبة الأخرى وأعد تشغيل اللعبة لإكماله.',
  'Güncelleme kuruldu. Tamamlamak için diğer tüm oyun pencerelerini kapat ve oyunu yeniden başlat.'),
 'The update could not be prepared.': ('Das Update konnte nicht vorbereitet werden.', 'No se pudo preparar la actualización.',
  'La mise à jour n\'a pas pu être préparée.', 'Non è stato possibile preparare l\'aggiornamento.', 'Não foi possível preparar a atualização.',
  'アップデートを準備できませんでした。', '업데이트를 준비하지 못했습니다.', '无法准备更新。', '無法準備更新。',
  'تعذّر تجهيز التحديث.', 'Güncelleme hazırlanamadı.'),
}


def main(root=ROOT):
    root = Path(root)
    for en, vals in TERMS.items():
        assert len(vals) == len(LANGS), en
    catalog_path = root / 'data/i18n/catalog.json'
    rows = json.loads(catalog_path.read_text(encoding='utf8'))
    have = {r['en'] for r in rows}
    added = 0
    for en in TERMS:
        if en not in have:
            rows.append({'group': 'ui', 'en': en, 'kind': 'exact', 'ctx': CTX})
            added += 1
    write_text(catalog_path, json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    for i, lang in enumerate(LANGS):
        path = root / f'data/i18n/ui/{lang}.json'
        ui = json.loads(path.read_text(encoding='utf8'))
        for en, vals in TERMS.items():
            ui[en] = vals[i]
        write_text(path, json.dumps(ui, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    print(f'catalog rows added: {added}; {len(TERMS)} terms in {len(LANGS)} languages')


if __name__ == '__main__':
    main(*sys.argv[1:2])
