'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PUBLIC_STATE, PUBLIC_STATES, type PublicState } from '@/lib/participation/mailboxes';
import type { RoadCell } from '@/lib/web/road-map';
import { chipClass } from './road-chips';

// The public road map (decision 10 of 03/12/2026): Leaflet with OpenStreetMap's tiles (attribution «© OpenStreetMap»),
// one marker per cell of 0.01° with 3 or more reports, drawn at the cell's centre: the three state chips with their
// counts. Not interactive: no popups, no clicks, nothing finer than the cell. The table «Por municipio» says the same
// without JavaScript.

const TACHIRA: L.LatLngTuple = [7.85, -72.05];
const KEY: Record<PublicState, 'recibido' | 'enCamino' | 'arreglado'> = { recibido: 'recibido', en_camino: 'enCamino', arreglado: 'arreglado' };
const HATCH = 'background-image: repeating-linear-gradient(135deg, var(--c-warn) 0 3px, var(--c-warn-soft) 3px 6px)';

function markerHtml(c: RoadCell): string {
  const chips = PUBLIC_STATES.filter((s) => c[KEY[s]] > 0)
    .map((s) => `<span class="${chipClass(s)}"${PUBLIC_STATE[s].shape === 'hatched' ? ` style="${HATCH}"` : ''}>${PUBLIC_STATE[s].glyph} ${c[KEY[s]]}</span>`)
    .join('');
  return `<span class="flex w-max -translate-x-1/2 -translate-y-1/2 gap-0.5 whitespace-nowrap border border-text bg-surface p-0.5">${chips}</span>`;
}

export default function RoadMapView({ cells }: { cells: RoadCell[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, { center: TACHIRA, zoom: 9, scrollWheelZoom: false, dragging: !L.Browser.touch });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 16, attribution: '© OpenStreetMap' }).addTo(m);
    m.attributionControl.setPrefix(false);
    const label = cells.length
      ? `Mapa de las vías reportadas en el estado, por zonas de cerca de un kilómetro: ${cells.length} zonas con tres reportes o más. Los mismos números están en la tabla «Por municipio».`
      : 'Mapa de las vías reportadas. Todavía no hay zonas con tres reportes o más: los números están en la tabla «Por municipio».';
    m.getContainer().setAttribute('aria-label', label);
    const layer = L.layerGroup().addTo(m);
    for (const c of cells) {
      L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'mapa-vias-celda', html: markerHtml(c), iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(layer);
    }
    if (cells.length) m.fitBounds(L.latLngBounds(cells.map((c) => [c.lat, c.lng] as L.LatLngTuple)).pad(0.4), { maxZoom: 12 });
    if (L.Browser.touch) {
      const el = m.getContainer();
      el.addEventListener('touchstart', (e) => (e.touches.length >= 2 ? m.dragging.enable() : null), { passive: true });
      el.addEventListener('touchend', (e) => (e.touches.length === 0 ? m.dragging.disable() : null), { passive: true });
    }
    return () => {
      m.remove();
    };
  }, [cells]);
  return <div ref={box} className="h-80 w-full border border-border sm:h-[28rem]" data-road-map data-cells={cells.length} />;
}
