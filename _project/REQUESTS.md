# 依頼台帳（REQUESTS）

ルール: `.claude/CLAUDE.md` 参照。1行 = 1つの確認可能な項目。完了は「検証OK」かつ証拠ありのみ。

| ID | 依頼内容（要約） | ステータス | 証拠 / メモ |
|---|---|---|---|
| R-001-a | 歌魂GPの公式サイトを作る | 対応中(公開待ち) | utadama-gp/ 一式。B-01〜B-19 すべて検証OK。GitHub push 403 のため未公開 |
| R-001-b | 「歌踊コレ」のようなWebページにする | 検証OK | research/reference-sites.md（実ページ撮影・実測）→ SPEC §4 に反映。B 項目すべて検証OK |
| R-001-g | 「歌動画、送ってもいいですか？」のようなWebページにする | 保留(URL不明) | 検索12通り＋GitHub検索で未発見。ユーザーにURLを確認（調べてもわからないため D-002 の例外） |
| R-001-c | オーケストレーション（役割分担した複数エージェント）で作る | 検証OK | 調査×2・実装・検証×3 のサブエージェント分担で実施（evidence/verify-v1〜v3） |
| R-001-d | 過去の修正案を忘れない仕組み | 実装済(未検証) | CLAUDE.md ①、本台帳、DECISIONS.md |
| R-001-e | 複数箇所の修正で一部しか直さない問題を防ぐ仕組み | 実装済(未検証) | CLAUDE.md ② |
| R-001-f | 「直した」と言って直していない問題を防ぐ仕組み | 実装済(未検証) | CLAUDE.md ③、verify/run.mjs |
| R-002-a | 過去開催の内容は YouTube と X で調べる | 検証OK | research/past-events.md（YouTube/X 一次情報、出典付き）。verify-v1〜v3 のファクトチェックで照合済み |
| R-002-b | 今回の概要はスプレッドシートを使う | 検証OK | source/brief.md に原文転記（2026-11-29） |
| R-002-c | 調べてわかることはユーザーに聞かない | 運用ルール | DECISIONS.md D-002 |
| R-002-d | リポジトリはおすすめの方法でよい | 検証OK | DECISIONS.md D-003 |
| R-002-e | 公開は GitHub Pages | 対応中 | DECISIONS.md D-004 |

## 実装項目（SPEC v0.1 から分解。R-001-a の内訳）
| ID | 項目 | ステータス | 証拠 / メモ |
|---|---|---|---|
| B-01 | 共通: 固定ヘッダー（ロゴ・ナビ・主CTA）、SPハンバーガー全画面メニュー | 検証OK | verify-v2(b38017b): NG-1〜3 解消。entry/faq SPメニューXアイコン 18×18 表示（_project/evidence/verify-v2/entry-sp-menu-sns.png, faq-sp-menu-sns.png、use href=#i-x）、開いた直後フォーカス=メニュー先頭ABOUT（main.js:49-57）、Tab/Shift+Tab 各20回で外へ出ず・main/footer inert（_project/evidence/verify-v2/faq-sp-menu-tab.png）、Esc で閉じ menu-btn へ復帰、ヘッダーCTA 131×44。_project/evidence/verify-v2/playwright-log.txt。残: ヘッダーロゴ 122×24（軽, N-2） |
| B-02 | 共通: フッター（公式X/YouTube/主催者リンク・ページリンク・©） | 検証OK | index.html:539-568、URL SPEC§6一致。_project/evidence/verify-v1/index-sp-footer.png, index-pc-footer.png。run.mjs B-02a/b PASS |
| B-03 | 共通: デザイントークン・フォント・reduced-motion・横スクロールなし | 検証OK | style.css:10-26 トークン一致、3フォントloaded、scrollWidth=clientWidth(3頁×2幅)、reduce時アニメ0件(通常12件)・reveal opacity1（_project/evidence/verify-v1/playwright-log.txt [motion]） |
| B-04 | index: HERO（カーテン・ネオンh1・コピー・日付ピル2・ボタン2） | 検証OK | index.html:91-145。_project/evidence/verify-v1/index-pc-fv.png, index-sp-fv.png |
| B-05 | index: ABOUT（コンセプト文・不問・実績数字カード） | 検証OK | index.html:148-191（208/432・654/791 は brief 一致）。_project/evidence/verify-v1/index-sp-sec-about.png |
| B-06 | index: SCHEDULE（4段タイムライン、曜日・時刻つき） | 検証OK | index.html:201-231。曜日を暦計算で照合済（12/26土,1/1金,1/3日,1/9土,1/10日）。_project/evidence/verify-v1/index-pc-sec-schedule.png |
| B-07 | index: POINT（審査5本柱＋審査の流れ） | 検証OK | index.html:249-297、5柱文言 brief 一致。_project/evidence/verify-v1/index-pc-sec-point.png（合算の確定表現は B-16 F-8 で指揮役判断） |
| B-08 | index: JUDGES（カード構造＋「近日発表」プレースホルダ、クロスフェード枠） | 検証OK | index.html:310-360 data-tbd=Q-006×4、xfade枠、main.js:18 JUDGES配列→102-119で差替え描画。_project/evidence/verify-v1/index-pc-sec-judges.png |
| B-09 | index: AWARD（GP/審査員特別賞/オーディエンス賞＋過去の例） | 検証OK | verify-v2: SPEC v0.3 §3-7 どおり。index.html:376-382 第3回=決まり次第(data-tbd=Q-006)、384-404 第1回/第2回実績を research/images/gp2023_entry_3.jpg・gp2025_entry_2.jpg と照合一致。_project/evidence/verify-v2/index-pc-sec-award.png, index-sp-sec-award.png。改善提案 N-1（第1回『審査員賞』は実際は結城碧賞・プレコ賞・ogi-賞の3賞） |
| B-10 | index: LIVE（配信日時・MC・公式チャンネルボタン） | 検証OK | index.html:419-459。_project/evidence/verify-v1/index-sp-sec-live.png（「ON AIR」表示は B-16 F-5） |
| B-11 | index: ARCHIVE（第1回・第2回カード＋アーカイブリンク） | 検証OK | index.html:469-508、日付曜日・URL 照合済。_project/evidence/verify-v1/index-sp-sec-archive.png |
| B-12 | index: SHARE（ハッシュタグマーキー＋X共有） | 検証OK | verify-v2: マーキー=コンセプト語のみ(index.html:508-517)、intent text=「ネットに埋もれた「魂、震わす歌ってみた」を発掘する🔥\n歌魂GP2027」で # なし(524)、ハッシュタグは決まり次第(522 data-tbd)。_project/evidence/verify-v2/index-sp-sec-share.png。checks V2-01/02 追加 |
| B-13 | entry.html（応募方法・条件・注意・スケジュール表） | 検証OK | verify-v2: 応募方法=決まり次第＋第2回方式を参考(entry.html:120-135)、条件は過去回の事実として表記、時期の約束なし、締切時刻は公式X、チップ/パンくず 44px。_project/evidence/verify-v2/entry-sp-full.png, entry-pc-full.png |
| B-14 | faq.html（details アコーディオン＋カテゴリ絞り込み） | 検証OK | verify-v2: F-3/F-4 の約束文言なし(faq.html:119,126,132)、絞り込み judge→3件のみ、details 開閉OK。_project/evidence/verify-v2/faq-sp-filter-judge-open.png |
| B-15 | OGP・favicon・相対パスのみ・JSエラー/404なし | 検証OK | 3頁とも og/twitter 11タグ、favicon.svg、ogp.jpg 1200×630、/始まり絶対パス0件、JSエラー/404 0件（PC/SP）。run.mjs exists型追加は差分確認し妥当 |
| B-16 | 未確定箇所に data-tbd を付け、出典のない事実を書かない | 検証OK | verify-v2: data-tbd 21箇所(Q-006×18, D-005×3)。全ページの日付・曜日・数字・人名・URL・賞を brief/past-events【確認】と照合し不一致なし（REPORT.md §4） |
| B-17 | verify-v1 の NG-1〜4・F-1〜F-7・表記ゆれ・コントラストを全件修正（evidence/verify-v1/REPORT.md） | 検証OK | verify-v2: 全15件消化を実ブラウザで確認（_project/evidence/verify-v2/REPORT.md §2）。run.mjs 114/114 PASS（検証担当がV2-xx 27件追加） |

| B-18 | verify-v2 の N-1/N-2/N-4/N-5 修正（第1回審査員賞を3賞表記、ロゴ44px、未使用CSS削除・「〜」前後スペース統一、主ボタンのコントラスト） | 検証OK | verify-v3（対象 0fafca5）: N-1 index.html:389-393 で 結城碧賞／プレコ賞／ogi-賞 を別 li 表記、副賞は past-events.md:71 と一致（表現の言い換えのみ）。N-2 SP/PC とも .logo 実測 121.5×44px（style.css:343 min-height:44px）。N-4 rec-blink は style.css・全 styleSheets で0件、3ページ×2幅で「 〜」「〜 」（半角/全角/NBSP）0件。N-5 グラデ #e01d44→#c5133a→#9e0c2b（各チャンネル単調減少）で白文字コントラスト最小 4.74:1（明端）、hover も同グラデ。checks V3-01〜V3-04 追加、run.mjs 135/135 PASS。証拠 _project/evidence/verify-v3/（index-*-award.png, *-fv.png, playwright-log.txt） |
| B-19 | SPEC.md の不整合修正（N-3） | 検証OK | verify-v3 再判定: 初回NG（§5 に「近日発表」残存）→指揮役修正後に SPEC.md 全文を再読。§5 文言ルール＝「決まり次第、公式Xでお知らせします」（審査員カードのみ「決まり次第発表」）で §5.1・§7 Q-006 と整合、§3-10 は定型文に統一、§3-7 版注記 v0.4、版表記 v0.4・変更履歴 v0.1→v0.4 の順・§3-8「〜」も維持。SPEC 内に「近日」0件、他の内部矛盾なし。別件（新規・軽）: サイトの締切時刻 index.html:207／entry.html:116 と D-005 注記 entry.html:154／faq.html:156 が短縮形「決まり次第お知らせ」で、厳密化した §5 と不一致 → 別 R 番号で扱うこと |

| R-003-a | 歌魂GPサイトを singer-diagnosis から新しいリポジトリ（新しいフォルダー）へ引っ越す | 対応中 | |
| R-003-b | singer-diagnosis（既存の診断サイト）は使用中なので影響を与えない | 対応中 | |

## 原文ログ
- 2026-11-29 #1: 「歌魂GPの公式サイトを作りたい。歌踊コレや歌動画、送ってもいいですか？みたいなwebページを作りたい。オーケストレーションしながら作って欲しい。…①やり取りが長くなって、過去の修正案を忘れてしまう ②複数箇所の修正があった際、一部しか直してない ③直しました、と言って、本当は直してない これがないように。」
- 2026-11-29 #2: 「1. YouTubeとXで過去内容は調べて / 今回の概要はこちら（スプレッドシートURL） 2. 調べてわかることは聞かないで 3. リポジトリとは? おすすめでいいけど 4. GitHub Pagesでいいよ」
- 2026-11-29 検証 verify-v1（検証担当）: run.mjs 59/59 PASS → 検証担当がチェック5件追加して 65/67（B-01c/d FAIL＝NG-1検出）。B-01/B-13/B-14/B-16 NG、他 PASS。証拠 _project/evidence/verify-v1/
- 2026-11-29 検証 verify-v2（検証担当、対象 b38017b）: run.mjs 87/87 PASS → チェック27件追加で 114/114 PASS。B-01/09/12/13/14/16/17 検証OK、回帰なし。新規指摘は軽/参考のみ（N-1〜N-5）。証拠 _project/evidence/verify-v2/
- 2026-11-29 検証 verify-v3（検証担当、対象 0fafca5）: run.mjs 114/114 PASS → チェック11件追加（V3-01〜V3-04）で 135/135 PASS。B-18 検証OK、B-19 検証NG（SPEC §5 に「近日発表」が残存）。回帰なし。証拠 _project/evidence/verify-v3/
- 2026-11-29 検証 verify-v3 再判定（検証担当）: 指揮役の SPEC 修正後、B-19 検証OK。新規（軽）: サイトの短縮形「決まり次第お知らせ」4か所が SPEC §5 と不一致

- 2026-12-05 #3: 「singer-diagnosis は以下で使っていると思うが、新しいフォルダーを作ってそっちにお引越しして」
