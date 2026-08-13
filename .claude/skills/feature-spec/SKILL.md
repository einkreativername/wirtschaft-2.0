---
name: feature-spec
description: >
  Aus Issue, Idee oder loser Anforderung eine strukturierte Feature-Spec erzeugen:
  Problem, Scope, Akzeptanzkriterien, betroffene Dateien, Risiken, Testplan.
  Use when: (1) the user asks for a spec, acceptance criteria, or an
  implementation plan for a feature; (2) starting multi-file work without an
  existing spec; (3) an issue or rough idea needs scoping before code;
  (4) the user runs /feature-spec.
  Not for pure bug fixes or single-file changes — implement those directly.
---

# Feature Spec

Turn an issue, idea, or rough requirement into an implementation spec.
**Do not implement** unless the user explicitly asks for code after the spec.

## Process

1. Load `AGENTS.md`, `CLAUDE.md`, `docs/WORKING-PRINCIPLES.md`, and relevant `docs/`.
2. Search for similar features. Prefer extending existing patterns.
3. Write the spec in the format below.
4. End with `--- SPEC COMPLETE — awaiting approval ---` and stop, unless the user already said to implement.

## Output

```markdown
# Spec: <Title>

## Problem / Job-to-be-done
…

## Non-Goals
…

## User-facing behaviour
| Role | Flow |
|------|------|
| … | … |

## Acceptance criteria
- [ ] Loading / Empty / Error / Mobile / a11y covered
- [ ] …

## Affected surfaces
| Layer | Paths (verified) | Change |
|-------|------------------|--------|
| … | … | … |

## API / data sketch (if needed)
…

## Security checklist
- [ ] Auth on mutating paths
- [ ] Tenant / ownership in the query
- [ ] No secrets in logs or responses

## Test plan
…

## Rollout / flags / migrations
…

## Open questions
1. …
```

## Quality bar

- Criteria are testable
- Paths exist on disk (or are marked as new)
- Non-goals prevent scope creep
