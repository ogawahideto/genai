# useless-proofs

日本の諺を Lean 4 で厳密に形式化するプロジェクト。

**公開ページ: https://ogawahideto.github.io/genai/useless-proofs/**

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

### [UselessProofs/ExpectedFailures.lean](UselessProofs/ExpectedFailures.lean)

諺の面白い部分は、証明が通ることではなく**通らないこと**にある。`#guard_msgs` で
「このコードは書けない」ことを回帰テストとして固定している。期待したエラーが
出なければビルドが失敗する。

| 書けないコード | 諺 | 出るエラー |
| --- | --- | --- |
| `(h : Hyoutan) → Koma` | 瓢箪から駒 | `h.mono has type h.nakami but is expected to have type Koma` |
| `ko .taka = .tobi` | 鷹が鳶を生む | `Tactic decide proved that the proposition ... is false` |

### [UselessProofs/Basic.lean](UselessProofs/Basic.lean)

| 定理 | 内容 |
| --- | --- |
| `baka_yarou` | 「明日やろう」と思った人は、以後いかなる日にも実行しない |

## GitHub Pages

[index.html](index.html) は手書きではなく、[index.template.html](index.template.html) に
各 `.lean` ファイルの中身を `make-standalone.py` が機械的に注入して生成している。
**ページに表示されるコードと、実際にコンパイルされるコードが食い違うことは原理的にない。**

```bash
python make-standalone.py   # dist/ と index.html をまとめて再生成
```

ページ内のダウンロードボタンと ZIP 生成は、外部ライブラリを使わず素の JavaScript で
実装している（無圧縮 ZIP・CRC32 計算込み）。生成された ZIP は Python の `zipfile` で
展開を検証済み。

## ダウンロード用の単体ファイル

`dist/` には、プロジェクトなしで `lean` 一発にかけられる版を置いてある。

```bash
python make-standalone.py        # dist/ を再生成
lean dist/kotowaza-all-in-one.lean
```

| ファイル | 内容 |
| --- | --- |
| `dist/kotowaza-all-in-one.lean` | 全定理 + 公理監査。これ 1 ファイルで完結する |
| `dist/kotowaza-axioms.lean` | 諺を公理として書き下したものだけ |
| `dist/audit.txt` | 公理監査の実行結果 |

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
'taka_no_ko_wa_taka' does not depend on any axioms
'eien_ni_kaeru' does not depend on any axioms
'tobi_no_shison_wa_taka' does not depend on any axioms
'tobi_no_kakei_ni_tobi_wa_inai' does not depend on any axioms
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
'baka_yarou' depends on axioms: [Ashita, Yaru, ashita_yarou]
```

監査から見えてきた法則: **公理を必要としない諺は無矛盾で、公理を要求する諺が
矛盾を持ち込む。** 鳶・鷹・蛙・瓢箪・石・嘘つきの一族はすべて公理ゼロで成立して
おり、何も仮定せずに無条件で正しい。一方、体系を爆発させる 2 つの矛盾ペアは
どちらも公理として置くほかなく、置いた瞬間に任意の命題が導ける。

爆発ペアは現在 2 組:

1. 「二度あることは三度ある」× 「三度目の正直」 — 二度失敗すると爆発
2. 「君子危うきに近寄らず」× 「虎穴に入らずんば虎子を得ず」 — 成功した君子を認めると爆発
