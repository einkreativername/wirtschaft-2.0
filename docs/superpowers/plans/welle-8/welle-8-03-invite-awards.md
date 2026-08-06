# Welle 8 Plan 03: Invite-Awards (Referral-Programm)

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** Welle 8-03 Social + Messaging

## Goal

Jeder User bekommt einen eindeutigen Invite-Code. Eingabe beim Onboarding gewährt Referee + Ref je 5€ Gutschrift.

## Bestehend (Welle 8-03)

- `users.referralCode` Spalte (varchar(16), unique index)
- `users.referredBy` Spalte (bigint FK)
- `users.inviteCreditsCents` Spalte (default 0)
- `referralCode` Index

## Was fehlt

- Referral-Code-Generierung beim Register (8-stelliger Base32-String)
- Onboarding-Step: "Hast du einen Invite-Code?" (optional, skip-able)
- Backend-Route: `POST /auth/redeem-invite { code }` → set `referredBy`, +5€ to both
- UI: Share-Button "Lade Freunde ein" mit eigenem Code
- Plausible-Event `invite_redeemed`

## Implementation

```typescript
// auth/inviteService.ts
export const inviteService = {
  generateCode(userId: number): string {
    return base32.encode(randomBytes(5)) + userId.toString(36);
  },
  
  async redeemCode(refereeId: number, code: string) {
    const referrer = await findByReferralCode(code);
    if (!referrer || referrer.id === refereeId) throw new BadRequestError('Invalid code');
    await db.update(users).set({ referredBy: referrer.id, inviteCreditsCents: 500 })
      .where(eq(users.id, refereeId));
    await db.update(users).set({ inviteCreditsCents: sql`invite_credits_cents + 500` })
      .where(eq(users.id, referrer.id));
  },
  
  async applyCreditsOnFirstOrder(userId: number, totalCents: number) {
    const credits = await getCredits(userId);
    if (credits === 0 || !user.firstOrderAt) return totalCents;
    const discount = Math.min(credits, totalCents);
    await deductCredits(userId, discount);
    return totalCents - discount;
  },
};
```

## Acceptance

- [ ] Jeder neue User bekommt automatisch einen 8-stelligen Code
- [ ] `/settings/invite` zeigt eigenen Code + Share-Button
- [ ] Onboarding-Step akzeptiert Code (optional)
- [ ] Code-Redeem: 5€ für Referee + 5€ für Referrer
- [ ] Credits werden bei erster Bestellung automatisch abgezogen
- [ ] Tests grün
