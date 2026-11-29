# 依頼台帳（REQUESTS）

ルール: `.claude/CLAUDE.md` 参照。1行 = 1つの確認可能な項目。完了は「検証OK」かつ証拠ありのみ。

| ID | 依頼内容（要約） | ステータス | 証拠 / メモ |
|---|---|---|---|
| R-001-a | 歌魂GPの公式サイトを作る | 対応中 | |
| R-001-b | 「歌踊コレ」のようなWebページにする | 対応中 | 歌踊コレ = utaodo-collection.jp（ニコニコ公式投稿祭）。実ページ撮影・計測中 → research/reference-sites.md |
| R-001-g | 「歌動画、送ってもいいですか？」のようなWebページにする | 保留(URL不明) | 検索12通り＋GitHub検索で未発見。ユーザーにURLを確認（調べてもわからないため D-002 の例外） |
| R-001-c | オーケストレーション（役割分担した複数エージェント）で作る | 対応中 | CLAUDE.md の役割定義 |
| R-001-d | 過去の修正案を忘れない仕組み | 実装済(未検証) | CLAUDE.md ①、本台帳、DECISIONS.md |
| R-001-e | 複数箇所の修正で一部しか直さない問題を防ぐ仕組み | 実装済(未検証) | CLAUDE.md ② |
| R-001-f | 「直した」と言って直していない問題を防ぐ仕組み | 実装済(未検証) | CLAUDE.md ③、verify/run.mjs |
| R-002-a | 過去開催の内容は YouTube と X で調べる | 対応中 | 1回目: ネットワーク不可で検索要約のみ。環境に youtube/x 等を許可して再調査中 → research/past-events.md |
| R-002-b | 今回の概要はスプレッドシートを使う | 検証OK | source/brief.md に原文転記（2026-11-29） |
| R-002-c | 調べてわかることはユーザーに聞かない | 運用ルール | DECISIONS.md D-002 |
| R-002-d | リポジトリはおすすめの方法でよい | 検証OK | DECISIONS.md D-003 |
| R-002-e | 公開は GitHub Pages | 対応中 | DECISIONS.md D-004 |

## 実装項目（SPEC v0.1 から分解。R-001-a の内訳）
| ID | 項目 | ステータス | 証拠 / メモ |
|---|---|---|---|
| B-01 | 共通: 固定ヘッダー（ロゴ・ナビ・主CTA）、SPハンバーガー全画面メニュー | 検証NG(差し戻し) | verify-v1: 中。①entry.html:83/faq.html:83 の `<use href="index.html#i-x">` が別文書参照のため SPメニューのXアイコンが表示されない→`#i-x` に（_project/evidence/verify-v1/entry-sp-menu-sns.png、checks B-01c/d FAIL）②SPヘッダーCTA 131×40px<44 ③開いた直後のフォーカスが menu-btn のまま(main.js:44-46)・Tabでメニュー外へ出る（_project/evidence/verify-v1/index-sp-menu-tab-escape.png）。開閉/Esc/リンク移動/2列グリッドはOK |
| B-02 | 共通: フッター（公式X/YouTube/主催者リンク・ページリンク・©） | 検証OK | index.html:539-568、URL SPEC§6一致。_project/evidence/verify-v1/index-sp-footer.png, index-pc-footer.png。run.mjs B-02a/b PASS |
| B-03 | 共通: デザイントークン・フォント・reduced-motion・横スクロールなし | 検証OK | style.css:10-26 トークン一致、3フォントloaded、scrollWidth=clientWidth(3頁×2幅)、reduce時アニメ0件(通常12件)・reveal opacity1（_project/evidence/verify-v1/playwright-log.txt [motion]） |
| B-04 | index: HERO（カーテン・ネオンh1・コピー・日付ピル2・ボタン2） | 検証OK | index.html:91-145。_project/evidence/verify-v1/index-pc-fv.png, index-sp-fv.png |
| B-05 | index: ABOUT（コンセプト文・不問・実績数字カード） | 検証OK | index.html:148-191（208/432・654/791 は brief 一致）。_project/evidence/verify-v1/index-sp-sec-about.png |
| B-06 | index: SCHEDULE（4段タイムライン、曜日・時刻つき） | 検証OK | index.html:201-231。曜日を暦計算で照合済（12/26土,1/1金,1/3日,1/9土,1/10日）。_project/evidence/verify-v1/index-pc-sec-schedule.png |
| B-07 | index: POINT（審査5本柱＋審査の流れ） | 検証OK | index.html:249-297、5柱文言 brief 一致。_project/evidence/verify-v1/index-pc-sec-point.png（合算の確定表現は B-16 F-8 で指揮役判断） |
| B-08 | index: JUDGES（カード構造＋「近日発表」プレースホルダ、クロスフェード枠） | 検証OK | index.html:310-360 data-tbd=Q-006×4、xfade枠、main.js:18 JUDGES配列→102-119で差替え描画。_project/evidence/verify-v1/index-pc-sec-judges.png |
| B-09 | index: AWARD（GP/審査員特別賞/オーディエンス賞＋過去の例） | 対応中(SPEC v0.2で仕様変更→再実装・再検証) | SPEC準拠 index.html:376-410。_project/evidence/verify-v1/index-sp-sec-award.png。※第3回「オーディエンス賞」は brief に出典なし→SPEC側の問題として指揮役判断（B-16 F-1） |
| B-10 | index: LIVE（配信日時・MC・公式チャンネルボタン） | 検証OK | index.html:419-459。_project/evidence/verify-v1/index-sp-sec-live.png（「ON AIR」表示は B-16 F-5） |
| B-11 | index: ARCHIVE（第1回・第2回カード＋アーカイブリンク） | 検証OK | index.html:469-508、日付曜日・URL 照合済。_project/evidence/verify-v1/index-sp-sec-archive.png |
| B-12 | index: SHARE（ハッシュタグマーキー＋X共有） | 対応中(SPEC v0.2で仕様変更→再実装・再検証) | SPEC準拠 index.html:513-534、Web Intent デコード確認（_project/evidence/verify-v1/playwright-log.txt [share]）。#歌魂GP の確定表現は B-16 F-2 |
| B-13 | entry.html（応募方法・条件・注意・スケジュール表） | 検証NG(差し戻し) | verify-v1: 軽微。内容はSPEC通り。タップ領域不足: パンくず「トップ」37×17px、entry.html:155 チップ min-height:40px。NG-1(Xアイコン)も該当。_project/evidence/verify-v1/entry-sp-full.png |
| B-14 | faq.html（details アコーディオン＋カテゴリ絞り込み） | 検証NG(差し戻し) | verify-v1: 軽微。絞り込み(5カテゴリ×PC/SP)・開閉・Enter・#cat-xxx は全てOK（_project/evidence/verify-v1/faq-*-filter-judge.png, faq-sp-open.png）。NG: パンくず「トップ」37×17px、faq.html:83 Xアイコン(NG-1) |
| B-15 | OGP・favicon・相対パスのみ・JSエラー/404なし | 検証OK | 3頁とも og/twitter 11タグ、favicon.svg、ogp.jpg 1200×630、/始まり絶対パス0件、JSエラー/404 0件（PC/SP）。run.mjs exists型追加は差分確認し妥当 |
| B-16 | 未確定箇所に data-tbd を付け、出典のない事実を書かない | 検証NG(差し戻し) | verify-v1: 中。出典なし/確定表現: F-1 第3回オーディエンス賞・グランプリ名(brief無し, SPEC起因→指揮役)、F-2 #歌魂GP 確定的使用(SPEC起因→指揮役)、F-3「募集開始日(2026.12.26)に公開」(entry.html:123,182 faq.html:132, SPEC起因→指揮役)、F-4 faq.html:119「募集開始時に」index.html:388「審査員の発表とあわせて」→「決まり次第」、F-5 index.html:427「ON AIR」、F-6 index.html:283「全エントリー作品を」、F-7 index.html:184「運営発表」→「運営調べ」、data-tbd="D-005"×4 は SPEC§5 の Q-xxx 形式外、表記ゆれ（期間「—」/「〜」、時刻「21:00–22:30」/「21:00 – 22:30」/「21:00〜22:30」） |
| B-17 | verify-v1 の NG-1〜4・F-1〜F-7・表記ゆれ・コントラストを全件修正（evidence/verify-v1/REPORT.md） | 対応中 | |

## 原文ログ
- 2026-11-29 #1: 「歌魂GPの公式サイトを作りたい。歌踊コレや歌動画、送ってもいいですか？みたいなwebページを作りたい。オーケストレーションしながら作って欲しい。…①やり取りが長くなって、過去の修正案を忘れてしまう ②複数箇所の修正があった際、一部しか直してない ③直しました、と言って、本当は直してない これがないように。」
- 2026-11-29 #2: 「1. YouTubeとXで過去内容は調べて / 今回の概要はこちら（スプレッドシートURL） 2. 調べてわかることは聞かないで 3. リポジトリとは? おすすめでいいけど 4. GitHub Pagesでいいよ」
- 2026-11-29 検証 verify-v1（検証担当）: run.mjs 59/59 PASS → 検証担当がチェック5件追加して 65/67（B-01c/d FAIL＝NG-1検出）。B-01/B-13/B-14/B-16 NG、他 PASS。証拠 _project/evidence/verify-v1/
