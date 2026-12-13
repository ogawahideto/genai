# useless-proofs

日本の諺を Lean 4 で厳密に形式化するプロジェクト。

主要な結論は **「日本の諺体系は無矛盾でない」** こと。諺は互いに正反対のことを
主張しているので、全部を公理として採用すると爆発律により任意の命題が導出できる。

公理が馬鹿げているだけで、証明そのものは本物です。`sorry` は一つも使っていません。

## 環境

- Lean 4.36.0 (`lean-toolchain` に固定)
- mathlib 不要 — Lean core のみで完結

```bash
lake build
```

## 収録定理

### [UselessProofs/Kotowaza.lean](UselessProofs/Kotowaza.lean)

| 定理 | 諺 | 内容 |
| --- | --- | --- |
| `kotowaza_bakuhatsu` | 二度あることは三度ある × 三度目の正直 | 二度失敗した人間からは任意の命題が導ける。`1 = 2` も出る |
| `uso_kara_deta_makoto` | 嘘から出たまこと | 爆発律 (ex falso quodlibet) の日本語表現 |
| `ochinai_mono_wa_saru_de_nai` | 猿も木から落ちる | 対偶: 一度も木から落ちない者は猿ではない |
| `kaeru_no_ko_wa_kaeru` | 蛙の子は蛙 | 公理ではなく定理として証明できる |
| `tobi_ga_taka_wo_umu` | 鳶が鷹を生む | 上と同時に成り立つ。諺体系が救われる稀な例 |
| `eien_ni_kaeru` | 蛙の子は蛙（帰納） | 百万代後の子孫も蛙である |
| `shouhai_wa_kubetsu_dekinai` | 負けるが勝ち | 商集合が一点に潰れ、勝敗の概念が消滅する |
| `tamashii_hirei` | 一寸の虫にも五分の魂 | 魂は体長の 5 倍（分）。一億寸の虫には五億分の魂 |
| `chiri_mo_tsumoreba` | 塵も積もれば山となる | これは諺が正しい。必要な粒数も取り出せる |

### [UselessProofs/Basic.lean](UselessProofs/Basic.lean)

| 定理 | 内容 |
| --- | --- |
| `baka_yarou` | 「明日やろう」と思った人は、以後いかなる日にも実行しない |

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

実行結果:

```
'kotowaza_bakuhatsu' depends on axioms: [nido_aru_koto_wa_sando_aru, sandome_no_shoujiki]
'uso_kara_deta_makoto' does not depend on any axioms
'ochinai_mono_wa_saru_de_nai' depends on axioms: [saru_mo_ki_kara_ochiru]
'kaeru_no_ko_wa_kaeru' does not depend on any axioms
'tobi_ga_taka_wo_umu' does not depend on any axioms
'eien_ni_kaeru' does not depend on any axioms
'shouhai_wa_kubetsu_dekinai' depends on axioms: [Quot.sound]
'tamashii_hirei' depends on axioms: [propext, Quot.sound]
'chiri_mo_tsumoreba' depends on axioms: [propext, Quot.sound]
'baka_yarou' depends on axioms: [Ashita, Yaru, ashita_yarou]
```

監査から分かったこと: **「嘘から出たまこと」「蛙の子は蛙」「鳶が鷹を生む」は
公理ゼロで成り立つ**。つまり日本の諺のうちこの 3 つは、何も仮定せずに
無条件で正しい。一方「負けるが勝ち」は Lean 自身の公理 `Quot.sound` を
借りないと主張できない。
