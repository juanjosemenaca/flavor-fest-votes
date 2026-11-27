-- Ampliar asistentes / equipos al aceptar preinscripciones

ALTER TABLE public.attendees
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS dietary_notes TEXT,
  ADD COLUMN IF NOT EXISTS no_pintxo_reason TEXT,
  ADD COLUMN IF NOT EXISTS pintxos_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS presentation_mode TEXT,
  ADD COLUMN IF NOT EXISTS is_submitter BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS registration_id UUID REFERENCES public.event_registrations(id) ON DELETE SET NULL;

ALTER TABLE public.attendees
  DROP CONSTRAINT IF EXISTS attendees_pintxos_count_check;

ALTER TABLE public.attendees
  ADD CONSTRAINT attendees_pintxos_count_check
  CHECK (pintxos_count >= 0 AND (pintxos_count <= 20 OR pintxos_count = 99));

ALTER TABLE public.attendees
  DROP CONSTRAINT IF EXISTS attendees_presentation_mode_check;

ALTER TABLE public.attendees
  ADD CONSTRAINT attendees_presentation_mode_check
  CHECK (presentation_mode IS NULL OR presentation_mode IN ('solo', 'grupo'));

-- Backfill nombres desde full_name
UPDATE public.attendees
SET
  first_name = COALESCE(NULLIF(trim(first_name), ''), NULLIF(trim(split_part(full_name, ' ', 1)), ''), full_name),
  last_name = COALESCE(
    NULLIF(trim(last_name), ''),
    NULLIF(trim(substr(full_name, length(split_part(full_name, ' ', 1)) + 1)), ''),
    ''
  )
WHERE first_name IS NULL OR last_name IS NULL;

ALTER TABLE public.participant_teams
  ADD COLUMN IF NOT EXISTS planned_pintxos_count INT NOT NULL DEFAULT 0;

ALTER TABLE public.participant_teams
  DROP CONSTRAINT IF EXISTS participant_teams_planned_pintxos_count_check;

ALTER TABLE public.participant_teams
  ADD CONSTRAINT participant_teams_planned_pintxos_count_check
  CHECK (planned_pintxos_count >= 0 AND (planned_pintxos_count <= 20 OR planned_pintxos_count = 99));

ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES public.participant_teams(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.attendees.pintxos_count IS 'Pintxos previstos (99 = dar de comer a todo Gràcia).';
COMMENT ON COLUMN public.participant_teams.planned_pintxos_count IS 'Pintxos previstos del equipo al aceptar la inscripción.';
COMMENT ON COLUMN public.participant_teams.title IS 'Nombre del equipo; por defecto Pendiente hasta renombrar.';
