"""Validates every snippet under content/ (see docs/PLAN.md section 3.4).

M0 placeholder: checks the Python version and lists content files. The full
checks (compile, tests, metadata, style, prompt rules) arrive in M1.
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"


def main() -> int:
    if sys.version_info < (3, 11):
        print("Python 3.11+ required", file=sys.stderr)
        return 1
    files = sorted(CONTENT.rglob("*.py")) if CONTENT.exists() else []
    print(f"validate: {len(files)} content file(s), Python {sys.version.split()[0]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
