/-
  ============================================================
   日本の諺を Lean 4 で厳密に証明する  —  全部入り 1 ファイル版
  ============================================================

  https://ogawahideto.github.io/genai/useless-proofs/

  mathlib は不要。Lean core だけで完結する。
  elan で Lean を入れたあと、次の 1 行で検証できる:

      lean kotowaza-all-in-one.lean

  末尾の #print axioms が、各定理が依存している公理を表示する。
  sorryAx が一つも出ないことを確認してほしい。

  なお「書けないコード」の節 (#guard_msgs) だけは、わざと失敗する宣言を
  含んでいる。失敗した宣言は sorryAx を持つので、監査対象から外してある。

  このファイルは make-standalone.py が生成している。編集しないこと。
-/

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

/-! ## 9. 嘘つきは泥棒の始まり

  「X は Y の始まり」という諺の形は、そのまま一歩の関係を定める。
  関係を定めたからには推移閉包が取れる。取ると、どこまでも行ける。
-/

inductive Tsumi where
  | uso       -- 嘘
  | dorobou   -- 泥棒
  | goutou    -- 強盗
  | satsujin  -- 殺人
  | shikei    -- 死刑
  deriving DecidableEq

/-- 「x は y の始まり」の一歩。一行目が諺そのもので、
    以下は同じ語法を素直に延長しただけのもの。 -/
inductive Hajimari : Tsumi → Tsumi → Prop where
  | uso_wa_dorobou      : Hajimari .uso      .dorobou
  | dorobou_wa_goutou   : Hajimari .dorobou  .goutou
  | goutou_wa_satsujin  : Hajimari .goutou   .satsujin
  | satsujin_wa_shikei  : Hajimari .satsujin .shikei

/-- `Hajimari` の推移閉包。「x は何段か経て y の始まり」。 -/
inductive Tsuzuku : Tsumi → Tsumi → Prop where
  | base : Hajimari x y → Tsuzuku x y
  | step : Hajimari x y → Tsuzuku y z → Tsuzuku x z

/-- **嘘つき死刑定理**: 嘘つきは死刑の始まりである。 -/
theorem usotsuki_wa_shikei_no_hajimari : Tsuzuku .uso .shikei :=
  .step .uso_wa_dorobou
    (.step .dorobou_wa_goutou
      (.step .goutou_wa_satsujin
        (.base .satsujin_wa_shikei)))

/-- 推移閉包は推移的である。つまり「始まり」の諺はいくらでも連結できる。 -/
theorem tsuzuku_trans {x y z : Tsumi} (h₁ : Tsuzuku x y) (h₂ : Tsuzuku y z) :
    Tsuzuku x z := by
  induction h₁ with
  | base h      => exact .step h h₂
  | step h _ ih => exact .step h (ih h₂)

/-! ## 10. 石の上にも三年

  諺は忍耐を説いているが、形式化すると石は不動点であり、
  何年座っていても何も起こらないことが証明される。
-/

inductive Mono where
  | ishi    -- 石
  | hotoke  -- 悟りを開いた姿
  deriving DecidableEq

/-- 石の上に一年座る。 -/
def suwaru (x : Mono) : Mono := x

/-- 座っても何も変わらない。`suwaru` は恒等関数であり、
    すべての `Mono` がその不動点である。 -/
theorem suwatte_mo_kawaranai (x : Mono) : suwaru x = x := rfl

/-- 石の上で `n` 年過ごした結果。 -/
def ishi_no_ue : Nat → Mono
  | 0     => .ishi
  | n + 1 => suwaru (ishi_no_ue n)

/-- **石不変定理**: 石の上に何年座っても、石は石のままである。 -/
theorem ishi_wa_ishi (n : Nat) : ishi_no_ue n = .ishi := by
  induction n with
  | zero      => rfl
  | succ k ih =>
    show suwaru (ishi_no_ue k) = .ishi
    rw [suwatte_mo_kawaranai]
    exact ih

/-- 系: 三年座っても石である。 -/
example : ishi_no_ue 3 = .ishi := ishi_wa_ishi 3

/-- 系: 一万年座っても石である。三年という数字に特別な意味はない。 -/
example : ishi_no_ue 10000 = .ishi := ishi_wa_ishi 10000

/-- **悟り不可能定理**: 石の上に何年座っても、悟りを開くことはない。 -/
theorem satori_wa_hirakenai (n : Nat) : ishi_no_ue n ≠ .hotoke := by
  rw [ishi_wa_ishi]
  decide

/-! ## 11. 君子危うきに近寄らず × 虎穴に入らずんば虎子を得ず

  この 2 つは単体では矛盾しない。しかし「立派な人物が成果を上げている」
  という、誰もが疑わない第三の前提を足すと矛盾する。
  これが諺体系における第二の爆発である。
-/

opaque Kunshi : String → Prop   -- 君子である
opaque Hairu  : String → Prop   -- 虎穴に入る
opaque Eru    : String → Prop   -- 虎子を得る

/-- 諺「君子危うきに近寄らず」。君子は虎穴に入らない。 -/
axiom kunshi_ayauki_ni_chikayorazu (x : String) : Kunshi x → ¬ Hairu x

/-- 諺「虎穴に入らずんば虎子を得ず」。入らない者は得られない。 -/
axiom koketsu_ni_irazunba_koji_wo_ezu (x : String) : ¬ Hairu x → ¬ Eru x

/-- **君子不在定理**: 虎子を得た君子は存在しない。
    すなわち、成果を上げた立派な人物はこの世にいない。 -/
theorem eta_kunshi_wa_inai (x : String) (hk : Kunshi x) : ¬ Eru x :=
  koketsu_ni_irazunba_koji_wo_ezu x (kunshi_ayauki_ni_chikayorazu x hk)

/-- **第二の爆発定理**: 立派な人物が成果を上げていると認めた瞬間、
    諺体系から任意の命題が導ける。 -/
theorem kotowaza_bakuhatsu_2 (x : String) (hk : Kunshi x) (he : Eru x) (P : Prop) : P :=
  absurd he (eta_kunshi_wa_inai x hk)

/-- 系: 成功した君子を一人でも認めると 1 = 2 である。 -/
example (x : String) (hk : Kunshi x) (he : Eru x) : (1 : Nat) = 2 :=
  kotowaza_bakuhatsu_2 x hk he _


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


/-
  コンパイルが通らないことを、テストとして固定する。

  `#guard_msgs` は直後の宣言が出すメッセージを docstring と照合する。
  期待通りのエラーが出れば成功、出なければ（あるいは別のエラーになれば）
  ビルドが失敗する。つまり以下は「このコードは書けない」ことの回帰テスト。

  諺の面白い部分は証明が通ることではなく、通らないことにある。
-/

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
/-! ## 公理監査

  各定理が依存している公理の一覧。
-/

#print axioms kotowaza_bakuhatsu
#print axioms uso_kara_deta_makoto
#print axioms ochinai_mono_wa_saru_de_nai
#print axioms ko
#print axioms Kaeru
#print axioms kaeru_no_ko_wa_kaeru
#print axioms tobi_ga_taka_wo_umu
#print axioms taka_no_ko_wa_taka
#print axioms shison
#print axioms eien_ni_kaeru
#print axioms tobi_no_shison_wa_taka
#print axioms tobi_no_kakei_ni_tobi_wa_inai
#print axioms MakeruGaKachi
#print axioms make_eq_kachi
#print axioms shouhai_wa_kubetsu_dekinai
#print axioms tamashii
#print axioms tamashii_hirei
#print axioms chiri_mo_tsumoreba
#print axioms komairi
#print axioms jairi
#print axioms hyoutan_kara_koma
#print axioms oni_ga_deru_ka_ja_ga_deru_ka
#print axioms kara_hyoutan_kara_nandemo
#print axioms kara_hyoutan_wa_te_ni_hairanai
#print axioms usotsuki_wa_shikei_no_hajimari
#print axioms tsuzuku_trans
#print axioms suwaru
#print axioms suwatte_mo_kawaranai
#print axioms ishi_no_ue
#print axioms ishi_wa_ishi
#print axioms satori_wa_hirakenai
#print axioms eta_kunshi_wa_inai
#print axioms kotowaza_bakuhatsu_2
#print axioms baka_yarou
