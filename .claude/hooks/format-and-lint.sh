#!/bin/bash
# PostToolUse hook: format with Prettier and lint with ESLint the file just
# edited (local binaries only, never npx downloads). Exit 2 surfaces stderr
# to Claude.
INPUT=$(cat)
# node, not jq: jq isn't installed on this machine
FILE_PATH=$(printf '%s' "$INPUT" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input?.file_path??"")}catch{}})')
[[ -z "$FILE_PATH" ]] && exit 0

case "$FILE_PATH" in
  *.ts | *.tsx | *.js | *.mjs | *.json | *.css) ;;
  *) exit 0 ;;
esac

ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
cd "$ROOT" || exit 0
BIN="$ROOT/node_modules/.bin"
[[ -x "$BIN/prettier" ]] || exit 0

"$BIN/prettier" --write --log-level silent "$FILE_PATH" 2>/dev/null || true

case "$FILE_PATH" in
  *.ts | *.tsx | *.js | *.mjs)
    if ! OUT=$("$BIN/eslint" --no-warn-ignored "$FILE_PATH" 2>&1); then
      echo "$OUT" >&2
      exit 2
    fi
    ;;
esac
exit 0
