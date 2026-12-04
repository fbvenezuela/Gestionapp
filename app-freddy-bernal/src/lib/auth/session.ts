import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { demoShortcuts, env } from '../env';
import { withSystem, withUser, type Claims, type Sql } from '../db';
import { DEMO_COOKIE, readSession } from './cookie';
import { revokedSession } from './revoke';
import { homeFor, isCommsRole, isTeamRole, MFA_ALWAYS, type Role } from '../roles';
import { noPermissionUrl } from '../../components/shell/no-permission';

export type Session = {
  userId: string;
  email: string;
  name: string;
  roles: Role[];
  aal: 'aal1' | 'aal2';
  mfaRequired: boolean;
  mfaOk: boolean;
  claims: Claims;
  // Admin-only preview of another role's menus. Never grants permissions.
  viewAs: Role | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function readClaims(): Promise<Claims | null> {
  if (env.dataMode === 'demo') {
    const store = await cookies();
    const p = readSession(store.get(DEMO_COOKIE)?.value);
    if (!p) return null;
    const revoked = await withSystem((sql) =>
      sql.one<{ revoked: string | null; active: boolean }>(
        `select sessions_revoked_at as revoked, active and deleted_at is null as active from public.profiles where id = $1`,
        [p.uid],
      ),
    );
    if (!revoked || !revoked.active) return null;
    if (revokedSession(revoked.revoked, p.iat, null)) return null;
    // Testing shortcuts (demo data only): every demo session counts as 2FA-verified.
    return { sub: p.uid, aal: demoShortcuts() ? 'aal2' : p.aal, session_id: p.sid, role: 'authenticated' };
  }
  const { supabaseServer } = await import('../supabase/server');
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims as (Claims & { iat?: number }) | undefined;
  if (!c?.sub) return null;
  const st = await personState(c.sub, c.session_id && UUID.test(c.session_id) ? c.session_id : null);
  if (!st || !st.active) return null;
  if (revokedSession(st.revoked, c.iat, st.started)) return null;
  return { sub: c.sub, email: c.email, aal: (c.aal as 'aal1' | 'aal2') ?? 'aal1', session_id: c.session_id, role: 'authenticated' };
}

type PersonState = { revoked: Date | string | null; active: boolean; started: Date | string | null };
const STATE = `select p.sessions_revoked_at as revoked, p.active and p.deleted_at is null as active`;

// One query: the person's state and when this token's Auth session began, so a token renewed
// after «Cerrar sus sesiones» (fresh iat, same old session) stays out. The start comes from a
// SECURITY DEFINER function (migration 20261025001100_session_started.sql). If that lookup fails
// (a missing grant, the migration not applied yet), this request is decided by the token's iat,
// as before the lookup existed, and the error is logged: never an outage, and never a token the
// iat check would refuse.
async function personState(userId: string, sessionId: string | null): Promise<PersonState | null> {
  const plain = () =>
    withSystem((sql) => sql.one<PersonState>(`${STATE}, null::timestamptz as started from public.profiles p where p.id = $1`, [userId]));
  if (!sessionId) return plain();
  try {
    return await withSystem((sql) =>
      sql.one<PersonState>(`${STATE}, public.auth_session_started($2::uuid) as started from public.profiles p where p.id = $1`, [userId, sessionId]),
    );
  } catch (e) {
    console.error('[session] session start lookup failed, deciding by the token time:', (e as Error).message);
    return plain();
  }
}

export const getSession = cache(async (): Promise<Session | null> => {
  const claims = await readClaims();
  if (!claims) return null;
  const info = await withUser(claims, async (sql) => {
    const p = await sql.one<{ email: string; full_name: string }>(`select email, full_name from public.profiles where id = auth.uid()`);
    const roles = await sql.query<{ role: Role }>(`select role from public.user_roles where user_id = auth.uid()`);
    // Never nest withSystem inside withUser: the demo database runs one transaction at a time.
    const mfaRoles = await sql.one<{ value: string[] }>(`select value from public.app_settings where key = 'security.mfa_roles'`);
    return { p, roles: roles.map((r) => r.role), mfaRoles: mfaRoles?.value ?? [] };
  });
  if (!info.p) return null;
  // The web's and the attention desk's roles always (MFA_ALWAYS): the database asks their token for it anyway.
  const mfaRequired = info.roles.some((r) => info.mfaRoles.includes(r) || MFA_ALWAYS.includes(r));
  const store = await cookies();
  // Only the six team roles: an old cookie naming a retired role is ignored.
  const va = store.get('fb_view_as')?.value;
  const viewAs = info.roles.includes('admin') && isTeamRole(va) ? va : null;
  return {
    userId: claims.sub,
    email: info.p.email,
    name: info.p.full_name || info.p.email,
    roles: info.roles,
    aal: claims.aal ?? 'aal1',
    mfaRequired,
    mfaOk: !mfaRequired || claims.aal === 'aal2',
    claims,
    viewAs,
  };
});

// For pages: signed in, with a role, and with 2FA when the role requires it.
export async function requireSession(opts: { commsOk?: boolean } = {}): Promise<Session> {
  const s = await getSession();
  if (!s) redirect('/entrar');
  if (s.roles.length === 0) redirect('/sin-acceso');
  if (!s.mfaOk) redirect('/doble-factor');
  // The directors of communication (04/12/2026) see only «Reporte»: any other screen sends them there.
  if (!opts.commsOk && s.roles.every((r) => isCommsRole(r))) redirect('/reporte');
  return s;
}

// A screen that is not for the person's role sends them to their own home (the boss has no
// Hoy) with a polite note: ?sin-permiso=1 (see components/shell/no-permission-banner.tsx).
export async function requireRole(...allowed: Role[]): Promise<Session> {
  const s = await requireSession({ commsOk: allowed.some((r) => isCommsRole(r)) });
  if (!s.roles.some((r) => allowed.includes(r))) redirect(noPermissionUrl(homeFor(s.roles)));
  return s;
}

// Menus follow "Ver como…" for admins; permissions never do.
export function menuRoles(s: Session): Role[] {
  return s.viewAs ? [s.viewAs] : s.roles;
}

export async function db<T>(s: Session, fn: (sql: Sql) => Promise<T>): Promise<T> {
  return withUser(s.claims, fn);
}
