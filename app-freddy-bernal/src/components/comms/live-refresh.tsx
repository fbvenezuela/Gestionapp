'use client';

import { useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { markCommsRead } from '@/lib/actions/comms';
import { Button } from '@/components/ui/button';

// The demo has no Supabase Realtime: the page asks again every 5 s, so a report sent from a phone shows up here within
// seconds. TODO(realtime): with Supabase, subscribe to comms_reports inserts instead (docs/PENDIENTES.md).
export function LiveRefresh({ everyMs = 5000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, everyMs);
    return () => clearInterval(t);
  }, [router, everyMs]);
  return null;
}

export function MarkAllRead({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={disabled || pending}
      onClick={() =>
        start(async () => {
          await markCommsRead({ all: true });
          router.refresh();
        })
      }
    >
      Marcar todo leído
    </Button>
  );
}
