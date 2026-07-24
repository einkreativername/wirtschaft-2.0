# Welle 7 Plan 01: User Profile + Avatar Upload

> **Status:** Draft
> **Aufwand:** 1 Tag

## Goal

User können ihr Profil bearbeiten (Vorname, Nachname, Bio) und ein Avatar-Bild hochladen. Die `/me`-Seite wird zur vollständigen Profil-Page.

## Schema (Migration 0016)

```sql
-- users.avatar_url existiert bereits (text, nullable)
-- Keine Migration nötig — nur neue Endpoints + Page

CREATE TABLE IF NOT EXISTS wirtschaft2.user_avatars (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  file_url        TEXT NOT NULL,
  file_name       VARCHAR(255) NOT NULL,
  mime_type       VARCHAR(64) NOT NULL,
  size_bytes      INTEGER NOT NULL,
  width           INTEGER,
  height          INTEGER,
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)  -- nur ein Avatar pro User
);

CREATE INDEX idx_user_avatars_user_id ON wirtschaft2.user_avatars(user_id);
```

## Backend

### Neue Endpoints

| Method | Path | Auth | Beschreibung |
|--------|------|------|-------------|
| GET | `/users/me` | ✓ | Aktuelles User-Profil (inkl. avatarUrl) |
| PATCH | `/users/me` | ✓ | Profile bearbeiten (firstName, lastName, bio) |
| POST | `/users/me/avatar` | ✓ | Avatar hochladen (multipart/form-data) |
| DELETE | `/users/me/avatar` | ✓ | Avatar löschen |

### userService Erweiterung

- `getMe(userId)` → inkl. avatarUrl aus `user_avatars`
- `updateMe(userId, input)` → update users + avatar
- `uploadAvatar(userId, file)` → speichert in Media-Library + user_avatars

### Avatar-Upload-Logik

1. Multipart-Parse (multer/Busboy)
2. Validierung: JPG/PNG/WebP/GIF, max 5MB, min 100x100px
3. Bild-Optimierung: Sharp → WebP, max 512x512
4. Speichern in `public/uploads/avatars/{userId}/` (lokal) oder S3/R2 (Production)
5. URL in `user_avatars` eintragen + `users.avatarUrl` updaten
6. Alten Avatar löschen (Dateisystem + DB)

## Frontend

### `/me`-Page (bestehende Page erweitern)

- **Avatar-Section**: rundes Bild (80px), Klick → Datei-Input
- **Profile-Form**: firstName, lastName, Bio (textarea, max 500 Zeichen)
- **Save-Button**: optimistic update mit TanStack Query
- **Upload-Feedback**: Progress-Bar, Error-States

### Avatar-Upload-Component

```tsx
// components/profile/AvatarUploader.tsx
interface Props {
  currentUrl?: string;
  onUploaded: (url: string) => void;
}
```

- Drag-and-Drop + Click-to-Upload
- Vorschau vor Upload
- Crop/Resize client-seitig (optional)

## Tests

- [ ] `PATCH /users/me` update name → 200 + neue Werte
- [ ] `PATCH /users/me` mit leerem body → 400
- [ ] `POST /users/me/avatar` gültiges JPG → 201 + URL
- [ ] `POST /users/me/avatar` übergroße Datei → 413
- [ ] `POST /users/me/avatar` zweiter Upload → ersetzt alten Avatar
- [ ] `DELETE /users/me/avatar` → 204 + avatarUrl=null
- [ ] Avatar-Upload: nicht-Bild → 400
- [ ] Avatar-Upload: unauthenticated → 401

## Quality Gates

- [ ] Alle Tests grün (Vitest)
- [ ] TypeScript: kein `any`
- [ ] Image-Optimierung: Sharp (kein external service nötig)
- [ ] Production: S3/R2 Uploads (Platzhalter für jetzt, lokal speichern)
