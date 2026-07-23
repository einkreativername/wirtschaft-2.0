# Welle 6 Plan 02: Admin-Producer-Verification + Moderation

> **Status:** Draft | **Aufwand:** 1.5 Tage

## Goal

Admin kann Producer verifizieren, Produkte moderieren, Pickup-Locations prüfen.

## Task 1: Producer-Verification-Queue

**Files:**
- Create: `src/pages/admin/ProducerVerification.tsx`
- Create: `src/components/admin/ProducerVerificationCard.tsx`
- Create: `src/lib/queries/admin.ts` (usePendingProducers, useVerifyProducer, useRejectProducer)

**ProducerVerificationCard.tsx:**
- Producer-Info (Business-Name, Adresse, Geo)
- Verifikations-Dokumente (Preview)
- Approve / Reject Buttons
- Notes-Feld (für Admin-Comments)

## Task 2: Product-Moderation

**Files:**
- Create: `src/pages/admin/ProductModeration.tsx`
- Create: `src/components/admin/ProductModerationRow.tsx`

## Task 3: Pickup-Location-Moderation

**Files:**
- Create: `src/pages/admin/PickupLocationModeration.tsx`

## Definition of Done

- [ ] Producer-Queue mit Approve/Reject
- [ ] Document-Preview
- [ ] Email-Notification bei Approve/Reject (via wirtschaft-notify-dispatch)
- [ ] Product-Moderation (Flag, Hide, Delete)
- [ ] Pickup-Location-Moderation
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
