# 戦国武将 3D 絵巻の共通エンジン

武将の生涯を立体地図でたどるアプリの元になるファイル一式。
共通の仕組み・地図・武将データを分けて持ち、組み立てると **1ファイルで動く `index.html`** ができる。
公開されるのは組み立てた後のファイルだけで、外部ライブラリは使わない。

- `src/` 共通の仕組み。特定の武将の名前は書かない
  - `page.html` 画面の骨組みと見た目 / `engine.js` 地形・城・部隊・年表・操作 / `ending.js` 顔のエンディング / `prelude.js` 小道具
- `data/` 使い回すデータ
  - `map-central-japan.js` 地図（岡山あたり〜甲府・駿河） / `map-koshin.js` 地図（美濃〜江戸、越後〜遠江。信濃の盆地の標高つき） / `castles.js` 城の台帳 / `factions.js` 陣営の名前と色 / `flags.js` 旗印の図柄
- `heroes/` 武将ごとのデータ。1人1ファイル
  - `nobunaga.js` → `../nobunaga-3d-map/index.html`
  - `shingen.js` → `../shingen-3d-map/index.html`
  - `_sample-shingen.js` 書き方の見本（4場面だけ。公開しない）
- `build.mjs` 組み立てと検査

**`nobunaga-3d-map/index.html` と `shingen-3d-map/index.html` は自動で作られるので直接編集しない。** 直しても次の組み立てで消える。

## 組み立て

```
node build.mjs                    全武将
node build.mjs nobunaga           1人だけ
node build.mjs _sample-shingen    見本。preview/ に出る（Git には入らない）
node build.mjs --check            書き込まず、出力が最新か・データに誤りがないかを調べる
```

組み立てのたびに検査する。誤り（陣営名の間違い、地図の範囲外、日付や時刻の逆転、顔の数値の抜けなど）があると書き出さない。
「海の上かもしれない」は注意だけ。海岸線は概略なので、画面で確かめる。

## 新しい武将の作り方

1. `heroes/_sample-shingen.js` を `heroes/名前.js` に写し、`out`（出力先フォルダ）を決める
2. 史実を調べ、居城 `residences`、勢力圏 `domains`、章 `eras`、出来事 `events` を書く
3. 顔 `ending.keys` を2つ以上書く
4. `node build.mjs 名前` → ブラウザで全場面を見る

史実には諸説があるものが多い。日付・兵数・位置は調べた上で書き、諸説あることは `text` に残す。

### HERO の主な項目

- `sides` 本人が属した陣営。先頭が家の色。仕える家が変わった人は並べる
- `names` この名を含む部隊を本人とみなし、金の印が付いて動く。改名した人は並べる
- `born` 誕生日。年齢はここから計算
- `factions` 陣営の上書き。**主人公の家は `{c:HERO_GOLD}`** にする
- `banner` 本人の旗印 `[[年, FLAGS の名],...]`（省略可）。最初の年より前と、省略したときは家の旗
- `castles` 城。台帳をそのまま使うなら `CASTLE_BOOK`。1534年より前から始まる人は `castlesFrom(年)`（1534年時点の城主を仮にさかのぼらせるだけなので、違う城は書き直す）。足りない城は配列に足す
- `domains` `[名称, 経, 緯, 半径km, 開始年, 終了年, 同盟なら1]`。自家は40件、同盟は8件まで
- `places` 地名ラベルの追加（省略可） / `overview` 全体表示のカメラ（省略可）
- `ending.finale` `'burn'` 燃え落ちる / `'fade'` 静かに暗くなる
- `ending.last` 最後の字幕 / `poem` 縦書きの句（省略可）

### 出来事

- 必須：`date:d(年,月,日)`、`jp` 日付の表示、`title`、`type`、`place`、`loc:[経,緯]`、`text`
- `type`：life / castle / battle / siege / politics / legend / epilogue
- `cam:[経,緯,距離km,向き,仰角]`、または `camKeys:[[時刻,経,緯,距離,向き,仰角],...]`
- `dur` 秒数。時刻はすべて 0〜1（その場面の始まり〜終わり）
- `units:[u(陣営,名,兵数,経路,オプション)]`　経路は `[[時刻,経,緯],...]` か、動かないなら `[[経,緯]]`
  - オプション：`rout` 崩れる時刻、`dead` 討死の時刻、`deadName`、`hideAfter`、`ship`、`iron`、`wide` 横長、`team` 0味方/1敵、`flag` 旗印（`FLAGS` の名。`false` なら立てない）
- `route:{pts,side,t0,t1,label}` 移動の線
- `fx`：`fire`（ll,t0,t1,r）、`fence`（pts）、`levee` 土手（pts）、`guns`（pts,t0,t1）、`ring` 包囲（ll,r）、`fort`（ll,name）、`mark`（ll,name）、`flood`（ll,rx,rz,t0,t1）
- `rain:[開始,終了]`、`steps:[[時刻,字幕],...]`、`sides:[[陣営,名,兵数],...]`、`result`
- `absent:true` 本人はその場におらず居城にいる / `heroAt:[経,緯]` 本人の居場所を直接指定 / `after:true` 没後

### 旗印

本人の位置には大きな旗印、各部隊には家の旗が自動で立つ。図柄は `data/flags.js`。

- 部隊の旗は、`flag` の指定 → 部将の旗 `PERSON_FLAGS`（明智の桔梗など） → 陣営と同じ名の `FLAGS` → 無地、の順に決まる
- 旗を足すには `FLAGS` に1行書く。紋は `m:'紋の名'`、文字の旗は `t:['毘']` のように書く。新しい紋は `MOTIF` に描く関数を足す
- 縁の色は陣営の色になる。布の色は、当時の色が分からないものが多く、見分けやすさで決めている
- 本人の旗が左上の枠や説明欄に隠れそうなときは、画面が自動で少しずれる（`src/engine.js` の `updLens`）

### 顔の数値

`y` 年、`a` 年齢、`n` 見出し、`s` 一文のほかに、次を全部書く。同じ人物に見せるため、骨格の数値は大人のあいだで大きく変えない。

- 輪郭：`jaw` 顎の幅、`chin` 顎先の高さ（負で下）、`fat` 頬の丸み、`bone` 頬骨とこけ、`nk` 首の太さ、`sh` 肩幅
- 目：`er` 横幅、`eo` 開き（小さいほど切れ長）、`ey` 高さ、`ridge` 眉骨、`sock` くぼみ、`bt` 眉のつり上がり、`bk` 眉の濃さ
- 鼻・口：`ny` `nh` `nw` 鼻の位置・高さ・幅、`my` `mw` 口の位置・幅、`lip` 厚み、`mc` 口角（負でへの字）
- 髪・ひげ：`sak` 月代、`kl` 髷の長さ、`km` 茶筅の広がり、`bang` 子供の前髪、`mou` 口ひげ、`goa` 顎ひげ、`stub` 無精ひげ、`gr` 白髪
- 荒れ：`wr` しわ、`dirt` 煤、`blood` 返り血、`scar` 刀傷
- 色 `[赤,緑,青]`：`skin` 肌、`c1` 着物、`c2` 襟と縅、`b1` `b2` 背景の明暗、`key` 主な光
- 場面 0〜1：`arm` 鎧、`fire` 炎、`rain` 雨、`camp` 背後の旗と槍

出家した人物は `zen:1`（省略すると 0）で剃髪になる。
兜と眼帯はまだ作れない。必要になったら `src/ending.js` に部品を足す。

## 地図を広げるとき

`data/map-別名.js` に同じ形の `MAP` を作り、武将ファイルの先頭のコメントに `@map 別名` と書く。
`central-japan` は信長の舞台に合わせてあり、北信濃や甲斐は大まか。そちらが舞台なら `koshin` を使う（謙信・北条・勝頼・真田など）。
地図の外の城は、`shingen.js` の `inMap` のように除く。

標高の高い盆地がある地図は `highland:true` にする。次の点が変わる。
- 川を `[経,緯,標高km]` の3つ組で書く。谷底と盆地の高さは、川・海岸・湖の標高から自動で決まる
- `RANGES` と `HILLS`、`PLAINS` の高さは「谷底から」の値になる（`'cone'` の単独峰だけは標高）
- `snow` 雪線を上げる量km。`dryEdge` 陸地の線のうち、海岸ではなく地図の外で閉じただけの範囲

`grid` は `4で割り切れる数＋1` にし、範囲を広げたら1マス約0.4kmを目安に増やす（重くなるので実機で確かめる）。

## 共通の仕組みを直したとき

全武将に影響する。`node build.mjs` のあと、**既存の武将も開いて確かめてから**コミットする。
