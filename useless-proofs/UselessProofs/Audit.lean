/-
  言い訳監査システム。

  各定理が依存している公理の一覧を表示する。ライブラリ本体からは
  import していないので、通常の `lake build` には影響しない。

      lake env lean UselessProofs/Audit.lean

  読み方:
    * `sorryAx` が出た   → その定理は嘘。証明していない。
    * 自作の公理が出た   → 証明は本物だが、前提が馬鹿。
    * 何も出ない         → 前提なしで本当に成り立つ。言い逃れ不可。
    * `Quot.sound` など  → Lean 自身の組み込み公理。これは正当。
-/
import UselessProofs

/-! ### 日本の諺の部 -/

-- 1. 諺体系の爆発
#print axioms kotowaza_bakuhatsu

-- 2. 嘘から出たまこと
#print axioms uso_kara_deta_makoto

-- 3. 猿も木から落ちる（対偶）
#print axioms ochinai_mono_wa_saru_de_nai

-- 4. 蛙の子は蛙 / 鳶が鷹を生む
#print axioms kaeru_no_ko_wa_kaeru
#print axioms tobi_ga_taka_wo_umu
#print axioms taka_no_ko_wa_taka
#print axioms eien_ni_kaeru
#print axioms tobi_no_shison_wa_taka
#print axioms tobi_no_kakei_ni_tobi_wa_inai

-- 5. 負けるが勝ち
#print axioms make_eq_kachi
#print axioms shouhai_wa_kubetsu_dekinai

-- 6. 一寸の虫にも五分の魂
#print axioms tamashii_hirei

-- 7. 塵も積もれば山となる
#print axioms chiri_mo_tsumoreba

-- 8. 瓢箪から駒
#print axioms hyoutan_kara_koma
#print axioms oni_ga_deru_ka_ja_ga_deru_ka
#print axioms kara_hyoutan_kara_nandemo
#print axioms kara_hyoutan_wa_te_ni_hairanai

-- 9. 嘘つきは泥棒の始まり
#print axioms usotsuki_wa_shikei_no_hajimari
#print axioms tsuzuku_trans

-- 10. 石の上にも三年
#print axioms suwatte_mo_kawaranai
#print axioms ishi_wa_ishi
#print axioms satori_wa_hirakenai

-- 11. 君子危うきに近寄らず × 虎穴に入らずんば虎子を得ず
#print axioms eta_kunshi_wa_inai
#print axioms kotowaza_bakuhatsu_2

/-! ### くだらない理論の部 -/

-- 1. ドーナツはカロリーゼロ理論
#print axioms donut_wa_zero
#print axioms ana_aki_wa_mina_zero
#print axioms ningen_wa_zero
#print axioms ana_ga_nai_no_wa_daifuku_dake
#print axioms futoru_no_wa_daifuku_dake

-- 2. カレーは飲み物理論
#print axioms nomimono_wa_kamanai
#print axioms kamu_mono_wa_nomimono_de_nai
#print axioms steak_wa_nomimono_de_nai

-- 3. 後出しじゃんけん理論
#print axioms atodashi_hissho
#print axioms aiko_wa_okoranai
#print axioms sakidashi_ni_hissho_wa_nai
#print axioms shoubu_ni_natte_inai

-- 4. チョコレートは野菜理論
#print axioms chocolate_wa_yasai
#print axioms kanzen_yasai_shoku

-- 5. 布団スヌーズ理論
#print axioms snooze_wa_okurasu
#print axioms ikura_demo_okureru

-- 6. お前ん中ではな理論
#print axioms ryouhou_tadashii
#print axioms hanron_fukanou
#print axioms shinri_wa_muimi

-- 7. 帰り道は短い理論
#print axioms kaerimichi_wa_mijikai
#print axioms taikan_wa_taishou_de_nai
#print axioms taikan_wa_sankaku_wo_mitasanai
#print axioms taikan_wa_kyori_de_nai

-- 8. 洗濯機の靴下理論
#print axioms hidari_wa_modoranai
#print axioms sentakuki_wa_tansha_de_nai
#print axioms juukkai_de_zero
#print axioms nido_to_fuenai

-- 9. 明日から本気出す理論
#print axioms honki_wo_dasu_hi_wa_konai

/-! ### 昔話の部 -/

-- 1. 桃太郎 — 昔話の完全検証
#print axioms ba_goukei_hozon
#print axioms ba_keraibun_hozon
#print axioms ba_dango_hozon
#print axioms ba_akuji_hozon
#print axioms ba_kerai_doubutsu
#print axioms goukei_hozon
#print axioms keraibun_hozon
#print axioms dango_hozon
#print axioms akuji_hozon
#print axioms kerai_doubutsu
#print axioms momotaro_kanzen_kenshou
#print axioms seigi_no_mikata_wa_goutou
#print axioms monogatari
#print axioms medetashi_no_naiyou
#print axioms goutou_kakutei
#print axioms akuji_wa_katarite_ga_motekomu
#print axioms kuwashii_katari_demo_goukei_wa_fuhen
