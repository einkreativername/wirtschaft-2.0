/**
 * ShareButtons — WhatsApp, Email, Copy-Link (Welle 8 Plan 04)
 *
 * - WhatsApp: web.whatsapp.com deep-link (mobile-aware)
 * - Email: mailto:-Link
 * - Copy: Clipboard-API mit Fallback
 *
 * Verwendung:
 *   <ShareButtons url={...} title={...} text="..." />
 */
import { useState } from 'react';
import { cn } from '@/lib/cn';

interface ShareButtonsProps {
  url: string;
  title: string;
  text?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export function ShareButtons({ url, title, text, className, size = 'md' }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const fullText = text ? `${text} — ${url}` : url;
  const encodedText = encodeURIComponent(fullText);
  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  const whatsappUrl = `https://wa.me/?text=${encodedText}`;
  const emailUrl = `mailto:?subject=${encodedTitle}&body=${encodedText}`;

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: textarea
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const sizeClasses = size === 'sm' ? 'h-8 w-8 text-base' : 'h-9 w-9 text-lg';

  return (
    <div
      className={cn('flex items-center gap-2', className)}
      data-testid="share-buttons"
    >
      <span className="text-xs text-muted-foreground">Teilen:</span>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'inline-flex items-center justify-center rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors',
          sizeClasses,
        )}
        aria-label="Per WhatsApp teilen"
        data-testid="share-whatsapp"
      >
        <span className="material-symbols-outlined">share</span>
      </a>
      <a
        href={emailUrl}
        className={cn(
          'inline-flex items-center justify-center rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors',
          sizeClasses,
        )}
        aria-label="Per Email teilen"
        data-testid="share-email"
      >
        <span className="material-symbols-outlined">mail</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className={cn(
          'inline-flex items-center justify-center rounded-full bg-muted hover:bg-muted-foreground/20 transition-colors',
          sizeClasses,
        )}
        aria-label={copied ? 'Link kopiert!' : 'Link kopieren'}
        data-testid="share-copy"
      >
        <span className="material-symbols-outlined">
          {copied ? 'check' : 'link'}
        </span>
      </button>
    </div>
  );
}
