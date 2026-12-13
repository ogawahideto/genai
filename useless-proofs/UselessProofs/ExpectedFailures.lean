/-
  コンパイルが通らないことを、テストとして固定する。

  `#guard_msgs` は直後の宣言が出すメッセージを docstring と照合する。
  期待通りのエラーが出れば成功、出なければ（あるいは別のエラーになれば）
  ビルドが失敗する。つまり以下は「このコードは書けない」ことの回帰テスト。

  諺の面白い部分は証明が通ることではなく、通らないことにある。
-/
import UselessProofs.Kotowaza

/-! ## 瓢箪を開けずに中身を取り出すことはできない

  瓢箪の中身の型は隠されているので、`Hyoutan` を受け取って `Koma` を返す
  関数は書けない。エラーメッセージがそのまま諺の説明になっている。
  曰く「`h.mono` は `h.nakami` 型であって `Koma` 型ではない」。
-/

/--
error: Type mismatch
  h.mono
has type
  h.nakami
but is expected to have type
  Koma
-/
#guard_msgs in
def nakami_wo_koma_toshite_toridasu (h : Hyoutan) : Koma := h.mono

/-! ## 鷹が鳶を生むことはない

  「鳶が鷹を生む」の逆は成り立たない。`decide` が明確に否定する。
  諺は一方通行である。
-/

/--
error: Tactic `decide` proved that the proposition
  ko Ikimono.taka = Ikimono.tobi
is false
-/
#guard_msgs in
example : ko .taka = .tobi := by decide
