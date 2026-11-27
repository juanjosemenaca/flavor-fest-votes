-- Permitir opción especial 99 = "dar de comer a todo Gràcia"

ALTER TABLE public.event_registrations
  DROP CONSTRAINT IF EXISTS event_registrations_pintxos_count_check;

ALTER TABLE public.event_registrations
  ADD CONSTRAINT event_registrations_pintxos_count_check
  CHECK (pintxos_count >= 0 AND (pintxos_count <= 20 OR pintxos_count = 99));
