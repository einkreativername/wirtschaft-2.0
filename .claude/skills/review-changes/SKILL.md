---
name: review-changes
description: >
  Structured code review of the current diff. Use when the user asks for
  review, pre-PR validation, or /review-changes. Read-only. Prefer the
  code-reviewer agent for large diffs; use this skill for a single-pass review.
---

# Review Changes

Read-only review of `git diff main...HEAD` or the working tree.

## Steps

1. Scope the diff. If empty, output exactly: `No reviewable changes in scope — skipping review.`
2. Map blast radius (callers, tests, deploy files).
3. Check tests for the touched surface.
4. Check security-sensitive paths (auth, secrets, public routes).
5. If `code-review-graph` MCP is available, start with `get_minimal_context`.

## Output

### Summary
### Critical (must fix)
- `path:line` — issue — fix
### Major (should fix)
### Minor (consider)
### Positive
### Verdict
**APPROVE** / **REQUEST CHANGES**
