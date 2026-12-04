'use server';

import { z } from 'zod';
import { act, UserError } from './run';
import { myUnit } from '@/lib/data/comms';
import { ACTIVITY_TYPES } from '@/lib/domain/comms';
import { getClientConfig } from '@/lib/client-config';

// Reportes de comunicación (04/12/2026): the director sends his unit's report (the unit comes from the database,
// never from the form); the photos go up afterwards, one by one, to /api/reporte/foto. The boss and Redes mark read.

const REVALIDATE = ['/reporte'];

const createSchema = z.object({
  activityName: z.string().trim().min(3, 'Escribe el nombre de la actividad.').max(200),
  activityType: z.enum(ACTIVITY_TYPES, { message: 'Elige el tipo de actividad.' }),
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Revisa la fecha.'),
  place: z.string().trim().max(200).default(''),
  beneficiaries: z.string().trim().max(500).default(''),
  beneficiariesCount: z.union([z.literal(''), z.coerce.number().int().min(0).max(1_000_000)]).optional(),
  deliveries: z.string().trim().max(2000).default(''),
  notes: z.string().trim().max(2000).default(''),
  municipality: z.string().trim().max(100).optional(),
});

export async function createCommsReport(raw: unknown) {
  return act(
    createSchema,
    raw,
    async (sql, i) => {
      const unit = await myUnit(sql);
      if (!unit) throw new UserError('Tu cuenta no tiene una alcaldía o institución asignada. Pídeselo a administración.');
      // The alcaldía director may report for any of the state's municipalities (04/12/2026); anything else is his own.
      const municipalities: readonly string[] = getClientConfig().municipalities;
      const municipality = unit.kind === 'alcaldia' ? (i.municipality && municipalities.includes(i.municipality) ? i.municipality : unit.municipality) : null;
      const count = i.beneficiariesCount === '' || i.beneficiariesCount == null ? null : i.beneficiariesCount;
      const r = await sql.one<{ id: string }>(
        `insert into public.comms_reports (kind, municipality, institution_id, activity_name, activity_type, activity_date, place,
           beneficiaries, beneficiaries_count, deliveries, notes)
         values ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10, $11) returning id`,
        [
          unit.kind,
          municipality,
          unit.kind === 'institucion' ? unit.institutionId : null,
          i.activityName, i.activityType, i.activityDate, i.place, i.beneficiaries, count, i.deliveries, i.notes,
        ],
      );
      return { id: r!.id };
    },
    { revalidate: REVALIDATE },
  );
}

export async function markCommsRead(raw: unknown) {
  return act(
    z.object({ id: z.string().uuid().optional(), all: z.boolean().optional() }),
    raw,
    async (sql, i) => {
      if (i.all) {
        await sql.query(
          `insert into public.comms_report_reads (report_id) select r.id from public.comms_reports r on conflict do nothing`,
        );
      } else if (i.id) {
        await sql.query(`insert into public.comms_report_reads (report_id) values ($1) on conflict do nothing`, [i.id]);
      }
      return {};
    },
    { revalidate: REVALIDATE },
  );
}
