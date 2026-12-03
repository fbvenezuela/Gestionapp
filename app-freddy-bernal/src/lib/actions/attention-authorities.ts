'use server';

import { z } from 'zod';
import { act, UserError, type Result } from './run';
import { revalidateWebSettings } from '../web/revalidate';
import { AUTHORITIES_KEY, AUTHORITIES_SCHEMA } from '../web/site-settings';

// «Autoridades competentes» (decision 13 of 03/12/2026): who a person can also go to when there is a risk to life or a
// crime under way, shown before «Empezar» and on the receipt of the Buzón de corrupción (only the verified and active
// ones; until then «Los datos de las autoridades se publican cuando estén verificados.»). Edited in «Ajustes del sitio»
// by Administración or the web's approver, with the second factor; only a phone (a tel: link) and an https link are
// taken. Every change is in the audit log (web_settings' trail keeps a public setting's value). Two-person publishing
// is pending.

export async function saveAuthorities(raw: unknown): Promise<Result> {
  const r = await act(z.object({ list: z.unknown() }), raw, async (sql, i) => {
    const who = await sql.one<{ ok: boolean }>(
      `select public.is_aal2() and public.has_any_role(array['admin', 'web_publisher']::public.app_role[]) and public.can_manage_site() as ok`,
    );
    if (!who?.ok) throw new UserError('Las autoridades las cambian Administración o quien aprueba la web, con doble factor.');
    const v = AUTHORITIES_SCHEMA.safeParse(i.list);
    if (!v.success) {
      const issue = v.error.issues[0];
      const field = String(issue?.path.at(-1) ?? '');
      const words: Record<string, string> = {
        nombre: 'Cada autoridad lleva su nombre (de 2 a 120 letras).',
        telefono: 'Revise el teléfono: solo números, espacios, guiones o paréntesis.',
        enlace: 'El enlace empieza con https://',
        nota: 'La nota va hasta 300 letras.',
      };
      throw new UserError(words[field] ?? 'Revise los datos de las autoridades (hasta 12).');
    }
    await sql.query(
      `insert into public.web_settings (key, value, is_public) values ($1, $2::text::jsonb, true)
       on conflict (key) do update set value = excluded.value, is_public = true`,
      [AUTHORITIES_KEY, JSON.stringify(v.data)],
    );
  });
  if (r.ok) revalidateWebSettings();
  return r;
}
