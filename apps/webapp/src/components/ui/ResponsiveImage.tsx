/**
 * ResponsiveImage — AVIF/WebP mit Fallback
 *
 * Verwendung:
 *   import sampleImg from '@/images/sample.jpg?w=400;800;1200&format=avif;webp&as=picture';
 *   <ResponsiveImage picture={sampleImg} alt="..." />
 *
 * Bildet automatisch:
 * - <picture> mit <source type="image/avif"> und <source type="image/webp">
 * - <img> als Fallback
 * - Lazy loading
 * - srcset für responsive sizes
 */
import { useMemo } from 'react';
import { cn } from '@/lib/cn';

interface ImageSource {
  src: string;
  w?: number;
  h?: number;
}

interface ResponsivePicture {
  sources: Array<{
    type: string;
    srcset: string;
  }>;
  img: {
    src: string;
    srcset?: string;
    w?: number;
    h?: number;
  };
}

interface ResponsiveImageProps {
  /** vite-imagetools Picture-Import */
  picture: ResponsivePicture;
  alt: string;
  width?: number;
  height?: number;
  sizes?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ResponsiveImage({
  picture,
  alt,
  width,
  height,
  sizes = '100vw',
  className,
  loading = 'lazy',
  fetchPriority,
}: ResponsiveImageProps) {
  return (
    <picture>
      {picture.sources.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcset} sizes={sizes} />
      ))}
      <img
        src={picture.img.src}
        srcSet={picture.img.srcset}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        fetchPriority={fetchPriority}
        className={cn('object-cover', className)}
      />
    </picture>
  );
}
