# Welle 6 Plan 03: Admin-Beta-Signups + Media + Settings

> **Status:** ✅ DONE (2026-07-24) | **Aufwand:** 1 Tag

## Goal

Admin verwaltet Beta-Signup-Leads, Media-Library, Platform-Settings.

## Task 1: Beta-Signup-Liste

**Files:**
- Create: `src/pages/admin/BetaSignups.tsx`
- Create: `src/components/admin/BetaSignupRow.tsx`
- Create: `src/lib/queries/admin.ts` (useBetaSignups, useUpdateBetaSignup)

**Features:**
- Liste mit Email, Name, Timestamp, IP
- Status-Update (PENDING, CONTACTED, CONVERTED, REJECTED)
- CSV-Export
- Search/Filter

## Task 2: Media-Library

**Files:**
- Create: `src/pages/admin/MediaLibrary.tsx`
- Create: `src/components/admin/MediaGrid.tsx`

**Features:**
- Grid mit allen hochgeladenen Bildern
- Filter: Bucket, Type, Date
- Delete (mit Confirm)
- Detail-View (URL, Größe, MIME, Owner)

## Task 3: Platform-Settings

**Files:**
- Create: `src/pages/admin/PlatformSettings.tsx`

**Features:**
- Maintenance-Mode Toggle
- Beta-Signup-Active Toggle
- Default-Producer-Radius (50km)
- Custom-Welcome-Message
- Legal-Texts-Editor (Imprint, Terms, Privacy)

## Definition of Done

- [x] Beta-Signup-Liste mit CSV-Export (`/admin/beta-signups`)
- [x] Media-Library mit Delete (`/admin/media`, base64 upload, soft-delete)
- [x] Platform-Settings mit Maintenance-Mode (`/admin/settings` + `/public/settings`)
- [x] Tests green
- [x] Quality-Gates
