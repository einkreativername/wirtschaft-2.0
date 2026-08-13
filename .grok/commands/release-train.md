---
description: Release train — readiness report, deploy only after explicit GO
argument-hint: "[prod|preview|staging]"
---

# Workflow: release-train

Target env: $ARGUMENTS (default: prod).

1. Run **release-readiness** end-to-end.
2. Stop after the report. Do not deploy unless the user says GO.
3. If deploying: use the project's documented deploy commands from the current intended commit only.
4. After deploy: smoke list from the report; note rollback SHA.
