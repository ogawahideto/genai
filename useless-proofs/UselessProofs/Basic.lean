/-
  動作確認用: 「明日やろうは馬鹿野郎」定理
  環境が本物の証明をコンパイルできることを確かめるためのスモークテスト。
-/

/-- `n` 日目に実行する -/
axiom Yaru : Nat → Prop
/-- `n` 日目に「明日やろう」と思う -/
axiom Ashita : Nat → Prop

/-- 公理: 「明日やろう」と思った日は実行せず、翌日もまた「明日やろう」と思う。 -/
axiom ashita_yarou (n : Nat) : Ashita n → ¬ Yaru n ∧ Ashita (n + 1)

/-- 「明日やろう」と思ってしまった人は、以後いかなる日にも実行しない。 -/
theorem baka_yarou (h : Ashita 0) : ∀ n, ¬ Yaru n := by
  have key : ∀ n, Ashita n := by
    intro n
    induction n with
    | zero      => exact h
    | succ k ih => exact (ashita_yarou k ih).2
  intro n
  exact (ashita_yarou n (key n)).1

/-- 系: 夏休みの宿題は 8 月 31 日にも終わらない。 -/
example (h : Ashita 0) : ¬ Yaru 31 := baka_yarou h 31
