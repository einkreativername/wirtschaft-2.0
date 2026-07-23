import { describe, it, expect } from 'vitest';
import sharp from 'sharp';

const { validateAndProcessUpload, UploadValidationError } = await import('../../lib/upload.js');

describe('upload.validateAndProcessUpload', () => {
  it('accepts a valid PNG and returns processed buffer + filename', async () => {
    // Erstelle ein echtes 1x1 PNG via sharp
    const pngBuffer = await sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 255, g: 0, b: 0 } },
    }).png().toBuffer();

    const result = await validateAndProcessUpload(pngBuffer, 'test.png', { generateThumbnail: true });

    expect(result.mime).toBe('image/png');
    expect(result.filename).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(result.buffer.length).toBeGreaterThan(0);
    expect(result.thumbnail).toBeDefined();
    expect(result.thumbnail!.length).toBeGreaterThan(0);
  });

  it('accepts a valid JPEG', async () => {
    const jpegBuffer = await sharp({
      create: { width: 50, height: 50, channels: 3, background: { r: 0, g: 255, b: 0 } },
    }).jpeg().toBuffer();

    const result = await validateAndProcessUpload(jpegBuffer, 'photo.jpg');
    expect(result.mime).toBe('image/jpeg');
    expect(result.filename).toMatch(/\.jpg$/);
  });

  it('rejects files exceeding max size', async () => {
    const bigBuffer = Buffer.alloc(11 * 1024 * 1024); // 11 MB

    await expect(
      validateAndProcessUpload(bigBuffer, 'big.png'),
    ).rejects.toThrow(UploadValidationError);
  });

  it('rejects unsupported file types (e.g. PDF)', async () => {
    // PDF-Magic-Bytes: %PDF-1.4
    const pdfBuffer = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<\n/Type /Catalog\n>>\nendobj\n');

    await expect(
      validateAndProcessUpload(pdfBuffer, 'doc.pdf'),
    ).rejects.toThrow(/Unsupported file type/);
  });

  it('rejects empty buffer', async () => {
    await expect(
      validateAndProcessUpload(Buffer.alloc(0), 'empty.png'),
    ).rejects.toThrow();
  });

  it('generates safe filename with random UUID', async () => {
    const pngBuffer = await sharp({
      create: { width: 10, height: 10, channels: 3, background: { r: 0, g: 0, b: 255 } },
    }).png().toBuffer();

    const result = await validateAndProcessUpload(pngBuffer, '..\\evil/../../etc/passwd.png');
    // Dateiname muss UUID + sichere Extension sein, keine Path-Traversal
    expect(result.filename).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(result.filename).not.toContain('..');
    expect(result.filename).not.toContain('/');
    expect(result.filename).not.toContain('\\');
  });
});
