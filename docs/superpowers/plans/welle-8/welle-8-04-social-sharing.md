# Welle 8 Plan 04: Social Sharing (WhatsApp, Email)

> **Status:** Draft
> **Aufwand:** 0.5 Tage
> **Spec:** Welle 8-04 Social + Messaging

## Goal

Share-Buttons für Groups + Products (WhatsApp, Email, Copy-Link). Viraler Loop: User teilt Lieblings-Group/Produkt.

## Bestehend (Welle 6-08)

- `ShareButtons.tsx` (Marketing-Landing, weißt über existierende Component zu prüfen)

## Was fehlt

- Integration in GroupDashboard
- Integration in ProductDetail
- WhatsApp deep-link: `https://wa.me/?text=<urlencoded>`
- Email mailto: `subject=<>&body=<>`
- Web Share API für mobile (`navigator.share()`)
- Plausible-Event `share_clicked`

## Implementation

```typescript
// components/ui/ShareButtons.tsx (reuse existing)
<ShareButtons 
  url={`https://wirtschaft.local/groups/${groupId}`}
  title={groupName}
  channels={['whatsapp', 'email', 'copy', 'native']}
  data-testid="share-buttons"
/>
```

## Acceptance

- [ ] Share-Buttons in GroupDashboard (Header)
- [ ] Share-Buttons in ProductDetail (Header)
- [ ] WhatsApp-Link öffnet wa.me mit prefilled text
- [ ] Email-Link öffnet mailto: mit subject + body
- [ ] Copy-Link fokussiert URL in Clipboard + Toast
- [ ] Mobile: Native Share Sheet (navigator.share)
- [ ] Plausible-Event getrackt
- [ ] Tests grün
