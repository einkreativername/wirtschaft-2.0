import { useEffect } from 'react';
import * as maplibregl from 'maplibre-gl';

interface UserLocationMarkerProps {
  map: maplibregl.Map | null;
  lat: number;
  lng: number;
}

/**
 * UserLocationMarker — blauer Punkt mit pulsierender Animation.
 * Zeigt wo der User ist, sobald Geolocation verfügbar ist.
 */
export function UserLocationMarker({ map, lat, lng }: UserLocationMarkerProps) {
  useEffect(() => {
    if (!map) return;
    const el = document.createElement('div');
    el.setAttribute('data-testid', 'user-location-marker');
    el.style.cssText = `
      width: 18px; height: 18px;
      background: hsl(217 91% 60%);
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 0 0 0 hsla(217, 91%, 60%, 0.5);
      animation: user-pulse 2s ease-in-out infinite;
    `;
    const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
      .setLngLat([lng, lat])
      .addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, lat, lng]);

  return null;
}
