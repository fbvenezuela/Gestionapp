-- Reportes de comunicación (04/12/2026, Juan: «que el director de alcaldía pueda elegir cualquier alcaldía, así hay
-- solo uno que se encarga de eso»): a director of alcaldías (comms_municipal, bound to a municipality) reads and sends
-- the reports of every municipality; the institutions' stay each with its own director.
create or replace function public.is_my_comms_unit(p_kind text, p_municipality text, p_institution uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.comms_members m
     where m.user_id = auth.uid()
       and ((p_kind = 'alcaldia' and public.has_role('comms_municipal') and m.municipality is not null
             and p_municipality is not null)
         or (p_kind = 'institucion' and public.has_role('comms_institution') and m.institution_id is not null
             and m.institution_id = p_institution)))
$$;
-- Only signed-in people call these (the hosted platform grants new functions to anon by default).
revoke execute on function public.is_comms_reader(), public.is_my_comms_unit(text, text, uuid) from public, anon;
grant execute on function public.is_comms_reader(), public.is_my_comms_unit(text, text, uuid) to authenticated;
