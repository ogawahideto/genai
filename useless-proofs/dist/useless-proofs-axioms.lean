/-
  日本の諺とくだらない理論を、公理として書き下したもの。

  この公理系は無矛盾ではない。「二度あることは三度ある」と
  「三度目の正直」が同じ 3 回目について正反対を主張するため、
  両方を認めると爆発律により任意の命題が証明できる。
  証明は useless-proofs-all-in-one.lean を参照。
-/

/-- `n` 回目にも同じ失敗が起きる。 -/
opaque Shippai : Nat → Prop

/-- 諺「二度あることは三度ある」。2 回起きたなら 3 回目も起きる。 -/
axiom nido_aru_koto_wa_sando_aru : Shippai 1 → Shippai 2 → Shippai 3

/-- 諺「三度目の正直」。2 回失敗したなら 3 回目は失敗しない。 -/
axiom sandome_no_shoujiki : Shippai 1 → Shippai 2 → ¬ Shippai 3

opaque Saru   : String → Prop

opaque Ochiru : String → Prop

/-- 諺「猿も木から落ちる」。 -/
axiom saru_mo_ki_kara_ochiru (x : String) : Saru x → Ochiru x

opaque Kunshi : String → Prop   -- 君子である

opaque Hairu  : String → Prop   -- 虎穴に入る

opaque Eru    : String → Prop   -- 虎子を得る

/-- 諺「君子危うきに近寄らず」。君子は虎穴に入らない。 -/
axiom kunshi_ayauki_ni_chikayorazu (x : String) : Kunshi x → ¬ Hairu x

/-- 諺「虎穴に入らずんば虎子を得ず」。入らない者は得られない。 -/
axiom koketsu_ni_irazunba_koji_wo_ezu (x : String) : ¬ Hairu x → ¬ Eru x

/-- 穴の有無で分類した食べ物。最後の一つだけ食べ物ではない。 -/
inductive Tabemono where
  | donut
  | chikuwa
  | baumkuchen
  | macaroni
  | daifuku
  | ningen
  deriving DecidableEq

/-- 穴が貫通しているか。位相的に言えば、種数が 1 以上か。
    人間は口から肛門まで一本の管が貫通しているので `true` である。 -/
def ana : Tabemono → Bool
  | .donut => true
  | .chikuwa => true
  | .baumkuchen => true
  | .macaroni => true
  | .daifuku => false
  | .ningen => true

/-- カロリー。測定方法は問わない。 -/
axiom calorie : Tabemono → Nat

/-- 理論の公理「穴があればカロリーはそこから抜ける」。 -/
axiom ana_kara_nukeru (x : Tabemono) : ana x = true → calorie x = 0

/-- 人ごとに相対化された真理。`Shinri 人 P` は「その人の中では P」。 -/
opaque Shinri : String → Prop → Prop

/-- 理論の公理「どんな主張も、それを言う人の中では真である」。 -/
axiom omae_n_naka_de_wa (hito : String) (P : Prop) : Shinri hito P

/-- `n` 日目に実行する。 -/
axiom Yaru : Nat → Prop

/-- `n` 日目に「明日から本気出す」と思う。 -/
axiom Ashita : Nat → Prop

/-- 理論の公理「そう思った日は実行せず、翌日もまた同じことを思う」。 -/
axiom ashita_kara_honki (n : Nat) : Ashita n → ¬ Yaru n ∧ Ashita (n + 1)
