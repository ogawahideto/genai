# 都道府県つみ

47都道府県の実際の形を、物理演算で台の上に積み上げていくバランスゲーム。
台から1つでも落ちたらゲームオーバー、47個ぜんぶ積めばクリア。

`index.html` をブラウザで開くだけで遊べます（ビルド不要）。

## 操作

| 操作 | タッチ／マウス | キーボード |
|---|---|---|
| 左右に動かす | 画面をドラッグ | ← → |
| 回転（15°ずつ） | ↺ ↻ ボタン | ↑ または R |
| 落とす | 「落とす」ボタン／ダブルクリック | スペース または ↓ |

## ファイル構成

```
todofuken-tsumi/
  index.html                 ゲーム本体（HTML・CSS・JS・形データをすべて含む1ファイル）
  README.md
  tools/                     開発用。ゲームを動かすだけなら不要
    package.json
    build-prefectures.mjs    形データを生成して index.html の PREFS ブロックを書き換える
    test-physics.mjs         物理バランスの回帰テスト（ヘッドレス Chromium）
```

外部から読み込むのは物理エンジン [planck.js](https://github.com/piqnt/planck.js) 1.4.2（jsDelivr CDN）と Google Fonts だけです。

## index.html の中身

- **形データ** `PREFS` — `/* PREFS:BEGIN */` 〜 `/* PREFS:END */` の間。生成物なので手で編集しない
  - `poly`: 描画用の輪郭（重心が原点、単位 px）
  - `parts`: 物理判定用の凸多角形（各8頂点以下。planck.js の上限は12）
  - `ja` / `en` / `r`（地方。色分けに使う）
- **チューニング定数**（スクリプト冒頭）

  | 定数 | 値 | 意味 |
  |---|---|---|
  | `GRAVITY` | 12 | 重力 (m/s²) |
  | `BASE_W` | 260 | 台の幅 (px) |
  | `FRICTION` | 1.1 | 都道府県どうしの摩擦 |
  | `MAX_FALL` | 7 | 落下速度の上限 (m/s) |
  | `MAX_UP` | 1.2 | 上向き速度の上限 (m/s)。跳ね上がり防止 |
  | `SPAWN_GAP` | 16 | 塔のてっぺんから何 px 上で落とすか |

  ボディごとの `linearDamping: 0.6` / `angularDamping: 4` は `makeBody()` にあります。
- **状態遷移** `state`: `title` → `aim`（狙い中）→ `falling`（落下・静止待ち）→ `pause` → 次の `aim` … → `over`
  - 全ボディが静止して20フレーム続いたら確定（`settledTop` / `settledCount` を更新）
  - どれかが `BASE_Y + 120` より下に行ったらゲームオーバー
- 物理は 1/60 秒ごとに 1/120 秒 × 2 サブステップ（`physics()`）

## 開発用ツール

```bash
cd tools
npm install
npx playwright install chromium   # 初回のみ

npm run build-data   # 形データを作り直して index.html に書き込む
npm test             # 物理バランスの回帰テスト
```

`npm test` は、47都道府県 × 角度・位置8通りを1個ずつ台に落とす「単体落下テスト」と、
自動で積み続けるボットを20ゲーム走らせる「自動積みテスト」を行います。
勝手に落ちる・8px 以上跳ね上がる、のどちらかが起きたら FAIL です。
物理まわりの定数を変えたら必ず実行してください。

2026-11-29 時点の結果：

```
単体落下テスト: 376/376 OK 平均すべり 30.4px
自動積みテスト: 平均 3.6個 / 中央値 3個 / 最高 8個 跳ね上がり 0/92回
PASS
```

自動積みの個数は「塔の重心を狙って落とすだけ」の単純なボットの成績で、難しさの目安です。

## クレジット

地図データ: [svg-maps/japan](https://github.com/VictorCazanave/svg-maps)（CC BY 4.0）を簡略化して使用
