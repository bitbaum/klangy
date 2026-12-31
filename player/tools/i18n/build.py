#!/usr/bin/env python3
"""The site's words in message files, and the site in other languages.

    python3 -I tools/i18n/build.py                 # write i18n/en.json from the English pages
    python3 -I tools/i18n/build.py --check         # fail on stale en.json, loose words, or a language missing a message
    python3 -I tools/i18n/build.py --build         # write <locale>/<page>.html for every language in tools/i18n/locales.json
    python3 -I tools/i18n/build.py --pseudo DIR    # the whole site in two test languages, into DIR (never into the site)

The English pages at the root stay the source, edited as HTML. i18n/en.json is derived from them; a translation is
i18n/<locale>.json with the same keys (see tools/i18n/messages.py for what a key and a placeholder are). A language is
published by adding it to tools/i18n/locales.json and running --build; until every key is translated, --check fails, so no
page in another language can show stray English.

The two test languages: en-XA (every letter accented, every message 40% longer, to find text that is cut or overflows)
and ar-XB (right to left, to find layout that assumes left and right); both written by @bitbaum/langkit's pseudo command.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import messages as M  # noqa: E402

SITE = Path(__file__).resolve().parents[2]
I18N = SITE / "i18n"
PH = re.compile(r"</?\d+/?>")


def pages():
    return sorted(p for p in SITE.glob("*.html"))


def scripts():
    return sorted((SITE / "js").glob("*.js"))


def english():
    msgs, where, stray = {}, {}, []
    for p in pages():
        found, loose = M.units(p.read_text())
        for u in found:
            msgs[u.key] = u.text
            where.setdefault(u.key, set()).add(p.name)
        stray += [f"{p.name}: {s}" for s in loose]
    for p in scripts():
        for text in M.js_messages(p.read_text()):
            msgs[M.key_of(text)] = text
            where.setdefault(M.key_of(text), set()).add(f"js/{p.name}")
    return dict(sorted(msgs.items())), where, stray


def js_english():
    return sorted({t for p in scripts() for t in M.js_messages(p.read_text())})


# Words in scripts that do not go through t() yet. The list may only shrink: a new sentence in a script is written
# as t("..."), or, if it is not words for a reader (a selector, a file name), added here by hand with that reason.
LIT = re.compile(r"""\"((?:[^\"\\\n]|\\.)*)\"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`""", re.S)
PROSE = re.compile(r"[A-Za-z][a-z']+[,;:]? [a-z][a-z']+|\b[a-z][a-z']+ [A-Z][A-Za-z-]+")


def js_untranslated():
    out = set()
    for p in scripts():
        code = re.sub(r"(?m)^\s*//.*$", "", p.read_text())
        code = re.sub(r"/\*.*?\*/", "", code, flags=re.S)
        for m in LIT.finditer(code):
            if re.search(r"\bt\(\s*$", code[max(0, m.start() - 6):m.start()]):
                continue
            txt = re.sub(r"\$\{[^}]*\}", " ", m.group(1) or m.group(2) or m.group(3) or "")
            for seg in re.sub(r"<[^>]*>", "\n", txt).split("\n"):
                seg = " ".join(seg.split())
                if PROSE.search(seg) and not re.search(r"[{}()\[\]=>]|\bfunction\b", seg):
                    out.add(f"js/{p.name}: {seg[:100]}")
    return sorted(out)


DEBT = I18N / "js-untranslated.txt"
DEBT_HEAD = ("# Words in scripts not yet written as t(\"...\"): what a language other than English would still show in English.\n"
             "# tools/i18n/build.py --check fails on a sentence not in this list; the list may only shrink.\n")


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, indent=1, sort_keys=True) + "\n"


def locales():
    return json.loads((Path(__file__).resolve().parent / "locales.json").read_text())


def check():
    msgs, _, stray = english()
    problems = [f"loose words outside any unit (wrap them in an element): {s}" for s in stray]
    if not (I18N / "en.json").exists() or json.loads((I18N / "en.json").read_text()) != msgs:
        problems.append("i18n/en.json is not what the pages say: run python3 -I tools/i18n/build.py")
    locs = locales()
    if locs[0]["code"] != "en":
        problems.append("tools/i18n/locales.json: English comes first; it is the root of the site")
    common = (SITE / "js" / "base.js").read_text()
    listed = re.search(r"const LOCALES = (\[.*?\]);", common)
    if not listed or json.loads(listed.group(1)) != [[l["code"], l["name"]] for l in locs]:
        problems.append("js/base.js LOCALES does not match tools/i18n/locales.json")
    debt = [l for l in DEBT.read_text().splitlines() if l and not l.startswith("#")] if DEBT.exists() else []
    now = js_untranslated()
    problems += [f"a sentence in a script, not in t(): {x}" for x in now if x not in debt]
    gone = [x for x in debt if x not in now]
    if gone:
        problems.append(f"i18n/js-untranslated.txt lists {len(gone)} line(s) no longer there, e.g. {gone[0]!r}: run python3 -I tools/i18n/build.py")
    for p in pages():
        if M.with_alternates(p.read_text(), p.name, locs) != p.read_text():
            problems.append(f"{p.name}: its links to other languages are stale: run --build")
    for loc in locs[1:]:
        f = I18N / f"{loc['code']}.json"
        if not f.exists():
            problems.append(f"{loc['code']}: i18n/{f.name} is missing")
            continue
        tr = json.loads(f.read_text())
        missing = [k for k in msgs if k not in tr]
        extra = [k for k in tr if k not in msgs]
        if missing:
            problems.append(f"{loc['code']}: {len(missing)} messages untranslated, e.g. {msgs[missing[0]][:60]!r}")
        if extra:
            problems.append(f"{loc['code']}: {len(extra)} translations of English that no longer exists, e.g. {extra[0]}")
        for k in msgs.keys() & tr.keys():
            if sorted(PH.findall(msgs[k])) != sorted(PH.findall(tr[k])):
                problems.append(f"{loc['code']}: {k} does not keep the placeholders of {msgs[k][:60]!r}")
        if not (SITE / loc["code"]).is_dir():
            problems.append(f"{loc['code']}: listed but not built: run --build")
        else:
            for p in pages():
                want = M.translate_page(M.with_alternates(p.read_text(), p.name, locs), tr, loc["code"], loc.get("dir", "ltr"), loc["code"], p.name)
                f2 = SITE / loc["code"] / p.name
                if not f2.exists() or f2.read_text() != want:
                    problems.append(f"{loc['code']}/{p.name} is not what the English page and the translation make: run --build")
    if problems:
        print("i18n: " + f"{len(problems)} problem(s)\n  " + "\n  ".join(problems[:40]), file=sys.stderr)
        sys.exit(1)
    print(f"i18n: {len(msgs)} messages from {len(pages())} pages and {len(scripts())} scripts; {len(locs)} language(s), none missing"
          f" a message; {len(now)} sentences in scripts still English-only (i18n/js-untranslated.txt)")


def build_locale(code, dir_, tr, out, locs):
    (out / code).mkdir(parents=True, exist_ok=True)
    for p in pages():
        (out / code / p.name).write_text(M.translate_page(M.with_alternates(p.read_text(), p.name, locs), tr, code, dir_, code, p.name))
    words = {t: tr[M.key_of(t)] for t in js_english() if M.key_of(t) in tr}
    (out / code / "messages.js").write_text("// Written by tools/i18n/build.py from i18n/%s.json: the words scripts write, English -> this language.\n"
                                            "self.MSG = %s;\n" % (code, json.dumps(words, ensure_ascii=False, indent=0, sort_keys=True)))


def langkit_pseudo(msgs):
    """The two test languages, written from English by the fleet's langkit (pinned in tools/vendor/kit-tools.sh)."""
    kits = subprocess.run(["bash", str(SITE / "tools" / "vendor" / "kit-tools.sh")], check=True, capture_output=True, text=True).stdout.strip()
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp) / "messages", Path(tmp) / "pseudo"
        src.mkdir()
        (src / "en.json").write_text(dump(msgs))
        subprocess.run(["node", str(Path(kits) / "node_modules" / "@bitbaum" / "langkit" / "bin" / "langkit.js"), "pseudo", str(src),
                        "--out", str(out), "--source", "en", "--locales", "en-XA,ar-XB"], check=True, stdout=subprocess.DEVNULL)
        return {code: json.loads((out / f"{code}.json").read_text()) for code in ("en-XA", "ar-XB")}


def pseudo(out):
    msgs, _, _ = english()
    out = Path(out).resolve()
    if SITE in out.parents or out == SITE:
        sys.exit("--pseudo writes outside the site, never into it")
    out.mkdir(parents=True, exist_ok=True)
    for item in SITE.iterdir():  # the shared files, by link
        dst = out / item.name
        if item.name.startswith(".") or item.name == "js" or dst.exists() or dst.is_symlink():
            continue
        os.symlink(item, dst)
    if (out / "js").is_symlink():
        (out / "js").unlink()
    (out / "js").mkdir(exist_ok=True)
    for item in (SITE / "js").iterdir():
        dst = out / "js" / item.name
        if dst.is_symlink() or dst.exists():
            dst.unlink()
        if item.name == "base.js":  # with the test languages listed, so the switcher shows
            three = json.dumps([["en", "English"], ["en-XA", "Ëñĝļîšĥ (accented)"], ["ar-XB", "RTL (test)"]], ensure_ascii=False)
            dst.write_text(re.sub(r"const LOCALES = \[.*?\];", lambda m: f"const LOCALES = {three};", item.read_text(), count=1))
        else:
            os.symlink(item, dst)
    tables = langkit_pseudo(msgs)
    for code, dir_ in (("en-XA", "ltr"), ("ar-XB", "rtl")):
        shutil.rmtree(out / code, ignore_errors=True)
        build_locale(code, dir_, tables[code], out, [{"code": "en"}, {"code": "en-XA"}, {"code": "ar-XB"}])
    print(f"i18n: en-XA and ar-XB in {out}")


def main():
    a = sys.argv[1:]
    if not a:
        msgs, _, stray = english()
        I18N.mkdir(exist_ok=True)
        (I18N / "en.json").write_text(dump(msgs))
        now = js_untranslated()  # the list only shrinks here; a line is added by hand, never by this
        old = {l for l in DEBT.read_text().splitlines() if l and not l.startswith("#")} if DEBT.exists() else set(now)
        DEBT.write_text(DEBT_HEAD + "".join(x + "\n" for x in now if x in old))
        print(f"i18n: wrote i18n/en.json, {len(msgs)} messages" + (f"; {len(stray)} loose words to fix" if stray else ""))
    elif a[0] == "--check":
        check()
    elif a[0] == "--build":
        locs = locales()
        for p in pages():
            p.write_text(M.with_alternates(p.read_text(), p.name, locs))
        for loc in locs[1:]:
            build_locale(loc["code"], loc.get("dir", "ltr"), json.loads((I18N / f"{loc['code']}.json").read_text()), SITE, locs)
            print(f"i18n: built {loc['code']}/")
    elif a[0] == "--pseudo" and len(a) == 2:
        pseudo(a[1])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
