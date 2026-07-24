# Welle 7 Plan 05: Validation + Cutover-Readiness-Check

> **Status:** Draft | **Aufwand:** 1 Tag

## Goal

Vor dem Cutover verifizieren, dass alle Daten korrekt migriert sind. Cutover-Readiness-Check muss grün sein.

## Validation-Script

`scripts/migration/validation.ts`:

```typescript
async function runValidation() {
  const checks: Array<{ name: string; pass: boolean; detail: string }> = [];

  // Check 1: User-Count
  const [oldUsers, newUsers] = await Promise.all([
    db.execute(sql`SELECT count(*) FROM public.users WHERE "deletedAt" IS NULL`),
    db.execute(sql`SELECT count(*) FROM wirtschaft2.users`),
  ]);
  checks.push({
    name: 'User-Count',
    pass: oldUsers.rows[0].count === newUsers.rows[0].count,
    detail: `1.0: ${oldUsers.rows[0].count}, 2.0: ${newUsers.rows[0].count}`,
  });

  // Check 2: Producer-Count
  // ... analog

  // Check 3: Product-Count
  // ... analog

  // Check 4: Order-Count (parent + children)
  // ... analog

  // Check 5: ID-Translation-Coverage
  // ... alle entities

  // Check 6: bcrypt-Hash-Login-Test (mit 5 zufälligen Usern)
  // (Requires Server-Restart — skip in CI)

  // Check 7: Sample-Query (10 zufällige Produkte mit Offers)
  // ... 10 zufällige Products, verify alle offers migriert

  // Output
  const failed = checks.filter(c => !c.pass);
  console.log(`\n=== Cutover-Readiness-Check ===\n`);
  checks.forEach(c => {
    console.log(`${c.pass ? '✅' : '❌'} ${c.name}: ${c.detail}`);
  });
  console.log(`\nResult: ${failed.length === 0 ? 'PASSED' : 'FAILED'} (${failed.length} failures)`);

  if (failed.length > 0) process.exit(1);
}
```

## Cutover-Readiness-Check (CLI)

```bash
npx tsx scripts/migration/validation.ts

# Expected: 7+ ✅, 0 ❌
# If any ❌, fix and re-run
```

## Tests

- Run with full Dev-DB (real data)
- Run with empty DB (should fail gracefully)
- Run with partially-migrated DB (should report specific missing tables)

## Definition of Done

- [ ] Validation-Script mit 7+ Checks
- [ ] Cutover-Readiness-Check PASSED für Dev-DB
- [ ] Cutover-Readiness-Check PASSED für Staging-DB (mit Production-1.0-Daten)
- [ ] All Quality-Gates PASSED
