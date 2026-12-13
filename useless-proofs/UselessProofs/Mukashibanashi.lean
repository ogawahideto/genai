/-
  昔話を形式検証する。

  第一部と第二部は、公理を一つ書いた瞬間に一行で馬鹿げた結論が出る、
  短い証明ばかりだった。ここには逆に、長い証明を一つだけ置く。

  物語を状態遷移系（操作的意味論）として書き下し、「語りのどの場面を、
  何回、どの順に適用しても壊れない性質」を、導出に関する帰納法で証明する。
  これは実際のソフトウェア検証でやっていることと同じ手口である。
  違うのは、検証対象が決済システムではなく桃太郎だという点だけ。

  結論は物語の規則そのものから出てくる。誰も余計な公理を足していない。
-/

/-! ## 1. 桃太郎 — 昔話の完全検証

  桃太郎は鬼ヶ島へ渡り、鬼を退治して財宝を持ち帰り、おじいさんとおばあさんと
  幸せに暮らしましたとさ。めでたしめでたし。

  この「めでたしめでたし」の中身を、最後まで計算する。物語を 5 つの場面規則
  からなる状態遷移系として定義し、冒頭から到達できる **すべての** 状態に
  ついて成り立つ性質（不変条件）を証明する。語りの順番を入れ替えても、
  場面を何度繰り返しても、結論は変わらない。
-/

/-- 登場人物。村人は数えない。語りに出てこないので。 -/
inductive Tojo where
  | momotaro
  | inu
  | saru
  | kiji
  | oni
  | jii
  | baa
  deriving DecidableEq, Repr

/-- ある瞬間の財産の分布。単位は両。 -/
structure Zaisan where
  momotaro : Nat
  inu : Nat
  saru : Nat
  kiji : Nat
  oni : Nat
  jii : Nat
  baa : Nat
  deriving DecidableEq, Repr

/-- 世界全体の富。物語の中に銀行も中央銀行も出てこないので、
    これが増えることは物語の中では起こりえない。 -/
def Zaisan.goukei (z : Zaisan) : Nat :=
  z.momotaro + z.inu + z.saru + z.kiji + z.oni + z.jii + z.baa

/-- 桃太郎一家（桃太郎・じいさん・ばあさん）の取り分。 -/
def Zaisan.ikka (z : Zaisan) : Nat :=
  z.momotaro + z.jii + z.baa

/-- 家来三匹の報酬の合計。きびだんごは財産に数えていない。 -/
def Zaisan.keraibun (z : Zaisan) : Nat :=
  z.inu + z.saru + z.kiji

/-- 物語のある瞬間の状態。 -/
structure Jotai where
  /-- 財産の分布。 -/
  zaisan : Zaisan
  /-- 桃太郎の腰にぶら下がっている、きびだんごの残り。 -/
  dango : Nat
  /-- 家来になった順（新しい順）。 -/
  kerai : List Tojo
  /-- ここまでに語られた、鬼の悪事の件数。 -/
  akuji : Nat
  deriving Repr

/-- 物語の冒頭。桃から生まれ、きびだんごを三つ持たされ、まだ誰も何もしていない。
    鬼は鬼ヶ島で財宝百両とともに暮らしており、この時点で悪事の件数は 0 である。 -/
def hajimari : Jotai :=
  { zaisan := { momotaro := 0, inu := 0, saru := 0, kiji := 0, oni := 100, jii := 10, baa := 10 }
    dango := 3
    kerai := []
    akuji := 0 }

/-- 家来になれるのは犬・猿・雉の三種だけ。人間は一人も付いてこない。 -/
def kerai_kahi : Tojo → Bool
  | .inu => true
  | .saru => true
  | .kiji => true
  | _ => false

/-- 物語が一場面進む。語りに実際に現れる場面だけを規則にしてある。

    `kuwashii` は語り口の指定である。`true` の詳しい語りだけが
    「鬼が村を荒らす」場面を含む。素朴な語りにこの場面は無い。 -/
inductive Susumu (kuwashii : Bool) : Jotai → Jotai → Prop where
  /-- 鬼が村を荒らし、じいさんから財産を奪う。悪事の件数が 1 増える。
      この場面は詳しい語りにしか存在しない。 -/
  | arasu (s : Jotai) (hk : kuwashii = true) (n : Nat) (hn : n ≤ s.zaisan.jii) :
      Susumu kuwashii s
        { s with akuji := s.akuji + 1,
                 zaisan := { s.zaisan with jii := s.zaisan.jii - n,
                                           oni := s.zaisan.oni + n } }
  /-- きびだんご一つと引き換えに家来にする。だんごが尽きれば雇えない。 -/
  | kerai_ni_suru (s : Jotai) (t : Tojo) (ht : kerai_kahi t = true) (hd : 1 ≤ s.dango) :
      Susumu kuwashii s
        { s with dango := s.dango - 1, kerai := t :: s.kerai }
  /-- 鬼ヶ島へ渡る。移動しただけなので、何も変わらない。 -/
  | wataru (s : Jotai) :
      Susumu kuwashii s s
  /-- 鬼を退治して財宝を奪う。持っていない分は奪えない。 -/
  | ubau (s : Jotai) (n : Nat) (hn : n ≤ s.zaisan.oni) :
      Susumu kuwashii s
        { s with zaisan := { s.zaisan with oni := s.zaisan.oni - n,
                                           momotaro := s.zaisan.momotaro + n } }
  /-- 持ち帰った財宝をじいさんに渡す。親孝行である。 -/
  | koukou (s : Jotai) (n : Nat) (hn : n ≤ s.zaisan.momotaro) :
      Susumu kuwashii s
        { s with zaisan := { s.zaisan with momotaro := s.zaisan.momotaro - n,
                                           jii := s.zaisan.jii + n } }

/-- 語り。場面を何回でも繰り返してよい（場面遷移の反射推移閉包）。 -/
inductive Katari (kuwashii : Bool) : Jotai → Jotai → Prop where
  /-- めでたしめでたし。ここで語り終える。 -/
  | owari (s : Jotai) : Katari kuwashii s s
  /-- 一場面進んで、続きを語る。 -/
  | tsugi {a b c : Jotai} (h : Susumu kuwashii a b) (t : Katari kuwashii b c) :
      Katari kuwashii a c

/-! ### 一場面ぶんの補題

  まず「一場面進んでも壊れない」ことを、規則ごとの総当たりで確かめる。
  規則は 5 つしかないので、ここは機械的に片付く。 -/

/-- 一場面では富は増えも減りもしない。どの規則も移動しかしていない。 -/
theorem ba_goukei_hozon {k : Bool} {a b : Jotai} (h : Susumu k a b) :
    b.zaisan.goukei = a.zaisan.goukei := by
  cases h <;> simp only [Zaisan.goukei] <;> omega

/-- 一場面では家来の報酬は変わらない。報酬を払う規則が存在しない。 -/
theorem ba_keraibun_hozon {k : Bool} {a b : Jotai} (h : Susumu k a b) :
    b.zaisan.keraibun = a.zaisan.keraibun := by
  cases h <;> simp only [Zaisan.keraibun] <;> omega

/-- 一場面では「家来の人数 + 残りだんご」が変わらない。
    家来を増やす唯一の規則が、だんごをちょうど一つ減らすため。 -/
theorem ba_dango_hozon {k : Bool} {a b : Jotai} (h : Susumu k a b) :
    b.kerai.length + b.dango = a.kerai.length + a.dango := by
  cases h <;> simp only [List.length_cons] <;> omega

/-- 素朴な語りでは、一場面進んでも鬼の悪事は増えない。
    増やす規則は `arasu` だけで、それには `kuwashii = true` が要る。 -/
theorem ba_akuji_hozon {a b : Jotai} (h : Susumu false a b) : b.akuji = a.akuji := by
  cases h with
  | arasu hk n hn => exact Bool.noConfusion hk
  | kerai_ni_suru t ht hd => rfl
  | wataru => rfl
  | ubau n hn => rfl
  | koukou n hn => rfl

/-- 一場面進んでも、家来の顔ぶれは犬・猿・雉のままである。 -/
theorem ba_kerai_doubutsu {k : Bool} {a b : Jotai} (h : Susumu k a b) :
    (∀ t ∈ a.kerai, kerai_kahi t = true) → ∀ t ∈ b.kerai, kerai_kahi t = true := by
  cases h with
  | arasu hk n hn => exact id
  | kerai_ni_suru t ht hd =>
      intro ha u hu
      rcases List.mem_cons.mp hu with h1 | h2
      · subst h1; exact ht
      · exact ha u h2
  | wataru => exact id
  | ubau n hn => exact id
  | koukou n hn => exact id

/-! ### 語り全体への持ち上げ

  一場面ぶんの補題を、語り全体（反射推移閉包）へ持ち上げる。
  導出の形に関する帰納法で、場面を何回繰り返しても壊れないことが従う。 -/

/-- 語りをどれだけ続けても、富は一円も生まれない。 -/
theorem goukei_hozon {k : Bool} {a b : Jotai} (h : Katari k a b) :
    b.zaisan.goukei = a.zaisan.goukei := by
  induction h with
  | owari s => rfl
  | @tsugi x y z hs _ ih => exact ih.trans (ba_goukei_hozon hs)

/-- 語りをどれだけ続けても、家来の報酬は変わらない。 -/
theorem keraibun_hozon {k : Bool} {a b : Jotai} (h : Katari k a b) :
    b.zaisan.keraibun = a.zaisan.keraibun := by
  induction h with
  | owari s => rfl
  | @tsugi x y z hs _ ih => exact ih.trans (ba_keraibun_hozon hs)

/-- 語りをどれだけ続けても、「家来の人数 + 残りだんご」は保存される。 -/
theorem dango_hozon {k : Bool} {a b : Jotai} (h : Katari k a b) :
    b.kerai.length + b.dango = a.kerai.length + a.dango := by
  induction h with
  | owari s => rfl
  | @tsugi x y z hs _ ih => exact ih.trans (ba_dango_hozon hs)

/-- 素朴な語りでは、どれだけ語っても鬼の悪事は増えない。 -/
theorem akuji_hozon {a b : Jotai} (h : Katari false a b) : b.akuji = a.akuji := by
  induction h with
  | owari s => rfl
  | @tsugi x y z hs _ ih => exact ih.trans (ba_akuji_hozon hs)

/-- 語りをどれだけ続けても、家来は犬・猿・雉のままである。 -/
theorem kerai_doubutsu {k : Bool} {a b : Jotai} (h : Katari k a b) :
    (∀ t ∈ a.kerai, kerai_kahi t = true) → ∀ t ∈ b.kerai, kerai_kahi t = true := by
  induction h with
  | owari s => exact id
  | @tsugi x y z hs _ ih => exact fun ha => ih (ba_kerai_doubutsu hs ha)

/-! ### 本体の定理

  冒頭から到達できるすべての状態について、六つの性質が同時に成り立つ。
  語りの長さにも順番にも依存しない。 -/

/-- **桃太郎完全検証。**

  冒頭 `hajimari` から到達できる任意の状態 `s` について、次が成り立つ。

  1. 世界の富は 120 両のまま。経済成長はゼロ。
  2. 家来三匹の報酬は最後までゼロ両。現物支給のきびだんご一個で終わり。
  3. 家来は高々三匹。きびだんごの数が雇用の上限になっている。
  4. 家来は犬・猿・雉のいずれか。人間の協力者は一人もいない。
  5. 鬼の悪事は一件も語られていない。
  6. 桃太郎一家の取り分と鬼の残高の和は 120。すなわち一家の増えた分は、
     ちょうど鬼の減った分である。 -/
theorem momotaro_kanzen_kenshou (s : Jotai) (h : Katari false hajimari s) :
    s.zaisan.goukei = 120
    ∧ s.zaisan.keraibun = 0
    ∧ s.kerai.length ≤ 3
    ∧ (∀ t ∈ s.kerai, kerai_kahi t = true)
    ∧ s.akuji = 0
    ∧ s.zaisan.ikka + s.zaisan.oni = 120 := by
  have hg := goukei_hozon h
  have hb := keraibun_hozon h
  have hd := dango_hozon h
  have ha := akuji_hozon h
  have hk := kerai_doubutsu h (by simp [hajimari])
  simp only [hajimari, Zaisan.goukei, Zaisan.keraibun, Zaisan.ikka,
    List.length_nil] at hg hb hd ha ⊢
  exact ⟨by omega, by omega, by omega, hk, by omega, by omega⟩

/-- 強盗の定義。(1) 相手の財産が減り、(2) 自分側の取り分が増え、
    (3) それでいて相手には落ち度が一件も無い。 -/
structure Goutou (a b : Jotai) : Prop where
  /-- 相手の財産が減っている。 -/
  ubatta : b.zaisan.oni < a.zaisan.oni
  /-- 自分側の取り分が増えている。 -/
  moukatta : a.zaisan.ikka < b.zaisan.ikka
  /-- 相手は無実である。 -/
  aite_wa_mujitsu : b.akuji = 0

/-- **鬼の財産が一両でも減っていれば、それは強盗である。**

  素朴な語りには鬼の悪事を語る場面が無い。悪事が 0 件のまま鬼の残高だけが
  減り、減った分がそっくり桃太郎一家に移っている。これは強盗の定義そのもの
  であって、「正義の味方」という追加の前提は、物語のどこからも出てこない。 -/
theorem seigi_no_mikata_wa_goutou (s : Jotai) (h : Katari false hajimari s)
    (hs : s.zaisan.oni < 100) : Goutou hajimari s := by
  obtain ⟨hg, hb, hl, hk, hak, hi⟩ := momotaro_kanzen_kenshou s h
  refine ⟨hs, ?_, hak⟩
  simp only [hajimari, Zaisan.ikka] at hi ⊢
  omega

/-! ### 実際の語り

  上の定理は「到達できるすべての状態」についての主張なので、具体的な語りを
  一本通してみる。犬・猿・雉を順に家来にし、鬼ヶ島へ渡り、財宝百両を奪い、
  じいさんに全額渡して、めでたしめでたし。全六場面。 -/

/-- 語り終えた状態。桃太郎の手元は空だが、じいさんの蔵には 110 両ある。 -/
def owari : Jotai :=
  { zaisan := { momotaro := 0, inu := 0, saru := 0, kiji := 0, oni := 0, jii := 110, baa := 10 }
    dango := 0
    kerai := [.kiji, .saru, .inu]
    akuji := 0 }

/-- 物語そのもの。これが `hajimari` から `owari` への正しい導出であることを、
    Lean が型検査で確認する。場面の前提条件（だんごの残り、鬼の残高）も
    すべてここで検査される。 -/
theorem monogatari : Katari false hajimari owari :=
  .tsugi (.kerai_ni_suru _ .inu rfl (by decide)) <|
  .tsugi (.kerai_ni_suru _ .saru rfl (by decide)) <|
  .tsugi (.kerai_ni_suru _ .kiji rfl (by decide)) <|
  .tsugi (.wataru _) <|
  .tsugi (.ubau _ 100 (by decide)) <|
  .tsugi (.koukou _ 100 (by decide)) <|
  .owari _

/-- 「めでたしめでたし」の内訳。一家 120 両、鬼 0 両、家来の報酬 0 両、
    家来三匹、鬼の悪事 0 件。ここだけは計算で確認できる。 -/
theorem medetashi_no_naiyou :
    owari.zaisan.ikka = 120 ∧ owari.zaisan.oni = 0
    ∧ owari.zaisan.keraibun = 0 ∧ owari.kerai.length = 3 ∧ owari.akuji = 0 := by
  decide

/-- **桃太郎は強盗である。** 物語を最後まで語った状態に、強盗の定義を適用した結果。 -/
theorem goutou_kakutei : Goutou hajimari owari :=
  seigi_no_mikata_wa_goutou owari monogatari (by decide)

/-! ### 鬼の罪状はどこから来たのか

  ここまでの結論は「素朴な語り」についてのものである。鬼を悪者にするには、
  語りに `arasu` の場面を足すしかない。足せば悪事の件数は増える。
  足さなければ 0 のままである。つまり鬼の罪状は物語にではなく、
  語り手の側にある。 -/

/-- **鬼の悪事は語り手が持ち込んでいる。**

  素朴な語りでは、どう語っても悪事は 0 件のまま。`arasu` の場面を入れた
  詳しい語りでは 1 件にできる。同じ「桃太郎」という題名のもとで両方が
  成り立つので、鬼の罪状は物語から導かれる定理ではない。 -/
theorem akuji_wa_katarite_ga_motekomu :
    (∀ s, Katari false hajimari s → s.akuji = 0)
    ∧ (∃ s, Katari true hajimari s ∧ s.akuji = 1) :=
  ⟨fun _ h => akuji_hozon h,
   ⟨_, .tsugi (.arasu hajimari rfl 5 (by decide)) (.owari _), rfl⟩⟩

/-- 詳しい語りを採用しても、富が生まれないことは変わらない。
    鬼が村を荒らした分は、村の誰かが失っている。 -/
theorem kuwashii_katari_demo_goukei_wa_fuhen (s : Jotai) (h : Katari true hajimari s) :
    s.zaisan.goukei = 120 := by
  have hg := goukei_hozon h
  simp only [hajimari, Zaisan.goukei] at hg ⊢
  omega
