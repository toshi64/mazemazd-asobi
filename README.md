# まぜまぜ遊び

2・3・4歳児のための無料知育アプリ。GitHub Pagesで公開しています（`main` に push すると数分で反映）。

https://toshi64.github.io/mazemazd-asobi/

## あそびかた

ざいりょうをタップして入れる → 画面をなぞる・たたくと混ざる → ふたを開けて、おきゃくさんに食べさせる。
入れたものと組み合わせで、食べた子が変身する。操作はぜんぶタップだけで、失敗はなく、へんな料理ほど面白い。

- おなべはくすぐると怒る・逃げる・こぼれる。3秒に8回連打すると爆発する

## ファイル

ビルドは不要。書きかえて push するだけ。ゲームはゲームごとのフォルダに分けてあり、フォルダの中だけで閉じています。

| 場所 | 中身 |
|---|---|
| `menu/index.html` | ゲームの入口。CSS と JS を読む `<link>` と `<script>` を並べるだけ |
| `menu/menu.js` `menu/menu.css` | ゲームを選ぶ画面、画面の切り替え、`menu/#count` のような直行、左上のおうちのボタンで戻る |
| `games/<id>/` | ゲーム1つ分。`<id>.js` に画面（HTML）と遊びと選択画面のカードに出す名前・絵、`<id>.css` に見た目（カードの絵の動きも） |
| `shared/` | 2つ以上のゲームで使うものだけ |

`games/` の中は次の8つです。

| id | ゲーム |
|---|---|
| `maze` | お料理まぜまぜ |
| `count` | かぞえてあそぼう |
| `find` | すうじさがし |
| `seek` | さがしてあそぼう |
| `memory` | かーどあわせ |
| `kana` | おさかな あいうえお |
| `dance` | とんとん ダンス |
| `sand` | すなば たからさがし |

`shared/` の中身です。

| ファイル | 中身 |
|---|---|
| `asobi.js` | いまの画面と音の on/off（`window.__asobi`）と、ゲームの登録（`window.Asobi`）。最初に読む |
| `orientation.js` | 端末を横にしても縦向きのまま見せる |
| `guard.js` | 長押しのメニュー、スワイプ、ピンチ、端スワイプの「戻る」を止める |
| `base.css` | 色の変数と、全部の画面に共通の指定 |
| `parts.css` | お料理のほかのゲームで使う丸いボタン、お祝いの画面、星の動き |

読む向きは `menu/` → `games/` → `shared/` の一方通行です。ゲームはほかのゲームの中身を読みません。選択画面はゲームを名前で知らず、登録されたものからカードを作ります。

### ゲームの消しかた・足しかた

消すときは次の2つだけです。

1. `games/<id>/` のフォルダを消す
2. `menu/index.html` から、そのゲームの `<link rel="stylesheet">` と `<script src>` の2行を消す

選択画面のカードは残ったゲームから作られます。`menu/#<id>` で開いても選択画面が出ます。紹介ページ（`index.html` と `about/`）にはゲームへのリンクと説明があるので、そちらは手で直します。

足すときは `games/<id>/` に `<id>.js` と `<id>.css` を作り、`menu/index.html` に2行を足します。`<id>.js` は画面を `window.Asobi.mount(...)` で置き、`window.Asobi.register({ id, name, card, note, ... })` で自分を登録します。登録で渡せるものは `shared/asobi.js` に書いてあります。カードは `<script>` の順に並び、左右の矢印で 1 つずつ送ります。カードの絵（`card`）は `viewBox="0 0 300 360"` の SVG で、動きはそのゲームの CSS に書きます。

### アプリ版との関係

アプリ版は `menu/index.html` が読む CSS と JS をその中に埋めて、1枚の HTML にしてから使います。なので次を守ります。

- CSS と JS は `menu/index.html` の `<link rel="stylesheet">` と `<script src>` で、相対パスで読む
- ES モジュール（`type="module"` や `import`）と、`fetch` で手元のファイルを読むことは使わない
- 絵は SVG か data URI で、ファイルの中に書く

## ページの構成

トップは大人むけの紹介ページで、ゲームは `menu/` にあります。ゲーム側から紹介ページへのリンクはありません。

| ページ | 中身 |
|---|---|
| `index.html` | サイトの紹介と8つの遊び |
| `about/ryouri/` `kazoe/` `suuji/` `sagashi/` `card/` `aiueo/` `dance/` `sunaba/` | ゲームごとのくわしい説明。ゲームの中身を変えたらここも直す |
| `menu/` | ゲームの選択画面と8つのゲーム。`menu/#count` のように開くと、そのゲームが直接始まる（`maze` `count` `find` `seek` `memory` `kana` `dance` `sand`） |
| `about/bunsu/index.html` | 記事「3分の1をピザで思い浮かべられる子」 |
| `about/nakama/index.html` | 記事「きゅうりとなすは何の仲間？」 |
| `about/index.html` | トップへの転送だけ（前の紹介ページのURL） |

ホーム画面のアイコンからトップを開いたときは `menu/` に進みます。前のトップがゲームだったので、追加済みのアイコンからも今まで通り遊べるようにするためです。

`about/ogp-*.png` はSNSで共有したときに出る画像です。ページを増やしたら `sitemap.xml` にも足してください。文章の書き方は `CLAUDE.md` にあります。

## 確かめかた

```
npm test                    # 選択画面（カードの送り、ゲームを消したとき）、紹介ページからの直行、8つのゲームの連打（それぞれ12秒）
node test/menu.mjs 30       # 連打の秒数を変える
```

Playwright が必要です（`npm i --no-save playwright` と `npx playwright install chromium`）。
