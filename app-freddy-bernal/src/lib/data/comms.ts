import type { Sql } from '@/lib/db';
import type { CommsReport } from '@/lib/domain/comms';

// Reportes de comunicación: reads as the person (RLS decides which reports they see).

const SELECT = `
  select r.id, r.kind, r.municipality, r.institution_id, i.name as institution_name, r.activity_name, r.activity_type,
         to_char(r.activity_date, 'YYYY-MM-DD') as activity_date, r.place, r.beneficiaries, r.beneficiaries_count,
         r.deliveries, r.notes, r.created_by, r.created_at,
         coalesce((select array_agg(p.id::text order by p.position, p.created_at) from public.comms_report_photos p where p.report_id = r.id), '{}') as photo_ids,
         exists (select 1 from public.comms_report_reads x where x.report_id = r.id and x.user_id = auth.uid()) as read
    from public.comms_reports r
    left join public.institutions i on i.id = r.institution_id`;

export type MyUnit = { kind: 'alcaldia'; municipality: string; label: string } | { kind: 'institucion'; institutionId: string; label: string };

export async function myUnit(sql: Sql): Promise<MyUnit | null> {
  const m = await sql.one<{ municipality: string | null; institution_id: string | null; name: string | null }>(
    `select m.municipality, m.institution_id, i.name from public.comms_members m left join public.institutions i on i.id = m.institution_id where m.user_id = auth.uid()`,
  );
  if (!m) return null;
  if (m.municipality) return { kind: 'alcaldia', municipality: m.municipality, label: `Alcaldía de ${m.municipality}` };
  return { kind: 'institucion', institutionId: m.institution_id!, label: m.name ?? 'Institución' };
}

export async function listCommsReports(sql: Sql, o: { limit?: number; from?: string; to?: string } = {}): Promise<CommsReport[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (o.from) where.push(`r.activity_date >= $${params.push(o.from)}::date`);
  if (o.to) where.push(`r.activity_date <= $${params.push(o.to)}::date`);
  return sql.query<CommsReport>(
    `${SELECT} ${where.length ? `where ${where.join(' and ')}` : ''} order by r.created_at desc limit ${Math.min(o.limit ?? 200, 1000)}`,
    params,
  );
}

export async function getCommsReport(sql: Sql, id: string): Promise<CommsReport | null> {
  return sql.one<CommsReport>(`${SELECT} where r.id = $1`, [id]);
}

export async function unreadCount(sql: Sql): Promise<number> {
  const r = await sql.one<{ n: number }>(
    `select count(*)::int as n from public.comms_reports r
      where not exists (select 1 from public.comms_report_reads x where x.report_id = r.id and x.user_id = auth.uid())`,
  );
  return r?.n ?? 0;
}

export async function activeInstitutions(sql: Sql): Promise<{ id: string; name: string }[]> {
  return sql.query(`select id, name from public.institutions where active order by name`);
}
