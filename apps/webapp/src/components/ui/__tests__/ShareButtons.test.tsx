import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { ShareButtons } from '../ShareButtons';

describe('ShareButtons', () => {
  beforeEach(() => {
    // Mock clipboard
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it('renders 3 share buttons (WhatsApp, Email, Copy)', () => {
    render(
      <TestProviders>
        <ShareButtons url="https://wirtschaft.de/g/1" title="Bioland Hof" text="Schau dir das an" />
      </TestProviders>
    );
    expect(screen.getByTestId('share-whatsapp')).toBeInTheDocument();
    expect(screen.getByTestId('share-email')).toBeInTheDocument();
    expect(screen.getByTestId('share-copy')).toBeInTheDocument();
  });

  it('WhatsApp link contains encoded url+text', () => {
    render(
      <TestProviders>
        <ShareButtons url="https://wirtschaft.de/p/1" title="Apfel" text="Lecker" />
      </TestProviders>
    );
    const wa = screen.getByTestId('share-whatsapp');
    expect(wa).toHaveAttribute('href');
    expect(wa.getAttribute('href')).toContain('wa.me');
    expect(wa.getAttribute('href')).toContain('https%3A%2F%2Fwirtschaft.de%2Fp%2F1');
    expect(wa.getAttribute('href')).toContain('Lecker');
  });

  it('Email link uses mailto:', () => {
    render(
      <TestProviders>
        <ShareButtons url="https://wirtschaft.de/g/1" title="Hof" />
      </TestProviders>
    );
    const email = screen.getByTestId('share-email');
    expect(email.getAttribute('href')).toMatch(/^mailto:/);
    expect(email.getAttribute('href')).toContain('Hof');
  });

  it('Copy button calls clipboard.writeText', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(
      <TestProviders>
        <ShareButtons url="https://wirtschaft.de/g/1" title="Hof" />
      </TestProviders>
    );
    const btn = screen.getByTestId('share-copy');
    fireEvent.click(btn);
    expect(writeText).toHaveBeenCalledWith('https://wirtschaft.de/g/1');
  });

  it('Copy button shows check icon after copy', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    render(
      <TestProviders>
        <ShareButtons url="https://wirtschaft.de/g/1" title="Hof" />
      </TestProviders>
    );
    const btn = screen.getByTestId('share-copy');
    fireEvent.click(btn);
    // After click, aria-label changes to "Link kopiert!"
    await waitFor(() => {
      expect(btn).toHaveAttribute('aria-label', 'Link kopiert!');
    });
  });
});
