-- Reportes de comunicación (04/12/2026): two new roles, used from the next file on (Postgres refuses a new enum value
-- inside the transaction that adds it).
--   comms_municipal    «Director de Comunicación · Alcaldía»: reports what one municipality does.
--   comms_institution  «Director de Comunicación · Institución»: reports what one institution does.
alter type public.app_role add value if not exists 'comms_municipal' after 'auditor';
alter type public.app_role add value if not exists 'comms_institution' after 'comms_municipal';
