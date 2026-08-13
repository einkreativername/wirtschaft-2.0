---
name: continue-wave
description: >
  Continue the current repo's next unfinished unit of work from git + spec
  plans, without re-planning. Use when the user says weiter, proceed, mach
  weiter, continue implementation, nächste Welle, or runs /continue-wave.
  Not for new features with no existing plan.
---

# Continue wave

Do not invent a new plan. Resume the repo's existing track.

## Load

1. `git status -sb` and `git log -8 --oneline`
2. `AGENTS.md` / `CLAUDE.md` if present
3. Spec plans, first match that exists:
   - `docs/superpowers/plans/` (Wellen / numbered plans)
   - `docs/superpowers/specs/`
   - `.claude/plans/`
4. Open checkboxes (`- [ ]`) in the newest relevant plan. Ignore `.old` files.

If `$ARGUMENTS` names a wave or path, restrict to that.

## Pick the next unit

One unit only: the first unchecked task whose dependencies look done (previous boxes checked, or already in `git log`). If the working tree is dirty, finish or report that before starting a new unit.

If nothing is unchecked, say the wave is complete and stop.

## Execute

1. State the chosen unit in one sentence (file + checkbox text).
2. Implement just that unit. Follow repo capability order if `AGENTS.md` defines one.
3. Run the targeted test/lint the repo documents for that surface.
4. Report: what landed, what is still unchecked, suggested commit message.

Do not start the next checkbox unless the user already said "der Reihe nach" / "alles".
