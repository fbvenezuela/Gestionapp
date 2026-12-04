import { redirect } from 'next/navigation';
import { requireRole, db } from '@/lib/auth/session';
import { myUnit } from '@/lib/data/comms';
import { PageHeader } from '@/components/ui/page';
import { Card } from '@/components/ui/card';
import { CommsReportForm } from '@/components/comms/report-form';
import { today } from '@/lib/time';
import { getClientConfig } from '@/lib/client-config';

export const metadata = { title: 'Nuevo reporte' };

export default async function NuevoReportePage() {
  const s = await requireRole('comms_municipal', 'comms_institution');
  const unit = await db(s, (sql) => myUnit(sql));
  if (!unit) redirect('/reporte');
  return (
    <div className="space-y-4">
      <PageHeader title="Nuevo reporte" subtitle={unit.label} back={{ href: '/reporte', label: 'Reporte' }} />
      <Card solid className="p-4">
        <CommsReportForm
          kind={unit.kind}
          today={today().toISODate()!}
          unitValue={unit.kind === 'alcaldia' ? unit.municipality : unit.label}
          unitOptions={unit.kind === 'alcaldia' ? [...getClientConfig().municipalities] : [unit.label]}
        />
      </Card>
    </div>
  );
}
