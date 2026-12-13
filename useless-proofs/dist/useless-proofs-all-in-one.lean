/-
  ============================================================
   日本の諺とくだらない理論を Lean 4 で厳密に証明する  —  全部入り 1 ファイル版
  ============================================================

  https://ogawahideto.github.io/genai/useless-proofs/

  mathlib は不要。Lean core だけで完結する。
  elan で Lean を入れたあと、次の 1 行で検証できる:

      lean useless-proofs-all-in-one.lean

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
  世に流布する「くだらない理論」を Lean 4 で厳密に形式化する。

  諺と違って、これらは誰かが本気で言い張っている理屈である。
  本気で言い張っている以上、形式化して何が導けるかを見る義務がある。
  結論を先に言うと、言い張っている本人が困る定理が出てくる。
-/

/-! ## 1. ドーナツはカロリーゼロ理論

  「ドーナツは穴が開いているので、そこからカロリーが抜けてカロリーゼロ」。
  この理屈の急所は、穴の有無が位相的な性質であって、食べ物に限らない
  ことである。公理を素直に書き下すと、被害が人体にまで及ぶ。
-/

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

/-- ドーナツはカロリーゼロである。理論の主張どおり。 -/
theorem donut_wa_zero : calorie .donut = 0 := ana_kara_nukeru .donut rfl

/-- ちくわもバウムクーヘンもマカロニもカロリーゼロである。
    穴の有無しか見ていないので、ここまでは理論の支持者も歓迎するはず。 -/
theorem ana_aki_wa_mina_zero :
    calorie .chikuwa = 0 ∧ calorie .baumkuchen = 0 ∧ calorie .macaroni = 0 :=
  ⟨ana_kara_nukeru _ rfl, ana_kara_nukeru _ rfl, ana_kara_nukeru _ rfl⟩

/-- **人体もカロリーゼロである。**
    人間は口から肛門まで管が貫通しており、位相的にはドーナツと同じ種数 1 の
    曲面である。公理は食べ物かどうかを問うていないので、そのまま適用できる。 -/
theorem ningen_wa_zero : calorie .ningen = 0 := ana_kara_nukeru .ningen rfl

/-- 穴が開いていないのは大福だけである。 -/
theorem ana_ga_nai_no_wa_daifuku_dake (x : Tabemono) (h : ana x = false) : x = .daifuku := by
  revert h
  cases x <;> decide

/-- **この理論でカロリーを持てるのは大福だけである。**
    太った人間がいるとすれば、その人は大福でなければならない。 -/
theorem futoru_no_wa_daifuku_dake (x : Tabemono) (h : calorie x ≠ 0) : x = .daifuku := by
  cases hx : ana x with
  | true => exact absurd (ana_kara_nukeru x hx) h
  | false => exact ana_ga_nai_no_wa_daifuku_dake x hx

/-! ## 2. カレーは飲み物理論

  「カレーは飲み物」。噛まずに飲み込めるから飲み物だ、という主張である。
  これは定義の提案なので、定義として書ける。飲み物であることに証明を
  要求する依存型を作ると、何が飲み物で何がそうでないかが型検査になる。
-/

/-- 料理。 -/
inductive Ryouri where
  | curry
  | ramen
  | gyudon
  | steak
  | mizu
  deriving DecidableEq

/-- 咀嚼回数。カレーは噛まない。ステーキは噛む。 -/
def kamu : Ryouri → Nat
  | .curry => 0
  | .ramen => 0
  | .gyudon => 0
  | .steak => 32
  | .mizu => 0

/-- **飲み物の定義**。「噛む回数がゼロの料理」とする。
    第 2 フィールドが証明なので、噛むものはこの型に入れられない。
    飲み物かどうかは意見ではなく型検査の問題になる。 -/
structure Nomimono where
  mono : Ryouri
  kamanai : kamu mono = 0

/-- カレーは飲み物である。証明は `rfl` の一語で済む。 -/
def curry_wa_nomimono : Nomimono := ⟨.curry, rfl⟩

/-- ラーメンも牛丼も、同じ基準で飲み物である。
    理論を認めるなら、ここで止まる理由はない。 -/
def ramen_wa_nomimono : Nomimono := ⟨.ramen, rfl⟩
def gyudon_wa_nomimono : Nomimono := ⟨.gyudon, rfl⟩

/-- 飲み物は定義上すべて噛まない。型が保証している。 -/
theorem nomimono_wa_kamanai (n : Nomimono) : kamu n.mono = 0 := n.kamanai

/-- **「よく噛んで食べなさい」と言われた料理は、飲み物ではありえない。**
    噛む回数が 1 回でもあれば、その料理を中身に持つ飲み物は存在しない。 -/
theorem kamu_mono_wa_nomimono_de_nai (x : Ryouri) (h : kamu x ≠ 0) :
    ∀ n : Nomimono, n.mono ≠ x := by
  intro n hn
  apply h
  rw [← hn]
  exact n.kamanai

/-- 系: ステーキを中身に持つ飲み物は存在しない。 -/
theorem steak_wa_nomimono_de_nai : ∀ n : Nomimono, n.mono ≠ .steak :=
  kamu_mono_wa_nomimono_de_nai .steak (by decide)

/-! ## 3. 後出しじゃんけん理論

  「後出しすれば必ず勝てる」。これは正しい。正しいので証明できる。
  面白いのは、証明したあとに残るものが何かという点である。
-/

/-- 手。 -/
inductive Te where
  | guu
  | choki
  | paa
  deriving DecidableEq

/-- 後出しの戦略。相手の手を見てから、それに勝つ手を返す。 -/
def atodashi : Te → Te
  | .guu => .paa
  | .choki => .guu
  | .paa => .choki

/-- 勝敗判定。`katsu a b` は「a が b に勝つ」。 -/
def katsu : Te → Te → Bool
  | .guu, .choki => true
  | .choki, .paa => true
  | .paa, .guu => true
  | _, _ => false

/-- **後出しは必勝である。** 全 3 ケースを総当たりで確認した。 -/
theorem atodashi_hissho (t : Te) : katsu (atodashi t) t = true := by
  cases t <;> rfl

/-- **後出しにはあいこが存在しない。**
    `atodashi` は不動点を持たないので、引き分けという結果が消える。 -/
theorem aiko_wa_okoranai (t : Te) : atodashi t ≠ t := by
  cases t <;> decide

/-- 一方、先出しに必勝法は無い。どの手にも、それに負ける相手が存在する。 -/
theorem sakidashi_ni_hissho_wa_nai (t : Te) : ∃ u, katsu t u = false := by
  cases t
  · exact ⟨.paa, rfl⟩
  · exact ⟨.guu, rfl⟩
  · exact ⟨.choki, rfl⟩

/-- **後出しじゃんけんは、じゃんけんではない。**
    勝ちと負けしか値を取らない関数は、勝負の関数ではなく定数関数である。
    勝率 100%、あいこ 0%。これは賭けの対象になりえない。 -/
theorem shoubu_ni_natte_inai : ∀ t : Te, katsu (atodashi t) t = true ∧ atodashi t ≠ t := by
  intro t
  exact ⟨atodashi_hissho t, aiko_wa_okoranai t⟩

/-! ## 4. チョコレートは野菜理論

  「カカオは豆、豆は植物、よってチョコレートは野菜」。
  この手の芋づる式の認定は、型クラスのインスタンス解決そのものである。
  インスタンスを一つ書くと、あとは Lean が勝手に野菜を増やしてくれる。
-/

/-- 食品。 -/
inductive Shokuhin where
  | cacao
  | chocolate
  | mugi
  | beer
  | imo
  | potechi
  | tonkatsu
  deriving DecidableEq

/-- 野菜認定。中身は空で、認定されたという事実だけを持つ。 -/
class Yasai (x : Shokuhin) : Prop

/-- カカオは豆なので植物、よって野菜。ここだけが人間の仕事である。 -/
instance : Yasai .cacao := ⟨⟩
/-- 麦も芋も植物なので野菜。 -/
instance : Yasai .mugi := ⟨⟩
instance : Yasai .imo := ⟨⟩

/-- 原料が野菜なら、それで作ったものも野菜。ここから先は自動である。 -/
instance [Yasai .cacao] : Yasai .chocolate := ⟨⟩
instance [Yasai .mugi] : Yasai .beer := ⟨⟩
instance [Yasai .imo] : Yasai .potechi := ⟨⟩
/-- とんかつはキャベツが添えてあるので野菜。 -/
instance [Yasai .imo] : Yasai .tonkatsu := ⟨⟩

/-- **チョコレートが野菜であることを、人間は一度も主張していない。**
    `inferInstance` と書くだけで、Lean が原料をたどって認定してくる。 -/
theorem chocolate_wa_yasai : Yasai .chocolate := inferInstance

/-- **よってこの献立は完全に野菜だけで構成されている。** -/
theorem kanzen_yasai_shoku :
    Yasai .chocolate ∧ Yasai .beer ∧ Yasai .potechi ∧ Yasai .tonkatsu :=
  ⟨inferInstance, inferInstance, inferInstance, inferInstance⟩

/-! ## 5. 布団スヌーズ理論

  「あと 5 分」。この 5 分には停止性の証明が無い。
  Lean は停止する関数しか受け付けないので、この理論を書こうとすると
  `partial` を付けろと要求される。つまり布団は部分関数である。
-/

/-- あと 5 分。`partial` が無いと Lean は受け付けない。
    停止することを誰も証明できないからである。 -/
partial def ato_go_fun (t : Nat) : Nat := ato_go_fun (t + 5)

/-- スヌーズを n 回押したあとの起床時刻（分単位。初期値は 7:00）。
    こちらは停止するので、普通の関数として書ける。 -/
def kishou : Nat → Nat
  | 0 => 7 * 60
  | n + 1 => kishou n + 5

/-- **スヌーズは起床時刻を線形に遅らせる。** 回数に比例してきっかり遅れる。 -/
theorem snooze_wa_okurasu (n : Nat) : kishou n = 7 * 60 + 5 * n := by
  induction n with
  | zero => rfl
  | succ k ih =>
    show kishou k + 5 = 7 * 60 + 5 * (k + 1)
    omega

/-- **どんな時刻よりも遅く起きることができる。**
    塵も積もれば山となる、の応用である。目的は正反対だが。 -/
theorem ikura_demo_okureru (t : Nat) : ∃ n, kishou n > t :=
  ⟨t, by rw [snooze_wa_okurasu]; omega⟩

/-- 系: 11 時までに起きない回数が存在する。 -/
example : ∃ n, kishou n > 11 * 60 := ikura_demo_okureru _

/-! ## 6. お前ん中ではな理論

  「お前ん中ではな」。相手の主張を、相手の中だけの真理に格下げする論法。
  これを真面目に形式化すると、真理を人ごとに相対化することになる。
  結果として起きるのは矛盾ではない。もっと悪いことが起きる。
-/

/-- 人ごとに相対化された真理。`Shinri 人 P` は「その人の中では P」。 -/
opaque Shinri : String → Prop → Prop

/-- 理論の公理「どんな主張も、それを言う人の中では真である」。 -/
axiom omae_n_naka_de_wa (hito : String) (P : Prop) : Shinri hito P

/-- **矛盾する 2 つの主張が、それぞれの中で同時に成り立つ。** -/
theorem ryouhou_tadashii (P : Prop) : Shinri "お前" P ∧ Shinri "俺" (¬ P) :=
  ⟨omae_n_naka_de_wa _ _, omae_n_naka_de_wa _ _⟩

/-- **この理論では反論が原理的に不可能である。**
    何を言っても「その人の中では真」が成り立つので、否定できない。 -/
theorem hanron_fukanou (hito : String) (P : Prop) : ¬ ¬ Shinri hito P :=
  fun h => h (omae_n_naka_de_wa hito P)

/-- **代償。`Shinri` は何の情報も持たない。**
    常に成り立つ述語は、述語として無内容である。つまり「お前ん中ではな」は
    相手を論破しているのではなく、真理という概念を捨てている。 -/
theorem shinri_wa_muimi : ∀ (hito : String) (P : Prop), Shinri hito P ↔ True :=
  fun hito P => ⟨fun _ => trivial, fun _ => omae_n_naka_de_wa hito P⟩

/-! ## 7. 帰り道は短い理論

  「行きより帰りのほうが短く感じる」。これも正しい。正しいがゆえに、
  体感距離は数学でいう距離ではなくなる。距離の公理を二つ破るからである。
-/

/-- 場所。 -/
inductive Basho where
  | ie
  | konbini
  | mokutekichi
  deriving DecidableEq

/-- 体感距離（分）。行きは長く、帰りは短く、寄り道は近い。 -/
def taikan : Basho → Basho → Nat
  | .ie, .mokutekichi => 30
  | .mokutekichi, .ie => 20
  | .ie, .konbini => 5
  | .konbini, .mokutekichi => 5
  | _, _ => 0

/-- 距離空間の対称律。 -/
def Taishou (d : Basho → Basho → Nat) : Prop := ∀ a b, d a b = d b a

/-- 距離空間の三角不等式。 -/
def Sankaku (d : Basho → Basho → Nat) : Prop := ∀ a b c, d a c ≤ d a b + d b c

/-- 帰り道は短い。理論の主張どおり。 -/
theorem kaerimichi_wa_mijikai : taikan .mokutekichi .ie < taikan .ie .mokutekichi := by decide

/-- **体感距離は対称律を満たさない。** 同じ道なのに値が違う。 -/
theorem taikan_wa_taishou_de_nai : ¬ Taishou taikan :=
  fun h => absurd (h .ie .mokutekichi) (by decide)

/-- **体感距離は三角不等式も満たさない。**
    コンビニに寄ると、まっすぐ行くより目的地が近くなる。 -/
theorem taikan_wa_sankaku_wo_mitasanai : ¬ Sankaku taikan :=
  fun h => absurd (h .ie .konbini .mokutekichi) (by decide)

/-- **よって体感距離は距離ではない。**
    距離でないものを「短い」「長い」と比べていたことになる。 -/
theorem taikan_wa_kyori_de_nai : ¬ (Taishou taikan ∧ Sankaku taikan) :=
  fun h => taikan_wa_taishou_de_nai h.1

/-! ## 8. 洗濯機の靴下理論

  「洗濯機に入れると靴下が片方消える」。これは関数の性質の話である。
  消えるということは、洗濯機が単射でないということに他ならない。
-/

/-- 靴下。 -/
inductive Kutsushita where
  | hidari
  | migi
  deriving DecidableEq

/-- 洗濯機。何を入れても右足用しか出てこない。 -/
def sentakuki : Kutsushita → Kutsushita
  | _ => .migi

/-- **左足用は二度と出てこない。** 逆像が空なので、探しても無い。 -/
theorem hidari_wa_modoranai (x : Kutsushita) : sentakuki x ≠ .hidari := by
  cases x <;> decide

/-- **洗濯機は単射ではない。** 単射でない以上、情報は必ず失われる。
    どちらを入れたかを、出てきた靴下から復元することはできない。 -/
theorem sentakuki_wa_tansha_de_nai : ¬ (∀ a b, sentakuki a = sentakuki b → a = b) :=
  fun h => absurd (h .hidari .migi rfl) (by decide)

/-- 洗濯を n 回通したあとに残る靴下の枚数。1 回につき 1 枚消える。 -/
def nokoru : Nat → Nat
  | 0 => 10
  | n + 1 => nokoru n - 1

/-- 10 回で在庫が尽きる。 -/
theorem juukkai_de_zero : nokoru 10 = 0 := by decide

/-- **それ以降は何回洗濯しても増えない。**
    靴下は減る方向にしか動かない。これは証明できる。 -/
theorem nido_to_fuenai (n : Nat) : nokoru (10 + n) = 0 := by
  induction n with
  | zero => decide
  | succ k ih =>
    show nokoru (10 + k) - 1 = 0
    omega

/-! ## 9. 明日から本気出す理論

  「明日から本気出す」。この理論の問題は、明日という日が毎日来ることである。
  構造帰納法で一行ずつたどると、本気を出す日が存在しないことが証明できる。
-/

/-- `n` 日目に実行する。 -/
axiom Yaru : Nat → Prop
/-- `n` 日目に「明日から本気出す」と思う。 -/
axiom Ashita : Nat → Prop

/-- 理論の公理「そう思った日は実行せず、翌日もまた同じことを思う」。 -/
axiom ashita_kara_honki (n : Nat) : Ashita n → ¬ Yaru n ∧ Ashita (n + 1)

/-- **一度でもそう思った人間は、以後いかなる日にも実行しない。** -/
theorem honki_wo_dasu_hi_wa_konai (h : Ashita 0) : ∀ n, ¬ Yaru n := by
  have key : ∀ n, Ashita n := by
    intro n
    induction n with
    | zero => exact h
    | succ k ih => exact (ashita_kara_honki k ih).2
  intro n
  exact (ashita_kara_honki n (key n)).1

/-- 系: 夏休みの宿題は 8 月 31 日にも終わらない。 -/
example (h : Ashita 0) : ¬ Yaru 31 := honki_wo_dasu_hi_wa_konai h 31

/-- 系: 一万日後にも本気は出ない。 -/
example (h : Ashita 0) : ¬ Yaru 10000 := honki_wo_dasu_hi_wa_konai h 10000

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
#print axioms ana
#print axioms donut_wa_zero
#print axioms ana_aki_wa_mina_zero
#print axioms ningen_wa_zero
#print axioms ana_ga_nai_no_wa_daifuku_dake
#print axioms futoru_no_wa_daifuku_dake
#print axioms kamu
#print axioms curry_wa_nomimono
#print axioms ramen_wa_nomimono
#print axioms gyudon_wa_nomimono
#print axioms nomimono_wa_kamanai
#print axioms kamu_mono_wa_nomimono_de_nai
#print axioms steak_wa_nomimono_de_nai
#print axioms atodashi
#print axioms katsu
#print axioms atodashi_hissho
#print axioms aiko_wa_okoranai
#print axioms sakidashi_ni_hissho_wa_nai
#print axioms shoubu_ni_natte_inai
#print axioms chocolate_wa_yasai
#print axioms kanzen_yasai_shoku
#print axioms kishou
#print axioms snooze_wa_okurasu
#print axioms ikura_demo_okureru
#print axioms ryouhou_tadashii
#print axioms hanron_fukanou
#print axioms shinri_wa_muimi
#print axioms taikan
#print axioms Taishou
#print axioms Sankaku
#print axioms kaerimichi_wa_mijikai
#print axioms taikan_wa_taishou_de_nai
#print axioms taikan_wa_sankaku_wo_mitasanai
#print axioms taikan_wa_kyori_de_nai
#print axioms sentakuki
#print axioms hidari_wa_modoranai
#print axioms sentakuki_wa_tansha_de_nai
#print axioms nokoru
#print axioms juukkai_de_zero
#print axioms nido_to_fuenai
#print axioms honki_wo_dasu_hi_wa_konai
