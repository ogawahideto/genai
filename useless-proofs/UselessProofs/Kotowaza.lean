/-
  日本の諺・言い伝えを Lean 4 で厳密に形式化する。

  中心となる発見は「諺体系は無矛盾でない」こと。日本語の諺は互いに
  正反対のことを主張しているので、全部を公理として採用すると爆発律に
  よって任意の命題が導出できてしまう。
-/

/-! ## 1. 諺体系の爆発

  「二度あることは三度ある」と「三度目の正直」は、同じ 3 回目について
  正反対のことを主張している。両方を信じる人間からは何でも導ける。
-/

/-- `n` 回目にも同じ失敗が起きる。 -/
opaque Shippai : Nat → Prop

/-- 諺「二度あることは三度ある」。2 回起きたなら 3 回目も起きる。 -/
axiom nido_aru_koto_wa_sando_aru : Shippai 1 → Shippai 2 → Shippai 3

/-- 諺「三度目の正直」。2 回失敗したなら 3 回目は失敗しない。 -/
axiom sandome_no_shoujiki : Shippai 1 → Shippai 2 → ¬ Shippai 3

/-- **諺体系の爆発定理**。
    二度失敗した人間が両方の諺を信じると、任意の命題が証明できる。 -/
theorem kotowaza_bakuhatsu (h1 : Shippai 1) (h2 : Shippai 2) (P : Prop) : P :=
  absurd (nido_aru_koto_wa_sando_aru h1 h2) (sandome_no_shoujiki h1 h2)

/-- 系: 二度失敗した人間にとって 1 = 2 である。 -/
example (h1 : Shippai 1) (h2 : Shippai 2) : (1 : Nat) = 2 :=
  kotowaza_bakuhatsu h1 h2 _

/-- 系: 二度失敗した人間にとって全ての自然数は 0 である。 -/
example (h1 : Shippai 1) (h2 : Shippai 2) : ∀ n : Nat, n = 0 :=
  kotowaza_bakuhatsu h1 h2 _

/-! ## 2. 嘘から出たまこと

  諺「嘘から出たまこと」は、論理学の爆発律 (ex falso quodlibet)
  そのものである。日本人は中世からこれを知っていた。
-/

/-- 諺「嘘から出たまこと」。嘘を一つ認めれば、任意のまことが出てくる。 -/
theorem uso_kara_deta_makoto (uso : False) (makoto : Prop) : makoto := uso.elim

/-! ## 3. 猿も木から落ちる

  対偶を取ると、諺は人間に対する侮辱に変わる。
-/

opaque Saru   : String → Prop
opaque Ochiru : String → Prop

/-- 諺「猿も木から落ちる」。 -/
axiom saru_mo_ki_kara_ochiru (x : String) : Saru x → Ochiru x

/-- **対偶定理**: 一度も木から落ちたことがない者は、猿ではない。 -/
theorem ochinai_mono_wa_saru_de_nai (x : String) : ¬ Ochiru x → ¬ Saru x :=
  mt (saru_mo_ki_kara_ochiru x)

/-! ## 4. 蛙の子は蛙

  諺を帰納法の種にすると、際限のない結論が出る。
-/

inductive Ikimono where
  | kaeru
  | tobi
  | taka
  deriving DecidableEq

/-- 誰が誰を生むか。蛙は蛙を生み、鳶は鷹を生む。 -/
def ko : Ikimono → Ikimono
  | .kaeru => .kaeru
  | .tobi  => .taka
  | .taka  => .taka

def Kaeru (x : Ikimono) : Prop := x = .kaeru

/-- 諺「蛙の子は蛙」。公理ではなく、定理として証明できる。 -/
theorem kaeru_no_ko_wa_kaeru (x : Ikimono) (h : Kaeru x) : Kaeru (ko x) := by
  subst h; rfl

/-- 諺「鳶が鷹を生む」。これも同時に成り立つ。
    つまりこの 2 つの諺は矛盾しない（親が違うので）。諺体系が救われる稀な例。 -/
theorem tobi_ga_taka_wo_umu : ko .tobi = .taka := rfl

/-- 鷹の子は鷹。つまり「鳶が鷹を生む」という例外は一代限りで、
    翌代からは「蛙の子は蛙」型の法則に回収される。**例外は遺伝しない。** -/
theorem taka_no_ko_wa_taka : ko .taka = .taka := rfl

/-- `n` 代後の子孫。 -/
def shison : Nat → Ikimono → Ikimono
  | 0,     x => x
  | n + 1, x => ko (shison n x)

/-- **蛙の永続性定理**: 蛙の子孫は何代後であっても蛙である。 -/
theorem eien_ni_kaeru (x : Ikimono) (h : Kaeru x) : ∀ n, Kaeru (shison n x) := by
  intro n
  induction n with
  | zero      => exact h
  | succ k ih => exact kaeru_no_ko_wa_kaeru _ ih

/-- 系: 百万代後の子孫も蛙である。 -/
example (x : Ikimono) (h : Kaeru x) : Kaeru (shison 1000000 x) :=
  eien_ni_kaeru x h 1000000

/-- **鳶鷹不可逆定理**: 鳶の子孫は、一代目以降すべて鷹である。
    「鳶が鷹を生む」は一度起きると取り消せない。 -/
theorem tobi_no_shison_wa_taka (n : Nat) : shison (n + 1) .tobi = .taka := by
  induction n with
  | zero      => rfl
  | succ k ih =>
    show ko (shison (k + 1) .tobi) = .taka
    rw [ih]
    exact taka_no_ko_wa_taka

/-- **鳶絶滅定理**: 鳶の家系に、二代目以降の鳶は一羽も存在しない。
    諺は幸運を語っているが、実際には鳶が血統から消える話である。 -/
theorem tobi_no_kakei_ni_tobi_wa_inai (n : Nat) : shison (n + 1) .tobi ≠ .tobi := by
  rw [tobi_no_shison_wa_taka]
  decide

/-! ## 5. 負けるが勝ち

  2 元集合の上で「負け = 勝ち」を認めた瞬間、商集合は一点に潰れ、
  勝敗という概念そのものが消滅する。
-/

inductive Shouhai where
  | kachi
  | make

/-- 諺「負けるが勝ち」が主張する関係。 -/
def MakeruGaKachi : Shouhai → Shouhai → Prop :=
  fun a b => a = .make ∧ b = .kachi

/-- 諺を認めると、負けと勝ちは商集合上で同じ元になる。 -/
theorem make_eq_kachi :
    Quot.mk MakeruGaKachi .make = Quot.mk MakeruGaKachi .kachi :=
  Quot.sound ⟨rfl, rfl⟩

/-- **勝敗消滅定理**: 「負けるが勝ち」を認めると、勝敗は区別できなくなる。 -/
theorem shouhai_wa_kubetsu_dekinai (a b : Quot MakeruGaKachi) : a = b := by
  induction a using Quot.ind with
  | _ x =>
    induction b using Quot.ind with
    | _ y =>
      cases x <;> cases y
      · rfl
      · exact make_eq_kachi.symm
      · exact make_eq_kachi
      · rfl

/-! ## 6. 一寸の虫にも五分の魂

  一寸 = 十分なので、諺は「魂は体長の半分」と言っている。
  比例定数が判明したので、任意の大きさの虫の魂を計算できる。
-/

/-- 体長 `sun` 寸の虫が持つ魂の大きさ（分）。一寸 = 十分。 -/
def tamashii (sun : Nat) : Nat := sun * 10 / 2

/-- 諺そのもの: 一寸の虫には五分の魂がある。 -/
example : tamashii 1 = 5 := by decide

/-- **魂比例定理**: 魂の大きさは体長の 5 倍（分）である。 -/
theorem tamashii_hirei (sun : Nat) : tamashii sun = sun * 5 := by
  show sun * 10 / 2 = sun * 5
  omega

/-- 系: 体長一億寸の虫には五億分の魂がある。 -/
example : tamashii 100000000 = 500000000 := by
  rw [tamashii_hirei]

/-! ## 7. 塵も積もれば山となる

  これは諺のほうが正しい。しかも証明は必要な塵の粒数を具体的に教える。
-/

/-- **塵積山成定理**: どんな高さの山 `yama` も、有限個の塵で超えられる。 -/
theorem chiri_mo_tsumoreba (yama : Nat) : ∃ n : Nat, n * 1 > yama :=
  ⟨yama + 1, by omega⟩

/-- 系: 構成的な証明なので、必要な粒数が取り出せる。 -/
example : (1000 + 1) * 1 > 1000 := by omega

/-! ## 8. 瓢箪から駒

  瓢箪の中身の型は、開けるまで分からない。これは型理論でいう存在型
  （中身の型を隠した構造体）そのものである。
-/

/-- 将棋の駒。 -/
inductive Koma where
  | keima
  | kyousha
  deriving DecidableEq

/-- 蛇。 -/
inductive Ja where
  | ja

/-- 中身の型が隠された瓢箪。外から見える型は `Hyoutan` だけで、
    中に何が入っているかは型レベルでは分からない。 -/
structure Hyoutan where
  nakami : Type
  mono   : nakami

/-- 駒が入った瓢箪。 -/
def komairi : Hyoutan := ⟨Koma, .keima⟩

/-- 蛇が入った瓢箪。 -/
def jairi : Hyoutan := ⟨Ja, .ja⟩

/-- **瓢箪から駒定理**: 駒が入った瓢箪は実在する。 -/
theorem hyoutan_kara_koma : ∃ h : Hyoutan, h.nakami = Koma := ⟨komairi, rfl⟩

/-- 諺「鬼が出るか蛇が出るか」。中身の型が異なる瓢箪が同じ `Hyoutan` 型として
    共存するので、外側の型を見ただけでは中身を知ることができない。
    これが情報隠蔽であり、`Hyoutan → Koma` という関数が書けない理由でもある
    （書くと型エラーになる。`ExpectedFailures.lean` 参照）。 -/
theorem oni_ga_deru_ka_ja_ga_deru_ka :
    komairi.nakami = Koma ∧ jairi.nakami = Ja := ⟨rfl, rfl⟩

/-! ### 瓢箪から駒が出る条件

  中身が空の瓢箪からは、駒に限らず何でも出てくる。ただしその瓢箪は
  手に入らない。つまり「瓢箪から駒」が成立する条件は、瓢箪の非存在である。
-/

/-- 中身が空の瓢箪。 -/
abbrev KaraHyoutan := Empty

/-- **空瓢箪定理**: 空の瓢箪からは、駒に限らず任意の型のものが出てくる。 -/
def kara_hyoutan_kara_nandemo (α : Type) (h : KaraHyoutan) : α := h.elim

/-- ただし空の瓢箪は手に入らない。
    すなわち「瓢箪から駒」が起きる条件は、その瓢箪が存在しないことである。 -/
theorem kara_hyoutan_wa_te_ni_hairanai : ¬ Nonempty KaraHyoutan :=
  fun ⟨h⟩ => h.elim
