import { describe, it, expect, vi, beforeEach } from 'vitest';
import { captureException } from '../lib/sentry.js';

describe('sentry helper', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('captureException does not throw when Sentry not initialized', () => {
    // Without Sentry.init() being called, captureException should be a no-op
    expect(() => captureException(new Error('test'))).not.toThrow();
  });

  it('captureException with context does not throw', () => {
    expect(() => captureException(new Error('test'), { userId: '123' })).not.toThrow();
  });
});
