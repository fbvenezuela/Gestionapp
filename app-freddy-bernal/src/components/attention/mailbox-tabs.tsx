import Link from 'next/link';
import { cn } from '@/lib/cn';
import { inboxQuery, type DeskAccess, type InboxFilters } from '@/lib/domain/attention';
import type { MailboxId } from '@/lib/participation/mailboxes';

// The inbox by mailbox (03/12/2026): «Ayudas · Vías · Corrupción · Otros · Todas» (?buzon=), «Corrupción» only for the
// complaints operator (decision 2: nobody else reads a denuncia). The other filters stay; the page goes back to 1.
const TABS: { id: MailboxId | null; label: string }[] = [
  { id: 'ayudas', label: 'Ayudas' },
  { id: 'vias', label: 'Vías' },
  { id: 'corrupcion', label: 'Corrupción' },
  { id: 'otros', label: 'Otros' },
  { id: null, label: 'Todas' },
];

export function MailboxTabs({ f, access, base = '/admin/atencion' }: { f: InboxFilters; access: DeskAccess; base?: string }) {
  const tabs = TABS.filter((t) => t.id !== 'corrupcion' || access.corruption);
  return (
    <nav aria-label="Buzones" className="mb-4">
      <ul className="flex flex-wrap gap-2" data-mailbox-tabs>
        {tabs.map((t) => {
          const current = f.mailbox === t.id;
          return (
            <li key={t.label}>
              <Link
                href={`${base}${inboxQuery({ ...f, mailbox: t.id, page: 1 })}`}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold',
                  current ? 'border-accent text-accent-ink' : 'border-transparent text-text hover:border-border',
                )}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
