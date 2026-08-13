---
description: Safe refactor — blast radius, no behavior change, review
argument-hint: "[area or goal]"
---

# Workflow: refactor-safe

Scope: $ARGUMENTS

## Rules

- Mechanical moves over rewrites
- No silent API or schema contract changes
- Auth, tenancy, and delete semantics stay intact

## Steps

1. Map blast radius and tests that must stay green.
2. Write a short plan. End with `--- PLAN COMPLETE — awaiting approval ---` unless told to execute.
3. Execute in small chunks. Behavior stays identical unless the user asked for a fix.
4. Run targeted tests. Summarize with **review-changes** criteria.
5. Report: what moved, what stayed, residual debt, suggested PR title.
