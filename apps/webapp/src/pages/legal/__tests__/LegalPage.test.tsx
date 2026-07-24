import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../i18n/config.js';
import { LegalPage } from '../LegalPage.js';
import { isLegalDoc, loadLegalDoc } from '../../../lib/legal.js';

function wrap(ui: React.ReactElement) {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>{ui}</MemoryRouter>
    </I18nextProvider>,
  );
}

describe('legal helpers', () => {
  it('validates doc keys', () => {
    expect(isLegalDoc('imprint')).toBe(true);
    expect(isLegalDoc('nope')).toBe(false);
  });

  it('loads DE and EN content', () => {
    expect(loadLegalDoc('privacy', 'de').title).toMatch(/Datenschutz/i);
    expect(loadLegalDoc('privacy', 'en').title).toMatch(/Privacy/i);
  });
});

describe('LegalPage', () => {
  it('renders imprint sections', () => {
    wrap(<LegalPage doc="imprint" />);
    expect(screen.getByTestId('legal-imprint')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Impressum/i);
  });

  it('renders cookies page', () => {
    wrap(<LegalPage doc="cookies" />);
    expect(screen.getByTestId('legal-cookies')).toHaveTextContent(/Cookie/i);
  });
});
