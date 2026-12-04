-- Reportes de comunicación (04/12/2026). Each Director de Comunicación (of an alcaldía or of an institution) is bound to
-- ONE unit (public.comms_members, written only by Administración or the system) and sends what that unit did today:
-- activity, beneficiaries, deliveries and photos. Redes and the boss (and Administración) read every report; a
-- director reads and writes only his unit's; the author edits his own report the same day. Nobody else reads any.
-- Photos live in the database (bytea, private by RLS), compressed and without metadata before they arrive.
-- TODO(realtime): with Supabase, add comms_reports to the Realtime publication (the demo polls every 5 s).

-- 1. The roles can be given ------------------------------------------------------------------------------------
alter table public.user_roles drop constraint user_roles_assignable;
alter table public.user_roles add constraint user_roles_assignable
  check (role in ('admin', 'boss', 'dispatch', 'politics', 'ivt', 'camera', 'social',
                  'writer', 'web_publisher', 'attention_coordinator', 'reports_operator', 'complaints_operator', 'auditor',
                  'comms_municipal', 'comms_institution'));

create or replace function public.guard_invitation_roles()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.roles) r
              where r::text not in ('admin', 'boss', 'dispatch', 'politics', 'ivt', 'camera', 'social', 'writer', 'web_publisher',
                                    'attention_coordinator', 'reports_operator', 'complaints_operator', 'auditor',
                                    'comms_municipal', 'comms_institution')) then
    raise exception 'Ese rol ya no se usa. Los roles son: jefe, despacho, política, IVT, grabación, redes, administración, y los de la web y la atención ciudadana.'
      using errcode = '42501';
  end if;
  if 'admin' = any (new.roles::text[]) and new.roles::text[] && array['boss', 'dispatch'] then
    raise exception 'Administración no puede ser también el jefe ni el despacho: invita otra cuenta.' using errcode = '42501';
  end if;
  if 'admin' = any (new.roles::text[])
     and new.roles::text[] && array['web_publisher', 'attention_coordinator', 'reports_operator', 'complaints_operator', 'auditor'] then
    raise exception 'Administración no publica la web ni lee las solicitudes ciudadanas: invita otra cuenta.' using errcode = '42501';
  end if;
  return new;
end $$;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  inv public.invitations;
begin
  select * into inv from public.invitations
   where lower(email) = lower(new.email) and accepted_at is null and revoked_at is null and expires_at > now()
   order by created_at desc limit 1;

  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), coalesce(inv.full_name, new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  if inv.id is not null then
    insert into public.user_roles (user_id, role, granted_by)
    select new.id, r, inv.invited_by from unnest(inv.roles) r
     where r::text in ('admin', 'boss', 'dispatch', 'politics', 'ivt', 'camera', 'social', 'writer', 'web_publisher',
                       'attention_coordinator', 'reports_operator', 'complaints_operator', 'auditor',
                       'comms_municipal', 'comms_institution')
    on conflict do nothing;
    update public.invitations set accepted_at = now() where id = inv.id;
  end if;
  return new;
end $$;

-- 2. Institutions and each director's unit ---------------------------------------------------------------------
create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) between 2 and 160),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.institutions enable row level security;
create policy institutions_select on public.institutions for select to authenticated using (true);
create policy institutions_insert on public.institutions for insert to authenticated
  with check (public.has_any_role(array['admin', 'boss']::public.app_role[]));
create policy institutions_update on public.institutions for update to authenticated
  using (public.has_any_role(array['admin', 'boss']::public.app_role[]))
  with check (public.has_any_role(array['admin', 'boss']::public.app_role[]));
grant select, insert, update on public.institutions to authenticated;

-- One unit per person: a municipality (one of the territories) or an institution, never both. The director never
-- writes it (only Administración or the system, at invite or seed time).
create table public.comms_members (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  municipality text,
  institution_id uuid references public.institutions (id),
  created_at timestamptz not null default now(),
  check ((municipality is null) <> (institution_id is null))
);
alter table public.comms_members enable row level security;
create policy comms_members_select on public.comms_members for select to authenticated
  using (user_id = auth.uid() or public.has_any_role(array['admin', 'boss', 'social']::public.app_role[]));
create policy comms_members_insert on public.comms_members for insert to authenticated with check (public.has_role('admin'));
create policy comms_members_update on public.comms_members for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy comms_members_delete on public.comms_members for delete to authenticated using (public.has_role('admin'));
grant select, insert, update, delete on public.comms_members to authenticated;

-- Who reads every report: Redes, the boss and Administración.
create or replace function public.is_comms_reader()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_any_role(array['admin', 'boss', 'social']::public.app_role[])
$$;

-- Whether a report of this unit is the caller's: the role and the unit must match.
create or replace function public.is_my_comms_unit(p_kind text, p_municipality text, p_institution uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.comms_members m
     where m.user_id = auth.uid()
       and ((p_kind = 'alcaldia' and public.has_role('comms_municipal') and m.municipality is not null
             and m.municipality = p_municipality)
         or (p_kind = 'institucion' and public.has_role('comms_institution') and m.institution_id is not null
             and m.institution_id = p_institution)))
$$;
grant execute on function public.is_comms_reader(), public.is_my_comms_unit(text, text, uuid) to authenticated;

-- 3. Reports ---------------------------------------------------------------------------------------------------
create table public.comms_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('alcaldia', 'institucion')),
  municipality text,
  institution_id uuid references public.institutions (id),
  activity_name text not null check (length(btrim(activity_name)) between 3 and 200),
  activity_type text not null check (activity_type in ('entrega', 'obra', 'operativo', 'jornada_salud', 'evento', 'visita', 'otra')),
  activity_date date not null default ((now() at time zone 'America/Caracas')::date),
  place text not null default '' check (length(place) <= 200),
  beneficiaries text not null default '' check (length(beneficiaries) <= 500),
  beneficiaries_count int check (beneficiaries_count is null or beneficiaries_count between 0 and 1000000),
  deliveries text not null default '' check (length(deliveries) <= 2000),
  notes text not null default '' check (length(notes) <= 2000),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'alcaldia' and municipality is not null and institution_id is null)
      or (kind = 'institucion' and institution_id is not null and municipality is null))
);
create index comms_reports_created on public.comms_reports (created_at desc);
alter table public.comms_reports enable row level security;
create policy comms_reports_select on public.comms_reports for select to authenticated
  using (public.is_comms_reader() or public.is_my_comms_unit(kind, municipality, institution_id));
create policy comms_reports_insert on public.comms_reports for insert to authenticated
  with check (created_by = auth.uid() and public.is_my_comms_unit(kind, municipality, institution_id));
-- The author, the same day (Caracas time), without moving it to another unit.
create policy comms_reports_update on public.comms_reports for update to authenticated
  using (created_by = auth.uid()
         and (created_at at time zone 'America/Caracas')::date = (now() at time zone 'America/Caracas')::date)
  with check (created_by = auth.uid() and public.is_my_comms_unit(kind, municipality, institution_id));
grant select, insert, update on public.comms_reports to authenticated;

create table public.comms_report_photos (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.comms_reports (id) on delete cascade,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  bytes bytea not null check (octet_length(bytes) <= 4 * 1024 * 1024),
  width int,
  height int,
  position int not null default 0,
  uploaded_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);
create index comms_report_photos_report on public.comms_report_photos (report_id, position);
alter table public.comms_report_photos enable row level security;
create policy comms_report_photos_select on public.comms_report_photos for select to authenticated
  using (exists (select 1 from public.comms_reports r where r.id = report_id));
create policy comms_report_photos_insert on public.comms_report_photos for insert to authenticated
  with check (uploaded_by = auth.uid()
              and exists (select 1 from public.comms_reports r where r.id = report_id and r.created_by = auth.uid()
                          and (r.created_at at time zone 'America/Caracas')::date = (now() at time zone 'America/Caracas')::date));
grant select, insert on public.comms_report_photos to authenticated;

-- What the boss (or Redes) already read in «Lo que se está haciendo».
create table public.comms_report_reads (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  report_id uuid not null references public.comms_reports (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, report_id)
);
alter table public.comms_report_reads enable row level security;
create policy comms_report_reads_select on public.comms_report_reads for select to authenticated
  using (user_id = auth.uid() and public.is_comms_reader());
create policy comms_report_reads_insert on public.comms_report_reads for insert to authenticated
  with check (user_id = auth.uid() and public.is_comms_reader());
create policy comms_report_reads_delete on public.comms_report_reads for delete to authenticated
  using (user_id = auth.uid() and public.is_comms_reader());
grant select, insert, delete on public.comms_report_reads to authenticated;
