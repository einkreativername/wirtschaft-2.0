# Welle 11 Plan 02: Pilot-Region-Notifications

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** 11-2 Operations

## Goal

Email-Benachrichtigungen an Pilot-Region-Contacts + Admins bei Status-Übergängen. Audit-Log-Eintrag existiert bereits.

## Bestehend (Welle 10)

- `pilotService` mit `setStatus(pilotId, newStatus, actorId)`
- `emailService` mit `sendEmail()` (Resend oder Pino-Logger)
- Audit-Log-Eintrag bei Status-Change

## Was fehlt

- Trigger in `pilotService.setStatus` für Email-Versand
- Email-Templates (2 Stück: ACTIVE + ARCHIVED)
- i18n (DE + EN)
- DLQ-Pattern falls Email fehlschlägt (Log + Retry)

## Email-Templates

### pilot-region-active.mjml
- Subject (DE): "Ihre Pilot-Region '{name}' ist jetzt aktiv"
- Subject (EN): "Your pilot region '{name}' is now active"
- Body: Welcome, Onboarding-Links, Contact-Daten

### pilot-region-archived.mjml
- Subject (DE): "Pilot-Region '{name}' archiviert"
- Subject (EN): "Pilot region '{name}' archived"
- Body: Begründung (vom Admin im setStatus-Call), Archiv-Links

## Implementation

```typescript
// pilotService.ts
async setStatus(pilotId, newStatus, actorId, reason) {
  // ... existing logic ...
  
  // NEU: Email-Trigger
  if (newStatus === 'ACTIVE' || newStatus === 'ARCHIVED') {
    await emailService.sendPilotStatusEmail(pilot, newStatus, reason, locale);
  }
}
```

`emailService.sendPilotStatusEmail()` nutzt MJML-Templates (aus 11-4) und sendet an Pilot-Region-Contact (aus `pilot_regions.contact_email`).

## Acceptance

- [ ] `setStatus('ACTIVE')` triggert Email an Contact
- [ ] `setStatus('ARCHIVED')` triggert Email mit Reason
- [ ] Locale wird aus Pilot-Region-Settings geholt (DE default)
- [ ] Email-Fehler wird geloggt, blockiert aber nicht den Status-Change
- [ ] Tests grün (Mock Resend)
