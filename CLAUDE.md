# 株式会社エスジー コーポレートサイト（sgyk.jp）

横浜の設計施工・特注家具/照明会社「株式会社エスジー」のサイト。
旧サイト（sgline.jp）の内容を、roots-inc.com を参考にした構成・動きで作り直したもの。

## 絶対に守ること

- **HTML と CSS だけ**で作る。JavaScript・ビルドツール・フレームワークは使わない。
  例外: Cloudflare Web Analytics の計測用スクリプトは、Cloudflare Pages が配信時に各ページへ自動で差し込んでいる。
  サイトのファイルには書かない（自分で `<script>` を足さない）。設定は Cloudflare の Pages → sgyk-jp → Metrics → Web Analytics。
- ドメインは **sgyk.jp**、問い合わせメールは **info@sgyk.jp**。旧 `sgline.jp` / `info@sgline.jp` は書かない。
  公開 URL は **https://www.sgyk.jp/**（www 付き）。`canonical` `og:url` `og:image` は `https://www.sgyk.jp/…` で書く。
  `canonical` と `og:url` は **`.html` を付けない**（例: `https://www.sgyk.jp/about`、`https://www.sgyk.jp/works/dessin`）。
  Cloudflare Pages が `.html` 付きのアドレスを `.html` なしへ 308 転送するため（ページ内のリンクは `.html` 付きのままでよい）。
- 画像は `images/` フォルダのものだけを使う（外部サイトの画像を直リンクしない）。
- スマホで必ず見やすいこと。変更したら幅 375px でも確認し、横スクロールが出ないこと。
- 会社情報・実績の文言は、旧サイトの内容か、依頼者が写真フォルダの名前で指定した内容が元。勝手に創作・追加しない。

## ファイル構成

```
index.html     トップ（HERO / ABOUT / SOLUTION / WORKS 抜粋6件 / CUSTOM WORKS / TOOLS / CONTACT / ACCESS）
about.html     会社概要・ご挨拶
works.html     STORE WORKS 全38件の一覧 + CUSTOM WORKS（#custom）
works/         物件ごとの詳細ページ（works/<slug>.html、店舗38枚）
contact.html   お問い合わせ
404.html       存在しないアドレスを開いたときのページ（noindex。パスはすべて / 始まり）
robots.txt     検索エンジン・AI 検索の巡回ルール（すべて許可 + sitemap.xml の場所）
sitemap.xml    検索エンジンに渡すページ一覧（42件）
llms.txt       AI 向けのサイト案内（サイトにある文章だけで作ったもの）
css/style.css  全ページ共通のスタイル（これ1枚。先頭に目次あり）
images/        ロゴ（logo.png / logo-name.png）、サイトのアイコン（icon.png）、HERO（hero-1〜4.jpg）、ABOUT（about-2 / about-3.jpg）、
               SOLUTION（solution-1 / 2.jpg）、ACCESS（office.jpg）、about.html 上部（bashamichi-1〜3.jpg）、
               TOOLS 欄のロゴ（tool-keisoku / tool-shikichizu / tool-volume.svg）
images/works/  物件の写真（<slug>-1.jpg 〜 <slug>-5.jpg）
images/custom/ CUSTOM WORKS の写真（施設名の slug.jpg。1施設に複数枚なら slug-1.jpg, slug-2.jpg）
keisoku/       Sunp「村上式図面計測アプリ」（https://www.sgyk.jp/keisoku/）。サイトとは別の道具
shikichizu/    Sokz「村上式敷地図面作成アプリ」（https://www.sgyk.jp/shikichizu/）。サイトとは別の道具（ocr/ も一緒に置く）
sunp/          iPhone・iPad アプリ「Sunp」のサポートページとプライバシーポリシー（https://www.sgyk.jp/sunp/）。サイトとは別のもの
```

- `keisoku/` は依頼者から受け取った keisoku.zip を展開して、そのまま置いたもの（2026-12-17。同じ日に新しい版へ差し替えを重ね、今は v18（2026-12-25）。版は画面の `#ver` に出る）。
  **中身は変えない**（依頼者の指示）。JavaScript で動くが、「HTML と CSS だけ」の決まりはこのフォルダには当てはめない。
  ヘッダー・フッターの共通 HTML、`?v=` の付け替え、sitemap.xml・llms.txt への追加の対象にもしない（index.html は noindex）。
  更新するときは、新しい zip の中身で丸ごと置き換える（無くなったファイルは消す）。zip は元写真フォルダか `~/Downloads/` にある（名前は keisoku.zip や keisoku_v6.zip など、版で変わることがある）。
  v6 から画像の PDF を読む部品（`ocr.js`、Tesseract の `ocrcore.js`・`ocrdata.json` で約 8MB）が入っている。v9 から計測図を PDF にする部品（`pdfout.js`、pdf-lib の `pdfwrite.js`）も入っている。
  図面の読み取りも PDF 作りも端末の中だけで、外への通信は無い。
  「新しくなった」と言われたら、両方の場所の更新日時を見て新しいほうを使う。
  `keisoku/sw.js` は電波が無くても開けるようにする仕組み（Service Worker）で、`/keisoku/` の中だけに効く（会社のページには関係しない）。
  新しい版が利用者の端末に届くかは sw.js の `VERSION` 次第で、ふだんはツールの作者側で変える。
  例外（依頼者の指示、2026-12-22）: ツールの中の名前を「Sunp（図面計測アプリ）」に書き換えた。**新しい zip で丸ごと置き換えたら、zip の名前を確かめ、違えば付け直す**（付け直したことを依頼者に伝える）。
  書き換えたのは index.html の `<title>` と見出し `<span id="fname">`、`apple-mobile-web-app-title`（ホーム画面の名前、"Sunp"）、
  manifest.json の `name`（Sunp（図面計測アプリ））と `short_name`（Sunp）、pdfout.js の `setCreator`（PDF の作成ソフト名）。
  ファイルを変えたら、端末に保存済みの古い版が入れ替わるよう sw.js の `VERSION` も変える（そのときは FILES の中身の sha256 の先頭 10 文字にした。今は `c2bbd50697`）。
  元の名前は「村上式図面計測ツール」（短い名前は「図面計測」）。スマホ幅ではツールの見出しが「Sunp（図面計…」のように途中で切れる（ツール側の作り。前の名前も切れていた）。
- `shikichizu/` は依頼者から受け取った zip の中の shikichizu フォルダを、そのまま置いたもの（2026-12-18 に shikichizu_1.zip、同じ日に shikichizu_3.zip、2026-12-23 に shikichizu_5.zip、2026-12-25 に shikichizu_9.zip へ差し替え）。
  zip は `~/Downloads/` か元写真フォルダにある。更新するときは keisoku/ と同じく丸ごと置き換える（zip の `img/` のロゴが変わっていなければ images/ はそのまま）。
  **中身は変えない**（依頼者の指示）。keisoku/ と同じく、共通 HTML・`?v=`・sitemap.xml・llms.txt の対象にしない（noindex は付いていない）。
  例外が 1 つある（依頼者の指示）。**新しい zip で丸ごと置き換えたら、zip の名前を確かめ、違えば付け直す**（付け直したことを依頼者に伝える）。
  - ツールの中の名前を「Sokz（敷地図面作成アプリ）」「Svol（ボリューム判定アプリ）」にした（2026-12-22）。
    `<title>`・先頭の注記（`<!-- … sgyk.jp設置版 9 -->`）・見出し `<h1>` の 3 か所を Sokz（敷地図面作成アプリ）に、
    claude.ai の中で埋め込んだときの見出し（`#dEmb` の `<b>`）と `#vEmb` の `title` の 2 か所を Svol（ボリューム判定アプリ）に書き換えた。
    shikichizu_3.zip・shikichizu_5.zip・shikichizu_9.zip の名前は「敦則式敷地図作成」「治式敷地ボリューム判定」（2026-12-18〜22 は「村上式敷地図作成」に戻していた）。
  2026-12-18〜22 は「ボリューム判定へ」ボタンにも `hidden` を付けて隠していたが、依頼者の指示で 2026-12-22 に外した（今は zip のまま出ている）。
  1 ファイルの index.html と、画像の数字と住所を読む `ocr/`（Tesseract の core.js・worker.js・eng.txt・jpn.txt。jpn.txt は住所用で設置版 9 から）でできている。`ocr/` が欠けると読み取りが動かない。
  PDF を読むときだけ pdf.js を cdnjs.cloudflare.com から読み込む（図面そのものは外に送らない）。
  「地図で場所を見る」（設置版 9 から）は、押したときだけ地理院地図か Google マップを新しいタブで開くリンク（場所か住所がその地図のサイトに渡る）。
  claude.ai の中で動かしたときだけ出るボタン（「Claudeで読み取る」など）は、sgyk.jp では出ない。保存は普通のダウンロード（DXF は zip に入る）。
  zip の `img/` にあった TOOLS 欄のロゴ 3 枚は `images/` に置き、金色 #a08a5a をサイトの `--accent`（#b3955a）に替えた（依頼者の指示）。
- `sunp/` は依頼者から受け取った sunp_v1.zip（元写真フォルダにある）を展開して、そのまま置いたもの（2026-12-24）。
  index.html（サポート）・privacy.html（プライバシーポリシー）・icon.png の 3 ファイルで、JavaScript は無い。
  **中身は変えない**。共通 HTML・`?v=`・sitemap.xml・llms.txt の対象にせず、ほかのページからのリンクも置いていない（依頼者の指示「ほかのページは変えない」）。
  パスは `/sunp/…` 始まり。連絡先がサイトの info@sgyk.jp と違うのは元の zip のまま。更新するときは新しい zip の中身で丸ごと置き換える。
  ブラウザで使う `keisoku/`（同じ Sunp の名前）とは別のフォルダ。混ぜない。
- トップの CUSTOM WORKS の後ろに TOOLS 欄（`<section id="tools">`、style.css の 8c）がある（依頼者の指示、2026-12-17。2026-12-18 に 3 行に）。
  アプリの名前は依頼者が 2026-12-22 に決めた（英字の名前と読み・日本語の名前）。上から
  - **Sunp**（サンプ）村上式図面計測アプリ … `keisoku/`（同じタブ）
  - **Sokz**（ソクズ）村上式敷地図面作成アプリ … `shikichizu/`
  - **Svol**（スボル）治式ボリューム判定アプリ … https://claude.ai/artifact/3CiGMEMpQ3CBjvERmHzkMm （依頼者の claude.ai の公開ページ。iframe で埋め込まない）
  2・3 行目は新しいタブ（`target="_blank" rel="noopener"`）。読み（カタカナ）はサイトには出していない。
  ツールの中の画面では「Sunp（図面計測アプリ）」のように、英字の名前に「村上式」「治式」を除いた日本語の名前を（）で付けている（依頼者の指示、2026-12-22）。
  英字の名前はロゴの下に文字で入れている（`.tool-mark` の中に `.tool-icon` と `<span class="tool-en" lang="en">`。Roboto 800、12px、スマホ 11px）。
  名前の移り変わり: 2026-12-18 に 2・3 行目を「村上式」→「敦則式」「治式」に、同じ日に 2 行目を「村上式」に戻した。
  3 行目は 2026-12-18〜22 に一旦隠していた（HTML の注釈で囲んでいた）。2026-12-22 に依頼者の指示で戻した。
  並びは CUSTOM WORKS と同じ（いちばん上は濃い線、行の間は細い線 `--line`）。左の欄 328px に ロゴ 48px（スマホ 40px）＋ 間 20px ＋ 名前、右に説明と OPEN。
  名前は 1 行（`white-space: nowrap`）。名前の幅は 260px（20px の字で 12 字ほど）。
  今いちばん長いのは「村上式敷地図面作成アプリ」と「治式ボリューム判定アプリ」（12 字、20px の字で約 254px。余りは 6px ほど）。
  **名前を 13 字以上にするなら、左の欄の幅を広げる**。スマホの字の大きさ（`clamp(15px, 4.8vw, 18px)`）は、12 字なら幅 320px でも収まる。
  ロゴは飾りなので `alt=""`。道具が増えたら `<a class="tool reveal">` を 1 つ複製する。works.html には TOOLS を置いていない。

- ナビは HOME / ABOUT / STORE WORKS / CUSTOM WORKS / TOOLS / CONTACT の6項目（TOOLS は依頼者の指示で 2026-12-17 に追加）。
  TOOLS のリンク先はトップの TOOLS 欄（`index.html#tools`、works/ は `../index.html#tools`、404.html は `/#tools`）。
  メニュー（`.drawer`）でも `index.html#tools` にしている（`#tools` だけだとトップでメニューが開いたまま残るため）。
  ヘッダー（`.gnav`）・メニュー（`.drawer`、日本語は「図面計測ツール」）・フッター（`.footer-nav`）の 3 か所にある。
  メニューの項目を増やしたら、style.css の `.drawer li:nth-child(n)` の `transition-delay` も 1 行足す。
  HOUSING WORKS（住宅の実績）は依頼者の指示でサイトから外した（一覧・メニュー・詳細ページ house-o/s/m/t・写真をすべて削除。
  2026-11-17、git の履歴には残っている）。依頼者の指示があるまで戻さない。
  PC のヘッダーは 1 段目にロゴ、2 段目（右寄せ）にメニュー（`.header` が `flex-direction: column`、`.gnav` が `align-self: flex-end`）。
  ロゴとメニューを同じ段に戻さない（依頼者の指示。窮屈に見えるため）。
  メニュー（`.gnav`）は 6 項目で、幅 961px でも 1 行に収まる（右端が 898px）。項目を増やすなら 961px 幅で確認する。

- ヘッダー・メニュー（`.drawer`）・CONTACT・フッターは**全ページに同じ HTML をコピー**している。
  1か所直したら**全ページ（ルートの4枚 + works/ の38枚 + 404.html）**を直す。
- `works/` 内のページはリンクと画像のパスがすべて `../` 始まり（`../css/style.css`、`../images/…`、`../index.html`）。
- 404.html だけはパスがすべて `/` 始まり（`/css/style.css`、`/images/…`、`/about.html`、HOME は `/`）。
  どの階層の存在しないアドレスでも表示されるため。相対パスに戻さない。
- ページを増やすときは既存ページを複製し、`<title>` `description` `canonical` `og:url`（`https://www.sgyk.jp/…`、`.html` なし）、
  パンくず（`.crumbs`）の名前と URL、ナビの `aria-current="page"` を付け替え、`sitemap.xml` と `llms.txt` にも足す。

## 会社情報（変更時は全ページをそろえる）

- 株式会社エスジー（英字表記 SG Co., Ltd.）
- 〒231-0011 神奈川県横浜市中区太田町4-50 馬車道450ビル5F
- TEL 045-305-4223 ／ FAX 045-305-4224 ／ info@sgyk.jp
- メールは `mailto:` リンク（フォームは置かない。サーバー側の処理が無いため）
- 会社情報を変えたら、index.html ACCESS 欄の会社情報データ（`.access-info` の `<meta itemprop>`）と `llms.txt` もそろえる。

## デザインの決まり

- ロゴはマーク `images/logo.png` + 社名の文字画像 `images/logo-name.png`（「SG Inc.」、元画像 社名.jpg の白背景を透明にした PNG）。
  文字はテキストではなく画像で置き、マークの上下中央にそろえる（`.logo` の `align-items: center`）。
  ロゴ画像は「SG Inc.」だが、フッターのコピーライトは「© 2026 SG Co., Ltd.」のまま（依頼者の指示があるまで変えない）。
- 色は `css/style.css` 先頭の `:root` 変数で管理。直接色コードを散らさない。
  - 背景 `--bg #e9e9e9` ／ 文字 `--ink #2b2b2b` ／ 濃色面 `--dark #262626` ／ アクセント `--accent #b3955a`（ロゴのゴールド）
- フォント: 英字 Roboto（細い 100/300 と太い 800 の対比）、日本語 Noto Sans JP、手書き風 Mrs Saint Delafield（Google Fonts）。
- 英字見出しは「細字 + 太字」の組み合わせ（例: `SG <b>WORKS</b>`）。
- ボタンは 2 種類: 枠付き `.btn`（濃色面では `.btn--light`）と下線付き `.link-more`。
- ブレークポイントは 960px（タブレット）と 680px（スマホ）。

## 動き（すべて CSS）

- HERO の写真切り替え: `.hero-slides li` + `@keyframes heroFade`（4枚 × 7秒 = 28秒周期）。
  枚数を変えるときは `animation` の秒数、`animation-delay`、keyframes の % を計算し直す。
  表示順は **hero-2 → hero-1 → hero-3 → hero-4**（依頼者の指示で 1 枚目と 2 枚目を入れ替えた。
  hero-2.jpg は works.html 上部の写真も兼ねるため、ファイル名は変えずに index.html の `li` の並びで入れ替えている）。
  最初に出る写真（今は hero-2.jpg）を `.hero` の背景（style.css）にもしておく（写真が出る前に一瞬見えるため）。
  og:image は hero-1.jpg のまま（ルートの4ページ）。
  写真だけ差し替えるときは `images/hero-N.jpg` を同じ名前で上書きする（hero-3 は nanae_016.jpg）。
- トップ ABOUT 欄の写真は `works/club-nanae-1.jpg`、`about-2.jpg`、`about-3.jpg`、`works/belle-vie-grand-salon-1.jpg`。
- about.html 上部の写真切り替え: `.hero-slides--3` + `@keyframes heroFade3`（馬車道の写真 `bashamichi-1〜3.jpg`、3枚 × 6秒 = 18秒周期で繰り返し）。
- ACCESS 欄の会社写真は `images/office.jpg`（元写真 Image1.jpg、ビルのエントランス）。
- 文字のせり上がり: `.hero-title i` / `.page-title i` + `riseUp`。
- スクロールで現れる: 要素に `.reveal`（下から）/ `.reveal-left`（左から）/ `.reveal-img`（画像が左から開く）を付ける。
  `animation-timeline: view()` を使用。非対応ブラウザでは最初から表示される（消えたままにならない）ので、
  `@supports` の囲みを外さないこと。
- メニュー開閉: `#nav-toggle` チェックボックス + `.nav-btn` ラベル + `.drawer`。
  `<input>` → `<label>` → `<nav class="drawer">` の並び順（兄弟セレクタ）を崩さない。
- CUSTOM WORKS の写真の拡大: チェックボックス `.lb-toggle` + `.lightbox`（`@keyframes lbFade` `lbZoom`）。
  開いている間は `html:has(.lb-toggle:checked)` で後ろのページのスクロールを止める。
- `prefers-reduced-motion: reduce` では動きを止める設定を維持する。

## 物件の詳細ページ（works/<slug>.html）

- 構成は上から: メイン写真（`.page-hero--work`）→ 物件名・場所・カテゴリ（`.detail-head` `.pills`）→
  Date / Location / Category / Work の表（`.spec`）→ 写真を縦に並べる `.gallery` → 前後の物件 `.pager` → CONTACT → フッター。
- 写真は**1物件 3〜5 枚**。旧サイト（sgline.jp）の同じ物件ページで使われていた写真を、掲載順のまま優先して選ぶ。
  `<slug>-1.jpg` が一覧のサムネイルと詳細ページのメイン写真を兼ねる。
- 例外: M.D.B・lasoeur・BALENCIAGA・on A TABLE は手元に写真が 2 枚しか無いため 2 枚。写真が増えたら 3 枚以上にする。
- CLUB NANAE の写真は依頼者の指定で `nanae` フォルダの nanae_001 / 006 / 013 / 016 / 018（この順で club-nanae-1〜5.jpg）。
  すべて縦長だが、指定なので「1枚目は横長」の決まりより優先する。club-nanae-1.jpg はトップ ABOUT 欄の写真も兼ねる。
- `.pager` の PREV / NEXT は works.html の並び順（新しい順）の前後の物件。物件を追加・削除したら前後のページの PREV / NEXT も直す。

## CUSTOM WORKS（特注家具・照明）

- index.html と works.html（トップは WORKS 抜粋の後ろ、works.html は STORE WORKS の後ろ。`<section id="custom">`）に同じ内容を置く（トップだけ MORE リンク付き）。詳細ページは無い。
- Furniture（家具）と Lighting（照明）の 2 グループ（`.custom-group`）。写真 1 枚ごとに
  `<li class="reveal"><figure><label for="cw-<slug>" class="custom-img reveal-img"><img …></label><figcaption><span class="custom-name">施設名</span><span class="custom-loc">pref / city</span></figcaption></figure></li>`。
  家具の写真は縦長なので `.custom-grid--furniture`（4:5）、照明は 4:3 で切り抜く。
- 写真をクリックすると拡大表示（写真だけが小さい状態から徐々に大きくなる。どこをクリックしても閉じる）。
  section#custom の末尾（`.wrap` の外）に、写真ごとに `<input type="checkbox" id="cw-<slug>" class="lb-toggle">` と
  `<label for="cw-<slug>" class="lightbox"><img …></label>` の 2 行を置く。写真を足したら、この 2 行も足す。
  この 2 行を `.reveal` などの動きのある要素の中に入れない（拡大表示が画面いっぱいに広がらなくなる）。
  拡大表示でも同じ画像を使うので、`images/custom/` の写真は元の大きさのまま（長辺 1280px まで）保存している。
- **年は表示しない**（依頼者の指示）。施設名と場所は元写真のファイル名「施設名:市区:都道府県」（Finder では「/」区切り）から取り、
  場所はサイトの他の欄と同じ小文字の `pref / city` に並べ替える（例: `notredame:shimonoseki:Yamaguchi` → notredame ／ yamaguchi / shimonoseki）。
  施設名はファイル名の表記のまま（LAZOR GARDEN は STORE WORKS 側の「LAZOR GARDEN SAPPORO」とそろえていない）。
  ファイル名の並びが「施設名:都道府県:地名」のもの（`GDK:Tokyo :omotesand`）や都市名だけのもの（`MJD:Sendai`）もある。
  書かれていない都道府県は足さない（MJD → sendai、bellnarl → wakayama、The Seasons → yokohama）。GDK の「omotesand」は表参道の綴り漏れとみなして omotesando と書いた。
- bellnarl は Furniture と Lighting の両方にある。家具は `bellnarl.jpg`（`cw-bellnarl`）、照明は `bellnarl-lighting.jpg`（`cw-bellnarl-lighting`）と分けている。
- 1 施設に写真が複数あるとき（ファイル名の末尾が `:01` `:02`）は `<slug>-1.jpg` `<slug>-2.jpg` とし、1 枚ずつ別の `li` にして同じ施設名・場所を付ける。
  alt は「施設名（場所）の特注家具（写っている物）」。
  横長の写真を 4:5 で切り抜くときは、家具が写るよう `<img>` に `style="object-position: …"` を付けて位置をずらす（例: mjd-2.jpg は 68% 50%）。
  照明（4:3）で縦長の写真を使うときも同じ（bellnarl-lighting.jpg は 50% 20%、the-seasons.jpg は 50% 40%）。
- 元写真は `Custom Works/Furniture` と `Custom Works/Lighting`。並びはファイル名のアルファベット順（大文字小文字は区別しない）。写真を足したら index.html と works.html の両方に足す。
  施設が増えたら `llms.txt` の CUSTOM WORKS 欄にも足す。

## 実績（WORKS）を追加するとき

1. slug（半角英小文字とハイフン）を決め、写真 3〜5 枚を `images/works/<slug>-1.jpg` … の名前で保存する
   （例: `sips -s format jpeg -s formatOptions 78 -Z 1600 元.jpg --out images/works/xxx-1.jpg`）。
2. `works/` の既存ページを複製して `works/<slug>.html` を作り、`<title>` `description` `canonical` `og:url`（`.html` なし）`og:image`、
   パンくず（`.crumbs` の 3 つ目の `itemprop="name"` と `itemprop="item"` の URL）、物件名・表・写真・PREV / NEXT を書き換える。
3. `works.html` の `.works-grid` に `<a class="work reveal" href="works/<slug>.html">` を1つ複製して書き換える。
   並びは新しい順。最新なら先頭、過去の物件ならその年の位置に差し込み、前後のページの PREV / NEXT を付け替える。
   日付は `2025.07` 形式（月が不明なら年だけ）、場所は小文字ローマ字 `pref / city`。先頭3件以外の画像には `loading="lazy"`。
4. トップに出す場合は `index.html` の `.works-grid`（新しい順に6件）も入れ替える。
5. `WORKS追加` フォルダの物件は、フォルダ名「物件名:年:都道府県:市区:カテゴリ:内容」（Finder では「/」区切りに見える）の内容をそのまま使う。
   頭文字だけ大文字にそろえる（例: wedding → Wedding、furniture＆Lighting → Furniture & Lighting）。
   カテゴリは旧サイト由来の物件が「Bridal」、追加分が「Wedding」で混在している（依頼者の指示があるまで統一しない）。
   「燔家八風」は読みが未確認のため slug を仮に `happu` としている。
   DESSIN（フォルダ名 `DESSIN:2023:kumamoto:construction:design by PLAINS`）は種類が無いため、依頼者の指示でカテゴリを出していない
   （一覧の `.work-cat`、詳細の `.pills` と Category 行を置かない）。Work は「Construction (Designed by PLAINS)」（依頼者の指示）。
6. 元写真のフォルダ名と旧サイトの記載が食い違う場合（例: フォルダ名は「札幌」だが旧サイトは okinawa / yomitanson）は旧サイトの記載を使う。
7. `sitemap.xml` に `<url><loc>https://www.sgyk.jp/works/<slug></loc><lastmod>追加した日</lastmod></url>` を足し、
   `llms.txt` の STORE WORKS 欄にも同じ並び・同じ書式で 1 行足す。物件を削除したら両方から消す。

## 検索対策（SEO / AI 検索）

依頼者の希望（2026-11-20）で、見た目と文章を変えずに入れたもの。
- 構造化データは **microdata**（HTML の `itemscope` `itemprop` 属性）で書いている。JSON-LD は `<script>` タグが要るので使わない。
  - index.html: `<html>` に WebSite（サイト名「株式会社エスジー」、別名「エスジー」。`<head>` の `<meta itemprop>`）。
  - index.html ACCESS 欄の `.access-info`: GeneralContractor（社名・別名・住所・電話・FAX・メール・ロゴ・創立・事業内容）。
  - about / works / contact と works/ の各ページの `.crumbs`: BreadcrumbList（HOME → WORKS → 物件名）。URL は `.html` なし。
- `sitemap.xml` の `lastmod` は、そのページの中身を最後に変えた日（メタ情報だけの変更では変えない）。
- `404.html` があるので、存在しないアドレスは Cloudflare Pages が 404 を返す（以前はトップページを 200 で返していた）。
- サイトのアイコンは `images/icon.png`（192×192 の正方形、背景透明。logo.png を正方形に余白を足して縮小）。
  Google の検索結果のアイコンは正方形でないと出ないことがある。
- `llms.txt` は今ある文章だけで作る（新しい文章を作らない）。物件・施設・会社情報が変わったら合わせる。
- Google Search Console は登録済み（2026-11-20）。プロパティは URL プレフィックス `https://www.sgyk.jp/`、確認方法は HTML タグ。
  index.html の `<meta name="google-site-verification" …>` を**消さない**（消すと所有権の確認が外れる）。
  sitemap.xml を送信済み（42 ページ検出）。トップページはすでに Google に登録されていた。
- Bing Webmaster Tools も登録済み（2026-11-20、Google アカウントでログイン）。サイトは `https://www.sgyk.jp/`、確認方法は HTML メタタグ。
  index.html の `<meta name="msvalidate.01" …>` も**消さない**。sitemap.xml を送信済み。
- サイトの外で依頼者がすること（2026-11-20 に案内済み）: Google ビジネスプロフィール、
  旧ドメイン sgline.jp が契約中なら www.sgyk.jp へ 301 転送、Cloudflare のメール隠し（Email Address Obfuscation）を切るか検討。

## 画像の決まり

- ファイル名は半角英小文字・数字・ハイフンのみ（日本語名・スペース不可）。
- 目安サイズ: HERO 長辺 2000px、物件写真は長辺 1600px（重いものは 1400px・画質 60）、その他 1000〜1600px。1枚 800KB 以下。
- `alt` は内容を書く。飾りの写真は `alt=""`。画面外の画像には `loading="lazy"`。
- 元写真の置き場所: Google ドライブの「マイドライブ / 00.claudeフォルダ / 100.事務所ホームページ」（案件ごとのフォルダ。店舗の追加分は `WORKS追加`）。
  2026-12-05 に依頼者の指示で `~/Downloads/` から移した。この Mac では Google Drive for desktop で同期していて、
  `~/Library/CloudStorage/GoogleDrive-<Google アカウント>/マイドライブ/00.claudeフォルダ/100.事務所ホームページ/` にある（`ls ~/Library/CloudStorage/` で探す）。
  このフォルダは読むだけ。中にファイルを作ったり書き換えたりしない。
- 6枚以上ある物件は、横長の写真を優先して5枚選ぶ（1枚目は横長にする）。

## 確認方法

`python3 -m http.server 8765` をこのフォルダで実行し `http://localhost:8765/` を開く
（`.claude/launch.json` の `site` でも起動できる）。PC 幅と 375px 幅の両方を見る。

## 公開（GitHub と Cloudflare Pages）

- リポジトリは GitHub の `atsunori7/sgyk-jp`（公開）。`main` に push すると Cloudflare Pages（プロジェクト `sgyk-jp`、ビルド設定なし）が自動で更新する。
- 公開 URL は `https://www.sgyk.jp/`（Cloudflare Pages のカスタムドメイン）。`https://sgyk-jp.pages.dev` でも同じ内容が見られる。
- `sgyk.jp`（www なし）は Cloudflare の転送ルール（Rules → Redirect Rules）で `https://www.sgyk.jp/` の同じパスへ 301 転送している。
- アクセス数は Cloudflare の Web Analytics（Pages → sgyk-jp → Metrics → View Web Analytics）で見る。
  Web Analytics の一覧では「sgyk-jp.pages.dev +1」の行に数字が入る（「sgyk.jp」の行は 0 のまま）。
  sgyk.jp の Analytics（ドメイン側）はボットも含む概数。
- **`css/style.css` を変えたら、全ページ（42枚 + 404.html）の `<link href="…css/style.css?v=20261222">` の `?v=` を新しい日付にする**
  （同じ日の2回目以降は `?v=20261222-2` など）。Cloudflare がブラウザに CSS・画像を 4 時間キャッシュさせる設定
  （`cache-control: max-age=14400`）のため、変えないと前に見た人のブラウザでは「新しい HTML ＋ 古い CSS」になり、配置が崩れる。
  画像を同じ名前で差し替えた場合も最大 4 時間は古い画像が見えることがある（キャッシュを消して再読み込みすれば新しくなる）。
  防ぐには、差し替えた画像を読み込んでいる `<img src>` に `?v=日付` を付ける（例: works/club-nanae.html の club-nanae-2〜5.jpg）。
- `_redirects` は Cloudflare Pages 用の設定ファイル。`CLAUDE.md`・`.claude/`・`.gitignore` をサイトから見えなくしている（トップへ転送）。消さないこと。
- sgyk.jp の DNS は Cloudflare で管理している（ネームサーバー fay / luke.ns.cloudflare.com。ドメインの契約は VALUE-DOMAIN のまま）。
  メール（@sgyk.jp）はバリューサーバー（e6.valueserver.jp / 157.7.184.26）で動いており、Cloudflare は通らない。
  DNS を変えるときはメール用のレコード（MX → mail.sgyk.jp、mail の A、SPF・DKIM・DMARC の TXT）を必ず残し、
  メール関係のレコードは「DNS only」のままにする（Proxied にするとメールが止まる）。
