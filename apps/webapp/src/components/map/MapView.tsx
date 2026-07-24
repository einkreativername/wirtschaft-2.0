import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  onMapReady?: (map: MapLibreMap) => void;
  children?: (map: MapLibreMap) => ReactNode;
  className?: string;
}

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

/**
 * MapView — MapLibre-Wrapper mit OpenFreeMap "Liberty" Style (kostenlos, GDPR).
 * - Children-Function: bekommt map-instance für Pins/Marker
 * - onMapReady: alternativer Callback wenn children-function nicht reicht
 */
export function MapView({ center, zoom = 9, onMapReady, children, className }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const m = new maplibregl.Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE,
      center: [center.lng, center.lat],
      zoom,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl(), 'top-right');
    m.on('load', () => {
      setMap(m);
      onMapReady?.(m);
    });
    return () => {
      m.remove();
      setMap(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative w-full h-full ${className ?? ''}`} data-testid="map-view">
      {/* Inline style (not just the Tailwind class) because maplibre-gl.css sets
          `.maplibregl-map { position: relative }` on this same element — depending
          on stylesheet import order that can beat the `absolute` utility class and
          collapse this container to height 0. Inline styles always win the cascade. */}
      <div ref={containerRef} className="absolute inset-0" style={{ position: 'absolute', inset: 0 }} />
      {map && children?.(map)}
    </div>
  );
}
