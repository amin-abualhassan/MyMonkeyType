"""Concept files (question track S2.1), the Python side.

Mirrors app/src/content/questions.ts rule for rule and message for message;
tests/questions-crosscheck.test.ts compares both on every file under
content/questions/ and on the malformed fixtures. Change both together.
Format: docs/QUESTION_FORMAT.md.
"""

from __future__ import annotations

import os
import re
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent / "grader"))

from grader import COMPLEXITIES, QUESTION_TYPES, complexity_row, template_parts  # noqa: E402

QUESTIONS_DIR = "questions"
MIGRATION_FILE = "_migration.yaml"

ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$")
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
HERE_RE = re.compile(r"^[ \t]*# @here[ \t]*$", re.MULTILINE)
TEST_FN_RE = re.compile(r"^def test_\w*\s*\(", re.MULTILINE)
DIFFICULTIES = ["easy", "medium", "hard"]
ANSWER_KINDS = ["value", "stdout", "exception"]

CONCEPT_KEYS = [
    "id",
    "title",
    "topic",
    "tags",
    "difficulty",
    "notes",
    "related",
    "preamble",
    "snippets",
    "questions",
]
COMMON_KEYS = [
    "id",
    "type",
    "prompt",
    "difficulty",
    "tags",
    "notes",
    "setup",
    "snippet",
]
SPEC_KEYS = ["expect", "expect_stdout", "check", "tests", "requires", "forbids"]
TYPE_KEYS = {
    "write": [*SPEC_KEYS, "answer"],
    "fix": [*SPEC_KEYS, "answer", "buggy", "symptom"],
    "fill": [*SPEC_KEYS, "template", "blanks"],
    "parsons": [*SPEC_KEYS, "answer", "distractors", "indent"],
    "predict": ["code", "answer", "answer_kind"],
    "trace": ["code", "ask", "hit", "answer"],
    "choice": ["options", "multi", "verify"],
    "pattern": ["answer", "distractors"],
    "complexity": ["code", "approach", "time", "space"],
}
PROMPT_REQUIRED = ["write", "fill", "parsons", "choice", "pattern"]


class _UniqueKeyLoader(yaml.SafeLoader):
    """Duplicate keys are an error (as in the TS parser)."""


def _construct_mapping(loader, node, deep=False):
    keys = set()
    for k, _ in node.value:
        key = loader.construct_object(k, deep=deep)
        if key in keys:
            raise yaml.constructor.ConstructorError(
                None, None, f"duplicate key {key!r}", k.start_mark
            )
        keys.add(key)
    return yaml.SafeLoader.construct_mapping(loader, node, deep)


_UniqueKeyLoader.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _construct_mapping
)


def is_str(v) -> bool:
    return isinstance(v, str)


def is_str_list(v) -> bool:
    return isinstance(v, list) and all(isinstance(x, str) and x != "" for x in v)


def is_int(v) -> bool:
    return isinstance(v, int) and not isinstance(v, bool) and abs(v) <= 2**53 - 1


def code(v: str) -> str:
    return v.rstrip()


def _blank(v) -> bool:
    return not is_str(v) or v.strip() == ""


def parse_concept_file(
    text: str, file: str, vocab: dict
) -> tuple[dict | None, list[tuple[int, str]]]:
    """(concept or None, [(line, message)])."""
    errors: list[tuple[int, str]] = []

    def err(line: int, message: str) -> None:
        errors.append((line, message))

    try:
        raw = yaml.load(text, Loader=_UniqueKeyLoader)  # noqa: S506 (a SafeLoader subclass)
        node = yaml.compose(text, Loader=yaml.SafeLoader)
    except yaml.YAMLError as ex:
        first = str(ex).split("\n")[0]
        err(1, f"not valid YAML: {first}")
        return None, errors
    if not isinstance(raw, dict):
        err(1, "a concept file is a YAML mapping")
        return None, errors
    q_lines: list[int] = []
    if isinstance(node, yaml.MappingNode):
        for k, v in node.value:
            if getattr(k, "value", None) == "questions" and isinstance(
                v, yaml.SequenceNode
            ):
                q_lines = [item.start_mark.line + 1 for item in v.value]

    for k in raw:
        if k not in CONCEPT_KEYS:
            err(1, f"unknown key '{k}'")
    cid = raw.get("id")
    if not is_str(cid) or not ID_RE.match(cid):
        err(1, "id must be dotted lowercase-kebab (py.heapq.max-heap)")
    if _blank(raw.get("title")):
        err(1, "title is required")
    topic = raw.get("topic")
    if not is_str(topic):
        err(1, "topic is required")
    elif topic not in vocab["topics"]:
        err(1, f"topic '{topic}' is not in _vocab.yaml")
    if "tags" in raw and not is_str_list(raw["tags"]):
        err(1, "tags must be a list of strings")
    if raw.get("difficulty") not in DIFFICULTIES:
        err(1, "difficulty must be easy, medium or hard")
    if _blank(raw.get("notes")):
        err(1, "notes are required (1-2 lines on the concept)")
    if "related" in raw and not is_str_list(raw["related"]):
        err(1, "related must be a list of concept ids")
    if "preamble" in raw and not is_str(raw["preamble"]):
        err(1, "preamble must be code (a string)")
    if "snippets" in raw and not is_str_list(raw["snippets"]):
        err(1, "snippets must be a list of snippet ids")
    raw_qs = raw.get("questions")
    if not isinstance(raw_qs, list) or len(raw_qs) == 0:
        err(1, "questions must be a non-empty list")
        return None, errors

    concept_id = cid if is_str(cid) else ""
    concept_diff = (
        raw.get("difficulty") if raw.get("difficulty") in DIFFICULTIES else "medium"
    )
    preamble = code(raw["preamble"]) if is_str(raw.get("preamble")) else ""
    ctx = {
        "conceptId": concept_id,
        "conceptDiff": concept_diff,
        "preamble": preamble,
        "vocab": vocab,
    }
    seen: set[str] = set()
    questions: list[dict] = []
    for i, rq in enumerate(raw_qs):
        line = q_lines[i] if i < len(q_lines) else 1
        q = parse_question(rq, line, err, ctx)
        if q is None:
            continue
        if q["qid"] in seen:
            err(line, f"question id '{q['qid']}' is used twice")
        seen.add(q["qid"])
        questions.append(q)

    types = {q["type"] for q in questions}
    if len(questions) < 3 or len(types) < 2:
        err(1, "a concept needs at least 3 questions in at least 2 types")
    if errors:
        return None, errors
    rel = file.split("/")
    concept = {
        "id": concept_id,
        "title": raw["title"].strip(),
        "topic": topic,
        "tags": raw.get("tags") or [],
        "difficulty": concept_diff,
        "notes": raw["notes"].strip(),
        "related": raw.get("related") or [],
        "preamble": preamble,
        "snippets": raw.get("snippets") or [],
        "file": file,
        "path": "/".join(rel[1:-1]),
        "questions": questions,
    }
    return concept, errors


def spec_of(rq: dict, line: int, err) -> dict:
    expect = rq.get("expect")
    exp = None
    if "expect" in rq:
        if is_str(expect) and expect.strip() != "":
            exp = expect.strip()
        elif is_int(expect):
            exp = str(expect)
        else:
            err(line, "expect must be a Python literal in a string (or an integer)")
    out = rq.get("expect_stdout")
    if "expect_stdout" in rq and not is_str(out):
        err(line, "expect_stdout must be text")
    check = rq.get("check")
    if "check" in rq and _blank(check):
        err(line, "check must be a Python expression")
    tests = rq.get("tests")
    if "tests" in rq and (not is_str(tests) or not TEST_FN_RE.search(tests)):
        err(line, "tests must be code with at least one def test_...()")
    for k in ("requires", "forbids"):
        if k in rq and not is_str_list(rq[k]):
            err(line, f"{k} must be a list of names")
    return {
        "expect": exp,
        "expectStdout": out if is_str(out) else None,
        "check": check.strip() if is_str(check) and check.strip() else None,
        "tests": code(tests) if is_str(tests) else None,
        "requires": rq["requires"] if is_str_list(rq.get("requires")) else [],
        "forbids": rq["forbids"] if is_str_list(rq.get("forbids")) else [],
    }


def parse_question(rq, line: int, err, ctx: dict) -> dict | None:
    if not isinstance(rq, dict):
        err(line, "each question is a mapping")
        return None
    qid = rq.get("id")
    if not is_str(qid) or not SLUG_RE.match(qid):
        err(line, "question id must be a kebab slug (w1, max-heap)")
    t = rq.get("type")
    if t == "breakit":
        err(line, "type 'breakit' is reserved for later")
        return None
    if t not in QUESTION_TYPES:
        err(line, f"type must be one of {', '.join(QUESTION_TYPES)}")
        return None
    allowed = [*COMMON_KEYS, *TYPE_KEYS[t]]
    for k in rq:
        if k not in allowed:
            err(line, f"key '{k}' is not allowed on a {t} question")

    prompt = rq.get("prompt")
    if "prompt" in rq and _blank(prompt):
        err(line, "prompt must be text")
    if "prompt" not in rq and t in PROMPT_REQUIRED:
        err(line, f"a {t} question needs a prompt")
    diff = rq.get("difficulty")
    if "difficulty" in rq and diff not in DIFFICULTIES:
        err(line, "difficulty must be easy, medium or hard")
    if "tags" in rq and not is_str_list(rq["tags"]):
        err(line, "tags must be a list of strings")
    if "notes" in rq and _blank(rq["notes"]):
        err(line, "notes must be text")
    if "setup" in rq and not is_str(rq["setup"]):
        err(line, "setup must be code (a string)")
    if "snippet" in rq and (
        not is_str(rq["snippet"]) or not ID_RE.match(rq["snippet"])
    ):
        err(line, "snippet must be a snippet unit id")

    cid = ctx["conceptId"]
    q = {
        "id": f"{cid}.{qid if is_str(qid) else ''}",
        "qid": qid if is_str(qid) else "",
        "conceptId": cid,
        "type": t,
        "prompt": prompt.strip() if is_str(prompt) and prompt.strip() else None,
        "difficulty": diff if diff in DIFFICULTIES else ctx["conceptDiff"],
        "tags": rq["tags"] if is_str_list(rq.get("tags")) else [],
        "notes": rq["notes"].strip()
        if is_str(rq.get("notes")) and rq["notes"].strip()
        else None,
        "preamble": ctx["preamble"],
        "setup": code(rq["setup"]) if is_str(rq.get("setup")) else "",
        "answer": None,
        "buggy": None,
        "symptom": None,
        "code": None,
        "approach": None,
        "answerKind": None,
        "ask": None,
        "hit": None,
        "template": None,
        "blanks": None,
        "distractors": [],
        "indent": None,
        "options": None,
        "multi": False,
        "patterns": [],
        "time": None,
        "space": None,
        "timeOptions": [],
        "spaceOptions": [],
        "snippet": rq["snippet"] if is_str(rq.get("snippet")) else None,
        "line": line,
        "expect": None,
        "expectStdout": None,
        "check": None,
        "tests": None,
        "requires": [],
        "forbids": [],
        "verify": None,
    }

    def code_field(key: str, required: bool):
        if key not in rq:
            if required:
                err(line, f"a {t} question needs {key}")
            return None
        v = rq[key]
        if _blank(v):
            err(line, f"{key} must be code (a non-empty string)")
            return None
        return code(v)

    if t in ("write", "fix", "fill", "parsons"):
        q.update(spec_of(rq, line, err))
        if (
            q["expect"] is None
            and q["expectStdout"] is None
            and q["check"] is None
            and q["tests"] is None
        ):
            err(line, f"a {t} question needs expect, expect_stdout, check or tests")
    if t in ("write", "fix", "parsons"):
        q["answer"] = code_field("answer", True)
    if t == "fix":
        q["buggy"] = code_field("buggy", True)
        s = rq.get("symptom")
        if _blank(s):
            err(line, "a fix question needs symptom (what goes wrong)")
        else:
            q["symptom"] = s.strip()
    if t == "fill":
        q["template"] = code_field("template", True)
        n = len(template_parts(q["template"])[1]) if q["template"] else 0
        if q["template"] and n == 0:
            err(line, "template needs at least one {{blank}}")
        if q["template"] and any(
            f.strip() == "" for f in template_parts(q["template"])[1]
        ):
            err(line, "every {{blank}} needs its standard filler")
        if "blanks" in rq:
            blanks = rq["blanks"]
            if not isinstance(blanks, list) or len(blanks) != n:
                err(line, f"blanks must list {n} entr(ies), one per blank")
            else:
                out = []
                for b in blanks:
                    if not isinstance(b, dict) or any(
                        k not in ("requires", "forbids", "exact") for k in b
                    ):
                        err(
                            line,
                            "each blank is a mapping of requires / forbids / exact",
                        )
                        continue
                    if "requires" in b and not is_str_list(b["requires"]):
                        err(line, "a blank's requires must be a list")
                    if "forbids" in b and not is_str_list(b["forbids"]):
                        err(line, "a blank's forbids must be a list")
                    if "exact" in b and not isinstance(b["exact"], bool):
                        err(line, "a blank's exact must be true or false")
                    out.append(
                        {
                            "requires": b["requires"]
                            if is_str_list(b.get("requires"))
                            else [],
                            "forbids": b["forbids"]
                            if is_str_list(b.get("forbids"))
                            else [],
                            "exact": b.get("exact") is True,
                        }
                    )
                q["blanks"] = out
    if t == "parsons":
        ind = rq.get("indent")
        if "indent" in rq and ind not in ("given", "user"):
            err(line, "indent must be given or user")
        q["indent"] = "user" if ind == "user" else "given"
        lines = [ln for ln in (q["answer"] or "").split("\n") if ln.strip() != ""]
        if q["answer"] is not None and len(lines) < 3:
            err(line, "a parsons answer needs at least 3 lines")
        if q["answer"] is not None and any(
            (len(ln) - len(ln.lstrip())) % 4 != 0 for ln in lines
        ):
            err(line, "a parsons answer is indented in steps of 4 spaces")
        if "distractors" in rq:
            ds = rq["distractors"]
            if not isinstance(ds, list):
                err(line, "distractors must be a list")
            else:
                for d in ds:
                    if (
                        not isinstance(d, dict)
                        or _blank(d.get("code"))
                        or _blank(d.get("why"))
                        or any(k not in ("code", "why") for k in d)
                    ):
                        err(line, "each distractor needs code and why")
                        continue
                    q["distractors"].append(
                        {"code": d["code"].strip(), "why": d["why"].strip()}
                    )
    if t in ("predict", "trace"):
        q["code"] = code_field("code", True)
        if "answer" not in rq:
            err(line, f"a {t} question needs answer")
        else:
            a = rq["answer"]
            if is_str(a) and a.strip() != "":
                q["answer"] = (
                    a
                    if t == "predict" and rq.get("answer_kind") == "stdout"
                    else a.strip()
                )
            elif is_int(a):
                q["answer"] = str(a)
            else:
                err(
                    line,
                    "answer must be text (a Python literal, the printed text or an exception name) or an integer",
                )
    if t == "predict":
        k = rq.get("answer_kind")
        if "answer_kind" in rq and k not in ANSWER_KINDS:
            err(line, "answer_kind must be value, stdout or exception")
        q["answerKind"] = k if k in ANSWER_KINDS else "value"
    if t == "trace":
        ask = rq.get("ask")
        if _blank(ask):
            err(line, "a trace question needs ask (an expression)")
        else:
            q["ask"] = ask.strip()
        hit = rq.get("hit")
        if "hit" in rq and (not is_int(hit) or hit < 1):
            err(line, "hit must be a whole number from 1")
        q["hit"] = hit if is_int(hit) and hit >= 1 else 1
        marks = len(HERE_RE.findall(q["code"])) if q["code"] else 0
        if q["code"] and marks != 1:
            err(line, f"trace code needs exactly one '# @here' line (found {marks})")
    if t == "choice":
        multi = rq.get("multi")
        if "multi" in rq and not isinstance(multi, bool):
            err(line, "multi must be true or false")
        q["multi"] = multi is True
        opts = rq.get("options")
        if not isinstance(opts, list) or len(opts) < 3 or len(opts) > 5:
            err(line, "a choice question needs 3-5 options")
        else:
            out = []
            for o in opts:
                if not isinstance(o, dict) or any(
                    k not in ("text", "code", "correct", "why") for k in o
                ):
                    err(line, "each option is a mapping of text or code, correct, why")
                    continue
                has_text = is_str(o.get("text")) and o["text"].strip() != ""
                has_code = is_str(o.get("code")) and o["code"].strip() != ""
                if has_text == has_code:
                    err(line, "each option has exactly one of text or code")
                if "correct" in o and not isinstance(o["correct"], bool):
                    err(line, "an option's correct must be true or false")
                if "why" in o and _blank(o["why"]):
                    err(line, "an option's why must be text")
                correct = o.get("correct") is True
                if not correct and not (is_str(o.get("why")) and o["why"].strip()):
                    err(line, "every wrong option needs a why")
                out.append(
                    {
                        "text": o["text"].strip() if has_text else None,
                        "code": code(o["code"]) if has_code else None,
                        "correct": correct,
                        "why": o["why"].strip()
                        if is_str(o.get("why")) and o["why"].strip()
                        else None,
                    }
                )
            n_correct = sum(1 for o in out if o["correct"])
            if not q["multi"] and n_correct != 1:
                err(
                    line,
                    "a single-answer choice question has exactly one correct option",
                )
            if q["multi"] and (n_correct < 1 or n_correct == len(out)):
                err(line, "a multi-select question needs correct and wrong options")
            q["options"] = out
        if "verify" in rq:
            v = rq["verify"]
            if not isinstance(v, dict) or any(
                k not in ("expect", "expect_stdout", "check") for k in v
            ):
                err(line, "verify is a mapping of expect / expect_stdout / check")
            else:
                spec = spec_of(v, line, err)
                if (
                    spec["expect"] is None
                    and spec["expectStdout"] is None
                    and spec["check"] is None
                ):
                    err(line, "verify needs expect, expect_stdout or check")
                q["verify"] = {
                    "expect": spec["expect"],
                    "expectStdout": spec["expectStdout"],
                    "check": spec["check"],
                }
    if t == "pattern":
        a = rq.get("answer")
        answers = [a] if is_str(a) else (a if is_str_list(a) else None)
        if not answers:
            err(line, "a pattern question needs answer (a pattern or a list)")
        for p in answers or []:
            if p not in ctx["vocab"]["patterns"]:
                err(line, f"pattern '{p}' is not in _vocab.yaml")
        q["patterns"] = answers or []
        ds = rq.get("distractors")
        opts = (
            [{"pattern": answers[0], "correct": True, "why": None}] if answers else []
        )
        with_why = 0
        if "distractors" in rq and not isinstance(ds, list):
            err(line, "distractors must be a list")
        for d in ds if isinstance(ds, list) else []:
            if (
                not isinstance(d, dict)
                or not is_str(d.get("pattern"))
                or any(k not in ("pattern", "why") for k in d)
            ):
                err(line, "each distractor needs a pattern (and a why)")
                continue
            p = d["pattern"]
            if p not in ctx["vocab"]["patterns"]:
                err(line, f"pattern '{p}' is not in _vocab.yaml")
            if p in (answers or []):
                err(line, f"distractor '{p}' is also an answer")
            if any(o["pattern"] == p for o in opts):
                err(line, f"distractor '{p}' is listed twice")
            why = (
                d["why"].strip() if is_str(d.get("why")) and d["why"].strip() else None
            )
            if "why" in d and why is None:
                err(line, "a distractor's why must be text")
            if why:
                with_why += 1
            opts.append({"pattern": p, "correct": False, "why": why})
        if with_why == 0:
            err(line, "a pattern question needs at least one distractor with a why")
        fill = (
            (ctx["vocab"].get("confusable") or {}).get(answers[0], [])
            if answers
            else []
        )
        for p in fill:
            if len(opts) >= 4:
                break
            if any(o["pattern"] == p for o in opts) or p in (answers or []):
                continue
            opts.append({"pattern": p, "correct": False, "why": None})
        if len(opts) > 4:
            err(line, "a pattern question shows 4 options: at most 3 distractors")
        elif len(opts) < 4 and answers:
            err(
                line,
                f"a pattern question shows 4 options: add {4 - len(opts)} distractor(s) (or confusable patterns in _vocab.yaml)",
            )
        q["options"] = opts
    if t == "complexity":
        c = rq.get("code")
        ap = rq.get("approach")
        has_code = is_str(c) and c.strip() != ""
        has_ap = is_str(ap) and ap.strip() != ""
        if has_code == has_ap:
            err(line, "a complexity question has exactly one of code or approach")
        if "code" in rq and not has_code:
            err(line, "code must be code (a non-empty string)")
        if "approach" in rq and not has_ap:
            err(line, "approach must be text")
        q["code"] = code(c) if has_code else None
        q["approach"] = ap.strip() if has_ap else None
        for k in ("time", "space"):
            v = rq.get(k)
            if not is_str(v):
                err(line, f"a complexity question needs {k}")
            elif v not in COMPLEXITIES:
                err(line, f"{k} '{v}' is not a canonical complexity")
            else:
                q[k] = v
        q["timeOptions"] = complexity_row(q["time"]) if q["time"] else []
        q["spaceOptions"] = complexity_row(q["space"]) if q["space"] else []
    return q


def list_concept_files(content_dir: Path) -> list[str]:
    root = content_dir / QUESTIONS_DIR
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith((".", "_")))
        for name in filenames:
            if name.startswith((".", "_")):
                continue
            if name.endswith((".yaml", ".yml")):
                out.append(Path(dirpath, name).relative_to(content_dir).as_posix())
    return sorted(out)


def link_text(s: str) -> str:
    return "\n".join(ln.rstrip() for ln in s.split("\n")).rstrip()


def cross_check_concepts(
    concepts: list[dict], snippet_targets: dict
) -> list[tuple[str, int, str]]:
    """snippet_targets: every snippet id (units and files) -> the unit's
    target (None for a file id). Mirrors crossCheckConcepts in questions.ts."""
    problems = []
    owner: dict[str, str] = {}
    for c in concepts:
        prev = owner.get(c["id"])
        if prev is not None:
            problems.append(
                (c["file"], 1, f"concept id '{c['id']}' is already used by {prev}")
            )
        else:
            owner[c["id"]] = c["file"]
    for c in concepts:
        for r in c["related"]:
            if r not in owner:
                problems.append((c["file"], 1, f"related concept '{r}' does not exist"))
        for s in c["snippets"]:
            if s not in snippet_targets:
                problems.append((c["file"], 1, f"snippet '{s}' does not exist"))
        for q in c["questions"]:
            if q["snippet"] is None:
                continue
            if q["snippet"] not in snippet_targets:
                problems.append(
                    (c["file"], q["line"], f"snippet '{q['snippet']}' does not exist")
                )
            elif q["type"] not in ("write", "fix"):
                problems.append(
                    (
                        c["file"],
                        q["line"],
                        "only a write or fix question can name a snippet",
                    )
                )
            else:
                target = snippet_targets[q["snippet"]]
                if target is None or link_text(target) != link_text(q["answer"] or ""):
                    problems.append(
                        (
                            c["file"],
                            q["line"],
                            f"the standard answer is not snippet '{q['snippet']}''s code",
                        )
                    )
    return problems
