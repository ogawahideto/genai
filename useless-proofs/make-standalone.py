#!/usr/bin/env python3
"""UselessProofs の全モジュールを、単体で lean にかけられる 1 ファイルに束ねる。

    python make-standalone.py

出力: dist/kotowaza-all-in-one.lean   全定理 + 公理監査
      dist/kotowaza-axioms.lean       公理だけを抜き出したもの
"""
import io, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, "dist")

HEADER = """/-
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

"""


def read(name):
    with io.open(os.path.join(HERE, "UselessProofs", name), encoding="utf-8") as f:
        return f.read()


def strip_imports(src):
    return "\n".join(l for l in src.splitlines() if not l.startswith("import "))


def audit_section(sources):
    """各モジュールの theorem/def 名を拾って #print axioms を並べる。"""
    names = []
    for src in sources:
        for m in re.finditer(r"^(?:theorem|def) ([A-Za-z_][A-Za-z0-9_']*)", src, re.M):
            names.append(m.group(1))
    body = "\n".join("#print axioms " + n for n in names)
    return "\n/-! ## 公理監査\n\n  各定理が依存している公理の一覧。\n-/\n\n" + body + "\n"


def axioms_only(src):
    """axiom / opaque 宣言だけを、直前の docstring 付きで抜き出す。"""
    out = []
    lines = src.splitlines()
    i = 0
    while i < len(lines):
        if lines[i].startswith(("axiom ", "opaque ")):
            doc = []
            j = i - 1
            if j >= 0 and lines[j].rstrip().endswith("-/"):
                while j >= 0:
                    doc.insert(0, lines[j])
                    if lines[j].lstrip().startswith("/--"):
                        break
                    j -= 1
            decl = [lines[i]]
            while not lines[i].rstrip().endswith(("", ":")) and i + 1 < len(lines) \
                    and lines[i + 1].startswith("  "):
                i += 1
                decl.append(lines[i])
            out.extend(doc + decl + [""])
        i += 1
    return "\n".join(out)


def main():
    kotowaza = read("Kotowaza.lean")
    basic = read("Basic.lean")
    failures = strip_imports(read("ExpectedFailures.lean"))

    os.makedirs(DIST, exist_ok=True)

    parts = [kotowaza, basic, failures]
    # 監査対象は本物の定理だけ。ExpectedFailures の宣言はわざと
    # 失敗させているので sorryAx を持つ。混ぜると誤解を招く。
    allinone = HEADER + "\n\n".join(parts) + audit_section([kotowaza, basic])
    with io.open(os.path.join(DIST, "kotowaza-all-in-one.lean"), "w",
                 encoding="utf-8", newline="\n") as f:
        f.write(allinone)

    ax = ("/-\n  日本の諺を公理として書き下したもの。\n\n"
          "  この公理系は無矛盾ではない。「二度あることは三度ある」と\n"
          "  「三度目の正直」が同じ 3 回目について正反対を主張するため、\n"
          "  両方を認めると爆発律により任意の命題が証明できる。\n"
          "  証明は kotowaza-all-in-one.lean を参照。\n-/\n\n")
    ax += axioms_only(kotowaza) + "\n" + axioms_only(basic)
    with io.open(os.path.join(DIST, "kotowaza-axioms.lean"), "w",
                 encoding="utf-8", newline="\n") as f:
        f.write(ax)

    print("dist/kotowaza-all-in-one.lean  %d lines" % allinone.count("\n"))
    print("dist/kotowaza-axioms.lean      %d lines" % ax.count("\n"))


if __name__ == "__main__":
    main()
