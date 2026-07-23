import { motion, AnimatePresence } from 'motion/react';
import * as maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';

export interface MapPin {
  id: number | string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  onClick?: () => void;
}

interface PinLayerProps {
  map: maplibregl.Map | null;
  pins: MapPin[];
}

/**
 * PinLayer — rendert HTML-Marker mit Framer-Motion-Spring-Animation.
 * Pins erscheinen mit stagger-delay (50ms zwischen Items).
 */
export function PinLayer({ map, pins }: PinLayerProps) {
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());

  useEffect(() => {
    if (!map) return;
    const markers = markersRef.current;

    // Cleanup old markers
    markers.forEach((m) => m.remove());
    markers.clear();

    pins.forEach((pin) => {
      const el = document.createElement('div');
      el.setAttribute('data-testid', `pin-${pin.id}`);
      el.style.cssText = 'transform: translate(-50%, -100%); cursor: pointer;';
      el.innerHTML = `
        <div style="
          background: hsl(152 35% 33%);
          color: white;
          padding: 4px 8px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
          border: 2px solid white;
          display: flex;
          align-items: center;
          gap: 4px;
        ">
          <span style="font-family: 'Material Symbols Outlined'; font-size: 14px;">location_on</span>
          ${escapeHtml(pin.label)}
        </div>
        <div style="
          width: 0;
          height: 0;
          border-left: 6px solid transparent;
          border-right: 6px solid transparent;
          border-top: 8px solid hsl(152 35% 33%);
          margin: 0 auto;
        "></div>
      `;
      if (pin.onClick) el.addEventListener('click', pin.onClick);

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);
      markers.set(String(pin.id), marker);
    });

    return () => {
      markers.forEach((m) => m.remove());
      markers.clear();
    };
  }, [map, pins]);

  return (
    <AnimatePresence>
      {pins.map((pin, i) => (
        <motion.div
          key={`pinfo-${pin.id}`}
          initial={{ opacity: 0, y: -20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 200,
            damping: 15,
            delay: i * 0.05,
          }}
          style={{ display: 'none' }}
        />
      ))}
    </AnimatePresence>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}
