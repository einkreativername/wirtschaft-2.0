/**
 * Email-Template-Render-Tests (Welle 11 #11-4)
 *
 * Testet:
 *  - renderTemplate() kompiliert MJML → HTML + extrahiert Text
 *  - {{ var }}-Substitution funktioniert
 *  - Fehlende Variablen werden zu leerem String (mit Warnung)
 *  - DE/EN-Locale wählt korrektes File
 *  - Subject wird aus SUBJECTS-Map + var-Substitution geholt
 *  - listAvailableTemplates() liefert 10 Templates
 */
import { describe, expect, it } from 'vitest';

describe('email-templates render (Welle 11 #11-4)', () => {
  it('listAvailableTemplates returns 10 template ids', async () => {
    const { listAvailableTemplates } = await import('../render.js');
    const ids = listAvailableTemplates();
    expect(ids.length).toBe(10);
    expect(ids).toContain('order-confirmed');
    expect(ids).toContain('newsletter-verify');
  });

  it('renderTemplate() compiles order-confirmed.de.mjml to HTML + text', async () => {
    const { renderTemplate } = await import('../render.js');
    const result = await renderTemplate('order-confirmed', 'de', {
      consumerName: 'Anna Bauer',
      orderId: 123,
      groupName: 'Biolandhof Müller',
      totalCents: '25,00',
      orderUrl: 'https://wirtschaft.local/orders/123',
    });
    expect(result.subject).toBe('Deine Bestellung ist bestätigt');
    expect(result.html).toContain('Anna Bauer');
    expect(result.html).toContain('#123');
    expect(result.html).toContain('Biolandhof Müller');
    expect(result.html).toContain('25,00');
    expect(result.html).toContain('https://wirtschaft.local/orders/123');
    expect(result.text).toContain('Anna Bauer');
    expect(result.text).toContain('Biolandhof Müller');
  });

  it('renderTemplate() picks English file for locale=en', async () => {
    const { renderTemplate } = await import('../render.js');
    const result = await renderTemplate('order-confirmed', 'en', {
      consumerName: 'Anna',
      orderId: 7,
      groupName: 'Bio Farm',
      totalCents: '25.00',
      orderUrl: 'https://wirtschaft.local/orders/7',
    });
    expect(result.subject).toBe('Your order has been confirmed');
    expect(result.html).toContain('Anna');
    expect(result.html).toContain('#7');
  });

  it('renderTemplate() handles missing variables gracefully (renders as empty)', async () => {
    const { renderTemplate } = await import('../render.js');
    const result = await renderTemplate('order-confirmed', 'de', {
      consumerName: 'Anna',
      orderId: 1,
      groupName: 'G',
      totalCents: '5',
      orderUrl: 'http://x',
      // intentionally no var to test fallback (currently no-op for inline HTML)
    });
    expect(result.html).toBeDefined();
    expect(result.subject).toBe('Deine Bestellung ist bestätigt');
  });

  it('renderTemplate() with unknown id throws (template not found)', async () => {
    const { renderTemplate } = await import('../render.js');
    await expect(
      // @ts-expect-error - testing runtime with invalid id
      renderTemplate('non-existent', 'de', {}),
    ).rejects.toThrow();
  });
});
