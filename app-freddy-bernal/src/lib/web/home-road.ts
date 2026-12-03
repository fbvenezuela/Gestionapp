import 'server-only';
import { isDemo } from '../env';
import { loadRoadMap } from './road-map';

// The home's band «Lo reportado y lo arreglado» (eyebrow «Reporte de vías»): the totals of the last 12 months of the
// public road map (citizen.road_map(), read as anon). Null when there is nothing to say yet: in real mode below 30
// reports the home shows only its two links («Ver el mapa de vías» and «Reportar una vía»); the demo always shows them.
// Package A draws the band; this only counts.

/** Below this many reports in 12 months the real site shows only the links. */
export const HOME_ROAD_MIN = 30;

export async function homeRoadNumbers(): Promise<null | { total: number; recibido: number; enCamino: number; arreglado: number; since: string }> {
  try {
    const map = await loadRoadMap('12m');
    const { recibido, enCamino, arreglado } = map.totals;
    const total = recibido + enCamino + arreglado;
    if (!map.since || (!isDemo() && total < HOME_ROAD_MIN) || total === 0) return null;
    return { total, recibido, enCamino, arreglado, since: map.since };
  } catch {
    console.error('[web] mapa de vías: no se pudieron contar los reportes de la portada');
    return null;
  }
}
