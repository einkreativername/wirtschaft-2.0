---
name: ui-audit
description: >
  Read-only UI/UX review against design tokens, IA, a11y, and anti-patterns.
  Use when: (1) the user asks for a UI audit, UX review, or consistency check;
  (2) a diff adds or changes pages, nav, or design tokens; (3) the user runs
  /ui-audit. Not for implementing fixes unless asked after the report.
---

# UI Audit

Read-only. Default scope: working tree / branch vs `main`. `$ARGUMENTS` can name paths.

## Load first

1. `.claude/rules/frontend-ui.md`
2. Project design-token / IA files if they exist
3. Diff

## Checklist

- Tokens instead of hardcoded hex
- Loading / Empty / Error on data surfaces
- Icon-only buttons have `aria-label`
- Focus rings, keyboard, dialog focus-trap
- No archive/legacy re-imports
- Confirm copy on irreversible actions
- KPI totals not derived from limited list length

## Output

```markdown
# UI Audit — <scope> — <date>

## Summary
## Critical
- `path:line` — issue — suggested fix
## Major
## Minor
## Positive
## Verdict
PASS / PASS WITH NITS / FAIL
```
