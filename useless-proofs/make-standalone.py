#!/usr/bin/env python3
"""UselessProofs の全モジュールを、単体で lean にかけられる 1 ファイルに束ねる。

    python make-standalone.py

出力: dist/useless-proofs-all-in-one.lean   全定理 + 公理監査
      dist/useless-proofs-axioms.lean       公理だけを抜き出したもの
      index.html                      index.template.html に各ソースを注入したもの

index.html のコードブロックは .lean ファイルから機械的に埋め込まれるため、
ページの表示内容と実際にコンパイルされるコードが食い違うことはない。
"""
import io, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, "dist")

HEADER = """/-
  ============================================================
   日本の諺・くだらない理論・昔話を Lean 4 で厳密に証明する  —  全部入り 1 ファイル版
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


DECL_RE = re.compile(
    r"^(axiom|opaque|def|theorem|inductive|structure|class|abbrev) ([A-Za-z_][A-Za-z0-9_']*)")


def blocks(src):
    """トップレベル宣言を (種別, 名前, 本文) に切り出す。本文は直前の docstring 込み。"""
    lines = src.splitlines()
    out, i = [], 0
    while i < len(lines):
        m = DECL_RE.match(lines[i])
        if not m:
            i += 1
            continue
        doc, j = [], i - 1
        if j >= 0 and lines[j].rstrip().endswith("-/"):
            while j >= 0:
                doc.insert(0, lines[j])
                if lines[j].lstrip().startswith("/--"):
                    break
                j -= 1
        body = [lines[i]]
        i += 1
        while i < len(lines) and lines[i][:1].isspace():
            body.append(lines[i])
            i += 1
        out.append((m.group(1), m.group(2), "\n".join(doc + body)))
    return out


def axioms_only(src):
    """axiom / opaque 宣言と、それが参照している型・補助定義だけを抜き出す。

    公理だけを切り出しても、`axiom calorie : Tabemono -> Nat` のように
    自前の型を参照していると単体でコンパイルできない。そこで参照先を
    推移的にたどって、必要な宣言だけを一緒に持ってくる。
    """
    bs = blocks(src)
    defined = {name: k for k, name, _ in bs}
    need = set(name for k, name, _ in bs if k in ("axiom", "opaque"))
    changed = True
    while changed:
        changed = False
        for _, name, text in bs:
            if name not in need:
                continue
            for ident in re.findall(r"[A-Za-z_][A-Za-z0-9_']*", text):
                if ident in defined and ident not in need:
                    need.add(ident)
                    changed = True
    return "\n\n".join(text for _, name, text in bs if name in need) + "\n"


def render_page():
    """index.template.html の <!--{{FILE:path}}--> を実ファイルの中身に置き換える。"""
    tpl_path = os.path.join(HERE, "index.template.html")
    if not os.path.exists(tpl_path):
        return None
    with io.open(tpl_path, encoding="utf-8") as f:
        tpl = f.read()

    def sub(m):
        rel = m.group(1)
        path = os.path.join(HERE, *rel.split("/"))
        if not os.path.exists(path):
            raise SystemExit("埋め込み対象が無い: " + rel)
        with io.open(path, encoding="utf-8") as g:
            body = g.read()
        # <script> の中に生テキストとして置くので、閉じタグだけは現れてはいけない
        if "</script" in body.lower():
            raise SystemExit("埋め込めない内容 (</script を含む): " + rel)
        return "\n" + body

    out = re.sub(r"<!--\{\{FILE:([^}]+)\}\}-->", sub, tpl)
    if "{{FILE:" in out:
        raise SystemExit("未置換のプレースホルダが残っている")
    with io.open(os.path.join(HERE, "index.html"), "w",
                 encoding="utf-8", newline="\n") as f:
        f.write(out)
    return out


def main():
    kotowaza = read("Kotowaza.lean")
    riron = strip_imports(read("Riron.lean"))
    mukashi = strip_imports(read("Mukashibanashi.lean"))
    failures = strip_imports(read("ExpectedFailures.lean"))

    os.makedirs(DIST, exist_ok=True)

    parts = [kotowaza, riron, mukashi, failures]
    # 監査対象は本物の定理だけ。ExpectedFailures の宣言はわざと
    # 失敗させているので sorryAx を持つ。混ぜると誤解を招く。
    allinone = HEADER + "\n\n".join(parts) + audit_section([kotowaza, riron, mukashi])
    with io.open(os.path.join(DIST, "useless-proofs-all-in-one.lean"), "w",
                 encoding="utf-8", newline="\n") as f:
        f.write(allinone)

    ax = ("/-\n  日本の諺とくだらない理論を、公理として書き下したもの。\n\n"
          "  この公理系は無矛盾ではない。「二度あることは三度ある」と\n"
          "  「三度目の正直」が同じ 3 回目について正反対を主張するため、\n"
          "  両方を認めると爆発律により任意の命題が証明できる。\n"
          "  証明は useless-proofs-all-in-one.lean を参照。\n-/\n\n")
    # 第三部（昔話）は公理を一つも使っていないので、抜き出すものが無い。
    ax += axioms_only(kotowaza) + "\n" + axioms_only(riron)
    with io.open(os.path.join(DIST, "useless-proofs-axioms.lean"), "w",
                 encoding="utf-8", newline="\n") as f:
        f.write(ax)

    print("dist/useless-proofs-all-in-one.lean  %d lines" % allinone.count("\n"))
    print("dist/useless-proofs-axioms.lean      %d lines" % ax.count("\n"))

    page = render_page()
    if page is None:
        print("index.template.html が無いのでページ生成はスキップ")
    else:
        print("index.html                           %d lines, %.1f KB"
              % (page.count("\n"), len(page.encode("utf-8")) / 1024.0))


if __name__ == "__main__":
    main()
