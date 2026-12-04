'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { RoadCell } from '@/lib/web/road-map';
import { MAILBOXES_PATH, type DoorMailbox } from '@/lib/participation/mailboxes';
import { setMailboxIntent } from './mailbox-intent';

// Leaflet only on the road map's page, only with JavaScript.
const RoadMapView = dynamic(() => import('./road-map-view'), {
  ssr: false,
  loading: () => <p className="border border-border bg-surface-2 p-6 text-center text-[15px] text-text-2">Cargando el mapa…</p>,
});

export function RoadMap({ cells }: { cells: RoadCell[] }) {
  return <RoadMapView cells={cells} />;
}

/** A link to one door of /atencion/buzones: with JavaScript it sets the one-shot intent (mailbox-intent.ts) and opens
 * that mailbox; without it, or in a new tab, it lands on the chooser. The address never names the mailbox. */
export function MailboxDoorLink({ mailbox, className, children }: { mailbox: DoorMailbox; className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <a
      href={MAILBOXES_PATH}
      className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setMailboxIntent(mailbox);
        router.push(MAILBOXES_PATH);
      }}
    >
      {children}
    </a>
  );
}
