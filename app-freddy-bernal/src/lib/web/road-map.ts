import 'server-only';
import { DateTime } from 'luxon';
import { withAnon } from '../db';
import type { Sql } from '../db/core';
import { env } from '../env';

// The public road map (decision 10 of 03/12/2026), read AS ANON through citizen.road_map() (20261203000100_buzones.sql):
// only Reporte de vías cases; cells of 0.01° (about 1 km) at the cell's centre with 3 or more reports with a point, the
// count of each public state; the totals per municipality (every vías report, with a point or not). Never a code, a
// text, a photo, a contact, an exact point or an exact time: the database gives nothing finer.

export const ROAD_PERIODS = [
  { id: '30d', label: 'Últimos 30 días' },
  { id: '12m', label: 'Últimos 12 meses' },
  { id: 'todo', label: 'Desde el inicio' },
] as const;
export type RoadPeriod = (typeof ROAD_PERIODS)[number]['id'];
export const DEFAULT_ROAD_PERIOD: RoadPeriod = '12m';

export const isRoadPeriod = (v: unknown): v is RoadPeriod => typeof v === 'string' && ROAD_PERIODS.some((p) => p.id === v);

export type StateCounts = { recibido: number; enCamino: number; arreglado: number };
export type RoadCell = StateCounts & { lat: number; lng: number };
export type RoadMunicipality = StateCounts & { id: string; name: string };
export type RoadMap = { period: RoadPeriod; since: string | null; cells: RoadCell[]; municipalities: RoadMunicipality[]; totals: StateCounts };

/** The first day a period counts, in Táchira («YYYY-MM-DD»), or null (since the beginning). */
export function periodStart(period: RoadPeriod, now: DateTime = DateTime.now().setZone(env.appTz)): string | null {
  if (period === 'todo') return null;
  return (period === '30d' ? now.minus({ days: 30 }) : now.minus({ months: 12 })).toISODate();
}

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
const counts = (x: Record<string, unknown>): StateCounts => ({ recibido: n(x.recibido), enCamino: n(x.enCamino), arreglado: n(x.arreglado) });

export async function readRoadMap(sql: Sql, period: RoadPeriod): Promise<RoadMap> {
  const since = periodStart(period);
  const r = await sql.one<{ v: { cells: Record<string, unknown>[]; municipalities: Record<string, unknown>[]; totals: Record<string, unknown> } }>(
    `select citizen.road_map($1::date) as v`,
    [since],
  );
  const v = r!.v;
  return {
    period,
    since,
    cells: v.cells.map((c) => ({ lat: n(c.lat), lng: n(c.lng), ...counts(c) })),
    municipalities: v.municipalities.map((m) => ({ id: String(m.id), name: String(m.name), ...counts(m) })),
    totals: counts(v.totals),
  };
}

export function loadRoadMap(period: RoadPeriod): Promise<RoadMap> {
  return withAnon((sql) => readRoadMap(sql, period));
}

/** How a public count is said: under 3 it is «menos de 3» (decision 9), never the exact small number. */
export function publicCount(value: number): string {
  return value > 0 && value < 3 ? 'menos de 3' : new Intl.NumberFormat('es-VE').format(value);
}
