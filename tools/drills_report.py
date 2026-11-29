"""Counts of the syntax drill library (Phase 2.5, D3.1).

usage: python tools/drills_report.py [--markdown]

Per set: items, items by drill type, difficulties, seed items; totals; the
re-solve variants by problem. Exits 1 when a D3.1 target is missed:
320+ drills in 26+ sets, 70+ predict/fix/translate (20+ of each), every set
10+ items with 2+ non-write items and mixed difficulty; 75+ re-solve
variants across 30+ problems.
"""

from __future__ import annotations

import argparse
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from validate_snippets import DEFAULT_CONTENT, load_vocab, parse_all  # noqa: E402

TYPES = ["write", "predict", "fix", "translate"]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--markdown", action="store_true")
    args = ap.parse_args()
    parsed = parse_all(DEFAULT_CONTENT, load_vocab(DEFAULT_CONTENT))
    sets: dict[str, dict] = {}
    variants: dict[str, list[str]] = defaultdict(list)
    for rel, (p, _, _) in sorted(parsed.items()):
        for u in p.units:
            if u["kind"] == "drill":
                s = sets.setdefault(
                    u["fileId"],
                    {
                        "file": rel,
                        "title": u["fileTitle"],
                        "types": Counter(),
                        "diff": Counter(),
                        "seed": 0,
                        "n": 0,
                    },
                )
                s["n"] += 1
                s["types"][u["drillType"]] += 1
                s["diff"][u["difficulty"]] += 1
                s["seed"] += "seed" in u["tags"]
            elif u["drillType"] == "resolve":
                variants[u["variantOf"]].append(u["id"])

    problems: list[str] = []
    rows = []
    for sid, s in sets.items():
        t = s["types"]
        non_write = sum(t[k] for k in ("predict", "fix", "translate"))
        ok = s["n"] >= 10 and non_write >= 2 and len(s["diff"]) >= 2
        if not ok:
            problems.append(
                f"{sid}: {s['n']} items, {non_write} non-write, {dict(s['diff'])}"
            )
        rows.append(
            [
                s["title"],
                str(s["n"]),
                *[str(t[k]) for k in TYPES],
                " ".join(f"{k[0]}{v}" for k, v in sorted(s["diff"].items())),
                str(s["seed"]),
            ]
        )
    total = sum(s["n"] for s in sets.values())
    by_type = Counter()
    for s in sets.values():
        by_type.update(s["types"])
    seeds = sum(s["seed"] for s in sets.values())
    n_variants = sum(len(v) for v in variants.values())
    head = ["set", "items", *TYPES, "difficulty", "seed"]
    if args.markdown:
        print("| " + " | ".join(head) + " |")
        print("|" + "---|" * len(head))
        for r in rows:
            print("| " + " | ".join(r) + " |")
        print(
            f"| **total** | **{total}** | "
            + " | ".join(f"**{by_type[k]}**" for k in TYPES)
            + f" | | **{seeds}** |"
        )
    else:
        for r in rows:
            print("  ".join(r))
    print(
        f"\ndrills: {total} in {len(sets)} sets; "
        + ", ".join(f"{k} {by_type[k]}" for k in TYPES)
        + f"; seed items {seeds}"
    )
    print(f"re-solve variants: {n_variants} across {len(variants)} problems")
    if total < 320:
        problems.append(f"only {total} drills (320+)")
    if len(sets) < 26:
        problems.append(f"only {len(sets)} sets (26+)")
    if sum(by_type[k] for k in ("predict", "fix", "translate")) < 70:
        problems.append("fewer than 70 predict/fix/translate drills")
    for k in ("predict", "fix", "translate"):
        if by_type[k] < 20:
            problems.append(f"only {by_type[k]} {k} drills (20+)")
    if n_variants < 75 or len(variants) < 30:
        problems.append(
            f"variants: {n_variants} across {len(variants)} (75+ across 30+)"
        )
    for p in problems:
        print(f"target missed: {p}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
