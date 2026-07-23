# Welle 1 Plan 07: Bucket 05 — Uploads (Magic-Bytes + EXIF-Strip)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/05-uploads/`
> **Geschätzter Aufwand:** 0.5 Tage

## Goal

File-Upload-Pipeline mit:
- Magic-Bytes-Check (file-type, ignoriert Client-Content-Type)
- MIME-Allowlist (jpg, png, webp)
- Safe-Filename-Sanitization
- Random-Server-Filename
- EXIF-Strip via sharp
- Memory-Storage (Magic-Bytes + EXIF vor Disk-Write)

## Task 1: upload.ts

**File:** `src/lib/upload.ts`

```typescript
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export class UploadValidationError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'] as const);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export interface ProcessedUpload {
  buffer: Buffer;
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
  filename: string;
  thumbnail?: Buffer;
}

export async function validateAndProcessUpload(
  buffer: Buffer,
  originalName: string,
  options: { generateThumbnail?: boolean; maxSize?: number } = {}
): Promise<ProcessedUpload> {
  const maxSize = options.maxSize ?? MAX_FILE_SIZE;
  if (buffer.length > maxSize) {
    throw new UploadValidationError(`File too large (max ${maxSize} bytes)`, 'FILE_TOO_LARGE');
  }

  // Magic-Bytes-Check (ignoriert Client-Content-Type)
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_MIMES.has(detected.mime as any)) {
    throw new UploadValidationError(
      `Unsupported file type: ${detected?.mime ?? 'unknown'} (allowed: ${[...ALLOWED_MIMES].join(', ')})`,
      'UNSUPPORTED_MIME'
    );
  }

  const mime = detected.mime as 'image/jpeg' | 'image/png' | 'image/webp';

  // EXIF-Strip via sharp (rotation wird in Pixel gebrannt)
  const processed = await sharp(buffer).rotate().toBuffer();

  // Thumbnail (optional, 300x300)
  let thumbnail: Buffer | undefined;
  if (options.generateThumbnail) {
    thumbnail = await sharp(processed).resize(300, 300, { fit: 'inside' }).toBuffer();
  }

  // Safe-Filename: random UUID + extension
  const ext = path.extname(originalName).slice(0, 5).replace(/[^a-z0-9.]/gi, '');
  const safeExt = ext || `.${mime.split('/')[1]}`;
  const filename = `${randomUUID()}${safeExt}`;

  return { buffer: processed, mime, filename, thumbnail };
}
```

**Test:** `src/__tests__/lib/upload.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { validateAndProcessUpload, UploadValidationError } from '../upload';
import fs from 'node:fs';
import path from 'node:path';

describe('upload.validateAndProcessUpload', () => {
  it('accepts JPEG', async () => {
    // Minimal valid JPEG
    const jpegBuffer = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43,
      0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
      0x09, 0x08, 0x0a, 0x0c, 0x14, 0x0d, 0x0c, 0x0b, 0x0b, 0x0c, 0x19, 0x12,
      0x13, 0x0f, 0x14, 0x1d, 0x1a, 0x1f, 0x1e, 0x1d, 0x1a, 0x1c, 0x1c, 0x20,
      0x24, 0x2e, 0x27, 0x20, 0x22, 0x2c, 0x23, 0x1c, 0x1c, 0x28, 0x37, 0x29,
      0x2c, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1f, 0x27, 0x39, 0x3d, 0x38, 0x32,
      0x3c, 0x2e, 0x33, 0x34, 0x32, 0xff, 0xd9
    ]);
    
    const result = await validateAndProcessUpload(jpegBuffer, 'test.jpg');
    expect(result.mime).toBe('image/jpeg');
    expect(result.filename).toMatch(/^[a-f0-9-]+\.jpg$/);
  });

  it('rejects non-image (PDF)', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.4\n...');
    await expect(validateAndProcessUpload(pdfBuffer, 'doc.pdf')).rejects.toThrow(UploadValidationError);
  });

  it('rejects EXE despite image/jpeg Content-Type (magic-bytes wins)', async () => {
    // This is a fake "exe" claiming to be jpeg
    const fakeExe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00');
    await expect(validateAndProcessUpload(fakeExe, 'malware.jpg')).rejects.toThrow(/Unsupported file type/);
  });

  it('rejects too-large files', async () => {
    const tooBig = Buffer.alloc(11 * 1024 * 1024);
    await expect(validateAndProcessUpload(tooBig, 'big.jpg', { maxSize: 10 * 1024 * 1024 })).rejects.toThrow(/too large/);
  });

  it('sanitizes filename with path traversal', async () => {
    const tiny = Buffer.from([0xff, 0xd8, 0xff, 0xd9]); // minimal JPEG
    const result = await validateAndProcessUpload(tiny, '../../../etc/passwd.jpg');
    expect(result.filename).not.toContain('..');
    expect(result.filename).not.toContain('/');
  });
});
```

**Commit:** `feat(uploads): magic-bytes + EXIF-strip + safe-filename`

## Verification Checklist

- [ ] Tests PASSED (5+ Tests)
- [ ] Coverage ≥ 80%
- [ ] JPEG/PNG/WebP akzeptiert, andere rejected
- [ ] Path-Traversal in Filename wird sanitized
- [ ] EXIF wird gestrippt
