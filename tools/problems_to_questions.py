"""Question track S8: draft concepts for the problems in content/problems/.

usage: python tools/problems_to_questions.py [--out content/questions/problems]

For each canonical problem (not a re-solve variant) writes
<out>/_draft-<slug>.yaml: a concept `problem.<slug>` with
- a pattern question (its prompt is the problem's own prompt; the answer is
  the problem's `patterns`; distractors from the vocabulary's `confusable`,
  their `why` to write),
- a complexity question on the solution (its header complexity mapped onto
  the canonical list, TODO where it isn't),
- a fill question over the solution's authored blanks (`# @blank` lines or
  `blanks:`), graded by the problem file's own deterministic tests,
- a parsons question over the solution, graded the same way.
The hidden preamble is the file's imports and helpers. `_` files are not
concepts: the content writers finish each draft (whys, prompts that don't
give the pattern away, trimming long parsons), rename it to <slug>.yaml and
validate it.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "grader"))

import yaml  # noqa: E402
from grader import COMPLEXITIES  # noqa: E402
from validate_snippets import DEFAULT_CONTENT, load_vocab, parse_snippet_file  # noqa: E402


class Block(str):
    pass


yaml.add_representer(Block, lambda d, s: d.represent_scalar("tag:yaml.org,2002:str", s, style="|"))
yaml.add_representer(
    str,
    lambda d, s: d.represent_scalar("tag:yaml.org,2002:str", s, style="|" if "\n" in s else None),
)

MARK = re.compile(r"^[ \t]*# @(prefill-start|prefill-end|type-start|type-end|tests)[ \t]*$")
BLANK_MARK = re.compile(r"\s+# @blank$")

SIMPLE = {
    "O(rows * cols)": "O(m·n)",
    "O(m * n)": "O(m·n)",
    "O(n^2)": "O(n²)",
    "O(n^3)": "O(n³)",
    "O(n * 2^n)": "O(n·2ⁿ)",
    "O(n * k)": "O(n·k)",
    "O(N log N)": "O(n log n)",
    "O(N)": "O(n)",
    "O(26)": "O(1)",
    "O(52)": "O(1)",
    "O(alphabet)": "O(1)",
    "O(n + m)": "O(m + n)",
    "O(max(n, m))": "O(m + n)",
    "O(N log k)": "O(n log k)",
    "O(n) besides the output": "O(n)",
    "O(1) besides the output": "O(1)",
    "O(1) besides sorting": "O(1)",
    "O(1): 81 cells": "O(1)",
    "O(V + E)": "O(V + E)",
}


def canonical(v: str | None) -> str:
    if not v:
        return "TODO"
    v = v.strip()
    v = SIMPLE.get(v, v)
    return v if v in COMPLEXITIES else f"TODO {v}"


def code(s: str) -> Block:
    return Block(s.rstrip() + "\n")


def sections(text: str) -> tuple[str, str]:
    """(preamble: imports and helpers before the solution, tests section)."""
    lines = text.split("\n")
    end_header = next(i for i, ln in enumerate(lines[1:], 1) if ln.strip() == "# ---")
    start = next(i for i, ln in enumerate(lines) if MARK.match(ln) and "prefill-start" in ln or ln.strip() == "# @type-start")
    tests_at = next(i for i, ln in enumerate(lines) if ln.strip() == "# @tests")
    return "\n".join(lines[end_header + 1 : start]).strip(), "\n".join(lines[tests_at + 1 :]).strip()


def deterministic_tests(tests: str) -> str:
    """The tests section without test functions that use randomness (they
    are the slow cross-checks; the spec keeps the hand-written cases)."""
    tree = ast.parse(tests)
    lines = tests.split("\n")
    drop: list[tuple[int, int]] = []
    for node in tree.body:
        if isinstance(node, ast.FunctionDef) and node.name.startswith("test_"):
            seg = "\n".join(lines[node.lineno - 1 : node.end_lineno])
            if "random" in seg or "rng" in seg:
                drop.append((node.lineno - 1, node.end_lineno))
    keep = [ln for i, ln in enumerate(lines) if not any(a <= i < b for a, b in drop)]
    out = "\n".join(keep)
    return re.sub(r"\n{3,}", "\n\n\n", out).strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(DEFAULT_CONTENT / "questions" / "problems"))
    args = ap.parse_args()
    vocab = load_vocab(DEFAULT_CONTENT)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    n = 0
    for path in sorted((DEFAULT_CONTENT / "problems").glob("*.py")):
        text = path.read_text(encoding="utf-8")
        parsed = parse_snippet_file(text, f"problems/{path.name}", vocab)
        if parsed.errors or not parsed.units:
            continue
        u = parsed.units[0]
        if u.get("variantOf") or u.get("drillType") == "resolve":
            continue
        slug = u["leetcode"]["slug"] if u.get("leetcode") else u["id"].split(".", 1)[1]
        preamble, tests = sections(text)
        tests = deterministic_tests(tests)
        solution = (u["prefill"] + "\n" + u["target"]) if u["prefill"] else u["target"]
        prefill_lines = u["prefill"].split("\n") if u["prefill"] else []
        target_lines = u["target"].split("\n")
        # fill: the authored blank lines (whole statements), else the blanks: substrings
        blank_lines = set(u.get("blankLines") or [])
        tpl_target = []
        for i, ln in enumerate(target_lines):
            if i in blank_lines and ln.strip():
                ind = len(ln) - len(ln.lstrip())
                tpl_target.append(" " * ind + "{{" + ln.strip() + "}}")
            else:
                tpl_target.append(ln)
        template = "\n".join(prefill_lines + tpl_target)
        if not blank_lines:
            for sub in u.get("blanks") or []:
                template = template.replace(sub, "{{" + sub + "}}", 1)
        patterns = [p for p in u.get("patterns") or [] if p in vocab["patterns"]]
        confusable = (vocab.get("confusable") or {}).get(patterns[0], []) if patterns else []
        distractors = [{"pattern": p, "why": "TODO"} for p in confusable if p not in patterns][:3]
        cx = u.get("complexity") or {}
        concept = {
            "id": f"problem.{slug}",
            "title": u["title"],
            "topic": u["topics"][0],
            "difficulty": u["difficulty"],
            "notes": (u.get("notes") or "TODO").strip(),
            "snippets": [u["id"]],
            "preamble": code(preamble) if preamble else "",
            "questions": [
                {
                    "id": "pattern",
                    "type": "pattern",
                    "prompt": (u.get("prompt") or "TODO").strip(),
                    "answer": patterns or ["TODO"],
                    "distractors": distractors,
                },
                {
                    "id": "complexity",
                    "type": "complexity",
                    "prompt": "Time and space of this solution?",
                    "code": code(solution),
                    "time": canonical(cx.get("time")),
                    "space": canonical(cx.get("space")),
                },
                {
                    "id": "fill",
                    "type": "fill",
                    "prompt": "Fill in the blanks so the solution passes its tests.",
                    "template": code(template),
                    "tests": code(tests),
                },
                {
                    "id": "order",
                    "type": "parsons",
                    "prompt": "Put the solution's lines in order.",
                    "answer": code(solution),
                    "distractors": [{"code": "TODO", "why": "TODO"}],
                    "tests": code(tests),
                },
            ],
        }
        (out / f"_draft-{slug}.yaml").write_text(
            "# Draft (S8): finish it (docs/QUESTION_FORMAT.md, .claude/skills/add-question),\n"
            f"# rename it to {slug}.yaml, validate it.\n"
            + yaml.dump(concept, sort_keys=False, allow_unicode=True, width=100),
            encoding="utf-8",
        )
        n += 1
    print(f"{n} problem drafts in {out.relative_to(ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
