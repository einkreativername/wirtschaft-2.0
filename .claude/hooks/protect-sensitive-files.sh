#!/usr/bin/env bash
# PreToolUse — block edits to secrets, lockfiles, and .git internals.
# Works for Claude Code (snake_case) and Grok (camelCase).
set -euo pipefail

command -v jq >/dev/null 2>&1 || { echo "protect-sensitive-files: jq missing — hook skipped" >&2; exit 0; }

input=$(cat)
tool_name=$(echo "$input" | jq -r '.tool_name // .toolName // empty')
file_path=$(echo "$input" | jq -r '
  .tool_input.file_path
  // .toolInput.file_path
  // .toolInput.path
  // .tool_input.edits[0].file_path
  // .toolInput.edits[0].file_path
  // empty
')

case "$tool_name" in
  Edit|Write|MultiEdit|NotebookEdit|search_replace) ;;
  *) exit 0 ;;
esac

[[ -z "$file_path" || "$file_path" == "null" ]] && exit 0

basename="${file_path##*/}"

deny() {
  local reason="$1"
  printf '%s\n' "{\"decision\":\"deny\",\"reason\":\"$reason\",\"hookSpecificOutput\":{\"permissionDecision\":\"deny\"},\"systemMessage\":\"$reason\"}"
  exit 2
}

if [[ "$file_path" == *".env"* ]] || [[ "$basename" == ".env" ]] \
  || [[ "$file_path" == *"credentials"* ]] || [[ "$file_path" == *"secrets."* ]]; then
  deny "Blocked: .env/credentials/secrets nicht per Edit — nutze den Secret-Store des Projekts."
fi

if [[ "$basename" == "package-lock.json" ]] || [[ "$basename" == "pnpm-lock.yaml" ]] \
  || [[ "$basename" == "yarn.lock" ]] || [[ "$basename" == "bun.lock" ]] \
  || [[ "$basename" == "Cargo.lock" ]] || [[ "$basename" == "poetry.lock" ]]; then
  deny "Blocked: Lockfiles nur über den Package-Manager ändern."
fi

if [[ "$file_path" == .git/* ]] || [[ "$file_path" == */.git/* ]]; then
  deny "Blocked: .git/ ist geschützt."
fi

exit 0
