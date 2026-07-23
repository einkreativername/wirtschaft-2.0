import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export class UploadValidationError extends Error {
  public code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = 'UploadValidationError';
    this.code = code;
  }
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'] as const);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export type AllowedMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ProcessedUpload {
  buffer: Buffer;
  mime: AllowedMime;
  filename: string;
  thumbnail?: Buffer;
}

export interface UploadOptions {
  generateThumbnail?: boolean;
  maxSize?: number;
}

/**
 * Validiert + verarbeitet einen File-Upload.
 *
 * Sicherheits-Layer (in dieser Reihenfolge):
 * 1. Size-Check (10 MB default, configurable)
 * 2. Magic-Bytes-Check via file-type (ignoriert Client-Content-Type!)
 * 3. MIME-Allowlist (nur jpg/png/webp)
 * 4. EXIF-Strip via sharp (.rotate() brennt EXIF-Rotation in Pixel)
 * 5. Safe-Filename: random UUID + sanitized extension
 *
 * Memory-Storage: ALLES passiert in Buffer, nichts wird auf Disk geschrieben.
 */
export async function validateAndProcessUpload(
  buffer: Buffer,
  originalName: string,
  options: UploadOptions = {},
): Promise<ProcessedUpload> {
  const maxSize = options.maxSize ?? MAX_FILE_SIZE;

  // 1. Size-Check
  if (buffer.length === 0) {
    throw new UploadValidationError('Empty file', 'EMPTY_FILE');
  }
  if (buffer.length > maxSize) {
    throw new UploadValidationError(
      `File too large (max ${(maxSize / 1024 / 1024).toFixed(1)} MB)`,
      'FILE_TOO_LARGE',
    );
  }

  // 2+3. Magic-Bytes + Allowlist
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_MIMES.has(detected.mime as AllowedMime)) {
    throw new UploadValidationError(
      `Unsupported file type: ${detected?.mime ?? 'unknown'} (allowed: ${[...ALLOWED_MIMES].join(', ')})`,
      'UNSUPPORTED_MIME',
    );
  }
  const mime = detected.mime as AllowedMime;

  // 4. EXIF-Strip + Auto-Rotation
  const processed = await sharp(buffer).rotate().toBuffer();

  // Thumbnail (optional, 300x300, fit:inside)
  let thumbnail: Buffer | undefined;
  if (options.generateThumbnail) {
    thumbnail = await sharp(processed).resize(300, 300, { fit: 'inside' }).toBuffer();
  }

  // 5. Safe-Filename: random UUID + sanitized extension
  // Path-Traversal-Schutz: nur erste Extension, alphanumerisch + dot
  const rawExt = path.extname(originalName).slice(0, 5).replace(/[^a-z0-9.]/gi, '');
  const safeExt = rawExt || `.${mime.split('/')[1]}`;
  const filename = `${randomUUID()}${safeExt}`;

  return { buffer: processed, mime, filename, thumbnail };
}
