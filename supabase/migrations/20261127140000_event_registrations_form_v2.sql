-- Formulario de preinscripción v2: nombre/apellidos, solo/grupo, pintxos

ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS presentation_mode TEXT,
  ADD COLUMN IF NOT EXISTS group_members JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pintxos_count INT NOT NULL DEFAULT 0;

-- Backfill desde full_name si existía
UPDATE public.event_registrations
SET
  first_name = COALESCE(first_name, trim(split_part(full_name, ' ', 1))),
  last_name = COALESCE(
    last_name,
    NULLIF(trim(substr(full_name, length(split_part(full_name, ' ', 1)) + 1)), '')
  )
WHERE first_name IS NULL OR last_name IS NULL;

UPDATE public.event_registrations
SET presentation_mode = COALESCE(presentation_mode, 'solo')
WHERE presentation_mode IS NULL;

UPDATE public.event_registrations
SET pintxos_count = CASE WHEN brings_dish THEN GREATEST(pintxos_count, 1) ELSE pintxos_count END;

UPDATE public.event_registrations
SET
  first_name = COALESCE(NULLIF(trim(first_name), ''), 'Pendiente'),
  last_name = COALESCE(NULLIF(trim(last_name), ''), 'Pendiente'),
  presentation_mode = COALESCE(presentation_mode, 'solo');

ALTER TABLE public.event_registrations
  ALTER COLUMN first_name SET NOT NULL,
  ALTER COLUMN last_name SET NOT NULL,
  ALTER COLUMN presentation_mode SET NOT NULL;

ALTER TABLE public.event_registrations
  DROP CONSTRAINT IF EXISTS event_registrations_presentation_mode_check;

ALTER TABLE public.event_registrations
  ADD CONSTRAINT event_registrations_presentation_mode_check
  CHECK (presentation_mode IN ('solo', 'grupo'));

ALTER TABLE public.event_registrations
  DROP CONSTRAINT IF EXISTS event_registrations_pintxos_count_check;

ALTER TABLE public.event_registrations
  ADD CONSTRAINT event_registrations_pintxos_count_check
  CHECK (pintxos_count >= 0 AND pintxos_count <= 20);

ALTER TABLE public.event_registrations
  DROP CONSTRAINT IF EXISTS event_registrations_first_name_check;

ALTER TABLE public.event_registrations
  ADD CONSTRAINT event_registrations_first_name_check
  CHECK (char_length(trim(first_name)) >= 1 AND char_length(first_name) <= 100);

ALTER TABLE public.event_registrations
  DROP CONSTRAINT IF EXISTS event_registrations_last_name_check;

ALTER TABLE public.event_registrations
  ADD CONSTRAINT event_registrations_last_name_check
  CHECK (char_length(trim(last_name)) >= 1 AND char_length(last_name) <= 100);

-- full_name se mantiene rellenado por la app (nombre + apellidos) por compatibilidad
ALTER TABLE public.event_registrations
  ALTER COLUMN attendance_status DROP NOT NULL;

ALTER TABLE public.event_registrations
  ALTER COLUMN brings_dish DROP NOT NULL;

ALTER TABLE public.event_registrations
  ALTER COLUMN guests_count DROP NOT NULL;
