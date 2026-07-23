# Welle 1 Plan 02: Bucket 09 — Crypto (AES-256-GCM)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/09-crypto/`
> **Geschätzter Aufwand:** 0.5 Tage

## Goal

AES-256-GCM Encryption/Decryption mit Key-Rotation in `src/lib/crypto.ts`. Wird in Welle 1 Plan 03 (Auth) für Refresh-Token-Hashing gebraucht.

## Architecture

```
src/lib/crypto.ts
├── encrypt(plaintext, key) → "v1:iv:tag:ct"  # Base64-encoded
├── decrypt(ciphertext, key) → plaintext
├── rotateKey(oldKey, newKey) → re-encrypt helper
└── generateKey() → Buffer (32 bytes)
```

Format: `v1:<base64-iv>:<base64-tag>:<base64-ciphertext>` — `v1` ist Version-Prefix für zukünftige Rotation.

## Task 1: crypto.ts

**Files:**
- Create: `src/lib/crypto.ts`
- Create: `src/__tests__/lib/crypto.test.ts`

**File:** `src/lib/crypto.ts`

```typescript
import { createCipheriv, createDecipheriv, randomBytes, type CipherGCMTypes } from 'node:crypto';

const ALGORITHM: CipherGCMTypes = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits (GCM-Standard)
const TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits
const VERSION_PREFIX = 'v1:';

/**
 * Generiert einen neuen 32-Byte Encryption-Key.
 */
export function generateKey(): Buffer {
  return randomBytes(KEY_LENGTH);
}

/**
 * Lädt Encryption-Key aus Env-Var.
 * Erwartet Base64-kodierten 32-Byte-Key.
 */
export function loadKeyFromEnv(envVar = 'ENCRYPTION_KEY'): Buffer {
  const keyBase64 = process.env[envVar];
  if (!keyBase64) {
    throw new Error(`${envVar} env var is required`);
  }
  const key = Buffer.from(keyBase64, 'base64');
  if (key.length !== KEY_LENGTH) {
    throw new Error(`${envVar} must be ${KEY_LENGTH} bytes (base64-decoded), got ${key.length}`);
  }
  return key;
}

/**
 * Verschlüsselt plaintext mit AES-256-GCM.
 * Output-Format: "v1:<base64-iv>:<base64-tag>:<base64-ciphertext>"
 */
export function encrypt(plaintext: string, key: Buffer): string {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`Key must be ${KEY_LENGTH} bytes, got ${key.length}`);
  }
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VERSION_PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${ct.toString('base64')}`;
}

/**
 * Entschlüsselt einen AES-256-GCM-Ciphertext.
 * Erwartet Format: "v1:<base64-iv>:<base64-tag>:<base64-ciphertext>"
 */
export function decrypt(ciphertext: string, key: Buffer): string {
  if (!ciphertext.startsWith(VERSION_PREFIX)) {
    throw new Error('Invalid ciphertext format (missing version prefix)');
  }
  const parts = ciphertext.slice(VERSION_PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid ciphertext format (expected 3 parts)');
  }
  const [ivB64, tagB64, ctB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const ct = Buffer.from(ctB64, 'base64');
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ct), decipher.final()]);
  return plaintext.toString('utf8');
}

/**
 * Hilfsfunktion: Verschlüsselt mit oldKey, entschlüsselt mit oldKey, verschlüsselt mit newKey.
 * Für Key-Rotation ohne Downtime.
 */
export function rotateKey(ciphertext: string, oldKey: Buffer, newKey: Buffer): string {
  const plaintext = decrypt(ciphertext, oldKey);
  return encrypt(plaintext, newKey);
}
```

**File:** `src/__tests__/lib/crypto.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { encrypt, decrypt, generateKey, rotateKey, loadKeyFromEnv } from '../crypto';

describe('crypto', () => {
  it('roundtrip: encrypt → decrypt returns original', () => {
    const key = generateKey();
    const plaintext = 'Hello, WIRtschaft!';
    const ciphertext = encrypt(plaintext, key);
    expect(ciphertext).toMatch(/^v1:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/);
    expect(decrypt(ciphertext, key)).toBe(plaintext);
  });

  it('different IVs produce different ciphertexts', () => {
    const key = generateKey();
    const plaintext = 'Same plaintext';
    const ct1 = encrypt(plaintext, key);
    const ct2 = encrypt(plaintext, key);
    expect(ct1).not.toBe(ct2);
  });

  it('wrong key throws', () => {
    const key1 = generateKey();
    const key2 = generateKey();
    const ct = encrypt('secret', key1);
    expect(() => decrypt(ct, key2)).toThrow();
  });

  it('tampered ciphertext throws (auth-tag fails)', () => {
    const key = generateKey();
    const ct = encrypt('secret', key);
    const tampered = ct.replace(/.$/, 'X'); // letztes Zeichen ändern
    expect(() => decrypt(tampered, key)).toThrow();
  });

  it('rotateKey produces decryptable ciphertext with new key', () => {
    const oldKey = generateKey();
    const newKey = generateKey();
    const plaintext = 'data';
    const oldCt = encrypt(plaintext, oldKey);
    const newCt = rotateKey(oldCt, oldKey, newKey);
    expect(decrypt(newCt, newKey)).toBe(plaintext);
  });

  it('loadKeyFromEnv throws if env not set', () => {
    const original = process.env.ENCRYPTION_KEY;
    delete process.env.ENCRYPTION_KEY;
    expect(() => loadKeyFromEnv()).toThrow();
    if (original) process.env.ENCRYPTION_KEY = original;
  });

  it('loadKeyFromEnv accepts valid 32-byte base64', () => {
    const original = process.env.ENCRYPTION_KEY;
    const key = generateKey();
    process.env.ENCRYPTION_KEY = key.toString('base64');
    expect(() => loadKeyFromEnv()).not.toThrow();
    if (original) process.env.ENCRYPTION_KEY = original;
    else delete process.env.ENCRYPTION_KEY;
  });

  it('handles unicode and special chars', () => {
    const key = generateKey();
    const plaintext = '🔒 ÄÖÜ ß "quotes" <html> &amp;';
    const ct = encrypt(plaintext, key);
    expect(decrypt(ct, key)).toBe(plaintext);
  });

  it('encrypt with wrong key length throws', () => {
    const shortKey = Buffer.alloc(16); // 128 bits, nicht 256
    expect(() => encrypt('x', shortKey)).toThrow();
  });
});
```

**Commit:** `feat(crypto): AES-256-GCM with key rotation`

## Verification Checklist

- [ ] `npm test -- crypto.test.ts` PASSED (alle 9 Tests)
- [ ] Coverage für `lib/crypto.ts` ≥ 95%
- [ ] Keine `console.log` in Production-Code
- [ ] Type-Check PASSED
- [ ] Lint PASSED
