-- The three mailboxes of the public website (03/12/2026): the Buzón de ayudas, the Reporte de vías and the Buzón de
-- corrupción, on top of the attention desk (20261106000200_participacion.sql, 20261106000300_citizen.sql,
-- 20261106100100_atencion_admin.sql, 20261117000100_asistente_sin_solicitudes.sql). Nothing here edits an earlier file:
-- the functions that change are re-created from their LATEST definition, with every earlier guard and the 360 wall
-- (request_by_assistant()) kept.
--
--   * Categories by mailbox: request_categories.mailbox ('ayudas', 'vias', 'corrupcion', 'otros'), sensitive (health:
--     never public) and retired (kept on its cases, never offered for a new send: the old «Vialidad»). A name is unique
--     inside its mailbox. A new send must use a category whose mailbox takes its kind (request_category_fits()). The
--     categories themselves come from the client's seed (config/clients/fb.json), as before.
--   * A denuncia is read ONLY by the complaints operator (decision 2 of 03/12): who reads, works and steers a case
--     (can_read_request(), can_work_request(), can_steer_request()) no longer lets the coordinator into a denuncia, so
--     the coordinator, the boss, Administración, the auditor, the area heads, 360 and anon get 0 rows of a denuncia and
--     of everything around it. The coordinator's own functions (merge_request(), publish_attended(),
--     withdraw_attended(), erase_request_contact(), reclassify_request(), assign_request(), request_stats()) refuse a
--     denuncia's id with the same words as a case that does not exist. Its audit trail goes to complaint_audit_log,
--     which only the complaints operator reads (audit_log, read by Administración and the auditor, never names one).
--   * Nothing public of corruption (decision 9): «Casos atendidos» refuses denuncias and the sensitive categories (the
--     ones already published are withdrawn here); the public figures leave denuncias out.
--   * A corruption send writes no rate-limit row (decision 6): citizen.submit_request takes no keys for a denuncia (the
--     app keeps its limits in memory) and still refuses the Data API (citizen_api_guard()).
--   * The new receipt (decision 4): «AC-XXXX-XXXX-XXXX-XXXX», made by the app (80 random bits); the old «AC-2026-XXXXXX»
--     keep working. The frase clave's digest is the app's (a slow hash), in the same secret_digest column.
--   * «¿Se suma?» (decision 12): open vías reports of the same category within 100 m, only points saved with consent;
--     citizen.similar_road() gives a count, citizen.join_road() adds a support to the oldest one (ids never leave).
--   * The public road map (decision 10): citizen.road_map() gives cells of 0.01° (drawn at the cell's centre) with 3 or
--     more vías reports with a point, per public state, and the totals per municipality. Only vías; never a code, a
--     text, a photo, a contact, an exact point or an exact time. Readable as anon (the app's public pages).
--   * «Foto del después» (decision 14): request_after_photos, one per vías report, added by Administración, the
--     coordinator or the area head with the check of faces, plates and house numbers; the case then counts as
--     «Arreglado» on the public map. The photo is never public.
--   * «Por revisar (posible envío masivo)»: requests.suspect, a send that missed a soft check of the app.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. Categories by mailbox
-- ---------------------------------------------------------------------------------------------------------------
alter table public.request_categories
  add column mailbox text not null default 'otros' check (mailbox in ('ayudas', 'vias', 'corrupcion', 'otros')),
  add column sensitive boolean not null default false,
  add column retired boolean not null default false;
drop index public.request_categories_name_unique;
create unique index request_categories_name_unique on public.request_categories (mailbox, lower(name));
update public.request_categories set retired = true where slug = 'vialidad';
update public.request_categories set sensitive = true where slug = 'salud';

-- Administración keeps the catalogue: a new category says its mailbox; afterwards only whether it is sensitive or
-- retired changes (moving a category would move its cases between inboxes).
grant insert (mailbox, sensitive, retired), update (sensitive, retired) on public.request_categories to authenticated;
-- The public forms group the categories by mailbox.
grant select (mailbox) on public.request_categories to anon;

-- Which kinds of request each mailbox takes (src/lib/participation/mailboxes.ts MAILBOX_TYPES).
create function public.request_category_fits(p_type text, p_mailbox text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case p_mailbox
    when 'ayudas' then p_type = 'peticion'
    when 'vias' then p_type = 'reporte'
    when 'corrupcion' then p_type = 'denuncia'
    when 'otros' then p_type in ('reporte', 'acotacion', 'sugerencia', 'reconocimiento')
  end, false)
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- 2. The new receipt, the soft-check flag, the after photo's event
-- ---------------------------------------------------------------------------------------------------------------
create function public.is_case_reference(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p ~ '^AC-[0-9]{4}-[0-9A-HJKMNP-TV-Z]{6}$' or p ~ '^AC-[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$', false)
$$;
alter table public.requests drop constraint requests_reference_check;
alter table public.requests add constraint requests_reference_check check (public.is_case_reference(reference));
alter table public.request_supports drop constraint request_supports_reference_check;
alter table public.request_supports add constraint request_supports_reference_check check (public.is_case_reference(reference));

alter table public.requests add column suspect boolean not null default false;
grant select (suspect) on public.requests to authenticated;

alter table public.request_events drop constraint request_events_kind_check;
alter table public.request_events add constraint request_events_kind_check check (kind in ('created', 'state', 'assigned', 'priority',
  'due', 'reclassified', 'merged', 'support', 'citizen_message', 'citizen_confirmed', 'citizen_not_resolved', 'redacted', 'spam',
  'attended_published', 'attended_withdrawn', 'contact_erased', 'evidence', 'after_photo'));

-- ---------------------------------------------------------------------------------------------------------------
-- 3. Who reads, works and steers: a denuncia, only the complaints operator
-- ---------------------------------------------------------------------------------------------------------------
create or replace function public.can_read_request(p_type text, p_area uuid, p_assignee uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(not public.request_by_assistant() and public.is_aal2() and (
    case when p_type = 'denuncia' then public.has_role('complaints_operator')
    else public.has_role('attention_coordinator')
      or public.has_any_role(array['auditor', 'boss']::public.app_role[])
      or (public.has_role('reports_operator') and (p_assignee = auth.uid() or public.is_area_member(p_area))) end), false)
$$;

create or replace function public.can_work_request(p_type text, p_area uuid, p_assignee uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(not public.request_by_assistant() and public.is_aal2() and (
    case when p_type = 'denuncia' then public.has_role('complaints_operator')
    else public.has_role('attention_coordinator')
      or (public.has_role('reports_operator') and (p_assignee = auth.uid() or public.is_area_member(p_area))) end), false)
$$;

create or replace function public.can_steer_request(p_type text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(not public.request_by_assistant() and public.is_aal2() and (
    case when p_type = 'denuncia' then public.has_role('complaints_operator') else public.has_role('attention_coordinator') end), false)
$$;

-- Area and responsible person (20261106000200's, with the denuncia only for the complaints operator).
create or replace function public.assign_request(p_id uuid, p_area uuid, p_assignee uuid default null, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.requests := public.request_lock_for_work(p_id);
  v_state text;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if public.request_by_assistant() then raise exception 'No encontramos esa solicitud o no te toca atenderla.' using errcode = '42501'; end if;
  if v.duplicate_of is not null or v.state in ('resuelto', 'cerrado', 'no_procede') then
    raise exception 'Una solicitud cerrada o unida a otra no se reasigna: ábrela de nuevo primero.';
  end if;
  if p_area is distinct from v.area_id then
    if not public.can_steer_request(v.type) then
      raise exception 'El área la cambia la coordinación.' using errcode = '42501';
    end if;
    if p_area is not null and not exists (select 1 from public.areas a where a.id = p_area and a.active) then
      raise exception 'Esa área no existe o está apagada.';
    end if;
  end if;
  if p_assignee is not null and p_assignee is distinct from v.assignee_id then
    if v.type = 'denuncia' then
      if not public.person_has_role(p_assignee, array['complaints_operator']::public.app_role[]) then
        raise exception 'Una denuncia la atiende solo el operador de denuncias.';
      end if;
    elsif not (public.person_has_role(p_assignee, array['attention_coordinator']::public.app_role[])
               or (public.person_has_role(p_assignee, array['reports_operator']::public.app_role[])
                   and exists (select 1 from public.area_members m where m.area_id = p_area and m.user_id = p_assignee))) then
      raise exception 'Esa persona no atiende las solicitudes de esa área.';
    end if;
  end if;
  if p_area is not distinct from v.area_id and p_assignee is not distinct from v.assignee_id then return; end if;
  v_state := case when v.state in ('recibido', 'en_revision') and (p_area is not null or p_assignee is not null)
                  then 'asignado' else v.state end;
  update public.requests set area_id = p_area, assignee_id = p_assignee, state = v_state,
         first_response_at = case when v_state <> v.state then coalesce(first_response_at, now()) else first_response_at end
   where id = p_id;
  insert into public.request_events (request_id, kind, detail, reason, actor_id, actor_kind)
  values (p_id, 'assigned', jsonb_build_object('area', jsonb_build_object('from', v.area_id, 'to', p_area),
                                               'assignee', jsonb_build_object('from', v.assignee_id, 'to', p_assignee)),
          v_reason, auth.uid(), 'staff');
  if v_state <> v.state then
    insert into public.request_events (request_id, kind, from_state, to_state, actor_id, actor_kind)
    values (p_id, 'state', v.state, v_state, auth.uid(), 'staff');
  end if;
end $$;

-- The coordinator corrects the kind or the category (20261106000200's): the coordinator cannot open a denuncia any
-- more (request_lock_for_work), the category must be offered in a mailbox that takes the kind, and a denuncia keeps
-- only a complaints operator as its responsible.
create or replace function public.reclassify_request(p_id uuid, p_type text, p_category_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.requests := public.request_lock_for_work(p_id);
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_area uuid;
  v_assignee uuid;
begin
  if public.request_by_assistant() or not (public.is_aal2() and public.has_role('attention_coordinator')) then
    raise exception 'El tipo y la categoría los corrige la coordinación.' using errcode = '42501';
  end if;
  if v_reason is null then raise exception 'Escribe el motivo.'; end if;
  if p_type is null or p_type not in ('reporte', 'peticion', 'acotacion', 'sugerencia', 'reconocimiento', 'denuncia') then
    raise exception 'Tipo inválido.';
  end if;
  if not exists (select 1 from public.request_categories c where c.id = p_category_id and c.active and not c.retired
                    and public.request_category_fits(p_type, c.mailbox)) then
    raise exception 'Elige una categoría de la lista.';
  end if;
  if p_type in ('reporte', 'peticion', 'denuncia') and v.municipality_id is null then
    raise exception 'Para ese tipo hace falta el municipio, y esta solicitud no lo tiene.';
  end if;
  v_area := case when p_type = 'denuncia' then null
                 when v.type = 'denuncia' then (select c.default_area_id from public.request_categories c where c.id = p_category_id)
                 else v.area_id end;
  v_assignee := case when v.assignee_id is null then null
                     when p_type = 'denuncia' and public.person_has_role(v.assignee_id, array['complaints_operator']::public.app_role[]) then v.assignee_id
                     when p_type <> 'denuncia' and (public.person_has_role(v.assignee_id, array['attention_coordinator']::public.app_role[])
                          or (public.person_has_role(v.assignee_id, array['reports_operator']::public.app_role[])
                              and exists (select 1 from public.area_members m where m.area_id = v_area and m.user_id = v.assignee_id))) then v.assignee_id
                     end;
  update public.requests set type = p_type, category_id = p_category_id, area_id = v_area, assignee_id = v_assignee,
         lat = case when p_type = 'denuncia' then null else lat end,
         lng = case when p_type = 'denuncia' then null else lng end,
         location_reference = case when p_type = 'denuncia' then '' else location_reference end
   where id = p_id;
  insert into public.request_events (request_id, kind, detail, reason, actor_id, actor_kind)
  values (p_id, 'reclassified', jsonb_build_object('type', jsonb_build_object('from', v.type, 'to', p_type),
                                                   'category', jsonb_build_object('from', v.category_id, 'to', p_category_id)),
          v_reason, auth.uid(), 'staff');
end $$;

-- Merging (20261117000100's): the coordinator merges two cases that are not denuncias; the complaints operator, two
-- denuncias. A case the person cannot steer is «not found», as one that does not exist.
create or replace function public.merge_request(p_id uuid, p_into uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_dup public.requests;
  v_main public.requests;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if public.request_by_assistant() or not (public.is_aal2()
       and public.has_any_role(array['attention_coordinator', 'complaints_operator']::public.app_role[])) then
    raise exception 'Une casos la coordinación.' using errcode = '42501';
  end if;
  if p_id is null or p_into is null or p_id = p_into then raise exception 'Elige otro caso para unirla.'; end if;
  if v_reason is null then raise exception 'Escribe el motivo.'; end if;
  -- Both rows locked in the same order every time.
  perform 1 from public.requests where id in (p_id, p_into) order by id for update;
  select * into v_dup from public.requests where id = p_id;
  select * into v_main from public.requests where id = p_into;
  if v_dup.id is null or v_main.id is null or not public.can_steer_request(v_dup.type) or not public.can_steer_request(v_main.type) then
    raise exception 'No encontramos alguno de los dos casos.';
  end if;
  if v_dup.duplicate_of is not null or v_main.duplicate_of is not null then raise exception 'Uno de los dos ya está unido a otro caso.'; end if;
  if v_dup.type <> v_main.type then raise exception 'Solo se unen casos del mismo tipo.'; end if;
  if v_dup.state in ('resuelto', 'cerrado', 'no_procede') or v_main.state in ('resuelto', 'cerrado', 'no_procede') then
    raise exception 'Solo se unen casos abiertos.';
  end if;
  perform set_config('app.trusted_update', 'on', true);
  update public.requests set duplicate_of = p_into, state = 'cerrado' where id = p_id;
  update public.request_supports set request_id = p_into where request_id = p_id;
  update public.requests set support_count = support_count + 1 + v_dup.support_count where id = p_into;
  perform set_config('app.trusted_update', 'off', true);
  insert into public.request_events (request_id, kind, from_state, to_state, detail, reason, actor_id, actor_kind)
  values (p_id, 'merged', v_dup.state, 'cerrado', jsonb_build_object('into', p_into, 'intoReference', v_main.reference),
          v_reason, auth.uid(), 'staff'),
         (p_into, 'merged', null, null, jsonb_build_object('from', p_id, 'fromReference', v_dup.reference), v_reason, auth.uid(), 'staff');
end $$;

-- «Casos atendidos» (20261117000100's): never a denuncia (it answers as for a case that does not exist) and never a
-- sensitive category; the line «Denuncia atendida en el municipio …» is gone.
create or replace function public.publish_attended(p_request_id uuid, p_summary text, p_display_name text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v public.requests;
  v_summary text := btrim(coalesce(p_summary, ''));
  v_name text := nullif(btrim(coalesce(p_display_name, '')), '');
  v_id uuid;
  v_tz text := coalesce((select value #>> '{}' from public.app_settings where key = 'app.timezone'), 'America/Caracas');
begin
  if public.request_by_assistant() or not (public.is_aal2() and public.has_role('attention_coordinator')) then
    raise exception 'Publica lo atendido la coordinación.' using errcode = '42501';
  end if;
  select * into v from public.requests where id = p_request_id for update;
  if v.id is null or v.type = 'denuncia' then raise exception 'No encontramos esa solicitud.'; end if;
  if exists (select 1 from public.request_categories c where c.id = v.category_id and c.sensitive) then
    raise exception 'Los casos de salud no se publican: son datos sensibles de la persona.';
  end if;
  if v.resolved_at is null or v.state not in ('resuelto', 'cerrado') or v.is_spam or v.duplicate_of is not null then
    raise exception 'Solo se publica lo que ya se resolvió.';
  end if;
  if char_length(v_summary) < 10 then raise exception 'Escribe el resumen para la web (sin datos de la persona).'; end if;
  if v_name is not null and v.anonymous then raise exception 'Una solicitud anónima se publica sin nombre ni iniciales.'; end if;
  if v_name is not null and not v.publish_name_consent and v_name !~ '^([A-ZÁÉÍÓÚÑÜ]\.[[:space:]]?){1,4}$' then
    raise exception 'La persona no dio permiso para su nombre: van solo sus iniciales (por ejemplo, M. P.).';
  end if;
  insert into public.attended_publications as ap (request_id, type, category_id, municipality_id, public_summary, display_name,
                                                  resolved_on, status, published_at, published_by)
  values (v.id, v.type, v.category_id, v.municipality_id, v_summary, v_name,
          (v.resolved_at at time zone v_tz)::date, 'published', now(), auth.uid())
  on conflict (request_id) do update
     set public_summary = excluded.public_summary, display_name = excluded.display_name, status = 'published',
         published_at = now(), published_by = auth.uid(), withdrawn_at = null, withdrawn_by = null, withdraw_reason = null
  returning ap.id into v_id;
  insert into public.request_events (request_id, kind, detail, actor_id, actor_kind)
  values (v.id, 'attended_published', jsonb_build_object('publication', v_id), auth.uid(), 'staff');
  return v_id;
end $$;

create or replace function public.withdraw_attended(p_request_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if public.request_by_assistant() or not (public.is_aal2() and public.has_role('attention_coordinator')) then
    raise exception 'Retira lo atendido la coordinación.' using errcode = '42501';
  end if;
  if v_reason is null or char_length(v_reason) > 1000 then raise exception 'Escribe el motivo (hasta 1000 letras).'; end if;
  update public.attended_publications set status = 'withdrawn', withdrawn_at = now(), withdrawn_by = auth.uid(), withdraw_reason = v_reason
   where request_id = p_request_id and status = 'published' and type <> 'denuncia';
  if not found then raise exception 'Eso no está publicado.'; end if;
  insert into public.request_events (request_id, kind, reason, actor_id, actor_kind)
  values (p_request_id, 'attended_withdrawn', v_reason, auth.uid(), 'staff');
end $$;

-- Erasing a contact (20261106000200's): the coordinator for a case that is not a denuncia, the complaints operator for
-- a denuncia (before, only the coordinator, who no longer opens a denuncia).
create or replace function public.erase_request_contact(p_id uuid, p_reason text, p_support_id uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.requests := public.request_lock_for_work(p_id);
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if public.request_by_assistant() or not public.can_steer_request(v.type) then
    raise exception 'Borra contactos la coordinación.' using errcode = '42501';
  end if;
  if v_reason is null then raise exception 'Escribe el motivo.'; end if;
  if p_support_id is null then
    delete from public.request_contacts where request_id = p_id;
  else
    delete from public.request_contacts c
     where c.support_id = p_support_id and exists (select 1 from public.request_supports s where s.id = p_support_id and s.request_id = p_id);
  end if;
  insert into public.request_events (request_id, kind, detail, reason, actor_id, actor_kind)
  values (p_id, 'contact_erased', jsonb_build_object('support', p_support_id), v_reason, auth.uid(), 'staff');
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 4. The trail of a denuncia: only the complaints operator reads it
-- ---------------------------------------------------------------------------------------------------------------
create table public.complaint_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  table_name text not null,
  row_id text,
  action text not null,
  old_data jsonb,
  new_data jsonb
);
create index complaint_audit_log_at_idx on public.complaint_audit_log (at desc);
alter table public.complaint_audit_log enable row level security;
revoke all on public.complaint_audit_log from public, anon, authenticated;
grant select on public.complaint_audit_log to authenticated;
create policy complaint_audit_log_select on public.complaint_audit_log for select to authenticated
  using (not public.request_by_assistant() and public.is_aal2() and public.has_role('complaints_operator'));
create trigger complaint_audit_log_append_only before update or delete on public.complaint_audit_log
  for each row execute function public.history_append_only();
create trigger complaint_audit_log_no_truncate before truncate on public.complaint_audit_log
  for each statement execute function public.history_append_only();

-- Internal: whether a row of the attention desk belongs to a denuncia (the request, or what hangs from it).
create function public.row_of_denuncia(p_table text, p_new jsonb, p_old jsonb)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  v_req uuid;
begin
  if p_table in ('requests', 'attended_publications') then
    return coalesce(p_new ->> 'type', '') = 'denuncia' or coalesce(p_old ->> 'type', '') = 'denuncia';
  end if;
  v_req := nullif(coalesce(p_new ->> 'request_id', p_old ->> 'request_id'), '')::uuid;
  if v_req is null and p_table = 'request_contacts' then
    select s.request_id into v_req from public.request_supports s where s.id = nullif(coalesce(p_new ->> 'support_id', p_old ->> 'support_id'), '')::uuid;
  end if;
  return v_req is not null and exists (select 1 from public.requests r where r.id = v_req and r.type = 'denuncia');
end $$;

-- The audit without content (20261106000200's), with a denuncia's rows in complaint_audit_log.
create or replace function public.audit_participation_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_keep constant text[] := case tg_table_name
    when 'requests' then array['id', 'type', 'state', 'priority', 'area_id', 'assignee_id', 'due_at', 'first_response_at',
                               'resolved_at', 'duplicate_of', 'support_count', 'is_spam', 'citizen_confirmation', 'created_at', 'updated_at']
    when 'request_supports' then array['id', 'request_id', 'automatic', 'created_at']
    when 'request_contacts' then array['id', 'request_id', 'support_id', 'created_at']
    when 'request_events' then array['id', 'request_id', 'kind', 'from_state', 'to_state', 'detail', 'actor_id', 'actor_kind', 'created_at']
    when 'request_messages' then array['id', 'request_id', 'kind', 'author_id', 'redacted_at', 'redacted_by', 'created_at']
    when 'request_attachments' then array['id', 'request_id', 'message_id', 'kind', 'mime', 'bytes', 'scan_status', 'scanned_at', 'shared',
                                          'uploaded_by', 'withheld_at', 'withheld_by', 'created_at']
    when 'attended_publications' then array['id', 'request_id', 'type', 'status', 'published_at', 'published_by', 'withdrawn_at',
                                            'withdrawn_by', 'created_at', 'updated_at']
    else array['id'] end;
  v_fields jsonb;
  v_denuncia boolean;
begin
  if tg_op = 'UPDATE' and v_new = v_old then return null; end if;
  v_denuncia := public.row_of_denuncia(tg_table_name, v_new, v_old);
  select coalesce(jsonb_agg(k order by k), '[]'::jsonb) into v_fields
    from jsonb_object_keys(coalesce(v_new, v_old)) k
   where k <> all (v_keep)
     and case when tg_op = 'UPDATE' then (v_new -> k) is distinct from (v_old -> k)
              else (coalesce(v_new, v_old) -> k) not in ('null'::jsonb, '""'::jsonb, '{}'::jsonb, 'false'::jsonb) end;
  if v_old is not null then
    v_old := coalesce((select jsonb_object_agg(k, v_old -> k) from unnest(v_keep) k where v_old ? k), '{}'::jsonb);
  end if;
  if v_new is not null then
    v_new := coalesce((select jsonb_object_agg(k, v_new -> k) from unnest(v_keep) k where v_new ? k), '{}'::jsonb)
             || jsonb_build_object('fields', v_fields);
  else
    v_old := v_old || jsonb_build_object('fields', v_fields);
  end if;
  if v_denuncia then
    insert into public.complaint_audit_log (actor_id, table_name, row_id, action, old_data, new_data)
    values (auth.uid(), tg_table_name, coalesce(v_new ->> 'id', v_old ->> 'id'), lower(tg_op), v_old, v_new);
  else
    insert into public.audit_log (actor_id, table_name, row_id, action, old_data, new_data)
    values (auth.uid(), tg_table_name, coalesce(v_new ->> 'id', v_old ->> 'id'), lower(tg_op), v_old, v_new);
  end if;
  return null;
end $$;

-- The contact of a case for who works on it (20261106000200's): a denuncia's view goes to the complaints' trail.
create or replace function public.request_contact(p_id uuid)
returns table (name_enc text, email_enc text, phone_enc text, preferred_channel text)
language plpgsql security definer set search_path = public as $$
declare
  v public.requests;
begin
  select * into v from public.requests where id = p_id;
  if v.id is null or not public.can_work_request(v.type, v.area_id, v.assignee_id) then
    raise exception 'No puedes ver el contacto de esta solicitud.' using errcode = '42501';
  end if;
  if v.type = 'denuncia' then
    insert into public.complaint_audit_log (actor_id, table_name, row_id, action, new_data)
    values (auth.uid(), 'request_contacts', p_id::text, 'contact_view', jsonb_build_object('request_id', p_id));
  else
    insert into public.audit_log (actor_id, table_name, row_id, action, new_data)
    values (auth.uid(), 'request_contacts', p_id::text, 'contact_view', jsonb_build_object('request_id', p_id));
  end if;
  return query select c.name_enc, c.email_enc, c.phone_enc, c.preferred_channel
                 from public.request_contacts c where c.request_id = p_id;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 5. Nothing public of corruption
-- ---------------------------------------------------------------------------------------------------------------
update public.attended_publications set status = 'withdrawn', withdrawn_at = now(),
       withdraw_reason = 'Una denuncia nunca se publica (buzones, 03/12/2026).'
 where status = 'published' and type = 'denuncia';
update public.attended_publications set status = 'withdrawn', withdrawn_at = now(),
       withdraw_reason = 'Los casos de salud no se publican (buzones, 03/12/2026).'
 where status = 'published' and category_id in (select c.id from public.request_categories c where c.sensitive);

alter policy attended_publications_select on public.attended_publications
  using (not public.request_by_assistant()
         and ((status = 'published' and type <> 'denuncia') or exists (select 1 from public.requests r where r.id = attended_publications.request_id)));
alter policy attended_publications_public on public.attended_publications using (status = 'published' and type <> 'denuncia');

-- The team's figures (20261117000100's): a denuncia counts only in the totals by kind and state, for everyone.
create or replace function public.request_stats(p_from date default null, p_to date default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tz text := coalesce((select value #>> '{}' from public.app_settings where key = 'app.timezone'), 'America/Caracas');
  v_from timestamptz;
  v_to timestamptz;
  v_out jsonb;
begin
  if public.request_by_assistant() or not (public.is_aal2() and public.has_any_role(array['attention_coordinator', 'auditor', 'boss']::public.app_role[])) then
    raise exception 'Las cifras de atención las ven la coordinación, auditoría y el jefe.' using errcode = '42501';
  end if;
  v_from := (coalesce(p_from, date '2000-01-01'))::timestamp at time zone v_tz;
  v_to := (coalesce(p_to, (now() at time zone v_tz)::date) + 1)::timestamp at time zone v_tz;
  with base as (
    select r.* from public.requests r where not r.is_spam and r.duplicate_of is null
  ), arrived as (
    select * from base where created_at >= v_from and created_at < v_to
  ), open_now as (
    select * from base where created_at < v_to and state not in ('resuelto', 'cerrado', 'no_procede')
  ), resolved_in as (
    select * from base where resolved_at >= v_from and resolved_at < v_to
  ), answered as (
    select extract(epoch from first_response_at - created_at)::double precision / 3600 as h from arrived where first_response_at is not null
  ), solved as (
    select extract(epoch from resolved_at - created_at)::double precision / 3600 as h from resolved_in
  )
  select jsonb_build_object(
    'from', (v_from at time zone v_tz)::date, 'to', ((v_to at time zone v_tz)::date - 1),
    'received', (select count(*) from arrived),
    'resolved', (select count(*) from resolved_in),
    'pending', (select count(*) from open_now),
    'overdue', (select count(*) from open_now where due_at < now()),
    'answered', (select count(*) from answered),
    'avgFirstResponseHours', (select round(avg(h)::numeric, 1) from answered),
    'medianFirstResponseHours', (select round((percentile_cont(0.5) within group (order by h))::numeric, 1) from answered),
    'avgResolutionHours', (select round(avg(h)::numeric, 1) from solved),
    'medianResolutionHours', (select round((percentile_cont(0.5) within group (order by h))::numeric, 1) from solved),
    'byType', (select coalesce(jsonb_object_agg(type, n), '{}'::jsonb) from (select type, count(*) as n from arrived group by type) x),
    'byState', (select coalesce(jsonb_object_agg(state, n), '{}'::jsonb) from (select state, count(*) as n from arrived group by state) x),
    'byCategory', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'count', x.n) order by x.n desc, c.name), '[]'::jsonb)
                     from (select category_id, count(*) as n from arrived where type <> 'denuncia' group by category_id) x
                     join public.request_categories c on c.id = x.category_id),
    'byMunicipality', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'count', x.n) order by x.n desc, t.name), '[]'::jsonb)
                         from (select municipality_id, count(*) as n from arrived where municipality_id is not null and type <> 'denuncia'
                                group by municipality_id) x
                         join public.territories t on t.id = x.municipality_id),
    'byArea', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'count', x.n) order by x.n desc, a.name), '[]'::jsonb)
                 from (select area_id, count(*) as n from arrived where area_id is not null and type <> 'denuncia' group by area_id) x
                 join public.areas a on a.id = x.area_id))
  into v_out;
  return v_out;
end $$;

-- The public figures (/transparencia, 20261106000300's): denuncias leave every count, and the answer says so.
create or replace function citizen.request_stats(p_from date default null, p_to date default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tz text := coalesce((select value #>> '{}' from public.app_settings where key = 'app.timezone'), 'America/Caracas');
  v_from timestamptz := (coalesce(p_from, date '2000-01-01'))::timestamp at time zone v_tz;
  v_to timestamptz := (coalesce(p_to, (now() at time zone v_tz)::date) + 1)::timestamp at time zone v_tz;
  v_out jsonb;
begin
  if public.request_by_assistant() then raise exception 'El asistente no lee las cifras de atención.' using errcode = '42501'; end if;
  with base as (
    select r.* from public.requests r where not r.is_spam and r.duplicate_of is null and r.type <> 'denuncia'
  ), arrived as (
    select * from base where created_at >= v_from and created_at < v_to
  ), open_now as (
    select * from base where created_at < v_to and state not in ('resuelto', 'cerrado', 'no_procede')
  )
  select jsonb_build_object(
    'from', (v_from at time zone v_tz)::date, 'to', ((v_to at time zone v_tz)::date - 1),
    'withoutDenuncias', true,
    'received', (select count(*) from arrived),
    'resolved', (select count(*) from base where resolved_at >= v_from and resolved_at < v_to),
    'pending', (select count(*) from open_now),
    'overdue', (select count(*) from open_now where due_at < now()),
    'avgFirstResponseHours', (select round((avg(extract(epoch from first_response_at - created_at)) / 3600)::numeric, 1)
                                from arrived where first_response_at is not null),
    'avgResolutionHours', (select round((avg(extract(epoch from resolved_at - created_at)) / 3600)::numeric, 1)
                             from base where resolved_at >= v_from and resolved_at < v_to),
    'byType', (select coalesce(jsonb_object_agg(type, n), '{}'::jsonb) from (select type, count(*) as n from arrived group by type) x),
    'byState', (select coalesce(jsonb_object_agg(state, n), '{}'::jsonb) from (select state, count(*) as n from arrived group by state) x),
    'byCategory', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'count', x.n) order by x.n desc, c.name), '[]'::jsonb)
                     from (select category_id, count(*) as n from arrived group by category_id) x
                     join public.request_categories c on c.id = x.category_id),
    'byMunicipality', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'count', x.n) order by x.n desc, t.name), '[]'::jsonb)
                         from (select municipality_id, count(*) as n from arrived where municipality_id is not null group by municipality_id) x
                         join public.territories t on t.id = x.municipality_id))
  into v_out;
  return v_out;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 6. Sending: a denuncia without a rate-limit row; the app's code; the soft-check flag; the mailbox's categories
-- ---------------------------------------------------------------------------------------------------------------
-- Internal: the Data API (the citizen schema exposed by mistake) and 360 never send. citizen_rate_limit() says the
-- same for the limited calls; a denuncia takes no limit row, so it asks this one alone.
create function public.citizen_api_guard()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if nullif(current_setting('request.headers', true), '') is not null then
    raise exception 'La participación se usa desde la web, no desde la API.' using errcode = '42501';
  end if;
  if public.request_by_assistant() then
    raise exception 'El asistente no envía ni lee solicitudes.' using errcode = '42501';
  end if;
end $$;

-- A support of an open report (20261106000300's), with the app's receipt code when it brings one.
drop function public.citizen_add_support(uuid, uuid, text, text, text, text, text, text, boolean);
create function public.citizen_add_support(p_request_id uuid, p_submission_key uuid, p_secret_digest text, p_note text,
  p_name text, p_email text, p_phone text, p_channel text, p_automatic boolean, p_reference text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_main public.requests;
  v_id uuid;
  v_ref text;
begin
  select * into v_main from public.requests where id = p_request_id for update;
  if v_main.id is null or v_main.type <> 'reporte' or v_main.duplicate_of is not null or v_main.is_spam
     or v_main.state in ('resuelto', 'cerrado', 'no_procede') then
    raise exception 'Ese reporte ya no está abierto: envía el tuyo.';
  end if;
  v_ref := coalesce(p_reference, public.request_new_reference());
  insert into public.request_supports (request_id, reference, submission_key, secret_digest, note, automatic)
  values (p_request_id, v_ref, p_submission_key, p_secret_digest, left(coalesce(p_note, ''), 2000), p_automatic)
  returning id into v_id;
  update public.requests set support_count = support_count + 1 where id = p_request_id;
  insert into public.request_events (request_id, kind, detail, actor_kind)
  values (p_request_id, 'support', jsonb_build_object('support', v_id, 'automatic', p_automatic), 'citizen');
  perform public.citizen_store_contact(null, v_id, p_name, p_email, p_phone, p_channel);
  return jsonb_build_object('status', 'ok', 'id', v_id, 'reference', v_ref, 'kind', 'support');
end $$;

-- Send a request (20261106000300's). New: p_reference (the app's code; without it, the old one of the database),
-- p_suspect (a soft check of the app missed: «Por revisar»), the category's mailbox must take the kind and a retired
-- category is not offered, and a denuncia takes no rate-limit keys and leaves no rate-limit row.
drop function citizen.submit_request(uuid, text, text, text, text, uuid, text, text, uuid, uuid, text, text, date, numeric, numeric,
  boolean, boolean, boolean, uuid, text, text, text, text);
create function citizen.submit_request(
  p_submission_key uuid,
  p_secret_digest text,
  p_device_key text,
  p_ip_key text,
  p_type text,
  p_category_id uuid,
  p_title text,
  p_description text,
  p_municipality_id uuid default null,
  p_parish_id uuid default null,
  p_sector text default '',
  p_location_reference text default '',
  p_event_date date default null,
  p_lat numeric default null,
  p_lng numeric default null,
  p_location_consent boolean default false,
  p_anonymous boolean default false,
  p_publish_name_consent boolean default false,
  p_linked_item_id uuid default null,
  p_contact_name text default null,
  p_contact_email text default null,
  p_contact_phone text default null,
  p_contact_channel text default 'none',
  p_reference text default null,
  p_suspect boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_existing jsonb;
  v_category public.request_categories;
  v_title text := btrim(coalesce(p_title, ''));
  v_description text := btrim(coalesce(p_description, ''));
  v_sector text := regexp_replace(btrim(coalesce(p_sector, '')), '\s+', ' ', 'g');
  v_place text := btrim(coalesce(p_location_reference, ''));
  v_today date := (now() at time zone coalesce((select value #>> '{}' from public.app_settings where key = 'app.timezone'),
                                               'America/Caracas'))::date;
  v_dups uuid[];
  v_id uuid;
  v_ref text;
begin
  perform public.citizen_api_guard();
  perform public.citizen_check_receipt(p_submission_key, p_secret_digest);
  if p_reference is not null and not public.is_case_reference(p_reference) then
    raise exception 'Falta la clave del comprobante.' using errcode = '22023';
  end if;
  v_existing := public.citizen_existing_receipt(p_submission_key, p_secret_digest);
  if v_existing is not null then return v_existing; end if;
  -- A denuncia: no limit row with a device or a network (decision 6); the app limits it in memory.
  if coalesce(p_type, '') <> 'denuncia' then
    perform public.citizen_rate_limit('submit', p_device_key, p_ip_key);
  end if;

  -- What it is
  if p_type is null or p_type not in ('reporte', 'peticion', 'acotacion', 'sugerencia', 'reconocimiento', 'denuncia') then
    raise exception 'Elige qué quieres enviar.';
  end if;
  select * into v_category from public.request_categories c where c.id = p_category_id and c.active and not c.retired;
  if v_category.id is null or not public.request_category_fits(p_type, v_category.mailbox) then
    raise exception 'Elige una categoría de la lista.';
  end if;
  if char_length(v_title) not between 3 and 140 then raise exception 'El título va de 3 a 140 letras.'; end if;
  if char_length(v_description) not between 10 and 4000 then raise exception 'Cuéntanos qué pasa en 10 a 4000 letras.'; end if;
  if p_event_date is not null and (p_event_date > v_today + 1 or p_event_date < v_today - 3650) then
    raise exception 'Revisa la fecha del hecho.';
  end if;

  -- Where
  if p_municipality_id is null and p_type in ('reporte', 'peticion', 'denuncia') then raise exception 'Elige el municipio.'; end if;
  if p_municipality_id is not null
     and not exists (select 1 from public.territories t where t.id = p_municipality_id and t.kind = 'municipality' and t.active) then
    raise exception 'Elige el municipio de la lista.';
  end if;
  if p_parish_id is not null and not exists (select 1 from public.territories t where t.id = p_parish_id and t.kind = 'parish'
                                                and t.active and t.parent_id = p_municipality_id) then
    raise exception 'Elige la parroquia de la lista del municipio.';
  end if;
  if char_length(v_sector) > 200 then raise exception 'La parroquia, localidad o sector va hasta 200 letras.'; end if;
  if char_length(v_place) > 300 then raise exception 'La referencia va hasta 300 letras.'; end if;
  if p_type = 'denuncia' and (v_place <> '' or p_lat is not null or p_lng is not null) then
    raise exception 'En una denuncia va solo el lugar aproximado: municipio y sector.';
  end if;
  if (p_lat is null) <> (p_lng is null) then raise exception 'La ubicación no está completa.'; end if;
  if p_lat is not null and not coalesce(p_location_consent, false) then
    raise exception 'Para guardar tu ubicación hace falta tu permiso.';
  end if;
  if p_lat is not null and (p_lat not between -90 and 90 or p_lng not between -180 and 180) then
    raise exception 'La ubicación no es válida.';
  end if;

  -- Who (optional)
  if coalesce(p_anonymous, false) and (num_nonnulls(nullif(p_contact_name, ''), nullif(p_contact_email, ''), nullif(p_contact_phone, '')) > 0
                                       or coalesce(p_publish_name_consent, false)) then
    raise exception 'Una solicitud anónima va sin contacto.';
  end if;
  if p_linked_item_id is not null and not exists (select 1 from public.web_items i where i.id = p_linked_item_id
                                                     and i.published is not null and i.archived_at is null and i.publish_at <= now()) then
    raise exception 'El contenido al que se refiere ya no está publicado.';
  end if;

  -- The same problem in the same place opens at most three cases: the fourth adds to the oldest one.
  if p_type = 'reporte' then
    v_dups := array(select d.request_id from public.request_duplicates(p_category_id, p_municipality_id, p_parish_id, v_sector,
                                                                       p_lat, p_lng) d);
    if cardinality(v_dups) >= 3 then
      return public.citizen_add_support(v_dups[1], p_submission_key, p_secret_digest, left(v_title || E'\n' || v_description, 2000),
                                        p_contact_name, p_contact_email, p_contact_phone, p_contact_channel, true, p_reference);
    end if;
  end if;

  begin
    v_ref := coalesce(p_reference, public.request_new_reference());
    insert into public.requests (reference, type, category_id, municipality_id, parish_id, sector, location_reference, title,
                                 description, event_date, lat, lng, location_consent, anonymous, publish_name_consent,
                                 linked_item_id, submission_key, secret_digest, area_id, due_at, suspect)
    values (v_ref, p_type, p_category_id, p_municipality_id, p_parish_id, v_sector, v_place, v_title, v_description, p_event_date,
            round(p_lat, 5), round(p_lng, 5), p_lat is not null, coalesce(p_anonymous, false),
            coalesce(p_publish_name_consent, false), p_linked_item_id, p_submission_key, p_secret_digest,
            case when p_type <> 'denuncia' then v_category.default_area_id end,
            public.request_default_due(p_category_id, 'normal', now()), coalesce(p_suspect, false))
    returning id into v_id;
  exception when unique_violation then
    -- The same form arrived twice at the same moment: the first one won; answer with its receipt. (A code of the app
    -- that another case already has goes back to the app, which makes another one.)
    v_existing := public.citizen_existing_receipt(p_submission_key, p_secret_digest);
    if v_existing is null then raise; end if;
    return v_existing;
  end;
  perform public.citizen_store_contact(v_id, null, p_contact_name, p_contact_email, p_contact_phone, p_contact_channel);
  insert into public.request_events (request_id, kind, to_state, actor_kind) values (v_id, 'created', 'recibido', 'citizen');
  return jsonb_build_object('status', 'ok', 'id', v_id, 'reference', v_ref, 'kind', 'request');
end $$;

-- «¿Te sumas?» of the generic form (20261106000300's), with the app's code when it brings one.
drop function citizen.support_request(uuid, text, text, text, uuid, text, text, text, text, text);
create function citizen.support_request(p_submission_key uuid, p_secret_digest text, p_device_key text, p_ip_key text,
  p_request_id uuid, p_note text default '', p_contact_name text default null, p_contact_email text default null,
  p_contact_phone text default null, p_contact_channel text default 'none', p_reference text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_existing jsonb;
  v_note text := btrim(coalesce(p_note, ''));
begin
  perform public.citizen_api_guard();
  perform public.citizen_check_receipt(p_submission_key, p_secret_digest);
  if p_reference is not null and not public.is_case_reference(p_reference) then
    raise exception 'Falta la clave del comprobante.' using errcode = '22023';
  end if;
  v_existing := public.citizen_existing_receipt(p_submission_key, p_secret_digest);
  if v_existing is not null then return v_existing; end if;
  perform public.citizen_rate_limit('submit', p_device_key, p_ip_key);
  if char_length(v_note) > 2000 then raise exception 'Lo que agregas va hasta 2000 letras.'; end if;
  return public.citizen_add_support(p_request_id, p_submission_key, p_secret_digest, v_note,
                                    p_contact_name, p_contact_email, p_contact_phone, p_contact_channel, false, p_reference);
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 7. «¿Se suma?» of the Reporte de vías: open, same category, within 100 m, only points saved with consent
-- ---------------------------------------------------------------------------------------------------------------
create function public.road_duplicates(p_category uuid, p_lat numeric, p_lng numeric)
returns table (request_id uuid) language sql stable security definer set search_path = public as $$
  select r.id
    from public.requests r join public.request_categories c on c.id = r.category_id
   where not public.request_by_assistant()
     and c.mailbox = 'vias' and r.type = 'reporte' and r.category_id = p_category and r.duplicate_of is null and not r.is_spam
     and r.state not in ('resuelto', 'cerrado', 'no_procede') and r.lat is not null and r.location_consent
     and p_lat is not null and p_lng is not null
     and public.distance_m(p_lat, p_lng, r.lat, r.lng) <= 100
   order by r.created_at, r.id
$$;

-- How many (a count, never which).
create function citizen.similar_road(p_device_key text, p_ip_key text, p_category_id uuid, p_lat numeric, p_lng numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.citizen_api_guard();
  perform public.citizen_rate_limit('similar', p_device_key, p_ip_key);
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    return jsonb_build_object('status', 'ok', 'count', 0);
  end if;
  return jsonb_build_object('status', 'ok', 'count', (select count(*) from public.road_duplicates(p_category_id, p_lat, p_lng)));
end $$;

-- «Sí, sumarme»: a support of the oldest one, with its own receipt; {"status": "none"} when none is open any more (the
-- app then files the person's own report).
create function citizen.join_road(p_submission_key uuid, p_secret_digest text, p_device_key text, p_ip_key text, p_reference text,
  p_category_id uuid, p_lat numeric, p_lng numeric, p_note text default '', p_contact_name text default null,
  p_contact_email text default null, p_contact_phone text default null, p_contact_channel text default 'none')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_existing jsonb;
  v_target uuid;
begin
  perform public.citizen_api_guard();
  perform public.citizen_check_receipt(p_submission_key, p_secret_digest);
  if p_reference is null or not public.is_case_reference(p_reference) then
    raise exception 'Falta la clave del comprobante.' using errcode = '22023';
  end if;
  v_existing := public.citizen_existing_receipt(p_submission_key, p_secret_digest);
  if v_existing is not null then return v_existing; end if;
  perform public.citizen_rate_limit('submit', p_device_key, p_ip_key);
  if char_length(btrim(coalesce(p_note, ''))) > 2000 then raise exception 'Lo que agregas va hasta 2000 letras.'; end if;
  select d.request_id into v_target from public.road_duplicates(p_category_id, p_lat, p_lng) d limit 1;
  if v_target is null then return jsonb_build_object('status', 'none'); end if;
  return public.citizen_add_support(v_target, p_submission_key, p_secret_digest, btrim(coalesce(p_note, '')),
                                    p_contact_name, p_contact_email, p_contact_phone, p_contact_channel, false, p_reference);
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 8. Following a case with the new code (20261106000300's and 20261106100100's, with both codes)
-- ---------------------------------------------------------------------------------------------------------------
create or replace function public.request_by_receipt(p_reference text, p_secret_digest text, p_lock boolean default false)
returns public.requests language plpgsql security definer set search_path = public as $$
declare
  v public.requests;
  v_ref text := upper(btrim(coalesce(p_reference, '')));
begin
  if not public.is_case_reference(v_ref) or coalesce(p_secret_digest, '') !~ '^[0-9a-f]{64}$' then
    return v;
  end if;
  if p_lock then
    select * into v from public.requests r where r.reference = v_ref and r.secret_digest = p_secret_digest for update;
  else
    select * into v from public.requests r where r.reference = v_ref and r.secret_digest = p_secret_digest;
  end if;
  return v;
end $$;

create or replace function citizen.lookup_request(p_reference text, p_secret_digest text, p_device_key text, p_ip_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_ref text := upper(btrim(coalesce(p_reference, '')));
  v_id uuid;
  v_view jsonb;
begin
  -- The hit is taken before looking (attempts at the same moment cannot pass the limit together)…
  perform public.citizen_rate_limit('lookup', p_device_key, p_ip_key);
  if public.request_by_assistant() then return jsonb_build_object('status', 'not_found'); end if;
  if not public.is_case_reference(v_ref) or coalesce(p_secret_digest, '') !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'not_found');
  end if;
  select r.id into v_id from public.requests r where r.reference = v_ref and r.secret_digest = p_secret_digest;
  if v_id is not null then
    v_view := public.request_citizen_view(v_id);
  else
    select s.id into v_id from public.request_supports s where s.reference = v_ref and s.secret_digest = p_secret_digest;
    if v_id is not null then v_view := public.request_support_view(v_id); end if;
  end if;
  if v_view is null then return jsonb_build_object('status', 'not_found'); end if;
  -- …and given back when the receipt was right: reloading an open consultation never locks the person out.
  perform public.rate_limit_refund('lookup_device', p_device_key);
  perform public.rate_limit_refund('lookup_ip', p_ip_key);
  return v_view;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 9. «Foto del después» (Reporte de vías)
-- ---------------------------------------------------------------------------------------------------------------
create table public.request_after_photos (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests (id),
  storage_key text not null unique check (storage_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'),
  mime text not null default 'image/jpeg' check (mime = 'image/jpeg'),
  bytes bigint not null check (bytes between 1 and 8388608),
  width int check (width between 1 and 4000),
  height int check (height between 1 and 4000),
  -- «Revisé que no se ven caras, placas de vehículos ni números de casa»: required.
  reviewed boolean not null check (reviewed),
  uploaded_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
alter table public.request_after_photos enable row level security;
revoke all on public.request_after_photos from public, anon, authenticated;
grant select on public.request_after_photos to authenticated;
create policy request_after_photos_select on public.request_after_photos for select to authenticated
  using (not public.request_by_assistant() and public.is_aal2()
         and (public.has_role('admin')
              or exists (select 1 from public.requests r where r.id = request_after_photos.request_id
                           and public.can_work_request(r.type, r.area_id, r.assignee_id))));

-- Administración, the coordinator or the area head adds (or replaces) the photo of a vías report, already re-encoded
-- and stored by the app. Answers the key it replaced (the app removes that file), or null.
create function public.add_after_photo(p_id uuid, p_storage_key text, p_bytes bigint, p_width int, p_height int, p_reviewed boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.requests;
  v_old text;
begin
  if public.request_by_assistant() or not public.is_aal2() then
    raise exception 'La foto del después la suben Administración, la coordinación o el responsable del área.' using errcode = '42501';
  end if;
  select * into v from public.requests where id = p_id for update;
  if v.id is null or v.type <> 'reporte'
     or not exists (select 1 from public.request_categories c where c.id = v.category_id and c.mailbox = 'vias')
     or not (public.has_role('admin') or public.can_work_request(v.type, v.area_id, v.assignee_id)) then
    raise exception 'La foto del después va en un reporte de vías que usted atiende.' using errcode = '42501';
  end if;
  if not coalesce(p_reviewed, false) then
    raise exception 'Marque que revisó que no se ven caras, placas de vehículos ni números de casa.';
  end if;
  select p.storage_key into v_old from public.request_after_photos p where p.request_id = p_id;
  insert into public.request_after_photos (request_id, storage_key, bytes, width, height, reviewed, uploaded_by)
  values (p_id, p_storage_key, p_bytes, p_width, p_height, true, auth.uid())
  on conflict (request_id) do update
     set storage_key = excluded.storage_key, bytes = excluded.bytes, width = excluded.width, height = excluded.height,
         reviewed = true, uploaded_by = auth.uid(), created_at = now();
  insert into public.request_events (request_id, kind, detail, actor_id, actor_kind)
  values (p_id, 'after_photo', jsonb_build_object('replaced', v_old is not null), auth.uid(), 'staff');
  return jsonb_build_object('replacedKey', v_old);
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 10. The public road map
-- ---------------------------------------------------------------------------------------------------------------
-- A vías report's public state (src/lib/participation/mailboxes.ts publicStateOf), or null when it never counts. The
-- photo of the «después» makes it «arreglado».
create function public.road_public_state(p_state text, p_resolved_at timestamptz, p_fixed boolean)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_state = 'no_procede' then null
    when coalesce(p_fixed, false) then 'arreglado'
    when p_state = 'resuelto' then 'arreglado'
    when p_state = 'cerrado' then case when p_resolved_at is not null then 'arreglado' end
    when p_state in ('recibido', 'en_revision', 'requiere_informacion') then 'recibido'
    when p_state in ('asignado', 'en_atencion', 'derivado') then 'en_camino'
  end
$$;

-- Only vías reports (category of the mailbox «vias», kind reporte), not spam, not merged, once the team looked at them
-- or 48 hours after they arrived; arrived since p_from (Táchira's day) when given. Cells of 0.01° (about 1 km): only
-- those with 3 or more reports with a point, at the cell's centre, with the count of each public state; the totals per
-- municipality count every report (with a point or not).
create function citizen.road_map(p_from date default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tz text := coalesce((select value #>> '{}' from public.app_settings where key = 'app.timezone'), 'America/Caracas');
  v_from timestamptz := case when p_from is null then null else p_from::timestamp at time zone v_tz end;
  v_out jsonb;
begin
  if public.request_by_assistant() then raise exception 'El asistente no lee el mapa de vías.' using errcode = '42501'; end if;
  with counted as (
    select r.municipality_id, r.lat, r.lng,
           public.road_public_state(r.state, r.resolved_at, exists (select 1 from public.request_after_photos p where p.request_id = r.id)) as s
      from public.requests r join public.request_categories c on c.id = r.category_id
     where c.mailbox = 'vias' and r.type = 'reporte' and not r.is_spam and r.duplicate_of is null
       and (r.first_response_at is not null or r.created_at <= now() - interval '48 hours')
       and (v_from is null or r.created_at >= v_from)
  ), shown as (
    select * from counted where s is not null
  ), cells as (
    select floor(lat * 100) as cy, floor(lng * 100) as cx,
           count(*) filter (where s = 'recibido') as recibido, count(*) filter (where s = 'en_camino') as en_camino,
           count(*) filter (where s = 'arreglado') as arreglado
      from shown where lat is not null and lng is not null
     group by 1, 2 having count(*) >= 3
  ), munis as (
    select municipality_id, count(*) filter (where s = 'recibido') as recibido, count(*) filter (where s = 'en_camino') as en_camino,
           count(*) filter (where s = 'arreglado') as arreglado
      from shown where municipality_id is not null group by 1
  )
  select jsonb_build_object(
    'cells', coalesce((select jsonb_agg(jsonb_build_object('lat', round((cy + 0.5) / 100, 3), 'lng', round((cx + 0.5) / 100, 3),
                                                           'recibido', recibido, 'enCamino', en_camino, 'arreglado', arreglado)
                                        order by cy, cx) from cells), '[]'::jsonb),
    'municipalities', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'recibido', m.recibido,
                                                                    'enCamino', m.en_camino, 'arreglado', m.arreglado) order by t.name)
                                  from munis m join public.territories t on t.id = m.municipality_id), '[]'::jsonb),
    'totals', (select jsonb_build_object('recibido', count(*) filter (where s = 'recibido'), 'enCamino', count(*) filter (where s = 'en_camino'),
                                         'arreglado', count(*) filter (where s = 'arreglado')) from shown))
  into v_out;
  return v_out;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- 11. Function privileges (rule of 20261026001400_functions_closed_to_anon.sql)
-- ---------------------------------------------------------------------------------------------------------------
-- Internal helpers: only other definer functions call them.
revoke all on function public.request_category_fits(text, text), public.is_case_reference(text), public.row_of_denuncia(text, jsonb, jsonb),
  public.citizen_api_guard(), public.citizen_add_support(uuid, uuid, text, text, text, text, text, text, boolean, text),
  public.road_duplicates(uuid, numeric, numeric), public.road_public_state(text, timestamptz, boolean)
  from public, anon, authenticated;
-- The team's: as the person (RLS and the checks inside).
revoke all on function public.add_after_photo(uuid, text, bigint, int, int, boolean) from public, anon;
grant execute on function public.add_after_photo(uuid, text, bigint, int, int, boolean) to authenticated;
-- The ones replaced with create or replace keep their privileges; said again for the team's.
revoke all on function public.can_read_request(text, uuid, uuid), public.can_work_request(text, uuid, uuid), public.can_steer_request(text),
  public.assign_request(uuid, uuid, uuid, text), public.reclassify_request(uuid, text, uuid, text), public.merge_request(uuid, uuid, text),
  public.publish_attended(uuid, text, text), public.withdraw_attended(uuid, text), public.erase_request_contact(uuid, text, uuid),
  public.request_contact(uuid), public.request_stats(date, date) from public, anon;
grant execute on function public.can_read_request(text, uuid, uuid), public.can_work_request(text, uuid, uuid), public.can_steer_request(text),
  public.assign_request(uuid, uuid, uuid, text), public.reclassify_request(uuid, text, uuid, text), public.merge_request(uuid, uuid, text),
  public.publish_attended(uuid, text, text), public.withdraw_attended(uuid, text), public.erase_request_contact(uuid, text, uuid),
  public.request_contact(uuid), public.request_stats(date, date) to authenticated;
revoke all on function public.audit_participation_row(), public.request_by_receipt(text, text, boolean) from public, anon, authenticated;
-- The citizen's: anon only (never authenticated, never PUBLIC, never service_role), as in 20261106000300_citizen.sql.
revoke all on function citizen.submit_request(uuid, text, text, text, text, uuid, text, text, uuid, uuid, text, text, date, numeric, numeric,
    boolean, boolean, boolean, uuid, text, text, text, text, text, boolean),
  citizen.support_request(uuid, text, text, text, uuid, text, text, text, text, text, text),
  citizen.similar_road(text, text, uuid, numeric, numeric),
  citizen.join_road(uuid, text, text, text, text, uuid, numeric, numeric, text, text, text, text, text),
  citizen.lookup_request(text, text, text, text), citizen.request_stats(date, date), citizen.road_map(date)
  from public, authenticated, service_role;
grant execute on function citizen.submit_request(uuid, text, text, text, text, uuid, text, text, uuid, uuid, text, text, date, numeric, numeric,
    boolean, boolean, boolean, uuid, text, text, text, text, text, boolean),
  citizen.support_request(uuid, text, text, text, uuid, text, text, text, text, text, text),
  citizen.similar_road(text, text, uuid, numeric, numeric),
  citizen.join_road(uuid, text, text, text, text, uuid, numeric, numeric, text, text, text, text, text),
  citizen.lookup_request(text, text, text, text), citizen.request_stats(date, date), citizen.road_map(date)
  to anon;
