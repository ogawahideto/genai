# useless-proofs

日本の諺と、世に流布するくだらない理論を Lean 4 で厳密に形式化するプロジェクト。

**公開ページ: https://ogawahideto.github.io/genai/useless-proofs/**

第一部の結論は **「日本の諺体系は無矛盾でない」** こと。諺は互いに正反対のことを
主張しているので、全部を公理として採用すると爆発律により任意の命題が導出できる。

第二部で扱うのは、諺ではなく今まさに誰かが言い張っている理屈。こちらは様子が違い、
形式化しても矛盾しないものが多い。代わりに **言い張っている本人が困る定理** が出てくる。
ドーナツがカロリーゼロなら人体もカロリーゼロであり、後出しじゃんけんの必勝法を証明すると
じゃんけんという遊びが消滅し、「お前ん中ではな」を認めると真理という概念が無内容になる。

公理が馬鹿げているだけで、証明そのものは本物です。`sorry` は一つも使っていません。

## 環境

- Lean 4.36.0 (`lean-toolchain` に固定)
- mathlib 不要 — Lean core のみで完結

```bash
lake build
```

## 第一部: 日本の諺

### [UselessProofs/Kotowaza.lean](UselessProofs/Kotowaza.lean)

| 定理 | 諺 | 内容 |
| --- | --- | --- |
| `kotowaza_bakuhatsu` | 二度あることは三度ある × 三度目の正直 | 二度失敗した人間からは任意の命題が導ける。`1 = 2` も出る |
| `uso_kara_deta_makoto` | 嘘から出たまこと | 爆発律 (ex falso quodlibet) の日本語表現 |
| `ochinai_mono_wa_saru_de_nai` | 猿も木から落ちる | 対偶: 一度も木から落ちない者は猿ではない |
| `kaeru_no_ko_wa_kaeru` | 蛙の子は蛙 | 公理ではなく定理として証明できる |
| `eien_ni_kaeru` | 蛙の子は蛙（帰納） | 百万代後の子孫も蛙である |
| `tobi_ga_taka_wo_umu` | 鳶が鷹を生む | 上と同時に成り立つ。諺体系が救われる稀な例 |
| `taka_no_ko_wa_taka` | 鷹の子は鷹 | 例外は一代限り。**例外は遺伝しない** |
| `tobi_no_shison_wa_taka` | 鳶が鷹を生む（帰納） | 鳶鷹不可逆定理。子孫は一代目以降すべて鷹 |
| `tobi_no_kakei_ni_tobi_wa_inai` | 同上 | 鳶絶滅定理。鳶の家系に二代目以降の鳶はいない |
| `shouhai_wa_kubetsu_dekinai` | 負けるが勝ち | 商集合が一点に潰れ、勝敗の概念が消滅する |
| `tamashii_hirei` | 一寸の虫にも五分の魂 | 魂は体長の 5 倍（分）。一億寸の虫には五億分の魂 |
| `chiri_mo_tsumoreba` | 塵も積もれば山となる | これは諺が正しい。必要な粒数も取り出せる |
| `hyoutan_kara_koma` | 瓢箪から駒 | 中身の型を隠した存在型。駒入り瓢箪は実在する |
| `oni_ga_deru_ka_ja_ga_deru_ka` | 鬼が出るか蛇が出るか | 外側の型だけでは中身を知れない（情報隠蔽） |
| `kara_hyoutan_wa_te_ni_hairanai` | 瓢箪から駒（成立条件） | 空の瓢箪からは何でも出る。ただしその瓢箪は存在しない |
| `usotsuki_wa_shikei_no_hajimari` | 嘘つきは泥棒の始まり | 推移閉包で死刑まで到達する |
| `tsuzuku_trans` | 同上 | 「始まり」の諺はいくらでも連結できる |
| `ishi_wa_ishi` | 石の上にも三年 | 石不変定理。何年座っても石は石 |
| `satori_wa_hirakenai` | 同上 | 悟り不可能定理。三年という数字に特別な意味はない |
| `eta_kunshi_wa_inai` | 君子危うきに近寄らず × 虎穴に入らずんば虎子を得ず | 君子不在定理。成果を上げた立派な人物はいない |
| `kotowaza_bakuhatsu_2` | 同上 | 第二の爆発。成功した君子を一人認めると `1 = 2` |

## 第二部: くだらない理論

### [UselessProofs/Riron.lean](UselessProofs/Riron.lean)

| 定理 | 理論 | 内容 |
| --- | --- | --- |
| `donut_wa_zero` | ドーナツはカロリーゼロ | 穴が開いているのでカロリーが抜ける、を公理化 |
| `ningen_wa_zero` | 同上 | **人体もカロリーゼロ**。人間は位相的にドーナツと同じ種数 1 の曲面 |
| `futoru_no_wa_daifuku_dake` | 同上 | この理論でカロリーを持てるのは大福だけ。太っている人は大福である |
| `nomimono_wa_kamanai` | カレーは飲み物 | 「噛む回数ゼロ」の証明を要求する依存型として飲み物を定義 |
| `kamu_mono_wa_nomimono_de_nai` | 同上 | 噛む料理を中身に持つ飲み物は存在しない。「よく噛んで」は型検査 |
| `atodashi_hissho` | 後出しじゃんけんは必勝 | 全 3 ケースを総当たりで確認。必勝は本当 |
| `aiko_wa_okoranai` | 同上 | 戦略が不動点を持たないので、あいこが消滅する |
| `shoubu_ni_natte_inai` | 同上 | 勝率 100%・あいこ 0%。じゃんけんという遊びが消える |
| `chocolate_wa_yasai` | チョコレートは野菜 | 型クラスのインスタンス解決で原料をたどる |
| `kanzen_yasai_shoku` | 同上 | 人間はカカオ・麦・芋しか登録していない。残りは Lean が導出する |
| `snooze_wa_okurasu` | あと 5 分で起きる | 起床時刻は回数に比例してきっちり遅れる |
| `ikura_demo_okureru` | 同上 | どんな時刻よりも遅く起きられることを構成的に証明 |
| `ryouhou_tadashii` | お前ん中ではな | 矛盾する 2 つの主張が、それぞれの中で同時に成り立つ |
| `shinri_wa_muimi` | 同上 | `Shinri 人 P ↔ True`。反論は不可能になるが、主張も不可能になる |
| `taikan_wa_taishou_de_nai` | 帰り道は短い | 体感距離は対称律を満たさない |
| `taikan_wa_sankaku_wo_mitasanai` | 同上 | 三角不等式も満たさない。コンビニに寄ると目的地が近くなる |
| `hidari_wa_modoranai` | 洗濯機は靴下を片方食べる | 左足用の逆像は空。探しても原理的に見つからない |
| `sentakuki_wa_tansha_de_nai` | 同上 | 単射でない以上、情報は必ず失われる |
| `nido_to_fuenai` | 同上 | 在庫は 10 回で尽き、それ以降は何回洗っても増えない |
| `honki_wo_dasu_hi_wa_konai` | 明日から本気出す | 本気を出す日は存在しない。一万日後にも出ない |

## 書けないコード

### [UselessProofs/ExpectedFailures.lean](UselessProofs/ExpectedFailures.lean)

この題材の面白い部分は、証明が通ることではなく**通らないこと**にある。`#guard_msgs` で
「このコードは書けない」ことを回帰テストとして固定している。期待したエラーが
出なければビルドが失敗する。

| 書けないコード | 題材 | 出るエラー |
| --- | --- | --- |
| `(h : Hyoutan) → Koma` | 瓢箪から駒 | `h.mono has type h.nakami but is expected to have type Koma` |
| `ko .taka = .tobi` | 鷹が鳶を生む | `Tactic decide proved that the proposition ... is false` |
| `⟨.steak, rfl⟩ : Nomimono` | カレーは飲み物 | `rfl has type ?m = ?m but is expected to have type kamu Ryouri.steak = 0` |
| `partial` なしの「あと 5 分」 | 布団スヌーズ | `fail to show termination` ／ 証明義務は `⊢ t + 5 < t` |

最後の一つが白眉で、Lean は「5 分後が今より早いこと」の証明を要求してくる。
できないので、布団は部分関数（`partial def`）として扱うほかない。

## GitHub Pages

[index.html](index.html) は手書きではなく、[index.template.html](index.template.html) に
各 `.lean` ファイルの中身を `make-standalone.py` が機械的に注入して生成している。
**ページに表示されるコードと、実際にコンパイルされるコードが食い違うことは原理的にない。**

```bash
python make-standalone.py   # dist/ と index.html をまとめて再生成
```

ページ内のダウンロードボタンと ZIP 生成は、外部ライブラリを使わず素の JavaScript で
実装している（無圧縮 ZIP・CRC32 計算込み）。生成された ZIP は Python の `zipfile` で
展開を検証済み。諺と理論それぞれに連動したインタラクティブ要素が 16 個あり、
すべて実在の定理と 1 対 1 で対応している。

## ダウンロード用の単体ファイル

`dist/` には、プロジェクトなしで `lean` 一発にかけられる版を置いてある。

```bash
python make-standalone.py        # dist/ を再生成
lean dist/useless-proofs-all-in-one.lean
```

| ファイル | 内容 |
| --- | --- |
| `dist/useless-proofs-all-in-one.lean` | 全定理 + 公理監査。これ 1 ファイルで完結する |
| `dist/useless-proofs-axioms.lean` | 諺と理論を公理として書き下したものだけ |
| `dist/audit.txt` | 公理監査の実行結果 |

公理だけを切り出すと `axiom calorie : Tabemono → Nat` のように自前の型を参照して
単体でコンパイルできなくなるため、`make-standalone.py` は参照先を推移的にたどって
必要な宣言だけを一緒に持ってくる。`dist/useless-proofs-axioms.lean` もそれ単体で
`lean` を通る。

## 言い訳監査システム

各定理が依存している公理を一覧表示します。

```bash
lake env lean UselessProofs/Audit.lean
```

読み方:

- `sorryAx` が出た → その定理は嘘。証明していない
- 自作の公理が出た → 証明は本物だが、前提が馬鹿
- 何も出ない → 前提なしで本当に成り立つ。言い逃れ不可
- `propext` / `Quot.sound` → Lean 自身の組み込み公理。これは正当

実行結果（全 52 件、`sorryAx` は 0 件）:

```
'kotowaza_bakuhatsu' depends on axioms: [nido_aru_koto_wa_sando_aru, sandome_no_shoujiki]
'uso_kara_deta_makoto' does not depend on any axioms
'ochinai_mono_wa_saru_de_nai' depends on axioms: [saru_mo_ki_kara_ochiru]
'kaeru_no_ko_wa_kaeru' does not depend on any axioms
'tobi_ga_taka_wo_umu' does not depend on any axioms
'taka_no_ko_wa_taka' does not depend on any axioms
'eien_ni_kaeru' does not depend on any axioms
'tobi_no_shison_wa_taka' does not depend on any axioms
'tobi_no_kakei_ni_tobi_wa_inai' does not depend on any axioms
'make_eq_kachi' depends on axioms: [Quot.sound]
'shouhai_wa_kubetsu_dekinai' depends on axioms: [Quot.sound]
'tamashii_hirei' depends on axioms: [propext, Quot.sound]
'chiri_mo_tsumoreba' depends on axioms: [propext, Quot.sound]
'hyoutan_kara_koma' does not depend on any axioms
'oni_ga_deru_ka_ja_ga_deru_ka' does not depend on any axioms
'kara_hyoutan_kara_nandemo' does not depend on any axioms
'kara_hyoutan_wa_te_ni_hairanai' does not depend on any axioms
'usotsuki_wa_shikei_no_hajimari' does not depend on any axioms
'tsuzuku_trans' does not depend on any axioms
'suwatte_mo_kawaranai' does not depend on any axioms
'ishi_wa_ishi' does not depend on any axioms
'satori_wa_hirakenai' does not depend on any axioms
'eta_kunshi_wa_inai' depends on axioms: [koketsu_ni_irazunba_koji_wo_ezu, kunshi_ayauki_ni_chikayorazu]
'kotowaza_bakuhatsu_2' depends on axioms: [koketsu_ni_irazunba_koji_wo_ezu, kunshi_ayauki_ni_chikayorazu]
'donut_wa_zero' depends on axioms: [ana_kara_nukeru, calorie]
'ana_aki_wa_mina_zero' depends on axioms: [ana_kara_nukeru, calorie]
'ningen_wa_zero' depends on axioms: [ana_kara_nukeru, calorie]
'ana_ga_nai_no_wa_daifuku_dake' does not depend on any axioms
'futoru_no_wa_daifuku_dake' depends on axioms: [ana_kara_nukeru, calorie]
'nomimono_wa_kamanai' does not depend on any axioms
'kamu_mono_wa_nomimono_de_nai' does not depend on any axioms
'steak_wa_nomimono_de_nai' does not depend on any axioms
'atodashi_hissho' depends on axioms: [propext]
'aiko_wa_okoranai' does not depend on any axioms
'sakidashi_ni_hissho_wa_nai' depends on axioms: [propext]
'shoubu_ni_natte_inai' depends on axioms: [propext]
'chocolate_wa_yasai' does not depend on any axioms
'kanzen_yasai_shoku' does not depend on any axioms
'snooze_wa_okurasu' depends on axioms: [propext, Quot.sound]
'ikura_demo_okureru' depends on axioms: [propext, Quot.sound]
'ryouhou_tadashii' depends on axioms: [omae_n_naka_de_wa]
'hanron_fukanou' depends on axioms: [omae_n_naka_de_wa]
'shinri_wa_muimi' depends on axioms: [omae_n_naka_de_wa]
'kaerimichi_wa_mijikai' depends on axioms: [propext]
'taikan_wa_taishou_de_nai' depends on axioms: [propext]
'taikan_wa_sankaku_wo_mitasanai' depends on axioms: [propext]
'taikan_wa_kyori_de_nai' depends on axioms: [propext]
'hidari_wa_modoranai' does not depend on any axioms
'sentakuki_wa_tansha_de_nai' does not depend on any axioms
'juukkai_de_zero' does not depend on any axioms
'nido_to_fuenai' depends on axioms: [propext, Quot.sound]
'honki_wo_dasu_hi_wa_konai' depends on axioms: [Ashita, Yaru, ashita_kara_honki]
```

監査から見えてきた法則: **公理を必要としない命題は無矛盾で、公理を要求する命題が
矛盾や無内容を持ち込む。** 鳶・鷹・蛙・瓢箪・石・嘘つき・じゃんけん・靴下・野菜の
一族はすべて公理ゼロで成立しており、何も仮定せずに無条件で正しい。一方、体系を
壊すものはどれも公理として置くほかなく、置いた瞬間に被害が出る。馬鹿げた結論の
出どころは、いつも人間が足した前提のほうである。

爆発ペアは現在 2 組:

1. 「二度あることは三度ある」× 「三度目の正直」 — 二度失敗すると爆発
2. 「君子危うきに近寄らず」× 「虎穴に入らずんば虎子を得ず」 — 成功した君子を認めると爆発

爆発はしないが体系を無内容にするものが 1 件:

- 「お前ん中ではな」 — 真理を人ごとに相対化すると `Shinri 人 P ↔ True` が証明でき、
  相対化された真理は何の情報も持たなくなる
