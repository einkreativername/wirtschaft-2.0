# W13-6 — Browser-Audit-Pass 4 (W12-11 Nachzug)

> **Status:** Draft
> **Aufwand:** 0.5d (variabel je nach Findings)
> **Spec:** `docs/superpowers/specs/welle-13.md` (W13-6)
> **Vorbedingung:** W12-11 (Browser-Audit) wurde von Sebi durchgeführt

## Goal

Alle in W12-11 gefundenen Browser-Bugs fixen. Plus A11y-Pass (axe-core in Tests), Keyboard-Navigation-Test, Reduced-Motion-Verifikation.

## Scope

### A. Fixes aus W12-11 Findings

`docs/superpowers/issues/ui-audit-welle-12-pre.md` enthält den Status-Tracker für W12-11. Jeder Bug dort mit Status `❌` oder `⚠️` wird in dieser Welle gefixt.

Pro Bug:
- Reproduzieren (Browser oder Test)
- Fix in zuständigem Modul
- Test schreiben (verhindert Regression)
- Commit
- Status in Audit-Doc auf `✅` setzen

### B. A11y-Audit (axe-core)

- `axe-core` in Vitest-Tests für Haupt-Views
- `vitest-axe` (existiert bereits in webapp) ausbauen
- A11y-Tests für: Landing, SignIn, SignUp, Discover, ProductDetail, Cart, OrdersList, GroupDashboard, AdminDashboard

### C. Keyboard-Navigation

- Manual-Test: Tab durch Haupt-Views, alle interaktiven Elemente erreichbar
- Skip-to-Content-Link (existiert in AppShell) verifiziert
- Focus-Trap im MobileNav-Drawer (in W12-14 als TODO markiert)
- Focus-Ring sichtbar (Tailwind `focus-visible:ring-2`)

### D. Reduced-Motion

- `motion`-Library mit `prefers-reduced-motion` respektieren
- Test: `window.matchMedia('(prefers-reduced-motion: reduce)')` mocken
- Animationen werden zu Cross-Fade oder statisch, wenn User reduced-motion bevorzugt

### E. Screen-Reader-Test (light)

- Manual-Test mit VoiceOver/NVDA auf Landing + SignIn
- aria-labels korrekt
- Live-Regionen für Toasts/Banners (role="status", aria-live="polite")
- Form-Validation: aria-invalid + aria-describedby für Error-Messages

## Implementation

```
apps/webapp/src/
  __tests__/
    a11y/landing.test.tsx           (NEU — axe-core)
    a11y/signin.test.tsx            (NEU)
    a11y/discover.test.tsx          (NEU)
    ...
  components/
    ErrorBoundary.tsx               (MODIFY — Fixes)
    layout/MobileNav.tsx            (MODIFY — Focus-Trap)
    layout/AppShell.tsx             (MODIFY — Live-Region für Toasts)
  components/ui/                    (MODIFY — aria-labels + reduced-motion)
docs/superpowers/issues/
  ui-audit-welle-12-pre.md          (MODIFY — Status pro Bug)
```

## Acceptance

- [ ] Alle Bugs aus W12-11 haben Status `✅` in `ui-audit-welle-12-pre.md`
- [ ] A11y-Tests (axe-core) für 8 Haupt-Views, alle ohne Violations
- [ ] Keyboard-Navigation: Tab-Order sinnvoll in allen Haupt-Views
- [ ] Focus-Trap im MobileNav-Drawer (Escape + Tab + Shift-Tab)
- [ ] Reduced-Motion respektiert (Cross-Fade statt Slide)
- [ ] Form-Validation aria-invalid + aria-describedby
- [ ] Toasts/Banners in Live-Region
- [ ] Typecheck, Lint, alle Tests grün
- [ ] Manual-Browser-Test mit Screen-Reader dokumentiert
