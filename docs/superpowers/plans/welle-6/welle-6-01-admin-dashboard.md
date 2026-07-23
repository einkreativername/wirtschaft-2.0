# Welle 6 Plan 01: Admin-Dashboard + User-Management

> **Status:** Draft | **Aufwand:** 1.5 Tage

## Goal

Admin sieht Platform-Stats und kann User verwalten.

## Task 1: Admin-Dashboard

**Files:**
- Create: `src/pages/admin/AdminDashboard.tsx`
- Create: `src/components/admin/PlatformStats.tsx`
- Create: `src/lib/queries/admin.ts`

**AdminDashboard.tsx:**
- Stats: Total Users, Total Producers, Total Orders (30d), Revenue (30d), Pending Verifications
- Recent Activity Feed
- Quick-Actions (Verify Producer, Ban User, etc.)

## Task 2: User-Management

**Files:**
- Create: `src/pages/admin/UserManagement.tsx`
- Create: `src/components/admin/UserTable.tsx`
- Create: `src/components/admin/UserDetailDrawer.tsx`
- Create: `src/lib/queries/admin.ts` (useUsers, useUpdateUser, useDeleteUser)

**UserTable.tsx (Skizze):**
- Spalten: Email, Name, Role, Onboarded, Active, Created
- Filter: Role, Active, Search
- Bulk-Actions: Activate, Deactivate, Delete
- Per-Row: View Detail (Drawer)

## Definition of Done

- [ ] Admin-Dashboard mit 5 KPIs
- [ ] User-Management mit Filter, Sort, Bulk-Actions
- [ ] User-Detail-Drawer
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
