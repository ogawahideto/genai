/-
  健全性チェック用。ライブラリ本体からは import していないので、
  通常の `lake build` には影響しない。

      lake env lean UselessProofs/Audit.lean

  で、各定理が依存する公理の一覧が表示される。自作の公理だけが並び、
  `sorryAx` が現れなければ、証明にごまかしは無い。
-/
import UselessProofs

#print axioms baka_yarou
