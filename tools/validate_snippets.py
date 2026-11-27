"""Validates every snippet under content/ (docs/PLAN.md 3.4, docs/CONTENT_FORMAT.md).

usage:
  python tools/validate_snippets.py [files...]        validate all (or just these) files
  python tools/validate_snippets.py --dump [files...] print parsed units as JSON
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
]
DIFFICULTIES = ["easy", "medium", "hard"]
HEADER_KEY = re.compile(r"^([A-Za-z_][A-Za-z0-9_-]*):(?: (.*)|)$")
MARKER = re.compile(
    r"^\s*# @(type-start|type-end|prefill-start|prefill-end|tests|item)(?: +(\S.*?))?\s*$"
)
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

    def make_unit(meta, uid, item_id, prefill_lines, typed_lines, start, blank_list):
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
        }

    file_blanks = header.get("blanks")
    units = []
    if items:
        bounds = [mk["index"] for mk in item_markers] + [tests_index]
        for k, item in enumerate(items):
            typed, start = region(lines, bounds[k] + 1, bounds[k + 1])
            (ded,) = dedent([typed])
            units.append(
                make_unit(
                    base_meta(item, file_meta),
                    f"{header['id']}.{item['id']}",
                    item["id"],
                    [],
                    ded,
                    start,
                    item.get("blanks", file_blanks),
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


def ruff_problems(paths: list[tuple[Path, str]]) -> list[Problem]:
    if not paths:
        return []
    ensure_module("ruff", "ruff")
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


def select(content_dir: Path, args_files: list[str], all_files: list[str]) -> list[str]:
    if not args_files:
        return all_files
    chosen = []
    for f in args_files:
        rel = Path(f).resolve().relative_to(content_dir.resolve()).as_posix()
        if rel not in all_files:
            raise SystemExit(f"not a snippet file under {content_dir}: {f}")
        chosen.append(rel)
    return chosen


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("files", nargs="*")
    ap.add_argument("--dump", action="store_true", help="print parsed units as JSON")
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
    parsed_all = parse_all(content_dir, vocab)
    chosen = select(content_dir, args.files, list(parsed_all))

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
    to_test: list[tuple[Path, str]] = []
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
        problems += assert_problems(rel, text, parsed)
        problems += prompt_problems(rel, parsed)
        problems += prefill_problems(rel, parsed)
        to_test.append((path, rel))

    all_units = [u for p, _, _ in parsed_all.values() for u in p.units]
    problems += [p for p in cross_check(all_units) if p.file in chosen]
    problems += ruff_problems([(content_dir / rel, rel) for rel in chosen])
    with ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 4)) as pool:
        for found in pool.map(lambda pr: run_tests(*pr), to_test):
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
        return 1
    print(f"validate: OK, {len(chosen)} file(s), {unit_count} practice unit(s)")
    print(crosscheck_line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
