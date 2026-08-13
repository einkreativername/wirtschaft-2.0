---
description: Orchestrate a new feature — spec → implement → review
argument-hint: "[issue or short description]"
---

# Workflow: new-feature

Input: $ARGUMENTS

## Phase 1 — Spec

1. Run **feature-spec**.
2. Stop after `--- SPEC COMPLETE — awaiting approval ---` unless the user already said to implement.

## Phase 2 — Implement

Small slices. Follow project capability order if `AGENTS.md` defines one; otherwise domain/data → API → UI → docs.

## Phase 3 — Verify

- Targeted tests for touched packages
- **ui-audit** if UI changed
- **review-changes** (or `code-reviewer` agent)

## Phase 4 — Ship (only if asked)

Branch from default branch, open PR, Conventional Commits. Never force-push to main. Do not deploy unless asked — then **release-readiness** first.
