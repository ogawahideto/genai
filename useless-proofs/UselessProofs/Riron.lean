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
