import 'server-only';
import { createHmac, randomBytes } from 'node:crypto';

// Limits kept only in this server's memory (decision 6 of 03/12/2026): the Buzón de corrupción leaves no rate-limit row
// with an address or a device in the database, so its sends are counted here, per server instance, under a key that is
// the HMAC of the network with a secret made when the process starts (never written, gone with the process). The same
// for the consult guard of a code (5 misses: Turnstile again and one try a minute). Nothing here is ever logged.

const PROCESS_SECRET = randomBytes(32);
const keyOf = (scope: string, value: string) => createHmac('sha256', PROCESS_SECRET).update(`${scope}:${value}`).digest('base64url');

type Window = { start: number; hits: number };
const MAX_KEYS = 20_000;

export class MemoryLimit {
  private readonly windows = new Map<string, Window>();
  constructor(
    private readonly scope: string,
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** One more hit for this value; true while within the limit. */
  hit(value: string, now = Date.now()): boolean {
    const k = keyOf(this.scope, value);
    let w = this.windows.get(k);
    if (!w || now - w.start >= this.windowMs) {
      if (this.windows.size >= MAX_KEYS) this.prune(now);
      w = { start: now, hits: 0 };
      this.windows.set(k, w);
    }
    w.hits++;
    return w.hits <= this.limit;
  }

  private prune(now: number) {
    for (const [k, w] of this.windows) if (now - w.start >= this.windowMs) this.windows.delete(k);
    if (this.windows.size >= MAX_KEYS) this.windows.clear();
  }

  /** For the tests. */
  reset() {
    this.windows.clear();
  }
}

/** The corruption mailbox: 5 sends an hour and 20 a day per network, per server instance. */
export const CORRUPTION_HOURLY = new MemoryLimit('corrupcion-hora', 5, 3_600_000);
export const CORRUPTION_DAILY = new MemoryLimit('corrupcion-dia', 20, 86_400_000);

// --- The consult guard of a code (decision 4: «after 5 misses on one code, Turnstile again and one try a minute») ---
type Misses = { misses: number; last: number };
const consults = new Map<string, Misses>();
export const CONSULT_FREE_MISSES = 5;
export const CONSULT_WAIT_MS = 60_000;

/** What the guard says before a try with this code: whether Turnstile is asked again, and how long a wrong try must
 * wait. Unknown codes count the same as known ones (the answer never says whether a code exists). */
export function consultGuard(code: string, now = Date.now()): { turnstile: boolean; waitMs: number } {
  const m = consults.get(keyOf('consulta', code));
  if (!m || m.misses < CONSULT_FREE_MISSES) return { turnstile: false, waitMs: 0 };
  return { turnstile: true, waitMs: Math.max(0, CONSULT_WAIT_MS - (now - m.last)) };
}

export function consultMiss(code: string, now = Date.now()): void {
  const k = keyOf('consulta', code);
  const m = consults.get(k) ?? { misses: 0, last: 0 };
  // A day without misses starts again.
  if (now - m.last > 86_400_000) m.misses = 0;
  m.misses++;
  m.last = now;
  if (consults.size >= MAX_KEYS && !consults.has(k)) consults.clear();
  consults.set(k, m);
}

export function consultHit(code: string): void {
  consults.delete(keyOf('consulta', code));
}

/** For the tests. */
export function resetConsultGuard(): void {
  consults.clear();
}
