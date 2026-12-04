import { PUBLIC_STATES, type PublicState } from '../participation/mailboxes';

// The home's second band, «Lo reportado y lo arreglado» (the build spec of 03/12/2026, «Home»): the road reports of the
// last 12 months by public state, read through ONE function so the home never knows where they come from. Today it
// returns null and the band shows only its two links («Ver el mapa de vías» and «Reportar una vía»); the mailboxes'
// package replaces the body of homeRoadFigures() with the public road map's data (only Reporte de vías cases, never a
// denuncia or another mailbox, decision 10). Pure helpers below decide what the band shows.

/** The public road map (package B: Leaflet + the table «Por municipio»). */
export const ROAD_MAP_PATH = '/atencion/vias/mapa';

/** The road reports of the last 12 months: how many in all and how many in each public state. */
export type HomeRoadFigures = {
  /** Reports counted in public in the period (each in exactly one state). */
  total: number;
  byState: Record<PublicState, number>;
  /** The period, ISO days (Táchira): from twelve months ago to today. */
  from: string;
  to: string;
};

/** The figures for the home, or null while there are none to show. They come from the public road map
 * (citizen.road_map(), read as anon: only Reporte de vías, never a denuncia); loaded lazily so the pure helpers below stay
 * importable from tests without the data layer. */
export async function homeRoadFigures(): Promise<HomeRoadFigures | null> {
  try {
    const { loadRoadMap } = await import('./road-map');
    const map = await loadRoadMap('12m');
    const { recibido, enCamino, arreglado } = map.totals;
    const total = recibido + enCamino + arreglado;
    if (total === 0) return null;
    const to = new Date().toISOString().slice(0, 10);
    return { total, byState: { recibido, en_camino: enCamino, arreglado }, from: map.since ?? to, to };
  } catch {
    console.error('[web] mapa de vías: no se pudieron contar los reportes de la portada');
    return null;
  }
}

/** The same totals in the shape the hub /atencion reads (null below ROAD_NUMBERS_FROM in the real mode). */
export async function homeRoadNumbers(): Promise<null | { total: number; recibido: number; enCamino: number; arreglado: number; since: string }> {
  const f = await homeRoadFigures();
  const { isDemo } = await import('../env');
  if (!roadNumbersShown(f, isDemo())) return null;
  return { total: f.total, recibido: f.byState.recibido, enCamino: f.byState.en_camino, arreglado: f.byState.arreglado, since: f.from };
}

/** In the real mode the numbers show only from this many reports; below that, only the two links. */
export const ROAD_NUMBERS_FROM = 30;

/** Whether the band shows the numbers: with figures, and in the real mode only from ROAD_NUMBERS_FROM reports (the demo
 * always shows its invented ones). */
export function roadNumbersShown(f: HomeRoadFigures | null, demo: boolean): f is HomeRoadFigures {
  if (!f || !(f.total > 0)) return false;
  return demo || f.total >= ROAD_NUMBERS_FROM;
}

/** A public count (decision 9): under 3 it says «menos de 3», never the exact small number; 0 is 0. */
export function publicCount(n: number): string {
  if (!(n > 0)) return '0';
  if (n < 3) return 'menos de 3';
  return new Intl.NumberFormat('es-VE').format(Math.round(n));
}

/** The band's sentence over the three numerals. */
export function roadSentence(f: HomeRoadFigures): string {
  const fixed = f.byState.arreglado ?? 0;
  return `En los últimos 12 meses se reportaron ${publicCount(f.total)} problemas en las vías del estado; ${publicCount(fixed)} ya están arreglados.`;
}

/** The three states in legend order with their counts as the public sees them. */
export function roadCounts(f: HomeRoadFigures): { state: PublicState; count: string }[] {
  return PUBLIC_STATES.map((state) => ({ state, count: publicCount(f.byState[state] ?? 0) }));
}
