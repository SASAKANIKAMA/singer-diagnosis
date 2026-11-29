# 検証レポート verify-v1（2026-11-29、検証担当、対象コミット b47c27e）
※検証担当はファイル書き込み不可のため、指揮役が報告本文を転記。

結果: PASS 12 / NG 4（B-01, B-13, B-14, B-16）。run.mjs 65/67（B-01c, B-01d が NG-1 を検出）。

## NG
- NG-1(中): entry.html:83 / faq.html:83 の `<use href="index.html#i-x"/>` が別文書参照で SP メニューの X アイコンが 0×0 → `href="#i-x"`（証拠 entry-sp-menu-sns.png, faq-sp-menu-sns.png）
- NG-2(軽): SP ヘッダーCTA 131×40px → min-height:44px
- NG-3(軽): main.js:44-46 メニュー表示前に focus()、Tab で背面へ抜ける → 表示後 focus＋フォーカストラップ/inert
- NG-4(軽): パンくず「トップ」37×17px、entry.html:155 チップ inline min-height:40px → 44px 以上

## ファクトチェック
- F-1(中/SPEC起因): 第3回「オーディエンス賞」「グランプリ」賞名は brief に無い。審査員特別賞は審査員への任意依頼（index.html:391-397, entry.html:170）
- F-2(中/SPEC起因): `#歌魂GP` を確定扱い（index.html:514-530、シェア文）。過去は #歌魂GP2023 / #歌魂GP2025エントリー
- F-3(中/SPEC起因): 「応募フォームは 2026.12.26 に公式Xで公開」の約束に出典なし（entry.html:123,182 / faq.html:132）
- F-4(軽): 「募集開始時に発表」「審査員の発表とあわせて」も時期の約束（faq.html:119, index.html:388）
- F-5(軽): index.html:427「ON AIR」＋点滅が配信中に見える
- F-6(軽): index.html:283「全エントリー作品を」は過剰
- F-7(軽): index.html:184「運営発表より」→「運営調べ」
- F-8(参考): 投票合算の記述は brief 出典あり、注記付き
- F-9(参考): archive 画像は公式配信サムネと同一 → 運営の了承確認

## 品質（軽微）
- 区切り記号ゆれ: 期間「—」(index.html:131) と「〜」、時刻「21:00–22:30」「21:00 – 22:30」「21:00〜22:30」
- コントラスト: .mc-card__role 10px 3.48:1

## PASS 根拠（抜粋）
曜日を暦計算で全件一致、外部URL 8本 SPEC §6 と一致、reduced-motion で動作アニメ0、既存診断ファイル差分なし。
スクショ47枚・ログ: evidence/verify-v1/
