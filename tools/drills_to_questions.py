"""Question track S6: drafts of every drill item as a question.

usage: python tools/drills_to_questions.py [--out content/questions/python]

For each drill set (content/drills/NN_name.py) writes
<out>/<set>/_draft.yaml: the set's hidden preamble and every item converted
to a question, code copied exactly. `_` files are not concepts, so drafts
never reach the app or the validator; the content writers split each draft
into concept files (2-6 drills per concept, each concept completed to at
least 3 questions in 2 types) and delete it. Mapping (S6):

- write -> write; predict -> predict (the prompt's fenced code becomes
  `code`); fix -> fix (fenced code -> `buggy`; `symptom` to write);
  translate -> write (the original stays in the prompt; `requires` /
  `forbids` to add where the prompt pins a technique).
- the question id is the drill item id, so `tools/build_migration.py` can
  write content/questions/_migration.yaml (old drill id -> question id).
"""

from __future__ import annotations

import argparse
import re
import sys
import textwrap
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import yaml  # noqa: E402
from validate_snippets import (  # noqa: E402
    DEFAULT_CONTENT,
    load_vocab,
    parse_snippet_file,
)

FENCE = re.compile(r"```[A-Za-z0-9_+-]*[ \t]*\n(.*?)\n[ \t]*```", re.DOTALL)


class Block(str):
    pass


def block(dumper, data):
    return dumper.represent_scalar("tag:yaml.org,2002:str", data, style="|")


def plain(dumper, data):
    style = "|" if "\n" in data else None
    return dumper.represent_scalar("tag:yaml.org,2002:str", data, style=style)


yaml.add_representer(Block, block)
yaml.add_representer(str, plain)


def code(s: str) -> Block:
    return Block(s.rstrip() + "\n")


def split_prompt(prompt: str) -> tuple[str, str | None]:
    """(text without the first fenced block, the block's code)."""
    m = FENCE.search(prompt or "")
    if not m:
        return (prompt or "").strip(), None
    text = (prompt[: m.start()] + prompt[m.end() :]).strip()
    return re.sub(r"\n{3,}", "\n\n", text), textwrap.dedent(m.group(1))


def convert(u: dict) -> dict:
    dt = u["drillType"]
    item = u["id"].rsplit(".", 1)[-1]
    q: dict = {"id": item}
    text, shown = split_prompt(u["prompt"] or "")
    spec = {}
    if u["expect"] is not None:
        spec["expect"] = u["expect"]
    if u["expectStdout"] is not None:
        spec["expect_stdout"] = u["expectStdout"]
    if u["check"] is not None:
        spec["check"] = u["check"]
    if dt == "predict":
        q["type"] = "predict"
        if text:
            q["prompt"] = text
        if u["prefill"]:
            q["setup"] = code(u["prefill"])
        q["code"] = code(shown or "")
        q["answer"] = u["target"].strip()
    elif dt == "fix":
        q["type"] = "fix"
        if text:
            q["prompt"] = text
        q["symptom"] = "TODO: what goes wrong (not where)"
        if u["prefill"]:
            q["setup"] = code(u["prefill"])
        q["buggy"] = code(shown or "")
        q["answer"] = code(u["target"])
        q.update(spec)
    else:
        q["type"] = "write"
        q["prompt"] = u["prompt"].strip()
        if u["prefill"]:
            q["setup"] = code(u["prefill"])
        q["answer"] = code(u["target"])
        q.update(spec)
        if dt == "translate":
            q["requires"] = ["TODO"]
    if u.get("difficulty"):
        q["difficulty"] = u["difficulty"]
    if u.get("tags"):
        q["tags"] = list(u["tags"])
    if u.get("notes"):
        q["notes"] = u["notes"]
    return q


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(DEFAULT_CONTENT / "questions" / "python"))
    args = ap.parse_args()
    vocab = load_vocab(DEFAULT_CONTENT)
    out = Path(args.out)
    total = 0
    for path in sorted((DEFAULT_CONTENT / "drills").glob("*.py")):
        parsed = parse_snippet_file(
            path.read_text(encoding="utf-8"), f"drills/{path.name}", vocab
        )
        if parsed.errors or not parsed.units:
            print(f"skipped {path.name}: {parsed.errors[:1]}", file=sys.stderr)
            continue
        set_id = parsed.units[0]["fileId"]  # drill.<set>
        folder = out / set_id.split(".", 1)[1]
        folder.mkdir(parents=True, exist_ok=True)
        draft = {
            "set": set_id,
            "title": parsed.units[0].get("fileTitle"),
            "topics": parsed.units[0]["topics"],
            "preamble": code(parsed.preamble) if parsed.preamble.strip() else "",
            "questions": [convert(u) for u in parsed.units],
        }
        (folder / "_draft.yaml").write_text(
            "# Draft (S6): every drill of this set as a question. Split it into concept\n"
            "# files (docs/QUESTION_FORMAT.md), keep each question's id, then delete this.\n"
            + yaml.dump(draft, sort_keys=False, allow_unicode=True, width=100),
            encoding="utf-8",
        )
        total += len(parsed.units)
        print(
            f"{folder.relative_to(ROOT).as_posix()}/_draft.yaml: {len(parsed.units)} drills"
        )
    print(f"{total} drills drafted")
    return 0


if __name__ == "__main__":
    sys.exit(main())
