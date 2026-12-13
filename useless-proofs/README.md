# useless-proofs

本当に役に立たない、くだらない定理を Lean 4 で厳密に証明するプロジェクト。

公理が馬鹿げているだけで、証明そのものは本物です。

## 環境

- Lean 4.36.0 (`lean-toolchain` に固定)
- mathlib 不要 — Lean core のみで完結

## ビルド

```bash
lake build
```

## 証明の健全性チェック

依存している公理を表示して、`sorry` が紛れていないことを確認できます。

```bash
lake env lean UselessProofs/Audit.lean
```

`sorryAx` が現れなければ、証明にごまかしは無いことになります。

## 収録定理

| 定理 | 内容 |
| --- | --- |
| `baka_yarou` | 「明日やろう」と思った人は、以後いかなる日にも実行しない |
