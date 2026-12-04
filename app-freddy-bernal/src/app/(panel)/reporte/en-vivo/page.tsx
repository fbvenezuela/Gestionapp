import { Bell } from 'lucide-react';
import { requireRole, db } from '@/lib/auth/session';
import { listCommsReports, unreadCount } from '@/lib/data/comms';
import { PageHeader, EmptyState } from '@/components/ui/page';
import { Card } from '@/components/ui/card';
import { CommsReportRow } from '@/components/comms/report-row';
import { LiveRefresh, MarkAllRead } from '@/components/comms/live-refresh';

export const metadata = { title: 'Lo que se está haciendo' };
export const dynamic = 'force-dynamic';

// «Lo que se está haciendo» (04/12/2026): the boss's (and Redes') inbox of reports, newest first, refreshed every 5 s.
export default async function EnVivoPage() {
  const s = await requireRole('social', 'boss', 'admin');
  const { list, unread } = await db(s, async (sql) => ({ list: await listCommsReports(sql, { limit: 100 }), unread: await unreadCount(sql) }));
  return (
    <div className="space-y-4">
      <LiveRefresh />
      <PageHeader
        title="Lo que se está haciendo"
        subtitle={
          <span className="inline-flex items-center gap-1">
            <Bell className="size-4" aria-hidden /> {unread ? `${unread} sin leer` : 'Todo leído'} · se actualiza solo
          </span>
        }
        back={{ href: '/reporte', label: 'Reporte' }}
        actions={<MarkAllRead disabled={!unread} />}
      />
      <Card solid>
        {list.length ? (
          <ul className="divide-y divide-border">
            {list.map((r) => (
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
