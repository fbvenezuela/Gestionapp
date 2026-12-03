'use client';

import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { setMailboxIntent } from '@/components/participation/mailbox-intent';
import { MAILBOXES_PATH, type DoorMailbox } from '@/lib/participation/mailboxes';

// A door to a mailbox (the home, the menu, the footer, «Reportar una vía»): always the ONE neutral address
// (/atencion/buzones, nothing of the mailbox in the path, the query or the fragment), and, right before the soft
// navigation, the one-shot choice in the page's memory (mailbox-intent.ts), which that page reads to open the mailbox.
// A tap that opens a new tab or window (a modifier key, the middle button), or a browser without JavaScript, lands on
// the chooser: nothing is set then. Tiny on purpose: no class helper, no icons (they come in `children`).

export function DoorLink({ door, className, children }: { door: DoorMailbox; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    setMailboxIntent(door);
  };
  return (
    <Link href={MAILBOXES_PATH} prefetch={false} onClick={onClick} className={className}>
      {children}
    </Link>
  );
}
