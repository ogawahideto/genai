/-
  コンパイルが通らないことを、テストとして固定する。

  `#guard_msgs` は直後の宣言が出すメッセージを docstring と照合する。
  期待通りのエラーが出れば成功、出なければ（あるいは別のエラーになれば）
  ビルドが失敗する。つまり以下は「このコードは書けない」ことの回帰テスト。

  諺の面白い部分は証明が通ることではなく、通らないことにある。
-/
import UselessProofs.Kotowaza
import UselessProofs.Riron
import UselessProofs.Mukashibanashi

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

/-! ## ステーキを飲み物にすることはできない

  飲み物の型は「噛む回数がゼロ」の証明を第 2 フィールドに要求する。
  ステーキは 32 回噛むので、`rfl` が通らない。
  「よく噛んで食べなさい」は、型検査である。
-/

/--
error: Application type mismatch: The argument
  rfl
has type
  ?m.2 = ?m.2
but is expected to have type
  kamu Ryouri.steak = 0
in the application
  { mono := Ryouri.steak, kamanai := ⋯ }
-/
#guard_msgs in
def steak_wa_nomimono : Nomimono := ⟨.steak, rfl⟩

/-! ## 「あと 5 分」には停止性の証明が無い

  `partial` を外すと、Lean は停止することの証明を要求する。
  要求された証明義務が最終行に出ている。曰く `t + 5 < t` を示せ。
  5 分後が今より早いことを証明しろ、という意味である。できない。
-/

/--
error: fail to show termination for
  ato_go_fun_partial_nashi
with errors
failed to infer structural recursion:
Cannot use parameter t:
  failed to eliminate recursive application
    ato_go_fun_partial_nashi (t + 5)


failed to prove termination, possible solutions:
  - Use `have`-expressions to prove the remaining goals
  - Use `termination_by` to specify a different well-founded relation
  - Use `decreasing_by` to specify your own tactic for discharging this kind of goal
t : Nat
⊢ t + 5 < t
-/
#guard_msgs in
def ato_go_fun_partial_nashi (t : Nat) : Nat := ato_go_fun_partial_nashi (t + 5)

/-! ## 四匹目の家来は雇えない

  家来にする場面には「きびだんごが一つ以上残っていること」という前提条件が
  付いている。語り終えた時点でだんごは尽きているので、四匹目を雇う場面は
  そもそも構成できない。不変条件「家来の人数 + 残りだんご = 3」を、
  型の側から言い直したものである。Lean は前提条件が偽であることまで計算する。
-/

/--
error: Tactic `decide` proved that the proposition
  1 ≤ owari.dango
is false
-/
#guard_msgs in
theorem yonhiki_me_no_kerai :
    Susumu false owari { owari with dango := owari.dango - 1, kerai := Tojo.inu :: owari.kerai } :=
  Susumu.kerai_ni_suru owari .inu rfl (by decide)
