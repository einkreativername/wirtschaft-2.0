import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { ResponsiveImage } from '../ResponsiveImage';

describe('ResponsiveImage', () => {
  it('renders picture with sources and fallback img', () => {
    const picture = {
      sources: [
        { type: 'image/avif', srcset: '/sample-400.avif 400w, /sample-800.avif 800w' },
        { type: 'image/webp', srcset: '/sample-400.webp 400w, /sample-800.webp 800w' },
      ],
      img: { src: '/sample.jpg', srcset: '/sample-400.jpg 400w, /sample-800.jpg 800w', w: 1200, h: 800 },
    };
    const { container } = render(
      <TestProviders>
        <ResponsiveImage picture={picture} alt="Sample" width={1200} height={800} />
      </TestProviders>
    );
    const sources = container.querySelectorAll('source');
    expect(sources).toHaveLength(2);
    expect(sources[0]).toHaveAttribute('type', 'image/avif');
    expect(sources[1]).toHaveAttribute('type', 'image/webp');
    const img = screen.getByAltText('Sample');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('loading', 'lazy');
  });
});
