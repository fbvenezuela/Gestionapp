import { Bell, FileText, Plus } from 'lucide-react';
import { requireRole, db } from '@/lib/auth/session';
import { listCommsReports, myUnit, unreadCount } from '@/lib/data/comms';
import { PageHeader, EmptyState } from '@/components/ui/page';
import { Card, CardHeader } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/button';
import { CommsReportRow } from '@/components/comms/report-row';
import { SignOutButton } from '@/components/shell/sign-out-button';

export const metadata = { title: 'Reporte' };

// Reportes de comunicación (04/12/2026). A director: «Nuevo reporte» big on top and «Mis reportes» (his unit's).
// Redes and the boss: «Lo que se está haciendo» (with what is unread), «Resumen» and the latest reports.
export default async function ReportePage() {
  const s = await requireRole('comms_municipal', 'comms_institution', 'social', 'boss', 'admin');
  const reader = s.roles.some((r) => r === 'social' || r === 'boss' || r === 'admin');
  const data = await db(s, async (sql) => ({
    unit: reader ? null : await myUnit(sql),
    list: await listCommsReports(sql, { limit: reader ? 30 : 50 }),
    unread: reader ? await unreadCount(sql) : 0,
  }));

  if (!reader) {
    return (
      <div className="space-y-4">
        <PageHeader title="Reporte" subtitle={data.unit?.label ?? 'Tu cuenta aún no tiene alcaldía o institución asignada.'} />
        {data.unit && (
          <LinkButton href="/reporte/nuevo" size="lg" className="w-full text-lg">
            <Plus className="size-6" aria-hidden /> Nuevo reporte
          </LinkButton>
        )}
        <Card solid>
          <CardHeader title="Mis reportes" />
          {data.list.length ? (
            <ul className="divide-y divide-border">
              {data.list.map((r) => (
                <CommsReportRow key={r.id} r={r} />
              ))}
            </ul>
          ) : (
            <EmptyState title="Aún no has enviado reportes." />
          )}
        </Card>
        <div className="flex justify-center">
          <SignOutButton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Reporte" subtitle="Lo que reportan las alcaldías y las instituciones" />
      <div className="grid grid-cols-2 gap-2">
        <LinkButton href="/reporte/en-vivo" size="lg">
          <Bell className="size-5" aria-hidden /> En vivo{data.unread ? ` (${data.unread})` : ''}
        </LinkButton>
        <LinkButton href="/reporte/resumen" size="lg" variant="secondary">
          <FileText className="size-5" aria-hidden /> Resumen
        </LinkButton>
      </div>
      <Card solid>
        <CardHeader title="Últimos reportes" />
        {data.list.length ? (
          <ul className="divide-y divide-border">
            {data.list.map((r) => (
              <CommsReportRow key={r.id} r={r} unread={!r.read} />
            ))}
          </ul>
        ) : (
          <EmptyState title="Todavía no hay reportes." />
        )}
      </Card>
    </div>
  );
}
