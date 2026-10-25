import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Gebündelter Worker. Ohne setWorkerUrl sucht das Production-Bundle
// /assets/maplibre-gl-worker.mjs neben dem gehashten Chunk und die Karte bleibt weiß.
if (typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl(maplibreWorkerUrl);
}

export interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  onMapReady?: (map: MapLibreMap) => void;
  children?: (map: MapLibreMap) => ReactNode;
  className?: string;
}

// Tile-Provider Konfiguration via Env-Vars (Welle #P.8)
// - VITE_MAPTILER_KEY: MapTiler-API-Key (kostenpflichtig, ~$25/mo für 100k loads)
// - Default: OpenFreeMap (kostenlos, GDPR) — fallback wenn kein Key
const MAPTILER_KEY = (import.meta.env['VITE_MAPTILER_KEY'] as string | undefined) ?? '';
const MAPTILER_STYLE = (import.meta.env['VITE_MAPTILER_STYLE'] as string | undefined) ?? 'streets-v2';

/**
 * MapView — MapLibre-Wrapper mit Tile-Provider-Selection (Welle #P.8).
 *
 * - Mit VITE_MAPTILER_KEY: MapTiler-Streets (schneller, bessere Qualität, paid)
 * - Ohne: OpenFreeMap-Liberty (kostenlos, GDPR-friendly)
 *
 * Children-Function bekommt map-instance für Pins/Marker.
 * onMapReady: alternativer Callback wenn children-function nicht reicht.
 */
function buildMapStyle(): string | StyleSpecification {
  if (!MAPTILER_KEY) {
    // Fallback: OpenFreeMap (kein Key, kostenlos)
    return 'https://tiles.openfreemap.org/styles/liberty';
  }
  // MapTiler Cloud-Style-URL
  return `https://api.maptiler.com/maps/${MAPTILER_STYLE}/style.json?key=${MAPTILER_KEY}`;
}

export function MapView({ center, zoom = 9, onMapReady, children, className }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const m = new maplibregl.Map({
      container: containerRef.current,
      style: buildMapStyle(),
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
