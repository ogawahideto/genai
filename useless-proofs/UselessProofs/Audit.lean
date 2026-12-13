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

-- 参考: 以前の先延ばし定理
#print axioms baka_yarou
