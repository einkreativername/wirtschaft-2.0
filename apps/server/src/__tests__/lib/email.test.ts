import { afterEach, describe, expect, it, vi } from 'vitest';

const message = {
  to: 'audit@example.com',
  subject: 'Audit',
  text: 'Audit',
  html: '<p>Audit</p>',
};

afterEach(() => {
  vi.doUnmock('resend');
  vi.unstubAllEnvs();
  vi.resetModules();
});

function mockResend(result: unknown) {
  const send = vi.fn().mockResolvedValue(result);
  vi.doMock('resend', () => ({
    Resend: class {
      emails = { send };
    },
  }));
  return send;
}

describe('sendEmail production contract', () => {
  it('meldet fehlenden Provider nicht als gesendet', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RESEND_API_KEY', '');
    const { sendEmail } = await import('../../lib/email.js');
    await expect(sendEmail(message)).resolves.toEqual({ sent: false, mocked: true });
  });

  it('liefert bei echtem Provider-Versand die Message-ID', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    const send = mockResend({ data: { id: 'msg_audit_123' }, error: null });
    const { sendEmail } = await import('../../lib/email.js');
    await expect(sendEmail(message)).resolves.toEqual({
      sent: true,
      mocked: false,
      messageId: 'msg_audit_123',
    });
    expect(send).toHaveBeenCalledOnce();
  });

  it('meldet fehlende Message-ID nicht als gesendet', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    mockResend({ data: null, error: null });
    const { sendEmail } = await import('../../lib/email.js');
    await expect(sendEmail(message)).resolves.toEqual({ sent: false, mocked: false });
  });

  it('meldet eine Provider-Fehlerantwort als nicht gesendet', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
    mockResend({ data: null, error: { message: 'rejected' } });
    const { sendEmail } = await import('../../lib/email.js');
    await expect(sendEmail(message)).resolves.toEqual({ sent: false, mocked: false });
  });
});
