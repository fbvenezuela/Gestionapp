// Reportes de comunicación (04/12/2026): labels, the one-line summary and the copyable text. Pure.

export const ACTIVITY_TYPES = ['entrega', 'obra', 'operativo', 'jornada_salud', 'evento', 'visita', 'otra'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  entrega: 'Entrega',
  obra: 'Obra',
  operativo: 'Operativo',
  jornada_salud: 'Jornada de salud',
  evento: 'Evento',
  visita: 'Visita',
  otra: 'Otra',
};

export type CommsKind = 'alcaldia' | 'institucion';

export type CommsReport = {
  id: string;
  kind: CommsKind;
  municipality: string | null;
  institution_id: string | null;
  institution_name: string | null;
  activity_name: string;
  activity_type: ActivityType;
  activity_date: string;
  place: string;
  beneficiaries: string;
  beneficiaries_count: number | null;
  deliveries: string;
  notes: string;
  created_by: string;
  created_at: Date | string;
  photo_ids: string[];
  read?: boolean;
};

export function unitName(r: Pick<CommsReport, 'kind' | 'municipality' | 'institution_name'>): string {
  return r.kind === 'alcaldia' ? `Municipio ${r.municipality ?? ''}` : (r.institution_name ?? 'Institución');
}

/** «Municipio Cárdenas · Entrega de 20 bombonas en La Concordia · 45 familias» */
export function reportLine(r: Pick<CommsReport, 'kind' | 'municipality' | 'institution_name' | 'activity_name' | 'place' | 'beneficiaries_count'>): string {
  const parts = [unitName(r), r.place ? `${r.activity_name} en ${r.place}` : r.activity_name];
  if (r.beneficiaries_count != null) parts.push(`${r.beneficiaries_count.toLocaleString('es-VE')} beneficiados`);
  return parts.join(' · ');
}

const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** «Del 28/11 al 04/12 se hicieron 34 actividades en 11 municipios…» */
export function summaryText(p: { from: string; to: string; reports: number; municipalities: number; institutions: number; beneficiaries: number }): string {
  const units: string[] = [];
  if (p.municipalities) units.push(`${p.municipalities} ${p.municipalities === 1 ? 'municipio' : 'municipios'}`);
  if (p.institutions) units.push(`${p.institutions} ${p.institutions === 1 ? 'institución' : 'instituciones'}`);
  const acts = `${p.reports} ${p.reports === 1 ? 'actividad' : 'actividades'}`;
  let s = `Del ${dm(p.from)} al ${dm(p.to)} se ${p.reports === 1 ? 'hizo' : 'hicieron'} ${acts}`;
  if (units.length) s += ` en ${units.join(' y ')}`;
  if (p.beneficiaries) s += `, con ${p.beneficiaries.toLocaleString('es-VE')} beneficiados`;
  return `${s}.`;
}
