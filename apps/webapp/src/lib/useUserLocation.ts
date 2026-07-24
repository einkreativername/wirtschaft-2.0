/**
 * useUserLocation — Browser Geolocation mit Konstanz-Fallback.
 *
 * Landkreis Konstanz:
 *   lat: 47.66 – 47.91
 *   lng: 8.92 – 9.38
 *
 * Zentrum Konstanz: 47.66, 9.18
 */
import { useState, useEffect } from 'react';

export interface GeoPosition {
  lat: number;
  lng: number;
}

const KONSTANZ: GeoPosition = { lat: 47.66, lng: 9.18 };
const KONSTANZ_ZOOM_KM = 25; // Default-Radius für Konstanz

export function useUserLocation() {
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const [status, setStatus] = useState<'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable'>('idle');

  useEffect(() => {
    if (!navigator.geolocation) {
      setStatus('unavailable');
      setPosition(KONSTANZ);
      return;
    }

    setStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus('granted');
      },
      () => {
        setPosition(KONSTANZ);
        setStatus('denied');
      },
      { timeout: 8000, maximumAge: 60_000 },
    );
  }, []);

  return { position, status, konstantz: KONSTANZ, konstantzRadiusKm: KONSTANZ_ZOOM_KM };
}
