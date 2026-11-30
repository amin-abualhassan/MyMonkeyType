"""Validates every snippet under content/ (docs/PLAN.md 3.4, docs/CONTENT_FORMAT.md).

usage:
  python tools/validate_snippets.py [files...]        validate all (or just these) files
  python tools/validate_snippets.py --dump [files...] print parsed units as JSON
  python tools/validate_snippets.py --dump-questions  print parsed concept files as JSON
  options: --content-dir DIR  (default: content/)

The header/region parsing mirrors app/src/content/parser.ts rule for rule;
tests/content-crosscheck.test.ts compares both on every file. Change both
together.
"""

from __future__ import annotations

import argparse
import ast
import hashlib
import importlib
import io
import json
import os
import re
import site
import subprocess
import sys
import tokenize
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONTENT = ROOT / "content"

# ---- settings -------------------------------------------------------------
TEST_TIMEOUT_S = float(os.environ.get("MMT_VALIDATE_TIMEOUT", "10"))
MIN_ASSERTS = 3
PROMPT_MAX_CHARS = 400
# comments allowed inside a typed region (everything else belongs in notes)
ALLOWED_COMMENT = re.compile(r"#\s*why:", re.IGNORECASE)
# tell-tale phrasing of copied LeetCode statements (case-insensitive)
COPIED_PHRASES = [
    "example 1",
    "constraints:",
    "input:",
    "output:",
    "follow up",
    "follow-up:",
    "you may assume that each input would have exactly one solution",
    "given an integer array nums",
    "given an array of integers nums",
    "given the root of a binary tree",
    "given a string s",
    "return the answer in any order",
    "notice that the solution set must not contain duplicate",
    "it is guaranteed that",
]

# ---- parser constants (keep in sync with parser.ts) -------------------------
TEXT_KEYS = {"title", "prompt", "notes"}
KINDS = [
    "idiom",
    "gotcha",
    "boilerplate",
    "data-structure",
    "algorithm",
    "pattern",
    "problem",
    "drill",
]
# Phase 2.5 syntax drills (keep in sync with types.ts)
DRILL_TYPES = ["write", "predict", "fix", "translate", "resolve"]
DRILL_ITEM_TYPES = ["write", "predict", "fix", "translate"]
MAX_ALTERNATIVES = 4
DIFFICULTIES = ["easy", "medium", "hard"]
HEADER_KEY = re.compile(r"^([A-Za-z_][A-Za-z0-9_-]*):(?: (.*)|)$")
MARKER = re.compile(
    r"^\s*# @(type-start|type-end|prefill-start|prefill-end|tests|item|setup|answer|alt)"
    r"(?: +(\S.*?))?\s*$"
)
# markers inside a drill item: its setup, its answer, accepted alternatives
SUB_MARKERS = {"setup", "answer", "alt"}
MARKER_LIKE = re.compile(r"^\s*#\s*@[A-Za-z]")
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$")
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
HEADER_KEYS = {
    "id",
    "title",
    "kind",
    "topics",
    "patterns",
    "structures",
    "difficulty",
    "sources",
    "tags",
    "leetcode",
    "complexity",
    "prompt",
    "notes",
    "variant_of",
    "related",
    "items",
    "blanks",
    "drill_type",
    "recall",
    # question track S5: techniques a solution from blank must use / avoid
    "requires",
    "forbids",
}
ITEM_KEYS = {
    "id",
    "title",
    "difficulty",
    "topics",
    "patterns",
    "structures",
    "sources",
    "tags",
    "leetcode",
    "complexity",
    "prompt",
    "notes",
    "related",
    "blanks",
    "drill_type",
    "expect",
    "expect_stdout",
    "check",
}
# a trailing "# @blank" marks a typed line as an authored cloze blank (P2-3)
BLANK_MARK_RE = re.compile(r"\s+# @blank$")
WORD_RE = re.compile(r"[A-Za-z0-9_]")


def balanced(s: str) -> bool:
    """Brackets and quotes balanced, quote-aware (mirror of parser.ts)."""
    stack: list[str] = []
    pairs = {")": "(", "]": "[", "}": "{"}
    quote = None
    i = 0
    while i < len(s):
        c = s[i]
        if quote:
            if c == "\\":
                i += 1
            elif c == quote:
                quote = None
        elif c in ("'", '"'):
            quote = c
        elif c in "([{":
            stack.append(c)
        elif c in pairs and (not stack or stack.pop() != pairs[c]):
            return False
        i += 1
    return not stack and quote is None


def whole_occurrences(text: str, needle: str) -> list[int]:
    """Start offsets where needle occurs without splitting a word."""
    out: list[int] = []
    if not needle:
        return out
    word_start = bool(WORD_RE.match(needle[0]))
    word_end = bool(WORD_RE.match(needle[-1]))
    at = text.find(needle)
    while at >= 0:
        end = at + len(needle)
        ok = not (word_start and at > 0 and WORD_RE.match(text[at - 1])) and not (
            word_end and end < len(text) and WORD_RE.match(text[end])
        )
        if ok:
            out.append(at)
        at = text.find(needle, at + 1)
    return out


def is_blank_list(v) -> bool:
    return is_str_list(v, 1) and all(x != "" for x in v)


def ensure_module(module: str, pip_name: str):
    try:
        return importlib.import_module(module)
    except ImportError:
        print(f"installing {pip_name} (pip install --user)...", file=sys.stderr)
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "--user", "--quiet", pip_name],
            check=True,
        )
        site.addsitedir(site.getusersitepackages())
        importlib.invalidate_caches()
        return importlib.import_module(module)


yaml = ensure_module("yaml", "pyyaml")

# question track (S2): concept files under content/questions/, proved by the
# shared grader (tools/grader/grader.py) in a process per file
sys.path.insert(0, str(Path(__file__).resolve().parent))
from questions import (  # noqa: E402
    cross_check_concepts,
    list_concept_files,
    parse_concept_file,
)

PROVE_FILE = Path(__file__).resolve().parent / "grader" / "prove_file.py"
PROVE_TIMEOUT_S = float(os.environ.get("MMT_PROVE_TIMEOUT", "120"))


@dataclass
class Problem:
    file: str
    line: int
    message: str


@dataclass
class Parsed:
    units: list[dict] = field(default_factory=list)
    errors: list[Problem] = field(default_factory=list)
    # (unit id, first file line, last file line) of each typed region, 1-based
    typed_ranges: list[tuple[str, int, int]] = field(default_factory=list)
    tests_line: int = 0
    # drill files: the code before the first item (imports, helper classes),
    # run before every item's setup
    preamble: str = ""


# ---- parser (mirror of parser.ts) ------------------------------------------
def indent_of(line: str) -> int:
    return len(line) - len(line.lstrip())


def region(lines: list[str], frm: int, to: int) -> tuple[list[str], int]:
    out = [ln.replace("\t", "    ").rstrip() for ln in lines[frm:to]]
    start = frm
    while out and out[0] == "":
        out.pop(0)
        start += 1
    while out and out[-1] == "":
        out.pop()
    return out, start


def dedent(groups: list[list[str]]) -> list[list[str]]:
    indents = [indent_of(ln) for g in groups for ln in g if ln != ""]
    low = min(indents) if indents else 0
    return [["" if ln == "" else ln[low:] for ln in g] for g in groups]


def hash_snippet(prefill: str, target: str) -> str:
    return hashlib.sha256(f"{prefill}\0{target}".encode()).hexdigest()


def measure(target: str) -> dict:
    lines = target.split("\n")
    chars = len(target)
    indent = sum(indent_of(ln) for ln in lines)
    return {"typedLines": len(lines), "chars": chars, "effectiveChars": chars - indent}


def is_str_list(v, min_len: int = 0) -> bool:
    return (
        isinstance(v, list) and len(v) >= min_len and all(isinstance(x, str) for x in v)
    )


def is_nonempty_str(v) -> bool:
    return isinstance(v, str) and len(v) >= 1


def check_leetcode(v) -> bool:
    return (
        isinstance(v, dict)
        and set(v) == {"id", "slug"}
        and isinstance(v["id"], int)
        and not isinstance(v["id"], bool)
        and v["id"] > 0
        and isinstance(v["slug"], str)
        and bool(SLUG_RE.match(v["slug"]))
    )


def check_complexity(v) -> bool:
    return (
        isinstance(v, dict)
        and set(v) == {"time", "space"}
        and is_nonempty_str(v["time"])
        and is_nonempty_str(v["space"])
    )


def check_item(item) -> list[str]:
    """Problems with one `items` entry (all reported on the items line)."""
    if not isinstance(item, dict):
        return ["item must be a mapping"]
    out = [f"unknown item key '{k}'" for k in item if k not in ITEM_KEYS]
    if not (isinstance(item.get("id"), str) and SLUG_RE.match(item["id"])):
        out.append("item id must be a slug")
    if not is_nonempty_str(item.get("title")):
        out.append("item title required")
    if "difficulty" in item and item["difficulty"] not in DIFFICULTIES:
        out.append("bad item difficulty")
    if "topics" in item and not is_str_list(item["topics"], 1):
        out.append("item topics must be a non-empty list")
    for k in ("patterns", "structures", "sources", "tags"):
        if k in item and not is_str_list(item[k]):
            out.append(f"item {k} must be a list")
    if "leetcode" in item and not check_leetcode(item["leetcode"]):
        out.append("bad item leetcode")
    if "complexity" in item and not check_complexity(item["complexity"]):
        out.append("bad item complexity")
    for k in ("prompt", "notes"):
        if k in item and not is_nonempty_str(item[k]):
            out.append(f"item {k} must be non-empty text")
    if "related" in item and not (
        is_str_list(item["related"]) and all(ID_RE.match(x) for x in item["related"])
    ):
        out.append("bad item related")
    if "blanks" in item and not is_blank_list(item["blanks"]):
        out.append("item blanks must be a non-empty list of text")
    if "drill_type" in item and item["drill_type"] not in DRILL_TYPES:
        out.append("bad item drill_type")
    for k in ("expect", "expect_stdout", "check"):
        if k in item and not is_nonempty_str(item[k]):
            out.append(f"item {k} must be non-empty text (quote it)")
    return out


def check_header(values: dict, err, line) -> None:
    for k in values:
        if k not in HEADER_KEYS:
            err(line(k), f"unknown header key '{k}'")
    for k in ("id", "title", "kind", "topics", "difficulty"):
        if k not in values:
            err(1, f"{k}: required")
    v = values
    if "id" in v and not (isinstance(v["id"], str) and ID_RE.match(v["id"])):
        err(line("id"), "id must be dotted lowercase-kebab segments")
    if "title" in v and not is_nonempty_str(v["title"]):
        err(line("title"), "title must not be empty")
    if "kind" in v and v["kind"] not in KINDS:
        err(line("kind"), f"kind must be one of {KINDS}")
    if "topics" in v and not is_str_list(v["topics"], 1):
        err(line("topics"), "topics must be a non-empty list")
    for k in ("patterns", "structures", "sources", "tags"):
        if k in v and not is_str_list(v[k]):
            err(line(k), f"{k} must be a list")
    if "difficulty" in v and v["difficulty"] not in DIFFICULTIES:
        err(line("difficulty"), f"difficulty must be one of {DIFFICULTIES}")
    if "leetcode" in v and not check_leetcode(v["leetcode"]):
        err(line("leetcode"), "leetcode must be {id: <int>, slug: <slug>}")
    if "complexity" in v and not check_complexity(v["complexity"]):
        err(line("complexity"), "complexity must be {time: ..., space: ...}")
    for k in ("prompt", "notes"):
        if k in v and not is_nonempty_str(v[k]):
            err(line(k), f"{k} must not be empty")
    if "variant_of" in v and not (
        isinstance(v["variant_of"], str) and ID_RE.match(v["variant_of"])
    ):
        err(line("variant_of"), "variant_of must be an id")
    if "related" in v and not (
        is_str_list(v["related"]) and all(ID_RE.match(x) for x in v["related"])
    ):
        err(line("related"), "related must be a list of ids")
    if "blanks" in v and not is_blank_list(v["blanks"]):
        err(line("blanks"), "blanks must be a non-empty list of text")
    if "drill_type" in v and v["drill_type"] not in DRILL_TYPES:
        err(line("drill_type"), f"drill_type must be one of {DRILL_TYPES}")
    if "recall" in v and not isinstance(v["recall"], bool):
        err(line("recall"), "recall must be true or false")
    for k in ("requires", "forbids"):
        if k in v and not is_blank_list(v[k]):
            err(line(k), f"{k} must be a non-empty list of text")
    if "items" in v:
        items = v["items"]
        if not (isinstance(items, list) and len(items) >= 1):
            err(line("items"), "items must be a non-empty list")
        else:
            for item in items:
                for msg in check_item(item):
                    err(line("items"), msg)


def parse_snippet_file(raw: str, file: str, vocab: dict) -> Parsed:
    res = Parsed()

    def err(line: int, message: str) -> None:
        res.errors.append(Problem(file, line, message))

    lines = raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    if lines and lines[-1] == "":
        lines.pop()

    if (lines[0] if lines else "").rstrip() != "# ---":
        err(1, "file must start with a '# ---' header line")
        return res
    end = -1
    for i in range(1, len(lines)):
        if lines[i].rstrip() == "# ---":
            end = i
            break
    if end < 0:
        err(1, "header is not closed by a '# ---' line")
        return res

    entries: list[dict] = []
    for i in range(1, end):
        raw_line = lines[i].rstrip()
        if raw_line == "#":
            content = ""
        elif raw_line.startswith("# "):
            content = raw_line[2:]
        else:
            err(i + 1, "header lines must start with '# '")
            continue
        m = HEADER_KEY.match(content)
        if m:
            key = m.group(1)
            if any(e["key"] == key for e in entries):
                err(i + 1, f"duplicate header key '{key}'")
                continue
            entries.append(
                {
                    "key": key,
                    "line": i + 1,
                    "first": (m.group(2) or "").strip(),
                    "cont": [],
                }
            )
        elif content == "" or content.startswith(" "):
            if entries:
                entries[-1]["cont"].append(content)
            else:
                err(i + 1, "continuation line before any header key")
        else:
            err(i + 1, f"unexpected header line: {content}")

    values: dict = {}
    line_of: dict[str, int] = {}
    for e in entries:
        key = e["key"]
        line_of[key] = e["line"]
        if key in TEXT_KEYS:
            parts = [
                p for p in [e["first"], *(c.strip() for c in e["cont"])] if p != ""
            ]
            text = " ".join(parts)
            if len(text) >= 2 and text.startswith('"') and text.endswith('"'):
                try:
                    values[key] = json.loads(text)
                except json.JSONDecodeError:
                    err(e["line"], f"invalid quoted text for '{key}'")
            else:
                values[key] = text
            continue
        first = f" {e['first']}" if e["first"] else ""
        yaml_text = f"{key}:{first}\n" + "\n".join(e["cont"])
        try:
            doc = yaml.safe_load(yaml_text)
            values[key] = (doc or {}).get(key)
        except yaml.YAMLError as ex:
            err(e["line"], f"invalid YAML for '{key}': {ex}")
    if res.errors:
        return res

    def line(k: str) -> int:
        return line_of.get(k, 1)

    check_header(values, err, line)
    if res.errors:
        return res
    header = values

    # ---- vocabulary and category ----
    def check_terms(key: str, terms, allowed: list[str]) -> None:
        for t in terms or []:
            if t not in allowed:
                err(line(key), f"unknown {key} term '{t}' (content/_vocab.yaml)")

    check_terms("topics", header.get("topics"), vocab["topics"])
    check_terms("patterns", header.get("patterns"), vocab["patterns"])
    check_terms("structures", header.get("structures"), vocab["structures"])
    check_terms("sources", header.get("sources"), vocab["sources"])
    for item in header.get("items") or []:
        check_terms("items", item.get("topics"), vocab["topics"])
        check_terms("items", item.get("patterns"), vocab["patterns"])
        check_terms("items", item.get("structures"), vocab["structures"])
        check_terms("items", item.get("sources"), vocab["sources"])

    parts = file.split("/")
    category = parts[0] if len(parts) >= 2 else ""
    if not category:
        err(1, "snippet files must live in a category folder")
    elif category not in vocab["categories"]:
        err(1, f"unknown category folder '{category}'")
    elif vocab["categories"][category] != header["kind"]:
        err(
            line("kind"),
            f"kind must be '{vocab['categories'][category]}' in {category}/",
        )
    if header["kind"] == "problem":
        if "prompt" not in header:
            err(1, "problems need a 'prompt'")
        if "leetcode" not in header:
            err(1, "problems need 'leetcode'")
    # ---- drills (Phase 2.5) ----
    items_line = line("items")
    type_line = line("drill_type")
    if header["kind"] == "drill":
        if not header.get("items"):
            err(1, "drill files list their drills in 'items'")
        if "drill_type" in header and header["drill_type"] not in DRILL_ITEM_TYPES:
            err(
                type_line,
                f"drill_type '{header['drill_type']}' is for problem variants",
            )
        for item in header.get("items") or []:
            dt = item.get("drill_type", header.get("drill_type"))
            if dt is None:
                err(items_line, f"drill '{item['id']}' needs a drill_type")
            elif dt not in DRILL_ITEM_TYPES:
                err(
                    items_line,
                    f"drill '{item['id']}': drill_type '{dt}' is for problem variants",
                )
            if item.get("prompt", header.get("prompt")) is None:
                err(items_line, f"drill '{item['id']}' needs a prompt")
            if not (
                item.get("expect") or item.get("expect_stdout") or item.get("check")
            ):
                err(
                    items_line,
                    f"drill '{item['id']}' needs expect, expect_stdout or check",
                )
    else:
        for item in header.get("items") or []:
            if any(
                k in item for k in ("drill_type", "expect", "expect_stdout", "check")
            ):
                err(
                    items_line,
                    f"item '{item['id']}': drill fields are only for kind: drill",
                )
        if (header.get("requires") or header.get("forbids")) and header[
            "kind"
        ] != "problem":
            err(
                line("requires" if header.get("requires") else "forbids"),
                "requires / forbids are for problems (solve from blank)",
            )
        if "drill_type" in header:
            if header["kind"] != "problem" or header["drill_type"] != "resolve":
                err(
                    type_line,
                    "drill_type outside drills/ can only be 'resolve' (a problem variant)",
                )
            elif "variant_of" not in header:
                err(type_line, "a resolve variant needs variant_of")
            elif header.get("recall") is not True:
                err(type_line, "a resolve variant needs recall: true")

    # ---- markers ----
    markers: list[dict] = []
    tests_index = -1
    for i in range(end + 1, len(lines)):
        m = MARKER.match(lines[i])
        if m:
            markers.append({"name": m.group(1), "arg": m.group(2), "index": i})
            if m.group(1) == "tests":
                tests_index = i
                break
        elif MARKER_LIKE.match(lines[i]):
            err(i + 1, f"malformed marker: {lines[i].strip()}")
    if tests_index < 0:
        err(1, "missing '# @tests' marker")
    res.tests_line = tests_index + 1

    single: dict[str, dict] = {}
    for mk in markers:
        if mk["name"] == "item":
            if mk["arg"] is None:
                err(mk["index"] + 1, "'# @item' needs an item id")
            continue
        if mk["name"] in SUB_MARKERS:
            if mk["arg"] is not None:
                err(mk["index"] + 1, f"'# @{mk['name']}' takes no argument")
            if header["kind"] != "drill" or not header.get("items"):
                err(
                    mk["index"] + 1,
                    f"'# @{mk['name']}' is only for items of drill files (kind: drill)",
                )
            continue
        if mk["arg"] is not None:
            err(mk["index"] + 1, f"'# @{mk['name']}' takes no argument")
        if mk["name"] in single:
            err(mk["index"] + 1, f"duplicate '# @{mk['name']}'")
        else:
            single[mk["name"]] = mk
    item_markers = [mk for mk in markers if mk["name"] == "item"]
    type_start = single.get("type-start")
    type_end = single.get("type-end")
    pre_start = single.get("prefill-start")
    pre_end = single.get("prefill-end")
    items = header.get("items")

    if items and not item_markers:
        err(line("items"), "'items' listed but no '# @item' markers")
    if not items and item_markers:
        err(item_markers[0]["index"] + 1, "'# @item' markers need an 'items' header")
    if items and item_markers:
        want = [it["id"] for it in items]
        got = [mk["arg"] or "" for mk in item_markers]
        if len(want) != len(got):
            err(
                line("items"),
                f"'items' lists {len(want)} items but the file has {len(got)} '# @item' markers",
            )
        else:
            for k, wid in enumerate(want):
                if got[k] != wid:
                    err(
                        item_markers[k]["index"] + 1,
                        f"'# @item {got[k]}' does not match items[{k}] '{wid}'",
                    )
        for mk in (type_start, type_end, pre_start, pre_end):
            if mk:
                err(
                    mk["index"] + 1,
                    "files with '# @item' can't use type/prefill markers",
                )
    if bool(type_start) != bool(type_end):
        err(
            (type_start or type_end)["index"] + 1,
            "'# @type-start' and '# @type-end' come as a pair",
        )
    elif type_start and type_end and type_start["index"] > type_end["index"]:
        err(type_end["index"] + 1, "'# @type-end' comes before '# @type-start'")
    if bool(pre_start) != bool(pre_end):
        err(
            (pre_start or pre_end)["index"] + 1,
            "'# @prefill-start' and '# @prefill-end' come as a pair",
        )
    elif pre_start and pre_end:
        if not type_start:
            err(pre_start["index"] + 1, "a prefill needs a '# @type-start' region")
        if pre_start["index"] > pre_end["index"]:
            err(
                pre_end["index"] + 1, "'# @prefill-end' comes before '# @prefill-start'"
            )
        elif type_start and pre_end["index"] + 1 != type_start["index"]:
            err(
                pre_end["index"] + 1,
                "'# @prefill-end' must be directly followed by '# @type-start'",
            )
    if res.errors:
        return res

    # ---- drill items: setup, answer, alternatives (line ranges [from, to)) ----
    item_parts: list[dict] = []
    if items:
        bounds = [mk["index"] for mk in item_markers] + [tests_index]

        def blank_between(a: int, b: int) -> bool:
            return all(ln.strip() == "" for ln in lines[a:b])

        for k in range(len(items)):
            frm, to = bounds[k], bounds[k + 1]
            subs = [
                mk
                for mk in markers
                if mk["name"] in SUB_MARKERS and frm < mk["index"] < to
            ]
            setup_mk = answer_mk = None
            alts: list[dict] = []
            for mk in subs:
                if mk["name"] == "setup":
                    if setup_mk or answer_mk or alts:
                        err(mk["index"] + 1, "'# @setup' must come first in an item")
                    elif not blank_between(frm + 1, mk["index"]):
                        err(
                            mk["index"] + 1, "'# @setup' must directly follow '# @item'"
                        )
                    else:
                        setup_mk = mk
                elif mk["name"] == "answer":
                    if answer_mk:
                        err(mk["index"] + 1, "duplicate '# @answer'")
                    elif alts:
                        err(mk["index"] + 1, "'# @answer' must come before '# @alt'")
                    else:
                        answer_mk = mk
                else:
                    alts.append(mk)
            if setup_mk and not answer_mk:
                err(
                    setup_mk["index"] + 1,
                    "'# @setup' needs an '# @answer' marker after it",
                )
            if (
                answer_mk
                and not setup_mk
                and not blank_between(frm + 1, answer_mk["index"])
            ):
                err(
                    answer_mk["index"] + 1,
                    "code before '# @answer' needs a '# @setup' marker",
                )
            if len(alts) > MAX_ALTERNATIVES:
                err(
                    alts[MAX_ALTERNATIVES]["index"] + 1,
                    f"at most {MAX_ALTERNATIVES} '# @alt' per item",
                )
            answer_from = answer_mk["index"] + 1 if answer_mk else frm + 1
            answer_to = alts[0]["index"] if alts else to
            item_parts.append(
                {
                    "setup": (setup_mk["index"] + 1, answer_mk["index"])
                    if setup_mk and answer_mk
                    else None,
                    "answer": (answer_from, answer_to),
                    "alts": [
                        {
                            "from": mk["index"] + 1,
                            "to": alts[j + 1]["index"] if j + 1 < len(alts) else to,
                            "marker": mk["index"],
                        }
                        for j, mk in enumerate(alts)
                    ],
                }
            )
    if res.errors:
        return res
    if items:
        res.preamble = "\n".join(lines[end + 1 : item_markers[0]["index"]])

    # ---- regions -> units ----
    def base_meta(h: dict, fallback: dict | None) -> dict:
        def pick(k, default):
            if k in h:
                return h[k]
            return fallback[k] if fallback is not None else default

        return {
            "title": h.get("title", fallback["title"] if fallback else ""),
            "kind": fallback["kind"] if fallback else h["kind"],
            "topics": pick("topics", []),
            "patterns": pick("patterns", []),
            "structures": pick("structures", []),
            "difficulty": pick("difficulty", "easy"),
            "sources": pick("sources", []),
            "tags": pick("tags", []),
            "leetcode": pick("leetcode", None),
            "complexity": pick("complexity", None),
            "prompt": pick("prompt", None),
            "notes": pick("notes", None),
            "variantOf": fallback["variantOf"] if fallback else h.get("variant_of"),
            "related": pick("related", []),
        }

    file_meta = base_meta(header, None)
    folder = "/".join(parts[:-1])

    file_drill = {
        "drillType": header.get("drill_type"),
        "recall": header["kind"] == "drill" or header.get("recall") is True,
        "expect": None,
        "expectStdout": None,
        "check": None,
    }

    def make_unit(
        meta,
        uid,
        item_id,
        prefill_lines,
        typed_lines,
        start,
        blank_list,
        drill=None,
        alts=(),
    ):
        drill = drill if drill is not None else file_drill
        if not typed_lines:
            err(start + 1, f"typed region of '{uid}' is empty")
            return None
        for ln in prefill_lines:
            if BLANK_MARK_RE.search(ln):
                err(1, "'# @blank' only marks typed lines, not the prefill")
        # authored blank lines (P2-3): the marker is never part of the target
        blank_lines: list[int] = []
        stripped: list[str] = []
        for i, ln in enumerate(typed_lines):
            if not BLANK_MARK_RE.search(ln):
                stripped.append(ln)
                continue
            code = BLANK_MARK_RE.sub("", ln)
            blank_lines.append(i)
            if not balanced(code.strip()):
                err(
                    start + i + 1,
                    "an authored blank line needs balanced brackets and quotes",
                )
            stripped.append(code)
        pre, tgt = dedent([prefill_lines, stripped])
        prefill = "\n".join(pre)
        target = "\n".join(tgt)
        res.typed_ranges.append((uid, start + 1, start + len(typed_lines)))
        blanks = [b for b in (blank_list or []) if whole_occurrences(target, b)]

        # accepted alternatives: never empty, never a repeat, never a prefix
        # of another answer, with either quote style (mirror of parser.ts)
        def same_quotes(t: str) -> str:
            return t.replace("'", '"')

        alternatives: list[str] = []
        for j, alt in enumerate(alts):
            if not alt["lines"]:
                err(alt["marker"] + 1, f"alternative {j + 1} of '{uid}' is empty")
                continue
            text = "\n".join(dedent([prefill_lines, alt["lines"]])[1])
            res.typed_ranges.append(
                (uid, alt["start"] + 1, alt["start"] + len(alt["lines"]))
            )
            q = same_quotes(text)
            clash = next(
                (
                    o
                    for o in [target, *alternatives]
                    if same_quotes(o).startswith(q) or q.startswith(same_quotes(o))
                ),
                None,
            )
            if clash is not None:
                err(
                    alt["marker"] + 1,
                    f"alternative {j + 1} of '{uid}' repeats another answer"
                    if same_quotes(clash) == q
                    else f"alternative {j + 1} of '{uid}' and another answer are "
                    "prefixes of each other",
                )
            alternatives.append(text)
        return {
            **meta,
            "blanks": blanks,
            "blankLines": blank_lines,
            "id": uid,
            "fileId": header["id"],
            "itemId": item_id,
            "category": category,
            "path": folder,
            "file": file,
            "prefill": prefill,
            "target": target,
            **measure(target),
            "hasPrefill": prefill != "",
            "hash": hash_snippet(prefill, target),
            "startLine": start + 1,
            **drill,
            "alternatives": alternatives,
            "fileTitle": header["title"],
            **({"requires": header["requires"]} if header.get("requires") else {}),
            **({"forbids": header["forbids"]} if header.get("forbids") else {}),
        }

    file_blanks = header.get("blanks")
    units = []
    if items:
        for k, item in enumerate(items):
            parts = item_parts[k]
            typed, start = region(lines, *parts["answer"])
            setup = region(lines, *parts["setup"])[0] if parts["setup"] else []
            if parts["setup"] and not setup:
                err(
                    parts["setup"][0],
                    f"setup of '{header['id']}.{item['id']}' is empty",
                )
            alts = []
            for a in parts["alts"]:
                alt_lines, alt_start = region(lines, a["from"], a["to"])
                alts.append(
                    {"lines": alt_lines, "start": alt_start, "marker": a["marker"]}
                )
            units.append(
                make_unit(
                    base_meta(item, file_meta),
                    f"{header['id']}.{item['id']}",
                    item["id"],
                    setup,
                    typed,
                    start,
                    item.get("blanks", file_blanks),
                    {
                        "drillType": item.get("drill_type", header.get("drill_type")),
                        "recall": file_drill["recall"],
                        "expect": item.get("expect"),
                        "expectStdout": item.get("expect_stdout"),
                        "check": item.get("check"),
                    },
                    alts,
                )
            )
    elif type_start and type_end:
        typed, start = region(lines, type_start["index"] + 1, type_end["index"])
        prefill = (
            region(lines, pre_start["index"] + 1, pre_end["index"])[0]
            if pre_start and pre_end
            else []
        )
        units.append(
            make_unit(file_meta, header["id"], None, prefill, typed, start, file_blanks)
        )
    else:
        typed, start = region(lines, end + 1, tests_index)
        units.append(
            make_unit(file_meta, header["id"], None, [], typed, start, file_blanks)
        )

    # every authored blank must occur (as whole tokens) and be balanced
    def check_blanks(lst, ln: int, targets: list[str]) -> None:
        for b in lst or []:
            if not balanced(b):
                err(ln, f"blank '{b}' needs balanced brackets and quotes")
            elif not any(whole_occurrences(t, b) for t in targets):
                err(ln, f"blank '{b}' does not occur in the typed code")

    made = [u for u in units if u is not None]
    if items:
        for item in items:
            t = [u["target"] for u in made if u["itemId"] == item["id"]]
            check_blanks(item.get("blanks"), line("items"), t)
        if not all("blanks" in it for it in items):
            own = {it["id"] for it in items if "blanks" in it}
            check_blanks(
                file_blanks,
                line("blanks"),
                [u["target"] for u in made if u["itemId"] not in own],
            )
    else:
        check_blanks(file_blanks, line("blanks"), [u["target"] for u in made])
    if res.errors:
        res.units = []
        res.typed_ranges = []
    else:
        res.units = [u for u in units if u is not None]
    return res


def cross_check(units: list[dict]) -> list[Problem]:
    """Mirror of crossCheck() in indexer.ts."""
    problems: list[Problem] = []
    owner: dict[str, str] = {}

    def claim(uid: str, file: str) -> None:
        prev = owner.get(uid)
        if prev is not None and prev != file:
            problems.append(Problem(file, 1, f"id '{uid}' is already used by {prev}"))
        else:
            owner[uid] = file

    seen_files: set[str] = set()
    for u in units:
        if u["file"] not in seen_files:
            seen_files.add(u["file"])
            claim(u["fileId"], u["file"])
        if u["itemId"] is not None:
            claim(u["id"], u["file"])
    known = set(owner)
    for u in units:
        for ref in [u["variantOf"], *u["related"]]:
            if ref is not None and ref not in known:
                problems.append(
                    Problem(u["file"], 1, f"'{u['id']}' refers to unknown id '{ref}'")
                )
    return problems


# ---- validator-only checks -------------------------------------------------
TEST_RUNNER = r"""
import runpy, sys, traceback
ns = runpy.run_path(sys.argv[1], run_name="snippet_under_test")
tests = [(n, f) for n, f in ns.items() if n.startswith("test_") and callable(f)]
if not tests:
    print("no test_* functions found")
    sys.exit(3)
failed = 0
for name, fn in tests:
    try:
        fn()
    except BaseException:
        failed += 1
        print(f"FAILED {name}:")
        traceback.print_exc(limit=-2, file=sys.stdout)
print(f"ran {len(tests)} test(s), {failed} failed")
sys.exit(1 if failed else 0)
"""


def style_problems(path: Path, rel: str, raw_bytes: bytes) -> list[Problem]:
    out: list[Problem] = []
    if b"\r" in raw_bytes:
        line = raw_bytes[: raw_bytes.index(b"\r")].count(b"\n") + 1
        out.append(Problem(rel, line, "CRLF line endings (files must be LF)"))
    if raw_bytes and not raw_bytes.endswith(b"\n"):
        out.append(Problem(rel, raw_bytes.count(b"\n") + 1, "missing final newline"))
    text = raw_bytes.decode("utf-8", errors="replace").replace("\r", "")
    for n, ln in enumerate(text.split("\n"), start=1):
        if "\t" in ln:
            out.append(Problem(rel, n, "tab character (use 4 spaces)"))
        if ln != ln.rstrip():
            out.append(Problem(rel, n, "trailing whitespace"))
    try:
        for tok in tokenize.generate_tokens(io.StringIO(text).readline):
            if tok.type == tokenize.INDENT and len(tok.string) % 4 != 0:
                out.append(
                    Problem(rel, tok.start[0], "indentation is not a multiple of 4")
                )
    except (tokenize.TokenError, IndentationError, SyntaxError):
        pass  # py_compile reports it
    return out


def comment_problems(rel: str, text: str, parsed: Parsed) -> list[Problem]:
    out: list[Problem] = []
    try:
        tokens = list(tokenize.generate_tokens(io.StringIO(text).readline))
    except (tokenize.TokenError, SyntaxError):
        return out
    for tok in tokens:
        if tok.type != tokenize.COMMENT:
            continue
        line = tok.start[0]
        for uid, first, last in parsed.typed_ranges:
            if (
                first <= line <= last
                and not ALLOWED_COMMENT.match(tok.string)
                and tok.string != "# @blank"
            ):
                out.append(
                    Problem(
                        rel,
                        line,
                        f"comment inside typed region of '{uid}' (move it to notes)",
                    )
                )
    return out


CROSSCHECK_MIN_CASES = 200


def has_crosscheck(text: str, parsed: Parsed) -> bool:
    """P2-7: a randomised cross-check in the tests section: a `brute...`
    reference, a seeded `random.Random(<int>)` (or `random.seed(<int>)`) and a
    loop over `range(N)` with N >= 200."""
    tests_src = "\n".join(text.split("\n")[parsed.tests_line :])
    try:
        tree = ast.parse(tests_src)
    except SyntaxError:
        return False
    brute = seeded = enough = False
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef) and node.name.startswith("brute"):
            brute = True
        if (
            isinstance(node, ast.Call)
            and isinstance(node.func, ast.Attribute)
            and isinstance(node.func.value, ast.Name)
            and node.func.value.id == "random"
            and node.func.attr in ("Random", "seed")
            and node.args
            and isinstance(node.args[0], ast.Constant)
            and isinstance(node.args[0].value, int)
        ):
            seeded = True
        if (
            isinstance(node, ast.For)
            and isinstance(node.iter, ast.Call)
            and isinstance(node.iter.func, ast.Name)
            and node.iter.func.id == "range"
            and node.iter.args
        ):
            last = node.iter.args[0] if len(node.iter.args) == 1 else node.iter.args[1]
            if (
                isinstance(last, ast.Constant)
                and isinstance(last.value, int)
                and last.value >= CROSSCHECK_MIN_CASES
            ):
                enough = True
    return brute and seeded and enough


def technique_problems(rel: str, parsed: Parsed) -> list[Problem]:
    """S5: a problem's `requires` / `forbids` hold for its own solution (the
    grader's rule, so solve from blank can't ask for what the standard
    answer doesn't do)."""
    from grader import technique_problem  # tools/grader is on sys.path via questions.py

    out: list[Problem] = []
    for u in parsed.units:
        req, forb = u.get("requires") or [], u.get("forbids") or []
        if not req and not forb:
            continue
        v = technique_problem(u["target"], req, forb)
        if v is not None:
            out.append(
                Problem(rel, u["startLine"], f"its own solution fails: {v['reason']}")
            )
    return out


def prefill_problems(rel: str, parsed: Parsed) -> list[Problem]:
    """P2-7: every problem has a prefill (the signature, read-only)."""
    return [
        Problem(rel, 1, f"problem '{u['id']}' needs a prefill (the signature)")
        for u in parsed.units
        if u["kind"] == "problem" and not u["hasPrefill"]
    ]


def assert_problems(rel: str, text: str, parsed: Parsed) -> list[Problem]:
    tests_src = "\n".join(text.split("\n")[parsed.tests_line :])
    try:
        tree = ast.parse(tests_src)
    except SyntaxError:
        return []
    n = sum(isinstance(node, ast.Assert) for node in ast.walk(tree))
    if n < MIN_ASSERTS:
        return [
            Problem(
                rel,
                parsed.tests_line,
                f"tests have {n} assert(s); need at least {MIN_ASSERTS}",
            )
        ]
    return []


def prompt_problems(rel: str, parsed: Parsed) -> list[Problem]:
    out: list[Problem] = []
    for u in parsed.units:
        prompt = u["prompt"]
        if prompt is None:
            continue
        if len(prompt) > PROMPT_MAX_CHARS:
            out.append(
                Problem(
                    rel,
                    1,
                    f"prompt of '{u['id']}' is {len(prompt)} chars (max {PROMPT_MAX_CHARS})",
                )
            )
        low = prompt.lower()
        for phrase in COPIED_PHRASES:
            if phrase in low:
                out.append(
                    Problem(rel, 1, f"prompt of '{u['id']}' looks copied ('{phrase}')")
                )
    return out


def run_tests(path: Path, rel: str) -> list[Problem]:
    try:
        proc = subprocess.run(
            [sys.executable, "-c", TEST_RUNNER, str(path)],
            capture_output=True,
            check=False,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=TEST_TIMEOUT_S,
            env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"},
            cwd=str(path.parent),
        )
    except subprocess.TimeoutExpired:
        return [Problem(rel, 1, f"tests timed out after {TEST_TIMEOUT_S}s")]
    if proc.returncode == 0:
        return []
    detail = (proc.stdout + proc.stderr).strip().splitlines()[-12:]
    return [Problem(rel, 1, "tests failed:\n      " + "\n      ".join(detail))]


DRILL_RUNNER = Path(__file__).resolve().parent / "drill_runner.py"


def has_test_functions(text: str, parsed: Parsed) -> bool:
    tests_src = "\n".join(text.split("\n")[parsed.tests_line :])
    try:
        tree = ast.parse(tests_src)
    except SyntaxError:
        return False
    return any(
        isinstance(n, ast.FunctionDef) and n.name.startswith("test_") for n in tree.body
    )


def is_drill_file(parsed: Parsed) -> bool:
    return any(u["kind"] == "drill" for u in parsed.units)


def drill_spec(parsed: Parsed) -> dict:
    """What tools/drill_runner.py needs to check a drill file's items."""
    return {
        "preamble": parsed.preamble,
        "items": [
            {
                "id": u["id"],
                "drillType": u["drillType"],
                "prompt": u["prompt"],
                "setup": u["prefill"],
                "answer": u["target"],
                "alternatives": u["alternatives"],
                "expect": u["expect"],
                "expectStdout": u["expectStdout"],
                "check": u["check"],
            }
            for u in parsed.units
        ],
    }


def run_drill_checks(rel: str, parsed: Parsed) -> list[Problem]:
    """D2.3: every drill item checked in its own namespace (drill_runner.py)."""
    import tempfile

    line_of = {u["id"]: u["startLine"] for u in parsed.units}
    with tempfile.TemporaryDirectory() as tmp:
        spec = Path(tmp) / "spec.json"
        spec.write_text(json.dumps(drill_spec(parsed)), encoding="utf-8")
        try:
            proc = subprocess.run(
                [sys.executable, str(DRILL_RUNNER), str(spec)],
                capture_output=True,
                check=False,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=TEST_TIMEOUT_S * 2,
                env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"},
                cwd=tmp,
            )
        except subprocess.TimeoutExpired:
            return [
                Problem(rel, 1, f"drill checks timed out after {TEST_TIMEOUT_S * 2}s")
            ]
    out: list[Problem] = []
    for ln in proc.stdout.splitlines():
        try:
            rec = json.loads(ln)
        except json.JSONDecodeError:
            continue
        out.append(
            Problem(
                rel, line_of.get(rec["id"], 1), f"drill '{rec['id']}': {rec['message']}"
            )
        )
    if proc.returncode not in (0, 1) or (proc.returncode == 1 and not out):
        detail = (proc.stdout + proc.stderr).strip().splitlines()[-12:]
        out.append(
            Problem(rel, 1, "drill checks failed:\n      " + "\n      ".join(detail))
        )
    return out


CANONICAL_RUNNER = r"""
import ast, sys, traceback
canonical, variant = sys.argv[1], sys.argv[2]
def load(path):
    g = {"__name__": "snippet_under_test"}
    src = open(path, encoding="utf-8").read()
    exec(compile(src, path, "exec"), g)
    return g, ast.parse(src)
g, _ = load(canonical)
v, vtree = load(variant)
# the variant's own classes and functions stand in for the canonical ones
names = [
    n.name
    for n in vtree.body
    if isinstance(n, (ast.ClassDef, ast.FunctionDef))
    and not n.name.startswith(("test_", "brute"))
]
for name in names:
    if name in g:
        g[name] = v[name]
tests = [(n, f) for n, f in list(g.items()) if n.startswith("test_") and callable(f)]
failed = 0
for name, fn in tests:
    try:
        fn()
    except BaseException:
        failed += 1
        print(f"FAILED canonical {name}:")
        traceback.print_exc(limit=-2, file=sys.stdout)
print(f"ran {len(tests)} canonical test(s), {failed} failed")
sys.exit(1 if failed or not tests else 0)
"""


def run_canonical_tests(path: Path, rel: str, canonical: Path) -> list[Problem]:
    """D3.3: a re-solve variant also passes its canonical problem's tests."""
    try:
        proc = subprocess.run(
            [sys.executable, "-c", CANONICAL_RUNNER, str(canonical), str(path)],
            capture_output=True,
            check=False,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=TEST_TIMEOUT_S * 2,
            env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"},
            cwd=str(path.parent),
        )
    except subprocess.TimeoutExpired:
        return [Problem(rel, 1, "canonical tests timed out")]
    if proc.returncode == 0:
        return []
    detail = (proc.stdout + proc.stderr).strip().splitlines()[-12:]
    return [
        Problem(
            rel,
            1,
            "canonical problem's tests failed:\n      " + "\n      ".join(detail),
        )
    ]


RUFF_BATCH = 60


def ruff_problems(paths: list[tuple[Path, str]]) -> list[Problem]:
    """`ruff format --check`, in batches: one command line with every
    absolute path is too long for Windows in a deep checkout (WinError 206)."""
    if not paths:
        return []
    ensure_module("ruff", "ruff")
    out: list[Problem] = []
    for i in range(0, len(paths), RUFF_BATCH):
        out += _ruff_batch(paths[i : i + RUFF_BATCH])
    return out


def _ruff_batch(paths: list[tuple[Path, str]]) -> list[Problem]:
    proc = subprocess.run(
        [
            sys.executable,
            "-m",
            "ruff",
            "format",
            "--check",
            "--no-cache",
            *[str(p) for p, _ in paths],
        ],
        capture_output=True,
        check=False,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if proc.returncode == 0:
        return []
    out: list[Problem] = []
    by_abs = {os.path.normcase(str(p.resolve())): rel for p, rel in paths}
    for ln in proc.stdout.splitlines():
        # ruff < 0.15: "Would reformat: <path>"; newer: "--> <path>:<line>:<col>"
        m = re.match(r"Would reformat: (.+)$", ln.strip()) or re.match(
            r"-->\s+(.+?):(\d+):\d+$", ln.strip()
        )
        if m:
            rel = by_abs.get(
                os.path.normcase(str(Path(m.group(1)).resolve())), m.group(1)
            )
            line = int(m.group(2)) if m.lastindex and m.lastindex >= 2 else 1
            if not any(p.file == rel for p in out):
                out.append(
                    Problem(
                        rel,
                        line,
                        "not ruff-formatted (run: py -3 -m ruff format <file>)",
                    )
                )
    if not out:
        out.append(Problem("(ruff)", 1, (proc.stdout + proc.stderr).strip()[:500]))
    return out


# ---- driver ------------------------------------------------------------------
def load_vocab(content_dir: Path) -> dict:
    raw = (
        yaml.safe_load((content_dir / "_vocab.yaml").read_text(encoding="utf-8")) or {}
    )
    keys = ("kind", "topics", "patterns", "structures", "sources")
    vocab = {k: [x for x in (raw.get(k) or []) if isinstance(x, str)] for k in keys}
    vocab["categories"] = raw.get("categories") or {}
    conf = raw.get("confusable") or {}
    vocab["confusable"] = {
        k: [x for x in v if isinstance(x, str)]
        for k, v in (conf.items() if isinstance(conf, dict) else [])
        if isinstance(v, list)
    }
    return vocab


def list_files(content_dir: Path) -> list[str]:
    out = []
    for dirpath, dirnames, filenames in os.walk(content_dir):
        dirnames[:] = [
            d for d in dirnames if not d.startswith(".") and d != "__pycache__"
        ]
        for name in filenames:
            if name.endswith(".py"):
                rel = Path(dirpath, name).relative_to(content_dir).as_posix()
                out.append(rel)
    return sorted(out)


def parse_all(content_dir: Path, vocab: dict) -> dict[str, tuple[Parsed, str, bytes]]:
    result = {}
    for rel in list_files(content_dir):
        raw_bytes = (content_dir / rel).read_bytes()
        text = raw_bytes.decode("utf-8", errors="replace")
        result[rel] = (parse_snippet_file(text, rel, vocab), text, raw_bytes)
    return result


def select(
    content_dir: Path,
    args_files: list[str],
    all_files: list[str],
    concept_files: list[str] | None = None,
) -> list[str]:
    if not args_files:
        return all_files + (concept_files or [])
    chosen = []
    for f in args_files:
        rel = Path(f).resolve().relative_to(content_dir.resolve()).as_posix()
        if rel not in all_files and rel not in (concept_files or []):
            raise SystemExit(f"not a snippet or concept file under {content_dir}: {f}")
        chosen.append(rel)
    return chosen


def parse_concepts(
    content_dir: Path, vocab: dict
) -> dict[str, tuple[dict | None, list]]:
    """Every concept file: rel -> (concept or None, [(line, message)])."""
    out = {}
    for rel in list_concept_files(content_dir):
        text = (content_dir / rel).read_text(encoding="utf-8")
        out[rel] = parse_concept_file(text, rel, vocab)
    return out


def run_proofs(rel: str, concept: dict) -> list[Problem]:
    """S2.2: every question of a concept proved (tools/grader/prove_file.py)."""
    import tempfile

    with tempfile.TemporaryDirectory() as tmp:
        spec = Path(tmp) / "concept.json"
        spec.write_text(json.dumps(concept), encoding="utf-8")
        try:
            proc = subprocess.run(
                [sys.executable, "-X", "utf8", str(PROVE_FILE), str(spec)],
                capture_output=True,
                check=False,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=PROVE_TIMEOUT_S,
                env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"},
                cwd=tmp,
            )
        except subprocess.TimeoutExpired:
            return [Problem(rel, 1, f"proofs timed out after {PROVE_TIMEOUT_S}s")]
    out: list[Problem] = []
    for ln in proc.stdout.splitlines():
        try:
            rec = json.loads(ln)
        except json.JSONDecodeError:
            continue
        qid = rec["id"].rsplit(".", 1)[-1]
        out.append(
            Problem(rel, rec.get("line") or 1, f"question '{qid}': {rec['message']}")
        )
    if proc.returncode not in (0, 1) or (proc.returncode == 1 and not out):
        detail = (proc.stdout + proc.stderr).strip().splitlines()[-12:]
        out.append(Problem(rel, 1, "proofs failed:\n      " + "\n      ".join(detail)))
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("files", nargs="*")
    ap.add_argument("--dump", action="store_true", help="print parsed units as JSON")
    ap.add_argument(
        "--dump-questions",
        action="store_true",
        help="print parsed concept files as JSON",
    )
    ap.add_argument("--content-dir", default=str(DEFAULT_CONTENT))
    ap.add_argument(
        "--crosschecks",
        action="store_true",
        help="list the files with and without a randomised cross-check",
    )
    args = ap.parse_args()
    if sys.version_info < (3, 11):  # noqa: UP036 (friendly message on old Pythons)
        print("Python 3.11+ required", file=sys.stderr)
        return 1

    content_dir = Path(args.content_dir)
    vocab = load_vocab(content_dir)
    if args.dump_questions:
        dump = {
            rel: {
                "concept": concept,
                "errorLines": sorted({line for line, _ in errors}),
                "errors": [m for _, m in errors],
            }
            for rel, (concept, errors) in parse_concepts(content_dir, vocab).items()
        }
        sys.stdout.write(json.dumps(dump, ensure_ascii=False))
        return 0
    parsed_all = parse_all(content_dir, vocab)
    concepts_all = parse_concepts(content_dir, vocab)
    chosen_all = select(content_dir, args.files, list(parsed_all), list(concepts_all))
    chosen = [rel for rel in chosen_all if rel in parsed_all]
    chosen_concepts = [rel for rel in chosen_all if rel in concepts_all]

    if args.dump:
        dump = {
            rel: {
                "units": parsed_all[rel][0].units,
                "errorLines": sorted({p.line for p in parsed_all[rel][0].errors}),
            }
            for rel in chosen
        }
        sys.stdout.write(json.dumps(dump, ensure_ascii=False))
        return 0

    problems: list[Problem] = []
    # (kind, args): file tests, drill checks, canonical tests of a variant
    jobs: list[tuple] = []
    file_of = {u["id"]: r for r, (p, _, _) in parsed_all.items() for u in p.units}
    for rel in chosen:
        parsed, text, raw_bytes = parsed_all[rel]
        path = content_dir / rel
        problems += parsed.errors
        problems += style_problems(path, rel, raw_bytes)
        try:
            # what py_compile checks, without writing a .pyc (cfile=os.devnull
            # is refused on Windows)
            compile(text, str(path), "exec", dont_inherit=True)
        except SyntaxError as ex:
            problems.append(Problem(rel, ex.lineno or 1, f"does not compile: {ex.msg}"))
            continue
        if parsed.errors:
            continue
        problems += comment_problems(rel, text, parsed)
        drills = is_drill_file(parsed)
        if drills:
            # every drill item carries its own check (D2.3); test_* functions
            # are optional on top, and run the file top to bottom when present
            jobs.append(("drills", rel, parsed))
            if has_test_functions(text, parsed):
                jobs.append(("tests", path, rel))
        else:
            problems += assert_problems(rel, text, parsed)
            jobs.append(("tests", path, rel))
        problems += prompt_problems(rel, parsed)
        problems += prefill_problems(rel, parsed)
        problems += technique_problems(rel, parsed)
        for u in parsed.units:
            canonical = file_of.get(u["variantOf"] or "")
            if u["drillType"] == "resolve" and canonical and canonical != rel:
                jobs.append(("canonical", path, rel, content_dir / canonical))

    # question track: parse errors, repo-wide links, then a proof job per file
    snippet_ids: dict = {}
    for p, _, _ in parsed_all.values():
        for u in p.units:
            snippet_ids.setdefault(u["fileId"], None)
    for p, _, _ in parsed_all.values():
        for u in p.units:
            snippet_ids[u["id"]] = u["target"]
    good = [c for c, _ in concepts_all.values() if c is not None]
    for f, line, message in cross_check_concepts(good, snippet_ids):
        if f in chosen_concepts:
            problems.append(Problem(f, line, message))
    question_count = 0
    for rel in chosen_concepts:
        concept, errors = concepts_all[rel]
        problems += [Problem(rel, line, message) for line, message in errors]
        if concept is not None:
            question_count += len(concept["questions"])
            jobs.append(("questions", rel, concept))

    def run_job(job: tuple) -> list[Problem]:
        if job[0] == "questions":
            return run_proofs(job[1], job[2])
        if job[0] == "drills":
            return run_drill_checks(job[1], job[2])
        if job[0] == "canonical":
            return run_canonical_tests(*job[1:])
        return run_tests(*job[1:])

    all_units = [u for p, _, _ in parsed_all.values() for u in p.units]
    problems += [p for p in cross_check(all_units) if p.file in chosen]
    problems += ruff_problems([(content_dir / rel, rel) for rel in chosen])
    with ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 4)) as pool:
        for found in pool.map(run_job, jobs):
            problems += found

    unit_count = sum(len(parsed_all[rel][0].units) for rel in chosen)
    # P2-7: which problem files carry a randomised cross-check
    problem_files = [
        rel
        for rel in chosen
        if any(u["kind"] == "problem" for u in parsed_all[rel][0].units)
    ]
    checked = [
        rel
        for rel in problem_files
        if has_crosscheck(parsed_all[rel][1], parsed_all[rel][0])
    ]
    if args.crosschecks:
        for rel in problem_files:
            print(f"{'cross-check' if rel in checked else 'none       '}  {rel}")
    crosscheck_line = (
        f"cross-checks: {len(checked)} of {len(problem_files)} problem file(s)"
    )
    questions_line = f"questions: {len(chosen_concepts)} concept file(s), {question_count} question(s) proved"
    if problems:
        by_file: dict[str, list[Problem]] = {}
        for p in problems:
            by_file.setdefault(p.file, []).append(p)
        for f in sorted(by_file):
            print(f"\n{f}")
            for p in sorted(by_file[f], key=lambda p: p.line):
                print(f"  line {p.line}: {p.message}")
        print(
            f"\nvalidate: FAILED, {len(problems)} problem(s) in {len(by_file)} file(s) "
            f"({len(chosen)} file(s), {unit_count} unit(s) checked)"
        )
        print(crosscheck_line)
        print(questions_line)
        return 1
    print(f"validate: OK, {len(chosen)} file(s), {unit_count} practice unit(s)")
    print(crosscheck_line)
    print(questions_line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
